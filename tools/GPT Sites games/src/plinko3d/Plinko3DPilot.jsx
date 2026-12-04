// Plink-oh! 3D pilot page (local only, not in the production build): real 3D bounces on the game's own boards,
// every power card, and the score breakdown, so the teacher can try it before it goes into the game.
import React,{useEffect,useRef,useState} from 'react';
import RAPIER from '@dimforge/rapier3d-compat';
import {PlinkoStage} from './stage.js';
import {PlinkoDirector,PLINKO_CARDS} from './director.js';
import {PlinkoAudio} from './audio.js';
import {simulateDrop,dropScore} from './physics.mjs';
import {makeBoard} from '../plinkoh-physics.mjs';
import {CARDS,applyCard} from '../plinkoh-cards.mjs';
import {ShowOverlays} from '../game3d/ShowOverlays.jsx';
import '../bowling3d/bowling3d.css';

const B=({en,zh})=><span className="b3-b"><b>{en}</b><small>{zh}</small></span>;
const physicsReady=RAPIER.init({});

export default function Plinko3DPilot(){
  const canvasRef=useRef(null),wrapRef=useRef(null),engine=useRef(null),busy=useRef(false),okayRef=useRef(null);
  const [round,setRound]=useState(3),[zones,setZones]=useState(10),[zone,setZone]=useState(5),[skin,setSkin]=useState(0),[seed,setSeed]=useState(1);
  const [reduced,setReduced]=useState(false),[muted,setMuted]=useState(false),[running,setRunning]=useState(false);
  const [label,setLabel]=useState(null),[replay,setReplay]=useState(false),[banner,setBanner]=useState(null),[okay,setOkay]=useState(false),[flash,setFlash]=useState(0);
  const [live,setLive]=useState(null),[info,setInfo]=useState(null),[error,setError]=useState(''),[rects,setRects]=useState([]);
  const board=useRef(null);

  useEffect(()=>{
    let stage;
    try{stage=new PlinkoStage(canvasRef.current);}catch(err){setError(`3D could not start: ${err.message}`);return;}
    const audio=new PlinkoAudio(),director=new PlinkoDirector(stage,audio);
    engine.current={stage,audio,director};
    const resize=()=>{const r=wrapRef.current.getBoundingClientRect();stage.resize(Math.max(320,r.width),Math.max(180,r.height));if(!director.active){director.idle(true);}stage.render();setRects(stage.zoneScreenRects(engine.current.zones||10));};
    engine.current.resize=resize;
    const observer=new ResizeObserver(resize);observer.observe(wrapRef.current);resize();
    let frame,last=performance.now();
    engine.current.step=seconds=>{for(let t=0;t<seconds-1e-6;t+=1/60){director.update(1/60);stage.update(1/60);}stage.render();};
    const tick=now=>{
      const dt=Math.min(.05,(now-last)/1000);last=now;
      if(window.__plinko3d?.manual){stage.render();frame=requestAnimationFrame(tick);return;}
      director.update(dt);stage.update(dt);stage.render();frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    document.fonts?.load('900 40px "Comic Relief"').catch(()=>{});
    return()=>{cancelAnimationFrame(frame);observer.disconnect();director.cancel();audio.dispose();stage.dispose();engine.current=null;okayRef.current?.();};
  },[]);
  useEffect(()=>{engine.current?.audio.configure({muted});},[muted]);
  // Waiting view: this round's board, the team ball at the top of the chosen zone.
  useEffect(()=>{
    const e=engine.current;if(!e||busy.current)return;
    board.current=makeBoard(round,1000+round*97+seed);e.zones=zones;
    e.stage.setBoard(board.current);e.stage.resetBoard();e.stage.setBall({skin,big:false});e.stage.setMode(null);e.stage.showZone(Math.min(zone,zones),zones);
    e.director.idle(true);e.stage.render();setRects(e.stage.zoneScreenRects(zones));setLabel(null);setLive(null);
  },[round,zones,zone,skin,seed]);

  async function playDrop(e,{card,attempt}){
    const big=card==='big-ball',d=simulateDrop(RAPIER,{board:board.current,zone:Math.min(zone,zones),zones,seed:seed*7919+round*131+zone+attempt*1009,big});
    if(d.failed)throw Error('The ball got stuck (no score).');
    e.stage.setBall({skin,big});e.stage.showZone(Math.min(zone,zones),zones);
    const raw=dropScore(d),shown=applyCard(raw,card);
    setLive({pegs:0,slot:null});
    const result=await e.director.play(d,{reduced,special:!!card,card,pegFactor:card==='double-pegs'?2:1,label:`+${card==='second-chance'?raw.total:shown.total}`,
      onCue:(name,data)=>{
        if(name==='peg')setLive(v=>({...v,pegs:data.total*(card==='double-pegs'?2:1)}));
        if(name==='lock'){setLive(v=>({...v,slot:data.slot*(card==='double-slot'?2:1)}));if(!reduced){setFlash(.35);setTimeout(()=>setFlash(0),90);}}
        if(name==='label')setLabel({text:data.label,kind:data.kind,key:Date.now()});
        if(name==='replayStart'){setReplay(true);setLabel(null);}
        if(name==='replayEnd')setReplay(false);
      }});
    return {d,raw,seconds:result.seconds};
  }
  async function drop(card=null){
    const e=engine.current;if(!e||busy.current)return null;
    busy.current=true;setRunning(true);setLabel(null);setBanner(null);setInfo(null);setError('');
    try{
      await e.audio.unlock();e.audio.configure({muted});e.audio.load();await physicsReady;
      e.stage.resetBoard();e.stage.setMode(null);e.stage.setBall({skin,big:false});
      if(card){
        await e.director.revealCard(card,{reduced});setOkay(true);await new Promise(done=>{okayRef.current=done;});okayRef.current=null;setOkay(false);
        e.director.hideCard();e.audio.fx('pop');e.stage.setMode(card);e.stage.setBall({skin,big:card==='big-ball'});
      }
      const first=await playDrop(e,{card,attempt:0});let attempts=[first];
      if(card==='second-chance'){
        setBanner(`BALL 1: ${first.raw.total} · NOW BALL 2!`);e.audio.announce('Ball two',.1);
        await new Promise(r=>setTimeout(r,window.__plinko3d?.manual?0:900));e.stage.resetBoard();setBanner(null);setLabel(null);
        attempts.push(await playDrop(e,{card,attempt:1}));
      }
      const best=attempts.reduce((b,a)=>a.raw.total>b.raw.total?a:b,attempts[0]),score=applyCard(best.raw,card);
      if(card&&card!=='big-ball'&&card!=='second-chance')setLabel({text:score.formula,kind:'strike',key:Date.now()});
      const summary={card,attempts:attempts.map(a=>({...a.raw,pegs:a.d.hits.length,seconds:+a.seconds.toFixed(2),lock:+a.d.lockTime.toFixed(2)})),formula:score.formula,total:score.total,quality:e.stage.quality};
      setInfo(summary);return summary;
    }catch(err){setError(err.message||'The drop could not be played.');return null;}
    finally{busy.current=false;setRunning(false);setOkay(false);setReplay(false);}
  }
  useEffect(()=>{window.__plinko3d={manual:window.__plinko3d?.manual||false,drop,okay:()=>okayRef.current?.(),engine:()=>engine.current,busy:()=>busy.current,
    set:o=>{if(o.round)setRound(o.round);if(o.zone)setZone(o.zone);if(o.zones)setZones(o.zones);if(o.seed)setSeed(o.seed);if(o.skin!==undefined)setSkin(o.skin);}};});

  return <div className="b3-page">
    <aside className="b3-panel">
      <header><h1>PLINK-OH! 3D <em>PILOT</em></h1><p>試片：3D 真實彈跳計分、柱子發光、音階、高分槽煙火、六張功能卡</p></header>
      <div className="b3-field"><B en="Round (board)" zh="回合（盤面隨回合變化）"/><div className="b3-counts">{[1,2,3,4,5,6,7,8].map(n=><button key={n} type="button" disabled={running} aria-pressed={round===n} onClick={()=>setRound(n)}>{n}</button>)}</div></div>
      <div className="b3-field"><B en="Drop zones" zh="放球區數量"/><div className="b3-counts">{[5,10].map(n=><button key={n} type="button" disabled={running} aria-pressed={zones===n} onClick={()=>{setZones(n);setZone(z=>Math.min(z,n));}}>{n}</button>)}</div></div>
      <div className="b3-field"><B en="Zone" zh="放球位置（也可以直接點板子上方）"/><div className="b3-counts">{Array.from({length:zones},(_,i)=><button key={i} type="button" disabled={running} aria-pressed={zone===i+1} onClick={()=>setZone(i+1)}>{i+1}</button>)}</div></div>
      <div className="b3-field"><B en="Ball" zh="隊伍球款"/><div className="b3-counts">{[0,1,2,3,4,5].map(n=><button key={n} type="button" disabled={running} aria-pressed={skin===n} onClick={()=>setSkin(n)}>{n+1}</button>)}</div></div>
      <div className="b3-counts"><button type="button" className="b3-hit" disabled={running} onClick={()=>drop(null)}>DROP!</button><button type="button" disabled={running} onClick={()=>setSeed(s=>s+1)}>New board</button></div>
      <div className="b3-field"><B en="Power-up cards" zh="功能卡：卡片揭曉後按畫面上的 OKAY"/>
        <div className="b3-cards">{CARDS.map(c=><button key={c.id} type="button" disabled={running} style={{'--card':c.color,'--card-dark':PLINKO_CARDS[c.id].dark}} onClick={()=>drop(c.id)}>{c.name.toUpperCase()}</button>)}</div></div>
      <label className="b3-check"><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/><B en="Reduce motion" zh="減少動態（安靜版）"/></label>
      <label className="b3-check"><input type="checkbox" checked={muted} onChange={e=>setMuted(e.target.checked)}/><B en="Mute" zh="靜音"/></label>
      <p className="b3-note">分數由 3D 釘板的真實彈跳決定：碰到的柱子每根只算一次，再加上落下的槽分。<br/>The real 3D bounce decides the score.</p>
      {info&&<output className="b3-info">{info.attempts.map((a,i)=><span key={i}>{info.attempts.length>1?`Ball ${i+1}: `:''}{a.pegs} pegs · {a.collision} + {a.slot} = {a.total} · {a.seconds}s<br/></span>)}{info.card?`${info.card}: ${info.formula}`:''} · {info.quality}</output>}
      {error&&<p className="b3-error" role="alert">{error}</p>}
    </aside>
    <main className="b3-stage" ref={wrapRef} style={{containerType:'size'}}>
      <canvas ref={canvasRef} aria-label="3D Plink-oh board"/>
      {!running&&rects.map(r=><button key={r.zone} type="button" className="s3-zone" aria-label={`Drop zone ${r.zone}`} style={{left:`${r.left*100}%`,top:`${r.top*100}%`,width:`${r.width*100}%`,height:`${r.height*100}%`}} onClick={()=>setZone(r.zone)}/>)}
      {live&&<div className="b3-hud" aria-label="Score so far"><span className="b3-hud-active">PEGS <b>{live.pegs}</b></span><span>SLOT <b>{live.slot??'–'}</b></span></div>}
      <ShowOverlays label={label} replay={replay} banner={banner} flash={flash} onOkay={okay?()=>okayRef.current?.():null}/>
    </main>
  </div>;
}
