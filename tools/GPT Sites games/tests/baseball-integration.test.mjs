import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BASEBALL_GAME} from '../src/baseball-model.mjs';
import {validateManifest} from '../src/model.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');

test('Baseball is a built-in game on the home shelf',()=>{
  assert.equal(BASEBALL_GAME.id,'baseball');assert.equal(BASEBALL_GAME.builtin,true);assert.ok(Number.isInteger(BASEBALL_GAME.order));
  const source=read('../src/main.jsx');
  assert.match(source,/deferGame\(\(\)=>import\('\.\/BaseballGame'\)\)/,'loaded only when opened');
  assert.match(source,/<BaseballGame preferences=\{preferences\} onExit=/);
  assert.match(source,/history\.replaceState\(null,'','\/baseball'\)/);
  assert.equal((source.match(/BOWLING_GAME,BASEBALL_GAME,PHONICS_GAME,WORLD_PUP_GAME\]/g)||[]).length,3,'initial shelf, logout reset and server refresh');
  assert.match(source,/'baseball','phonics','worldpup'\]\.includes\(id\)/);
  assert.match(source,/歡樂棒球/);
});

test('a backup that lists Baseball is accepted and Baseball is not copied as a custom game',()=>{
  assert.doesNotThrow(()=>validateManifest({format:'classroom-club',version:1,images:[],lessons:[],games:[{id:'baseball',name:'Baseball',url:'#baseball'}]}));
  assert.match(read('../src/backup.js'),/'baseball','phonics','worldpup'\]\.includes\(g\.id\)/);
});

test('the game shell saves under its own keys, needs WebGL 2 and keeps rules in the model',()=>{
  const shell=read('../src/BaseballGame.jsx');
  assert.match(shell,/classroom-club-baseball-v1/);assert.match(shell,/getContext\('webgl2'\)/);assert.match(shell,/isValidState\(saved\)/);
  assert.ok(!/Math\.random/.test(shell)&&!/Math\.random/.test(read('../src/baseball3d/BaseballBoard.jsx')),'no dice outside the model');
  const pictures=JSON.parse(read('../public/baseball3d/players/manifest.json')).poses;
  for(const pose of ['ready','swing','readyR','swingR','stand','catch','throw','run','cheer','sad'])assert.ok(pictures[pose],`picture for ${pose}`);
});
