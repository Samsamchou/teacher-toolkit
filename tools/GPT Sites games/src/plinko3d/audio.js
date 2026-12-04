// Sound for 3D Plink-oh!: the game's own peg, reveal and music clips (public/plinkoh/audio), the shared crowd,
// card and firework clips of the other 3D games, and a rising scale — each peg the ball pops plays one step higher.
import {Bowling3DAudio,BOWLING3D_SAMPLES} from '../bowling3d/audio3d.js';

const shared=Object.fromEntries(Object.entries(BOWLING3D_SAMPLES).filter(([name])=>!/^(roll|strike|pins|pin_hit_|voice_)/.test(name)));
const own=id=>`/plinkoh/audio/${id}.wav`;
const voice=file=>`/plinko3d/audio/${file}`;
export const PLINKO3D_MUSIC=own('music');
/** Clips; any file that is missing is skipped and the cue is synthesized. */
export const PLINKO3D_SAMPLES={...shared,
  po_peg:own('peg'),po_pink:own('pink'),po_reveal:own('reveal'),po_transfer:own('transfer'),po_team:own('team'),po_round:own('round'),
  ...Object.fromEntries(['jackpot','ball_two','double_pegs','double_slot','bonus_10','second_chance','big_ball','safe_landing','nice_drop','winner']
    .map(key=>[`voice_${key}`,voice(`voice-${key.replaceAll('_','-')}.mp3`)])),
};
// Major pentatonic steps: the more pegs a ball pops, the higher it sings.
const SCALE=[0,2,4,7,9,12,14,16,19,21,24,26,28,31,33,36];

export class PlinkoAudio extends Bowling3DAudio{
  load(entries=PLINKO3D_SAMPLES){return super.load(entries);}
  startMusic(url=PLINKO3D_MUSIC){return super.startMusic(url);}
  /** The n-th peg of this drop (0-based). pan: -1 left … 1 right. */
  peg(n,{pink=false,pan=0}={}){
    const step=SCALE[Math.min(n,SCALE.length-1)],rate=2**(step/12)*(pink?1.06:1);
    if(this.sample(pink?'po_pink':'po_peg',{gain:.75,rate:Math.min(rate,3.2),pan}))return;
    const f=523*2**(step/12);this.tone(f,{duration:.22,gain:.14,type:'triangle',pan,attack:.002});this.tone(f*2,{duration:.12,gain:.05,pan});
  }
  /** The ball drops into the board. */
  drop(){this.noise({duration:.25,gain:.12,freq:900,endFreq:300,q:1.2});this.tone(660,{end:330,duration:.18,gain:.08,type:'triangle'});}
  /** Ball lands in a slot worth `value`; top: the best slot on this board. */
  land(value,top=false){
    this.tone(196,{end:98,duration:.18,gain:.35});this.noise({duration:.08,gain:.2,type:'lowpass',freq:800});
    if(!this.sample('po_reveal',{gain:.8,delay:.05}))this.fx('ding');
    if(top){this.fanfare('strike');this.cheer(1);for(let i=0;i<4;i++)this.firework(.3+i*.32);}
    else if(value>=40){this.fanfare('spare');this.cheer(.7);}
    else{this.fanfare('good');this.cheer(.4);}
  }
}
