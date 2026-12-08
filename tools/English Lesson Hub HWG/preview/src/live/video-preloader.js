// Teacher-only background video preloading (rdq/RDQ-spec-video-preload-20261208.md).
// After 開始上課 the projector computer loads the lesson's videos one at a time, nearest page first:
// - YouTube: a hidden, muted player plays the clip at 2x so YouTube buffers it, then waits paused at the
//   clip start. When the teacher reaches that page, VideoPlayer moves this same player onto the page with
//   Element.moveBefore (keeps the iframe and its buffer; Chrome/Edge 133+).
// - 本站同步影片: downloaded whole into memory; UploadedVideo plays the local copy.
// Students never run this.
import { useSyncExternalStore } from 'react';
import { youtubeAPI } from './youtube-api.mjs';
import { assetUrl } from './media.mjs';
import { nextPreload, siteVideoMode, youtubeKey, siteKey } from './video-preload.mjs';

const WARM_RATE = 2, FIRST_PASS_SECONDS = 120, FIRST_PASS_CAP_MS = 90000, WARM_CAP_MS = 6 * 60000, CHECK_MS = 1000, RETRY_MS = 3000;
const state = { plan: [], statuses: {}, index: 0, running: false, token: 0, current: null, entries: new Map(), blobs: new Map(), held: 0, park: null, abort: null, retry: null };
const listeners = new Set();
let snap = { plan: [], statuses: {} };

function emit() { snap = { plan: state.plan, statuses: { ...state.statuses } }; listeners.forEach(fn => fn()); }
function setStatus(key, status) { if (state.statuses[key] === status) return; state.statuses[key] = status; emit(); }
const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const useVideoPreload = () => useSyncExternalStore(subscribe, () => snap, () => snap);
export const supportsYouTubePreload = () => typeof Element !== 'undefined' && typeof Element.prototype.moveBefore === 'function';

function park() {
  if (state.park?.isConnected) return state.park;
  const box = document.createElement('div');
  box.id = 'lh-video-park'; box.setAttribute('aria-hidden', 'true');
  // On screen but invisible: YouTube picks a normal quality for this size and keeps buffering.
  Object.assign(box.style, { position: 'fixed', left: '0', top: '0', width: '960px', height: '540px', opacity: '0', pointerEvents: 'none', zIndex: '-1', overflow: 'hidden' });
  document.body.append(box);
  return state.park = box;
}

// Leave the network to the video the class is watching.
function foregroundPlaying() {
  if ([...state.entries.values()].some(e => e.owner && e.playing)) return true;
  return [...document.querySelectorAll('video')].some(v => !v.paused && !v.ended && !v.closest('#lh-video-park'));
}

export function startVideoPreload(plan, index = 0) {
  if (!Array.isArray(plan) || !plan.length) return;
  const same = state.running && state.plan.length === plan.length && state.plan.every((v, i) => v.key === plan[i].key);
  if (!same) {
    stopVideoPreload();
    state.plan = plan; state.statuses = Object.fromEntries(plan.map(v => [v.key, 'waiting']));
    state.running = true; state.abort = new AbortController(); emit();
  }
  state.index = index;
  pump();
}

export function setVideoPreloadIndex(index) { state.index = index; pump(); }

export function stopVideoPreload() {
  state.running = false; state.token++; state.current = null;
  clearTimeout(state.retry); state.abort?.abort(); state.abort = null;
  for (const entry of state.entries.values()) {
    entry.finish?.('failed');
    if (entry.owner) entry.orphan = true; // still on screen: released (and destroyed) by its VideoPlayer
    else destroy(entry);
  }
  state.entries.clear();
  for (const url of state.blobs.values()) URL.revokeObjectURL(url);
  state.blobs.clear(); state.held = 0;
  state.park?.remove(); state.park = null;
  state.plan = []; state.statuses = {}; emit();
}

function destroy(entry) { try { entry.player?.destroy(); } catch { /* already gone */ } entry.wrap.remove(); }

async function pump() {
  if (!state.running || state.current) return;
  const item = nextPreload(state.plan, state.statuses, state.index);
  // Every video had its first pass: keep buffering the rest of long YouTube videos, nearest page first.
  const more = item ? null : [...state.entries.values()].filter(e => e.more && !e.owner && !e.orphan && e.apiReady)
    .sort((a, b) => order(a.item) - order(b.item))[0];
  if (!item && !more) return;
  if (foregroundPlaying()) { clearTimeout(state.retry); state.retry = setTimeout(pump, RETRY_MS); return; }
  const token = state.token, key = (item || more.item).key;
  state.current = key;
  try {
    if (more) await runWarm(more, token, 2);
    else if (item.kind === 'youtube') await warmYouTube(item, token);
    else await fetchSiteVideo(item, token);
  } catch {
    if (token === state.token && state.statuses[key] === 'loading') setStatus(key, 'failed');
  }
  if (token !== state.token) return;
  state.current = null;
  pump();
}
const order = item => (item.index >= state.index ? item.index : 10000 + item.index);

async function warmYouTube(item, token) {
  if (!supportsYouTubePreload()) { setStatus(item.key, 'unsupported'); return; }
  setStatus(item.key, 'loading');
  const YT = await youtubeAPI();
  if (token !== state.token) return;
  const wrap = document.createElement('div'), mount = document.createElement('div');
  wrap.className = 'lh-video-warm'; wrap.style.width = '100%'; wrap.style.height = '100%';
  wrap.append(mount); park().append(wrap);
  const entry = { key: item.key, item, wrap, player: null, apiReady: false, owner: null, playing: false, orphan: false, finished: false, more: false };
  state.entries.set(item.key, entry);
  const ready = new Promise((resolve, reject) => {
    entry.player = new YT.Player(mount, {
      videoId: item.id, host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%',
      playerVars: { origin: location.origin, playsinline: 1, controls: 1, autoplay: 0, mute: 1, start: item.start },
      events: {
        onReady: () => { entry.apiReady = true; resolve(); },
        onError: e => { if (entry.owner) entry.owner.onError?.(e); else if (entry.finish) entry.finish('failed'); else reject(e); },
        onAutoplayBlocked: () => { if (entry.owner) entry.owner.onAutoplayBlocked?.(); },
        onStateChange: e => {
          entry.playing = e.data === YT.PlayerState.PLAYING;
          if (entry.owner) entry.owner.onStateChange?.(e);
        },
      },
    });
  });
  await ready;
  if (token !== state.token) return;
  await runWarm(entry, token, 1);
}

// Pass 1 buffers the first FIRST_PASS_SECONDS of every video; pass 2 goes back for the rest of long ones.
function runWarm(entry, token, pass) {
  const { item, player } = entry, YT = window.YT;
  entry.finished = false; entry.more = false;
  return new Promise(resolve => {
    let timer;
    const startedAt = Date.now();
    entry.finish = status => {
      if (entry.finished) return;
      entry.finished = true; clearInterval(timer);
      if (!entry.owner) {
        try { player.pauseVideo(); player.setPlaybackRate(1); player.seekTo(item.start, true); } catch { /* player gone */ }
      }
      if (token === state.token && (pass === 1 || status === 'failed' || entry.owner)) setStatus(item.key, entry.owner ? 'adopted' : status);
      resolve();
    };
    if (entry.owner) { entry.finish('ready'); return; }
    try {
      player.mute();
      if (pass === 2) { const length = player.getDuration(); player.seekTo(Math.max(item.start, player.getVideoLoadedFraction() * length - 5), true); }
      player.setPlaybackRate(WARM_RATE); player.playVideo();
    } catch { entry.finish('failed'); return; }
    timer = setInterval(() => {
      if (token !== state.token) { entry.finish('failed'); return; }
      if (entry.owner || entry.finished) return;
      if (foregroundPlaying()) { if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo(); return; }
      if (player.getPlayerState() !== YT.PlayerState.PLAYING) { player.setPlaybackRate(WARM_RATE); player.playVideo(); }
      const length = player.getDuration();
      if (!length) return;
      const end = Math.min(item.end ?? length, length), target = pass === 1 ? Math.min(end, item.start + FIRST_PASS_SECONDS) : end;
      const loadedTo = player.getVideoLoadedFraction() * length, at = player.getCurrentTime();
      // Stop before the end: an ENDED player would restart from scratch.
      if (loadedTo >= target - 0.5 || at >= end - 2) { entry.more = pass === 1 && loadedTo < end - 1 && at < end - 2; entry.finish('ready'); }
      // Slow network: give each video a fair first turn, then come back for the rest.
      else if (pass === 1 && Date.now() - startedAt > FIRST_PASS_CAP_MS) { entry.more = true; entry.finish('partial'); }
      else if (Date.now() - startedAt > WARM_CAP_MS) entry.finish('ready');
    }, CHECK_MS);
  });
}

async function fetchSiteVideo(item, token) {
  setStatus(item.key, 'loading');
  const url = await assetUrl(item.assetId);
  if (token !== state.token) return;
  if (!url) throw new Error('missing');
  if (url.startsWith('blob:')) { URL.revokeObjectURL(url); setStatus(item.key, 'ready'); return; } // already on this computer
  const response = await fetch(url, { signal: state.abort?.signal, credentials: 'omit' });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  const bytes = Number(response.headers.get('content-length')) || item.bytes || 0;
  if (siteVideoMode(bytes, state.held, navigator.deviceMemory) === 'skip') {
    response.body.cancel().catch(() => {});
    setStatus(item.key, 'skip'); return;
  }
  const chunks = [];
  let received = 0, body = response.body, retries = 0;
  for (;;) {
    try {
      const reader = body.getReader();
      for (;;) {
        // Pause the download while the class watches another video.
        while (foregroundPlaying() && token === state.token) await new Promise(r => setTimeout(r, RETRY_MS));
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (import.meta.env.DEV) window.__lhPreloadBytes = { key: item.key, received, bytes, retries };
      }
      if (!bytes || received >= bytes) break;
      throw new Error('short read');
    } catch (failure) {
      // Classroom Wi-Fi drops connections: ask only for the missing part, a few times.
      if (token !== state.token || state.abort?.signal.aborted || ++retries > 3 || !bytes) throw failure;
      await new Promise(r => setTimeout(r, RETRY_MS));
      const rest = await fetch(url, { signal: state.abort?.signal, credentials: 'omit', headers: { Range: `bytes=${received}-` } });
      if (rest.status !== 206 || !rest.body) throw failure;
      body = rest.body;
    }
  }
  if (token !== state.token) return;
  const blob = new Blob(chunks, { type: response.headers.get('content-type') || 'video/mp4' });
  state.held += blob.size;
  state.blobs.set(item.assetId, URL.createObjectURL(blob));
  setStatus(item.key, 'ready');
}

/** Local copy of a 本站同步影片, once downloaded (teacher computer only). */
export function preloadedSiteVideo(assetId) {
  return state.statuses[siteKey(assetId)] === 'ready' ? state.blobs.get(assetId) || '' : '';
}

/** Hand the warmed YouTube player to the page's VideoPlayer, moving it (iframe and buffer) into host. */
export function adoptWarmPlayer(videoId, start, host, owner) {
  const entry = state.entries.get(youtubeKey(videoId, start));
  if (!entry || entry.owner || !entry.apiReady || entry.orphan || !host?.isConnected || typeof host.moveBefore !== 'function') return null;
  try { host.moveBefore(entry.wrap, null); } catch { return null; }
  entry.wrap.style.height = '360px'; // same size as a player made on the page
  entry.owner = owner;
  entry.finish?.('ready');
  const player = entry.player;
  try { player.pauseVideo(); player.setPlaybackRate(1); player.seekTo(start || 0, true); player.unMute(); } catch { /* reported by the owner's error handler */ }
  setStatus(entry.key, 'adopted');
  return entry;
}

/** Called before the page's VideoPlayer leaves the screen: park the player for the next visit. */
export function releaseWarmPlayer(entry) {
  if (!entry) return;
  entry.owner = null; entry.playing = false;
  if (entry.orphan || !state.running || state.entries.get(entry.key) !== entry) { destroy(entry); return; }
  try { entry.player.pauseVideo(); entry.player.mute(); } catch { /* player gone */ }
  entry.wrap.style.height = '100%';
  try { park().moveBefore(entry.wrap, null); } catch { destroy(entry); state.entries.delete(entry.key); setStatus(entry.key, 'failed'); return; }
  setStatus(entry.key, 'ready');
  pump();
}
