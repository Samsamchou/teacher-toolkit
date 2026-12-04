// Plays one recorded Plink-oh! drop: the camera follows the ball down the board, each peg lights up and pops with a
// rising note and its points, the slot flashes and the top slot gets fireworks. Special drops (a power card, the top
// slot) add a slow-motion replay of the landing. The score always comes from the recording (physics.mjs).
import * as THREE from 'three';
import {CameraRig} from '../game3d/camera-rig.js';
import {CardReveal} from '../game3d/card-kit.js';
import {withCardArt} from '../game3d/card-art.mjs';
import {CARDS} from '../plinkoh-cards.mjs';
import {BOARD,FLOOR,STEP,slotWidth} from './physics.mjs';

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
// The fall is shown a little faster than real time (same path, same bounces) so a drop takes about 4–5 seconds;
// special drops add a short slow-motion replay of the landing (6–8 seconds in all).
const PLAYBACK=1.3,REPLAY_FROM=.8,REPLAY_TO=.45;
const darker=hex=>'#'+new THREE.Color(hex).multiplyScalar(.45).getHexString();
export const PLINKO_CARDS=Object.fromEntries(CARDS.map(c=>[c.id,{...c,symbol:c.mark,dark:darker(c.color),voice:c.name}]));
const C=hex=>new THREE.Color(hex);

export class PlinkoDirector extends CameraRig{
  constructor(stage,audio){
    super(stage);this.audio=audio;
    this.cards=new CardReveal({scene:stage.scene,overlay:stage.overlay,camera:stage.camera,sparks:stage.sparks,audio,
      meta:id=>withCardArt('plinkoh',id,PLINKO_CARDS[id]),trail:id=>[C(PLINKO_CARDS[id].color),C('#ffffff'),C('#ffe21f')],voice:id=>PLINKO_CARDS[id].voice});
    this.idle(true);
  }
  /** Whole cabinet in frame, marquee included, whatever the screen shape. */
  wholeBoard(){
    const camera=this.stage.camera,half=Math.tan(20*Math.PI/180),h=BOARD.height+2.4,w=BOARD.width+2.2;
    const distance=Math.max(h/(2*half),w/(2*half*camera.aspect))+.6,cy=h/2-.3;
    return {pos:[0,cy+.6,distance],look:[0,cy,0],fov:40};
  }
  idle(snap=false){const v=this.wholeBoard();this.wantPos.set(...v.pos);this.wantLook.set(...v.look);this.fov=v.fov;if(snap){this.camPos.copy(this.wantPos);this.camLook.copy(this.wantLook);this.applyCamera();}}
  revealCard(id,options){return this.cards.show(id,{...options,from:this.stage.ball.position});}
  hideCard(){this.cards.hide();}
  cancel(){
    if(!this.active)return;const {resolve}=this.active;this.active=null;this.audio.duck(false);resolve({cancelled:true});
  }
  /**
   * drop: from simulateDrop(). options: {reduced, special, card (power card in play), pegFactor (×2 for Double Pegs),
   *   label (final call), onCue(name,data)}. Cues: peg {points,total}, lock {slotIndex,slot,collision}, replayStart, replayEnd, done.
   * Resolves {seconds, cancelled}.
   */
  play(drop,options={}){
    this.cancel();
    const reduced=!!options.reduced,board=this.stage.board,top=drop.slot===Math.max(...board.slots);
    const special=!reduced&&(!!options.special||top);
    this.stage.hideZone();this.stage.resetBoard();this.stage.setMode(options.card||null);
    this.audio.drop();
    return new Promise(resolve=>{
      this.active={drop,options,resolve,phase:'drop',t:0,clock:0,fired:new Set(),eventIndex:0,pegCount:0,collision:0,special,top,reduced,
        replayFrom:Math.max(0,drop.lockTime-REPLAY_FROM),hold:0};
    });
  }
  frameAt(t){
    const frames=this.active.drop.frames,f=clamp(t/STEP,0,frames.length-1),i=Math.floor(f),j=Math.min(frames.length-1,i+1);
    this.stage.applyFrame(frames[i],frames[j],f-i);
  }
  liveEvents(t){
    const a=this.active,{drop,options}=a,events=drop.events,factor=options.pegFactor||1;
    while(a.eventIndex<events.length&&events[a.eventIndex].time<=t){
      const e=events[a.eventIndex++];
      if(e.type==='peg'||e.type==='pink'){
        a.collision+=e.points;const pan=clamp((e.x/780-.5)*1.6,-.8,.8);
        this.stage.hitPeg(e.peg,{points:e.points*factor,reduced:a.reduced});this.audio.peg(a.pegCount++,{pink:e.type==='pink',pan});
        this.cue('peg',{points:e.points,total:a.collision});
      }else if(e.type==='floor'){this.audio.tone(150,{end:80,duration:.1,gain:.2});}
    }
  }
  /** Camera wish while the ball falls: a little behind and above the ball, looking down the board below it. */
  followBall(dt){
    const p=this.stage.ball.position,whole=this.wholeBoard();
    if(this.active.reduced){this.wantPos.set(...whole.pos);this.wantLook.set(...whole.look);this.fov=40;this.follow(dt,4);return;}
    const y=clamp(p.y,FLOOR+2.2,BOARD.height-1.8);
    this.wantPos.set(p.x*.7,y+.9,7.2);this.wantLook.set(p.x*.9,y-.7,0);this.fov=42;this.follow(dt,3.2);
  }
  update(dt){
    const a=this.active;this.cards.update(dt);
    if(!a){this.follow(dt,3);this.applyCamera();return;}
    a.clock+=dt;const {drop}=a;
    if(a.phase==='drop'){
      a.t+=dt*PLAYBACK;this.frameAt(a.t);this.liveEvents(a.t);this.followBall(dt);
      if(a.t>=drop.lockTime){
        this.once('lock',()=>{
          this.stage.landSlot(drop.slotIndex,{big:a.top,reduced:a.reduced});this.audio.land(drop.slot,a.top);
          if(a.top){this.stage.fireworks(6,a.reduced);this.stage.lightShow(1);this.stage.cheer(1);this.audio.announce('Jackpot',.35);}else this.stage.cheer(.6);
          this.cue('lock',{slotIndex:drop.slotIndex,slot:drop.slot,collision:a.collision});
          if(a.options.label)this.cue('label',{label:a.options.label,kind:a.top?'strike':'good'});
        });
      }
      if(a.t>=drop.lockTime){
        // Pull back to the slots while the ball settles.
        const sx=BOARD.left+(drop.slotIndex+.5)*slotWidth(this.stage.board);
        if(!a.reduced){this.wantPos.set(sx*.75,FLOOR+2.4,6.4);this.wantLook.set(sx,FLOOR+.8,0);this.fov=40;this.follow(dt,3);}
        if(a.special&&a.t>=drop.lockTime+.75){a.phase='replayIntro';a.t=0;this.cue('replayStart');this.audio.swoosh();this.audio.duck(true);}
        else if(!a.special&&a.t>=drop.landingTime+.1){a.phase='outro';a.t=0;}
      }
    }else if(a.phase==='replayIntro'){
      a.t+=dt;if(a.t>=.35){a.phase='replay';a.rt=a.replayFrom;this.audio.slowBoom();}
    }else if(a.phase==='replay'){
      // Slow motion through the last pegs into the slot, the camera low and close.
      const speed=a.rt<drop.lockTime-.15?.6:.3;a.rt+=dt*speed;this.frameAt(a.rt);
      const p=this.stage.ball.position;this.wantPos.set(p.x+1.2,p.y+.35,2.6);this.wantLook.set(p.x,p.y-.1,0);this.fov=34;this.follow(dt,5);
      if(a.rt>=Math.min(drop.landingTime,drop.lockTime+REPLAY_TO)){a.phase='outro';a.t=0;this.cue('replayEnd');this.audio.duck(false);this.frameAt(drop.frames.length*STEP);}
    }else if(a.phase==='outro'){
      a.t+=dt;this.idle();this.follow(dt,2.5);
      if(a.t>=(a.reduced?.2:.6)){const {resolve}=a,seconds=a.clock;this.cue('done');this.active=null;this.stage.setMode(null);resolve({cancelled:false,seconds});return;}
    }
    this.applyCamera();
  }
  cue(name,data){this.active?.options.onCue?.(name,data);}
}
