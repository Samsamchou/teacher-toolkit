// Copied from GPT Sites games (src/baseball3d/director.js) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// Plays one decided moment of a Baseball turn: the strike-out, the hit (pitch, swing, flight to the wall slot, the
// fielder's pick-up, or a home run over the wall) and the run to a base (throw, SAFE or OUT). Camera, effects, sound.
// Results always come from baseball-model.mjs; this file only shows them. Timing: hit about 4 s, run 3–5 s.
import * as THREE from 'three';
import {CameraRig} from './camera-rig.js';
import {BASE_POS,MOUND,WALL_R,FIELDER_R,slotAngle,polar,slotPoint,runPath,along} from './baseball-field.mjs';
const HOME_RUN={points:8},OUT_POINTS=1; // same as BASEBALL_HOME_RUN / BASEBALL_OUT in ../reward-sports.mjs

const C=hex=>new THREE.Color(hex);
const FIRE=[C('#fff1a8'),C('#ffb02e'),C('#ff5a1f')],DUST=[C('#e9c9a0'),C('#d98e5f')],SPARKLE=[C('#ffffff'),C('#fff6b0')];
const PARTY=[C('#ff3fd0'),C('#27e0ff'),C('#ffe21f'),C('#7dff6b'),C('#ffffff')];
const ease=v=>v*v*(3-2*v),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k;
const PITCH={start:.55,flight:.5},CONTACT=PITCH.start+PITCH.flight;

export class BaseballDirector extends CameraRig{
  constructor(stage,audio){super(stage);this.audio=audio;this.idle(true);}
  /** Resting view from behind home plate: the whole wall, the bases and the batter, whatever the screen shape. */
  idleView(){
    const aspect=this.stage.camera.aspect,half=Math.tan(42*Math.PI/360)*aspect,side=WALL_R*Math.SQRT1_2+1.6,depth=WALL_R*Math.SQRT1_2;
    const z=Math.max(8.6,side/half-depth);return {pos:[0,4.6+z*.14,z],look:[0,1.1,-7.5],fov:42};
  }
  idle(snap=false){const v=this.idleView();this.wantPos.set(...v.pos);this.wantLook.set(...v.look);this.fov=v.fov;if(snap||!this.active){this.camPos.copy(this.wantPos);this.camLook.copy(this.wantLook);}this.applyCamera();}
  start(kind,data,options={}){
    this.cancel();
    return new Promise(resolve=>{this.active={kind,data,options,resolve,t:0,clock:0,hitstop:0,fired:new Set(),reduced:!!options.reduced};});
  }
  cancel(){if(!this.active)return;const {resolve}=this.active;this.active=null;this.stage.fire=0;resolve({cancelled:true});}
  finish(a){this.active=null;this.stage.fire=0;this.cue('done');a.options.onCue?.('done');a.resolve({cancelled:false,seconds:a.clock});}
  /** Wrong answer: the batter swings and misses. */
  playStrike(options){return this.start('strike',{},options);}
  /** atBat from the model: {zone, slot, power, homeRun, cleared, wall}; plan gives the fielders and the curve. */
  playHit(atBat,plan,options){
    const fielderIndex=plan.fielders.reduce((best,slot,i)=>Math.abs(slot-atBat.slot)<Math.abs(plan.fielders[best]-atBat.slot)?i:best,0);
    const a=slotAngle(atBat.slot),flight=atBat.power?1.05:1.45,from=slotPoint(plan.fielders[fielderIndex],FIELDER_R);
    const end=atBat.homeRun?(atBat.cleared?polar(WALL_R+5,a):polar(WALL_R-.55,a)):polar(WALL_R-.3,a);
    const pickup=atBat.homeRun?polar(WALL_R-.9,a):polar(WALL_R-2.4,a);
    return this.start('hit',{atBat,plan,angle:a,flight,fielderIndex,from,end,pickup,apex:atBat.homeRun?(atBat.cleared?8.5:6):atBat.power?3.4:5,
      endY:atBat.homeRun?(atBat.cleared?4.2:2.5):.95,trot:atBat.homeRun&&atBat.cleared},options);
  }
  /** atBat: {base, safe, slot}; the ball comes from where the fielder picked it up. */
  playRun(atBat,plan,options){
    const base=atBat.base,duration=.95+.6*base,ballAt=duration+(atBat.safe?.32:-.22);
    return this.start('run',{atBat,base,duration,ballAt,throwAt:Math.max(.15,ballAt-(.75+base*.05)),path:runPath(base),from:this.stage.ball.position.clone(),target:this.stage.basemanSpot(base)},options);
  }
  /** End of the game: fireworks over the park. */
  celebrate(reduced=false){
    const {stage,audio}=this;stage.cheer(1);stage.lightShow(1);audio.roar(1);audio.fanfare('strike');
    if(reduced)return;
    for(const side of [-1,1])stage.confetti.shoot(new THREE.Vector3(side*4,.3,-3),new THREE.Vector3(-side*.3,1,0),160,8);
    for(let i=0;i<6;i++)setTimeout(()=>{const at={x:-8+Math.random()*16,y:6+Math.random()*4,z:-12-Math.random()*5};stage.sparks.burst(at,110,{speed:4.4,up:.4,colors:PARTY,size:.3,life:1.3,gravity:1.6,drag:1.8});stage.flashAt(at,.25);audio.firework();},200+i*280);
  }
  /** The pitcher's throw to the plate; returns true once the ball has reached the batter. */
  pitch(a,curve=0){
    const {stage}=this,t=a.t,ball=stage.ball;
    if(t<PITCH.start){stage.pitcher.set({pose:t>.25?'throw':'stand'});ball.visible=false;return false;}
    this.once('pitch',()=>this.audio.pitch());
    const u=clamp((t-PITCH.start)/PITCH.flight);ball.visible=true;
    ball.position.set(MOUND.x+Math.sin(u*Math.PI)*curve*.28,mix(1.25,.95,u)+Math.sin(u*Math.PI)*.18,mix(MOUND.z+.3,-.05,u));ball.rotation.x-=.5;
    if(u>.45)stage.pitcher.set({pose:'stand'});
    return u>=1;
  }
  update(dt){
    const a=this.active,stage=this.stage;
    this.shake*=Math.exp(-8*dt);
    if(!a){this.applyCamera();return;}
    a.clock+=dt;
    if(a.hitstop>0){a.hitstop-=dt;this.applyCamera();return;}
    a.t+=dt;
    this[a.kind](a,dt);
    if(this.active===a&&a.reduced){const v=this.idleView();this.wantPos.set(...v.pos);this.wantLook.set(...v.look);this.fov=v.fov;this.follow(dt,6);}
    this.applyCamera();
  }
  strike(a,dt){
    const {stage,audio}=this;
    if(this.pitch(a)){
      this.once('swing',()=>{stage.batterPose('swing');audio.whiff();});
      const u=clamp((a.t-CONTACT)/.25);stage.ball.position.set(.05,.9-u*.25,-.05+u*.9);if(u>=1)stage.ball.visible=false;
      if(a.t>CONTACT+.3)this.once('label',()=>{this.cue('label',{label:'STRIKE OUT!',kind:'miss'});audio.groan();audio.fanfare('miss');audio.announce('Strike out');stage.cheer(.25);});
    }
    const v=this.idleView();this.wantPos.set(v.pos[0]+.6,v.pos[1]-1.6,v.pos[2]-2.4);this.wantLook.set(0,1,-2.5);this.fov=40;this.follow(dt,3);
    if(a.t>CONTACT+1.5)this.finish(a);
  }
  hit(a,dt){
    const {stage,audio}=this,d=a.data,{atBat}=d,ball=stage.ball,fielder=stage.fielders[d.fielderIndex],reduced=a.reduced;
    if(a.t<CONTACT||!a.fired.has('contact')){
      const reached=this.pitch(a,d.plan.curve);
      const v=this.idleView();this.wantPos.set(v.pos[0]+.5,v.pos[1]-1.2,v.pos[2]-1.6);this.wantLook.set(0,1.1,-4);this.fov=41;this.follow(dt,3);
      if(!reached)return;
      this.once('contact',()=>{
        stage.batterPose('swing');audio.crack(atBat.power);stage.cheer(.5);this.cue('contact',{power:atBat.power});
        if(!reduced){a.hitstop=atBat.power?.12:.06;this.shake=atBat.power?.09:.04;stage.flashAt({x:0,y:1,z:0},atBat.power?.8:.35);
          stage.sparks.burst({x:0,y:1,z:-.1},atBat.power?70:28,{speed:atBat.power?4:2.4,up:1,colors:atBat.power?FIRE:SPARKLE,size:.12,life:.5,gravity:4});}
        if(atBat.power){stage.fire=1;audio.announce('Power shot',.05);}
      });
      return;
    }
    const t=a.t-CONTACT,u=clamp(t/d.flight),landed=u>=1;
    if(!landed){
      // Flight: a high arc from the bat to the wall slot.
      ball.visible=true;ball.position.set(d.end.x*u,mix(1,d.endY,u)+Math.sin(u*Math.PI)*d.apex,mix(-.1,d.end.z,u));ball.rotation.x-=dt*18;ball.rotation.z+=dt*7;
      if(!reduced)for(let i=0;i<(atBat.power?5:1);i++)stage.sparks.emit(ball.position.x+(Math.random()-.5)*.15,ball.position.y+(Math.random()-.5)*.15,ball.position.z+(Math.random()-.5)*.15,(Math.random()-.5)*.5,(Math.random()-.5)*.4,1+Math.random(),
        (atBat.power?FIRE:SPARKLE)[Math.floor(Math.random()*3)%(atBat.power?3:2)],atBat.power?.3:.12,atBat.power?.55:.3,atBat.power?-1:0,1.4,atBat.power?-.2:0);
      // The nearest fielder chases the ball.
      const k=ease(clamp(u*1.15));fielder.place(mix(d.from.x,d.pickup.x,k),mix(d.from.z,d.pickup.z,k),Math.abs(Math.sin(a.t*13))*.07);
      fielder.set({pose:atBat.homeRun&&!atBat.cleared&&u>.8?'catch':'run',flip:d.pickup.x<d.from.x?-1:1});
      if(atBat.homeRun&&!atBat.cleared&&u>.8)fielder.mesh.position.y=Math.sin((u-.8)/.2*Math.PI*.5)*1.15; // leap at the wall
      this.wantPos.set(ball.position.x*.55,3.2+ball.position.y*.45,Math.min(9,ball.position.z+9.5));this.wantLook.set(ball.position.x,Math.max(1,ball.position.y*.8),ball.position.z-2);this.fov=44;this.follow(dt,5);
      
      return;
    }
    const since=t-d.flight;
    this.once('land',()=>{
      stage.fire=0;stage.flashSlot(atBat.slot,1);fielder.set({flip:1});
      if(atBat.homeRun&&atBat.cleared){
        this.cue('label',{label:'HOME RUN!',kind:'strike'});this.cue('points',{points:HOME_RUN.points,final:true});audio.announce('Home run',.05);audio.fanfare('strike');audio.roar(1);stage.cheer(1);stage.lightShow(1);
        if(!reduced){this.shake=.06;for(let i=0;i<5;i++)setTimeout(()=>{const at={x:d.end.x-4+Math.random()*8,y:6+Math.random()*3,z:d.end.z+2-Math.random()*3};stage.sparks.burst(at,100,{speed:4.2,up:.4,colors:PARTY,size:.3,life:1.2,gravity:1.6,drag:1.8});stage.flashAt(at,.25);audio.firework();},120+i*260);}
      }else if(atBat.homeRun){
        audio.glove();this.cue('label',{label:'CAUGHT!',kind:'miss'});this.cue('points',{points:OUT_POINTS,final:true});audio.groan();audio.announce('What a catch',.1);stage.cheer(.4);
        if(!reduced)stage.sparks.burst(ball.position,30,{speed:2,up:.6,colors:SPARKLE,size:.14,life:.4,gravity:3});
      }else{
        audio.wall();this.cue('points',{points:atBat.wall});stage.cheer(atBat.wall>=5?.9:atBat.wall>0?.55:.2);
        audio.fx(atBat.wall>=5?'chime':'ding');
        if(!reduced){this.shake=.03;stage.sparks.burst({x:d.end.x,y:.95,z:d.end.z},atBat.wall>=5?90:40,{speed:3,up:1,colors:atBat.wall<0?[C('#ff5a6e'),C('#ffffff')]:PARTY,size:.2,life:.7,gravity:4});}
      }
    });
    if(d.trot){
      // Home run: the ball is gone, the batter trots round the bases.
      ball.visible=false;stage.batter.mesh.visible=false;const runner=stage.runner,v=clamp(since/2.6),p=along(runPath(4),v);
      runner.mesh.visible=true;runner.set({pose:v>=1?'cheer':'run',flip:p.segment===0||p.segment===3?1:-1});runner.place(p.x,p.z,Math.abs(Math.sin(a.t*12))*.1);
      this.wantPos.set(5.5,6.4,6.2);this.wantLook.set(0,.6,-3.4);this.fov=44;this.follow(dt,2.5);
      if(since>3.3)this.finish(a);
      return;
    }
    if(atBat.homeRun){ // caught at the wall
      const drop=clamp(since/.35);fielder.set({pose:'catch'});fielder.mesh.position.y=1.15*(1-drop);ball.position.set(fielder.mesh.position.x-.38,fielder.mesh.position.y+1.2,fielder.mesh.position.z+.05);
      this.wantPos.set(d.end.x*.7,3,d.end.z+8);this.wantLook.set(d.end.x,1.4,d.end.z);this.fov=40;this.follow(dt,3);
      if(since>1.4)this.finish(a);
      return;
    }
    // Off the wall, a bounce, then into the fielder's glove.
    const back=clamp(since/.55);
    if(back<1){ball.position.set(mix(d.end.x,d.pickup.x,back),Math.abs(Math.sin(back*Math.PI*1.5))*.9*(1-back*.5)+.12,mix(d.end.z,d.pickup.z,back));ball.rotation.x+=dt*10;fielder.set({pose:'run'});}
    else{this.once('glove',()=>{audio.glove();fielder.set({pose:'catch'});});fielder.place(d.pickup.x,d.pickup.z);ball.position.set(d.pickup.x-.36,1.2,d.pickup.z+.05);}
    this.wantPos.set(d.end.x*.55,4,d.end.z+12.5);this.wantLook.set(d.end.x*.9,1,d.end.z);this.fov=42;this.follow(dt,3);
    if(since>1.25)this.finish(a);
  }
  run(a,dt){
    const {stage,audio}=this,d=a.data,{atBat}=d,ball=stage.ball,runner=stage.runner,baseman=stage.basemen[d.base],bp=BASE_POS[d.base],reduced=a.reduced;
    this.once('go',()=>{stage.batter.mesh.visible=false;runner.mesh.visible=true;baseman.mesh.visible=true;baseman.set({pose:'stand'});stage.cheer(.6);});
    const u=clamp(a.t/d.duration),p=along(d.path,ease(u)*.25+u*.75);
    // Out: the runner pulls up a step short of the base.
    const stop=atBat.safe?1:.93,q=along(d.path,Math.min(stop,ease(u)*.25+u*.75));
    runner.place(q.x,q.z,u<1?Math.abs(Math.sin(a.t*14))*.1:0);
    if(u<1){runner.set({pose:'run',flip:p.segment===0||p.segment===3?1:-1});if(!reduced&&Math.random()<.5)stage.sparks.emit(q.x,.08,q.z,(Math.random()-.5)*.8,.5,(Math.random()-.5)*.8,DUST[Math.random()<.5?0:1],.22,.4,1.5,2);}
    // The throw from the outfield to the base.
    const fielder=stage.fielders.reduce((best,f)=>f.mesh.position.distanceToSquared(d.from)<best.mesh.position.distanceToSquared(d.from)?f:best,stage.fielders[0]);
    if(a.t<d.throwAt){ball.visible=true;ball.position.copy(d.from);}
    else{
      this.once('throw',()=>{fielder.set({pose:'throw'});audio.pitch();});
      const k=clamp((a.t-d.throwAt)/(d.ballAt-d.throwAt));
      if(k<1){ball.position.set(mix(d.from.x,d.target.x-.34,k),mix(d.from.y,1.15,k)+Math.sin(k*Math.PI)*2.6,mix(d.from.z,d.target.z,k));ball.rotation.x+=dt*14;if(k>.7)baseman.set({pose:'catch'});}
      else{this.once('caught',()=>{audio.glove();baseman.set({pose:'catch'});fielder.set({pose:'stand'});});ball.position.set(d.target.x-.34,1.15,d.target.z+.05);}
    }
    if(u>=1)this.once('result',()=>{
      const at=stage.project(bp.x,1.9,bp.z);
      if(atBat.safe){
        runner.set({pose:'cheer'});audio.slide();this.cue('label',{label:'SAFE!',kind:atBat.base>=3?'strike':'good',at});this.cue('points',{points:atBat.total,final:true});
        audio.announce('Safe',.05);audio.fanfare(atBat.base>=3?'strike':'good');audio.roar(atBat.base>=3?1:.6);stage.cheer(atBat.base>=3?1:.7);if(atBat.base>=3)stage.lightShow(.8);
        if(!reduced){stage.sparks.burst({x:bp.x,y:.2,z:bp.z},50,{speed:2.6,up:1.4,colors:DUST,size:.3,life:.6,gravity:3});
          stage.sparks.burst({x:bp.x,y:1.6,z:bp.z},atBat.base>=3?120:60,{speed:3.4,up:2,colors:PARTY,size:.18,life:.9,gravity:3});
          if(atBat.base>=3)for(const side of [-1,1])stage.confetti.shoot(new THREE.Vector3(bp.x+side*1.5,.3,bp.z),new THREE.Vector3(-side*.3,1,.1),90,6);}
      }else{
        runner.set({pose:'sad'});this.cue('label',{label:'OUT!',kind:'miss',at});this.cue('points',{points:atBat.total,final:true});
        audio.groan();audio.announce('Out',.05);audio.announce('Nice swing',1.1);stage.cheer(.25);if(!reduced)this.shake=.04;
      }
    });
    // Camera: high over the diamond, then pushing in on the base where the play is decided.
    const push=ease(clamp((a.t-d.duration*.45)/(d.duration*.5)));
    this.wantPos.set(mix(4.5,bp.x*.6+3.2,push),mix(7,4.2,push),mix(6.5,bp.z+8,push));this.wantLook.set(mix(0,bp.x,push),mix(.5,.9,push),mix(-3.5,bp.z,push));this.fov=mix(46,42,push);this.follow(dt,a.t<dt*1.5?99:3.2);
    if(a.t>Math.max(d.duration,d.ballAt)+1.5)this.finish(a);
  }
}
