// The single-player 3D basketball panel: borrows the lesson's one 3D court (basket-host.js) and plays each shot the
// server already decided. The 1 / 2 / 3-point buttons, the animal picker and the score stay in RewardGames.
import React,{useEffect,useRef,useState} from 'react';
import {ShowOverlays} from './ShowOverlays.jsx';
import './sports3d.css';
import './sports3d-frame.css';

/** active: the pending turn ({id, result:{shot, hit, points}}), or null; animal: index in RewardGames' list; onShow(playing). */
export default function Basket3DView({active,animal,reduced,muted,volume,onShow}){
  const wrapRef=useRef(null),[host,setHost]=useState(null),[label,setLabel]=useState(null),[flash,setFlash]=useState(0),[playing,setPlaying]=useState(false);
  const shown=useRef(null),latest=useRef({});latest.current={onShow,reduced,muted,volume};
  useEffect(()=>{let alive=true;import('./basket-host.js').then(m=>{if(alive)setHost(m.getBasketHost());});return()=>{alive=false;};},[]);
  useEffect(()=>{
    if(!host)return;
    host.attach(wrapRef.current);
    window.__basket3dLiteQA={host,get manual(){return host.manual;},set manual(v){host.manual=v;}};
    return()=>{host.director.cancel();host.detach();};
  },[host]);
  useEffect(()=>{host?.audio.configure({muted,volume:Math.min(1,(volume??.65)*1.3)});},[host,muted,volume]);
  const unlock=()=>{const a=host?.audio;if(!a)return;a.unlock().then(ok=>{if(ok){a.configure({muted:latest.current.muted,volume:Math.min(1,(latest.current.volume??.65)*1.3)});a.load();}}).catch(()=>{});};
  useEffect(()=>{if(host&&!playing&&!active)host.setup({animal,spot:host.spot});},[host,animal,!!active,playing]);
  // A shot is played once; the panel tells RewardGames when it ends so the turn can be finished.
  useEffect(()=>{
    if(!host||!active||shown.current===active.id)return;
    shown.current=active.id;setPlaying(true);setLabel(null);latest.current.onShow?.(true);
    host.shoot({result:active.result,animal,reduced:latest.current.reduced,onCue:(name,data)=>{
      if(name==='label')setLabel({text:data.label,kind:data.kind,key:Date.now()});
      if(name==='impact'&&!latest.current.reduced){setFlash(.3);setTimeout(()=>setFlash(0),90);}
    }}).finally(()=>{setPlaying(false);latest.current.onShow?.(false);});
  },[host,active?.id]);
  return <div className="lh-reward-court s3d-view b3-lane" ref={wrapRef} onPointerDown={unlock} data-ready={host?'yes':'no'}>
    <ShowOverlays label={label} flash={flash}/>
  </div>;
}
