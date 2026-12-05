// One 3D bowling lane for the whole lesson (same idea as soccer-host.js): built once while the student answers,
// kept in memory and moved into each game panel. iPad settings: no glow or shadows, at most 30 frames a second.
// The pins fall exactly as the server decided (bowling-script.mjs); there is no physics engine on the iPad.
import {BowlingStage} from './bowling-stage.js';
import {ShotDirector} from './bowling-director.js';
import {Bowling3DAudio} from './audio3d.js';
import {laneX} from './bowling-physics.mjs';
import {scriptedShot} from './bowling-script.mjs';
import {zoneCenter} from '../sports-source/bowling-motion.mjs';
import {createGuard,lowResRatio} from './perf-guard.mjs';

const FRAME=1/30,clip=file=>`/live-3d/bowling/audio-v1/${file}`;
export const BOWLING_LITE_SAMPLES={roll:clip('roll.mp3'),strike:clip('strike.mp3'),pins:clip('pins.mp3'),
  pin_hit_1:clip('pin-hit-1.mp3'),pin_hit_2:clip('pin-hit-2.mp3'),pin_hit_3:clip('pin-hit-3.mp3'),pin_hit_4:clip('pin-hit-1.mp3'),pin_hit_5:clip('pin-hit-2.mp3'),pin_hit_6:clip('pin-hit-3.mp3'),
  cheer:clip('cheer.mp3'),cheer_big:clip('cheer-big.mp3'),aww:clip('aww.mp3'),
  voice_strike:clip('voice-strike.mp3'),voice_spare:clip('voice-spare.mp3'),voice_nice_shot:clip('voice-nice-shot.mp3'),voice_gutter_ball:clip('voice-gutter-ball.mp3')};
class BowlingLiteAudio extends Bowling3DAudio{load(entries=BOWLING_LITE_SAMPLES){return super.load(entries);}}
const prefetch=()=>Promise.all([...new Set(Object.values(BOWLING_LITE_SAMPLES))].map(url=>fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)));

let host=null;
function createHost(){
  const canvas=document.createElement('canvas');canvas.className='s3d-canvas';canvas.setAttribute('aria-label','3D bowling lane');
  const stage=new BowlingStage(canvas,{quality:'low'}),audio=new BowlingLiteAudio(),director=new ShotDirector(stage,audio);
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
  h.resize=()=>{if(!h.parent)return;const r=h.parent.getBoundingClientRect();const w=Math.max(240,r.width),hh=Math.max(160,r.height);stage.resize(w,hh,h.lowRes?lowResRatio(w,hh):undefined);if(!director.active)director.idle(0);stage.render();};
  h.attach=element=>{if(h.parent!==element){h.detach();element.prepend(canvas);h.parent=element;h.observer=new ResizeObserver(h.resize);h.observer.observe(element);}h.resize();};
  h.detach=()=>{h.observer?.disconnect();h.observer=null;if(canvas.parentNode)canvas.parentNode.removeChild(canvas);h.parent=null;};
  /** Waiting view: the standing pins, the student's ball on the chosen zone, the numbered zones and the +1 token. */
  h.setup=({remaining=[0,1,2,3,4,5,6,7,8,9],skin=0,zoneCount=0,zone=1,tokenZone=null}={})=>{
    if(director.active)return;
    director.resetCards();stage.setBall(skin);stage.resetRack(remaining,zoneCount?laneX(zoneCenter(zone,zoneCount)):0);director.idle(0);
    stage.setZones(zoneCount,zone,tokenZone);if(h.parent)stage.render();
  };
  /** One roll the server already decided. Resolves when the show ends. */
  h.roll=({plan,remaining,skin=0,seed=1,reduced,onCue})=>{
    const t=plan.trajectory||{startX:.5,endX:.5};
    stage.setBall(skin);stage.resetRack(remaining,laneX(t.startX));stage.setZones(0);
    const recording=scriptedShot({remaining,fallen:plan.fallenPins,startFraction:t.startX,endFraction:t.endX,seed});
    const kind=plan.label==='STRIKE!'?'strike':plan.label==='SPARE!'?'spare':undefined;
    return director.play(recording,{tier:'normal',label:plan.label,reduced,skin,celebration:kind,announce:kind?undefined:false,onCue});
  };
  return h;
}
export function getBowlingHost(){host??=createHost();return host;}
export async function prepare(){
  const h=getBowlingHost();await prefetch();
  h.setup({});h.stage.resize(640,360);h.stage.render();return true;
}
