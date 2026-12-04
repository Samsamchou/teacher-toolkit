// The 3D pitch for World Pup Soccer as a React component: canvas, kick and card playback, tappable goal zones and
// the on-pitch overlays. The game keeps its own rules (worldpup-model.mjs); every kick and card arrives already decided.
import React,{useEffect,useImperativeHandle,useRef,useState} from 'react';
import {SoccerStage} from './stage.js';
import {SoccerDirector} from './director.js';
import {planKick,aimPoint,zoneRect} from './kicks.mjs';
import {SOCCER_CARDS} from './cards.js';
import {ShowOverlays} from '../game3d/ShowOverlays.jsx';
import '../bowling3d/bowling3d.css';

/**
 * props: audio (a SoccerAudio owned and unlocked by the game), reduced, teams (country codes for the stand banners),
 *   aiming (zones can be tapped), onZone(id), onLayout(), onError(error), children (drawn above the pitch).
 * ref: {ready(), busy(), setup({countryCode, variant, zones, cardId}), revealCard(cardId), penalty(request), kick(request), winner(), clear()}.
 */
export function Soccer3DLane({ref,audio,reduced=false,teams=[],aiming=false,onZone,onLayout,onError,children}){
  const canvasRef=useRef(null),wrapRef=useRef(null),engine=useRef(null),busy=useRef(false),okayRef=useRef(null);
  const latest=useRef({});latest.current={reduced,onLayout,onError,onZone};
  const [label,setLabel]=useState(null),[replay,setReplay]=useState(false),[banner,setBanner]=useState(null);
  const [flash,setFlash]=useState(0),[scoreFx,setScoreFx]=useState(null),[okay,setOkay]=useState(false),[rects,setRects]=useState([]),[playing,setPlaying]=useState(false);
  const teamKey=teams.join(',');

  useEffect(()=>{
    let stage;
    try{stage=new SoccerStage(canvasRef.current);}catch(error){latest.current.onError?.(error);return;}
    const director=new SoccerDirector(stage,audio);
    engine.current={stage,director};
    const measure=()=>{stage.render();setRects(stage.zoneScreenRects());};
    engine.current.measure=measure;
    const resize=()=>{const r=wrapRef.current.getBoundingClientRect();stage.resize(Math.max(240,r.width),Math.max(180,r.height));if(!director.active)director.idle();measure();latest.current.onLayout?.();};
    const observer=new ResizeObserver(resize);observer.observe(wrapRef.current);resize();
    let frame,last=performance.now(),slow=0,seen=0;
    // QA hook (same as the pilot page): set window.__soccer3dQA.manual=true, then engine().step(seconds).
    engine.current.step=seconds=>{for(let t=0;t<seconds-1e-6;t+=1/60){director.update(1/60);stage.update(1/60);}stage.render();};
    window.__soccer3dQA={manual:false,...window.__soccer3dQA,engine:()=>engine.current,okay:()=>okayRef.current?.()};
    const tick=now=>{
      const dt=Math.min(.05,(now-last)/1000);last=now;
      if(window.__soccer3dQA?.manual){stage.render();frame=requestAnimationFrame(tick);return;}
      director.update(dt);stage.update(dt);stage.render();
      // About a second of frames slower than 25 fps switches off glow and shadows.
      if(stage.quality==='high'&&++seen>40){slow=dt>.04?slow+1:Math.max(0,slow-1);if(slow>30)stage.degrade();}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    document.fonts?.load('900 40px "Comic Relief"').catch(()=>{});
    return()=>{cancelAnimationFrame(frame);observer.disconnect();director.cancel();stage.dispose();engine.current=null;okayRef.current?.();};
  },[audio]);
  useEffect(()=>{if(teamKey)engine.current?.stage.setTeams(teamKey.split(','));},[teamKey]);

  /** Card picture flies out of the ball, waits for OKAY, then leaves its colour on the ball. Resolves false if the pitch closed. */
  async function showCard(e,cardId){
    await e.director.revealCard(cardId,{reduced:latest.current.reduced});
    setOkay(true);await new Promise(done=>{okayRef.current=done;});
    okayRef.current=null;setOkay(false);if(engine.current!==e)return false;
    audio.fx('pop');return true;
  }
  const ballFor=(e,cardId)=>{
    const card=SOCCER_CARDS[cardId];if(!card?.ball)return;
    e.stage.setBallKind(card.ball);e.stage.setAura(card.color,.8);
  };
  const cues=(extra={})=>(name,data)=>{
    if(name==='label')setLabel({text:data.label,kind:data.kind,key:Date.now()});
    if(name==='impact'&&!latest.current.reduced){setFlash(data?.goal?.5:.25);setTimeout(()=>setFlash(0),90);}
    if(name==='final')setBanner('FINAL KICK!');
    if(name==='runup'||name==='kick')setBanner(null);
    if(name==='replayStart'){setReplay(true);setLabel(null);}
    if(name==='replayEnd')setReplay(false);
    extra[name]?.(data);
  };
  const begin=()=>{const e=engine.current;if(!e||busy.current)return null;busy.current=true;setPlaying(true);setLabel(null);setBanner(null);setScoreFx(null);setReplay(false);return e;};
  const end=()=>{busy.current=false;setPlaying(false);setReplay(false);setOkay(false);};

  useImperativeHandle(ref,()=>({
    ready:()=>!!engine.current,
    busy:()=>busy.current,
    /** Waiting view: the team's kicker and supporters, this kick's four zones on the goal, the ball in the card's colour. */
    setup({countryCode='TPE',variant=0,zones=[],cardId='normal'}={}){
      const e=engine.current;if(!e||busy.current)return;
      e.director.reset();e.stage.setTeam(countryCode,variant);e.stage.setZones(zones,null);e.stage.showZones(true);ballFor(e,cardId);
      setLabel(null);setBanner(null);setScoreFx(null);e.measure();
    },
    /** Golden Ball, Silver Ball or Cheeky Cat: the card reveal before the team aims. */
    async revealCard(cardId){
      const e=begin();if(!e)return {cancelled:true};
      try{e.stage.showZones(false);const shown=await showCard(e,cardId);if(!shown)return {cancelled:true};ballFor(e,cardId);e.stage.showZones(true);e.measure();return {cancelled:false};}
      finally{end();}
    },
    /**
     * Yellow or Red Card: reveal, then the referee's card and the team's score plate dropping.
     * request: {cardId, team:{name,score}, lost, onScore()}. Resolves {seconds, cancelled}.
     */
    async penalty({cardId,team,lost,onScore}){
      const e=begin();if(!e)return {cancelled:true};
      try{
        e.stage.showZones(false);if(!await showCard(e,cardId))return {cancelled:true};
        const result=await e.director.play(null,{tier:'special',reduced:latest.current.reduced,card:{id:cardId,team,lost},
          onCue:cues({cardScore:()=>{setScoreFx({type:'lose',from:team.score,to:team.score-lost,key:Date.now()});onScore?.();}})});
        return {seconds:result.seconds,cancelled:!!result.cancelled};
      }finally{end();}
    },
    /**
     * One kick the rules already decided.
     * request: {zones, zone, keeperZone, goal, cardId, points, final, onImpact()}. Resolves {seconds, cancelled}.
     */
    async kick({zones,zone,keeperZone,goal,cardId='normal',points=0,final=false,onImpact}){
      const e=begin();if(!e)return {cancelled:true};
      try{
        const target=zones.find(z=>z.id===zone)||zones[0],guess=zones.find(z=>z.id===keeperZone)||target,g=zoneRect(guess);
        const cat=cardId==='miss',outcome=cat?'cat':goal?'goal':'save',card=cardId!=='normal'?{id:cardId}:undefined;
        e.stage.setZones(zones,target.id);e.stage.showZones(false);
        const recording=planKick({target:aimPoint(target),outcome,power:card?.85:.6});
        let told=false;const tell=()=>{if(!told){told=true;onImpact?.();}};
        const result=await e.director.play(recording,{tier:card||final?'special':'normal',final,reduced:latest.current.reduced,keeper:{x:g.cx,y:g.cy},
          label:goal?`GOAL! +${points}`:cat?'MEOW! NO GOAL':'SAVED!',card,onCue:cues({label:tell,impact:tell})});
        tell();
        return {seconds:result.seconds,cancelled:!!result.cancelled};
      }finally{end();}
    },
    /** Full time: long whistle, roar, lights and fireworks. */
    winner(){
      const e=engine.current;if(!e)return;
      audio.whistle(true);audio.roar(1);e.stage.cheer(1);e.stage.lightShow(1);e.stage.supporters.forEach(dog=>dog.set({pose:'cheer'}));e.stage.kicker.set({pose:'cheer'});
      if(!latest.current.reduced)for(let i=0;i<4;i++)audio.firework(.5+i*.45);
    },
    clear(){setLabel(null);setBanner(null);setScoreFx(null);},
  }),[audio]);

  const tappable=aiming&&!playing;
  return <div className="b3-stage b3-lane" ref={wrapRef}>
    <canvas ref={canvasRef} aria-label="3D soccer pitch"/>
    {tappable&&rects.map(r=><button key={r.id} type="button" className="s3-zone" aria-label={`Shoot zone ${r.id}`} style={{left:`${r.left*100}%`,top:`${r.top*100}%`,width:`${r.width*100}%`,height:`${r.height*100}%`}} onClick={()=>latest.current.onZone?.(r.id)}/>)}
    {children}
    <ShowOverlays label={label} replay={replay} banner={banner} scoreFx={scoreFx} flash={flash} onOkay={okay?()=>okayRef.current?.():null}/>
  </div>;
}
