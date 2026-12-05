// One 3D soccer pitch for the whole lesson. It is built once (while the student answers the first question),
// kept in memory between turns and moved into each new game panel, so a turn never downloads or rebuilds anything.
// iPad settings: no glow or shadows, at most 30 frames a second, nothing drawn while the panel is closed.
import {SoccerStage} from './soccer-stage.js';
import {SoccerDirector} from './soccer-director.js';
import {SoccerAudio,prefetchSoccerAudio} from './soccer-audio.js';
import {planKick,aimPoint,zoneRect} from './kicks.mjs';
import {dogTexture} from './dogs.js';
import {goalLayout} from '../sports-source/worldpup-layouts.mjs';
import {createGuard,lowResRatio} from './perf-guard.mjs';

const FRAME=1/30;
let host=null;

export const zonesFor=layout=>goalLayout({config:{seed:layout||0},history:[]}).zones;

function createHost(){
  const canvas=document.createElement('canvas');canvas.className='s3d-canvas';canvas.setAttribute('aria-label','3D soccer pitch');
  const stage=new SoccerStage(canvas,{quality:'low'}),audio=new SoccerAudio(),director=new SoccerDirector(stage,audio);
  const h={canvas,stage,audio,director,parent:null,observer:null,manual:false,frames:0,slow:0};
  // Slow device: first fewer pixels, then 2D from the next turn (perf-guard.mjs).
  h.guard=createGuard({onLowRes:()=>{h.lowRes=true;h.resize();}});
  let last=performance.now(),since=0;
  const tick=now=>{
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(h.parent&&!document.hidden&&!h.manual){
      since+=dt;
      if(since>=FRAME-.002){const step=Math.min(.05,since);since=0;director.update(step);stage.update(step);stage.render();h.frames++;h.guard.frame(now,!!director.active);h.slow=step>.045?h.slow+1:Math.max(0,h.slow-1);}
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  h.step=seconds=>{for(let t=0;t<seconds-1e-6;t+=1/30){director.update(1/30);stage.update(1/30);}stage.render();};
  h.resize=()=>{if(!h.parent)return;const r=h.parent.getBoundingClientRect();const w=Math.max(240,r.width),hh=Math.max(160,r.height);stage.resize(w,hh,h.lowRes?lowResRatio(w,hh):undefined);if(!director.active)director.idle();stage.render();h.onLayout?.();};
  /** Puts the pitch into a panel (the same canvas every time). */
  h.attach=(element,onLayout)=>{
    if(h.parent!==element){h.detach();element.prepend(canvas);h.parent=element;h.observer=new ResizeObserver(h.resize);h.observer.observe(element);}
    h.onLayout=onLayout;h.resize();
  };
  h.detach=()=>{h.observer?.disconnect();h.observer=null;if(canvas.parentNode)canvas.parentNode.removeChild(canvas);h.parent=null;h.onLayout=null;};
  /** Waiting view for this turn: the student's kit, the goal's four zones, the ball coloured by the card. */
  h.setup=({countryCode='TPE',layout=0,cardId='normal'}={})=>{
    if(director.active)return;
    director.reset();stage.setTeam(countryCode,0);stage.setTeams([countryCode,'GER']);
    // Zone numbers stay readable when the keeper stands in front of one.
    stage.setZones(zonesFor(layout),null);stage.zones.forEach(z=>{z.mesh.material.depthTest=false;});stage.showZones(true);
    const kind=cardId==='win10'?'gold':cardId==='win5'?'silver':'normal';stage.setBallKind(kind);stage.setAura(kind==='gold'?'#ffd21f':kind==='silver'?'#dfe9ff':'#fff',kind==='normal'?0:.8);
    if(h.parent)stage.render();
  };
  h.zoneRects=()=>stage.zoneScreenRects();
  /** One kick the server already decided. Resolves when the show ends (about 4 seconds). */
  h.kick=({layout,zone,keeperZone,goal,points,reduced,onCue})=>{
    const zones=zonesFor(layout),target=zones.find(z=>z.id===zone)||zones[0],guess=zones.find(z=>z.id===keeperZone)||target,g=zoneRect(guess);
    stage.setZones(zones,target.id);stage.showZones(false);
    const recording=planKick({target:aimPoint(target),outcome:goal?'goal':'save',power:.6});
    return director.play(recording,{tier:'normal',reduced,keeper:{x:g.cx,y:g.cy},label:goal?`GOAL! +${points}`:'SAVED!',onCue});
  };
  return h;
}

export function getSoccerHost(){host??=createHost();return host;}
export const soccerHostReady=()=>!!host;

/** Builds the pitch and warms everything the first turn needs: dog pictures, sound files, the first frame. */
export async function prepare({countryCode='TPE'}={}){
  const h=getSoccerHost();
  const dogs=[];
  for(const code of new Set([countryCode,'TPE']))for(const pose of ['idle','kick','cheer'])for(const variant of [0,1,2,3])if(pose==='idle'||variant===0)dogs.push(dogTexture(code,variant,pose));
  for(const pose of ['idle','dive','cheer'])dogs.push(dogTexture('GER',7,pose));
  await Promise.allSettled([...dogs,prefetchSoccerAudio()]);
  h.setup({countryCode});h.stage.resize(640,360);h.stage.render();
  return true;
}
