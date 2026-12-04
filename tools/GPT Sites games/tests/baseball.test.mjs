import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,reduce,planTurn,landingSlot,baseChances,rankTeams,winners,isValidState,BASES,HOME_RUN,OUT_POINTS,ZONES} from '../src/baseball-model.mjs';

const teams=n=>Array.from({length:n},(_,i)=>({name:`Team ${i+1}`}));
/** Plays one turn: answer, zone, base. */
function turn(state,{correct=true,zone=4,base=1}={}){
  state=reduce(state,{type:'ANSWER',correct});
  if(!correct){state=reduce(state,{type:'STRIKE_DONE'});return reduce(state,{type:'NEXT'});}
  state=reduce(state,{type:'ZONE',zone});state=reduce(state,{type:'HIT_DONE'});
  if(state.phase==='base'){state=reduce(state,{type:'BASE',base});state=reduce(state,{type:'RUN_DONE'});}
  return reduce(state,{type:'NEXT'});
}

test('the same seed and the same choices always give the same game',()=>{
  const play=()=>{let s=createGame({teams:teams(3),rounds:3,seed:12345});let i=0;while(s.phase!=='finished')s=turn(s,{zone:1+i%7,base:1+(i++%4)});return s;};
  assert.deepEqual(play(),play());
});

test('a turn plan has seven wall slots, three fielders (one on the 10) and four dice',()=>{
  for(let seed=1;seed<=200;seed++){
    const s=createGame({teams:teams(4),rounds:5,seed});
    for(let round=1;round<=5;round++)for(let t=0;t<4;t++){
      const p=planTurn(s,round,t);
      assert.equal(p.wall.length,ZONES);assert.equal(p.fielders.length,3);assert.equal(new Set(p.fielders).size,3);
      assert.ok(p.fielders.includes(p.wall.indexOf(10)+1),'the best number is guarded');
      assert.ok(p.fielders.every(f=>p.wall[f-1]!=='HR'),'nobody stands on the home-run slot');
      assert.ok(p.rolls.length===4&&p.rolls.every(r=>r>=0&&r<1));assert.ok(p.wall.every(v=>v==='HR'||v>=1),'no zero or minus on the wall');
      assert.ok([-2,-1,0,1,2].includes(p.curve));assert.ok(p.power===null||(p.power>=1&&p.power<=ZONES));
    }
    const first=planTurn(s,1,0);assert.equal(first.curve,0);assert.equal(first.rain,false);
    assert.ok(!planTurn(s,1,1).wall.includes('HR'),'the first round has no home run');
    assert.ok(planTurn(s,5,0).wall.includes('HR'));
  }
});

test('events can be switched off',()=>{
  for(let seed=1;seed<=80;seed++){
    const s=createGame({teams:teams(2),rounds:4,seed,events:{curve:false,power:false,weather:false}});
    for(let round=1;round<=4;round++){const p=planTurn(s,round,1);assert.equal(p.curve,0);assert.equal(p.power,null);assert.equal(p.rain,false);}
  }
});

test('a curve ball shifts the landing slot and stays on the wall',()=>{
  assert.equal(landingSlot({curve:2},6),7);assert.equal(landingSlot({curve:-2},1),1);assert.equal(landingSlot({curve:1},3),4);assert.equal(landingSlot({curve:0},5),5);
});

test('chances fall with the base and with a fielder nearby; a power shot helps',()=>{
  const plan={fielders:[1,2,3]},near=baseChances(plan,2),far=baseChances(plan,7),power=baseChances(plan,2,true);
  for(let i=0;i<3;i++){assert.ok(near[i].chance>near[i+1].chance);assert.ok(far[i].chance>far[i+1].chance);}
  for(let i=0;i<4;i++){assert.ok(far[i].chance>near[i].chance);assert.ok(power[i].chance>near[i].chance);assert.ok(far[i].chance<=.97&&near[i].chance>=.05);}
});

test('safe scores wall and base points, out still scores; every swing scores at least one point',()=>{
  let safe=0,out=0;
  for(let seed=1;seed<=300;seed++){
    let s=createGame({teams:teams(2),rounds:6,seed});
    while(s.phase!=='finished'){
      const before=s.teams[s.turn].score,index=s.turn;
      s=reduce(s,{type:'ANSWER',correct:true});s=reduce(s,{type:'ZONE',zone:1+seed%7});
      const hit=s.atBat;s=reduce(s,{type:'HIT_DONE'});
      if(hit.homeRun){assert.equal(s.phase,'result');assert.equal(s.atBat.total,hit.cleared?HOME_RUN.points:OUT_POINTS);}
      else{
        const base=1+(seed+s.round)%4;s=reduce(s,{type:'BASE',base});
        assert.equal(s.atBat.safe,s.plan.rolls[base-1]<s.atBat.chance);
        assert.equal(s.atBat.total,s.atBat.safe?hit.wall+BASES[base-1].points:OUT_POINTS);
        s.atBat.safe?safe++:out++;s=reduce(s,{type:'RUN_DONE'});
      }
      assert.ok(s.atBat.total>=1,'a swing never scores zero');assert.equal(s.teams[index].score,before+s.atBat.total);
      s=reduce(s,{type:'NEXT'});
    }
  }
  assert.ok(safe>300&&out>300,'both results happen');
});

test('a wrong answer is a strike-out with no points and passes the turn',()=>{
  let s=createGame({teams:teams(3),rounds:1,seed:9});
  s=reduce(s,{type:'ANSWER',correct:false});assert.equal(s.phase,'strike');
  assert.equal(reduce(s,{type:'ZONE',zone:3}),s,'cannot hit after a wrong answer');
  s=reduce(s,{type:'STRIKE_DONE'});assert.equal(s.phase,'result');assert.equal(s.teams[0].score,0);
  s=reduce(s,{type:'NEXT'});assert.equal(s.turn,1);assert.equal(s.phase,'question');
});

test('every team bats once a round; the game ends after the last round and rounds can be added',()=>{
  let s=createGame({teams:teams(3),rounds:2,seed:77}),order=[];
  while(s.phase!=='finished'){order.push(`${s.round}:${s.turn}`);s=turn(s);}
  assert.deepEqual(order,['1:0','1:1','1:2','2:0','2:1','2:2']);assert.equal(s.history.length,6);
  assert.equal(reduce(s,{type:'NEXT'}),s);
  const more=reduce(s,{type:'ADD_ROUNDS',rounds:1});assert.equal(more.phase,'question');assert.equal(more.round,3);assert.equal(more.rounds,3);assert.ok(more.plan);
  assert.deepEqual(more.teams.map(t=>t.score),s.teams.map(t=>t.score));
});

test('actions out of turn change nothing',()=>{
  const s=createGame({teams:teams(2),rounds:1,seed:5});
  for(const action of [{type:'ZONE',zone:2},{type:'BASE',base:1},{type:'HIT_DONE'},{type:'RUN_DONE'},{type:'NEXT'},{type:'NOPE'},null])assert.equal(reduce(s,action),s);
  const aim=reduce(s,{type:'ANSWER',correct:true});
  for(const zone of [0,8,2.5,'3'])assert.equal(reduce(aim,{type:'ZONE',zone}),aim);
});

test('teams 1, 3 and 5 bat right-handed, teams 2 and 4 left-handed, unless set',()=>{
  assert.deepEqual(createGame({teams:teams(5),seed:1}).teams.map(t=>t.bats),['R','L','R','L','R']);
  assert.deepEqual(createGame({teams:[{bats:'L'},{bats:'R'},{bats:'x'}],seed:1}).teams.map(t=>t.bats),['L','R','R']);
});

test('setup limits, ranking, winners and saved-state check',()=>{
  assert.throws(()=>createGame({teams:teams(1)}));assert.throws(()=>createGame({teams:teams(6)}));assert.throws(()=>createGame({teams:teams(2),rounds:0}));
  let s=createGame({teams:teams(3),rounds:1,seed:3});assert.ok(isValidState(s));assert.ok(isValidState(JSON.parse(JSON.stringify(s))));
  s.teams[0].score=4;s.teams[1].score=9;s.teams[2].score=9;
  assert.deepEqual(rankTeams(s).map(t=>t.name),['Team 2','Team 3','Team 1']);assert.equal(winners(s).length,2);
  assert.ok(!isValidState(null)&&!isValidState({version:2})&&!isValidState({...s,phase:'x'}));
});

test('average points per turn stay in a classroom-friendly range',()=>{
  // A careful team (best expected value) should not run away from a team that always swings at the middle and takes first base.
  let simple=0,greedy=0,turns=0;
  for(let seed=1;seed<=400;seed++){
    let s=createGame({teams:teams(2),rounds:4,seed});
    while(s.phase!=='finished'){
      const careful=s.turn===0;s=reduce(s,{type:'ANSWER',correct:true});
      let zone=4;
      if(careful){let best=-1e9;for(let z=1;z<=7;z++){const slot=landingSlot(s.plan,z),v=s.plan.wall[slot-1];const ev=v==='HR'?HOME_RUN.points*HOME_RUN.chance+OUT_POINTS*(1-HOME_RUN.chance):Math.max(...baseChances(s.plan,slot,s.plan.power===z).map(b=>b.chance*(v+b.points)+(1-b.chance)*OUT_POINTS));if(ev>best){best=ev;zone=z;}}}
      s=reduce(s,{type:'ZONE',zone});s=reduce(s,{type:'HIT_DONE'});
      if(s.phase==='base'){
        const a=s.atBat,base=careful?a.chances.reduce((b,c)=>c.chance*(a.wall+c.points)+(1-c.chance)*OUT_POINTS>b.chance*(a.wall+b.points)+(1-b.chance)*OUT_POINTS?c:b).id:1;
        s=reduce(s,{type:'BASE',base});s=reduce(s,{type:'RUN_DONE'});
      }
      (careful?(greedy+=s.atBat.total):(simple+=s.atBat.total));turns++;s=reduce(s,{type:'NEXT'});
    }
  }
  const a=greedy/(turns/2),b=simple/(turns/2);
  assert.ok(a>b,'thinking pays off');assert.ok(a<9&&b>1,`careful ${a.toFixed(2)}, simple ${b.toFixed(2)}`);
  console.log(`average per turn: careful ${a.toFixed(2)}, simple ${b.toFixed(2)}`);
});
