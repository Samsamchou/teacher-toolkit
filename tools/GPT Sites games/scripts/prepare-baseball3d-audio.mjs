// Cuts the downloaded CC0 ballpark recordings into game-ready clips, records the announcer lines and writes
// public/baseball3d/audio/manifest.json.
// Run: node scripts/prepare-baseball3d-audio.mjs   (needs ffmpeg and python with edge-tts 7.3.1 on PATH; sources in
// qa/baseball3d-audio-20261128/source). The recordings were listed for the teacher and approved before download
// (2026-11-28, qa/baseball3d-audio-20261128/LIST.md). Crowd "oh", fireworks and fanfare are shared with /bowling3d/audio.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const sourceDir=`${root}qa/baseball3d-audio-20261128/source/`,outDir=`${root}public/baseball3d/audio/`;
mkdirSync(outDir,{recursive:true});
const RATE=44100,sha=buffer=>createHash('sha256').update(buffer).digest('hex');
const FS='CC0 1.0 (Freesound; HQ preview MP3)';
const fs=(user,id,uid,extra={})=>({page:`https://freesound.org/people/${user}/sounds/${id}/`,url:`https://cdn.freesound.org/previews/${String(id).slice(0,-3)}/${id}_${uid}-hq.mp3`,licence:FS,...extra});
const SOURCES={
  'fs-162886-bat-hit.mp3':fs('martinimeniscus',162886,2320755),
  'fs-851452-bat-hit-alt.mp3':fs('hashtagsmcgee',851452,18730792,{used:false}),
  'fs-860786-softball-hit.mp3':fs('bowlingballout',860786,485650,{used:false}),
  'fs-164499-glove-catch.mp3':fs('martinimeniscus',164499,2320755),
  'fs-816984-glove-alt.mp3':fs('Luisa_Sanchez',816984,17552599,{used:false}),
  'fs-662261-ball-fence.mp3':fs('jamesdrake89',662261,4980667),
  'fs-813533-dirt-drag.mp3':fs('C-V',813533,8956746),
  'fs-426174-soil-slide.mp3':fs('NeoSpica',426174,7704891,{used:false}),
  'fs-649156-mlb-cheer.mp3':fs('tylermyers1992',649156,7149873),
  'fs-691975-homerun-crowd.mp3':fs('bmadore',691975,5111753),
  'fs-424295-park-ambience.mp3':fs('Douglas711',424295,3609277),
  'fs-436790-thunder.mp3':fs('roboroo',436790,3206727),
  'fs-392980-rain-loop.mp3':fs('dmk67',392980,5183830),
};
const VOICE='en-US-GuyNeural',VOICE_RATE='+6%',PITCH='+8Hz',TTS=`Generated with edge-tts 7.3.1, voice ${VOICE}, rate ${VOICE_RATE}, pitch ${PITCH}`;
const LINES={play_ball:'Play ball!',strike_out:'Strike out!',power_shot:'Power shot!',curve_ball:'Curve ball!',home_run:'Home run!',
  what_a_catch:'What a catch!',safe:'Safe!',out:'Out!',nice_swing:'Nice swing!',winner:'Winner!'};
for(const [key,text] of Object.entries(LINES)){
  const name=`tts-bb-${key}.mp3`;SOURCES[name]={page:null,url:null,licence:TTS,text};
  if(!existsSync(sourceDir+name))execFileSync('python',['-m','edge_tts','-v',VOICE,`--rate=${VOICE_RATE}`,`--pitch=${PITCH}`,'-t',text,'--write-media',sourceDir+name],{stdio:'ignore'});
}

function decode(name,channels){
  const raw=execFileSync('ffmpeg',['-v','error','-i',sourceDir+name,'-ac',String(channels),'-ar',String(RATE),'-f','f32le','-'],{maxBuffer:1<<29});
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
/** Makes a clip loop without a click: the tail is cross-faded into the head. */
function seamless(clip,overlap){
  const {data,channels}=clip,n=Math.round(overlap*RATE)*channels,length=data.length-n,out=new Float32Array(length);
  out.set(data.subarray(0,length));
  for(let i=0;i<n;i++){const k=i/n;out[i]=data[i]*Math.sqrt(k)+data[length+i]*Math.sqrt(1-k);}
  return {data:out,channels};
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

const manifest={generated:'scripts/prepare-baseball3d-audio.mjs',note:`Ballpark recordings are CC0 (approved list, downloaded 2026-11-28). Announcer: ${TTS}. Crowd "oh", fireworks and fanfare clips are shared with /bowling3d/audio.`,sources:{},clips:{}};
for(const [name,info] of Object.entries(SOURCES))manifest.sources[name]={...info,sha256:sha(readFileSync(sourceDir+name))};
function emit(name,file,buffer,source,processing,extra={}){
  writeFileSync(outDir+file,buffer);
  manifest.clips[name]={file,...extra,bytes:buffer.length,sha256:sha(buffer),source,processing};
  console.log(name.padEnd(20),file.padEnd(24),String(buffer.length).padStart(8));
}
const shot=(name,file,source,from,to,{peak=-2,fadeIn=.003,fadeOut=.08,trim=true}={})=>{
  let clip=cut(decode(source,1),from,to);if(trim)clip=trimStart(clip,.02);
  emit(name,file,wav(normalize(fade(clip,fadeIn,fadeOut),peak)),source,`${from}–${to} s, ${trim?'silence trimmed, ':''}mono, peak ${peak} dB`);
};

// Field.
shot('bb_crack','bb-crack.wav','fs-162886-bat-hit.mp3',0,.6,{peak:-1,fadeOut:.15});
shot('bb_glove','bb-glove.wav','fs-164499-glove-catch.mp3',.1,.7,{peak:-2,fadeOut:.15});
shot('bb_wall','bb-wall.wav','fs-662261-ball-fence.mp3',18.3,19.5,{peak:-2,fadeOut:.4});
shot('bb_slide','bb-slide.wav','fs-813533-dirt-drag.mp3',2,2.95,{peak:-4,fadeIn:.02,fadeOut:.25,trim:false});
emit('bb_thunder','bb-thunder.mp3',mp3(normalize(fade(cut(decode('fs-436790-thunder.mp3',2),0,4.1),.01,1.2),-2),128),'fs-436790-thunder.mp3','0–4.1 s, fades, MP3 128 kbps');
// Crowd: a big-league cheer for good plays, the reaction to a real home run for the biggest moments.
emit('bb_cheer','bb-cheer.mp3',mp3(normalize(fade(cut(decode('fs-649156-mlb-cheer.mp3',2),11,16),.3,1.5),-3),128),'fs-649156-mlb-cheer.mp3','11–16 s, fades, MP3 128 kbps');
emit('bb_roar','bb-roar.mp3',mp3(normalize(fade(cut(decode('fs-691975-homerun-crowd.mp3',2),17,23.5),.25,1.8),-1),128),'fs-691975-homerun-crowd.mp3','17–23.5 s, fades, MP3 128 kbps');
// Loops (played quietly under the game): the park between plays, and rain.
emit('bb_park','bb-park.mp3',mp3(normalize(seamless(cut(decode('fs-424295-park-ambience.mp3',2),13,24.5),1.5),-6),112),'fs-424295-park-ambience.mp3','13–24.5 s, last 1.5 s cross-faded into the start (10 s loop), peak −6 dB, MP3 112 kbps');
emit('bb_rain','bb-rain.mp3',mp3(normalize(seamless(cut(decode('fs-392980-rain-loop.mp3',2),.2,9.4),1.2),-6),112),'fs-392980-rain-loop.mp3','0.2–9.4 s, last 1.2 s cross-faded into the start (8 s loop), peak −6 dB, MP3 112 kbps');
// Announcer.
for(const [key,text] of Object.entries(LINES))
  emit(`voice_${key}`,`voice-${key.replaceAll('_','-')}.mp3`,mp3(normalize(fade(cut(trimStart(decode(`tts-bb-${key}.mp3`,1),.02,.01),0,1.5),0,.12),-1.5),96),`tts-bb-${key}.mp3`,'silence trimmed, mono, MP3 96 kbps',{text});

writeFileSync(outDir+'manifest.json',JSON.stringify(manifest,null,1));
const total=Object.values(manifest.clips).reduce((sum,clip)=>sum+clip.bytes,0);
console.log(`${Object.keys(manifest.clips).length} clips, ${(total/1024).toFixed(0)} KB → ${outDir}`);
