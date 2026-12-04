import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import {makeBoard} from '../src/plinkoh-physics.mjs';
import {newGame,reduce,dropId,totalScore} from '../src/plinkoh-model.mjs';
import {simulateDrop,dropScore,slotIndexAt,FLOOR,BOARD,DIVIDER_HEIGHT,STEP} from '../src/plinko3d/physics.mjs';

await RAPIER.init({});
const drop=(round,zone,{zones=10,seed=round*97+zone,big=false,boardSeed=round*13+5}={})=>{const board=makeBoard(round,boardSeed);return {board,d:simulateDrop(RAPIER,{board,zone,zones,seed,big})};};

test('every drop on every board size lands in a real slot, with each peg counted once',()=>{
  for(let round=1;round<=8;round++)for(const zones of [5,10])for(const big of [false,true])for(let zone=1;zone<=zones;zone+=zones===10?3:2){
    const {board,d}=drop(round,zone,{zones,big});
    assert.equal(d.failed,false,`round ${round} zone ${zone}/${zones}${big?' big':''} got stuck`);
    assert.ok(d.slotIndex>=0&&d.slotIndex<board.slots.length);assert.equal(d.slot,board.slots[d.slotIndex]);
    const ids=d.hits.map(h=>h.id);assert.equal(new Set(ids).size,ids.length,'a peg scored twice');
    for(const h of d.hits){const peg=board.pegs.find(p=>p.id===h.id);assert.ok(peg,'hit an unknown peg');assert.equal(h.points,peg.points);}
    assert.deepEqual(totalScore(d.hits,d.slot),dropScore(d));
  }
});

test('the same drop always gives the same result (reload replays the same board)',()=>{
  const a=drop(3,4).d,b=drop(3,4).d;
  assert.deepEqual(a.hits,b.hits);assert.equal(a.slotIndex,b.slotIndex);assert.equal(a.frames.length,b.frames.length);
});

test('the ball stays on the board, and the slot is final from the lock time on',()=>{
  for(let round=1;round<=6;round++)for(const zone of [1,5,10]){
    const {board,d}=drop(round,zone,{big:round%2===0});
    for(const [x,y] of d.frames){assert.ok(x>=BOARD.left-.01&&x<=BOARD.right+.01,'left the board');assert.ok(y>=FLOOR+d.radius-.03,'went through the floor');}
    assert.ok(d.lockTime<=d.landingTime&&d.lockTime>0);
    for(const [x,y] of d.frames.slice(Math.round(d.lockTime/STEP)))assert.ok(y<FLOOR+DIVIDER_HEIGHT+.001&&slotIndexAt(board,x)===d.slotIndex,'changed slot after the lock');
    assert.ok(d.landingTime<12,'drop is far too long');
  }
});

test('a 3D drop is accepted by the game rules as the settled turn',()=>{
  let s=newGame({count:2,rounds:2},12345);
  s=reduce(s,{type:'INTRO_DONE'});s=reduce(s,{type:'SELECT',id:0});s=reduce(s,{type:'INTRO_DONE'});
  if(s.phase==='CARD_PICK')s=reduce(s,{type:'CARD_CHOOSE',card:null});
  s=reduce(s,{type:'DROP'});assert.equal(s.phase,'DROPPING');
  const board=makeBoard(s.round,1),d=simulateDrop(RAPIER,{board,zone:s.zone,zones:s.config.zones,seed:7});
  const next=reduce(s,{type:'SETTLE',id:dropId(s),hits:d.hits,slot:d.slot,slotIndex:d.slotIndex,events:d.events});
  assert.equal(next.phase,'REVEAL');assert.equal(next.teams[0].score,dropScore(d).total);
});
