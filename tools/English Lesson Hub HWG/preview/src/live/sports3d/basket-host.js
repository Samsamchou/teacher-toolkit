// One 3D basketball court for the whole lesson (same idea as soccer-host.js): built once while the student answers,
// kept in memory and moved into each game panel. iPad settings: no glow or shadows, at most 30 frames a second.
// Only the sheet of the animal on court is downloaded (the same WebP files the 2D court already uses).
import {BasketStage} from './basket-stage.js';
import {BasketDirector} from './basket-director.js';
import {BasketAudio,BASKET3D_SAMPLES} from './basket-audio.js';
import {planShot} from './basket-shots.mjs';
import {HOLD} from './basket-hold.mjs';
import {createGuard,lowResRatio} from './perf-guard.mjs';

const FRAME=1/30;
/** Lesson Hub's animal list (RewardGames.jsx) by index → the 3D court's animal ids. */
export const ANIMAL_IDS=['cat','dog','rabbit','panda','fox','penguin'];
const prefetch=()=>Promise.all([...new Set([...Object.values(BASKET3D_SAMPLES),HOLD.url,'/live-games/basketball/cat-dog.webp'])]
  .map(url=>fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)));

let host=null;
function createHost(){
  const canvas=document.createElement('canvas');canvas.className='s3d-canvas';canvas.setAttribute('aria-label','3D basketball court');
  const stage=new BasketStage(canvas,{quality:'low'}),audio=new BasketAudio(),director=new BasketDirector(stage,audio);
  const h={canvas,stage,audio,director,parent:null,observer:null,manual:false,frames:0,spot:2};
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
  h.resize=()=>{if(!h.parent)return;const r=h.parent.getBoundingClientRect();const w=Math.max(240,r.width),hh=Math.max(160,r.height);stage.resize(w,hh,h.lowRes?lowResRatio(w,hh):undefined);if(!director.active)director.idle(h.spot);stage.render();};
  h.attach=element=>{if(h.parent!==element){h.detach();element.prepend(canvas);h.parent=element;h.observer=new ResizeObserver(h.resize);h.observer.observe(element);}h.resize();};
  h.detach=()=>{h.observer?.disconnect();h.observer=null;if(canvas.parentNode)canvas.parentNode.removeChild(canvas);h.parent=null;};
  /** Waiting view: the chosen animal on the spot, holding the ball. */
  h.setup=({animal=0,spot=2}={})=>{
    if(director.active)return;
    h.spot=spot;stage.setPlayer(ANIMAL_IDS[animal]||'cat');director.reset(spot);if(h.parent)stage.render();
  };
  /** One shot the server already decided ({shot: 1–3, hit, points}). Resolves when the show ends. */
  h.shoot=({result,animal=0,reduced,onCue})=>{
    h.spot=result.shot;stage.setPlayer(ANIMAL_IDS[animal]||'cat');director.reset(result.shot);
    const recording=planShot({points:result.shot,hit:result.hit});
    return director.play(recording,{points:result.shot,tier:'normal',reduced,label:result.hit?`+${result.points}`:'MISS',onCue});
  };
  return h;
}
export function getBasketHost(){host??=createHost();return host;}
export async function prepare(){
  const h=getBasketHost();await prefetch();
  h.setup({});h.stage.resize(640,360);h.stage.render();return true;
}
