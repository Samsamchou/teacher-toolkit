// Sound for the single-player 3D soccer pitch: a short list of the CC0 clips and announcer lines used by
// GPT Sites games (credits in /live-3d/soccer/audio-v1/manifest.json). Anything missing falls back to synthesis.
import {Bowling3DAudio} from './audio3d.js';

const clip=file=>`/live-3d/soccer/audio-v1/${file}`;
export const SOCCER_LITE_SAMPLES={
  sc_kick:clip('sc-kick.mp3'),sc_net:clip('sc-net.mp3'),sc_save:clip('sc-save.mp3'),sc_whistle:clip('sc-whistle.mp3'),
  sc_cheer:clip('sc-cheer.mp3'),aww:clip('aww.mp3'),voice_goal:clip('voice-goal.mp3'),voice_what_a_save:clip('voice-what-a-save.mp3'),
};
/** Fetches the clips into the browser cache before the first kick (no decoding, so no sound permission is needed). */
export function prefetchSoccerAudio(){
  return Promise.all(Object.values(SOCCER_LITE_SAMPLES).map(url=>fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)));
}

export class SoccerAudio extends Bowling3DAudio{
  load(entries=SOCCER_LITE_SAMPLES){return super.load(entries);}
  kick(power=1){
    if(this.sample('sc_kick',{gain:.5+power*.5}))return;
    this.tone(120,{end:45,duration:.18,gain:.5+power*.3});this.noise({duration:.06,gain:.35,type:'lowpass',freq:900,attack:.001});
  }
  net(power=1){
    if(this.sample('sc_net',{gain:.6+power*.4}))return;
    this.noise({duration:.5,gain:.3+power*.12,type:'bandpass',freq:2600,endFreq:900,q:.8,attack:.005});this.tone(90,{end:60,duration:.25,gain:.2});
  }
  save(power=1){
    if(this.sample('sc_save',{gain:.6+power*.4}))return;
    this.noise({duration:.09,gain:.45,type:'lowpass',freq:1400,attack:.001});this.tone(210,{end:90,duration:.14,gain:.35});
  }
  post(strength=1){for(const [f,a] of [[620,.5],[1250,.3],[1880,.2]])this.tone(f,{duration:.7,gain:a*(.2+strength*.25),type:'triangle',attack:.001});}
  bounce(strength=1){this.tone(140,{end:60,duration:.12,gain:.15+strength*.3});this.noise({duration:.05,gain:.08+strength*.1,type:'lowpass',freq:600});}
  whistle(){
    if(this.sample('sc_whistle',{gain:.6}))return;
    this.tone(2900,{duration:.35,gain:.12,type:'square',filter:{type:'bandpass',freq:3000,q:4}});
  }
  roar(level=1){if(!this.sample('sc_cheer',{gain:.3+level*.6}))super.cheer(level);}
  groan(){super.aww();}
}
