import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FONT_PRESETS, MAX_TEXT_SIZE, SHAPE_KINDS, canvasFor, slideToQuestion, validateCanvas } from '../src/live/slide-canvas.mjs';
import { clipFor, drawnElement, lineEnds, lineGeometry, pasteClip, readClip, reorder, SHAPE_MENU, shapeElement } from '../src/live/canvas-tools.mjs';

const canvas = elements => ({ version: 1, theme: 'lavender', elements });
const ok = (elements, media = []) => validateCanvas(canvas(elements), media, () => {});
const bad = (elements, pattern) => assert.throws(() => ok(elements), pattern);
let n = 0;
const newId = () => `p${++n}`;

test('font menu adds 96 and 120 px; server limit is 120', () => {
  assert.deepEqual(FONT_PRESETS.map(p => p.teacher), [40, 48, 64, 80, 96, 120]);
  assert.equal(MAX_TEXT_SIZE, 120);
  ok([{ id: 't1', kind: 'text', x: 0, y: 0, w: 50, h: 30, z: 0, size: 120, runs: [{ text: 'Big', size: 96 }] }]);
  bad([{ id: 't1', kind: 'text', x: 0, y: 0, w: 50, h: 30, z: 0, size: 130, runs: [] }], /文字格式/);
  // Old slides still map onto the original four sizes.
  const old = canvasFor({ type: 'slide', id: 's', title: 'T', text: 'hi', fontSize: 110, media: [] });
  assert.equal(old.elements.find(e => e.id === 'legacy-body').size, 80);
});

test('every shape in the menu is valid and stays inside the canvas', () => {
  assert.deepEqual(SHAPE_MENU.map(m => m.shape).sort(), [...SHAPE_KINDS].sort());
  const elements = SHAPE_MENU.filter(m => m.shape !== 'draw').map((m, i) => shapeElement(`s${i}`, m.shape, i));
  elements.push(drawnElement('d1', [[100, 100], [101, 100], [200, 300], [400, 120]], 9, '#e03131', 6));
  ok(elements);
  for (const e of elements) assert.ok(e.x >= 0 && e.y >= 0 && e.x + e.w <= 100.001 && e.y + e.h <= 100.001, e.shape);
  assert.equal(elements.find(e => e.shape === 'cross').stroke, '#e03131');
  assert.equal(elements.find(e => e.shape === 'ring').stroke, '#2f9e44');
  assert.equal(elements.find(e => e.shape === 'draw').points.length, 3); // 1 px jitter dropped
});

test('shape validation rejects bad colours, widths, fills and points', () => {
  const square = shapeElement('a', 'square', 0);
  bad([{ ...square, stroke: 'red' }], /圖形格式/);
  bad([{ ...square, strokeWidth: 80 }], /圖形格式/);
  bad([{ ...square, shape: 'star' }], /圖形格式/);
  bad([{ ...shapeElement('l', 'line', 0), fill: '#ffffff' }], /填滿/);
  bad([{ ...shapeElement('l', 'line', 0), points: [[0, 0]] }], /座標/);
  bad([{ ...shapeElement('l', 'arrow', 0), points: [[0, 0], [500.5, 10]] }], /座標/);
  bad([{ ...square, points: [[0, 0], [1, 1]] }], /圖形格式/);
  ok([{ ...square, fill: '#fff3bf' }]);
});

test('dragging a line end keeps the other end in place', () => {
  const line = shapeElement('l', 'arrow', 0), [a, b] = lineEnds(line);
  const moved = { ...line, ...lineGeometry(a, [b[0] - 200, b[1] + 250], line.strokeWidth, true) };
  const [a2, b2] = lineEnds(moved);
  assert.ok(Math.hypot(a2[0] - a[0], a2[1] - a[1]) < 2);
  assert.ok(Math.hypot(b2[0] - (b[0] - 200), b2[1] - (b[1] + 250)) < 2);
  ok([moved]);
  // A rotated line keeps its on-screen ends when re-measured.
  const rotated = { ...line, rotation: 90 }, ends = lineEnds(rotated);
  assert.ok(Math.abs(ends[0][0] - ends[1][0]) < 1);
});

test('copy and paste carries the media record across pages and courses', () => {
  const image = { id: 'cloud-img1', kind: 'image', name: 'koala.jpg' };
  const from = { id: 'b1', type: 'slide', media: [image], embed: '', syncVideoId: '' };
  const element = { id: 'i1', kind: 'image', assetId: image.id, x: 30, y: 20, w: 40, h: 50, z: 2, locked: true };
  const clip = readClip(JSON.stringify(clipFor(element, from)));
  assert.equal(clip.element.locked, undefined);
  const target = { id: 'b2', type: 'slide', media: [], embed: '', syncVideoId: '' };
  const pasted = pasteClip({ canvas: canvas([]), block: target, clip, newId });
  assert.deepEqual(pasted.media, [image]);
  assert.equal(pasted.elements[0].x, 30); assert.equal(pasted.elements[0].y, 20);
  ok(pasted.elements, pasted.media);
  // Same page: offset so the copy is visible.
  const again = pasteClip({ canvas: canvas([element]), block: from, clip, newId });
  assert.equal(again.media, from.media);
  assert.equal(again.elements.at(-1).x, 33);
  // Full page of media.
  const fullPage = { ...target, media: Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, kind: 'image' })) };
  assert.throws(() => pasteClip({ canvas: canvas([]), block: fullPage, clip, newId }), /12 個素材/);
  assert.throws(() => pasteClip({ canvas: canvas([]), block: target, clip: { ...clip, element: shapeElement('s', 'circle', 0) }, asStem: true, newId }), /學生題幹/);
  assert.equal(readClip('not json'), null);
});

test('pasting a second video asks before replacing and keeps classroom video fields in step', () => {
  const yt = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', old = 'https://www.youtube.com/watch?v=aaaaaaaaaaa';
  const block = { id: 'b', type: 'slide', media: [], embed: old, syncVideoId: '' };
  const existing = { id: 'e1', kind: 'embed', url: old, x: 10, y: 20, w: 80, h: 70, z: 0 };
  const clip = clipFor({ id: 'v', kind: 'embed', url: yt, x: 10, y: 20, w: 80, h: 70, z: 0 }, block);
  assert.deepEqual(pasteClip({ canvas: canvas([existing]), block, clip, newId }), { needsVideoReplace: true });
  const replaced = pasteClip({ canvas: canvas([existing]), block, clip, replace: true, newId });
  assert.equal(replaced.elements.length, 1);
  assert.equal(replaced.extra.embed, yt);
  const video = { id: 'cloud-v', kind: 'video', name: 'leo.mp4' };
  const fromVideo = clipFor({ id: 'u', kind: 'video', assetId: video.id, x: 5, y: 5, w: 60, h: 60, z: 0 }, { media: [video] });
  const empty = pasteClip({ canvas: canvas([]), block: { id: 'c', type: 'slide', media: [], embed: '', syncVideoId: '' }, clip: fromVideo, newId });
  assert.equal(empty.extra.syncVideoId, video.id);
});

test('layer order moves one object to the top or bottom', () => {
  const els = [{ id: 'a', z: 0 }, { id: 'b', z: 1 }, { id: 'c', z: 2 }];
  assert.deepEqual(reorder(els, 'a', 'top').map(e => e.z), [2, 0, 1]);
  assert.deepEqual(reorder(els, 'c', 'bottom').map(e => e.z), [1, 2, 0]);
});

test('slide-to-question drops shapes; editor wiring present', () => {
  const block = { id: 's', type: 'slide', title: 'T', media: [], slideCanvas: canvas([shapeElement('x', 'cross', 0), { id: 't', kind: 'text', x: 0, y: 0, w: 50, h: 20, z: 1, size: 48, runs: [{ text: 'Hi' }] }]) };
  const q = slideToQuestion(block, { id: 'q', type: 'choice', options: [], answer: [] });
  assert.deepEqual(q.questionCanvas.elements.map(e => e.kind), ['text']);
  const editor = readFileSync(new URL('../src/live/SlideCanvas.jsx', import.meta.url), 'utf8');
  for (const s of ['◇ 新增圖形', 'onContextMenu', '📋 複製物件', '📥 貼上', '移到最上層', 'DrawLayer', 'sc-endpoint']) assert.ok(editor.includes(s), s);
  const generated = readFileSync(new URL('../functions/generated/slide-canvas.mjs', import.meta.url), 'utf8');
  assert.ok(generated.includes("'shape'") && generated.includes('MAX_TEXT_SIZE = 120'), 'functions copy synced');
});
