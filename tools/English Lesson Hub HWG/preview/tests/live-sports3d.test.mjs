import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {planKick,aimPoint,zoneRect,GOAL,BALL_R} from '../src/live/sports3d/kicks.mjs';
import {goalLayout,GOAL_LAYOUTS} from '../src/live/sports-source/worldpup-layouts.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');

test('every goal layout, zone and keeper guess the server can send plays as a 3D kick that ends where the server said',()=>{
  for(let layout=0;layout<GOAL_LAYOUTS.length;layout++){
    const zones=goalLayout({config:{seed:layout},history:[]}).zones;
    for(const zone of zones)for(const keeper of zones){
      const goal=zone.id!==keeper.id,k=planKick({target:aimPoint(zone),outcome:goal?'goal':'save',seed:layout*16+zone.id*4+keeper.id});
      assert.equal(k.goal,goal);
      const r=zoneRect(zone),cross=k.frames.find(f=>f[2]<=(goal?0:.33));
      assert.ok(cross&&cross[0]>r.x0-.5&&cross[0]<r.x1+.5,'the ball reaches the chosen zone');
      assert.ok(k.frames.every(f=>f[1]>=BALL_R-1e-6&&Math.abs(f[0])<GOAL.w*2),'stays on the pitch');
      assert.ok(k.duration<4,'a kick lasts under 4 seconds');
    }
  }
});

test('the 3D pitch is a separate download, started in the background, with the 2D game as the fallback',()=>{
  const preload=read('../src/live/sports3d/preload.mjs'),rewards=read('../src/live/SportRewards.jsx'),view=read('../src/live/sports3d/Soccer3DView.jsx');
  assert.match(preload,/import\('\.\/soccer-host\.js'\)/,'three.js comes in its own file');
  assert.match(preload,/getContext\('webgl2'\)/);assert.match(preload,/has\('no3d'\)/);
  for(const file of [rewards,view,preload])assert.ok(!/from 'three'|from "three"/.test(file),'no three.js in the always-loaded files');
  assert.match(rewards,/three\?<Soccer3DView/);assert.match(rewards,/<Stadium match=\{soccerMatch\}/,'2D stadium kept');
  assert.match(read('../src/live/LiveApp.jsx'),/if \(student && room\?\.rewardGame\) preload3D\(room\.rewardGame\)/);
  assert.match(read('../src/assignments/AssignmentStudent.jsx'),/preload3D\(g\)/);
  assert.ok(!/Math\.random/.test(view),'the panel never decides a result');
  // The Lesson Hub frame rules live in their own file so regenerating sports3d.css cannot drop them.
  const frame=read('../src/live/sports3d/sports3d-frame.css');
  for(const rule of ['.s3d-view canvas','.s3d-zone','.s3d-aim'])assert.ok(frame.includes(rule),rule);
  for(const v of ['Soccer3DView.jsx','Bowling3DView.jsx'])assert.match(read('../src/live/sports3d/'+v),/sports3d-frame\.css/);
});

test('the iPad sound files exist, match their manifest and stay small',()=>{
  const audio=read('../src/live/sports3d/soccer-audio.js'),folder=/\/live-3d\/soccer\/(audio-v\d+)\//.exec(audio)[1];
  const manifest=JSON.parse(read(`../public/live-3d/soccer/${folder}/manifest.json`));
  let total=0;
  for(const file of [...audio.matchAll(/clip\('([^']+)'\)/g)].map(m=>m[1])){
    const url=new URL(`../public/live-3d/soccer/${folder}/${file}`,import.meta.url);assert.ok(existsSync(url),file);
    const bytes=readFileSync(url);total+=bytes.length;
    assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.files[file].sha256,file);
  }
  assert.ok(total<400*1024,`sounds ${Math.round(total/1024)} KB`);
});

test('baseball 3D: separate download, panel never decides, bottom hit buttons, 2D wall kept for devices without WebGL 2',()=>{
  const preload=read('../src/live/sports3d/preload.mjs'),rewards=read('../src/live/SportRewards.jsx'),view=read('../src/live/sports3d/Baseball3DView.jsx');
  assert.match(preload,/baseball:\(\)=>import\('\.\/baseball-host\.js'\)/);
  assert.match(rewards,/three\?<Baseball3DView/);assert.match(rewards,/<BaseballField r=\{r\}/,'2D wall kept');
  assert.match(read('../src/live/RewardGames.jsx'),/\['bowling','worldpup','baseball'\]/);
  assert.match(view,/sports3d-frame\.css/);assert.ok(!/Math\.random/.test(view));assert.ok(!/from 'three'/.test(view));
  assert.match(read('../src/assignments/assignments.css'),/\.as-game-stage \.lh-baseball-stage/,'the assignment page gives the park its height');
  const host=read('../src/live/sports3d/baseball-host.js');assert.match(host,/quality:'low'/);assert.match(host,/FRAME=1\/30/);
});

test('baseball iPad files: player WebPs and sounds match their manifests and stay small',()=>{
  const sha=url=>createHash('sha256').update(readFileSync(url)).digest('hex');
  const players=JSON.parse(read('../public/live-3d/baseball/players-v1/manifest.json'));let total=0;
  assert.match(read('../src/live/sports3d/baseball-paint.mjs'),/\/live-3d\/baseball\/players-v1\//);
  for(const pose of ['readyR','swingR','stand','catch','throw','run','cheer','sad']){
    const p=players.poses[pose];assert.ok(p,pose);
    for(const [file,hash] of [[pose+'.webp',p.sha256],[pose+'-mask.webp',p.maskSha256]]){const url=new URL(`../public/live-3d/baseball/players-v1/${file}`,import.meta.url);assert.equal(sha(url),hash,file);total+=readFileSync(url).length;}
  }
  const audio=read('../src/live/sports3d/baseball-audio.js'),manifest=JSON.parse(read('../public/live-3d/baseball/audio-v1/manifest.json'));
  for(const file of [...audio.matchAll(/clip\('([^']+)'\)/g)].map(m=>m[1])){const url=new URL(`../public/live-3d/baseball/audio-v1/${file}`,import.meta.url);assert.ok(existsSync(url),file);assert.equal(sha(url),manifest.files[file].sha256,file);total+=readFileSync(url).length;}
  for(const file of [...audio.matchAll(/shared\('([^']+)'\)/g)].map(m=>m[1]))assert.ok(existsSync(new URL(`../public/live-3d/bowling/audio-v1/${file}`,import.meta.url)),file);
  assert.ok(total<900*1024,`baseball files ${Math.round(total/1024)} KB`);
});

test('slow-device guard: 30 fps stays 3D; under 18 fps first draws fewer pixels, then switches later turns to 2D',async()=>{
  const {createGuard,isSlowDevice,onSlowDevice}=await import('../src/live/sports3d/perf-guard.mjs');
  const run=(guard,fps,seconds,playing=true,start=0)=>{let t=start;for(let i=0;i<fps*seconds;i++){t+=1000/fps;guard.frame(t,playing);}return t;};
  let low=0;const fast=createGuard({onLowRes:()=>low++});run(fast,30,20);
  assert.equal(fast.level,0);assert.equal(low,0);assert.equal(isSlowDevice(),false);
  const idle=createGuard({onLowRes:()=>low++});run(idle,5,20,false);assert.equal(idle.level,0,'waiting between shows does not count');
  let told=0;const stop=onSlowDevice(()=>told++);
  const slow=createGuard({onLowRes:()=>low++});let t=run(slow,10,3.6);
  assert.equal(slow.level,1);assert.equal(low,1,'step 1: fewer pixels');assert.equal(isSlowDevice(),false);
  run(slow,10,3.2,true,t);
  assert.equal(slow.level,2);assert.equal(told,1);assert.equal(isSlowDevice(),true,'step 2: 2D from the next turn');stop();
  const crawl=createGuard();run(crawl,.4,20);assert.equal(crawl.level,2,'one frame every 2.5 s is caught too');
  const paused=createGuard();run(paused,1/6,60);assert.equal(paused.level,0,'gaps over 5 s are a paused page, not a slow one');
  for(const host of ['soccer','bowling','basket','baseball']){const s=read(`../src/live/sports3d/${host}-host.js`);assert.match(s,/h\.guard\.frame\(now,!!director\.active\)/,host);assert.match(s,/lowResRatio/,host);}
  assert.match(read('../src/live/sports3d/preload.mjs'),/isSlowDevice\(\)\)return false/);
  for(const f of ['../src/live/SportRewards.jsx','../src/live/RewardGames.jsx'])assert.match(read(f),/onSlowDevice/);
});
