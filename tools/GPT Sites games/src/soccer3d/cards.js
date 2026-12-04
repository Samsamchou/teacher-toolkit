// Power cards for 3D World Pup Soccer: the shared 3D card reveal (game3d/card-kit.js) and the pitch effects.
// The cards and their rules stay in worldpup-model.mjs (Win 10, Win 5, Miss Shot, Lose 5, Lose 10).
import * as THREE from 'three';
import {CardReveal,textPlate} from '../game3d/card-kit.js';
import {withCardArt} from '../game3d/card-art.mjs';
import {CARDS} from '../worldpup-model.mjs';

const C=hex=>new THREE.Color(hex);
const ease=v=>v*v*(3-2*v),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const back=v=>{const c=1.7,x=clamp(v)-1;return 1+(c+1)*x*x*x+c*x*x;};

// How each card looks on its 3D face and what the announcer says. length: effect time for cards that are not a kick.
const SHOW={
  win10:{name:'Golden Ball',symbol:'+10',color:'#f7b42e',dark:'#9b4d08',voice:'Golden ball',ball:'gold',trail:['#fff1a8','#ffc21f','#ff8a1f']},
  win5:{name:'Silver Ball',symbol:'+5',color:'#8fa6c9',dark:'#3b4a6b',voice:'Silver ball',ball:'silver',trail:['#ffffff','#cfe0ff','#8fb2ff']},
  miss:{name:'Cheeky Cat',symbol:'?!',color:'#a865ea',dark:'#5917a0',voice:'Cheeky cat',trail:['#ffd27a','#ff9a3d','#ffffff']},
  lose5:{name:'Yellow Card',symbol:'−5',color:'#f2c400',dark:'#7a5a00',voice:'Yellow card',length:4.2,trail:['#fff36b','#ffd400','#ffffff']},
  lose10:{name:'Red Card',symbol:'−10',color:'#e8283c',dark:'#7a0716',voice:'Red card',length:4.4,trail:['#ff8a8a','#ff2a3a','#ffffff']},
};
export const SOCCER_CARDS=Object.fromEntries(Object.entries(SHOW).map(([id,show])=>[id,{...show,points:CARDS[id].points,rule:CARDS[id].name}]));
export const cardTrail=id=>(SOCCER_CARDS[id]?.trail||['#ffffff']).map(C);
export const isPenaltyCard=id=>id==='lose5'||id==='lose10';

export class SoccerCards{
  constructor(stage,audio){
    this.stage=stage;this.audio=audio;this.effect=null;const scene=stage.scene;
    this.kit=new CardReveal({scene,overlay:stage.overlay,camera:stage.camera,sparks:stage.sparks,audio,meta:id=>withCardArt('soccer',id,SOCCER_CARDS[id]),trail:cardTrail,voice:id=>SOCCER_CARDS[id].voice});
    // Referee card held up above the kicker, and the team's score plate for the penalty cards.
    this.refCard=new THREE.Mesh(new THREE.PlaneGeometry(.75,1.05),new THREE.MeshBasicMaterial({color:'#ffd400',toneMapped:false,side:THREE.DoubleSide}));
    this.refCard.visible=false;this.refCard.renderOrder=7;scene.add(this.refCard);
    this.plate=new THREE.Mesh(new THREE.PlaneGeometry(2,.88),new THREE.MeshBasicMaterial({transparent:true,toneMapped:false,side:THREE.DoubleSide}));
    this.plate.visible=false;this.plate.renderOrder=7;scene.add(this.plate);
  }
  get reveal(){return this.kit.reveal;}
  get running(){return !!this.effect;}
  /** The card flies out of the ball on the spot, flips and stops in front of the camera. */
  show(id,options={}){this.hideProps();return this.kit.show(id,{...options,from:this.stage.ball.position});}
  /** The card shrinks into the ball, which turns gold/silver (or glows) in the card's colour. */
  absorb(u){
    const stage=this.stage;
    this.kit.absorb(u,stage.ball.position,(id,reduced)=>{
      const card=SOCCER_CARDS[id];if(card.ball)stage.setBallKind(card.ball);
      stage.setAura(card.color,.8);this.audio.fx('sparkle');
      if(!reduced)stage.sparks.burst(stage.ball.position,70,{speed:2.6,up:1.2,colors:cardTrail(id),size:.1,life:.7,gravity:2});
    });
  }
  setPlate(team,fill){
    this.plate.material.map?.dispose();
    this.plate.material.map=textPlate([[String(team.name).toUpperCase().slice(0,14),58,70],[String(team.score),104,152]],{fill,color:'#fff'});this.plate.material.needsUpdate=true;
  }
  hideProps(){this.refCard.visible=false;this.plate.visible=false;this.effect=null;}
  reset(){this.hideProps();this.kit.hide();this.stage.setAura(null,0);this.stage.setBallKind('normal');}
  update(dt){this.kit.update(dt);}
  /** Starts a penalty card (Lose 5 / Lose 10). options: {team:{name,score}, lost, cue, reduced, shake}. */
  start(id,options){
    this.effect={id,t:0,options,fired:new Set(),length:SOCCER_CARDS[id].length*(options.reduced?.7:1)};
    this.refCard.material.color.set(id==='lose10'?'#e8283c':'#ffd400');
    this.setPlate(options.team||{name:'Team',score:0},'#1b1240');
  }
  /** Camera wish while a penalty card plays: close on the kicker with the card above. */
  camera(){
    const k=this.stage.kicker.mesh.position,push=clamp(this.effect.t/this.effect.length);
    return {pos:[k.x+1.2,1.95+push*.15,k.z+5.6-push*.5],look:[k.x-.2,1.85,k.z],fov:46};
  }
  /** Advances the penalty card. Returns {done, slow}. */
  step(dt){
    const e=this.effect;if(!e)return {done:true,slow:1};
    const {stage,audio}=this,{options}=e,reduced=!!options.reduced,trail=cardTrail(e.id),camera=stage.camera,k=stage.kicker.mesh.position;
    const fire=(key,at,fn)=>{if(e.t>=at&&!e.fired.has(key)){e.fired.add(key);fn();}};
    const label=(text,kind='miss')=>options.cue?.('label',{label:text,kind,cardId:e.id});
    e.t+=dt;const t=e.t,leave=t>e.length-.5?1-clamp((t-(e.length-.5))/.5):1,team=options.team||{name:'Team',score:0},lost=options.lost??Math.abs(SOCCER_CARDS[e.id].points);
    // The referee's card shoots up above the kicker and wobbles.
    const up=back(clamp((t-.15)/.45))*leave;
    this.refCard.visible=t>.15&&up>.01;this.refCard.position.set(k.x+.25,2.25+up*.35+Math.sin(t*6)*.03,k.z);this.refCard.quaternion.copy(camera.quaternion);
    this.refCard.rotateZ(Math.sin(t*3)*.12);this.refCard.scale.setScalar(Math.max(.01,up));
    fire('whistle',.1,()=>{audio.whistle(true);stage.kicker.set({pose:'idle'});});
    fire('gasp',.55,()=>{audio.fx('gasp');stage.cheer(.3);if(!reduced)stage.sparks.burst(this.refCard.position,60,{speed:2.4,up:.8,colors:trail,size:.1,life:.6,gravity:2});options.shake?.(.03);});
    // Score plate: shows the team's score, then drops by the lost points.
    const pop=back(clamp((t-.9)/.4))*leave;
    this.plate.visible=t>.9&&pop>.01;this.plate.position.set(k.x-1.2,2.4,k.z+.2);this.plate.quaternion.copy(camera.quaternion);this.plate.scale.setScalar(Math.max(.01,pop));
    if(t>1.9&&t<2.4)this.plate.position.x+=Math.sin(t*60)*.05*(1-(t-1.9)/.5);
    fire('drop',1.9,()=>{
      this.setPlate({...team,score:Math.max(0,team.score-lost)},'#5a0d1d');audio.fx('deflate');audio.groan();
      label(lost?`−${lost} POINTS`:'NO POINTS TO LOSE','miss');options.cue?.('cardScore',{cardId:e.id,lost});
      if(!reduced)stage.sparks.burst(this.plate.position,50,{speed:2,up:-.5,colors:[C('#ff4d6d'),C('#ffffff')],size:.09,life:.6,gravity:4});
    });
    if(e.t>=e.length){this.effect=null;this.hideProps();return {done:true,slow:1};}
    return {done:false,slow:1};
  }
}
