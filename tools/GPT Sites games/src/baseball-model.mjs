// Rules for Baseball (3D): every result comes from the game's seed, never from animation timers.
// A turn: the teacher marks the answer → correct: pick a hit zone (1–7) → the ball reaches a wall slot (points) →
// pick a base (1st +1 … home +4, each with a chance to be safe) → SAFE scores wall + base points, OUT still scores
// OUT_POINTS. Every swing scores at least one point (teacher's rule, 2026-11-28); only a wrong answer (no swing) scores 0.
export const BASEBALL_GAME={id:'baseball',kind:'baseball',name:'Baseball',title:'Baseball',url:'#baseball',order:12,hidden:false,builtin:true,description:'Answer, hit the ball and run the bases!',teams:[],questions:[]};
export const ZONES=7;
export const BASES=[{id:1,name:'1st',points:1,chance:.95},{id:2,name:'2nd',points:2,chance:.62},{id:3,name:'3rd',points:3,chance:.45},{id:4,name:'Home',points:4,chance:.33}];
export const HOME_RUN={points:8,chance:.5};
/** Points for a swing that ends in an out (also a home-run ball caught at the wall): never zero. */
export const OUT_POINTS=1;
export const POWER_BONUS=.15;
export const TEAM_COLORS=['#e63946','#2a7de1','#18a558','#f08c00','#8e44d9'];
/** How much a fielder standing 0, 1, 2 or 3+ slots from the landing slot changes the runner's chance. */
const FIELDER_FACTOR=[.4,.75,1,1.08];
const WALLS={early:[1,1,2,2,3,3,10],mid:[1,2,2,3,3,5,10],late:[2,3,3,5,5,10,'HR']};
const DEFAULT_EVENTS={curve:true,power:true,weather:true};

const copy=x=>JSON.parse(JSON.stringify(x));
function rng(seed){let s=seed>>>0;return()=>{let t=s=(s+0x6D2B79F5)>>>0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const clampZone=z=>Math.min(ZONES,Math.max(1,z));

export function createGame({teams,rounds=3,seed,events}={}){
  if(!Array.isArray(teams)||teams.length<2||teams.length>5||!Number.isInteger(rounds)||rounds<1||rounds>10)throw new Error('Choose 2–5 teams and 1–10 rounds.');
  const clean=teams.map((t,i)=>({id:String(t?.id??`team-${i+1}`),name:String(t?.name??`Team ${i+1}`).trim().slice(0,24)||`Team ${i+1}`,color:/^#[0-9a-f]{6}$/i.test(t?.color||'')?t.color:TEAM_COLORS[i%TEAM_COLORS.length],bats:t?.bats==='L'||t?.bats==='R'?t.bats:i%2?'L':'R'}));
  if(new Set(clean.map(t=>t.id)).size!==clean.length)throw new Error('Invalid teams.');
  const initial=Number.isInteger(seed)?seed>>>0:(globalThis.crypto?.getRandomValues(new Uint32Array(1))[0]??Math.floor(Math.random()*4294967296));
  const state={version:1,config:{teams:clean,rounds,seed:initial,events:{...DEFAULT_EVENTS,...events}},teams:clean.map(t=>({...t,score:0})),round:1,rounds,turn:0,phase:'question',plan:null,atBat:null,history:[]};
  state.plan=planTurn(state);return state;
}

/** Everything fixed for one turn before anyone chooses: wall, fielders, curve, power zone, rain and the dice. */
export function planTurn(state,round=state.round,turn=state.turn){
  const {seed,events}=state.config,random=rng((seed^Math.imul(round,0x9E3779B1)^Math.imul(turn+1,0x85EBCA6B))>>>0),rounds=state.rounds;
  const first=round===1&&turn===0,progress=rounds===1?.5:(round-1)/(rounds-1),stage=progress<.34?'early':progress<.67?'mid':'late';
  const wall=[...WALLS[stage]];for(let i=wall.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[wall[i],wall[j]]=[wall[j],wall[i]];}
  // One fielder always guards the best number; two more stand somewhere else.
  const best=wall.indexOf(10)+1,others=[1,2,3,4,5,6,7].filter(slot=>slot!==best&&wall[slot-1]!=='HR');
  const fielders=[best];for(let k=0;k<2;k++)fielders.push(others.splice(Math.floor(random()*others.length),1)[0]);
  const curve=events.curve&&!first&&random()<.3?[-2,-1,1,2][Math.floor(random()*4)]:(random(),0);
  const power=events.power&&random()<.4?1+Math.floor(random()*ZONES):(random(),null);
  const rain=events.weather&&!first&&random()<.25;
  return {round,turn,stage,wall,fielders:fielders.sort((a,b)=>a-b),curve,power,rain,rolls:[random(),random(),random(),random()],hrRoll:random()};
}

export const currentTeam=state=>state.teams[state.turn]??null;
/** Wall slot the ball reaches from a hit zone (a curve ball shifts every zone the same way). */
export const landingSlot=(plan,zone)=>clampZone(zone+plan.curve);
/** Chance (0–1, whole percent) to be safe at each base for a ball that reached this wall slot. */
export function baseChances(plan,slot,power=false){
  const distance=Math.min(...plan.fielders.map(f=>Math.abs(f-slot))),factor=FIELDER_FACTOR[Math.min(3,distance)];
  return BASES.map(base=>({...base,chance:Math.round(Math.min(.97,Math.max(.05,base.chance*factor+(power?POWER_BONUS:0)))*100)/100}));
}
export const rankTeams=state=>[...state.teams].sort((a,b)=>b.score-a.score||state.teams.indexOf(a)-state.teams.indexOf(b));
export function winners(state){const top=Math.max(...state.teams.map(t=>t.score));return state.teams.filter(t=>t.score===top);}

function settle(state,atBat){
  const team=state.teams[state.turn];team.score+=atBat.total;
  state.history.push({round:state.round,teamId:team.id,...atBat});state.atBat=atBat;state.phase='result';
}

/**
 * Actions: {type:'ANSWER',correct} · {type:'ZONE',zone} · {type:'HIT_DONE'} · {type:'BASE',base} · {type:'RUN_DONE'} ·
 * {type:'NEXT'} · {type:'ADD_ROUNDS',rounds}. Unknown or out-of-turn actions return the same state.
 */
export function reduce(previous,action){
  const state=copy(previous),plan=state.plan;
  switch(action?.type){
    case 'ANSWER':
      if(state.phase!=='question')return previous;
      if(action.correct){state.phase='aim';state.atBat={correct:true};}
      else{state.atBat={correct:false,strikeout:true,total:0};state.phase='strike';}
      return state;
    case 'STRIKE_DONE':
      if(state.phase!=='strike')return previous;
      settle(state,state.atBat);return state;
    case 'ZONE':{
      if(state.phase!=='aim'||!Number.isInteger(action.zone)||action.zone<1||action.zone>ZONES)return previous;
      const slot=landingSlot(plan,action.zone),value=plan.wall[slot-1],power=plan.power===action.zone,homeRun=value==='HR';
      state.atBat={correct:true,zone:action.zone,slot,power,homeRun,wall:homeRun?0:value,...(homeRun?{cleared:plan.hrRoll<HOME_RUN.chance+(power?POWER_BONUS:0)}:{chances:baseChances(plan,slot,power)})};
      state.phase='hit';return state;}
    case 'HIT_DONE':{
      if(state.phase!=='hit')return previous;
      const a=state.atBat;
      if(a.homeRun)settle(state,{...a,total:a.cleared?HOME_RUN.points:OUT_POINTS});
      else state.phase='base';
      return state;}
    case 'BASE':{
      const a=state.atBat,base=BASES.find(b=>b.id===action.base);
      if(state.phase!=='base'||!base)return previous;
      const chance=a.chances[base.id-1].chance,safe=plan.rolls[base.id-1]<chance;
      state.atBat={...a,base:base.id,chance,safe,basePoints:safe?base.points:0,total:safe?a.wall+base.points:OUT_POINTS};
      state.phase='run';return state;}
    case 'RUN_DONE':
      if(state.phase!=='run')return previous;
      settle(state,state.atBat);return state;
    case 'NEXT':
      if(state.phase!=='result')return previous;
      state.atBat=null;
      if(state.turn+1<state.teams.length)state.turn++;
      else if(state.round<state.rounds){state.round++;state.turn=0;}
      else{state.phase='finished';state.plan=null;return state;}
      state.phase='question';state.plan=planTurn(state);return state;
    case 'ADD_ROUNDS':{
      const extra=action.rounds??1;
      if(state.phase!=='finished'||!Number.isInteger(extra)||extra<1||state.rounds+extra>20)return previous;
      state.rounds+=extra;state.round++;state.turn=0;state.phase='question';state.plan=planTurn(state);return state;}
    default:return previous;
  }
}

/** A saved game is usable only if it has the shape this version writes. */
export function isValidState(s){
  return !!s&&s.version===1&&Array.isArray(s.teams)&&s.teams.length>=2&&s.teams.length<=5&&Number.isInteger(s.round)&&Number.isInteger(s.turn)&&s.turn<s.teams.length
    &&['question','strike','aim','hit','base','run','result','finished'].includes(s.phase)&&(s.phase==='finished'||!!s.plan);
}
