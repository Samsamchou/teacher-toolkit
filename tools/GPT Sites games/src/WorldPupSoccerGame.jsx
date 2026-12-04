import React, {useCallback, useEffect, useRef, useState, lazy, Suspense} from 'react';
import {ArrowLeft, Check, ChevronDown, ChevronRight, HelpCircle, Maximize, Music2, Search, Settings2, Shuffle, Trophy, Volume2, VolumeX, X} from 'lucide-react';
import {WORLD_PUP_GAME, CARDS, cardWeight, createMatch, transition, restoreMatch, eligibleTeamIds, rankTeams} from './worldpup-model.mjs';
import {COUNTRIES} from './worldpup-countries.mjs';
import {Dog, Jersey, PowerCardArt, Football} from './WorldPupArt';
import {WorldPupAudio} from './WorldPupAudio';
import './worldpup.css';
import {goalLayout} from './worldpup-layouts.mjs';
import {StadiumCrowd} from './WorldPupCrowd';
import {SoccerAudio} from './soccer3d/audio.js';
// The 3D pitch (three.js) is fetched only when a match opens; without WebGL 2 the original 2D stadium below is used unchanged.
const Soccer3DLane=lazy(()=>import('./soccer3d/Soccer3DLane.jsx').then(module=>({default:module.Soccer3DLane})));
const canUse3D=()=>{try{return !!document.createElement('canvas').getContext('webgl2');}catch{return false;}};
class Lane3DBoundary extends React.Component{state={failed:false};static getDerivedStateFromError(){return {failed:true};}componentDidCatch(){this.props.onError?.();}render(){return this.state.failed?null:this.props.children;}}
// The stadium ambience stays on the 2D engine; the 3D engine plays the pitch, crowd and announcer at the effects level.
const mix3d=settings=>({volume:Math.min(1,settings.sounds*1.45),musicVolume:0,muted:!!settings.muted});
// Sounds the 3D pitch plays itself, so the 2D engine stays quiet for them.
const SOUNDS_3D=new Set(['kick','goal','miss','card','win']);

const STORAGE = 'classroom-club-worldpup-v1';
const SETTINGS = `${STORAGE}-settings`;
const DEFAULT_CODES = ['TPE', 'ARG', 'BRA', 'JPN', 'ESP', 'FRA', 'ENG', 'GER'];
const POWER_IDS = ['win10', 'win5', 'miss', 'lose5', 'lose10'];
const countryFor = code => COUNTRIES.find(country => country.code === code) || COUNTRIES[0];
const signed = number => `${number > 0 ? '+' : ''}${number}`;
const defaultTeams = () => DEFAULT_CODES.map((countryCode, index) => ({id:`team-${index+1}`, name:`Team ${index+1}`, countryCode:COUNTRIES.some(c=>c.code===countryCode) ? countryCode : COUNTRIES[index % COUNTRIES.length].code}));
const clamp = (value, min, max, fallback) => Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;

function readInitial(preferences,storage=window.localStorage) {
  const defaults = {teams:defaultTeams(), teamCount:5, rounds:6, music:.28, sounds:preferences.volume??.65, muted:!!preferences.muted, reduced:!!preferences.reduced};
  let settings = defaults, match = null, warning = '';
  try {
    const raw = JSON.parse(storage.getItem(SETTINGS) || '{}');
    settings = {...defaults, music:clamp(raw.music,0,1,defaults.music), sounds:clamp(raw.sounds,0,1,defaults.sounds), muted:typeof raw.muted==='boolean'?raw.muted:defaults.muted, reduced:typeof raw.reduced==='boolean'?raw.reduced:defaults.reduced, teamCount:Math.round(clamp(raw.teamCount,2,8,5)), rounds:Math.round(clamp(raw.rounds,1,20,6))};
    if (Array.isArray(raw.teams)) settings.teams = defaults.teams.map((team,index) => ({...team, name:typeof raw.teams[index]?.name==='string'?raw.teams[index].name.slice(0,24):team.name, countryCode:COUNTRIES.some(c=>c.code===raw.teams[index]?.countryCode)?raw.teams[index].countryCode:team.countryCode}));
  } catch { warning = 'Settings could not be loaded. 預設設定已套用，請檢查瀏覽器儲存權限。'; }
  try {
    const saved = storage.getItem(STORAGE);
    if (saved) {
      match = restoreMatch(JSON.parse(saved));
      if (!match) warning = 'The saved match could not be restored. 舊紀錄已保留，請建立新比賽。';
    }
  } catch { warning = 'Progress could not be loaded. 瀏覽器無法讀取進度；重新整理前請留意。'; }
  return {settings, match, warning};
}

function Label({en,zh}) { return <span className="wp-bilingual"><span>{en}</span>{zh&&<small lang="zh-Hant">{zh}</small>}</span>; }
function Action({children, secondary=false, className='', ...props}) { return <button className={`wp-action ${secondary?'wp-action-secondary':''} ${className}`} {...props}><span>{children}</span></button>; }

function Modal({title, onClose, children, wide=false}) {
  const panel = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    panel.current?.querySelector('button,input,select,a[href]')?.focus();
    const keyboard = event => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const elements = [...(panel.current?.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]') || [])].filter(element=>element.offsetParent!==null);
      const first=elements[0], last=elements.at(-1);
      if (event.shiftKey && document.activeElement===first) {event.preventDefault();last?.focus();}
      else if (!event.shiftKey && document.activeElement===last) {event.preventDefault();first?.focus();}
    };
    document.addEventListener('keydown',keyboard);
    return () => {document.removeEventListener('keydown',keyboard); if(previous?.isConnected)previous.focus();};
  }, [onClose]);
  return <div className="wp-modal-backdrop" onClick={event=>{if(event.target===event.currentTarget)onClose();}}><section ref={panel} className={`wp-modal ${wide?'wp-modal-wide':''}`} role="dialog" aria-modal="true" aria-label={title}>
    <header><h2>{title}</h2><button className="wp-icon" aria-label="Close dialog" onClick={onClose}><X/></button></header>{children}
  </section></div>;
}

function Dice({value=6, rolling=false}) {
  const patterns = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  return <div className={`wp-dice ${rolling?'wp-dice-rolling':''}`} role="img" aria-label={rolling?'Dice rolling':`Dice: ${value}`}><div>{Array.from({length:9},(_,index)=><i key={index} className={patterns[value]?.includes(index)?'is-pip':''}/>)}</div></div>;
}

function Confetti() { return <div className="wp-confetti" aria-hidden="true">{Array.from({length:36},(_,index)=><i key={index} style={{left:`${(index*37)%100}%`, '--delay':`${(index%9)*-.35}s`, '--confetti':['#ffdd00','#ef70ff','#ffffff','#75dbff'][index%4], '--drift':`${(index%3-1)*140}px`}}/>)}</div>; }

function Stadium({match, reduced, onKick, blocked}) {
  const team = match?.teams.find(item=>item.id===match.active?.teamId);
  const teamIndex = match?.teams.findIndex(item=>item.id===team?.id) ?? 0;
  const shot=match?.active?.shot, flying=match?.phase==='flying', result=match?.phase==='result';
  const goal=shot?.goal && (flying||result);
  const {index:layoutIndex,zones:ZONES}=goalLayout(match);
  const patrol=useRef(null);
  const [patrolOffset,setPatrolOffset]=useState(0);
  const kick=id=>{const matrix=getComputedStyle(patrol.current).transform;setPatrolOffset(matrix==='none'?0:new DOMMatrixReadOnly(matrix).m41);onKick(id);};
  const zone=ZONES.find(item=>item.id===shot?.zone) || ZONES[0];
  const keeperZone=ZONES.find(item=>item.id===shot?.keeperZone) || ZONES[1];
  const teammates=Array.from({length:5},(_,index)=>({countryCode:team?.countryCode||'TPE',variant:(teamIndex+index+1)%8}));
  return <div className={`wp-stadium ${flying?'wp-is-flying':''} ${result?'wp-shot-complete':''} ${goal?'wp-is-goal':''} ${reduced?'wp-stage-reduced':''}`} style={{'--zone-x':zone.cx,'--zone-y':zone.cy,'--save-x':keeperZone.cx,'--save-y':keeperZone.cy,'--patrol-freeze':`${patrolOffset}px`,'--dive-angle':shot?.keeperZone%2?'-36deg':'36deg'}}>
    <div className="wp-sky"/>
    <div className="wp-floodlight wp-floodlight-left" aria-hidden="true"><i/><i/><i/><i/><i/><i/></div><div className="wp-floodlight wp-floodlight-right" aria-hidden="true"><i/><i/><i/><i/><i/><i/></div>
    <StadiumCrowd/>
    <div className="wp-adboards" aria-hidden="true"><b>WORLD PUP</b><span>★</span><b>PLAY TOGETHER</b><span>★</span><b>SOCCER CLUB</b></div>
    <div className="wp-pitch" aria-hidden="true"><div className="wp-box-line"/><div className="wp-box-small"/><div className="wp-spot"/><div className="wp-arc"/></div>
    <div className="wp-goal-shadow"/>
    <div className="wp-goal-back"/>
    <div className="wp-goal-net"/>
    <div className="wp-goal-front"/>
    <div className={`wp-keeper ${flying||result&&shot?'wp-keeper-dive':''}`}><div ref={patrol} className={`wp-keeper-patrol ${match?.phase==='aim'?'is-patrolling':''}`}><Dog countryCode="GER" variant={7} pose={flying||result&&shot?'dive':'idle'}/></div></div>
    {match?.phase==='aim'&&!blocked&&<><div className="wp-goal-zones" data-layout={layoutIndex} aria-label="Choose a goal zone">{ZONES.map(item=><button key={item.id} style={{left:`${item.left*100}%`,top:`${item.top*100}%`,width:`${item.width*100}%`,height:`${item.height*100}%`}} className={`wp-zone wp-zone-${item.id}`} aria-label={`Shoot zone ${item.id}`} onClick={()=>kick(item.id)}><b>{item.id}</b></button>)}</div><div className="wp-zone-shortcuts" aria-label="Goal zone shortcuts">{ZONES.map(item=><button key={item.id} className={`wp-zone-${item.id}`} aria-label={`Use goal zone ${item.id}`} onClick={()=>kick(item.id)}>{item.id}</button>)}</div></>}

    <div className="wp-supporters" aria-hidden="true">{teammates.map((item,index)=><div key={index} className={`wp-supporter wp-supporter-${index}`}><Dog {...item} pose={goal&&result?'cheer':'idle'}/></div>)}</div>
    <div className={`wp-kicker ${flying?'wp-kicker-kicking':''}`}><Dog countryCode={team?.countryCode||'TPE'} variant={Math.max(0,teamIndex)} pose={flying?'kick':goal&&result?'cheer':'idle'}/></div>
    <div className={`wp-ball ${flying||result&&shot?'wp-ball-shot':''} ${shot&&!shot.goal?'wp-ball-saved':''}`}><Football gold={match?.active?.cardId==='win10'} silver={match?.active?.cardId==='win5'}/></div>
    {flying&&<div className="wp-shot-trail" aria-hidden="true"/>}
    {match?.active?.cardId==='miss'&&(flying||result)&&<div className="wp-cat-distraction" aria-label="A mischievous cat distracts the kicker"><PowerCardArt cardId="miss"/><span>MEOW!</span></div>}
  </div>;
}

function CountryPicker({team, onChoose, onClose}) {
  const [search,setSearch]=useState('');
  const filtered=COUNTRIES.filter(country=>`${country.name} ${country.zh} ${country.code}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const current=countryFor(team.countryCode);
  return <Modal title="CHOOSE A KIT · 選擇球衣" onClose={onClose} wide>
    <div className="wp-kit-preview"><Jersey countryCode={team.countryCode}/><div><span className="wp-eyebrow">{team.name || 'YOUR TEAM'}</span><h3>{current.name}</h3><p>{current.zh} · {current.year} home kit</p><small>官方主場配色／紋樣簡化重繪</small>{current.sourceUrl&&<a href={current.sourceUrl} target="_blank" rel="noreferrer">Kit reference · 球衣來源 ↗</a>}</div><Dog countryCode={team.countryCode} variant={2}/></div>
    <label className="wp-search"><Search/><input autoComplete="off" aria-label="Search country" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search country · 搜尋國家"/>{search&&<button aria-label="Clear country search" onClick={()=>setSearch('')}><X size={18}/></button>}</label>
    <div className="wp-picker-meta"><span>{filtered.length} / {COUNTRIES.length} kits</span><button onClick={()=>setSearch('Taiwan')}>Taiwan ★</button></div>
    <div className="wp-country-grid">{filtered.map(country=><button key={country.code} className={country.code===team.countryCode?'wp-selected':''} aria-label={`Select ${country.name} kit`} aria-pressed={country.code===team.countryCode} onClick={()=>onChoose(country.code)}><Jersey countryCode={country.code}/><strong>{country.name}</strong><small>{country.zh} · {country.year}</small>{country.code===team.countryCode&&<Check className="wp-kit-check" size={20}/>}</button>)}</div>
    {!filtered.length&&<p className="wp-empty">No matching kit. 請試試英文國名、中文或三碼代碼。</p>}
    <footer className="wp-modal-footer"><span>FIFA top 50 + Taiwan · 51 kits</span><Action onClick={onClose}>DONE <Check size={19}/></Action></footer>
  </Modal>;
}

export default function WorldPupSoccerGame({preferences={},onExit,storage=window.localStorage,solo=false,startInSetup=false}) {
  const initial=useRef(null);
  if (!initial.current) {
    const saved=readInitial(preferences,storage);
    // Collection clicks open setup; a reload or direct route resumes the saved match.
    // Solo rewards keep their ephemeral one-kick match and never enter this branch.
    initial.current=!solo&&startInSetup?{...saved,match:null,previousMatch:saved.match}:saved;
  }
  const [settings,setSettings]=useState(initial.current.settings);
  const [match,setMatch]=useState(initial.current.match);
  const [previousMatch,setPreviousMatch]=useState(initial.current.previousMatch||null);
  const matchRef=useRef(initial.current.match);
  const settingsRef=useRef(settings); settingsRef.current=settings;
  const [modal,setModal]=useState(null);
  const [kitTeam,setKitTeam]=useState(null);
  const [storageWarning,setStorageWarning]=useState(initial.current.warning);
  const [notice,setNotice]=useState(!solo&&initial.current.match?'Match restored. Pick up where you left off.':'');
  const [rolling,setRolling]=useState(false);
  const rollingRef=useRef(false);
  const rollTimer=useRef(null);
  const [powerPeek,setPowerPeek]=useState(initial.current.match?.phase==='aim'&&initial.current.match?.active?.cardId!=='normal');
  const [celebrating,setCelebrating]=useState(false);
  const [audioReady,setAudioReady]=useState(false);
  const audioRef=useRef(null);
  const audioUnlocked=useRef(false);
  const audibleLevels=useRef({music:settings.music||.28,sounds:settings.sounds||.65});
  const rootRef=useRef(null);
  const [use3d,setUse3d]=useState(canUse3D);
  const use3dRef=useRef(use3d);use3dRef.current=use3d;
  const lane3d=useRef(null),kickRef=useRef(null),mounted=useRef(true);
  const audio3dRef=useRef(null);if(!audio3dRef.current)audio3dRef.current=new SoccerAudio();
  const audio3d=audio3dRef.current;
  const [layoutTick,setLayoutTick]=useState(0);
  const [cardShow,setCardShow]=useState(false);
  const [preview,setPreview]=useState(null);
  const closeModal=useCallback(()=>setModal(null),[]);
  const closePicker=useCallback(()=>setKitTeam(null),[]);
  const activeTeam=match?.teams.find(team=>team.id===match.active?.teamId);
  const activeCountry=activeTeam&&countryFor(activeTeam.countryCode);
  const available=match?eligibleTeamIds(match):[];
  const rankings=match?rankTeams(match):[];
  const activeCard=CARDS[match?.active?.cardId||'normal'];
  const reduced=settings.reduced;
  useEffect(()=>{if(solo)setSettings(value=>({...value,muted:!!preferences.muted}));},[solo,preferences.muted]);

  function engine() { if(!audioRef.current)audioRef.current=new WorldPupAudio();return audioRef.current; }
  function unlockAudio() {
    if(audioUnlocked.current)return;
    audioUnlocked.current=true;
    try {
      const sound=engine();sound.configure(settingsRef.current);
      if(use3dRef.current)audio3d.unlock().then(ok=>{if(ok){audio3d.configure(mix3d(settingsRef.current));audio3d.load();}}).catch(()=>{});
      Promise.resolve(sound.unlock()).then(ready=>{if(audioRef.current!==sound)return;if(ready===false){audioUnlocked.current=false;setAudioReady(false);setNotice('Tap the sound button to enable audio.');return;}sound.start();setAudioReady(true);if(sound.samplesStatus==='failed')setNotice('Stadium recordings could not load. 球場錄音載入失敗，目前使用簡化音效；請重新整理重試。');}).catch(()=>{audioUnlocked.current=false;setAudioReady(false);setNotice('Tap the sound button to enable audio.');});
    } catch {audioUnlocked.current=false;setNotice('Audio is unavailable in this browser.');}
  }
  function play(name,...args) {if(use3dRef.current&&SOUNDS_3D.has(name))return;try{audioRef.current?.[name]?.(...args);}catch{setNotice('Audio is unavailable in this browser.');}}
  function persist(next) {
    try {storage.setItem(STORAGE,JSON.stringify(next));setStorageWarning('');}
    catch {setStorageWarning('Progress could not be saved. 進度尚未儲存；請保持此分頁開啟，避免重整或離開。');}
    matchRef.current=next;setMatch(next);
  }
  function act(action) {
    const current=matchRef.current;
    if(!current)return;
    if(solo&&current.history.length){if(action.type==='NEXT')onExit();return;}
    try {
      const next=transition(current,action);
      if(!next||next===current)return;
      persist(next);
      if(action.type==='CHOOSE_TEAM'){play('whistle');setPowerPeek(false);}
      if(action.type==='REVEAL'){if(next.active?.cardId!=='normal'){play('card',next.active.cardId);setPowerPeek(next.phase==='aim'&&!use3dRef.current);}}
      if(action.type==='KICK')play('kick');
      if(action.type==='FINISH_SHOT')play(next.active?.result?.goal?'goal':'miss');
      if(next.phase==='finished'&&current.phase!=='finished')play('win');
    }catch{setNotice('This action could not be completed. Your current score is kept.');}
  }
  function reveal() {
    if(rollingRef.current||matchRef.current?.phase!=='reveal')return;
    rollingRef.current=true;setRolling(true);play('dice');
    const activeId=matchRef.current.active.id;
    rollTimer.current=setTimeout(()=>{
      rollingRef.current=false;setRolling(false);
      if(matchRef.current?.active?.id!==activeId||matchRef.current.phase!=='reveal')return;
      if(use3dRef.current&&matchRef.current.active.cardId!=='normal')cardIn3D(activeId);
      else act({type:'REVEAL'});
    },reduced?140:1100);
  }
  // 3D power card: the card is revealed on the pitch (and a Yellow/Red Card plays out) before the rules apply it.
  async function cardIn3D(activeId,tries=0) {
    const lane=lane3d.current,now=matchRef.current;
    if(!mounted.current||now?.active?.id!==activeId||now.phase!=='reveal')return;
    if(!use3dRef.current||!lane?.ready()||lane.busy()){if(use3dRef.current&&tries<60)setTimeout(()=>cardIn3D(activeId,tries+1),150);else act({type:'REVEAL'});return;}
    const active=now.active,team=now.teams.find(item=>item.id===active.teamId);
    setCardShow(true);
    try{
      if(active.points<0){
        const lost=Math.min(team.score,Math.abs(active.points));
        await lane.penalty({cardId:active.cardId,team:{name:team.name,score:team.score},lost,onScore:()=>setPreview({teamId:team.id,score:team.score-lost})});
      }else await lane.revealCard(active.cardId);
    }catch{/* The rules still apply the card below. */}
    if(!mounted.current)return;
    setCardShow(false);
    if(matchRef.current?.active?.id===activeId&&matchRef.current.phase==='reveal')act({type:'REVEAL'});
    setPreview(null);
  }
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;clearTimeout(rollTimer.current);audioRef.current?.dispose();audioRef.current=null;audioUnlocked.current=false;audio3d.dispose();};},[]);
  useEffect(()=>{
    if(settings.music>0)audibleLevels.current.music=settings.music;
    if(settings.sounds>0)audibleLevels.current.sounds=settings.sounds;
    try{storage.setItem(SETTINGS,JSON.stringify(settings));}
    catch{setStorageWarning('Settings could not be saved. 設定尚未儲存；請檢查瀏覽器儲存權限。');}
    try{audioRef.current?.configure(settings);audio3d.configure(mix3d(settings));}catch{/* A silent game remains playable. */}
  },[settings]);
  useEffect(()=>{
    const visibility=()=>{if(document.hidden)play('pause');else if(audioUnlocked.current)play('start');};
    document.addEventListener('visibilitychange',visibility);
    return()=>document.removeEventListener('visibilitychange',visibility);
  },[]);
  useEffect(()=>{
    if(match?.phase!=='flying'||use3d)return;
    const activeId=match.active.id;
    const timer=setTimeout(()=>{if(matchRef.current?.phase==='flying'&&matchRef.current?.active?.id===activeId)act({type:'FINISH_SHOT'});},reduced?250:1700);
    return()=>clearTimeout(timer);
  },[match?.phase,match?.active?.id,reduced,use3d]);
  // 3D pitch: the lane plays the kick the rules already decided; only then is the result stored.
  useEffect(()=>{
    if(match?.phase!=='flying'||!use3d)return;
    const active=match.active;if(kickRef.current===active.id)return;kickRef.current=active.id;
    let tries=0;
    const giveUp=()=>{kickRef.current=null;setUse3d(false);};
    const run=async()=>{
      const lane=lane3d.current,now=matchRef.current;
      if(!mounted.current||now?.phase!=='flying'||now.active?.id!==active.id)return;
      if(!lane?.ready()||lane.busy()){if(++tries<80)setTimeout(run,150);else giveUp();return;}
      const team=now.teams.find(item=>item.id===active.teamId),shot=active.shot,points=active.points;
      const out=await lane.kick({zones:goalLayout(now).zones,zone:shot.zone,keeperZone:shot.keeperZone,goal:shot.goal,cardId:active.cardId,points,final:!!active.finalKick,
        onImpact:()=>{if(shot.goal)setPreview({teamId:team.id,score:team.score+points});}});
      if(!mounted.current||matchRef.current?.phase!=='flying'||matchRef.current.active?.id!==active.id)return;
      if(out.cancelled){if(++tries<80)setTimeout(run,200);else giveUp();return;}
      lane.clear();setPreview(null);act({type:'FINISH_SHOT'});
    };
    run();
  },[match?.phase,match?.active?.id,use3d]);
  // Waiting view of the 3D pitch: the active team's kicker, this kick's zones, the ball in its card's colour.
  useEffect(()=>{
    const lane=lane3d.current;
    if(!use3d||!match||!['choose-team','reveal','aim'].includes(match.phase)||!lane?.ready()||lane.busy())return;
    const team=match.teams.find(item=>item.id===match.active?.teamId)||match.teams[0],index=Math.max(0,match.teams.findIndex(item=>item.id===team.id));
    lane.setup({countryCode:team.countryCode,variant:index,zones:goalLayout(match).zones,cardId:match.phase==='aim'?match.active.cardId:'normal'});
  },[use3d,layoutTick,match?.phase,match?.active?.id]);
  useEffect(()=>{if(use3d&&match?.phase==='finished')lane3d.current?.winner();},[use3d,match?.phase]);
  useEffect(()=>{
    if(match?.phase==='finished'||match?.phase==='result'&&match.active?.result?.goal){setCelebrating(true);const timer=setTimeout(()=>setCelebrating(false),5000);return()=>clearTimeout(timer);}
    setCelebrating(false);
  },[match?.phase,match?.active?.id]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),6500);return()=>clearTimeout(timer);},[notice]);
  // The 3D kick has already shown the goal and the celebration, so a solo reward closes sooner.
  useEffect(()=>{if(!solo||match?.phase!=='result')return;const timer=setTimeout(onExit,reduced?1200:use3d?2200:5200);return()=>clearTimeout(timer);},[solo,match?.phase,onExit,reduced,use3d]);
  useEffect(()=>{
    const refresh=event=>{if(event.key===STORAGE&&event.newValue&&matchRef.current){setNotice('Another tab changed this match. 請只使用一個分頁操作這場比賽。');}};
    window.addEventListener('storage',refresh);return()=>window.removeEventListener('storage',refresh);
  },[]);

  function startMatch() {if(solo)return;
    unlockAudio();
    const teams=settings.teams.slice(0,settings.teamCount).map((team,index)=>({...team,name:team.name.trim()||`Team ${index+1}`}));
    try {persist(createMatch({teams,rounds:settings.rounds}));setPreviousMatch(null);setModal(null);setPowerPeek(false);play('whistle');}
    catch {setNotice('Please check team names and match settings.');}
  }
  function setupAgain() {if(solo){onExit();return;}
    if(matchRef.current){const source=matchRef.current;setPreviousMatch(source);setSettings(previous=>({...previous,teamCount:source.teams.length,rounds:source.rounds,teams:previous.teams.map((team,index)=>source.teams[index]?{...source.teams[index]}:team)}));}
    setMatch(null);matchRef.current=null;setModal(null);setPowerPeek(false);setCelebrating(false);
    // The previous match stays on disk until the teacher explicitly starts a new one.
  }
  function updateTeam(index,patch) {setSettings(previous=>({...previous,teams:previous.teams.map((team,item)=>index===item?{...team,...patch}:team)}));}
  function resumeMatch() {if(previousMatch){matchRef.current=previousMatch;setMatch(previousMatch);setPreviousMatch(null);setPowerPeek(previousMatch.phase==='aim'&&previousMatch.active?.cardId!=='normal');}}
  function toggleAudioBus(key) {setSettings(previous=>({...previous,[key]:previous[key]>0?0:audibleLevels.current[key]}));}
  function randomKits() {
    const codes=COUNTRIES.map(country=>country.code);
    for(let index=codes.length-1;index>0;index--){const random=Math.floor(Math.random()*(index+1));[codes[index],codes[random]]=[codes[random],codes[index]];}
    setSettings(previous=>({...previous,teams:previous.teams.map((team,index)=>({...team,countryCode:codes[index]}))}));play('click');
  }
  async function fullscreen() {try{if(document.fullscreenElement)await document.exitFullscreen();else await rootRef.current?.requestFullscreen();}catch{setNotice('Fullscreen is unavailable in this window.');}}
  function leaveGame() {play('pause');onExit?.();}
  function exportResults() {
    if(!matchRef.current)return;
    const data={game:typeof WORLD_PUP_GAME==='string'?WORLD_PUP_GAME:'World Pup Soccer',exportedAt:new Date().toISOString(),match:matchRef.current};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='world-pup-soccer-results.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const phaseText=!match?'Pick your teams and kits.':match.phase==='choose-team'?'Teacher, choose a team to kick.':match.phase==='reveal'?`${activeTeam?.name}, roll the dice!`:match.phase==='aim'?`${activeTeam?.name}, choose a goal zone.`:match.phase==='flying'?'Here comes the shot!':match.phase==='finished'?`${rankings[0]?.name} wins!`:`${activeTeam?.name}: ${signed(match.active?.result?.delta||0)} points.`;

  return <main ref={rootRef} className={`wp-app ${reduced?'wp-reduced':''} ${match?'wp-playing':'wp-setting-up'}`} data-game="worldpup" data-phase={match?.phase||'setup'} onPointerDown={unlockAudio} onKeyDown={unlockAudio}>
    <header className="wp-header">
      <button className="wp-back" onClick={()=>match?setModal('exit'):leaveGame()} aria-label="Back to game collection"><ArrowLeft size={19}/><span>CLUB</span></button>
      <div className="wp-wordmark"><span>CLASSROOM CLUB</span><strong>WORLD <i>PUP</i> SOCCER</strong></div>
      <div className="wp-header-actions"><button className="wp-icon" aria-label="How to play" onClick={()=>setModal('help')}><HelpCircle/></button><button className="wp-icon" aria-label={settings.muted?'Unmute all audio':'Mute all audio'} aria-pressed={settings.muted} onClick={()=>setSettings(previous=>({...previous,muted:!previous.muted}))}>{settings.muted?<VolumeX/>:<Volume2/>}</button><button className="wp-icon" aria-label="Fullscreen" onClick={fullscreen}><Maximize/></button><button className="wp-icon" aria-label="Game settings" onClick={()=>setModal('settings')}><Settings2/></button></div>
    </header>
    {storageWarning&&<div className="wp-storage-warning" role="alert"><strong>Save warning</strong><span>{storageWarning}</span>{match&&<button onClick={exportResults}>Download backup</button>}</div>}
    {!match?<>
      {previousMatch&&<div className="wp-resume-banner"><span>{previousMatch.phase==='finished'?'Previous match results are still saved.':'Your previous match is still saved.'}</span><button onClick={resumeMatch}>{previousMatch.phase==='finished'?'VIEW RESULTS':'RESUME MATCH'} <ChevronRight size={17}/></button></div>}
      <section className="wp-setup-title"><span className="wp-eyebrow">BIG PAWS. BIG GOALS.</span><h1>CHOOSE YOUR <em>TEAMS</em></h1><p>Pick a kit. Name your team. Let the match begin!</p><div className="wp-match-config"><label><span>TEAMS <small>組數</small></span><select aria-label="Number of teams" value={settings.teamCount} onChange={event=>setSettings(previous=>({...previous,teamCount:+event.target.value}))}>{Array.from({length:7},(_,index)=><option key={index} value={index+2}>{index+2}</option>)}</select></label><label><span>ROUNDS <small>輪數</small></span><select aria-label="Number of rounds" value={settings.rounds} onChange={event=>setSettings(previous=>({...previous,rounds:+event.target.value}))}>{Array.from({length:20},(_,index)=><option key={index} value={index+1}>{index+1}</option>)}</select></label><span className="wp-setup-total"><b>{settings.teamCount*settings.rounds}</b> KICKS <small>每組每輪一次</small></span></div></section>
      <section className="wp-team-grid" data-count={settings.teamCount} aria-label="Team setup">{settings.teams.slice(0,settings.teamCount).map((team,index)=>{const country=countryFor(team.countryCode);return <article className="wp-team-card" key={team.id}>
        <span className="wp-team-number">0{index+1}</span><button className="wp-kit-button" aria-label={`Choose kit for ${team.name||`Team ${index+1}`}`} onClick={()=>setKitTeam(index)}><Jersey countryCode={team.countryCode}/><span>CHANGE KIT <ChevronDown size={16}/></span></button>
        <div className="wp-team-name"><input aria-label={`Team ${index+1} name`} value={team.name} maxLength={24} placeholder={`Team ${index+1}`} onChange={event=>updateTeam(index,{name:event.target.value})}/></div><button className="wp-country-ribbon" onClick={()=>setKitTeam(index)} aria-label={`Change ${country.name} jersey for Team ${index+1}`}><b>{country.name}</b><ChevronRight size={19}/></button>
      </article>;})}</section>
      <footer className="wp-setup-footer"><div><span className="wp-footer-note"><Check size={18}/> Teacher chooses each turn</span><small>51 national kits · 5 power-ups · Final-kick finish</small></div><div className="wp-setup-buttons"><Action secondary onClick={randomKits}><Shuffle size={20}/> RANDOM KITS</Action><Action onClick={startMatch}>START MATCH <ChevronRight size={24}/></Action></div></footer>
    </>:<>
      <div className="wp-match-topline"><div className="wp-round-chip"><span>{solo?"ONE KICK":"ROUND"}</span>{!solo&&<b>{Math.min(match.round,match.rounds)}<i> / {match.rounds}</i></b>}</div><div className="wp-live-instruction"><span>{match.phase==='finished'?'FULL TIME':match.active?.finalKick?'THE FINAL KICK':match.phase==='choose-team'?'TEACHER’S CHOICE':activeCountry?.name||'WORLD PUP SOCCER'}</span><strong>{match.phase==='choose-team'?'Who’s up next?':match.phase==='finished'?'What a match!':activeTeam?.name}</strong></div><div className="wp-shots-chip"><b>{Math.max(0,(solo?1:match.teams.length*match.rounds)-match.history.length)}</b><span>KICKS LEFT</span></div></div>
      <div className="wp-game-layout">
        <section className={`wp-field-frame ${use3d?'wp-field-3d':''}`} aria-label="Soccer field">
          {use3d?<Lane3DBoundary onError={()=>setUse3d(false)}><Suspense fallback={<div className="wp-pitch3d-loading"/>}><Soccer3DLane ref={lane3d} audio={audio3d} reduced={reduced} teams={match.teams.map(team=>team.countryCode)} aiming={match.phase==='aim'&&!powerPeek&&!modal} onZone={zone=>{unlockAudio();act({type:'KICK',zone});}} onLayout={()=>setLayoutTick(value=>value+1)} onError={()=>setUse3d(false)}/></Suspense></Lane3DBoundary>
          :<Stadium match={match} reduced={reduced} blocked={powerPeek||!!modal} onKick={zone=>act({type:'KICK',zone})}/>}
          {match.phase==='choose-team'&&<div className="wp-choose-overlay"><div className="wp-choice-title"><span>ROUND {match.round}</span><h2>CHOOSE A TEAM</h2><p>One kick each. You choose the order.</p></div><div className="wp-turn-grid" data-count={match.teams.length}>{match.teams.map((team,index)=>{const ready=available.includes(team.id);return <button key={team.id} disabled={!ready} className={`wp-turn-team ${ready?'':'wp-team-done'}`} onClick={()=>act({type:'CHOOSE_TEAM',teamId:team.id})} aria-label={`Choose ${team.name}${ready?'':' — already played this round'}`}><Dog countryCode={team.countryCode} variant={index} pose="idle"/><strong>{team.name}</strong><span>{ready?`${team.score} POINTS`:<><Check size={16}/> DONE</>}</span></button>;})}</div></div>}
          {match.phase==='reveal'&&!cardShow&&<div className="wp-roll-overlay"><span className="wp-eyebrow">{match.active?.finalKick?'IT ALL COMES DOWN TO THIS!':'EVERY KICK IS A NEW CHANCE'}</span><h2>{rolling?'HERE WE GO…':'ROLL FOR YOUR SHOT!'}</h2><button className="wp-roll-button" aria-label="Roll the dice" disabled={rolling} onClick={reveal}><Dice rolling={rolling} value={6}/><span>{rolling?'ROLLING…':'TAP TO ROLL'}</span></button><p>A number… or a power-up?</p><div className="wp-small-powerups" aria-hidden="true">{POWER_IDS.map(id=><PowerCardArt key={id} cardId={id}/>)}</div></div>}
          {match.phase==='aim'&&!powerPeek&&<div className="wp-shot-instruction"><span>{match.active.finalKick?'FINAL KICK · WIN OR LOSE!':match.active.cardId==='miss'?'A TRICKY SHOT!':'PICK YOUR SPOT!'}</span><strong>{match.active.cardId==='miss'?'Can you beat the distraction?':`Shoot for ${match.active.points} ${match.active.points===1?'point':'points'}`}</strong><small>Tap 1, 2, 3 or 4 on the goal</small></div>}
          {match.phase==='aim'&&!powerPeek&&<div className="wp-shot-badge">{match.active.cardId==='normal'?<Dice value={match.active.points}/>:<PowerCardArt cardId={match.active.cardId}/>}<b>{match.active.cardId==='miss'?'MISS SHOT':`${match.active.points} POINTS`}</b></div>}
          {match.phase==='aim'&&powerPeek&&<div className={`wp-power-overlay wp-power-${match.active.cardId}`}><span className="wp-eyebrow">POWER-UP!</span><PowerCardArt cardId={match.active.cardId}/><h2>{activeCard?.name}</h2><p>{match.active.cardId==='miss'?'The keeper has a trick up their sleeve!':`Score this shot to win ${match.active.points} points!`}</p><Action onClick={()=>setPowerPeek(false)}>LET’S KICK! <ChevronRight/></Action></div>}
          {match.phase==='flying'&&!use3d&&<div className="wp-flying-title">{reduced?'Taking the shot…':'SHOOOOT!'}</div>}
          {match.phase==='result'&&<div className={`wp-result-overlay ${match.active.result?.goal?'wp-result-goal':''}`}>
            {celebrating&&<Confetti/>}<span className="wp-eyebrow">{activeTeam?.name}</span><h2>{match.active.cardId==='lose10'?'RED CARD!':match.active.cardId==='lose5'?'YELLOW CARD!':match.active.result?.goal?'GOOOAL!':match.active.cardId==='miss'?'MISSED SHOT!':'WHAT A SAVE!'}</h2>
            {['lose10','lose5'].includes(match.active.cardId)?<PowerCardArt cardId={match.active.cardId}/>:<div className="wp-result-points">{signed(match.active.result?.delta||0)}<span>POINTS</span></div>}
            {['lose10','lose5'].includes(match.active.cardId)&&<p>{signed(match.active.result?.delta||0)} points · {match.active.result?.delta===0?'Score stays at zero':activeCard?.name}</p>}
            <p>{match.active.result?.goal?'Great teamwork. Keep it going!':match.active.cardId.startsWith('lose')?'Shake it off. The game is still on!':'Heads up, pups. Every kick counts!'}</p><div className="wp-result-actions"><Action onClick={()=>{setCelebrating(false);act({type:'NEXT'});}}>{match.history.length===match.teams.length*match.rounds?'SEE THE WINNER':solo?'DONE · 完成':'NEXT TEAM'} <ChevronRight/></Action>{celebrating&&<button className="wp-skip" onClick={()=>setCelebrating(false)}>Skip celebration</button>}</div>
          </div>}
          {match.phase==='finished'&&<div className="wp-final-overlay">{celebrating&&<Confetti/>}<span className="wp-eyebrow">THE WORLD PUP CUP</span><h2>CHAMPIONS!</h2><div className="wp-winner-art"><Trophy className="wp-trophy"/><Dog countryCode={rankings[0].countryCode} variant={match.teams.findIndex(team=>team.id===rankings[0].id)} pose="cheer"/></div><h3>{rankings[0].name}</h3><p>{countryFor(rankings[0].countryCode).name} · <b>{rankings[0].score} points</b></p><div className="wp-final-actions"><Action onClick={setupAgain}>PLAY AGAIN</Action><Action secondary onClick={exportResults}>SAVE RESULTS</Action></div>{celebrating&&<button className="wp-skip" onClick={()=>setCelebrating(false)}>Skip celebration</button>}</div>}
        </section>
        <aside className="wp-score-panel" aria-label="Scoreboard"><header><Trophy size={21}/><h2>{match.phase==='finished'?'FINAL SCORE':'SCOREBOARD'}</h2></header><div className="wp-score-list">{(match.phase==='finished'?rankings:match.teams).map((team,index)=><div key={team.id} className={`wp-score-row ${match.active?.teamId===team.id&&match.phase!=='finished'?'wp-current-team':''} ${match.phase==='finished'&&index===0?'wp-winning-team':''}`} data-team={team.id}><span className="wp-score-rank">{match.phase==='finished'?index+1:match.teams.findIndex(item=>item.id===team.id)+1}</span><Jersey countryCode={team.countryCode}/><div><strong>{team.name}</strong><small>{countryFor(team.countryCode).name}</small></div><b data-testid={`worldpup-score-${team.id}`}>{preview?.teamId===team.id?preview.score:team.score}</b>{match.doneTeamIds.includes(team.id)&&match.phase!=='finished'&&<Check className="wp-round-done" size={14}/>}</div>)}</div><div className="wp-power-guide"><h3>POWER-UPS</h3><div>{POWER_IDS.map(id=><span key={id} title={CARDS[id]?.name}><PowerCardArt cardId={id}/></span>)}</div></div><p className="wp-match-note">{match.phase==='finished'?'A big cheer for every team!':'Play together. Cheer together.'}</p></aside>
      </div>
      <footer className="wp-match-footer"><div><span className="wp-live-dot"/>{phaseText}</div><button className="wp-text-button" onClick={()=>setModal('help')}>HOW TO PLAY <HelpCircle size={17}/></button></footer>
    </>}
    <div className="wp-sr-only" role="status" aria-live="polite">{phaseText}</div>
    {notice&&<div className="wp-toast" role="status"><span>{notice}</span><button aria-label="Dismiss notification" onClick={()=>setNotice('')}><X size={17}/></button></div>}
    {!audioReady&&match&&!settings.muted&&<button className="wp-enable-audio" onClick={unlockAudio}><Volume2 size={15}/> Tap to enable match audio</button>}
    {kitTeam!==null&&<CountryPicker team={settings.teams[kitTeam]} onChoose={countryCode=>{updateTeam(kitTeam,{countryCode});play('click');}} onClose={closePicker}/>}
    {modal==='settings'&&<Modal title="MATCH SETTINGS · 比賽設定" onClose={closeModal}>
      <p className="wp-modal-intro">Make it classroom-ready. <span lang="zh-Hant">調整教室音量與動態效果。</span></p>
      <div className="wp-audio-controls">{[['music','Stadium ambience','球場環境聲',Music2],['sounds','Sound effects','遊戲音效',Volume2]].map(([key,en,zh,Icon])=><div className="wp-audio-control" key={key}><label><Icon size={21}/><Label en={en} zh={zh}/><b>{Math.round(settings[key]*100)}%</b><input aria-label={`${en} volume`} type="range" min="0" max="100" value={Math.round(settings[key]*100)} onChange={event=>setSettings(previous=>({...previous,[key]:+event.target.value/100}))}/></label><div><button aria-label={`${settings[key]===0?'Unmute':'Mute'} ${en.toLowerCase()}`} aria-pressed={settings[key]===0} onClick={()=>toggleAudioBus(key)}>{settings[key]===0?<VolumeX size={17}/>:<Volume2 size={17}/>}<span>{settings[key]===0?'OFF':'ON'}</span></button><button disabled={settings.muted||settings[key]===0} onClick={()=>{unlockAudio();play('preview',key);}}>TRY · 試聽</button></div></div>)}</div>
      <label className="wp-toggle"><Label en="Mute all audio" zh="全部靜音"/><input aria-label="Mute all audio setting" type="checkbox" checked={settings.muted} onChange={event=>setSettings(previous=>({...previous,muted:event.target.checked}))}/><span aria-hidden="true"/></label>
      <label className="wp-toggle"><Label en="Reduce motion" zh="減少動畫效果"/><input aria-label="Reduce motion" type="checkbox" checked={settings.reduced} onChange={event=>setSettings(previous=>({...previous,reduced:event.target.checked}))}/><span aria-hidden="true"/></label>
      <div className="wp-settings-note"><strong>CLOSE-MATCH RULES · 最後一球決勝</strong><p>Cards, points and shot outcomes adapt to keep the match close. A catch-up shot establishes the lead before the final kick, which decides the champion.</p><p lang="zh-Hant">教室懸念模式會依比分調整卡牌、球值與射門結果。倒數第二球用追分球建立領先；最後一球射進或射失將產生不同冠軍。這不是整場固定機率的隨機抽選。</p></div>
      <details className="wp-probabilities"><summary>Power-up base weights · 卡牌基準權重</summary><p lang="zh-Hant">以下為基準權重，實際抽選依剩餘回合與比分調整。</p><div><span>Normal shot</span><b>{cardWeight('normal',match?.version)}%</b></div>{POWER_IDS.map(id=><div key={id}><span>{CARDS[id]?.name}</span><b>{cardWeight(id,match?.version)}%</b></div>)}</details>
      <footer className="wp-modal-footer">{match&&<button className="wp-text-button wp-danger" onClick={()=>setModal('restart')}>New match · 重新設定</button>}<Action onClick={closeModal}>DONE <Check/></Action></footer>
    </Modal>}
    {modal==='help'&&<Modal title="HOW TO PLAY · 遊戲說明" onClose={closeModal} wide>
      <div className="wp-help-steps"><article><b>1</b><h3>CHOOSE A TEAM</h3><p>The teacher picks who kicks next. Every team plays once each round.</p><small lang="zh-Hant">教師自由選組，每組每輪踢一次。</small></article><article><b>2</b><h3>ROLL & REVEAL</h3><p>Roll for 1–6 points, or reveal a surprise power-up.</p><small lang="zh-Hant">擲出射門分數，或揭開一張道具卡。</small></article><article><b>3</b><h3>PICK YOUR SPOT</h3><p>Tap one of the four goal zones. Score a goal to win the points!</p><small lang="zh-Hant">點球門 1–4 區射門，進球才加分。</small></article></div>
      <div className="wp-help-cards">{POWER_IDS.map(id=><article key={id}><PowerCardArt cardId={id}/><strong>{CARDS[id]?.name}</strong><p>{id==='win10'?'A goal wins 10 points.':id==='win5'?'A goal wins 5 points.':id==='miss'?'A distracted shot earns 0.':id==='lose5'?'Lose 5 points.':'Lose 10 points.'}</p></article>)}</div><div className="wp-settings-note"><strong>Close-match rules · One final kick. Two possible champions.</strong><p>Cards, points and shot outcomes adapt to keep scores close. A catch-up shot establishes the lead before the final kick. Scores never fall below zero.</p><p lang="zh-Hant">卡牌、球值與射門結果會依戰況調整，倒數第二球用追分球建立領先，最後一球才決勝。基準權重不是整場固定機率；進度保存在這台裝置，重整後接續同一球。</p></div><footer className="wp-modal-footer"><Action onClick={closeModal}>GOT IT! <Check/></Action></footer>
    </Modal>}
    {(modal==='exit'||modal==='restart')&&<Modal title={modal==='exit'?'LEAVE THE PITCH?':'START A NEW MATCH?'} onClose={closeModal}>
      <p>{modal==='exit'?'Your match stays saved on this device. Return anytime to keep playing.':'Choose teams and kits for a new game. Starting the new match will replace this device’s current match.'}</p><p lang="zh-Hant">{modal==='exit'?'同裝置保留進度，下次開啟可接續。':'重新選組與球衣；按「START MATCH」才會取代目前場次。'}</p>{storageWarning&&<p className="wp-warning-copy">進度儲存失敗，離開可能遺失本場進度。請先下載備份。</p>}<footer className="wp-modal-footer"><Action secondary onClick={closeModal}>KEEP PLAYING</Action><Action onClick={modal==='exit'?leaveGame:setupAgain}>{modal==='exit'?'LEAVE':'NEW MATCH'}</Action></footer>
    </Modal>}
  </main>;
}
