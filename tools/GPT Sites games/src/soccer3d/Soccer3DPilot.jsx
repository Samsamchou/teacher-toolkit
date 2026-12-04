// Soccer 3D pilot page (local only, not in the production build): every kind of kick and power card on the 3D pitch.
import React,{useEffect,useRef,useState} from 'react';
import {SoccerStage} from './stage.js';
import {SoccerDirector} from './director.js';
import {SoccerAudio} from './audio.js';
import {planKick,aimPoint,zoneRect} from './kicks.mjs';
import {SOCCER_CARDS,isPenaltyCard} from './cards.js';
import {GOAL_LAYOUTS} from '../worldpup-layouts.mjs';
import {COUNTRIES} from '../worldpup-countries.mjs';
import {ShowOverlays} from '../game3d/ShowOverlays.jsx';
import '../bowling3d/bowling3d.css';

const zonesOf=index=>GOAL_LAYOUTS[index].map(([left,top,width,height],i)=>({id:i+1,left,top,width,height}));
const CARD_BUTTONS=[['win10','GOLDEN BALL → GOAL',{goal:true}],['win10','GOLDEN BALL → SAVED',{goal:false}],['win5','SILVER BALL → GOAL',{goal:true}],
  ['miss','CHEEKY CAT'],['lose5','YELLOW CARD'],['lose10','RED CARD']];
const B=({en,zh})=><span className="b3-b"><b>{en}</b><small>{zh}</small></span>;

export default function Soccer3DPilot(){
  const canvasRef=useRef(null),wrapRef=useRef(null),engine=useRef(null),busy=useRef(false),okayRef=useRef(null);
  const [country,setCountry]=useState('TPE'),[layout,setLayout]=useState(0),[zone,setZone]=useState(2),[points,setPoints]=useState(4);
  const [reduced,setReduced]=useState(false),[final,setFinal]=useState(false),[muted,setMuted]=useState(false);
  const [running,setRunning]=useState(false),[label,setLabel]=useState(null),[replay,setReplay]=useState(false),[flash,setFlash]=useState(0),[banner,setBanner]=useState(null);
  const [info,setInfo]=useState(null),[error,setError]=useState(''),[okay,setOkay]=useState(false),[scoreFx,setScoreFx]=useState(null),[rects,setRects]=useState([]);
  const [hud,setHud]=useState({a:12,b:9}),hudRef=useRef(hud);hudRef.current=hud;

  useEffect(()=>{
    let stage;
    try{stage=new SoccerStage(canvasRef.current);}catch(err){setError(`3D could not start: ${err.message}`);return;}
    const audio=new SoccerAudio(),director=new SoccerDirector(stage,audio);
    engine.current={stage,audio,director};stage.setTeams(['TPE','ARG','JPN','BRA']);
    const resize=()=>{const r=wrapRef.current.getBoundingClientRect();stage.resize(Math.max(320,r.width),Math.max(180,r.height));if(!director.active)director.idle();stage.render();setRects(stage.zoneScreenRects());};
    const observer=new ResizeObserver(resize);observer.observe(wrapRef.current);resize();
    let frame,last=performance.now();
    engine.current.step=seconds=>{for(let t=0;t<seconds-1e-6;t+=1/60){director.update(1/60);stage.update(1/60);}stage.render();};
    const tick=now=>{
      const dt=Math.min(.05,(now-last)/1000);last=now;
      if(window.__soccer3d?.manual){stage.render();frame=requestAnimationFrame(tick);return;}
      director.update(dt);stage.update(dt);stage.render();frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    document.fonts?.load('900 40px "Comic Relief"').catch(()=>{});
    return()=>{cancelAnimationFrame(frame);observer.disconnect();director.cancel();audio.dispose();stage.dispose();engine.current=null;okayRef.current?.();};
  },[]);
  useEffect(()=>{engine.current?.audio.configure({muted});},[muted]);
  // Waiting view: the team's kit and the four zones of the chosen layout.
  useEffect(()=>{const e=engine.current;if(!e||busy.current)return;e.stage.setTeam(country,0);e.director.reset();e.stage.setZones(zonesOf(layout),null);e.stage.render();setRects(e.stage.zoneScreenRects());},[country,layout]);

  async function begin(){
    const e=engine.current;if(!e||busy.current)return null;
    busy.current=true;setRunning(true);setLabel(null);setBanner(null);setReplay(false);setError('');setScoreFx(null);
    await e.audio.unlock();e.audio.configure({muted});await e.audio.load();
    return e;
  }
  const cues=(extra={})=>(name,data)=>{
    if(name==='label')setLabel({text:data.label,kind:data.kind,key:Date.now()});
    if(name==='impact'&&!reduced){setFlash(data?.goal?.5:.25);setTimeout(()=>setFlash(0),90);}
    if(name==='final')setBanner('FINAL SHOT!');
    if(name==='runup')setBanner(null); // the label leaves so the keeper can be seen during the run-up
    if(name==='kick')setBanner(null);
    if(name==='replayStart'){setReplay(true);setLabel(null);}
    if(name==='replayEnd')setReplay(false);
    extra[name]?.(data);
  };
  async function finish(e,summary){
    setInfo(summary);
    if(!window.__soccer3d?.manual)await new Promise(done=>setTimeout(done,1300));
    if(engine.current===e){e.director.reset();e.stage.setZones(zonesOf(layout),null);setLabel(null);setScoreFx(null);setRects(e.stage.zoneScreenRects());}
    return summary;
  }
  /** A normal kick (or a Golden/Silver Ball / cat kick) into zone `request.zone`. The keeper guesses another zone for a goal. */
  async function kick(request={}){
    const e=await begin();if(!e)return null;
    try{
      const zones=zonesOf(request.layout??layout),target=zones.find(z=>z.id===(request.zone??zone))||zones[0],card=request.card||null;
      const outcome=card==='miss'?'cat':(request.goal??true)?'goal':'save',value=card?SOCCER_CARDS[card].points:(request.points??points);
      e.stage.setTeam(request.country??country,0);e.director.reset();e.stage.setZones(zones,target.id);e.stage.showZones(false);
      if(card){await e.director.revealCard(card,{reduced});setOkay(true);await new Promise(done=>{okayRef.current=done;});okayRef.current=null;setOkay(false);e.audio.fx('pop');}
      const guess=zones.find(z=>z.id!==target.id)||target,g=zoneRect(guess),recording=planKick({target:aimPoint(target),outcome,power:card?.85:.6});
      const special=!!card||request.final||final;
      const result=await e.director.play(recording,{tier:special?'special':'normal',final:request.final??final,reduced,keeper:{x:g.cx,y:g.cy},
        label:outcome==='goal'?`GOAL! +${value}`:outcome==='cat'?'MEOW! NO GOAL':'SAVED!',card:card?{id:card}:undefined,
        onCue:cues({label:()=>{if(outcome==='goal')setHud(h=>({...h,a:h.a+value}));}})});
      return await finish(e,{zone:target.id,outcome,card,seconds:Number(result.seconds?.toFixed(2)),tier:special?'special':'normal',quality:e.stage.quality});
    }catch(err){setError(err.message||'The kick could not be played.');return null;}
    finally{busy.current=false;setRunning(false);setReplay(false);setOkay(false);setBanner(null);}
  }
  async function penalty(card){
    const e=await begin();if(!e)return null;
    try{
      const before={...hudRef.current},lost=Math.min(before.a,Math.abs(SOCCER_CARDS[card].points));
      e.stage.setTeam(country,0);e.director.reset();e.stage.showZones(false);
      await e.director.revealCard(card,{reduced});setOkay(true);await new Promise(done=>{okayRef.current=done;});okayRef.current=null;setOkay(false);e.audio.fx('pop');
      const result=await e.director.play(null,{tier:'special',reduced,card:{id:card,team:{name:'Team 1',score:before.a},lost},
        onCue:cues({cardScore:()=>{setHud(h=>({...h,a:before.a-lost}));setScoreFx({type:'lose',from:before.a,to:before.a-lost,key:Date.now()});}})});
      return await finish(e,{card,lost,seconds:Number(result.seconds?.toFixed(2)),tier:'special',quality:e.stage.quality});
    }catch(err){setError(err.message||'The card could not be played.');return null;}
    finally{busy.current=false;setRunning(false);setOkay(false);}
  }
  const playCard=(card,request={})=>isPenaltyCard(card)?penalty(card):kick({...request,card});
  useEffect(()=>{window.__soccer3d={manual:window.__soccer3d?.manual||false,kick,playCard,okay:()=>okayRef.current?.(),hud:()=>hudRef.current,engine:()=>engine.current,busy:()=>busy.current};});

  return <div className="b3-page">
    <aside className="b3-panel">
      <header><h1>SOCCER 3D <em>PILOT</em></h1><p>試片：3D 射門、守門員撲救、慢動作重播、五張功能卡</p></header>
      <label><B en="Kicking team kit" zh="踢球隊伍的球衣"/><select value={country} disabled={running} onChange={e=>setCountry(e.target.value)}>{COUNTRIES.map(c=><option key={c.code} value={c.code}>{c.name}／{c.zh}</option>)}</select></label>
      <label><B en="Goal layout" zh="球門分區（遊戲每球輪換）"/><select value={layout} disabled={running} onChange={e=>setLayout(+e.target.value)}>{GOAL_LAYOUTS.map((_,i)=><option key={i} value={i}>Layout {i+1}</option>)}</select></label>
      <div className="b3-field"><B en="Zone" zh="射門區（也可以直接點球門）"/><div className="b3-counts">{[1,2,3,4].map(n=><button key={n} type="button" disabled={running} aria-pressed={zone===n} onClick={()=>setZone(n)}>{n}</button>)}</div></div>
      <div className="b3-field"><B en="Dice points" zh="骰子點數"/><div className="b3-counts">{[1,2,3,4,5,6].map(n=><button key={n} type="button" disabled={running} aria-pressed={points===n} onClick={()=>setPoints(n)}>{n}</button>)}</div></div>
      <div className="b3-counts"><button type="button" className="b3-hit" disabled={running} onClick={()=>kick({goal:true})}>KICK · GOAL</button><button type="button" disabled={running} onClick={()=>kick({goal:false})}>KICK · SAVED</button></div>
      <p className="b3-note">遊戲規則先決定進或不進，3D 只照結果演出。<br/>The rules decide goal or save first; 3D only shows it.</p>
      <div className="b3-field"><B en="Power-up cards" zh="功能卡：卡片揭曉後按畫面上的 OKAY"/>
        <div className="b3-cards">{CARD_BUTTONS.map(([id,text,request])=><button key={text} type="button" disabled={running} style={{'--card':SOCCER_CARDS[id].color,'--card-dark':SOCCER_CARDS[id].dark}} onClick={()=>playCard(id,request)}>{text}</button>)}</div></div>
      <label className="b3-check"><input type="checkbox" checked={final} onChange={e=>setFinal(e.target.checked)}/><B en="Final kick" zh="最後一球（燈光暗下、聚光燈、鼓聲）"/></label>
      <label className="b3-check"><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/><B en="Reduce motion" zh="減少動態（安靜版）"/></label>
      <label className="b3-check"><input type="checkbox" checked={muted} onChange={e=>setMuted(e.target.checked)}/><B en="Mute" zh="靜音"/></label>
      {info&&<output className="b3-info">{info.card?`${info.card} · `:''}{info.outcome||''} · {info.seconds}s · {info.tier} · {info.quality}</output>}
      {error&&<p className="b3-error" role="alert">{error}</p>}
    </aside>
    <main className="b3-stage" ref={wrapRef} style={{containerType:'size'}}>
      <canvas ref={canvasRef} aria-label="3D soccer pitch"/>
      {!running&&rects.map(r=><button key={r.id} type="button" className="s3-zone" aria-label={`Shoot zone ${r.id}`} style={{left:`${r.left*100}%`,top:`${r.top*100}%`,width:`${r.width*100}%`,height:`${r.height*100}%`}} onClick={()=>{setZone(r.id);kick({zone:r.id,goal:true});}}/>)}
      <div className="b3-hud" aria-label="Demo scoreboard"><span className="b3-hud-active" key={`a${hud.a}`}>TEAM 1 <b>{hud.a}</b></span><span key={`b${hud.b}`}>TEAM 2 <b>{hud.b}</b></span></div>
      <ShowOverlays label={label} replay={replay} banner={banner} scoreFx={scoreFx} flash={flash} onOkay={okay?()=>okayRef.current?.():null}/>
    </main>
  </div>;
}
