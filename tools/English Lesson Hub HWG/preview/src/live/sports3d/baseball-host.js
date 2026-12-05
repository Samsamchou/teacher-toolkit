// One 3D ballpark for the whole lesson (same idea as soccer-host.js): built once while the student answers, kept in
// memory and moved into each game panel. iPad settings: no glow or shadows, at most 30 frames a second, no rain.
// Single player: always a right-handed batter (red) against a blue fielding team; one swing per turn.
import {BaseballStage} from './baseball-stage.js';
import {BaseballDirector} from './baseball-director.js';
import {BaseballAudio,BASEBALL3D_SAMPLES} from './baseball-audio.js';
import {artReady} from './baseball-players.js';
import {createGuard,lowResRatio} from './perf-guard.mjs';

const FRAME=1/30;
const prefetch=()=>Promise.all([...new Set(Object.values(BASEBALL3D_SAMPLES))].map(url=>fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)));
/** The HOME RUN slot's chance printed on the wall (the power zone adds 15 when it points straight at it). */
export const homeRunChance=({wall,power})=>50+(power&&wall?.[power-1]==='HR'?15:0);

let host=null;
function createHost(){
  const canvas=document.createElement('canvas');canvas.className='s3d-canvas';canvas.setAttribute('aria-label','3D baseball park');
  const stage=new BaseballStage(canvas,{quality:'low'}),audio=new BaseballAudio(),director=new BaseballDirector(stage,audio);
  const h={canvas,stage,audio,director,parent:null,observer:null,manual:false,frames:0};
  // Slow device: first fewer pixels, then 2D from the next turn (perf-guard.mjs).
  h.guard=createGuard({onLowRes:()=>{h.lowRes=true;h.resize();}});
  let last=performance.now(),since=0;
  const tick=now=>{
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(h.parent&&!document.hidden&&!h.manual){since+=dt;if(since>=FRAME-.002){const step=Math.min(.05,since);since=0;director.update(step);stage.update(step);stage.render();h.frames++;h.guard.frame(now,!!director.active);}}
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  h.step=seconds=>{for(let t=0;t<seconds-1e-6;t+=1/30){director.update(1/30);stage.update(1/30);}stage.render();};
  h.resize=()=>{if(!h.parent)return;const r=h.parent.getBoundingClientRect();const w=Math.max(240,r.width),hh=Math.max(160,r.height);stage.resize(w,hh,h.lowRes?lowResRatio(w,hh):undefined);if(!director.active)director.idle(true);stage.render();};
  h.attach=element=>{if(h.parent!==element){h.detach();element.prepend(canvas);h.parent=element;h.observer=new ResizeObserver(h.resize);h.observer.observe(element);}h.resize();};
  h.detach=()=>{h.observer?.disconnect();h.observer=null;if(canvas.parentNode)canvas.parentNode.removeChild(canvas);h.parent=null;};
  /**
   * The park for one turn (the server's {wall, fielders, power}); aim=true draws the seven hit arrows on the grass.
   * Without a turn the wall shows a plain 1–7 practice layout.
   */
  h.setup=({wall=[1,2,3,10,3,2,1],fielders=[2,4,6],power=null,aim=false}={})=>{
    if(director.active)return;
    stage.setWall(wall,{chance:homeRunChance({wall,power})});stage.fielderSlots=[...fielders];stage.placeForPitch();
    stage.setAim(aim?{curve:0,power}:null);director.idle(true);if(h.parent)stage.render();
  };
  /** One swing the server already decided (result.hit: {zone, slot, curve, power, homeRun, cleared, wall}). Resolves when the show ends. */
  h.hit=({result,reduced,onCue})=>{
    director.cancel();
    stage.setWall(result.wall,{chance:homeRunChance(result)});stage.fielderSlots=[...result.fielders];stage.placeForPitch();stage.setAim(null);
    if(result.hit.curve)audio.announce('Curve ball',.1);
    return director.playHit(result.hit,{fielders:result.fielders,curve:result.hit.curve},{reduced,onCue});
  };
  return h;
}
export function getBaseballHost(){host??=createHost();return host;}
export async function prepare(){
  const h=getBaseballHost();
  // Sounds and the eight player pictures (WebP, /live-3d/baseball/players-v1/) download in the background before the game opens.
  await Promise.all([prefetch(),artReady]);
  h.setup({});h.stage.resize(640,360);h.stage.render();return true;
}
