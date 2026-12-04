import test from 'node:test';
import assert from 'node:assert/strict';
import {planKick,aimPoint,zoneRect,GOAL,BALL_R,SPOT,STEP} from '../src/soccer3d/kicks.mjs';
import {GOAL_LAYOUTS} from '../src/worldpup-layouts.mjs';

const zonesOf=index=>GOAL_LAYOUTS[index].map(([left,top,width,height],i)=>({id:i+1,left,top,width,height}));
const crossing=recording=>recording.frames.find(f=>f[2]<=0);

test('every zone of every layout gives an aim point inside that zone and inside the goal mouth',()=>{
  GOAL_LAYOUTS.forEach((_,index)=>zonesOf(index).forEach(zone=>{
    const r=zoneRect(zone);
    for(let i=0;i<20;i++){
      const p=aimPoint(zone);
      assert.ok(p.x>=r.x0-1e-9&&p.x<=r.x1+1e-9&&p.y>=r.y0-1e-9&&p.y<=r.y1+1e-9,`layout ${index} zone ${zone.id}: (${p.x},${p.y}) outside`);
      assert.ok(Math.abs(p.x)<GOAL.w/2-BALL_R&&p.y>BALL_R&&p.y<GOAL.h-BALL_R,'inside the posts and under the bar');
    }
  }));
});

test('a goal crosses the line where it was aimed and ends in the net',()=>{
  for(let seed=1;seed<=60;seed++){
    const zone=zonesOf(seed%6)[seed%4],target=aimPoint(zone),k=planKick({target,outcome:'goal',seed});
    const at=crossing(k);assert.ok(at,'crosses the goal line');
    const r=zoneRect(zone);
    assert.ok(at[0]>r.x0-.45&&at[0]<r.x1+.45&&at[1]>r.y0-.45&&at[1]<r.y1+.45,'crosses near the chosen zone (curl allowed)');
    assert.ok(Math.abs(at[0])<GOAL.w/2&&at[1]<GOAL.h,'between the posts, under the bar');
    assert.ok(k.frames.at(-1)[2]<0&&k.frames.at(-1)[2]>-GOAL.depth,'stays inside the net');
    assert.ok(k.events.some(e=>e.type==='net')&&k.events.some(e=>e.type==='line'));
    assert.ok(k.frames.every(f=>f[1]>=BALL_R-1e-6),'never under the pitch');
  }
});

test('a save or the cat stops the ball before the line and it never goes in',()=>{
  for(const outcome of ['save','cat'])for(let seed=1;seed<=40;seed++){
    const k=planKick({target:aimPoint(zonesOf(seed%6)[seed%4]),outcome,seed});
    assert.equal(k.goal,false);
    const save=k.events.find(e=>e.type==='save');assert.ok(save&&save.z>0,'touched in front of the line');
    assert.ok(k.frames.every(f=>!(f[2]<0&&Math.abs(f[0])<GOAL.w/2&&f[1]<GOAL.h)),'never inside the goal');
  }
});

test('the kick starts on the penalty spot and is short enough to play',()=>{
  const k=planKick({target:{x:1.5,y:1.2},outcome:'goal',seed:3});
  assert.ok(Math.abs(k.frames[0][0]-SPOT.x)<1e-5&&Math.abs(k.frames[0][2]-SPOT.z)<1e-5,'starts on the spot');
  assert.ok(k.resultAt>.3&&k.resultAt<.8,'reaches the goal in well under a second');
  assert.ok(k.duration<3);assert.ok(Math.abs(k.frames.length*STEP-k.duration)<.05);
  assert.throws(()=>planKick({target:{x:9,y:1},outcome:'goal'}));
  assert.throws(()=>planKick({target:{x:0,y:1},outcome:'post'}));
});
