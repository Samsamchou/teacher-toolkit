// Compares the 2D board physics with the 3D Rapier drop: average score, peg hits, slot spread, time and stuck balls.
// Run from a folder with node_modules: node scripts/plinko3d-compare.mjs [dropsPerZone]
import RAPIER from '@dimforge/rapier3d-compat';
import {makeBoard,createDrop,advance} from '../src/plinkoh-physics.mjs';
import {simulateDrop} from '../src/plinko3d/physics.mjs';
await RAPIER.init();
const per=Number(process.argv[2]||6),zones=10,rows=[];
for(const round of [1,2,3,4,6])for(const big of [false,true]){
  const s2={score:0,hits:0,time:0,fail:0,n:0,slots:{}},s3={score:0,hits:0,time:0,fail:0,n:0,slots:{}};let ms=0;
  for(let k=0;k<per;k++){
    const board=makeBoard(round,1000+round*97+k);
    for(let zone=1;zone<=zones;zone++){
      const seed=round*7919+k*131+zone;
      const d=createDrop(board,zone,zones,seed,big?25.2:18);for(let i=0;i<2400&&!d.done&&!d.failed;i++)advance(d,1/120);
      if(d.done){s2.n++;s2.score+=d.hits.reduce((a,h)=>a+h.points,0)+board.slots[d.slotIndex];s2.hits+=d.hits.length;s2.time+=d.time;const v=board.slots[d.slotIndex];s2.slots[v]=(s2.slots[v]||0)+1;}else s2.fail++;
      const t0=performance.now(),r=simulateDrop(RAPIER,{board,zone,zones,seed,big});ms+=performance.now()-t0;
      if(!r.failed){s3.n++;s3.score+=r.hits.reduce((a,h)=>a+h.points,0)+r.slot;s3.hits+=r.hits.length;s3.time+=r.landingTime;s3.slots[r.slot]=(s3.slots[r.slot]||0)+1;}else s3.fail++;
    }
  }
  const f=s=>({avgScore:+(s.score/s.n).toFixed(1),avgHits:+(s.hits/s.n).toFixed(1),avgSeconds:+(s.time/s.n).toFixed(2),stuck:s.fail,slots:s.slots});
  rows.push({round,big,'2D':f(s2),'3D':f(s3),msPerDrop3D:+(ms/(per*zones)).toFixed(1)});
}
console.log(JSON.stringify(rows,null,1));
