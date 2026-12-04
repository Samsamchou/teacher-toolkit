// Sound for 3D World Pup Soccer. Shares the crowd, card, replay and fanfare clips with the other 3D games;
// pitch sounds (kick, net, save, post, whistle, crowd) use the CC0 clips in /soccer3d/audio (scripts/prepare-soccer3d-audio.mjs)
// and fall back to synthesis when a file cannot load.
import {Bowling3DAudio,BOWLING3D_SAMPLES} from '../bowling3d/audio3d.js';

const shared=Object.fromEntries(Object.entries(BOWLING3D_SAMPLES).filter(([name])=>!/^(roll|strike|pins|pin_hit_|voice_)/.test(name)));
const clip=file=>`/soccer3d/audio/${file}`;
/** Clips for the pitch; files that are missing are simply skipped (synth fallback). */
export const SOCCER3D_SAMPLES={...shared,
  sc_kick:clip('sc-kick.wav'),sc_net:clip('sc-net.wav'),sc_save:clip('sc-save.wav'),sc_post:clip('sc-post.mp3'),sc_whistle:clip('sc-whistle.mp3'),sc_whistle_long:clip('sc-whistle-long.mp3'),
  sc_roar:clip('sc-roar.mp3'),sc_cheer:clip('sc-cheer.mp3'),
  voice_goal:clip('voice-goal.mp3'),voice_what_a_save:clip('voice-what-a-save.mp3'),voice_final_shot:clip('voice-final-shot.mp3'),
  voice_golden_ball:clip('voice-golden-ball.mp3'),voice_silver_ball:clip('voice-silver-ball.mp3'),voice_cheeky_cat:clip('voice-cheeky-cat.mp3'),
  voice_yellow_card:clip('voice-yellow-card.mp3'),voice_red_card:clip('voice-red-card.mp3'),voice_so_close:clip('voice-so-close.mp3'),voice_winner:clip('voice-winner.mp3'),
};

export class SoccerAudio extends Bowling3DAudio{
  load(entries=SOCCER3D_SAMPLES){return super.load(entries);}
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
  post(strength=1){
    if(this.sample('sc_post',{gain:.5+strength*.5}))return;
    for(const [f,a] of [[620,.5],[1250,.3],[1880,.2]])this.tone(f,{duration:.7,gain:a*(.2+strength*.25),type:'triangle',attack:.001});
  }
  bounce(strength=1){this.tone(140,{end:60,duration:.12,gain:.15+strength*.3});this.noise({duration:.05,gain:.08+strength*.1,type:'lowpass',freq:600});}
  whistle(long=false){
    if(this.sample(long?'sc_whistle_long':'sc_whistle',{gain:.6}))return;
    const length=long?.9:.35;this.tone(2900,{duration:length,gain:.12,type:'square',filter:{type:'bandpass',freq:3000,q:4}});this.tone(3150,{duration:length,gain:.06,type:'square',filter:{type:'bandpass',freq:3200,q:4}});
  }
  /** Stadium roar for a goal; falls back to the shared cheer. */
  roar(level=1){if(!this.sample(level>.7?'sc_roar':'sc_cheer',{gain:.3+level*.6}))super.cheer(level);}
  /** Crowd "oh" (shared recording from /bowling3d/audio). */
  groan(){super.aww();}
}
