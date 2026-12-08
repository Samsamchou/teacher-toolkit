// Before/after comparison for rdq/RDQ-spec-video-preload-20261208.md on the local lab (port 5173), slow network via proxy.cjs.
// Usage: node compare.cjs <before|after> <outDir>
const { chromium } = require('../pw/node_modules/playwright-core');
const fs = require('node:fs'), path = require('node:path');
const [MODE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:5173', STAY = Number(process.env.STAY || 180), WATCH = Number(process.env.WATCH || 45);
const wait = ms => new Promise(r => setTimeout(r, ms)), log = [];
const say = (...a) => { const s = `[${MODE}] ` + a.join(' '); log.push(s); console.log(s); };

(async () => {
  // Upload the test clip directly (not through the slow proxy): this is 備課, done earlier.
  const up = await fetch(BASE + '/api/lab-media', { method: 'POST', headers: { 'content-type': 'video/mp4', origin: BASE }, body: fs.readFileSync(path.join(__dirname, 'leo-60s.mp4')) }).then(r => r.json());
  if (!up.id) throw new Error('upload ' + JSON.stringify(up));
  const browser = await chromium.launch({ headless: false, executablePath: process.env.LOCALAPPDATA + '/ms-playwright/chromium-1255/chrome-win64/chrome.exe',
    proxy: { server: 'http://127.0.0.1:8899', bypass: '<-loopback>' }, args: ['--disable-blink-features=AutomationControlled', '--window-position=-3000,0', '--window-size=1700,1000'], ignoreDefaultArgs: ['--enable-automation'] });
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  await page.goto(`${BASE}/lab`);
  const code = await page.evaluate(async ({ asset, mode }) => {
    const dom = await import('/src/live/domain.mjs'), pre = await import('/src/live/video-preload.mjs');
    const s = (id, extra) => Object.assign(dom.newBlock('slide', id), { title: id, text: '' }, extra);
    const intro = s('s-intro', { title: "Today: Leo's Day", text: 'Warm-up page (teacher talks here)' });
    const yt = s('s-youtube', { title: 'YouTube video', embed: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' });
    delete yt.slideCanvas;
    const site = s('s-site', { title: "Leo's Day (本站影片)", media: [{ id: asset.id, name: "Leo's Day 60s.mp4", kind: 'video', posterId: asset.posterId || null }], syncVideoId: asset.id });
    delete site.slideCanvas;
    const deck = { id: 'preload-' + mode, title: 'Preload test ' + mode, schemaVersion: 2, blocks: [intro, yt, site, s('s-end', { title: 'The end' })], rewardGame: 'basketball' };
    dom.validateDeck(deck);
    const call = (action, code, payload) => fetch('/api/live', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, code, payload }) }).then(r => r.json());
    const saved = await call('saveDeck', null, { deck }); const room = await call('create', null, { deck: saved.deck || deck });
    if (room.error) throw new Error(room.error);
    sessionStorage.setItem('hub-lab-active-room', room.code);
    if (mode === 'after') sessionStorage.setItem(pre.PLAN_STORAGE_PREFIX + room.code, JSON.stringify(pre.videoPreloadPlan(deck.blocks)));
    return room.code;
  }, { asset: up, mode: MODE });
  await page.reload(); await wait(2500);
  const ctl = async (action, extra) => {
    const r = await page.evaluate(async ({ code, action, extra }) => {
      const call = (a, c, p) => fetch('/api/live', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: a, code: c, payload: p }) }).then(r => r.json());
      const s = await call('snapshot', code); const r = await call('control', code, { action, revision: s.revision, ...(extra || {}) }); return r.error || 'ok';
    }, { code, action, extra });
    if (r !== 'ok') throw new Error(action + ' ' + r); await wait(2500);
  };
  const label = () => page.locator('.lh-stage-preload').textContent({ timeout: 500 }).catch(() => '(沒有預載標籤)');
  await ctl('start');
  for (let t = 0; t < STAY; t += 30) { say(`第 1 頁 ${t}s`, await label(), JSON.stringify(await page.evaluate(() => window.__lhPreloadBytes || null))); await wait(30000); }
  say('翻頁前', await label());
  await page.screenshot({ path: path.join(OUT, `${MODE}-1-intro-label.png`) });

  // YouTube page
  await ctl('move', { index: 1 });
  const prepare = page.getByRole('button', { name: '▶ 準備觀看／載入影片' });
  if (await prepare.count()) { say('需要按「準備觀看」'); await prepare.first().click(); }
  const play = page.getByRole('button', { name: '▶ 播放影片（學生看前方）' });
  await play.first().waitFor({ state: 'visible', timeout: 60000 });
  const readyAt = Date.now(); while (await play.first().isDisabled() && Date.now() - readyAt < 60000) await wait(200);
  await page.evaluate(() => { window.__lhYouTubeStates = []; window.__t0 = performance.now(); });
  await play.first().click();
  await wait(WATCH * 1000);
  const yt = await page.evaluate(() => {
    const ev = window.__lhYouTubeStates || [], first = ev.find(e => e[1] === 1);
    let stalls = 0, stallMs = 0, since = 0, seen = false;
    for (const [t, s] of ev) { if (s === 1) { if (since) { stallMs += t - since; since = 0; } seen = true; } if (s === 3 && seen) { stalls++; since = t; } }
    if (since) stallMs += performance.now() - since;
    return { startSec: first ? +((first[0] - window.__t0) / 1000).toFixed(1) : null, stalls, stallSec: +(stallMs / 1000).toFixed(1) };
  });
  say('YouTube', JSON.stringify(yt));
  await page.screenshot({ path: path.join(OUT, `${MODE}-2-youtube-playing.png`) });
  await page.getByRole('button', { name: '⏸ 暫停影片' }).first().click().catch(() => {}); await wait(1500);

  // 本站影片 page
  await ctl('move', { index: 2 });
  const prepare2 = page.getByRole('button', { name: '▶ 準備觀看／載入影片' });
  if (await prepare2.count()) { say('需要按「準備觀看」'); await prepare2.first().click(); }
  await page.waitForSelector('video[aria-label="教材影片"]', { timeout: 60000 });
  const src = await page.locator('video[aria-label="教材影片"]').getAttribute('src');
  say('本站影片來源', src.startsWith('blob:') ? '老師電腦上的完整副本（blob）' : src);
  await page.evaluate(() => { const v = document.querySelector('video[aria-label="教材影片"]'); window.__site = { t0: 0, playing: 0, waits: 0, waitStart: 0, waitMs: 0 };
    v.addEventListener('playing', () => { const s = window.__site; if (!s.playing) s.playing = performance.now(); if (s.waitStart) { s.waitMs += performance.now() - s.waitStart; s.waitStart = 0; } });
    v.addEventListener('waiting', () => { const s = window.__site; if (s.playing) { s.waits++; s.waitStart = performance.now(); } }); });
  const play2 = page.getByRole('button', { name: '▶ 播放影片（學生看前方）' });
  const r2 = Date.now(); while (await play2.first().isDisabled() && Date.now() - r2 < 60000) await wait(200);
  await page.evaluate(() => { window.__site.t0 = performance.now(); });
  await play2.first().click();
  await wait(WATCH * 1000);
  const site = await page.evaluate(() => { const s = window.__site, v = document.querySelector('video[aria-label="教材影片"]'); return { startSec: s.playing ? +((s.playing - s.t0) / 1000).toFixed(1) : null, stalls: s.waits, stallSec: +((s.waitMs + (s.waitStart ? performance.now() - s.waitStart : 0)) / 1000).toFixed(1), position: +v.currentTime.toFixed(1) }; });
  say('本站影片', JSON.stringify(site));
  await page.screenshot({ path: path.join(OUT, `${MODE}-3-site-video-playing.png`) });
  fs.writeFileSync(path.join(OUT, `${MODE}-result.json`), JSON.stringify({ mode: MODE, kbps: Number(process.env.KBPS || 600), stay: STAY, watch: WATCH, youtube: yt, site, log }, null, 2));
  await browser.close();
})().catch(e => { console.error('FAILED', e.stack); fs.writeFileSync(path.join(OUT, `${MODE}-failed.txt`), log.join('\n') + '\n' + e.stack); process.exit(1); });
