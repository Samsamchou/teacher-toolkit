// s05 — Chorus 2（全曲 94.5–116.5 s；本地秒 t＝全曲秒 − 94.5）情境 3：兩個月的暑假，大家在不同地方，但還是連在一起
//   #19 94.8 → 結業式傍晚的校門口，大家揮手說 See you｜96.7 夕陽變成夜色，7 顆光點連起來
//   #20 98.55 → 校門口排排站拍合照 → 閃光 → 變成一張拍立得
//   #21 100.45（副歌第 7 次） → 月曆翻到 JULY；夜晚小鎮，每個同學的家亮起一顆光點（10）
//   #22 102.9（副歌第 8 次） → 光點旁冒出小畫面：海邊、阿嬤家、安親班；多 2 顆家人的光點（12）
//   #23 105.4 → 四格：海邊白天、山上傍晚、阿嬤家晚上、越南外婆家
//   #24 108.2 → 地圖拉遠，看得到台灣和越南，光點連成一張網（14）
//   #25 110.38（副歌第 9 次） → 明信片和訊息沿著線飛；月曆翻到 AUGUST（16）
//   #26 112.9（副歌第 10 次） → 光點全部飛回學校 → 開學日早上校門口，Kai 和 Angela 跑向對方，大家都在
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, makeChar, camAt, lightRig, skyDome, setSky, tree, W, H } from '../engine/world.js';
import { town, lightNet, box, PLACES } from './sets.js';

const S0 = 94.5, DUR = 22.0, M = '../../models/';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const mix = (a, b, k) => '#' + C(a).lerp(C(b), k).getHexString();
const backOut = k => { const s = 1.70158; k = clamp(k) - 1; return k * k * ((s + 1) * k + s) + 1; };
const F = px => `800 ${px}px "Comic Relief",sans-serif`;

// ════════ 2D 小圖（四格畫面和小泡泡共用）/ little code-drawn pictures, shared by the four panels and the bubbles ════════
function kid2d(c, x, y, s, shirt, hair, { braids = false, bun = false, hat = false, wave = 1 } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  c.strokeStyle = '#3a4a6a'; c.lineWidth = 7; c.beginPath(); c.moveTo(-7, -4); c.lineTo(-7, 22); c.moveTo(7, -4); c.lineTo(7, 22); c.stroke();
  c.fillStyle = shirt; c.beginPath(); c.roundRect(-15, -42, 30, 42, 9); c.fill();
  c.strokeStyle = shirt; c.lineWidth = 8; c.beginPath(); c.moveTo(-13, -36); c.lineTo(-24, -14); c.moveTo(13, -36); c.lineTo(13 + 13 * wave, wave > 0 ? -58 : -14); c.stroke();
  c.fillStyle = '#f6cfa8'; c.beginPath(); c.arc(0, -58, 17, 0, 7); c.fill(); if (wave > 0) { c.beginPath(); c.arc(13 + 13 * wave, -62, 5.5, 0, 7); c.fill(); }
  c.fillStyle = hair; c.beginPath(); c.arc(0, -61, 17.5, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fill();
  if (braids) { c.beginPath(); c.ellipse(-17, -46, 5, 13, .2, 0, 7); c.ellipse(17, -46, 5, 13, -.2, 0, 7); c.fill(); }
  if (bun) { c.beginPath(); c.arc(0, -80, 8, 0, 7); c.fill(); }
  if (hat) { c.fillStyle = '#f0dc9a'; c.strokeStyle = '#b89a50'; c.lineWidth = 2; c.beginPath(); c.moveTo(-30, -68); c.lineTo(0, -94); c.lineTo(30, -68); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = '#3a2a2e'; c.beginPath(); c.arc(-6, -58, 2.2, 0, 7); c.arc(6, -58, 2.2, 0, 7); c.fill();
  c.strokeStyle = '#c0504a'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -54, 6, .25, Math.PI - .25); c.stroke(); c.restore();
}
const grad = (c, h, stops) => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const PIC = {
  beach(c, w, h) {
    c.fillStyle = grad(c, h, [[0, '#6cc4ff'], [.55, '#dff4ff']]); c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(w * .2, h * .2, h * .1, 0, 7); c.fill(); c.strokeStyle = '#ffd84a'; c.lineWidth = h * .014; c.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; c.beginPath(); c.moveTo(w * .2 + Math.cos(a) * h * .13, h * .2 + Math.sin(a) * h * .13); c.lineTo(w * .2 + Math.cos(a) * h * .17, h * .2 + Math.sin(a) * h * .17); c.stroke(); }
    c.fillStyle = '#2f9ad8'; c.fillRect(0, h * .48, w, h * .3); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = h * .012;
    for (let j = 0; j < 3; j++) { c.beginPath(); for (let x = 0; x <= w; x += w / 24) c.lineTo(x, h * (.54 + j * .07) + Math.sin(x / w * 18 + j * 2) * h * .012); c.stroke(); }
    c.fillStyle = '#f6dfa4'; c.beginPath(); c.moveTo(0, h * .74); c.quadraticCurveTo(w * .5, h * .66, w, h * .76); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    const ux = w * .7, uy = h * .5, r = w * .23; c.strokeStyle = '#8a6a4a'; c.lineWidth = h * .014; c.beginPath(); c.moveTo(ux, uy - r * .2); c.lineTo(ux, h * .9); c.stroke();
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#e8483e'; c.beginPath(); c.moveTo(ux, uy); c.arc(ux, uy, r, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); c.fill(); }
    kid2d(c, w * .33, h * .86, h / 300, '#3a7ad8', '#3a2a22');
  },
  mountain(c, w, h) {
    c.fillStyle = grad(c, h, [[0, '#3a3a80'], [.42, '#f07a50'], [.62, '#ffd08a']]); c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff0b0'; c.beginPath(); c.arc(w * .62, h * .6, h * .1, 0, 7); c.fill();
    const tri = (x, base, ww, hh, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - ww, base); c.lineTo(x, base - hh); c.lineTo(x + ww, base); c.fill(); };
    tri(w * .25, h * .72, w * .38, h * .42, '#7a4a84'); tri(w * .8, h * .72, w * .36, h * .36, '#86508a'); tri(w * .52, h * .76, w * .34, h * .3, '#55386e');
    c.fillStyle = '#2c2a4a'; c.beginPath(); c.moveTo(0, h * .74); c.quadraticCurveTo(w * .5, h * .68, w, h * .76); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    for (const [x, s] of [[.1, 1], [.2, .75], [.9, .9]]) { for (let k = 0; k < 3; k++) tri(w * x, h * (.8 - k * .07 * s), w * .07 * s * (1 - k * .22), h * .13 * s, '#1c3a34'); }
    tri(w * .7, h * .9, w * .13, h * .17, '#f29a3a'); tri(w * .7, h * .9, w * .035, h * .1, '#5a3020');
    kid2d(c, w * .38, h * .9, h / 300, '#4aa84a', '#4a3424');
  },
  grandma(c, w, h) {
    c.fillStyle = grad(c, h, [[0, '#101638'], [1, '#2c3270']]); c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6d8'; for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(hash(i + 50) * w, hash(i + 80) * h * .5, 1.2 + hash(i) * 1.8, 0, 7); c.fill(); }
    c.beginPath(); c.arc(w * .8, h * .18, h * .08, 0, 7); c.fill();
    c.fillStyle = '#1e2c44'; c.fillRect(0, h * .8, w, h * .2);
    c.fillStyle = '#c98a5a'; c.fillRect(w * .16, h * .5, w * .5, h * .32); c.fillStyle = '#8a3a30'; c.beginPath(); c.moveTo(w * .1, h * .52); c.lineTo(w * .2, h * .36); c.lineTo(w * .62, h * .36); c.lineTo(w * .72, h * .52); c.fill();
    c.fillStyle = '#ffd870'; c.fillRect(w * .22, h * .58, w * .13, h * .12); c.strokeStyle = '#6a4030'; c.lineWidth = 3; c.strokeRect(w * .22, h * .58, w * .13, h * .12); c.beginPath(); c.moveTo(w * .285, h * .58); c.lineTo(w * .285, h * .7); c.stroke();
    c.fillStyle = '#ffe9b0'; c.fillRect(w * .44, h * .6, w * .13, h * .22);
    kid2d(c, w * .8, h * .92, h / 300, '#a884c8', '#b8b8c0', { bun: true, wave: 0 }); kid2d(c, w * .93, h * .93, h / 330, '#e8743a', '#3a2a22');
  },
  vietnam(c, w, h) {
    c.fillStyle = grad(c, h, [[0, '#1a1640'], [1, '#4a2f66']]); c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6d8'; for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(hash(i + 150) * w, hash(i + 180) * h * .45, 1.2 + hash(i) * 1.6, 0, 7); c.fill(); }
    c.beginPath(); c.arc(w * .2, h * .17, h * .075, 0, 7); c.fill(); c.fillStyle = '#231a4a'; c.beginPath(); c.arc(w * .2 + h * .035, h * .155, h * .068, 0, 7); c.fill();
    c.fillStyle = '#1e2c3a'; c.fillRect(0, h * .82, w, h * .18);
    const palm = (x, top) => { c.strokeStyle = '#6a4a34'; c.lineWidth = w * .022; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * x, h * .84); c.quadraticCurveTo(w * (x + .04), h * .6, w * (x + .02), h * top); c.stroke();
      c.strokeStyle = '#2f8a4a'; c.lineWidth = w * .02; for (let i = 0; i < 6; i++) { const a = -Math.PI * .08 - i * Math.PI * .17; c.beginPath(); c.moveTo(w * (x + .02), h * top); c.quadraticCurveTo(w * (x + .02) + Math.cos(a) * w * .09, h * top + Math.sin(a) * h * .12, w * (x + .02) + Math.cos(a) * w * .17, h * top + Math.sin(a) * h * .06 + h * .05); c.stroke(); } };
    palm(.08, .34); palm(.84, .4);
    c.strokeStyle = '#6a4a34'; c.lineWidth = w * .016; for (const x of [.3, .44, .58]) { c.beginPath(); c.moveTo(w * x, h * .7); c.lineTo(w * x, h * .84); c.stroke(); }
    c.fillStyle = '#b8845a'; c.fillRect(w * .26, h * .52, w * .36, h * .19); c.fillStyle = '#d8b868'; c.beginPath(); c.moveTo(w * .2, h * .54); c.lineTo(w * .44, h * .34); c.lineTo(w * .68, h * .54); c.fill();
    c.fillStyle = '#ffd870'; c.fillRect(w * .31, h * .57, w * .1, h * .1); c.fillStyle = '#ffe9b0'; c.fillRect(w * .47, h * .57, w * .09, h * .14);
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#ffd24a' : '#e8483e'; c.beginPath(); c.ellipse(w * (.66 + i * .05), h * (.5 + Math.sin(i * 1.3 + 1) * .012), w * .017, h * .03, 0, 0, 7); c.fill(); }
    kid2d(c, w * .72, h * .93, h / 300, '#a884c8', '#b8b8c0', { hat: true, wave: 0 }); kid2d(c, w * .88, h * .94, h / 330, '#f2d24a', '#2a2020', { braids: true });
  },
  cls(c, w, h) {
    c.fillStyle = '#f4e8d0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9a77a'; c.fillRect(0, h * .78, w, h * .22);
    c.fillStyle = '#8a6a4e'; c.fillRect(w * .08, h * .08, w * .6, h * .42); c.fillStyle = '#2f5a44'; c.fillRect(w * .1, h * .11, w * .56, h * .36);
    c.fillStyle = '#fff'; c.font = F(Math.round(h * .2)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('A B C', w * .38, h * .3);
    c.fillStyle = '#b88a5a'; c.fillRect(w * .5, h * .68, w * .44, h * .05); c.fillRect(w * .54, h * .73, w * .03, h * .2); c.fillRect(w * .87, h * .73, w * .03, h * .2);
    c.fillStyle = '#fff'; c.strokeStyle = '#3a7ad8'; c.lineWidth = 3; c.beginPath(); c.rect(w * .6, h * .6, w * .12, h * .08); c.rect(w * .72, h * .6, w * .12, h * .08); c.fill(); c.stroke();
    kid2d(c, w * .28, h * .95, h / 300, '#e8483e', '#2a2020');
  },
};
function glow2d(c, x, y, r, col = '255,224,138', a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.2, `rgba(${col},${.95 * a})`); g.addColorStop(.5, `rgba(${col},${.3 * a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }

// ════════ 2D 地圖：台灣＋越南 / the stylised Taiwan + Vietnam map ════════
const P = (lon, lat) => [(lon - 96.5) * 51.5, (28 - lat) * 51.5];
const TW = [[121.0, 25.0], [121.6, 25.3], [122.0, 25.0], [121.85, 24.5], [121.6, 24.0], [121.4, 23.1], [120.9, 22.3], [120.85, 21.9], [120.6, 22.4], [120.2, 22.9], [120.1, 23.5], [120.4, 24.2], [120.7, 24.6]];
const VNE = [[102.2, 22.4], [103.3, 22.8], [104.8, 22.9], [105.4, 23.3], [106.7, 22.8], [108.0, 21.5], [107.0, 20.9], [106.6, 20.2], [105.9, 19.3], [105.7, 18.7], [106.5, 17.7], [107.2, 16.9], [108.2, 16.1], [108.9, 15.2], [109.3, 13.8], [109.4, 12.6], [109.2, 11.8], [108.0, 10.9], [107.1, 10.4], [106.7, 9.6], [105.5, 8.9], [104.8, 8.6], [104.9, 9.8], [104.5, 10.4]];
const VNW = [[105.1, 10.9], [106.0, 11.0], [106.4, 11.9], [107.5, 12.4], [107.6, 14.0], [107.5, 15.0], [107.2, 15.9], [106.6, 16.6], [105.6, 17.7], [105.2, 18.6], [104.0, 19.5], [104.9, 20.1], [104.4, 20.6], [103.2, 20.8], [102.2, 21.5]];
const VN = [...VNE, ...VNW];
const CHINA = [[90, 30], [124, 30], [121.9, 29.5], [120.5, 27.0], [119.6, 25.6], [118.1, 24.5], [116.7, 23.3], [114.3, 22.4], [113.5, 22.1], [111.6, 21.5], [110.4, 21.3], [109.7, 21.5], [108.0, 21.5], [106.7, 22.8], [105.4, 23.3], [104.8, 22.9], [103.3, 22.8], [102.2, 22.4], [90, 22]];
const INDO = [[90, 22], [102.2, 22.4], ...[...VNW].reverse(), [104.5, 10.4], [103.5, 10.6], [102.9, 11.7], [102.3, 12.2], [100.9, 12.6], [100, 13.5], [99.2, 11], [98.6, 8], [90, 8]];
const LUZON = [[120.6, 18.5], [122.2, 18.4], [122.4, 17], [121.6, 15.8], [121.7, 14.2], [123.9, 13.8], [124, 12.6], [121.0, 13.6], [120.6, 14.5], [120.0, 16.0], [120.4, 17.5]];
// 光點：0–11 台灣（12）、12–13 越南（＝14）、14 澎湖、15 峴港（＝16）/ dots: 12 in Taiwan, 2 in Vietnam, then 2 more
const MD = [[120.68, 24.15], [121.5, 25.03], [120.3, 22.65], [121.6, 23.98], [120.22, 23.0], [121.0, 24.8], [121.15, 22.76], [120.45, 23.48], [121.75, 24.75], [120.8, 22.0], [120.95, 23.75], [120.9, 24.45],
  [105.85, 21.0], [108.9, 13.2], [119.6, 23.57], [108.2, 16.05]].map(d => P(...d));
const ML = [[0, 11], [11, 5], [5, 1], [1, 8], [8, 3], [3, 10], [10, 0], [0, 7], [7, 4], [4, 2], [2, 9], [9, 6], [6, 3], [10, 7], [6, 10], [1, 12], [0, 12], [4, 13], [12, 13], [2, 13], [14, 7], [14, 0], [15, 12], [15, 13], [15, 9]];
const FOCUS = P(120.9, 23.7);
const arcPt = (a, b, k) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * .13; const u = 1 - k; return [u * u * a[0] + 2 * u * k * mx + k * k * b[0], u * u * a[1] + 2 * u * k * my + k * k * b[1]]; };
function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => { const q = P(...p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); }
function drawMap(c, st) {
  const zoom = st < 110.38 ? lerp(2.3, 1, ease(prog(st, 108.2, 109.4))) : st < 112.9 ? 1 : lerp(1, 2.6, ease(prog(st, 112.9, 113.6)));
  const k = clamp((zoom - 1) / 1.3), cx = lerp(FOCUS[0], 960, k), cy = lerp(FOCUS[1], 470, k);
  const bg = c.createRadialGradient(960, 500, 100, 960, 540, 1200); bg.addColorStop(0, '#16224e'); bg.addColorStop(1, '#070b20'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.save(); c.translate(cx, cy); c.scale(zoom, zoom); c.translate(-FOCUS[0], -FOCUS[1]); c.lineJoin = 'round';
  c.strokeStyle = 'rgba(120,150,220,.10)'; c.lineWidth = 1.5; for (let lon = 90; lon <= 135; lon += 5) { const a = P(lon, 32), b = P(lon, 4); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  for (let lat = 5; lat <= 30; lat += 5) { const a = P(88, lat), b = P(136, lat); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  c.fillStyle = '#18224a'; c.strokeStyle = '#2a3868'; c.lineWidth = 2; for (const pl of [CHINA, INDO, LUZON]) { poly(c, pl); c.fill(); c.stroke(); }
  { const h = P(109.7, 19.2); c.beginPath(); c.ellipse(h[0], h[1], 48, 38, -.4, 0, 7); c.fill(); c.stroke(); }
  c.fillStyle = '#2a4c86'; c.strokeStyle = '#8fd6ff'; c.lineWidth = 3; c.shadowColor = '#6fc0ff'; c.shadowBlur = 16;
  poly(c, TW); c.fill(); c.stroke(); poly(c, VN); c.fill(); c.stroke(); { const h = P(119.6, 23.57); c.beginPath(); c.arc(h[0], h[1], 5, 0, 7); c.fill(); c.stroke(); }
  c.shadowBlur = 0;
  // 光點出現時間、線長出來的時間 / when each dot appears and each line grows
  const on = i => i < 12 ? 108.2 : i < 14 ? 108.95 + (i - 12) * .15 : 110.7 + (i - 14) * .25;
  const fly = st >= 112.9 ? ease(prog(st, 113.0, 113.72)) : 0, home = MD[0];
  const pos = i => fly ? [lerp(MD[i][0], home[0], fly), lerp(MD[i][1], home[1], fly)] : MD[i];
  const beat = .5 + .5 * Math.sin(st * Math.PI * 4);
  c.lineCap = 'round';
  ML.forEach(([a, b], n) => { const t0 = Math.max(on(a), on(b), n < 15 ? 108.45 + n * .06 : n < 20 ? 109.2 + (n - 15) * .1 : 110.95 + (n - 20) * .12), g = ease(prog(st, t0, t0 + (n < 15 ? .5 : .75))); if (g <= 0 || fly >= 1) return;
    const A = MD[a], B = MD[b], long = Math.hypot(A[0] - B[0], A[1] - B[1]) > 300; c.globalAlpha = 1 - fly;
    for (const [lw, col] of [[7 / Math.sqrt(zoom), `rgba(255,214,120,${.22 + .1 * beat})`], [2.4 / Math.sqrt(zoom), 'rgba(255,240,200,.95)']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(A[0], A[1]);
      if (long) for (let i = 1; i <= 24; i++) { const q = arcPt(A, B, g * i / 24); c.lineTo(q[0], q[1]); } else c.lineTo(lerp(A[0], B[0], g), lerp(A[1], B[1], g)); c.stroke(); }
    c.globalAlpha = 1; });
  // #25：明信片和訊息沿著長線飛 / postcards and messages riding the long lines
  if (st >= 110.38 && st < 113.0) { const a = clamp((st - 110.5) / .3) * clamp((113.0 - st) / .2);
    [[1, 12, 0, 0], [12, 0, .5, 1], [4, 13, .25, 1], [13, 2, .7, 0], [12, 13, .1, 1], [15, 9, .45, 0], [0, 12, .85, 0]].forEach(([i, j, ph, kind], n) => { if (n === 5 && st < 111.6) return;
      const u = (st - 110.4) / 1.9 + ph, kk = u - Math.floor(u), q = arcPt(MD[i], MD[j], ease(kk)), al = a * clamp(kk / .08) * clamp((1 - kk) / .08);
      glow2d(c, q[0], q[1], 46, '255,236,170', al * .8); c.save(); c.globalAlpha = al; c.translate(q[0], q[1]); c.rotate(Math.sin(st * 3 + n) * .12);
      if (kind) { c.fillStyle = '#fffdf2'; c.strokeStyle = '#c8a860'; c.lineWidth = 2; c.beginPath(); c.roundRect(-25, -17, 50, 34, 4); c.fill(); c.stroke(); c.fillStyle = '#e8483e'; c.fillRect(10, -12, 10, 12); c.strokeStyle = '#8a9ab8'; c.beginPath(); c.moveTo(-19, -4); c.lineTo(2, -4); c.moveTo(-19, 4); c.lineTo(2, 4); c.moveTo(-19, 11); c.lineTo(-6, 11); c.stroke(); }
      else { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-24, -20, 48, 34, 12); c.fill(); c.beginPath(); c.moveTo(-10, 12); c.lineTo(-16, 24); c.lineTo(2, 12); c.fill(); c.fillStyle = '#e0475a'; const s = 15; c.beginPath(); c.moveTo(0, 3); c.bezierCurveTo(-s * .9, -s * .3, -s * .5, -s * 1.05, 0, -s * .5); c.bezierCurveTo(s * .5, -s * 1.05, s * .9, -s * .3, 0, 3); c.fill(); }
      c.restore(); }); }
  MD.forEach((d, i) => { const kk = clamp((st - on(i)) / .35); if (kk <= 0 || st < on(i)) return; const p = pos(i), vn = i === 12 || i === 13 || i === 15;
    const r = (vn ? 30 : 22) * (kk < 1 ? .4 + .9 * Math.sin(kk * Math.PI / 2) : 1 + .12 * beat) / Math.pow(zoom, .35); glow2d(c, p[0], p[1], r, vn ? '255,170,200' : i === 0 ? '160,210,255' : '255,224,138'); });
  c.fillStyle = '#eaf4ff'; c.strokeStyle = 'rgba(8,12,36,.9)'; c.lineWidth = 9; c.lineJoin = 'round'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = F(42); for (const [txt, lon, lat] of [['Taiwan', 122.45, 22.75], ['Vietnam', 110.0, 15.2]]) { const a = P(lon, lat); c.strokeText(txt, a[0], a[1]); c.fillText(txt, a[0], a[1]); }
  if (fly > .6) { const b = clamp((fly - .6) / .4), pb = prog(st, 113.7, 113.9); glow2d(c, home[0], home[1], 30 + 60 * b + 14 * beat, '255,236,170'); c.fillStyle = `rgba(255,250,225,${.9 * pb})`; c.fillRect(home[0] - 2000, home[1] - 2000, 4000, 4000); }
  c.restore();
  if (st >= 113.25 && st < 113.9) { const kk = clamp((st - 113.25) / .25); c.save(); c.translate(960, 715); c.scale(.6 + .4 * backOut(kk), .6 + .4 * backOut(kk)); c.globalAlpha = kk * (1 - prog(st, 113.7, 113.9)); c.font = F(72); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = 'rgba(20,24,60,.9)'; c.strokeText('Back to school!', 0, 0); c.fillStyle = '#fff4d8'; c.fillText('Back to school!', 0, 0); c.restore(); }
}

// ════════ 2D 四格 / the four panels ════════
const PANELS = [['beach', 'at the beach', '2:00 p.m.', '#ffe9a8', '#5a3a1a'], ['mountain', 'in the mountains', '6:00 p.m.', '#ffc79a', '#5a2a1a'], ['grandma', "at Grandma's", '9:00 p.m.', '#28346e', '#e6ecff'], ['vietnam', 'in Vietnam', '8:00 p.m.', '#3a2a66', '#f0e6ff']];
function drawPanels(c, st) {
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b1030'); bg.addColorStop(1, '#1a1f4a'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,246,216,.7)'; for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(hash(i + 300) * W, hash(i + 400) * H, 1 + hash(i) * 1.6, 0, 7); c.fill(); }
  const pw = 420, ph = 440, gap = 24, x0 = 84, y0 = 372, tops = [];
  PANELS.forEach(([pic, label, time, tbg, tfg], i) => { const kk = clamp((st - 105.4 - i * .3) / .4), x = x0 + i * (pw + gap); tops.push([x + pw / 2, y0 - 26, kk]); if (kk <= 0) return; const s = .6 + .4 * backOut(kk);
    c.save(); c.globalAlpha = Math.min(1, kk * 2); c.translate(x + pw / 2, y0 + ph / 2); c.scale(s, s); c.rotate((i % 2 ? .012 : -.012)); c.translate(-pw / 2, -ph / 2);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 22; c.shadowOffsetY = 8; c.fillStyle = '#fff8e8'; c.beginPath(); c.roundRect(-10, -10, pw + 20, ph + 20, 30); c.fill(); c.shadowColor = 'transparent';
    c.save(); c.beginPath(); c.roundRect(0, 0, pw, ph - 78, 22); c.clip(); PIC[pic](c, pw, ph - 78, st); c.restore();
    c.font = F(26); const tw = c.measureText(time).width + 28; c.fillStyle = tbg; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.roundRect(pw - tw - 12, 12, tw, 42, 21); c.fill(); c.stroke(); c.fillStyle = tfg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(time, pw - tw / 2 - 12, 34);
    c.fillStyle = '#3b2a2e'; c.font = F(40); c.fillText(label, pw / 2, ph - 34); c.restore(); });
  // 每格上面一顆光點，線把四個地方連起來 / one dot above each panel, joined by glowing arcs
  const beat = .5 + .5 * Math.sin(st * Math.PI * 4); c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const g = ease(prog(st, 106.6 + i * .2, 107.1 + i * .2)); if (g <= 0) continue; const A = tops[i], B = tops[i + 1];
    for (const [lw, col] of [[12, `rgba(255,214,120,${.22 + .1 * beat})`], [4, 'rgba(255,240,200,.95)']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(A[0], A[1]); for (let j = 1; j <= 20; j++) { const q = arcPt(A, B, g * j / 20); c.lineTo(q[0], q[1]); } c.stroke(); } }
  tops.forEach(([x, y, kk], i) => { if (kk > .5) glow2d(c, x, y, 44 * clamp((kk - .5) * 2) * (1 + .1 * beat), i === 3 ? '255,170,200' : '255,224,138'); });
}

function calendar(c, x, y, month, prev, k) {   // k 0→1：舊的一頁往上撕掉 / the old page peels away upward
  const w = 230, h = 236; const page = (m, sy, a) => { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(1, sy); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 16; c.shadowOffsetY = 6; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(0, 0, w, h, 16); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#e0475a'; c.beginPath(); c.roundRect(0, 0, w, 70, [16, 16, 0, 0]); c.fill(); c.fillStyle = '#fff'; c.font = F(m.length > 5 ? 40 : 46); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m, w / 2, 38);
    for (let i = 0; i < 28; i++) { c.fillStyle = i % 7 === 0 || i % 7 === 6 ? '#e8a0a8' : '#b8b0a8'; c.beginPath(); c.arc(28 + (i % 7) * 29, 98 + Math.floor(i / 7) * 34, 8, 0, 7); c.fill(); }
    c.fillStyle = '#8a8a90'; for (const rx of [50, 180]) { c.beginPath(); c.roundRect(rx - 6, -14, 12, 30, 6); c.fill(); } c.restore(); };
  page(month, 1, 1); if (k < 1) page(prev, 1 - ease(k), 1 - k * .6);
}

export async function setup({ renderer }) {
  // ════════ G. 校門口 / the school gate ════════
  const G = new THREE.Scene(); const sky = skyDome(); G.add(sky);
  const gL = lightRig(G); gL.key.position.set(-7, 9, 11); gL.key.target.position.set(0, 1, 0); gL.rim.intensity = 0;
  { const gr = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), std('#b7a48c', { roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; G.add(gr);
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(160, 9), std('#6f6f78', { roughness: .95 })); rd.rotation.x = -Math.PI / 2; rd.position.set(0, .01, 10.5); rd.receiveShadow = true; G.add(rd);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), std('#7aa860', { roughness: 1 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, .012, -30.4); lawn.receiveShadow = true; G.add(lawn);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 20), std('#d8c8a8', { roughness: 1 })); path.rotation.x = -Math.PI / 2; path.position.set(0, .02, -10.4); path.receiveShadow = true; G.add(path);
    const brick = std('#b5553f'), cream = std('#eadfc8');
    for (const s of [-1, 1]) { G.add(box(.85, 3.2, .85, brick, s * 3.4, 1.6, 0), box(1.05, .18, 1.05, cream, s * 3.4, 3.29, 0), box(.95, .3, .95, cream, s * 3.4, .15, 0));
      G.add(box(15, 1.15, .3, cream, s * 11.3, .575, 0), box(15, .12, .4, brick, s * 11.3, 1.21, 0));
      for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 + hash(i + (s > 0 ? 9 : 0)) * .3, 1), std('#4f8f48', { flatShading: true })); b.position.set(s * (5.4 + i * 2.9), 1.3, -1.4); b.scale.y = .8; b.castShadow = true; G.add(b); } }
    G.add(box(7.9, .9, .5, cream, 0, 3.83, 0));
    const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 180; const g = cv.getContext('2d'); g.fillStyle = '#2f5a8a'; g.fillRect(0, 0, 1600, 180); g.strokeStyle = '#ffe9a8'; g.lineWidth = 8; g.strokeRect(10, 10, 1580, 160);
    g.fillStyle = '#fff'; g.font = F(108); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Happy Elementary School', 800, 96);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(6.6, .74), new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: '#ffffff', emissiveIntensity: 0, roughness: .8 })); nb.position.set(0, 3.83, .256); G.add(nb); G.userData.nb = nb;
    // 校舍 / the school building
    const wallM = std('#ecdcc0'); G.add(box(34, 9, 7, wallM, 0, 4.5, -24), box(34.6, .5, 7.6, std('#b5553f'), 0, 9.25, -24), box(6, 12.5, 6, std('#e2cfae'), 0, 6.25, -22.5), box(6.6, .5, 6.6, std('#b5553f'), 0, 12.75, -22.5));
    const winM = new THREE.MeshStandardMaterial({ color: '#9cc4e8', emissive: '#ffd890', emissiveIntensity: 0, roughness: .4 }); G.userData.winM = winM;
    for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) { const x = -15.2 + i * 1.6; if (Math.abs(x) < 3.6) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4), winM); m.position.set(x, 1.9 + j * 2.7, -20.49); G.add(m); }
    G.add(box(2.4, 3, .1, std('#7a5a44'), 0, 1.5, -19.46));
    const ck = document.createElement('canvas'); ck.width = ck.height = 256; const k2 = ck.getContext('2d'); k2.fillStyle = '#fff'; k2.strokeStyle = '#5a4636'; k2.lineWidth = 16; k2.beginPath(); k2.arc(128, 128, 116, 0, 7); k2.fill(); k2.stroke(); k2.lineCap = 'round'; k2.lineWidth = 14; k2.beginPath(); k2.moveTo(128, 128); k2.lineTo(128 + 50, 128 + 30); k2.moveTo(128, 128); k2.lineTo(128, 44); k2.stroke();
    const ckT = new THREE.CanvasTexture(ck); ckT.colorSpace = THREE.SRGBColorSpace; const clock = new THREE.Mesh(new THREE.CircleGeometry(1.3, 40), new THREE.MeshStandardMaterial({ map: ckT, transparent: true })); clock.position.set(0, 10.4, -19.48); G.add(clock);
    for (const [x, z, h] of [[-9, -7, 6.5], [9.5, -8, 7], [-14, -13, 7.5], [14.5, -14, 6.5], [-6.5, -15, 6], [7, -16, 6.4], [-20, -6, 7], [20, -7, 7.2]]) { const t = tree({ h, r: 1.9, crown: '#5f9a4a', seed: Math.round(x + 40) }); t.position.set(x, 0, z); G.add(t); }
  }
  const lampM = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd9a0', emissiveIntensity: 0 }); const lamps = [];
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), lampM); b.position.set(s * 3.4, 3.58, 0); G.add(b); const l = new THREE.PointLight('#ffd9a8', 0, 14, 1.6); l.position.set(s * 2.9, 3.3, 1.6); G.add(l); lamps.push(l); }
  const stars = (() => { const n = 400, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = hash(i) * Math.PI * 2, e = .1 + hash(i + 900) * .9; pos.set([Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff6d8', size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 })); G.add(p); return p; })();
  const gCam = new THREE.PerspectiveCamera(36, 16 / 9, .05, 900);
  const kai = await makeChar(M, { K4: 'K4.glb', K6: 'K6.glb' }, { default: 1.45, K6: 1.40 }); const ang = await makeChar(M, { A2: 'A2.glb', A6: 'A6.glb' }, { default: 1.45, A6: 1.40 });
  const man = await makeChar(M, { M1: 'M1.glb' }, { default: 1.45 }), luk = await makeChar(M, { L1: 'L1.glb' }, { default: 1.45 }), c1 = await makeChar(M, { C1: 'C1.glb' }, { default: 1.5 }), c2 = await makeChar(M, { C2: 'C2.glb' }, { default: 1.45 }), tea = await makeChar(M, { T1: 'T1.glb' }, { default: 1.62 });
  const WHO = { K: kai, A: ang, M: man, L: luk, C1: c1, C2: c2, T: tea }; Object.values(WHO).forEach(o => G.add(o));
  const hd = lightNet(G, { size: .46, width: .013 }); Object.keys(WHO).forEach(id => hd.point(id, V(0, 0, 0), id === 'K' ? '#9fd0ff' : '#ffe08a')); hd.point('gate', V(0, 4.75, 0), '#fff0c0'); hd.pts.gate.base = 1.1;
  [['T', 'L'], ['L', 'K'], ['K', 'C1'], ['C1', 'A'], ['A', 'M'], ['M', 'C2'], ['K', 'A'], ['L', 'C1'], ['C1', 'M'], ['T', 'K'], ['A', 'C2'], ['C1', 'T'], ['C1', 'L']].forEach(([a, b]) => hd.line(a, b));
  // 放人：[id, 姿勢, x, z, 轉向, 抬高]；頭上的光點跟著 / place people; their head dots follow
  function place(list) { for (const [id, pose, x, z, ry, y = 0] of list) { const g = WHO[id]; g.setPose(pose); g.position.set(x, y, z); g.rotation.y = ry; const p = hd.pts[id]; p.p.set(x, (id === 'T' ? 1.84 : id === 'C1' ? 1.7 : 1.64) + y, z); p.s.position.copy(p.p); } }
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  function env(n, morning = false) {
    if (morning) { setSky(sky, { top: '#4a9cec', mid: '#b4dcff', bot: '#eef8ff', sunDir: V(.55, .5, -.7), sunCol: '#fff6d8', sunSize: .012, sunGlow: .3 });
      gL.key.color.set('#fff0d4'); gL.key.intensity = 3.0; gL.hemi.color.set('#e4f2ff'); gL.hemi.groundColor.set('#a89878'); gL.hemi.intensity = 1.25; n = 0;
    } else { setSky(sky, { top: mix('#5868ac', '#0b1130', n), mid: mix('#f29658', '#242a62', n), bot: mix('#ffd08a', '#5a4a80', n), sunDir: V(-.06, .05 - .3 * n, -1), sunCol: '#ffd9a0', sunSize: .02 * (1 - n), sunGlow: .6 * (1 - n) });
      gL.key.color.set(mix('#ffae6c', '#8c9ce0', n)); gL.key.intensity = lerp(2.6, 1.0, n); gL.hemi.color.set(mix('#ffc9a0', '#6a78c0', n)); gL.hemi.groundColor.set(mix('#6a5040', '#2a2a48', n)); gL.hemi.intensity = lerp(.95, .85, n); }
    stars.material.opacity = n; lampM.emissiveIntensity = 1.1 * n; lamps.forEach(l => l.intensity = 9 * n); G.userData.nb.material.emissiveIntensity = .12 * n; G.userData.winM.emissiveIntensity = .0; G.userData.winM.color.set(mix('#9cc4e8', '#2a3350', n));
    gL.fill.intensity = 0;
  }
  const ARC = [['T', 'T1', -2.9, 1.0], ['L', 'L1', -1.95, 1.9], ['K', 'K4', -.95, 2.35], ['C1', 'C1', 0, 1.35], ['A', 'A2', .95, 2.35], ['M', 'M1', 1.95, 1.9], ['C2', 'C2', 2.9, 1.1]];
  const arcPlace = () => place(ARC.map(([id, pose, x, z]) => [id, pose, x, z, face(x, z, x < -.1 ? 1.2 : x > .1 ? -1.2 : 0, 7.5)]));
  const ROW = [['T', 'T1', -2.85, 1.15], ['C2', 'C2', -1.9, 1.65], ['L', 'L1', -.95, 1.35], ['K', 'K4', 0, 1.75], ['A', 'A2', .95, 1.4], ['M', 'M1', 1.9, 1.7], ['C1', 'C1', 2.85, 1.3]];

  // ════════ T. 夜晚小鎮 / the night town ════════
  const T = new THREE.Scene(); T.background = C('#0e1430'); T.fog = new THREE.Fog('#121a3a', 60, 240);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(42, 16 / 9, .1, 900);
  const big = lightNet(T, { size: 5.5, width: .13 }); const UP = V(0, 6.2, 0);
  const others = tw.group.children.filter(o => o.userData && o.userData.wins && !Object.values(tw.houses).includes(o)), used = new Set();
  const near = (x, z) => { let b = null, bd = 1e9; for (const o of others) { if (used.has(o)) continue; const d = Math.hypot(o.position.x - x, o.position.z - z); if (d < bd) { bd = d; b = o; } } used.add(b); return b.position.clone(); };
  const HOME = { kai: PLACES.kai, angela: PLACES.angela, mandy: PLACES.mandy, luke: PLACES.luke, mate5: PLACES.mate5, e1: near(23, 9), e2: near(-25, -13), e3: near(1, -12), e4: near(-2, 13), e5: near(13, -23), f1: near(27, -4), f2: near(-25, 2) };
  for (const [id, p] of Object.entries(HOME)) big.point(id, p.clone().add(UP), id === 'kai' ? '#9fd0ff' : id[0] === 'f' ? '#ffa8c8' : '#ffe08a');
  const TL = [['kai', 'angela'], ['kai', 'mandy'], ['kai', 'luke'], ['kai', 'mate5'], ['kai', 'e3'], ['kai', 'e4'], ['angela', 'e1'], ['angela', 'e5'], ['mandy', 'e2'], ['mandy', 'e3'], ['luke', 'e4'], ['luke', 'e1'], ['mate5', 'e4'], ['mate5', 'e2'], ['e3', 'e5'], ['angela', 'f1'], ['e1', 'f1'], ['mate5', 'f2'], ['mandy', 'f2']];
  TL.forEach(([a, b]) => big.line(a, b));
  const ON = {}, GROW = {}; ['kai', 'angela', 'mandy', 'luke', 'mate5', 'e1', 'e2', 'e3', 'e4', 'e5'].forEach((id, i) => ON[id] = 100.75 + i * .15); ON.f1 = 103.25; ON.f2 = 103.6;
  TL.forEach(([a, b], i) => { const t0 = i < 15 ? 101.5 + i * .16 : 103.5 + (i - 15) * .22; GROW[a + '-' + b] = [t0, t0 + .7]; });

  const post = makePost(renderer, G, gCam);
  const stash = document.createElement('canvas'); stash.width = 1040; stash.height = 585; const sctx = stash.getContext('2d');
  const keys = []; let bub = [];
  const BUB = [['angela', 'beach', 'at the beach', 60, -250, 103.0], ['mandy', 'grandma', "at Grandma's", -330, -245, 103.5], ['luke', 'cls', 'at class', 70, -235, 104.0]];
  const pulse = st => .5 + .5 * Math.sin(st * Math.PI * 4);

  function gateShot(st, kc, focus) { post.set({ scene: G, camera: gCam }); const look = camAt(gCam, kc, st); post.set({ focus: gCam.position.distanceTo(V(...focus)), aperture: .0006, maxblur: .004 }); return look; }
  function frame(t, st) {
    keys.length = 0; bub = [];
    if (st < 98.55) keys.push('night', 'forever'); else if (st < 100.45) keys.push('together'); else if (st >= 105.4 && st < 108.2) keys.push('anywhere', 'whenever'); else if (st >= 108.2 && st < 110.38) keys.push('apart');
    post.set({ sat: 1, tint: '#ffffff', vig: .3, fade: 0, fadeCol: '#ffffff', t: st, aperture: .0008, maxblur: .004, bloom: .5, threshold: .85, radius: .5 });
    Object.values(WHO).forEach(o => o.setPose(null));

    if (st < 96.7) {            // ── #19a 傍晚的校門口，大家揮手說 See you（夕陽）/ sunset at the gate, everyone waves
      env(0); arcPlace(); hd.update(st, {}, {});
      gateShot(st, [[94.5, [.3, 1.5, 9.6], [0, 1.52, 1.4], 40, 'cut'], [96.7, [.1, 1.4, 8.6], [0, 1.2, 2.0], 35]], [0, 1.3, 2]);
      post.set({ tint: '#fff0e0', bloom: .45, threshold: .9, fade: clamp(1 - (st - 94.5) / .3) * .0 });
    } else if (st < 98.55) {    // ── #19b 夕陽變成夜色；頭上的光點一顆顆亮起來，連成線（7）/ sunset turns to night; seven dots light up and join
      const n = ease(prog(st, 96.7, 98.3)); env(n); arcPlace();
      const on = {}, gr = {}; ARC.forEach(([id], i) => on[id] = 97.0 + i * .12); Object.keys(hd.lines).forEach((k, i) => { if (i < 9) gr[k] = [97.5 + i * .09, 98.1 + i * .09]; });
      hd.update(st, on, gr);
      gateShot(st, [[96.7, [-2.4, 2.5, 8.7], [0, 1.02, 1.6], 38, 'cut'], [98.55, [-2.1, 2.45, 8.4], [0, 1.02, 1.6], 37.5]], [0, 1.3, 2]);
      gL.fill.position.copy(gCam.position); gL.fill.color.set('#ffe6c8'); gL.fill.distance = 16; gL.fill.intensity = 14 * n;
      post.set({ bloom: lerp(.45, .55, n), threshold: lerp(.9, .8, n) });
    } else if (st < 100.45) {   // ── #20 校門口拍合照 → 閃光 → 拍立得 / the group photo, the flash, a polaroid
      const fz = Math.min(st, 99.3); env(1); place(ROW.map(([id, pose, x, z]) => [id, pose, x, z, face(x, z, x * .25, 9)]));
      const on = {}; ROW.forEach(([id]) => on[id] = 0); hd.update(fz, on, {});
      gateShot(fz, [[98.55, [0, 1.5, 9.5], [0, 1.52, 1.4], 40.5, 'cut'], [99.3, [0, 1.5, 9.2], [0, 1.52, 1.4], 40.5]], [0, 1.3, 1.5]);
      gL.fill.position.copy(gCam.position); gL.fill.color.set('#fff0dc'); gL.fill.distance = 18; gL.fill.intensity = 22;
      post.set({ bloom: .5, threshold: .82, fade: st < 99.5 ? ease(prog(st, 99.3, 99.42)) : 0 });
      if (st >= 99.5) { gL.fill.intensity = 40; post.set({ vig: .15 }); post.render(); sctx.drawImage(renderer.domElement, 0, 0, W, H, 0, 0, 1040, 585); return; }
    } else if (st < 105.4) {    // ── #21＋#22 夜晚小鎮：每個家亮起一顆光點（10）→ 小畫面泡泡、家人的光點（12）/ the night town: ten homes, then bubbles and family dots
      post.set({ scene: T, camera: tCam }); big.update(st, ON, GROW, { pulse: 1 + 2 * pulse(st) });
      const kc = st < 102.9 ? [[100.45, [0, 36, 43], [0, 4, -2], 42, 'cut'], [102.9, [0, 39, 46], [0, 4, -2], 42]] : [[102.9, [1, 31, 40], [0, 3, -1], 42, 'cut'], [105.4, [1, 33, 42], [0, 3, -1], 42]];
      const look = camAt(tCam, kc, st);
      post.set({ focus: tCam.position.distanceTo(look), aperture: .0002, maxblur: .002, bloom: .95, threshold: .5, radius: .6, vig: .35 });
      if (st >= 102.9) { tCam.updateMatrixWorld(); bub = BUB.map(([id, pic, label, dx, dy, t0]) => { const p = big.pts[id].p.clone().project(tCam); return { pic, label, ax: (p.x + 1) / 2 * W, ay: (1 - p.y) / 2 * H, dx, dy, k: clamp((st - t0) / .35) }; }); }
    } else if (st < 113.9) { return;   // ── #23–#26a 全 2D（四格、地圖），畫在 under / all 2D, drawn in under()
    } else {                    // ── #26b 開學日早上的校門口：Kai 和 Angela 跑向對方，大家都在 / first morning back: Kai and Angela run to each other
      env(0, true); const k = ease(prog(st, 113.9, 115.0)), hop = Math.abs(Math.sin(prog(st, 113.9, 115.0) * Math.PI * 2)) * .07 * (st < 115.0 ? 1 : 0), dx = lerp(.86, .56, k);
      place([['T', 'T1', -2.5, .9, face(-2.5, .9, 0, 6)], ['L', 'L1', -1.6, 1.2, face(-1.6, 1.2, 0, 5)], ['C1', 'C1', -2.95, 2.0, face(-2.95, 2.0, -.5, 7)], ['M', 'M1', 1.6, 1.2, face(1.6, 1.2, 0, 5)], ['C2', 'C2', 2.5, 1.1, face(2.5, 1.1, 0, 6)],
        ['K', 'K6', -dx, 1.9, Math.PI / 2 - .5, hop], ['A', 'A6', dx, 1.9, -Math.PI / 2 + .5, hop]]);
      const on = {}, gr = {}; Object.keys(WHO).forEach(id => on[id] = 113.9); [['C1', 'T'], ['T', 'L'], ['L', 'K'], ['K', 'A'], ['A', 'M'], ['M', 'C2'], ['C1', 'L'], ['T', 'K'], ['A', 'C2']].forEach(([a, b], i) => gr[a + '-' + b] = [114.2 + i * .12, 114.8 + i * .12]);
      hd.update(st, on, gr, { pulse: 1 + 2 * pulse(st) });
      gateShot(st, [[113.9, [.2, 1.5, 9.4], [0, 1.4, 1.6], 39, 'cut'], [116.5, [0, 1.45, 8.3], [0, .98, 1.9], 35]], [0, 1.3, 2.3]);
      post.set({ sat: 1.06, tint: '#fffaf0', bloom: .4, threshold: .92, vig: .22, fade: clamp(1 - (st - 113.9) / .35), fadeCol: '#fffae1' });
    }
    post.render();
  }

  function under(c, st) {
    if (st >= 99.5 && st < 100.45) {   // 拍立得 / the polaroid
      c.fillStyle = '#141a38'; c.fillRect(0, 0, W, H); const k = clamp((st - 99.5) / .4), s = lerp(1.12, 1, easeOut(k));
      c.save(); c.translate(760, 440); c.rotate(lerp(.01, -.035, easeOut(k))); c.scale(s, s); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.fillStyle = '#fffdf6'; c.fillRect(-548, -322, 1096, 720); c.shadowColor = 'transparent';
      c.drawImage(stash, -520, -294); c.fillStyle = '#4a3a3e'; c.font = F(54); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('See you soon!', 0, 344); c.restore();
      c.fillStyle = `rgba(255,255,255,${1 - clamp((st - 99.5) / .3)})`; c.fillRect(0, 0, W, H);
    } else if (st >= 105.4 && st < 108.2) drawPanels(c, st);
    else if (st >= 108.2 && st < 113.9) drawMap(c, st);
  }
  function overlay(c, t, st) {
    if (st >= 100.45 && st < 105.4) calendar(c, 60, 56, 'JULY', 'JUNE', prog(st, 100.7, 101.35));
    if (st >= 110.38 && st < 112.9) { c.save(); c.globalAlpha = clamp((st - 110.38) / .25) * clamp((112.9 - st) / .2); calendar(c, 60, 56, 'AUGUST', 'JULY', prog(st, 110.9, 111.55)); c.restore(); }
    for (const b of bub) { if (b.k <= 0) continue; const bw = 300, bh = 236, x = clamp(b.ax + b.dx, 320, W - bw - 30), y = clamp(b.ay + b.dy, 40, 800 - bh), s = .5 + .5 * backOut(b.k);
      c.save(); c.globalAlpha = Math.min(1, b.k * 2); c.strokeStyle = 'rgba(255,253,246,.95)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.ax, b.ay); c.lineTo(x + bw / 2, y + bh / 2); c.stroke();
      c.translate(x + bw / 2, y + bh / 2); c.scale(s, s); c.translate(-bw / 2, -bh / 2); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 20; c.shadowOffsetY = 6; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(0, 0, bw, bh, 26); c.fill(); c.shadowColor = 'transparent';
      c.save(); c.beginPath(); c.roundRect(12, 12, bw - 24, 160, 18); c.clip(); c.translate(12, 12); PIC[b.pic](c, bw - 24, 160, st); c.restore();
      c.fillStyle = '#3b2a2e'; c.font = F(36); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.label, bw / 2, 204); c.restore(); }
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay, under };
}
