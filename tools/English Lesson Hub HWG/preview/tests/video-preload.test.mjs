// 2026-12-08 teacher-only video preloading (rdq/RDQ-spec-video-preload-20261208.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { videoPreloadPlan, preloadOrder, nextPreload, siteVideoMode, preloadLabel, youtubeKey } from '../src/live/video-preload.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const yt = id => `https://www.youtube.com/watch?v=${id}`;
const slide = (id, extra) => ({ id, type: 'slide', title: id, media: [], ...extra });
const leo = { id: 'cloud-leo', kind: 'video', name: "Leo's Day.mp4" };
const deck = [
  slide('intro'),
  slide('song', { embed: yt('aaaaaaaaaaa') }),
  { id: 'q1', type: 'choice', title: 'q', options: ['a', 'b'], answer: [0] },
  slide('hidden', { hidden: true, embed: yt('hhhhhhhhhhh') }),
  slide('leo', { media: [leo], syncVideoId: 'cloud-leo' }),
  slide('clip', { slideCanvas: { version: 1, elements: [{ id: 'e1', kind: 'embed', url: yt('bbbbbbbbbbb'), trim: { start: 30, end: 60 }, x: 0, y: 0, w: 50, h: 50, z: 0 }] } }),
  slide('again', { embed: yt('aaaaaaaaaaa') }),
];

test('plan lists each lesson video once, in page order, counting only pages the room shows', () => {
  const plan = videoPreloadPlan(deck);
  assert.deepEqual(plan.map(v => [v.key, v.index]), [
    [youtubeKey('aaaaaaaaaaa', 0), 1], ['site:cloud-leo', 3], [youtubeKey('bbbbbbbbbbb', 30), 4],
  ]);
  assert.equal(plan.find(v => v.kind === 'youtube' && v.start === 30).end, 60, 'trimmed clips warm from the clip start');
});

test('nearest upcoming video loads first, earlier pages last', () => {
  const plan = videoPreloadPlan(deck);
  assert.deepEqual(preloadOrder(plan, 2).map(v => v.index), [3, 4, 1]);
  const statuses = { [plan[1].key]: 'ready' };
  assert.equal(nextPreload(plan, statuses, 2).index, 4);
  assert.equal(nextPreload(plan, Object.fromEntries(plan.map(v => [v.key, 'ready'])), 0), null);
});

test('very big site videos or low-memory computers skip the whole download', () => {
  assert.equal(siteVideoMode(40e6, 0, 8), 'full');
  assert.equal(siteVideoMode(250 * 1024 * 1024, 0, 8), 'skip');
  assert.equal(siteVideoMode(90 * 1024 * 1024, 350 * 1024 * 1024, 8), 'skip');
  assert.equal(siteVideoMode(40e6, 0, 2), 'skip');
  assert.equal(siteVideoMode(40e6, 0, undefined), 'full');
});

test('teacher label counts ready videos', () => {
  const plan = videoPreloadPlan(deck);
  assert.equal(preloadLabel(plan, { [plan[0].key]: 'ready', [plan[1].key]: 'loading' }), '🎬 影片預載 1／3 已就緒');
  assert.match(preloadLabel(plan, { [plan[0].key]: 'failed' }), /1 支無法預載/);
  assert.equal(preloadLabel([], {}), '');
});

test('only the teacher classroom preloads; players reuse warmed videos', () => {
  const app = read('../src/live/LiveApp.jsx'), player = read('../src/live/VideoPlayer.jsx'), uploaded = read('../src/live/UploadedVideo.jsx'), loader = read('../src/live/video-preloader.js');
  assert.match(app, /sessionStorage\.setItem\(PLAN_STORAGE_PREFIX \+ active\.code, JSON\.stringify\(videoPreloadPlan\(deck\.blocks\)\)\)/);
  assert.match(app, /const preloadRunning = room\.teacher && preloadPlan\.length > 0 && !\['lobby', 'complete'\]\.includes\(room\.phase\)/);
  assert.match(app, /className="lh-stage-preload"/);
  assert.match(player, /useLayoutEffect\(\(\)=>\{\s*if\(!enabled/, 'warmed player is parked before React removes the page');
  assert.match(player, /adoptWarmPlayer\(source\.id,trim\?\.start\|\|0,host\.current,handlers\)/);
  assert.match(player, /if\(adopted\.current\)\{p\.pauseVideo\(\);p\.seekTo/, 'never cueVideoById a warmed buffer away');
  assert.match(uploaded, /preloadedSiteVideo\(asset\.id\)/);
  assert.match(loader, /host\.moveBefore\(entry\.wrap, null\)/);
  assert.match(loader, /playerVars: \{[^}]*mute: 1/, 'background warm-up is silent');
  assert.match(loader, /headers: \{ Range: `bytes=\$\{received\}-` \}/, 'a dropped download resumes from where it stopped');
  assert.match(loader, /FIRST_PASS_CAP_MS/, 'a slow YouTube warm-up never blocks the next video');
});
