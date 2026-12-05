// Copied from GPT Sites games (src/baseball3d/audio.js (iPad clip list)) for Lesson Hub single-player 3D games; keep the two in step when fixing bugs.
// Sound for 3D Baseball. Field, crowd, weather and announcer clips are in /baseball3d/audio (CC0 recordings approved by
// the teacher and edge-tts lines, see scripts/prepare-baseball3d-audio.mjs); the crowd "oh", fireworks and fanfare are
// shared with the other 3D games. Every recorded sound falls back to synthesis when its file cannot load.
import {Bowling3DAudio} from './audio3d.js';

// iPad clip list: bat, glove and wall sounds, two crowd sounds and four short calls (no park or rain loops).
// Crowd 'oh' and the fanfare come from the bowling folder, so a student who played bowling already has them.
const clip=file=>'/live-3d/baseball/audio-v1/'+file,shared=file=>'/live-3d/bowling/audio-v1/'+file;
export const BASEBALL3D_SAMPLES={aww:shared('aww.mp3'),cheer:shared('cheer.mp3'),cheer_big:shared('cheer-big.mp3'),
  bb_crack:clip('bb-crack.mp3'),bb_glove:clip('bb-glove.mp3'),bb_wall:clip('bb-wall.mp3'),bb_cheer:clip('bb-cheer.mp3'),bb_roar:clip('bb-roar.mp3'),
  ...Object.fromEntries(['power_shot','curve_ball','home_run','what_a_catch'].map(key=>['voice_'+key,clip('voice-'+key.replaceAll('_','-')+'.mp3')])),
};

export class BaseballAudio extends Bowling3DAudio{
  constructor(){super();this.loops=new Map();}
  load(entries=BASEBALL3D_SAMPLES){return super.load(entries);}
  pitch(){this.noise({duration:.32,gain:.16,freq:900,endFreq:3200,q:1.2});}
  /** Bat on ball. */
  crack(power=false){
    if(this.sample('bb_crack',{gain:1,rate:power?.9:1}))return;
    this.noise({duration:.05,gain:.6,type:'highpass',freq:1800,attack:.001});this.tone(power?620:820,{end:260,duration:.09,gain:.5,type:'triangle',attack:.001});this.tone(180,{end:90,duration:.12,gain:.35});
  }
  whiff(){this.noise({duration:.22,gain:.22,freq:500,endFreq:2400,q:.9});}
  wall(){if(!this.sample('bb_wall',{gain:.95})){this.tone(140,{end:60,duration:.22,gain:.55});this.noise({duration:.1,gain:.25,type:'lowpass',freq:700});}}
  glove(){if(!this.sample('bb_glove',{gain:.95})){this.noise({duration:.06,gain:.45,type:'lowpass',freq:1500,attack:.001});this.tone(240,{end:110,duration:.1,gain:.3});}}
  slide(){if(!this.sample('bb_slide',{gain:.9}))this.noise({duration:.45,gain:.2,freq:1200,endFreq:500,q:.7,attack:.02});}
  thunder(){if(!this.sample('bb_thunder',{gain:.8})){this.noise({duration:1.6,gain:.4,type:'lowpass',freq:260,attack:.01,hold:.3});this.tone(60,{end:32,duration:1.2,gain:.4});}}
  /** Ballpark crowd: the big roar for home runs and close plays, a cheer for the rest. */
  roar(level=1){if(!this.sample(level>.7?'bb_roar':'bb_cheer',{gain:.35+level*.55}))super.cheer(level);}
  groan(){super.aww();}
  /** A quiet looping bed (the park between plays, rain): level 0 fades it out and stops it. */
  loop(name,level){
    if(!this.ready)return;
    const c=this.context,t=c.currentTime;let item=this.loops.get(name);
    if(!item){
      const buffer=this.samples.get(name);if(!buffer||level<=0)return;
      const source=c.createBufferSource(),gain=c.createGain();source.buffer=buffer;source.loop=true;source.loopStart=.03;source.loopEnd=Math.max(.1,buffer.duration-.03);
      gain.gain.value=0;source.connect(gain).connect(this.master);source.start(0,.03);item={source,gain};this.loops.set(name,item);
    }
    item.gain.gain.setTargetAtTime(level,t,.5);
    if(level<=0){this.loops.delete(name);try{item.source.stop(t+2.5);}catch{}}
  }
  park(on){this.loop('bb_park',on?.12:0);}
  rain(on){this.loop('bb_rain',on?.3:0);}
  stop(){for(const name of [...this.loops.keys()])this.loop(name,0);super.stop();}
}
