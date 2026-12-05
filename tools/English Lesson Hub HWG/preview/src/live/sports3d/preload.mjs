// Starts downloading a 3D single-player game in the background as soon as the student is in a lesson or an
// assignment whose game has a 3D version, so the first turn does not wait. Small on purpose: three.js and the
// game itself are in a separate download that is fetched once.
import {isSlowDevice,onSlowDevice} from './perf-guard.mjs';
export {onSlowDevice};
// A device that drew the 3D shows too slowly (perf-guard.mjs) uses the 2D games for 7 days; ?3d=1 resets it.
const LOADERS={worldpup:()=>import('./soccer-host.js'),bowling:()=>import('./bowling-host.js'),basketball:()=>import('./basket-host.js'),baseball:()=>import('./baseball-host.js')};
const HOSTS={worldpup:'getSoccerHost',bowling:'getBowlingHost',basketball:'getBasketHost',baseball:'getBaseballHost'};
const started=new Map(),ready=new Set(),modules=new Map();

export const has3D=game=>Object.hasOwn(LOADERS,game);
export function canUse3D(){
  // ?no3d=1 in the address forces the original 2D games (for checking, or for a device that struggles).
  try{if(typeof window==='undefined'||window.__lh3dOff||new URLSearchParams(location.search).has('no3d')||isSlowDevice())return false;return !!document.createElement('canvas').getContext('webgl2');}catch{return false;}
}
export const is3DReady=game=>ready.has(game)&&!isSlowDevice();
/** Resolves true once the game's 3D pitch is built and warmed, false if this device cannot use it. Safe to call often. */
export function preload3D(game,options={}){
  if(!has3D(game)||!canUse3D())return Promise.resolve(false);
  if(!started.has(game)){
    started.set(game,LOADERS[game]().then(module=>{modules.set(game,module);return module.prepare(options);}).then(()=>{ready.add(game);return true;})
      .catch(error=>{console.warn('3D game could not be prepared; the 2D game is used.',error);return false;}));
  }
  return started.get(game).then(ok=>ok&&!isSlowDevice());
}
/**
 * Lets the 3D sound start: call it inside the tap that starts a turn (Safari only allows sound after a tap, and only
 * while that tap is being handled, so this must not wait for anything). Does nothing until the game is ready.
 */
export function unlock3D(game,{muted=false,volume=.65}={}){
  const module=modules.get(game);if(!module)return;
  const audio=module[HOSTS[game]]?.().audio;if(!audio)return;
  audio.unlock().then(ok=>{if(ok){audio.configure({muted,volume:Math.min(1,volume*1.3)});audio.load();}}).catch(()=>{});
}
