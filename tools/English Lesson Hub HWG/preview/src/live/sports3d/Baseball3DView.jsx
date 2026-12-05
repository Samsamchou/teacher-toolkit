// The single-player 3D baseball panel: borrows the lesson's one 3D ballpark (baseball-host.js), shows the seven hit
// zones as buttons along the bottom and plays the swing the server already decided. The score text stays in SportRewards.
import React,{useEffect,useRef,useState} from 'react';
import {ShowOverlays} from './ShowOverlays.jsx';
import './sports3d.css';
import './sports3d-frame.css';

const ZONE_COLOR='#3d8bff',POWER_COLOR='#ff8a1f';
/** Text left on screen for a swing that is shown without its show (after a reload). */
export const hitLabel=r=>r.hit.homeRun?(r.hit.cleared?`HOME RUN! +${r.points}`:`CAUGHT! +${r.points}`):`+${r.points}`;

/**
 * turn: the pending turn (or the last one); r: its result ({wall, fielders, power, hit, points, resolved});
 * blocked: zones cannot be tapped; onHit(zone); onShow(playing) tells SportRewards when the swing show starts and ends.
 */
export default function Baseball3DView({turn,r,reduced,muted,volume,blocked,onHit,onShow}){
  const wrapRef=useRef(null),[host,setHost]=useState(null),[label,setLabel]=useState(null),[flash,setFlash]=useState(0),[playing,setPlaying]=useState(false);
  const seenAim=useRef(null),shown=useRef(null),latest=useRef({});latest.current={onShow,reduced,muted,volume};
  useEffect(()=>{let alive=true;import('./baseball-host.js').then(m=>{if(alive)setHost(m.getBaseballHost());});return()=>{alive=false;};},[]);
  useEffect(()=>{
    if(!host)return;
    host.attach(wrapRef.current);
    window.__baseball3dLiteQA={host,get manual(){return host.manual;},set manual(v){host.manual=v;}};
    return()=>{host.director.cancel();host.detach();};
  },[host]);
  useEffect(()=>{host?.audio.configure({muted,volume:Math.min(1,(volume??.65)*1.3)});},[host,muted,volume]);
  const unlock=()=>{const a=host?.audio;if(!a)return;a.unlock().then(ok=>{if(ok){a.configure({muted:latest.current.muted,volume:Math.min(1,(latest.current.volume??.65)*1.3)});a.load();}}).catch(()=>{});};

  const aiming=!!r&&!r.resolved&&!blocked&&!playing;
  // Waiting view for this turn: its wall numbers, fielders and the arrows on the grass.
  const setupKey=`${turn?.id||'none'}:${r?.wall?.join('')||''}:${r?.power||0}:${aiming}`;
  useEffect(()=>{
    if(!host||playing)return;
    if(r&&!r.resolved)seenAim.current=turn?.id;
    if(r?.hit&&shown.current===turn.id)return;
    host.setup(r?{wall:r.wall,fielders:r.fielders,power:r.power,aim:aiming}:{});
    if(!r?.hit)setLabel(null);
  },[host,setupKey,playing]);

  // A swing: played once, only if this panel saw the turn before the swing (a reload just shows the score).
  const hitKey=r?.hit?turn.id:null;
  useEffect(()=>{
    if(!host||!hitKey||shown.current===hitKey)return;
    shown.current=hitKey;
    if(seenAim.current!==turn.id){setLabel({text:hitLabel(r),kind:r.points>=5?'strike':'good',key:hitKey});latest.current.onShow?.(false);return;}
    setPlaying(true);latest.current.onShow?.(true);
    // A curve ball bends the arrows the student saw, so say so on screen as the pitch comes in.
    setLabel(r.hit.curve?{text:'CURVE BALL!',kind:'miss',key:`curve:${hitKey}`}:null);
    let said=null;
    host.hit({result:r,reduced:latest.current.reduced,onCue:(name,data)=>{
      if(name==='label'){said=data.label;setLabel({text:data.label,kind:data.kind,key:Date.now()});}
      if(name==='points'){const text=said?`${said} +${data.points}`:`+${data.points}`;setLabel({text,kind:said?(r.hit.cleared?'strike':'miss'):data.points>=5?'strike':'good',key:Date.now()});}
      if(name==='contact'&&!latest.current.reduced){setFlash(data?.power?.4:.2);setTimeout(()=>setFlash(0),90);}
    }}).finally(()=>{setPlaying(false);latest.current.onShow?.(false);});
  },[host,hitKey]);

  return <div className="lh-baseball-stage s3d-view b3-lane" ref={wrapRef} onPointerDown={unlock} data-ready={host?'yes':'no'}>
    {aiming&&<div className="s3d-aim s3d-hit" role="group" aria-label="Pick a hit zone">
      <small>Pick a hit zone</small>
      {Array.from({length:7},(_,i)=>{const zone=i+1,power=r.power===zone;
        return <button key={zone} type="button" aria-label={power?`Hit zone ${zone}, power shot`:`Hit zone ${zone}`} style={{'--zone':power?POWER_COLOR:ZONE_COLOR}} onClick={()=>{unlock();onHit(zone);}}>{zone}{power&&<i aria-hidden="true">🔥</i>}</button>;})}
    </div>}
    <ShowOverlays label={label} flash={flash}/>
  </div>;
}
