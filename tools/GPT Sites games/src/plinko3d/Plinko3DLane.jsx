// The 3D Plink-oh! board as a React component: canvas, real 3D drops, the power-card reveal and tappable drop zones.
// The game keeps its own rules (plinkoh-model.mjs): it asks the lane for a drop, and the drop's real bounces
// (physics.mjs) give the peg hits and the slot that the game then settles.
import React,{useEffect,useImperativeHandle,useRef,useState} from 'react';
import RAPIER from '@dimforge/rapier3d-compat';
import {PlinkoStage} from './stage.js';
import {PlinkoDirector} from './director.js';
import {simulateDrop,dropScore} from './physics.mjs';
import {ShowOverlays} from '../game3d/ShowOverlays.jsx';
import '../bowling3d/bowling3d.css';

const physicsReady=RAPIER.init({});

/**
 * props: audio (a PlinkoAudio owned and unlocked by the game), reduced, paused, aiming (zones can be tapped),
 *   zone (the chosen one), zones, onZone(zone), onLayout(), onError(error), children (drawn above the board).
 *   Zone buttons work like the 2D ones: tap, or arrow keys to move left and right.
 * ref: {ready(), busy(), setup({board, skin, zone, zones, card}), revealCard(card), drop(request), winner(), clear()}.
 */
export function Plinko3DLane({ref,audio,reduced=false,paused=false,aiming=false,zone=1,zones=10,onZone,onLayout,onError,children}){
  const canvasRef=useRef(null),wrapRef=useRef(null),engine=useRef(null),busy=useRef(false),okayRef=useRef(null);
  const latest=useRef({});latest.current={reduced,paused,zones,onLayout,onError,onZone};
  const [label,setLabel]=useState(null),[replay,setReplay]=useState(false),[banner,setBanner]=useState(null);
  const [flash,setFlash]=useState(0),[okay,setOkay]=useState(false),[rects,setRects]=useState([]),[playing,setPlaying]=useState(false);

  useEffect(()=>{
    let stage;
    try{stage=new PlinkoStage(canvasRef.current);}catch(error){latest.current.onError?.(error);return;}
    const director=new PlinkoDirector(stage,audio);
    engine.current={stage,director};
    const measure=()=>{stage.render();setRects(stage.zoneScreenRects(latest.current.zones));};
    engine.current.measure=measure;
    const resize=()=>{const r=wrapRef.current.getBoundingClientRect();stage.resize(Math.max(240,r.width),Math.max(240,r.height));if(!director.active)director.idle(true);measure();latest.current.onLayout?.();};
    const observer=new ResizeObserver(resize);observer.observe(wrapRef.current);resize();
    let frame,last=performance.now(),slow=0,seen=0;
    // QA hook (same as the pilot page): set window.__plinko3dQA.manual=true, then engine().step(seconds).
    engine.current.step=seconds=>{for(let t=0;t<seconds-1e-6;t+=1/60){director.update(1/60);stage.update(1/60);}stage.render();};
    window.__plinko3dQA={manual:false,...window.__plinko3dQA,engine:()=>engine.current,okay:()=>okayRef.current?.()};
    const tick=now=>{
      const dt=Math.min(.05,(now-last)/1000);last=now;
      // Paused (menu open, tab hidden) or stepped by QA: hold the picture.
      if(window.__plinko3dQA?.manual||latest.current.paused){stage.render();frame=requestAnimationFrame(tick);return;}
      director.update(dt);stage.update(dt);stage.render();
      if(stage.quality==='high'&&++seen>40){slow=dt>.04?slow+1:Math.max(0,slow-1);if(slow>30)stage.degrade();}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    document.fonts?.load('900 40px "Comic Relief"').catch(()=>{});
    return()=>{cancelAnimationFrame(frame);observer.disconnect();director.cancel();stage.dispose();engine.current=null;okayRef.current?.();};
  },[audio]);
  useEffect(()=>{engine.current?.measure?.();},[zones]);

  useImperativeHandle(ref,()=>({
    ready:()=>!!engine.current,
    busy:()=>busy.current,
    /** Waiting view: this turn's board, the team's ball at the top of its drop zone, the card's look (if any). */
    setup({board,skin=0,zone=1,zones=10,card=null}={}){
      const e=engine.current;if(!e||busy.current)return;
      if(board&&e.stage.board!==board)e.stage.setBoard(board);
      e.stage.resetBoard();e.stage.setMode(card);e.stage.setBall({skin,big:card==='big-ball'});
      e.stage.showZone(Math.min(zone,zones),zones);e.director.idle();e.measure();
      setLabel(null);setReplay(false);
    },
    /** The chosen power card flies out of the ball, flips and waits for OKAY. Resolves false if the board closed. */
    async revealCard(card){
      const e=engine.current;if(!e||busy.current)return false;
      busy.current=true;setPlaying(true);
      try{
        await e.director.revealCard(card,{reduced:latest.current.reduced});
        setOkay(true);await new Promise(done=>{okayRef.current=done;});okayRef.current=null;setOkay(false);
        if(engine.current!==e)return false;
        e.director.hideCard();audio.fx('pop');e.stage.setMode(card);e.stage.setBall({big:card==='big-ball'});
        return true;
      }finally{busy.current=false;setPlaying(false);setOkay(false);}
    },
    /**
     * One real drop. request: {board, zone, zones, seed, skin, card, attempt, onPeg(total)}.
     * Resolves {drop (hits, slot, slotIndex, events), score, seconds} or {failed:true} or {cancelled:true}.
     */
    async drop({board,zone,zones,seed,skin=0,card=null,onPeg}){
      const e=engine.current;if(!e||busy.current)return {cancelled:true};
      busy.current=true;setPlaying(true);setLabel(null);setBanner(null);setReplay(false);
      try{
        await physicsReady;
        if(e.stage.board!==board)e.stage.setBoard(board);
        const big=card==='big-ball',drop=simulateDrop(RAPIER,{board,zone,zones,seed,big});
        if(drop.failed)return {failed:true};
        e.stage.setBall({skin,big});e.stage.showZone(Math.min(zone,zones),zones);
        const score=dropScore(drop),factor=card==='double-pegs'?2:1;
        const result=await e.director.play(drop,{reduced:latest.current.reduced,special:!!card,card,pegFactor:factor,label:`+${score.total}`,
          onCue:(name,data)=>{
            if(name==='peg')onPeg?.(data.total);
            if(name==='lock'&&!latest.current.reduced){setFlash(.35);setTimeout(()=>setFlash(0),90);}
            if(name==='label')setLabel({text:data.label,kind:data.kind,key:Date.now()});
            if(name==='replayStart'){setReplay(true);setLabel(null);}
            if(name==='replayEnd')setReplay(false);
          }});
        if(result.cancelled)return {cancelled:true};
        return {drop,score,seconds:result.seconds};
      }finally{busy.current=false;setPlaying(false);setReplay(false);}
    },
    /** End of the game: lights, fireworks and cheering over the cabinet. */
    winner(){
      const e=engine.current;if(!e)return;
      e.stage.lightShow(1);e.stage.cheer(1);e.stage.fireworks(8,latest.current.reduced);audio.cheer(1);audio.announce('Winner',.3);
      if(!latest.current.reduced)for(let i=0;i<4;i++)audio.firework(.4+i*.4);
    },
    banner(text){setBanner(text);},
    clear(){setLabel(null);setBanner(null);setReplay(false);},
  }),[audio]);

  return <div className="b3-stage b3-lane" ref={wrapRef}>
    <canvas ref={canvasRef} aria-label="3D Plink-oh board"/>
    {aiming&&!playing&&<div role="group" aria-label="Drop zones" onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();const next=Math.min(zones,Math.max(1,zone+(event.key==='ArrowRight'?1:-1)));latest.current.onZone?.(next);event.currentTarget.querySelector(`[data-zone="${next}"]`)?.focus();}}}>{rects.map(r=><button key={r.zone} type="button" className="s3-zone" data-zone={r.zone} aria-label={`Drop zone ${r.zone}`} aria-pressed={zone===r.zone} style={{left:`${r.left*100}%`,top:`${r.top*100}%`,width:`${r.width*100}%`,height:`${r.height*100}%`}} onClick={()=>latest.current.onZone?.(r.zone)}/>)}</div>}
    {children}
    <ShowOverlays label={label} replay={replay} banner={banner} flash={flash} onOkay={okay?()=>okayRef.current?.():null}/>
  </div>;
}
