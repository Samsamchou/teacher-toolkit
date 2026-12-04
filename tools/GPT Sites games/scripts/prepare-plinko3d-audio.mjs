// Announcer lines for 3D Plink-oh! (same synthetic voice as the other 3D games) → public/plinko3d/audio + manifest.
// Run: node scripts/prepare-plinko3d-audio.mjs   (needs python with edge-tts 7.3.1 and ffmpeg on PATH)
// The peg, reveal and music sounds are the game's own clips in public/plinkoh/audio; crowd, card and firework
// clips are shared with /bowling3d/audio (CC0, listed in its manifest).
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const root=fileURLToPath(new URL('..',import.meta.url)),outDir=`${root}public/plinko3d/audio/`,work=join(tmpdir(),'plinko3d-tts');
mkdirSync(outDir,{recursive:true});mkdirSync(work,{recursive:true});
const sha=buffer=>createHash('sha256').update(buffer).digest('hex');
const VOICE='en-US-GuyNeural',RATE='+6%',PITCH='+8Hz';
const LINES={jackpot:'Jackpot!',ball_two:'Ball two!',double_pegs:'Double pegs!',double_slot:'Double slot!',bonus_10:'Bonus ten!',
  second_chance:'Second chance!',big_ball:'Big ball!',safe_landing:'Safe landing!',nice_drop:'Nice drop!',winner:'Winner!'};
const manifest={generated:'scripts/prepare-plinko3d-audio.mjs',note:`Announcer: generated with edge-tts 7.3.1, voice ${VOICE}, rate ${RATE}, pitch ${PITCH}; leading silence trimmed, loudness normalised, mono MP3 96 kbps.`,clips:{}};
for(const [key,text] of Object.entries(LINES)){
  const raw=join(work,`${key}.mp3`),file=`voice-${key.replaceAll('_','-')}.mp3`;
  execFileSync('python',['-m','edge_tts','-v',VOICE,`--rate=${RATE}`,`--pitch=${PITCH}`,'-t',text,'--write-media',raw],{stdio:'ignore'});
  execFileSync('ffmpeg',['-v','error','-y','-i',raw,'-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-14:TP=-1.5:LRA=7',
    '-ar','44100','-ac','1','-b:a','96k',outDir+file]);
  const buffer=readFileSync(outDir+file);
  manifest.clips[`voice_${key}`]={file,text,bytes:buffer.length,sha256:sha(buffer)};
  console.log(key.padEnd(14),file.padEnd(26),buffer.length);
}
writeFileSync(outDir+'manifest.json',JSON.stringify(manifest,null,1));
rmSync(work,{recursive:true,force:true});
