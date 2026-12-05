// Copied from GPT Sites games (src/soccer3d/director.js) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// Plays a planned penalty kick or power card: final-kick spotlight, run-up, the flight, the keeper's dive (or the
// cheeky cat), net bulge, slow-motion replay, camera work, effects and sound cues.
// Timing targets: normal kick 3–4 s; special (Golden/Silver Ball goal, final kick, power card) 6–8 s.
import * as THREE from 'three';
import {CameraRig} from './camera-rig.js';
import {GOAL,SPOT,STEP,BALL_R} from './kicks.mjs';
import {KICKER_SPOT} from './soccer-stage.js';
import {SoccerCards,SOCCER_CARDS,cardTrail} from './soccer-cards-lite.js';

const C=hex=>new THREE.Color(hex);
const FIRE=[C('#fff1a8'),C('#ffb02e'),C('#ff5a1f')],SPARKLE=[C('#ffffff'),C('#e6f2ff'),C('#8fe9ff')];
const PARTY=[C('#ff3fd0'),C('#27e0ff'),C('#ffe21f'),C('#7dff6b'),C('#ffffff')];
const ease=v=>v*v*(3-2*v),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));

export class SoccerDirector extends CameraRig{
  constructor(stage,audio){
    super(stage);this.audio=audio;this.cards=new SoccerCards(stage,audio);
    this.idle();
  }
  /** Resting view: behind the kicker, the whole goal (with its zones) in frame whatever the screen shape. */
  idle(){
    const camera=this.stage.camera,need=GOAL.w+2.2,distance=Math.max(SPOT.z+5.2,need/(2*Math.tan(42*Math.PI/360)*camera.aspect)+.5);
    this.camPos.set(1.1,3.1,distance+1.2);this.camLook.set(0,.95,1.5);this.fov=42;this.applyCamera();
  }
  /**
   * recording: from planKick(), or null for a penalty card (Lose 5 / Lose 10).
   * options: {tier:'normal'|'special', label, reduced, final, keeper:{x,y} (where the keeper dives), streak,
   *   announce, onCue(name,data), card:{id, team:{name,score}, lost}} — reveal a card first with revealCard().
   */
  play(recording,options={}){
    this.cancel();
    const card=options.card||null,reduced=!!options.reduced,special=options.tier==='special'&&!reduced,result=recording?.resultAt??null;
    return new Promise(resolve=>{
      this.active={recording,options,card,special,result,resolve,wall:0,rt:0,clock:0,hitstop:0,eventIndex:0,fired:new Set(),
        phase:options.final&&!reduced?'finalIntro':'windup',
        windup:reduced?.3:card?1.1:.95,
        endLive:recording?Math.min(recording.duration,result+(reduced?.9:special?1.05:1.45)):0,
        replay:special&&!!recording?.goal,trail:card?cardTrail(card.id):null,
        keeperFrom:this.stage.keeper.mesh.position.clone(),keeperTo:this.keeperTarget(recording,options)};
      if(card&&SOCCER_CARDS[card.id]?.ball&&!this.cards.reveal)this.stage.setBallKind(SOCCER_CARDS[card.id].ball);
      this.stage.charge=0;this.cue('windup');
      if(this.active.phase==='finalIntro'){this.audio.fx('thud');this.audio.drumStart();this.audio.announce('Final shot',.2);this.cue('final');}
      else if(!reduced)this.audio.charge(this.active.windup);
    });
  }
  /** Where the keeper ends its dive: onto the ball for a save, the zone it guessed for a goal, the other way when the cat saves. */
  keeperTarget(recording,options){
    if(!recording)return new THREE.Vector3(0,0,.35);
    const t=recording.target,guess=options.keeper||{x:-Math.sign(t.x||1)*1.6,y:.9};
    const at=recording.outcome==='save'?t:recording.outcome==='cat'?{x:-Math.sign(t.x||1)*2,y:.8}:guess;
    return new THREE.Vector3(clamp(at.x,-GOAL.w/2+.5,GOAL.w/2-.5),clamp(at.y-1,0,GOAL.h-1.3),.35);
  }
  cancel(){
    if(!this.active)return;
    const {resolve}=this.active;this.active=null;this.audio.drumStop();this.audio.duck(false);this.stage.charge=0;this.stage.setSpotlight(0);this.cards.reset();resolve({cancelled:true});
  }
  revealCard(id,options){this.cancel();return this.cards.show(id,options);}
  /** Back to the start of a kick: ball on the spot, dogs in place, nothing glowing. */
  reset(){this.cards.reset();this.stage.setSpotlight(0);this.stage.placeForKick();this.idle();}
  sample(rt){
    const frames=this.active.recording.frames,position=clamp(rt/STEP,0,frames.length-1),i=Math.min(frames.length-2,Math.floor(position));
    this.stage.applyBall(frames[Math.max(0,i)],frames[Math.min(frames.length-1,i+1)],position-i);
  }
  /** Keeper and cat for the recorded time rt. */
  moveKeeper(a,rt){
    const stage=this.stage,keeper=stage.keeper,rec=a.recording,start=rec.resultAt*.35,u=clamp((rt-start)/(rec.resultAt-start+.04));
    if(rt<start){keeper.set({pose:'idle'});keeper.mesh.position.x=a.keeperFrom.x+Math.sin(rt*14)*.04;return;}
    const k=ease(u);keeper.set({pose:'dive'});
    keeper.mesh.position.set(a.keeperFrom.x+(a.keeperTo.x-a.keeperFrom.x)*k,Math.sin(u*Math.PI*.9)*a.keeperTo.y+(u>=1?Math.max(0,a.keeperTo.y-(rt-rec.resultAt)*3):0),.35);
    keeper.mesh.rotation.z=-Math.sign(a.keeperTo.x-a.keeperFrom.x||1)*k*.9;
    if(rec.outcome==='cat'){
      // The cat leaps in from the top corner, grabs the ball and tumbles down with it.
      const cat=stage.cat,ball=stage.ball.position,from=new THREE.Vector3(Math.sign(rec.target.x||1)*(GOAL.w/2+1.2),GOAL.h+1.2,.6);
      const v=clamp((rt-(rec.resultAt-.45))/.45);cat.visible=rt>rec.resultAt-.45&&rt<rec.duration-.1;
      if(rt<rec.resultAt)cat.position.lerpVectors(from,new THREE.Vector3(ball.x,ball.y+.05,ball.z+.25),ease(v));
      else cat.position.set(ball.x,ball.y+.05,ball.z+.25);
      cat.scale.setScalar(.85+Math.sin(clamp(v)*Math.PI)*.25);
    }
  }
  update(dt){
    const a=this.active,stage=this.stage;
    this.shake*=Math.exp(-8*dt);this.cards.update(dt);
    if(!a){this.applyCamera();return;}
    const {options,recording}=a,reduced=!!options.reduced,ball=stage.ball.position,kicker=stage.kicker.mesh;
    a.wall+=dt;a.clock+=dt;
    if(a.phase==='finalIntro'){
      // The stadium goes dark, one spotlight on the kicker, drum roll.
      const u=clamp(a.wall/1.3);stage.setSpotlight(ease(clamp(u*1.6)));stage.cheer(.2+u*.4);
      this.wantPos.set(kicker.position.x+1.6,1.15,kicker.position.z+3.2);this.wantLook.set(kicker.position.x,1,kicker.position.z-.5);this.fov=40;this.follow(dt,a.wall<=dt*1.5?99:3);
      if(u>=1){a.phase='windup';a.wall=0;this.audio.drumStop();this.audio.charge(a.windup);this.cue('runup');}
    }else if(a.phase==='windup'){
      const u=clamp(a.wall/a.windup);stage.charge=ease(u)*(a.special||a.card?1:.55);
      if(a.card)this.cards.absorb(clamp(a.wall/Math.min(a.windup,1)));
      if(recording){
        // Run-up: two steps back, then a run to the ball.
        const back=u<.35?ease(u/.35):1-ease((u-.35)/.65),run=clamp((u-.35)/.65);
        kicker.position.set(KICKER_SPOT.x-run*.25+back*.1,Math.abs(Math.sin(u*Math.PI*4))*.06,KICKER_SPOT.z+back*.9-run*.15);
        stage.kicker.set({pose:'idle'});
      }
      if(reduced)this.idle();
      else{const s=stage.spot>0?.4:0;this.wantPos.set(1.5-u*.5,2.3-u*.35+s,SPOT.z+5.4-u*1.1+s);this.wantLook.set(-.1,1,1.5);this.fov=42+u*2;this.follow(dt,stage.spot>0?2.5:5);}
      if(u>=1){
        a.wall=0;stage.charge=0;
        if(recording){a.phase='live';stage.kicker.set({pose:'kick'});this.cue('kick');}
        else{a.phase='cardEffect';this.cards.start(a.card.id,{...a.card,reduced,cue:(name,data)=>this.cue(name,data),shake:amount=>{this.shake=Math.max(this.shake,amount);}});}
      }
    }else if(a.phase==='live'){
      let scale=1;
      if(a.hitstop>0){a.hitstop-=dt;scale=0;}
      else if(!reduced){const since=a.rt-a.result;if(since>=0&&since<(a.special?.22:.1))scale=a.special?.3:.6;else if(since>=0&&since<(a.special?.5:.25))scale=a.special?.6:.85;}
      a.rt=Math.min(a.endLive,a.rt+dt*scale);this.sample(a.rt);this.moveKeeper(a,a.rt);
      if(a.rt>.25&&a.rt<a.result)stage.kicker.set({pose:'idle'});
      this.liveEvents(a,scale,1);
      const cutAt=a.result-.32,t=recording.target;
      if(reduced)this.idle();
      else if(a.rt<cutAt){
        const along=clamp(a.rt/Math.max(.2,cutAt));
        this.wantPos.set(ball.x*.4+.7,1.5+ball.y*.25,ball.z+3.8-along*.6);this.wantLook.set(t.x*.6,Math.max(1,ball.y),Math.min(0,ball.z-4));this.fov=44+along*4;this.follow(dt,8);
      }else{
        const first=!a.fired.has('cut');this.once('cut',()=>{});const push=clamp((a.rt-cutAt)/1.8);
        if(recording.goal){this.wantPos.set(t.x*.4-1.6+push*.25,1.55+push*.1,-GOAL.depth-.9);this.wantLook.set(t.x*.8,1,2);this.fov=58;} // just behind the net, between it and the boards
        else{this.wantPos.set(t.x+Math.sign(t.x||1)*1.4,1.3,3.6-push*.4);this.wantLook.set(t.x*.8,Math.max(.8,t.y*.8),0);this.fov=46;} // beside the save
        this.follow(dt,4,first);
      }
      if(a.rt>=a.endLive&&a.hitstop<=0){
        if(a.replay){a.phase='replayIntro';a.wall=0;this.audio.swoosh();this.audio.duck(true);this.cue('replayStart');}
        else{a.phase='outro';a.wall=0;}
      }
    }else if(a.phase==='replayIntro'){
      if(a.wall>=.28){
        a.phase='replay';a.wall=0;a.rt=Math.max(0,a.result-.3);a.eventIndex=recording.events.findIndex(event=>event.t>=a.rt);
        if(a.eventIndex<0)a.eventIndex=recording.events.length;a.replaying=true;stage.sparks.clear();
        const t=recording.target;this.wantPos.set(t.x+Math.sign(t.x||1)*-1.2,.45,1.6);this.wantLook.set(t.x,t.y*.9,-.3);this.fov=58;this.follow(dt,0,true); // low, beside the post
      }
    }else if(a.phase==='replay'){
      const since=a.rt-a.result,scale=since<-.06?.45:since<.12?.2:.4;
      a.rt+=dt*scale;this.sample(a.rt);this.moveKeeper(a,a.rt);this.liveEvents(a,scale,scale<.3?.45:.7);
      this.wantPos.x+=dt*.12;this.wantPos.z+=dt*.08;this.fov=58-clamp(since+.42)*7;this.follow(dt,5);
      if(since>=.36){a.phase='outro';a.wall=0;this.audio.duck(false);stage.kicker.set({pose:'cheer'});this.cue('replayEnd');}
    }else if(a.phase==='cardEffect'){
      if(!reduced&&this.cards.running){const view=this.cards.camera();this.wantPos.set(...view.pos);this.wantLook.set(...view.look);this.fov=view.fov;this.follow(dt,3.2,a.wall<=dt*1.5);}
      if(this.cards.step(dt).done){a.phase='outro';a.wall=0;}
    }else if(a.phase==='outro'){
      if(a.wall>=(reduced?.2:recording?.goal===false?.7:.45)){
        const {resolve}=a,elapsed=a.clock;this.active=null;stage.charge=0;stage.setSpotlight(0);this.audio.drumStop();
        this.cue('done');resolve({cancelled:false,seconds:elapsed,goal:!!recording?.goal});
        return;
      }
    }
    if(stage.spot>0&&a.phase!=='finalIntro'&&a.phase!=='windup')stage.setSpotlight(Math.max(0,stage.spot-dt*1.5));
    this.applyCamera();
  }
  /** Things that happen at a recorded moment: trail, kick, the save, the goal line, the net, bounces, the label. */
  liveEvents(a,scale){
    const {stage,audio}=this,{options,recording}=a,ball=stage.ball.position,reduced=!!options.reduced,replaying=!!a.replaying,hot=a.special;
    if(!reduced&&scale>0&&a.rt<a.result&&!replaying){
      const count=hot||a.trail?5:2,colors=a.trail||(hot?FIRE:SPARKLE);
      for(let i=0;i<count;i++)stage.sparks.emit(ball.x+(Math.random()-.5)*.12,ball.y+(Math.random()-.5)*.12,ball.z+(Math.random()-.5)*.12,(Math.random()-.5)*.5,(Math.random()-.5)*.4,1+Math.random(),
        colors[Math.floor(Math.random()*colors.length)],hot?.16:.08,hot?.5:.32,hot?-1:0,1.4,hot?-.14:0);
    }
    while(a.eventIndex<recording.events.length&&recording.events[a.eventIndex].t<=a.rt){
      const event=recording.events[a.eventIndex++],at={x:event.x,y:event.y,z:event.z};
      if(event.type==='kick'&&!replaying){audio.kick(event.strength);if(!reduced)stage.sparks.burst(at,24,{speed:1.6,up:.6,colors:[C('#9be37a'),C('#ffffff')],size:.06,life:.4,gravity:5});}
      else if(event.type==='save'){
        audio.save(replaying?.6:1);
        if(!replaying){a.hitstop=reduced?0:.08;this.shake=Math.max(this.shake,reduced?0:.04);this.cue('impact',{goal:false});
          if(recording.outcome==='cat')audio.fx('laugh');}
        if(!reduced)stage.sparks.burst(at,replaying?20:50,{speed:2.6,up:.8,colors:SPARKLE,size:.09,life:.5,gravity:3});
      }
      else if(event.type==='line'){
        if(replaying)audio.slowBoom();
        else{a.hitstop=reduced?0:a.special?.14:.06;this.cue('impact',{goal:true});}
        if(!reduced){stage.flashAt({x:at.x,y:at.y,z:.5},a.special?1:.5);
          stage.sparks.burst(at,a.special?140:60,{speed:a.special?4.5:2.8,up:.5,colors:a.trail||(hot?FIRE:SPARKLE),size:a.special?.13:.08,life:a.special?.9:.55,gravity:3});
          if(a.special)stage.shockwaves.fire({x:at.x,z:.2},'#fff6b0',2.6,.7);}
      }
      else if(event.type==='net'){stage.hitNet(at.x,at.y,replaying?1:1.2);audio.net(replaying?.6:1);}
      else if(event.type==='floor')audio.bounce(event.strength*(replaying?.5:1));
    }
    if(replaying)return;
    if(a.rt>=Math.min(a.result+.3,a.endLive))this.once('label',()=>this.celebrate(a));
  }
  celebrate(a){
    const {stage,audio}=this,{options,recording}=a,goal=recording.goal;
    this.cue('label',{label:options.label,kind:goal?(a.special?'strike':'good'):'miss'});
    const say=text=>{if(options.announce!==false)audio.announce(typeof options.announce==='string'?options.announce:text);};
    if(!goal){
      audio.groan();audio.fanfare('miss');stage.cheer(.3);stage.keeper.set({pose:recording.outcome==='save'?'cheer':'dive'});
      say(recording.outcome==='cat'?'So close':'What a save');return;
    }
    stage.kicker.set({pose:'cheer'});stage.supporters.forEach(dog=>dog.set({pose:'cheer'}));
    audio.whistle();say('Goal');
    if(a.special||options.final){
      audio.fanfare('strike');audio.roar(1);stage.cheer(1);stage.lightShow(1);
      if(!options.reduced){
        for(const side of [-1,1])stage.confetti.shoot(new THREE.Vector3(side*3.2,.3,-.5),new THREE.Vector3(-side*.25,1,.2),160,7);
        for(let i=0;i<5;i++)setTimeout(()=>{
          const at={x:-4+Math.random()*8,y:4+Math.random()*2,z:-3+Math.random()*2};
          stage.sparks.burst(at,90,{speed:3.6,up:.4,colors:PARTY,size:.16,life:1.2,gravity:1.6,drag:1.8});stage.flashAt(at,.2);audio.firework();
        },180+i*260);
      }
    }else{
      audio.fanfare('good');audio.roar(.6);stage.cheer(.75);stage.lightShow(.4);
      if(!options.reduced)stage.sparks.burst({x:recording.target.x,y:1.6,z:-.4},60,{speed:2.8,up:2.2,colors:PARTY,size:.1,life:.9,gravity:3});
    }
  }
}
