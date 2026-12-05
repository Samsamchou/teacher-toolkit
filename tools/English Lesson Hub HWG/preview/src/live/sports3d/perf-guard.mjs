// Watches how fast a 3D show really draws on this device (RDQ spec 2026-12-04, risk: old iPads).
// Only frames drawn while a show plays and the page is visible count; the first half second of each show is skipped
// (the device is still preparing the picture). After 3 seconds of show time under SLOW_FPS:
//   step 1 — draw fewer pixels (the host's lowRes flag);  step 2 — still slow: this device uses the 2D games from
//   the next turn on (a turn already played in 3D finishes in 3D). The choice is kept for 7 days; ?3d=1 resets it.
// A gap longer than MAX_GAP seconds between two frames means the page was paused (not drawn), so it is skipped;
// shorter gaps count, so even a device drawing one frame every few seconds is caught.
export const SLOW_FPS=18,WINDOW=3,WARMUP=.5,MAX_GAP=5;
const KEY='lh-3d-slow',KEEP=7*864e5,listeners=new Set();
let slowNow=false;

const storage=()=>{try{return globalThis.localStorage||null;}catch{return null;}};
const forced=()=>{try{return new URLSearchParams(globalThis.location?.search||'').has('3d');}catch{return false;}};
if(forced())storage()?.removeItem(KEY);

export function isSlowDevice(){
  if(slowNow)return true;if(forced())return false;
  try{const v=JSON.parse(storage()?.getItem(KEY)||'null');return !!v&&Date.now()-v.at<KEEP;}catch{return false;}
}
export function markSlowDevice(fps){
  slowNow=true;try{storage()?.setItem(KEY,JSON.stringify({at:Date.now(),fps:Math.round(fps*10)/10}));}catch{}
  console.info(`3D runs at about ${Math.round(fps)} frames a second here; the 2D games are used from the next turn.`);
  for(const f of listeners)f();
}
/** Calls back when this device is marked slow; returns the unsubscribe function. */
export function onSlowDevice(callback){listeners.add(callback);return()=>listeners.delete(callback);}

/**
 * One guard per 3D host. frame(now, playing) after every drawn frame; onLowRes() is called once at step 1.
 * Returns the measured frames a second when a window closes (for checks), else null.
 */
export function createGuard({onLowRes,slowFps=SLOW_FPS,windowSeconds=WINDOW}={}){
  let last=null,showTime=0,time=0,frames=0,level=0;
  const guard={
    get level(){return level;},
    frame(now,playing){
      if(!playing||level>=2||forced()||globalThis.document?.hidden){last=null;if(!playing)showTime=0;return null;}
      if(last===null){last=now;return null;}
      const gap=(now-last)/1000;last=now;showTime+=gap;
      if(showTime<WARMUP||gap>MAX_GAP)return null; // getting ready, or the page was paused
      time+=gap;frames++;
      if(time<windowSeconds)return null;
      const fps=frames/time;time=0;frames=0;
      if(fps<slowFps){level++;if(level===1)onLowRes?.();else markSlowDevice(fps);}
      return fps;
    },
  };
  return guard;
}
/** Pixel ratio for a host that was told to draw fewer pixels (about 0.4 megapixels, never above 1). */
export const lowResRatio=(width,height)=>Math.min(1,globalThis.devicePixelRatio||1,Math.sqrt(4e5/(width*height)));
