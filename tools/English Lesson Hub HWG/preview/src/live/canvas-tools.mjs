// Pure helpers for slide shapes, hand drawing, copy／paste and layer order.
// Geometry works in canvas pixels (1280×720); objects store percent boxes.
import { CANVAS_HEIGHT as H, CANVAS_WIDTH as W, clamp } from './slide-canvas.mjs';
import { videoSource } from './video.mjs';

export const CLIPBOARD_KEY = 'lh-canvas-clipboard-v1';
export const CLIPBOARD_MARKER = 'Lesson Hub 畫布物件';
export const STROKE_WIDTHS = [2, 4, 6, 10, 14, 20, 30];
export const SHAPE_MENU = [
  { shape: 'triangle', label: '三角形' }, { shape: 'circle', label: '圓形' }, { shape: 'square', label: '正方形' },
  { shape: 'line', label: '直線' }, { shape: 'arrow', label: '箭頭' }, { shape: 'draw', label: '手繪線條' },
  { shape: 'cross', label: '✗ 錯' }, { shape: 'ring', label: '○ 對' }, { shape: 'check', label: '✓ 勾' },
];
const MARK_COLORS = { cross: '#e03131', ring: '#2f9e44', check: '#2f9e44' };
const round = (v, digits = 2) => Math.round(v * 10 ** digits) / 10 ** digits;

export function boxPixels(element) {
  return { left: element.x / 100 * W, top: element.y / 100 * H, width: element.w / 100 * W, height: element.h / 100 * H };
}
// Endpoints of a line／arrow in canvas pixels, including any rotation set in the settings panel.
export function lineEnds(element) {
  const b = boxPixels(element), cx = b.left + b.width / 2, cy = b.top + b.height / 2, a = (element.rotation || 0) * Math.PI / 180;
  return element.points.map(([px, py]) => {
    const x = b.left + px / 1000 * b.width - cx, y = b.top + py / 1000 * b.height - cy;
    return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)];
  });
}
// Box that fits points (canvas pixels) plus padding; points stored as 0–1000 inside it.
export function pointsGeometry(points, pad) {
  const pts = points.map(([x, y]) => [clamp(x, 0, W), clamp(y, 0, H)]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  let left = Math.min(...xs) - pad, right = Math.max(...xs) + pad, top = Math.min(...ys) - pad, bottom = Math.max(...ys) + pad;
  left = clamp(left, 0, W - 13); right = clamp(Math.max(right, left + 13), 13, W); top = clamp(top, 0, H - 8); bottom = clamp(Math.max(bottom, top + 8), 8, H);
  const width = right - left, height = bottom - top;
  return {
    x: round(left / W * 100), y: round(top / H * 100), w: round(Math.min(width / W * 100, 100 - round(left / W * 100))), h: round(Math.min(height / H * 100, 100 - round(top / H * 100))), rotation: 0,
    points: pts.map(([x, y]) => [clamp(Math.round((x - left) / width * 1000), 0, 1000), clamp(Math.round((y - top) / height * 1000), 0, 1000)]),
  };
}
export const linePad = (strokeWidth, arrow) => strokeWidth * 1.5 + (arrow ? strokeWidth * 3 + 16 : 6);
export function lineGeometry(a, b, strokeWidth, arrow = false) { return pointsGeometry([a, b], linePad(strokeWidth, arrow)); }
// Hand drawing: drop points closer than 2 px and keep at most 2000.
export function strokeGeometry(points, strokeWidth) {
  const kept = [];
  for (const p of points) { const last = kept.at(-1); if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= 2) kept.push(p); }
  if (kept.length === 1) kept.push([kept[0][0] + 1, kept[0][1] + 1]);
  const step = Math.ceil(kept.length / 2000), thin = kept.filter((_, i) => i % step === 0 || i === kept.length - 1);
  return pointsGeometry(thin, strokeWidth / 2 + 4);
}
export function shapeElement(id, shape, order, accent = '#9b369e') {
  const base = { id, kind: 'shape', shape, z: order, stroke: MARK_COLORS[shape] || accent, strokeWidth: MARK_COLORS[shape] ? 16 : 6 };
  if (shape === 'line' || shape === 'arrow') return { ...base, ...lineGeometry([400, 360], [880, 360], base.strokeWidth, shape === 'arrow') };
  const side = MARK_COLORS[shape] ? 180 : 230, left = (W - side) / 2, top = (H - side) / 2;
  return { ...base, x: round(left / W * 100), y: round(top / H * 100), w: round(side / W * 100), h: round(side / H * 100) };
}
export function drawnElement(id, points, order, stroke, strokeWidth) {
  return { id, kind: 'shape', shape: 'draw', z: order, stroke, strokeWidth, ...strokeGeometry(points, strokeWidth) };
}

// Copy／paste. The clipboard keeps the object and its media record, so it can be pasted on any page or course.
export function clipFor(element, block) {
  const { locked, ...copy } = JSON.parse(JSON.stringify(element));
  const asset = element.assetId && (block.media || []).find(a => a.id === element.assetId);
  return { version: 1, element: copy, media: asset ? [JSON.parse(JSON.stringify(asset))] : [], at: Date.now() };
}
export function readClip(text) {
  try { const clip = JSON.parse(text); return clip?.version === 1 && clip.element?.kind ? clip : null; } catch { return null; }
}
const isVideo = e => e.kind === 'video' || (e.kind === 'embed' && !!videoSource(e.url));
// Returns { elements, media, extra, id } or { needsVideoReplace: true }; throws Error with a teacher-facing message.
export function pasteClip({ canvas, block, clip, asStem = false, replace = false, newId }) {
  const element = clip.element, elements = canvas.elements;
  if (elements.length >= 60) throw new Error('每張畫布最多 60 個物件。');
  if (asStem && element.kind === 'shape') throw new Error('題目的學生題幹不能放圖形。');
  let media = block.media || [];
  if (element.assetId && !media.some(a => a.id === element.assetId)) {
    const asset = clip.media?.find(a => a.id === element.assetId);
    if (!asset) throw new Error('找不到這個物件的素材，請回原頁重新複製。');
    if (media.length >= 12) throw new Error('這一頁已有 12 個素材，無法再貼上圖片、音檔或影片。');
    media = [...media, asset];
  }
  let kept = elements;
  if (!asStem && isVideo(element) && elements.some(isVideo)) {
    if (!replace) return { needsVideoReplace: true };
    kept = elements.filter(e => !isVideo(e));
  }
  const id = newId(), clash = kept.some(e => e.x === element.x && e.y === element.y);
  const pasted = { ...element, id, z: Math.min(100, kept.reduce((n, e) => Math.max(n, e.z + 1), 0)) };
  if (clash) { pasted.x = clamp(element.x + 3, 0, 100 - element.w); pasted.y = clamp(element.y + 3, 0, 100 - element.h); }
  const next = [...kept, pasted], extra = {};
  if (!asStem) {
    // Keep the page's classroom video in step with what stays on the canvas.
    if (block.embed && !next.some(e => e.kind === 'embed' && e.url === block.embed)) extra.embed = next.find(e => e.kind === 'embed' && videoSource(e.url))?.url || next.find(e => e.kind === 'embed')?.url || '';
    if (block.syncVideoId && !next.some(e => e.kind === 'video' && e.assetId === block.syncVideoId)) extra.syncVideoId = '';
    const embed = extra.embed ?? block.embed ?? '', sync = extra.syncVideoId ?? block.syncVideoId ?? '';
    if (element.kind === 'embed') { const video = videoSource(element.url); if (video || !videoSource(embed)) extra.embed = element.url; if (video) extra.syncVideoId = ''; }
    if (element.kind === 'video' && !sync && !videoSource(embed)) extra.syncVideoId = element.assetId;
  }
  return { elements: next, media, extra, id };
}
// Move one object to the top or bottom layer; renumber z as 0..n-1.
export function reorder(elements, id, where) {
  const sorted = [...elements].sort((a, b) => a.z - b.z), target = sorted.find(e => e.id === id);
  if (!target) return elements;
  const rest = sorted.filter(e => e.id !== id), order = where === 'top' ? [...rest, target] : [target, ...rest];
  const z = new Map(order.map((e, i) => [e.id, i]));
  return elements.map(e => ({ ...e, z: z.get(e.id) }));
}
