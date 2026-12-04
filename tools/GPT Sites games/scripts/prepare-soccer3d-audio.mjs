// Cuts the downloaded CC0 pitch recordings into game-ready clips and writes public/soccer3d/audio/manifest.json.
// Run: node scripts/prepare-soccer3d-audio.mjs   (needs ffmpeg on PATH; sources in qa/soccer3d-audio-20261127/source)
// The recordings were listed for the teacher and approved before download (2026-11-27). Crowd "oh", card, replay
// and fanfare clips are shared with /bowling3d/audio and are not repeated here.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const sourceDir=`${root}qa/soccer3d-audio-20261127/source/`,outDir=`${root}public/soccer3d/audio/`;
mkdirSync(outDir,{recursive:true});
const RATE=44100,sha=buffer=>createHash('sha256').update(buffer).digest('hex');
const FS='CC0 1.0 (Freesound; HQ preview MP3)';
const fsPage=(user,id)=>`https://freesound.org/people/${user}/sounds/${id}/`,fsFile=(id,uid)=>`https://cdn.freesound.org/previews/${String(id).slice(0,-3)}/${id}_${uid}-hq.mp3`;
const SOURCES={
  'fs-261267-kick.mp3':{page:fsPage('musita182',261267),url:fsFile(261267,2399519),licence:FS},
  'fs-555042-kick-alt.mp3':{page:fsPage('bittermelonheart',555042),url:fsFile(555042,11910076),licence:FS,used:false},
  'fs-813410-net.mp3':{page:fsPage('Luisa_Sanchez',813410),url:fsFile(813410,17552599),licence:FS,used:false},
  'fs-816989-net-short.mp3':{page:fsPage('Luisa_Sanchez',816989),url:fsFile(816989,17552599),licence:FS},
  'fs-164536-glove-catch.mp3':{page:fsPage('martinimeniscus',164536),url:fsFile(164536,2320755),licence:FS},
  'fs-336000-pole-hit.mp3':{page:fsPage('Ev-Dawg',336000),url:fsFile(336000,1772601),licence:FS},
  'fs-406490-hoop-pipe.mp3':{page:fsPage('Anthousai',406490),url:fsFile(406490,5923045),licence:FS},
  'fs-218318-referee-whistle.mp3':{page:fsPage('SpliceSound',218318),url:fsFile(218318,1480854),licence:FS},
  'fs-631849-whistle-alt.mp3':{page:fsPage('Musik-Fan',631849),url:fsFile(631849,13817463),licence:FS,used:false},
  'fs-528799-goal-crowd.mp3':{page:fsPage('D.jones',528799),url:fsFile(528799,11431915),licence:FS},
  'fs-829455-stadium-goal.mp3':{page:fsPage('itmightgetloud',829455),url:fsFile(829455,3625328),licence:FS},
  'fs-397434-crowd-cheer.mp3':{page:fsPage('FoolBoyMedia',397434),url:fsFile(397434,4019029),licence:FS,used:false},
};
const TTS='Generated with edge-tts 7.3.1, voice en-US-GuyNeural, rate +6%, pitch +8Hz';
const LINES={goal:'Goal!',what_a_save:'What a save!',final_shot:'Final shot!',golden_ball:'Golden ball!',silver_ball:'Silver ball!',
  cheeky_cat:'Cheeky cat!',yellow_card:'Yellow card!',red_card:'Red card!',so_close:'So close!',winner:'Winner!'};
for(const [key,text] of Object.entries(LINES))SOURCES[`tts-sc-${key}.mp3`]={page:null,url:null,licence:TTS,text};

function decode(name,channels,filter){
  const raw=execFileSync('ffmpeg',['-v','error','-i',sourceDir+name,...(filter?['-af',filter]:[]),'-ac',String(channels),'-ar',String(RATE),'-f','f32le','-'],{maxBuffer:1<<29});
  return {data:new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)),channels};
}
const cut=(clip,from,to)=>({channels:clip.channels,data:clip.data.slice(Math.round(from*RATE)*clip.channels,to==null?undefined:Math.round(to*RATE)*clip.channels)});
function fade(clip,inSeconds,outSeconds){
  const {data,channels}=clip,frames=data.length/channels,a=Math.round(inSeconds*RATE),b=Math.round(outSeconds*RATE);
  for(let i=0;i<frames;i++){
    const gain=Math.min(1,a?i/a:1,b?(frames-1-i)/b:1);
    if(gain<1)for(let c=0;c<channels;c++)data[i*channels+c]*=gain*gain*(3-2*gain);
  }
  return clip;
}
function normalize(clip,peakDb){
  let peak=0;for(const v of clip.data)peak=Math.max(peak,Math.abs(v));
  const gain=peak?10**(peakDb/20)/peak:1;for(let i=0;i<clip.data.length;i++)clip.data[i]*=gain;
  return clip;
}
function trimStart(clip,threshold=.03,lead=.004){
  const {data,channels}=clip;let first=0;
  for(let i=0;i<data.length;i++)if(Math.abs(data[i])>threshold){first=Math.floor(i/channels);break;}
  return cut(clip,Math.max(0,first/RATE-lead));
}
function mix(parts){
  const channels=parts[0][0].channels,frames=Math.max(...parts.map(([clip,at])=>Math.round(at*RATE)+clip.data.length/channels)),data=new Float32Array(frames*channels);
  for(const [clip,at,gain=1] of parts){const offset=Math.round(at*RATE)*channels;for(let i=0;i<clip.data.length;i++)data[offset+i]+=clip.data[i]*gain;}
  return {data,channels};
}
function wav(clip){
  const {data,channels}=clip,buffer=Buffer.alloc(44+data.length*2);
  buffer.write('RIFF',0);buffer.writeUInt32LE(36+data.length*2,4);buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16);
  buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(channels,22);buffer.writeUInt32LE(RATE,24);buffer.writeUInt32LE(RATE*channels*2,28);
  buffer.writeUInt16LE(channels*2,32);buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(data.length*2,40);
  for(let i=0;i<data.length;i++)buffer.writeInt16LE(Math.round(Math.max(-1,Math.min(1,data[i]))*32767),44+i*2);
  return buffer;
}
const mp3=(clip,kbps)=>execFileSync('ffmpeg',['-v','error','-f','wav','-i','-','-codec:a','libmp3lame','-b:a',`${kbps}k`,'-f','mp3','-'],{input:wav(clip),maxBuffer:1<<28});

const manifest={generated:'scripts/prepare-soccer3d-audio.mjs',note:`Pitch recordings are CC0 (approved list, downloaded 2026-11-27). Announcer: ${TTS}. Crowd "oh", card, replay and fanfare clips are shared with /bowling3d/audio.`,sources:{},clips:{}};
for(const [name,info] of Object.entries(SOURCES))manifest.sources[name]={...info,sha256:sha(readFileSync(sourceDir+name))};
function emit(name,file,buffer,source,processing,extra={}){
  writeFileSync(outDir+file,buffer);
  manifest.clips[name]={file,...extra,bytes:buffer.length,sha256:sha(buffer),source,processing};
  console.log(name.padEnd(22),file.padEnd(26),String(buffer.length).padStart(8));
}
const shot=(name,file,source,from,to,{peak=-2,fadeIn=.003,fadeOut=.08,trim=true}={})=>{
  let clip=cut(decode(source,1),from,to);if(trim)clip=trimStart(clip,.02);
  emit(name,file,wav(normalize(fade(clip,fadeIn,fadeOut),peak)),source,`${from}–${to} s, ${trim?'silence trimmed, ':''}mono, peak ${peak} dB`);
};

// Pitch.
shot('sc_kick','sc-kick.wav','fs-261267-kick.mp3',0,.45,{peak:-1,fadeOut:.12});
shot('sc_net','sc-net.wav','fs-816989-net-short.mp3',.08,.72,{peak:-3,fadeOut:.2});
shot('sc_save','sc-save.wav','fs-164536-glove-catch.mp3',.2,.75,{peak:-2,fadeOut:.15});
// Post: the short pole hit for the knock, the hoop pipe underneath for the ring.
emit('sc_post','sc-post.mp3',mp3(normalize(fade(mix([[trimStart(decode('fs-336000-pole-hit.mp3',1),.02),0,1],[trimStart(cut(decode('fs-406490-hoop-pipe.mp3',1),0,1.4),.02),0,.55]]),.002,.5),-2),96),
  'fs-336000-pole-hit.mp3 + fs-406490-hoop-pipe.mp3','pole hit 0–0.47 s over hoop pipe 0–1.4 s at 0.55, mono, peak −2 dB, MP3 96 kbps');
emit('sc_whistle','sc-whistle.mp3',mp3(normalize(fade(trimStart(cut(decode('fs-218318-referee-whistle.mp3',1),0,1.2),.02),0,.5),-4),96),'fs-218318-referee-whistle.mp3','0–1.2 s, silence trimmed, mono, peak −4 dB, MP3 96 kbps');
// Full-time / card whistle: two short blasts, then the same blast held twice as long (pitch kept).
{
  const blast=fade(trimStart(cut(decode('fs-218318-referee-whistle.mp3',1),0,.75),.02),0,.12);
  const held=fade(trimStart(cut(decode('fs-218318-referee-whistle.mp3',1,'atempo=0.5'),0,2.2),.02),0,.6);
  emit('sc_whistle_long','sc-whistle-long.mp3',mp3(normalize(mix([[blast,0,1],[blast,.42,1],[held,.9,1]]),-4),96),'fs-218318-referee-whistle.mp3',
    'two blasts (0–0.75 s) at 0 and 0.42 s, then the blast slowed to half speed with atempo (same pitch) at 0.9 s, mono, peak −4 dB, MP3 96 kbps');
}
// Crowd: a real stadium goal reaction for the big roar, a football crowd swell for the smaller cheer.
emit('sc_roar','sc-roar.mp3',mp3(normalize(fade(cut(decode('fs-829455-stadium-goal.mp3',2),14.8,20.3),.05,1.6),-1),128),'fs-829455-stadium-goal.mp3','14.8–20.3 s (second take), fades, MP3 128 kbps');
emit('sc_cheer','sc-cheer.mp3',mp3(normalize(fade(cut(decode('fs-528799-goal-crowd.mp3',2),4.2,8.2),.25,1.3),-3),128),'fs-528799-goal-crowd.mp3','4.2–8.2 s, fades, MP3 128 kbps');
// Announcer.
for(const [key,text] of Object.entries(LINES))
  emit(`voice_${key}`,`voice-${key.replaceAll('_','-')}.mp3`,mp3(normalize(fade(cut(trimStart(decode(`tts-sc-${key}.mp3`,1),.02,.01),0,1.45),0,.12),-1.5),96),`tts-sc-${key}.mp3`,'silence trimmed, mono, MP3 96 kbps',{text});

writeFileSync(outDir+'manifest.json',JSON.stringify(manifest,null,1));
const total=Object.values(manifest.clips).reduce((sum,clip)=>sum+clip.bytes,0);
console.log(`${Object.keys(manifest.clips).length} clips, ${(total/1024).toFixed(0)} KB → ${outDir}`);
