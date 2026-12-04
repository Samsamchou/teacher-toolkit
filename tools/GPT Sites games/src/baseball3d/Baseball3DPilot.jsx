// Baseball 3D pilot page (local only, not in the production build): the game's own board with a side panel for
// quick set-up and the turn's hidden plan, used for checks with window.__baseball3dQA.
import React,{useEffect,useRef,useState} from 'react';
import {BaseballBoard} from './BaseballBoard.jsx';
import {createGame,reduce,isValidState,TEAM_COLORS} from '../baseball-model.mjs';

const SAVE_KEY='classroom-baseball3d-pilot-v1';
const B=({en,zh})=><span className="b3-b"><b>{en}</b><small>{zh}</small></span>;
const load=()=>{try{const saved=JSON.parse(localStorage.getItem(SAVE_KEY));return isValidState(saved)?saved:null;}catch{return null;}};
const fresh=(count,rounds,events)=>createGame({teams:Array.from({length:count},(_,i)=>({name:`Team ${i+1}`,color:TEAM_COLORS[i]})),rounds,events});

export default function Baseball3DPilot(){
  const board=useRef(null);
  const [count,setCount]=useState(3),[rounds,setRounds]=useState(3),[events,setEvents]=useState({curve:true,power:true,weather:true});
  const [game,setGame]=useState(()=>load()||fresh(3,3,{})),[reduced,setReduced]=useState(false),[muted,setMuted]=useState(false),[error,setError]=useState('');
  const dispatch=action=>setGame(state=>reduce(state,action)),plan=game.plan;
  useEffect(()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(game));}catch{}},[game]);
  useEffect(()=>{window.__baseball3dQA={manual:false,...window.__baseball3dQA,set:state=>{board.current?.reset();setGame(state);}};});
  const newGame=()=>{board.current?.reset();board.current?.unlock();setGame(fresh(count,rounds,events));board.current?.announce('Play ball',.3);};

  return <div className="b3-page">
    <aside className="b3-panel">
      <header><h1>BASEBALL 3D <em>PILOT</em></h1><p>試片：和正式遊戲同一個球場畫面，多了右邊這些檢查用的設定</p></header>
      <div className="b3-field"><B en="Teams" zh="隊伍數"/><div className="b3-counts">{[2,3,4,5].map(n=><button key={n} type="button" aria-pressed={count===n} onClick={()=>setCount(n)}>{n}</button>)}</div></div>
      <div className="b3-field"><B en="Rounds" zh="回合數（每隊每回合打一次）"/><div className="b3-counts">{[1,2,3,4,5,6].map(n=><button key={n} type="button" aria-pressed={rounds===n} onClick={()=>setRounds(n)}>{n}</button>)}</div></div>
      {[['curve','Curve ball','曲球：箭頭會偏，落點跟著偏'],['power','Power shot','強力球：橘色箭頭，成功率 +15%'],['weather','Rain & lightning','下雨：成功率被遮住']].map(([key,en,zh])=>
        <label className="b3-check" key={key}><input type="checkbox" checked={events[key]} onChange={event=>setEvents(v=>({...v,[key]:event.target.checked}))}/><B en={en} zh={zh}/></label>)}
      <div className="b3-counts"><button type="button" className="b3-hit" onClick={newGame}>NEW GAME</button></div>
      <label className="b3-check"><input type="checkbox" checked={reduced} onChange={event=>setReduced(event.target.checked)}/><B en="Reduce motion" zh="減少動態（安靜版）"/></label>
      <label className="b3-check"><input type="checkbox" checked={muted} onChange={event=>setMuted(event.target.checked)}/><B en="Mute" zh="靜音"/></label>
      <p className="b3-note">規則：答對才能打擊 → 選打擊區 1–7（看地上箭頭指向哪一段牆）→ 牆上的分數先記著 → 選要跑到哪一壘。SAFE＝牆分＋壘分；OUT 也有 1 分（只要揮棒就一定有分數）。守備員站得近，成功率就低。</p>
      {plan&&<output className="b3-info">Round {game.round}/{game.rounds} · wall [{plan.wall.join(', ')}] · fielders {plan.fielders.join(', ')} · curve {plan.curve} · power {plan.power??'–'} · rain {plan.rain?'yes':'no'}</output>}
      {error&&<p className="b3-error" role="alert">{error}</p>}
    </aside>
    <BaseballBoard ref={board} game={game} dispatch={dispatch} reduced={reduced} muted={muted} onNewGame={newGame} onError={err=>setError(`3D could not start: ${err.message}`)}/>
  </div>;
}
