// The 3D ballpark with everything a Baseball game needs on top of it: the team banner, scores, the teacher's
// CORRECT / WRONG buttons, hit zones, base buttons, result card and the winner panel. The rules live in
// baseball-model.mjs: this component shows the current state and dispatches the teacher's choices.
// Used by the game (BaseballGame.jsx) and by the local pilot page.
import React,{useEffect,useImperativeHandle,useRef,useState} from 'react';
import {BaseballStage} from './stage.js';
import {BaseballDirector} from './director.js';
import {BaseballAudio} from './audio.js';
import {BASE_POS,WALL_R,slotAngle,polar} from './field.mjs';
import {currentTeam,rankTeams,winners,BASES,HOME_RUN,OUT_POINTS,POWER_BONUS,ZONES} from '../baseball-model.mjs';
import {ShowOverlays} from '../game3d/ShowOverlays.jsx';
import '../bowling3d/bowling3d.css';
import './baseball3d.css';

const signed=n=>n>0?`+${n}`:n<0?`−${Math.abs(n)}`:'0';

/**
 * props: game (state from baseball-model), dispatch(action), reduced, muted, volume (0–1), onNewGame() (winner panel),
 *   onError(error) when 3D cannot start.
 * ref: {unlock()} — call from a click outside the board (e.g. START) so sound is allowed; announce(text).
 */
export function BaseballBoard({ref,game,dispatch,reduced=false,muted=false,volume=.8,onNewGame,onError}){
  const canvasRef=useRef(null),wrapRef=useRef(null),engine=useRef(null),shown=useRef(''),stateRef=useRef(null),sound=useRef({});
  const [label,setLabel]=useState(null),[chip,setChip]=useState(null),[anchors,setAnchors]=useState(null),[layout,setLayout]=useState(0),[playing,setPlaying]=useState(false);
  stateRef.current=game;sound.current={muted,volume,onError,dispatch};
  const team=game.phase==='finished'?null:currentTeam(game),plan=game.plan,atBat=game.atBat;

  useEffect(()=>{
    let stage;
    try{stage=new BaseballStage(canvasRef.current);}catch(error){sound.current.onError?.(error);return;}
    const audio=new BaseballAudio(),director=new BaseballDirector(stage,audio);
    stage.onThunder=()=>audio.thunder();
    engine.current={stage,audio,director};
    const resize=()=>{const r=wrapRef.current.getBoundingClientRect();stage.resize(Math.max(320,r.width),Math.max(180,r.height));if(!director.active)director.idle(true);stage.render();setLayout(v=>v+1);};
    const observer=new ResizeObserver(resize);observer.observe(wrapRef.current);resize();
    let frame,last=performance.now(),slow=0,seen=0;
    // QA hook: window.__baseball3dQA.manual=true, then engine().step(seconds).
    engine.current.step=seconds=>{for(let t=0;t<seconds-1e-6;t+=1/60){director.update(1/60);stage.update(1/60);}stage.render();};
    window.__baseball3dQA={manual:false,...window.__baseball3dQA,engine:()=>engine.current,state:()=>stateRef.current,dispatch:action=>sound.current.dispatch(action)};
    const tick=now=>{
      const dt=Math.min(.05,(now-last)/1000);last=now;
      if(window.__baseball3dQA?.manual){stage.render();frame=requestAnimationFrame(tick);return;}
      director.update(dt);stage.update(dt);stage.render();
      if(stage.quality==='high'&&++seen>40){slow=dt>.04?slow+1:Math.max(0,slow-1);if(slow>30)stage.degrade();}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    document.fonts?.load('900 40px "Comic Relief"').then(()=>setLayout(v=>v+1)).catch(()=>{});
    return()=>{cancelAnimationFrame(frame);observer.disconnect();director.cancel();audio.dispose();stage.dispose();engine.current=null;};
  },[]);
  useEffect(()=>{engine.current?.audio.configure({muted,volume});},[muted,volume]);
  const unlock=()=>{
    const e=engine.current;if(!e)return;
    e.audio.unlock().then(()=>{e.audio.configure(sound.current);return e.audio.load();}).then(()=>{if(engine.current!==e)return;e.audio.park(true);e.audio.rain(!!stateRef.current.plan?.rain);}).catch(()=>{});
  };
  useImperativeHandle(ref,()=>({unlock,announce:(text,delay)=>engine.current?.audio.announce(text,delay),reset:()=>{engine.current?.director.cancel();shown.current='';}}),[]);

  // The park for this turn: team colours, wall points, fielders, weather; everyone in place for the pitch.
  const turnKey=`${game.config.seed}:${game.round}:${game.turn}`;
  useEffect(()=>{
    const e=engine.current;if(!e||!plan||!team)return;
    const fielding=game.teams[(game.turn+1)%game.teams.length],powerSlot=plan.power?Math.min(ZONES,Math.max(1,plan.power+plan.curve)):0;
    e.stage.setTeams(team.color,fielding.color,team.bats||(game.turn%2?'L':'R'));
    e.stage.setWall(plan.wall,{rain:plan.rain,chance:Math.round((HOME_RUN.chance+(powerSlot&&plan.wall[powerSlot-1]==='HR'?POWER_BONUS:0))*100)});
    e.stage.fielderSlots=[...plan.fielders];e.stage.setWeather(plan.rain);e.audio.rain(plan.rain);
    if(!e.director.active){e.stage.placeForPitch();e.director.idle(true);}
    if(game.phase==='base'&&atBat){const p=polar(WALL_R-2.4,slotAngle(atBat.slot));e.stage.ball.visible=true;e.stage.ball.position.set(p.x-.36,1.2,p.z+.05);}
    setLabel(null);setChip(game.phase==='base'&&atBat?{points:atBat.wall,key:turnKey}:null);
  },[turnKey,layout>0]);
  useEffect(()=>{engine.current?.stage.setAim(game.phase==='aim'?plan:null);},[game.phase,turnKey,layout]);
  useEffect(()=>{if(game.phase==='aim'&&plan?.curve)engine.current?.audio.announce('Curve ball',.1);},[game.phase,turnKey]);
  // Where the four base buttons sit on screen.
  useEffect(()=>{
    const e=engine.current;if(!e||game.phase!=='base')return;
    e.director.idle(true);e.stage.render();
    setAnchors(Object.fromEntries(BASES.map(base=>[base.id,e.stage.project(BASE_POS[base.id].x,base.id===4?.2:1.1,BASE_POS[base.id].z)])));
  },[game.phase,layout]);
  // The decided moments are shown once each; the rules move on when the show ends.
  useEffect(()=>{
    const e=engine.current,phase=game.phase;if(!e||!['strike','hit','run'].includes(phase))return;
    const key=`${turnKey}:${phase}`;if(shown.current===key)return;shown.current=key;
    const onCue=(name,data)=>{
      if(name==='label')setLabel({text:data.label,kind:data.kind,key:Date.now()});
      if(name==='points')setChip({points:data.points,final:!!data.final,key:Date.now()});
    };
    setPlaying(true);setLabel(null);
    (async()=>{
      await e.audio.unlock().catch(()=>false);e.audio.configure(sound.current);e.audio.load();
      const options={reduced,onCue};
      const result=phase==='strike'?await e.director.playStrike(options):phase==='hit'?await e.director.playHit(atBat,plan,options):await e.director.playRun(atBat,plan,options);
      if(engine.current!==e)return;
      setPlaying(false);
      if(result.cancelled){if(shown.current===key)shown.current='';return;}
      if(phase!=='hit')e.stage.placeForPitch();
      e.director.idle(true);if(phase!=='hit')setLabel(null);
      sound.current.dispatch({type:phase==='strike'?'STRIKE_DONE':phase==='hit'?'HIT_DONE':'RUN_DONE'});
    })();
  },[game.phase,turnKey,layout>0]);
  useEffect(()=>{
    const e=engine.current;if(game.phase!=='finished'||!e)return;
    e.stage.setWeather(false);e.audio.rain(false);e.stage.setAim(null);e.director.celebrate(reduced);e.audio.announce('Winner',.4);
  },[game.phase]);

  const result=game.phase==='result'&&atBat?(atBat.strikeout?{title:'STRIKE OUT',detail:'No hit this time.',total:0}
    :atBat.homeRun?(atBat.cleared?{title:'HOME RUN!',detail:`Over the wall: ${signed(HOME_RUN.points)}`,total:atBat.total}:{title:'CAUGHT!',detail:`Caught at the wall. Nice swing: ${signed(OUT_POINTS)}`,total:atBat.total})
    :atBat.safe?{title:'SAFE!',detail:`Wall ${signed(atBat.wall)}  +  ${BASES[atBat.base-1].name} base ${signed(atBat.basePoints)}`,total:atBat.total}
    :{title:'OUT!',detail:`Nice swing: ${signed(OUT_POINTS)}`,total:atBat.total}):null;
  const last=game.phase==='result'&&game.turn===game.teams.length-1&&game.round===game.rounds;

  return <div className="b3-stage bb-stage" ref={wrapRef} style={{containerType:'size'}} data-phase={game.phase} onPointerDown={unlock}>
    <canvas ref={canvasRef} aria-label="3D ballpark"/>
    <div className="bb-top">
      {team&&<div className="bb-team" style={{'--team':team.color}}><b>{team.name}</b><small>Round {game.round} / {game.rounds}</small></div>}
      {chip&&game.phase!=='question'&&game.phase!=='finished'&&<div className={`bb-chip ${chip.points<0?'bb-minus':''}`} key={chip.key}>{signed(chip.points)}</div>}
    </div>
    <ol className="bb-scores" aria-label="Scores">{game.teams.map((t,i)=><li key={t.id} className={team&&i===game.turn?'bb-on':''} style={{'--team':t.color}}><span>{t.name}</span><b>{t.score}</b></li>)}</ol>
    {plan&&['question','aim'].includes(game.phase)&&<div className="bb-events">{plan.rain&&<span className="bb-rain">RAIN!</span>}{plan.curve!==0&&<span className="bb-curve">CURVE BALL!</span>}{plan.power&&<span className="bb-power">POWER SHOT: {plan.power}</span>}</div>}
    {game.phase==='question'&&<div className="bb-bar bb-bar-answer"><p>Is the answer correct?</p><div><button type="button" className="bb-yes" onClick={()=>dispatch({type:'ANSWER',correct:true})}>✔ CORRECT</button><button type="button" className="bb-no" onClick={()=>dispatch({type:'ANSWER',correct:false})}>✘ WRONG</button></div></div>}
    {game.phase==='aim'&&<div className="bb-bar bb-bar-aim"><p>Pick a hit zone!</p><div className="bb-zones" role="group" aria-label="Hit zones">{Array.from({length:ZONES},(_,i)=>i+1).map(zone=>
      <button key={zone} type="button" className={plan.power===zone?'bb-zone bb-zone-power':'bb-zone'} aria-label={`Hit zone ${zone}${plan.power===zone?' power shot':''}`} onClick={()=>dispatch({type:'ZONE',zone})}>
        <i style={{transform:`rotate(${(slotAngle(Math.min(ZONES,Math.max(1,zone+plan.curve)))-slotAngle(zone))*120+slotAngle(zone)*45}deg)`}}>↑</i>{zone}</button>)}</div></div>}
    {game.phase==='base'&&anchors&&atBat?.chances&&<>
      <div className="bb-bar"><p>Run to which base?</p></div>
      {atBat.chances.map(base=><button key={base.id} type="button" className="bb-base" style={{left:`${anchors[base.id].x*100}%`,top:`${anchors[base.id].y*100}%`}} aria-label={`${base.name} base, ${signed(base.points)} points${plan.rain?'':`, ${Math.round(base.chance*100)} percent safe`}`} onClick={()=>dispatch({type:'BASE',base:base.id})}>
        <span><b>{base.name}</b><em>{signed(base.points)}</em></span>
        <span className="bb-meter">{plan.rain?<strong>?</strong>:<><i style={{width:`${base.chance*100}%`,background:base.chance>.7?'#2fcf5b':base.chance>.45?'#ffd21f':'#ff8a1f'}}/><strong>{Math.round(base.chance*100)}%</strong></>}</span>
      </button>)}
    </>}
    {result&&!playing&&<div className="bb-result"><h2>{result.title}</h2><p>{result.detail}</p><strong className={result.total<0?'bb-minus':''}>{signed(result.total)}</strong>
      <button type="button" className="bb-next" autoFocus onClick={()=>dispatch({type:'NEXT'})}>{last?'FINISH ▶':'NEXT ▶'}</button></div>}
    {game.phase==='finished'&&<div className="bb-result bb-final"><h2>{winners(game).length>1?'TIE!':'WINNER!'}</h2><p>{winners(game).map(t=>t.name).join(' & ')}</p>
      <ol>{rankTeams(game).map(t=><li key={t.id} style={{'--team':t.color}}><span>{t.name}</span><b>{t.score}</b></li>)}</ol>
      <div><button type="button" className="bb-next" onClick={()=>dispatch({type:'ADD_ROUNDS',rounds:1})}>+ ADD ROUND</button>{onNewGame&&<button type="button" className="bb-next bb-again" onClick={onNewGame}>NEW GAME</button>}</div></div>}
    <ShowOverlays label={label} flash={0}/>
  </div>;
}
