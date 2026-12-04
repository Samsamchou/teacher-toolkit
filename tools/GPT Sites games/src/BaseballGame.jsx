// Baseball: the teacher asks a question aloud, marks it CORRECT or WRONG, and the team at bat hits toward the outfield
// wall and runs the bases. This file is the game's shell (team set-up, saving, sound and motion settings); the 3D
// ballpark is baseball3d/BaseballBoard.jsx and every result comes from baseball-model.mjs.
import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,HelpCircle,Maximize,Volume2,VolumeX,Users,Play,ChevronRight} from 'lucide-react';
import {BaseballBoard} from './baseball3d/BaseballBoard.jsx';
import {loadPose,paintKit} from './baseball3d/paint.mjs';
import {createGame,reduce,isValidState,TEAM_COLORS} from './baseball-model.mjs';
import './baseball.css';

const STORAGE='classroom-club-baseball-v1',SETTINGS=`${STORAGE}-settings`;
const EVENTS=[['curve','Curve ball','曲球：箭頭會偏，落點跟著偏'],['power','Power shot','強力球：橘色箭頭，成功率加 15%'],['weather','Rain & lightning','下雨打雷：成功率被遮住']];
const clamp=(value,min,max,fallback)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
const canUse3D=()=>{try{return !!document.createElement('canvas').getContext('webgl2');}catch{return false;}};
const B=({en,zh})=><span className="bbg-b"><b>{en}</b><small lang="zh-Hant">{zh}</small></span>;
const defaultTeams=()=>TEAM_COLORS.map((color,index)=>({name:`Team ${index+1}`,color}));

function readInitial(preferences,storage){
  const defaults={teamCount:3,rounds:3,teams:defaultTeams(),events:{curve:true,power:true,weather:true},sounds:preferences.volume??.7,muted:!!preferences.muted};
  let settings=defaults,match=null,warning='';
  try{
    const raw=JSON.parse(storage.getItem(SETTINGS)||'{}');
    settings={...defaults,teamCount:Math.round(clamp(raw.teamCount,2,5,3)),rounds:Math.round(clamp(raw.rounds,1,10,3)),sounds:clamp(raw.sounds,0,1,defaults.sounds),muted:typeof raw.muted==='boolean'?raw.muted:defaults.muted,
      events:Object.fromEntries(EVENTS.map(([key])=>[key,typeof raw.events?.[key]==='boolean'?raw.events[key]:true])),
      teams:defaults.teams.map((team,index)=>({...team,name:typeof raw.teams?.[index]?.name==='string'?raw.teams[index].name.slice(0,24):team.name}))};
  }catch{warning='Settings could not be loaded. 已套用預設設定，請檢查瀏覽器的儲存權限。';}
  try{const saved=JSON.parse(storage.getItem(STORAGE)||'null');if(isValidState(saved))match=saved;}catch{warning='The saved game could not be read. 上一場比賽讀不出來，請開始新的一場。';}
  return {settings,match,warning};
}

/** A player in the team's colours for the set-up cards. */
function TeamPlayer({color,pose='stand'}){
  const ref=useRef(null);
  useEffect(()=>{let alive=true;loadPose(pose).then(art=>{if(alive&&ref.current)paintKit(ref.current,art,color);}).catch(()=>{});return()=>{alive=false;};},[color,pose]);
  return <canvas ref={ref} className="bbg-player" aria-hidden="true"/>;
}

export default function BaseballGame({preferences={},onExit,storage=window.localStorage}){
  const initial=useRef(null);initial.current??=readInitial(preferences,storage);
  const rootRef=useRef(null),board=useRef(null);
  const [settings,setSettings]=useState(initial.current.settings),[saved,setSaved]=useState(initial.current.match),[match,setMatch]=useState(null);
  const [warning,setWarning]=useState(initial.current.warning),[help,setHelp]=useState(false),[supported,setSupported]=useState(canUse3D),[notice,setNotice]=useState('');
  const reduced=!!preferences.reduced,muted=settings.muted||!!preferences.muted;

  useEffect(()=>{try{storage.setItem(SETTINGS,JSON.stringify(settings));}catch{setWarning('Settings cannot be saved on this device. 這台裝置無法儲存設定。');}},[settings]);
  useEffect(()=>{if(!match)return;try{storage.setItem(STORAGE,JSON.stringify(match));}catch{setWarning('The game cannot be saved on this device. 這台裝置無法儲存比賽進度。');}},[match]);
  const dispatch=action=>setMatch(state=>state&&reduce(state,action));
  const updateTeam=(index,name)=>setSettings(previous=>({...previous,teams:previous.teams.map((team,item)=>item===index?{...team,name}:team)}));
  function start(){
    const teams=settings.teams.slice(0,settings.teamCount).map((team,index)=>({name:team.name.trim()||`Team ${index+1}`,color:team.color}));
    const game=createGame({teams,rounds:settings.rounds,events:settings.events});
    setSaved(null);setMatch(game);setTimeout(()=>{board.current?.unlock();board.current?.announce('Play ball',.5);},60);
  }
  function resume(){setMatch(saved);setSaved(null);setTimeout(()=>board.current?.unlock(),60);}
  /** Back to the team set-up; the game in progress stays saved and can be resumed. */
  function toSetup(){setSaved(match);setMatch(null);}
  async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await rootRef.current?.requestFullscreen();}catch{setNotice('Fullscreen is unavailable in this window.');}}

  return <main ref={rootRef} className={`bbg-app ${match?'bbg-playing':'bbg-setting-up'}`} data-game="baseball" data-phase={match?.phase||'setup'}>
    <header className="bbg-header">
      <button type="button" className="bbg-back" onClick={()=>match?toSetup():onExit?.()} aria-label={match?'Back to team set-up':'Back to game collection'}><ArrowLeft size={19}/><span>{match?'TEAMS':'CLUB'}</span></button>
      <div className="bbg-wordmark"><span>CLASSROOM CLUB</span><strong>BASE<i>BALL</i></strong></div>
      <div className="bbg-actions">
        <button type="button" className="bbg-icon" aria-label="How to play" onClick={()=>setHelp(true)}><HelpCircle/></button>
        <button type="button" className="bbg-icon" aria-label={settings.muted?'Unmute all audio':'Mute all audio'} aria-pressed={settings.muted} onClick={()=>setSettings(previous=>({...previous,muted:!previous.muted}))}>{muted?<VolumeX/>:<Volume2/>}</button>
        <button type="button" className="bbg-icon" aria-label="Fullscreen" onClick={fullscreen}><Maximize/></button>
      </div>
    </header>
    {(warning||notice)&&<div className="bbg-warning" role="alert">{warning||notice}</div>}
    {!supported?<section className="bbg-unsupported" role="alert"><h1>This device cannot show the 3D ballpark.</h1><p lang="zh-Hant">這台裝置或瀏覽器不支援 3D 畫面（WebGL 2），無法開啟 Baseball。請改用教室電腦的 Chrome 或 Edge，或較新的 iPad。</p><button type="button" className="bbg-start" onClick={()=>onExit?.()}>BACK TO CLUB</button></section>
    :match?<div className="bbg-board"><BaseballBoard ref={board} game={match} dispatch={dispatch} reduced={reduced} muted={muted} volume={settings.sounds} onNewGame={toSetup} onError={()=>setSupported(false)}/></div>
    :<div className="bbg-setup">
      {saved&&<div className="bbg-resume"><span>{saved.phase==='finished'?'The last game\'s results are still saved.':`A game is saved: round ${saved.round} of ${saved.rounds}.`}<small lang="zh-Hant">{saved.phase==='finished'?'上一場的結果還留著。':'上一場比賽還沒打完。'}</small></span><button type="button" onClick={resume}>{saved.phase==='finished'?'VIEW RESULTS':'RESUME GAME'} <ChevronRight size={17}/></button></div>}
      <section className="bbg-title"><span className="bbg-eyebrow">ANSWER · HIT · RUN!</span><h1>CHOOSE YOUR <em>TEAMS</em></h1>
        <div className="bbg-config">
          <label><B en="TEAMS" zh="隊伍數"/><select aria-label="Number of teams" value={settings.teamCount} onChange={event=>setSettings(previous=>({...previous,teamCount:+event.target.value}))}>{[2,3,4,5].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
          <label><B en="ROUNDS" zh="回合數"/><select aria-label="Number of rounds" value={settings.rounds} onChange={event=>setSettings(previous=>({...previous,rounds:+event.target.value}))}>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label>
          <span className="bbg-total"><b>{settings.teamCount*settings.rounds}</b> AT-BATS <small lang="zh-Hant">每隊每回合打一次</small></span>
        </div>
      </section>
      <section className="bbg-teams" data-count={settings.teamCount} aria-label="Team setup">{settings.teams.slice(0,settings.teamCount).map((team,index)=><article className="bbg-team" key={index} style={{'--team':team.color}}>
        <span className="bbg-number">0{index+1}</span><TeamPlayer color={team.color}/>
        <input aria-label={`Team ${index+1} name`} value={team.name} maxLength={24} placeholder={`Team ${index+1}`} onChange={event=>updateTeam(index,event.target.value)}/>
        <span className="bbg-bats"><B en={index%2?'Bats left':'Bats right'} zh={index%2?'左打':'右打'}/></span>
      </article>)}</section>
      <section className="bbg-options" aria-label="Game options">
        {EVENTS.map(([key,en,zh])=><label className="bbg-check" key={key}><input type="checkbox" checked={settings.events[key]} onChange={event=>setSettings(previous=>({...previous,events:{...previous.events,[key]:event.target.checked}}))}/><B en={en} zh={zh}/></label>)}
        <label className="bbg-volume"><B en="Sound" zh="音量"/><input type="range" aria-label="Sound volume" min="0" max="100" value={Math.round(settings.sounds*100)} onChange={event=>setSettings(previous=>({...previous,sounds:+event.target.value/100}))}/><span>{Math.round(settings.sounds*100)}%</span></label>
      </section>
      <button type="button" className="bbg-start" onClick={start}><Play size={26}/> PLAY BALL! <small lang="zh-Hant">開始比賽</small></button>
    </div>}
    {help&&<div className="bbg-modal-backdrop" onClick={()=>setHelp(false)}><section className="bbg-modal" role="dialog" aria-modal="true" aria-label="How to play" onClick={event=>event.stopPropagation()}>
      <h2><Users size={24}/> HOW TO PLAY <small lang="zh-Hant">怎麼玩</small></h2>
      <ol>
        <li><B en="Ask the team at bat a question. Tap CORRECT or WRONG." zh="老師口頭出題，按「答對」或「答錯」。答錯是三振，換下一隊。"/></li>
        <li><B en="Correct? Pick a hit zone, 1 to 7. The arrows on the grass show where the ball will go." zh="答對就選打擊區 1–7。地上的箭頭指向球會打到哪一段外野牆，牆上寫著分數。"/></li>
        <li><B en="Pick a base. Farther bases give more points, but the chance to be safe is lower." zh="再選要跑到哪一壘。跑越遠加越多分，但成功率越低；守備員站得近，成功率也會變低。"/></li>
        <li><B en="SAFE: wall points + base points. OUT: you still get 1 point for a nice swing." zh="SAFE 拿「牆上的分數＋壘的分數」；OUT 也有 1 分，只要揮棒就有分數。"/></li>
        <li><B en="HOME RUN slot: over the wall for 8 points, or caught for 1 point." zh="打向 HOME RUN：飛出牆外 8 分，被接殺 1 分。"/></li>
      </ol>
      <button type="button" className="bbg-start" autoFocus onClick={()=>setHelp(false)}>OKAY</button>
    </section></div>}
  </main>;
}
