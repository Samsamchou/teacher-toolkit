// Frame sheet of the Soccer 3D pilot (six scenes, four moments each) for the teacher to review.
// Needs the preview server (scripts/bowling3d-preview.ps1, port 5221). Run from the preview runtime folder:
//   node scripts/soccer3d-frames.mjs <output.png>
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';

const out=process.argv[2]||'soccer3d-frames.png';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1600,height:900}});
await page.goto('http://127.0.0.1:5221/soccer3d-pilot.html');
await page.waitForFunction(()=>window.__soccer3d?.engine?.());
await page.waitForTimeout(2500); // dog drawings and card pictures
const dataUrl=await page.evaluate(async()=>{
  window.__soccer3d.manual=true;
  const e=window.__soccer3d.engine(),canvas=document.querySelector('.b3-stage canvas');
  const grab=label=>{e.stage.render();const c=document.createElement('canvas');c.width=480;c.height=Math.round(480*canvas.height/canvas.width);const g=c.getContext('2d');
    g.drawImage(canvas,0,0,c.width,c.height);g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,c.width,30);g.fillStyle='#fff';g.font='bold 18px sans-serif';g.fillText(label,10,21);return c;};
  const run=async(start,times,labels)=>{
    const p=start();for(let i=0;i<100&&!e.director.active&&!e.director.cards.kit.reveal;i++)await new Promise(r=>setTimeout(r,50));
    const shots=[];let t=0;
    for(const [i,at] of times.entries()){
      e.step(at-t);t=at;await new Promise(r=>setTimeout(r,60));shots.push(grab(labels[i]));
      if(document.querySelector('.b3-okay')){window.__soccer3d.okay();for(let k=0;k<40&&!e.director.active;k++)await new Promise(r=>setTimeout(r,25));}
    }
    let more=0;while(window.__soccer3d.busy()&&more<20){e.step(.5);more+=.5;await new Promise(r=>setTimeout(r,30));if(document.querySelector('.b3-okay'))window.__soccer3d.okay();}
    await p;return shots;
  };
  const k=window.__soccer3d;
  const rows=[
    await run(()=>k.kick({goal:true,zone:1}),[.6,1.15,1.35,2.2],['1 Normal kick: run-up','Ball in flight','GOAL! The net bulges','Celebration']),
    await run(()=>k.kick({goal:false,zone:4}),[.9,1.15,1.35,2.0],['2 Saved: kick','Keeper dives','Parried away','After the save']),
    await run(()=>k.playCard('win10',{goal:true,zone:2}),[1.3,2.5,2.85,5.0],['3 Golden Ball card','Gold ball run-up','Net cam: GOAL +10','Slow-motion replay']),
    await run(()=>k.playCard('miss',{zone:3}),[1.3,2.3,2.6,3.2],['4 Cheeky Cat card','Kick','The cat jumps in','The cat holds the ball']),
    await run(()=>k.playCard('lose5'),[1.3,2.0,3.0,3.8],['5 Yellow Card','Referee card','Score plate','-5 points']),
    await run(()=>k.kick({goal:true,zone:3,final:true}),[.4,1.2,2.6,3.0],['6 Final kick: lights down','Spotlight + drum roll','Run-up','GOAL!']),
  ];
  const w=rows[0][0].width,h=rows[0][0].height,sheet=document.createElement('canvas');sheet.width=w*4;sheet.height=h*rows.length;
  const g=sheet.getContext('2d');rows.forEach((row,r)=>row.forEach((c,i)=>g.drawImage(c,i*w,r*h)));
  return sheet.toDataURL('image/png');
});
writeFileSync(out,Buffer.from(dataUrl.split(',')[1],'base64'));
await browser.close();
console.log(out);
