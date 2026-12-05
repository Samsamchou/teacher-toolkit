// Single-player adapter. Original games remain untouched in sports-source.
import {rng} from './reward-random.mjs';
import {createBowlingSession,startBowlingTurn,planNormalBowlingShot,planCardBowlingShot,commitBowlingShot,drawBowlingCard} from './sports-source/bowling-model.mjs';
import {CARDS} from './sports-source/worldpup-model.mjs';
import {COUNTRIES} from './sports-source/worldpup-countries.mjs';
export const isSport = game => ['bowling','worldpup','baseball'].includes(game);
// Baseball (single player, 2026-12-05): pick a hit zone 1–7, the ball reaches a wall slot and scores its number.
// No base running. Every swing scores at least 1 (teacher's rule); a home-run ball scores 8 if it clears the wall, else 1.
export const BASEBALL_WALLS={early:[1,1,2,2,3,3,10],mid:[1,2,2,3,3,5,10],late:[2,3,3,5,5,10,'HR']};
export const BASEBALL_HOME_RUN=8, BASEBALL_OUT=1;
const baseballStage=ordinal=>['early','early','mid','mid','late','late'][ordinal%6];
const fail = message => {throw Error(message);};
export function startSport(game,input,seed,baseScore,ordinal=0,powerups=0) {
  const random=rng(seed);
  if(game==='bowling'){
    const skin=Number(input.skin??0);
    if(!Number.isInteger(skin)||skin<0||skin>14)fail('請選擇有效球皮。');
    let session=createBowlingSession({id:input.turnId,settings:{rounds:1,twoShots:true,cards:{'swap-points':{enabled:false}}},teams:[{name:'You',skin}]});
    session.teams=session.teams.slice(0,1);
    session.teams[0].score=baseScore;session.teams[0].powerups=powerups;
    session=startBowlingTurn(session,session.teams[0].id,random);
    session.active.zoneCount=[5,4,3,2][ordinal%4];
    if(session.active.tokenZone)session.active.tokenZone=1+Math.floor(random()*session.active.zoneCount);
    return {session,baseScore,points:0,resolved:false,step:0,skin};
  }
  if(game==='baseball'){
    const stage=baseballStage(ordinal),wall=[...BASEBALL_WALLS[stage]];
    for(let i=wall.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[wall[i],wall[j]]=[wall[j],wall[i]];}
    // One fielder guards the 10; two more stand somewhere else (they only change who catches the ball in 3D).
    const best=wall.indexOf(10)+1,others=[1,2,3,4,5,6,7].filter(slot=>slot!==best&&wall[slot-1]!=='HR'),fielders=[best];
    for(let k=0;k<2;k++)fielders.push(others.splice(Math.floor(random()*others.length),1)[0]);
    const power=random()<.4?1+Math.floor(random()*7):null;
    return {baseScore,points:0,resolved:false,step:0,stage,wall,fielders:fielders.sort((a,b)=>a-b),power,curves:ordinal>0};
  }
  const countryCode=input.countryCode??'TPE';
  if(!COUNTRIES.some(c=>c.code===countryCode))fail('請選擇有效球衣。');
  let draw=random()*100,card=Object.values(CARDS).at(-1);
  for(const c of Object.values(CARDS)){draw-=c.weight;if(draw<0){card=c;break;}}
  const ballValue=card.id==='normal'?1+Math.floor(random()*6):Math.max(0,card.points);
  const resolved=['miss','lose5','lose10'].includes(card.id);
  return {baseScore,points:resolved?Math.max(-baseScore,card.points):0,resolved,step:0,countryCode,cardId:card.id,ballValue,layout:ordinal%6};
}
export function advanceSport(game,previous,input,seed){
  if(previous.resolved)fail('本回合已完成。');
  const r=structuredClone(previous), random=rng(seed);
  if(game==='bowling'){
    const session=r.session;
    let plan;
    if(input.move==='power'){
      if(!session.teams[0].powerups)fail('尚未取得 Power-up。');
      plan=planCardBowlingShot(session,drawBowlingCard(session.settings,random),null,random);
    }else if(input.move==='roll')plan=planNormalBowlingShot(session,Number(input.zone),random);
    else fail('請選擇投球或 Power-up。');
    r.beforePins=[...session.active.remainingPins];
    r.plan=plan;
    r.session=commitBowlingShot(session,input.actionId,plan);
    r.points=r.session.teams[0].score-r.baseScore;
    r.resolved=r.session.phase==='finished';
  }else if(game==='baseball'){
    const zone=Number(input.zone);
    if(input.move!=='hit'||!Number.isInteger(zone)||zone<1||zone>7)fail('請選擇打擊區 1–7。');
    // The curve (never on the first turn) is decided now, after the choice, so the page cannot know it before the swing.
    const curve=r.curves&&random()<.3?[-2,-1,1,2][Math.floor(random()*4)]:0;
    const slot=Math.min(7,Math.max(1,zone+curve)),value=r.wall[slot-1],power=r.power===zone,homeRun=value==='HR';
    const cleared=homeRun&&random()<.5+(power?.15:0);
    r.hit={zone,slot,curve,power,homeRun,cleared,wall:homeRun?0:value};
    r.points=homeRun?(cleared?BASEBALL_HOME_RUN:BASEBALL_OUT):Math.max(BASEBALL_OUT,value);r.resolved=true;
  }else{
    const zone=Number(input.zone);
    if(input.move!=='kick'||!Number.isInteger(zone)||zone<1||zone>4)fail('請選擇射門區 1–4。');
    const keeperZone=1+Math.floor(random()*4),goal=keeperZone!==zone;
    r.shot={zone,keeperZone,goal};r.points=goal?r.ballValue:0;r.resolved=true;
  }
  r.step++;
  return r;
}
