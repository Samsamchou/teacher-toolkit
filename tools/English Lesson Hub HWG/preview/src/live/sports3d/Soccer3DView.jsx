// The single-player 3D soccer panel: borrows the lesson's one 3D pitch (soccer-host.js), puts tappable goal zones on
// top and plays the kick the server already decided. The card, dice and score text stay in SportRewards under it.
import React,{useEffect,useRef,useState} from 'react';
import {ShowOverlays} from './ShowOverlays.jsx';
import './sports3d.css';
import './sports3d-frame.css';

const cardLabel=r=>r.cardId==='miss'?'MEOW! NO SHOT':r.cardId==='lose5'?`YELLOW CARD ${r.points}`:r.cardId==='lose10'?`RED CARD ${r.points}`:null;

/**
 * turn: the pending turn (or the last one); r: its result (cardId, layout, countryCode, shot, points, resolved).
 * blocked: zones cannot be tapped; onKick(zone); onShow(playing) tells SportRewards when the kick show starts and ends.
 */
export default function Soccer3DView({turn,r,countryCode,reduced,muted,volume,blocked,onKick,onShow}){
  const wrapRef=useRef(null),[host,setHost]=useState(null),[rects,setRects]=useState([]),[label,setLabel]=useState(null),[flash,setFlash]=useState(0),[playing,setPlaying]=useState(false);
  const seenAim=useRef(null),shown=useRef(null),latest=useRef({});latest.current={onShow,reduced,muted,volume};
  useEffect(()=>{let alive=true;import('./soccer-host.js').then(m=>{if(alive)setHost(m.getSoccerHost());});return()=>{alive=false;};},[]);
  // The pitch moves into this panel and leaves it (without being destroyed) when the panel closes.
  useEffect(()=>{
    if(!host)return;
    host.attach(wrapRef.current,()=>setRects(host.zoneRects()));
    window.__soccer3dLiteQA={host,get manual(){return host.manual;},set manual(v){host.manual=v;}};
    return()=>{host.director.cancel();host.detach();};
  },[host]);
  useEffect(()=>{host?.audio.configure({muted,volume:Math.min(1,(volume??.65)*1.3)});},[host,muted,volume]);
  const unlock=()=>{const a=host?.audio;if(!a)return;a.unlock().then(ok=>{if(ok){a.configure({muted:latest.current.muted,volume:Math.min(1,(latest.current.volume??.65)*1.3)});a.load();}}).catch(()=>{});};

  // Waiting view for this turn (or the next one), and the text for a card that ends the turn without a kick.
  const setupKey=`${turn?.id||'none'}:${r?.layout??0}:${r?.cardId||'normal'}:${r?.countryCode||countryCode}`;
  useEffect(()=>{
    if(!host||playing)return;
    if(r&&!r.shot)seenAim.current=turn?.id;
    if(r?.shot&&shown.current===`${turn.id}:${r.step}`)return;
    host.setup({countryCode:r?.countryCode||countryCode,layout:r?.layout||0,cardId:r?.cardId||'normal'});
    setRects(host.zoneRects());
    const text=r&&r.resolved&&!r.shot?cardLabel(r):null;
    setLabel(text?{text,kind:'miss',key:setupKey}:null);
    if(text&&turn&&seenAim.current!==`said:${turn.id}`){seenAim.current=`said:${turn.id}`;host.audio.groan();}
  },[host,setupKey]);

  // A kick: played once, only if this panel saw the turn before the kick (a reload just shows the result).
  const shotKey=r?.shot?`${turn.id}:${r.step}`:null;
  useEffect(()=>{
    if(!host||!shotKey||shown.current===shotKey)return;
    shown.current=shotKey;
    if(seenAim.current!==turn.id){setLabel({text:r.shot.goal?`GOAL! +${r.points}`:'SAVED!',kind:r.shot.goal?'good':'miss',key:shotKey});latest.current.onShow?.(false);return;}
    setPlaying(true);setLabel(null);latest.current.onShow?.(true);
    host.kick({layout:r.layout,zone:r.shot.zone,keeperZone:r.shot.keeperZone,goal:r.shot.goal,points:r.points,reduced:latest.current.reduced,
      onCue:(name,data)=>{
        if(name==='label')setLabel({text:data.label,kind:data.kind,key:Date.now()});
        if(name==='impact'&&!latest.current.reduced){setFlash(data?.goal?.45:.2);setTimeout(()=>setFlash(0),90);}
      }}).finally(()=>{setPlaying(false);latest.current.onShow?.(false);});
  },[host,shotKey]);

  const aiming=r&&!r.resolved&&!blocked&&!playing;
  return <div className="lh-soccer-stage s3d-view b3-lane" ref={wrapRef} onPointerDown={unlock} data-ready={host?'yes':'no'}>
    {aiming&&rects.map(z=><button key={z.id} type="button" className="s3-zone s3d-zone" aria-label={`Shoot zone ${z.id}`} style={{left:`${z.left*100}%`,top:`${z.top*100}%`,width:`${z.width*100}%`,height:`${z.height*100}%`}} onClick={()=>{unlock();onKick(z.id);}}><b>{z.id}</b></button>)}
    <ShowOverlays label={label} flash={flash}/>
  </div>;
}
