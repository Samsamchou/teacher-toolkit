// The single-player 3D bowling panel: borrows the lesson's one 3D lane (bowling-host.js), shows the aim zones as
// big buttons along the bottom and plays each roll the server already decided. ROLL / POWER UP, the card and the
// score text stay in SportRewards under it.
import React,{useEffect,useRef,useState} from 'react';
import {ShowOverlays} from './ShowOverlays.jsx';
import './sports3d.css';
import './sports3d-frame.css';

const ZONE_COLORS=['#f03596','#29b7e5','#ffe33d','#e11b71','#873fea'];

/**
 * turn: the pending turn (or the last one); r: its result ({session, plan, beforePins, skin, ...}); pending: a turn is open.
 * zone/setZone: the chosen aim zone (kept by SportRewards for the ROLL button); onShow(playing) when a roll show starts and ends.
 */
export default function Bowling3DView({turn,r,pending,skin,zone,setZone,reduced,muted,volume,blocked,onShow}){
  const wrapRef=useRef(null),[host,setHost]=useState(null),[label,setLabel]=useState(null),[flash,setFlash]=useState(0),[playing,setPlaying]=useState(false);
  const seen=useRef(new Set()),shown=useRef(null),latest=useRef({});latest.current={onShow,reduced,muted,volume};
  const active=r?.session?.active,aiming=pending&&active&&!r?.resolved;
  useEffect(()=>{let alive=true;import('./bowling-host.js').then(m=>{if(alive)setHost(m.getBowlingHost());});return()=>{alive=false;};},[]);
  useEffect(()=>{
    if(!host)return;
    host.attach(wrapRef.current);
    window.__bowling3dLiteQA={host,get manual(){return host.manual;},set manual(v){host.manual=v;}};
    return()=>{host.director.cancel();host.detach();};
  },[host]);
  useEffect(()=>{host?.audio.configure({muted,volume:Math.min(1,(volume??.65)*1.3)});},[host,muted,volume]);
  const unlock=()=>{const a=host?.audio;if(!a)return;a.unlock().then(ok=>{if(ok){a.configure({muted:latest.current.muted,volume:Math.min(1,(latest.current.volume??.65)*1.3)});a.load();}}).catch(()=>{});};

  // Waiting view: the pins still standing, the ball on the chosen zone, the zones and the +1 token.
  const remaining=active?.remainingPins||[0,1,2,3,4,5,6,7,8,9];
  const setupKey=`${turn?.id||'none'}:${r?.step??0}:${remaining.join('')}:${aiming?active.zoneCount:0}:${zone}:${active?.tokenZone||0}:${r?.skin??skin}`;
  useEffect(()=>{
    if(!host||playing)return;
    if(aiming)seen.current.add(`${turn.id}:${r.step}`);
    if(r?.plan&&shown.current===`${turn.id}:${r.step}`&&!aiming)return;
    host.setup({remaining:aiming?remaining:r?.plan?remaining:[0,1,2,3,4,5,6,7,8,9],skin:r?.skin??skin,zoneCount:aiming?active.zoneCount:0,zone,tokenZone:aiming?active.tokenZone:null});
  },[host,setupKey,playing]);

  // A roll: played once, only if this panel saw the lane before it (a reload just shows the pins left standing).
  const rollKey=r?.plan?`${turn.id}:${r.step}`:null;
  useEffect(()=>{
    if(!host||!rollKey||shown.current===rollKey)return;
    shown.current=rollKey;
    if(!seen.current.has(`${turn.id}:${r.step-1}`)){setLabel({text:r.plan.label,kind:'ok',key:rollKey});latest.current.onShow?.(false);return;}
    setPlaying(true);setLabel(null);latest.current.onShow?.(true);
    host.roll({plan:r.plan,remaining:r.beforePins,skin:r.skin??skin,seed:(turn.id.length*7919+r.step*131)>>>0,reduced:latest.current.reduced,
      onCue:(name,data)=>{
        if(name==='label')setLabel({text:data.label,kind:data.kind,key:Date.now()});
        if(name==='impact'&&!latest.current.reduced){setFlash(.3);setTimeout(()=>setFlash(0),90);}
      }}).finally(()=>{setPlaying(false);latest.current.onShow?.(false);});
  },[host,rollKey]);

  const count=aiming?active.zoneCount:0;
  return <div className="lh-bowling-stage s3d-view b3-lane" ref={wrapRef} onPointerDown={unlock} data-ready={host?'yes':'no'}>
    {count>0&&!playing&&<div className="s3d-aim" role="group" aria-label="Choose a bowling lane">{Array.from({length:count},(_,i)=>
      <button key={i} type="button" disabled={blocked} aria-pressed={zone===i+1} aria-label={`Aim zone ${i+1}`} style={{'--zone':ZONE_COLORS[i%5]}} onClick={()=>{unlock();setZone(i+1);}}>{i+1}</button>)}</div>}
    <ShowOverlays label={label} flash={flash}/>
  </div>;
}
