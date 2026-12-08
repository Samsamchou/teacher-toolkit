// Teacher-only video preloading plan (rdq/RDQ-spec-video-preload-20261208.md).
// Pure helpers: which videos a lesson shows, page by page, and which one to load next.
import { videoSource } from './video.mjs';
import { canvasFor } from './slide-canvas.mjs';

export const PLAN_STORAGE_PREFIX = 'hub-lab-video-plan:';
// Site videos are downloaded whole into the teacher computer's memory, up to these limits.
export const SITE_VIDEO_FULL_LIMIT = 200 * 1024 * 1024;
export const SITE_VIDEO_TOTAL_LIMIT = 400 * 1024 * 1024;

export const youtubeKey = (id, start = 0) => `yt:${id}@${start || 0}`;
export const siteKey = (assetId) => `site:${assetId}`;

function youtubeItem(url, trim, index) {
  const source = videoSource(url);
  if (source?.provider !== 'youtube') return null;
  const start = trim?.start || 0;
  return { key: youtubeKey(source.id, start), kind: 'youtube', id: source.id, start, end: trim?.end ?? null, index };
}

/** Every YouTube clip and every 本站同步影片 the teacher can show, in page order, once each. */
export function videoPreloadPlan(blocks = []) {
  const items = [], seen = new Set();
  const add = (item) => { if (item && !seen.has(item.key)) { seen.add(item.key); items.push(item); } };
  // Rooms leave hidden pages out, so page numbers count visible pages only.
  blocks.filter(block => block && !block.hidden).forEach((block, index) => {
    if (block.type === 'slide') {
      let elements = [];
      try { elements = canvasFor(block).elements || []; } catch { elements = []; }
      for (const e of elements) if (e.kind === 'embed') add(youtubeItem(e.url, e.trim, index));
      if (block.embed && !elements.some(e => e.kind === 'embed' && videoSource(e.url)?.id === videoSource(block.embed)?.id)) add(youtubeItem(block.embed, undefined, index));
      const asset = block.syncVideoId && block.media?.find(a => a.id === block.syncVideoId && a.kind === 'video');
      if (asset) add({ key: siteKey(asset.id), kind: 'site', assetId: asset.id, name: asset.name || '本站影片', bytes: Number(asset.bytes || asset.size) || 0, index });
    } else {
      for (const e of block.questionCanvas?.elements || []) if (e.kind === 'embed') add(youtubeItem(e.url, e.trim, index));
    }
  });
  return items;
}

/** The nearest upcoming video first (this page, then later pages), earlier pages last. */
export function preloadOrder(plan, currentIndex = 0) {
  const here = Math.max(0, currentIndex || 0);
  return [...plan.filter(v => v.index >= here), ...plan.filter(v => v.index < here)];
}

/** Next item to load: skips finished, failed and adopted items. */
export function nextPreload(plan, statuses, currentIndex = 0) {
  return preloadOrder(plan, currentIndex).find(v => !statuses[v.key] || statuses[v.key] === 'waiting') || null;
}

/** Download a site video whole, or leave it to load on its page (too big, or a low-memory computer). */
export function siteVideoMode(bytes, alreadyHeld = 0, deviceMemoryGb) {
  if (deviceMemoryGb !== undefined && deviceMemoryGb > 0 && deviceMemoryGb < 4) return 'skip';
  if (bytes > SITE_VIDEO_FULL_LIMIT) return 'skip';
  if (alreadyHeld + bytes > SITE_VIDEO_TOTAL_LIMIT) return 'skip';
  return 'full';
}

/** Label text for the teacher's top bar, e.g. 🎬 影片預載 1／2 已就緒. */
export function preloadLabel(plan, statuses) {
  if (!plan.length) return '';
  const count = (...names) => plan.filter(v => names.includes(statuses[v.key])).length;
  const done = count('ready', 'partial', 'adopted'), failed = count('failed'), skipped = count('skip'), unsupported = count('unsupported');
  const notes = [failed && `${failed} 支無法預載`, skipped && `${skipped} 支太大，翻到時才載入`, unsupported && 'YouTube 預載需用 Chrome 或 Edge'].filter(Boolean);
  return `🎬 影片預載 ${done}／${plan.length} 已就緒${notes.length ? `（${notes.join('；')}）` : ''}`;
}

/** 備課 hint (suggestion ②): own videos are steadier as uploaded MP4 than as YouTube links. */
export const OWN_VIDEO_HINT = '自己做的影片，建議改用「加入影片」上傳 MP4（100 MB 以內；太大可先轉成 720p），再選為本站同步影片：開始上課後會整支先下載到老師電腦，教室網路慢也不卡。YouTube 只能先緩衝一段。';
