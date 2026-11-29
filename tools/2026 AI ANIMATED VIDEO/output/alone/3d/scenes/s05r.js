// s05r — s05 的骨架人物版：7 個人（KT AT MT LT C1T C2T TT）＋外婆（GT）都是骨架角色（會揮手、歡呼、跳、跑、比 YA、眨眼、換表情、對嘴）。
// s05 — Chorus 2（全曲 94.5–116.5 s；本地秒 t＝全曲秒 − 94.5）情境 3：兩個月的暑假，大家在不同地方，但還是連在一起
//   #19 94.8 → 結業式傍晚的校門口：中景 Kai、Angela 揮手唱這句，大家揮手說 See you｜96.7 夕陽變成夜色，7 顆光點連起來
//   #20 98.55 → 校門口排排站拍合照：大家比 YA／歡呼 → 閃光 → 變成一張拍立得
//   #21 100.45（副歌第 7 次） → 月曆翻到 JULY；夜晚小鎮，每個同學的家亮起一顆光點（10）
//   #22 102.9（副歌第 8 次） → 光點旁冒出小畫面（3D 骨架角色）：Angela 海邊、Kai 阿嬤家、Luke 安親班；多 2 顆家人的光點（12）
//   #23 105.4 → 四格（3D 骨架角色）：海邊玩水、山上看夕陽、阿嬤家、越南外婆家
//   #24 108.2 → 地圖拉遠，看得到台灣和越南，光點連成一張網（14）
//   #25 110.38（副歌第 9 次） → 明信片和訊息沿著線飛；月曆翻到 AUGUST（16）
//   #26 112.9（副歌第 10 次） → 光點全部飛回學校 → 開學日早上校門口，Kai 和 Angela 跑向對方、擊掌、開心跳，大家都在
// 拍子：原曲 97 BPM（一拍 0.6186 秒）。拍點用 librosa 低頻（大鼓）量：落在 50.704＋n 拍（s03r 用 50.5 歌詞起點，差約 0.2 秒）。
// 台灣、越南地圖輪廓是手寫簡化形狀（沒有查證過，只求像）。
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, camAt, lightRig, skyDome, setSky, tree, W, H } from '../engine/world.js';
import { town, lightNet, box, glowTex, PLACES } from './sets.js';
import { loadCast, armIK, orientHand, palmPos, mouthAt } from '../engine/rig.js';

const S0 = 94.5, DUR = 22.0;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const mix = (a, b, k) => '#' + C(a).lerp(C(b), k).getHexString();
const backOut = k => { const s = 1.70158; k = clamp(k) - 1; return k * k * ((s + 1) * k + s) + 1; };
const F = px => `800 ${px}px "Comic Relief",sans-serif`;
const BEAT = 60 / 97, B0 = 50.675,   // 11/29 主程式：全片統一的大鼓拍點
     _B0_OLD = 50.704, bt = n => B0 + n * BEAT;
const frac = x => x - Math.floor(x);
const beatP = st => Math.exp(-4 * frac((st - B0) / BEAT));   // 每一拍從 1 掉到 0 / 1 on the beat, decays
const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
const ZQ = QS.get('zoom'), QCAM = QS.get('qcam');   // 自我檢查用：zoom＝把某一格小畫面放大到全螢幕；qcam＝換鏡頭看特寫（正式渲染不會帶）
const MW = ZQ ? 1253 : 840, MH = ZQ ? 1080 : 724;     // 小畫面（四格、泡泡）的算繪大小，比例＝四格的 420:362

// ════════ 2D 背景畫（四格和小泡泡的背景；人物改成 3D 骨架角色站在前面）/ painted backdrops; the people are 3D now ════════
const grad = (c, h, stops) => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const PIC = {
  beach(c, w, h) {
    c.fillStyle = grad(c, h, [[0, '#6cc4ff'], [.5, '#dff4ff']]); c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(w * .2, h * .18, h * .08, 0, 7); c.fill(); c.strokeStyle = '#ffd84a'; c.lineWidth = h * .012; c.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; c.beginPath(); c.moveTo(w * .2 + Math.cos(a) * h * .105, h * .18 + Math.sin(a) * h * .105); c.lineTo(w * .2 + Math.cos(a) * h * .14, h * .18 + Math.sin(a) * h * .14); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, s] of [[.62, .14, 1], [.84, .26, .7]]) { c.beginPath(); c.ellipse(w * x, h * y, w * .08 * s, h * .03 * s, 0, 0, 7); c.ellipse(w * (x + .05 * s), h * (y - .018 * s), w * .05 * s, h * .03 * s, 0, 0, 7); c.fill(); }
    c.fillStyle = '#2f9ad8'; c.fillRect(0, h * .48, w, h * .52); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = h * .008;
    for (let j = 0; j < 4; j++) { c.beginPath(); for (let x = 0; x <= w; x += w / 24) c.lineTo(x, h * (.52 + j * .045) + Math.sin(x / w * 18 + j * 2) * h * .008); c.stroke(); }
    // 右邊遠處的沙灘和陽傘 / a strip of beach with an umbrella, far right
    c.fillStyle = '#f6dfa4'; c.beginPath(); c.moveTo(w * .62, h * .7); c.quadraticCurveTo(w * .8, h * .6, w, h * .6); c.lineTo(w, h * .72); c.fill();
    const ux = w * .86, uy = h * .5, r = w * .1; c.strokeStyle = '#8a6a4a'; c.lineWidth = h * .008; c.beginPath(); c.moveTo(ux, uy); c.lineTo(ux, h * .64); c.stroke();
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#e8483e'; c.beginPath(); c.moveTo(ux, uy); c.arc(ux, uy, r, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); c.fill(); }
  },
  mountain(c, w, h) {
    c.fillStyle = grad(c, h, [[0, '#3a3a80'], [.42, '#f07a50'], [.62, '#ffd08a']]); c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff0b0'; c.beginPath(); c.arc(w * .2, h * .56, h * .08, 0, 7); c.fill();
    const tri = (x, base, ww, hh, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - ww, base); c.lineTo(x, base - hh); c.lineTo(x + ww, base); c.fill(); };
    tri(w * .34, h * .7, w * .38, h * .3, '#7a4a84'); tri(w * .82, h * .7, w * .36, h * .36, '#86508a'); tri(w * .56, h * .72, w * .34, h * .22, '#55386e');
    c.fillStyle = '#2c2a4a'; c.fillRect(0, h * .68, w, h * .32);
    for (const [x, s] of [[.06, 1], [.93, .9]]) { for (let k = 0; k < 3; k++) tri(w * x, h * (.74 - k * .06 * s), w * .06 * s * (1 - k * .22), h * .12 * s, '#1c3a34'); }
    tri(w * .76, h * .74, w * .08, h * .1, '#f29a3a'); tri(w * .76, h * .74, w * .022, h * .06, '#5a3020');
  },
  grandma(c, w, h) {
    c.fillStyle = grad(c, h, [[0, '#101638'], [1, '#2c3270']]); c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6d8'; for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(hash(i + 50) * w, hash(i + 80) * h * .4, 1.5 + hash(i) * 2.5, 0, 7); c.fill(); }
    c.beginPath(); c.arc(w * .84, h * .14, h * .06, 0, 7); c.fill();
    c.fillStyle = '#1e2c44'; c.fillRect(0, h * .66, w, h * .34);
    // 三合院式的老房子（窗戶暖光調暗，不搶戲）/ the old house; the window glow kept soft
    c.fillStyle = '#9a6a4a'; c.fillRect(w * .1, h * .4, w * .8, h * .27); c.fillStyle = '#6a2a24'; c.beginPath(); c.moveTo(w * .04, h * .42); c.lineTo(w * .14, h * .29); c.lineTo(w * .86, h * .29); c.lineTo(w * .96, h * .42); c.fill();
    c.fillStyle = '#d8a860'; for (const x of [.17, .66]) { c.fillRect(w * x, h * .47, w * .14, h * .11); c.strokeStyle = '#5a3424'; c.lineWidth = 4; c.strokeRect(w * x, h * .47, w * .14, h * .11); c.beginPath(); c.moveTo(w * (x + .07), h * .47); c.lineTo(w * (x + .07), h * .58); c.stroke(); }
    c.fillStyle = '#5a3424'; c.fillRect(w * .43, h * .46, w * .14, h * .21); c.fillStyle = '#c8483e'; for (const x of [.12, .88]) { c.beginPath(); c.ellipse(w * x, h * .45, w * .018, h * .026, 0, 0, 7); c.fill(); }
  },
  vietnam(c, w, h) {
    c.fillStyle = grad(c, h, [[0, '#1a1640'], [1, '#4a2f66']]); c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6d8'; for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(hash(i + 150) * w, hash(i + 180) * h * .38, 1.5 + hash(i) * 2.2, 0, 7); c.fill(); }
    c.beginPath(); c.arc(w * .16, h * .15, h * .06, 0, 7); c.fill(); c.fillStyle = '#231a4a'; c.beginPath(); c.arc(w * .16 + h * .028, h * .138, h * .055, 0, 7); c.fill();
    c.fillStyle = '#1e2c3a'; c.fillRect(0, h * .66, w, h * .34);
    const palm = (x, top) => { c.strokeStyle = '#6a4a34'; c.lineWidth = w * .022; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * x, h * .68); c.quadraticCurveTo(w * (x + .04), h * .5, w * (x + .02), h * top); c.stroke();
      c.strokeStyle = '#2f8a4a'; c.lineWidth = w * .02; for (let i = 0; i < 6; i++) { const a = -Math.PI * .08 - i * Math.PI * .17; c.beginPath(); c.moveTo(w * (x + .02), h * top); c.quadraticCurveTo(w * (x + .02) + Math.cos(a) * w * .09, h * top + Math.sin(a) * h * .1, w * (x + .02) + Math.cos(a) * w * .17, h * top + Math.sin(a) * h * .05 + h * .04); c.stroke(); } };
    palm(.06, .28); palm(.88, .32);
    c.strokeStyle = '#6a4a34'; c.lineWidth = w * .016; for (const x of [.3, .44, .58]) { c.beginPath(); c.moveTo(w * x, h * .58); c.lineTo(w * x, h * .68); c.stroke(); }
    c.fillStyle = '#b8845a'; c.fillRect(w * .24, h * .42, w * .4, h * .17); c.fillStyle = '#d8b868'; c.beginPath(); c.moveTo(w * .18, h * .44); c.lineTo(w * .44, h * .26); c.lineTo(w * .7, h * .44); c.fill();
    c.fillStyle = '#d8a860'; c.fillRect(w * .3, h * .46, w * .1, h * .08); c.fillStyle = '#c89a58'; c.fillRect(w * .47, h * .46, w * .09, h * .13);
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#ffd24a' : '#e8483e'; c.beginPath(); c.ellipse(w * (.68 + i * .05), h * (.4 + Math.sin(i * 1.3 + 1) * .01), w * .017, h * .026, 0, 0, 7); c.fill(); }
  },
  cls(c, w, h) {
    c.fillStyle = '#f4e8d0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9a77a'; c.fillRect(0, h * .68, w, h * .32);
    c.fillStyle = '#8a6a4e'; c.fillRect(w * .1, h * .14, w * .62, h * .36); c.fillStyle = '#2f5a44'; c.fillRect(w * .12, h * .165, w * .58, h * .31);
    c.fillStyle = '#fff'; c.font = F(Math.round(h * .12)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('A B C', w * .41, h * .32);
    c.fillStyle = '#9fd0f0'; c.fillRect(w * .78, h * .14, w * .16, h * .24); c.strokeStyle = '#8a6a4e'; c.lineWidth = 8; c.strokeRect(w * .78, h * .14, w * .16, h * .24);
    c.fillStyle = '#b88a5a'; c.fillRect(w * .6, h * .56, w * .36, h * .04); c.fillRect(w * .63, h * .6, w * .025, h * .1); c.fillRect(w * .92, h * .6, w * .025, h * .1);
    c.fillStyle = '#fff'; c.strokeStyle = '#3a7ad8'; c.lineWidth = 3; c.beginPath(); c.rect(w * .66, h * .51, w * .1, h * .05); c.rect(w * .78, h * .51, w * .1, h * .05); c.fill(); c.stroke();
  },
};
function glow2d(c, x, y, r, col = '255,224,138', a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.2, `rgba(${col},${.95 * a})`); g.addColorStop(.5, `rgba(${col},${.3 * a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }

// ════════ 2D 地圖：台灣＋越南（手寫簡化輪廓，沒查證）/ the stylised Taiwan + Vietnam map (hand-simplified outlines) ════════
const P = (lon, lat) => [(lon - 96.5) * 51.5, (28 - lat) * 51.5];
const TW = [[121.0, 25.0], [121.6, 25.3], [122.0, 25.0], [121.85, 24.5], [121.6, 24.0], [121.4, 23.1], [120.9, 22.3], [120.85, 21.9], [120.6, 22.4], [120.2, 22.9], [120.1, 23.5], [120.4, 24.2], [120.7, 24.6]];
const VNE = [[102.2, 22.4], [103.3, 22.8], [104.8, 22.9], [105.4, 23.3], [106.7, 22.8], [108.0, 21.5], [107.0, 20.9], [106.6, 20.2], [105.9, 19.3], [105.7, 18.7], [106.5, 17.7], [107.2, 16.9], [108.2, 16.1], [108.9, 15.2], [109.3, 13.8], [109.4, 12.6], [109.2, 11.8], [108.0, 10.9], [107.1, 10.4], [106.7, 9.6], [105.5, 8.9], [104.8, 8.6], [104.9, 9.8], [104.5, 10.4]];
const VNW = [[105.1, 10.9], [106.0, 11.0], [106.4, 11.9], [107.5, 12.4], [107.6, 14.0], [107.5, 15.0], [107.2, 15.9], [106.6, 16.6], [105.6, 17.7], [105.2, 18.6], [104.0, 19.5], [104.9, 20.1], [104.4, 20.6], [103.2, 20.8], [102.2, 21.5]];
const VN = [...VNE, ...VNW];
const CHINA = [[90, 30], [124, 30], [121.9, 29.5], [120.5, 27.0], [119.6, 25.6], [118.1, 24.5], [116.7, 23.3], [114.3, 22.4], [113.5, 22.1], [111.6, 21.5], [110.4, 21.3], [109.7, 21.5], [108.0, 21.5], [106.7, 22.8], [105.4, 23.3], [104.8, 22.9], [103.3, 22.8], [102.2, 22.4], [90, 22]];
const INDO = [[90, 22], [102.2, 22.4], ...[...VNW].reverse(), [104.5, 10.4], [103.5, 10.6], [102.9, 11.7], [102.3, 12.2], [100.9, 12.6], [100, 13.5], [99.2, 11], [98.6, 8], [90, 8]];
const LUZON = [[120.6, 18.5], [122.2, 18.4], [122.4, 17], [121.6, 15.8], [121.7, 14.2], [123.9, 13.8], [124, 12.6], [121.0, 13.6], [120.6, 14.5], [120.0, 16.0], [120.4, 17.5]];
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
  const on = i => i < 12 ? 108.2 : i < 14 ? 108.95 + (i - 12) * .15 : 110.7 + (i - 14) * .25;
  const fly = st >= 112.9 ? ease(prog(st, 113.0, 113.72)) : 0, home = MD[0];
  const pos = i => fly ? [lerp(MD[i][0], home[0], fly), lerp(MD[i][1], home[1], fly)] : MD[i];
  const beat = beatP(st);   // 97 BPM 拍點 / on the 97-BPM beat
  c.lineCap = 'round';
  ML.forEach(([a, b], n) => { const t0 = Math.max(on(a), on(b), n < 15 ? 108.45 + n * .06 : n < 20 ? 109.2 + (n - 15) * .1 : 110.95 + (n - 20) * .12), g = ease(prog(st, t0, t0 + (n < 15 ? .5 : .75))); if (g <= 0 || fly >= 1) return;
    const A = MD[a], B = MD[b], long = Math.hypot(A[0] - B[0], A[1] - B[1]) > 300; c.globalAlpha = 1 - fly;
    for (const [lw, col] of [[(7 + 5 * beat) / Math.sqrt(zoom), `rgba(255,214,120,${.2 + .2 * beat})`], [2.4 / Math.sqrt(zoom), 'rgba(255,240,200,.95)']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(A[0], A[1]);
      if (long) for (let i = 1; i <= 24; i++) { const q = arcPt(A, B, g * i / 24); c.lineTo(q[0], q[1]); } else c.lineTo(lerp(A[0], B[0], g), lerp(A[1], B[1], g)); c.stroke(); }
    c.globalAlpha = 1; });
  if (st >= 110.38 && st < 113.0) { const a = clamp((st - 110.5) / .3) * clamp((113.0 - st) / .2);
    [[1, 12, 0, 0], [12, 0, .5, 1], [4, 13, .25, 1], [13, 2, .7, 0], [12, 13, .1, 1], [15, 9, .45, 0], [0, 12, .85, 0]].forEach(([i, j, ph, kind], n) => { if (n === 5 && st < 111.6) return;
      const u = (st - 110.4) / 1.9 + ph, kk = u - Math.floor(u), q = arcPt(MD[i], MD[j], ease(kk)), al = a * clamp(kk / .08) * clamp((1 - kk) / .08);
      glow2d(c, q[0], q[1], 46, '255,236,170', al * .8); c.save(); c.globalAlpha = al; c.translate(q[0], q[1]); c.rotate(Math.sin(st * 3 + n) * .12);
      if (kind) { c.fillStyle = '#fffdf2'; c.strokeStyle = '#c8a860'; c.lineWidth = 2; c.beginPath(); c.roundRect(-25, -17, 50, 34, 4); c.fill(); c.stroke(); c.fillStyle = '#e8483e'; c.fillRect(10, -12, 10, 12); c.strokeStyle = '#8a9ab8'; c.beginPath(); c.moveTo(-19, -4); c.lineTo(2, -4); c.moveTo(-19, 4); c.lineTo(2, 4); c.moveTo(-19, 11); c.lineTo(-6, 11); c.stroke(); }
      else { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-24, -20, 48, 34, 12); c.fill(); c.beginPath(); c.moveTo(-10, 12); c.lineTo(-16, 24); c.lineTo(2, 12); c.fill(); c.fillStyle = '#e0475a'; const s = 15; c.beginPath(); c.moveTo(0, 3); c.bezierCurveTo(-s * .9, -s * .3, -s * .5, -s * 1.05, 0, -s * .5); c.bezierCurveTo(s * .5, -s * 1.05, s * .9, -s * .3, 0, 3); c.fill(); }
      c.restore(); }); }
  MD.forEach((d, i) => { const kk = clamp((st - on(i)) / .35); if (kk <= 0 || st < on(i)) return; const p = pos(i), vn = i === 12 || i === 13 || i === 15;
    const r = (vn ? 30 : 22) * (kk < 1 ? .4 + .9 * Math.sin(kk * Math.PI / 2) : 1 + .3 * beat) / Math.pow(zoom, .35); glow2d(c, p[0], p[1], r, vn ? '255,170,200' : i === 0 ? '160,210,255' : '255,224,138'); });
  c.fillStyle = '#eaf4ff'; c.strokeStyle = 'rgba(8,12,36,.9)'; c.lineWidth = 9; c.lineJoin = 'round'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = F(42); for (const [txt, lon, lat] of [['Taiwan', 122.45, 22.75], ['Vietnam', 110.0, 15.2]]) { const a = P(lon, lat); c.strokeText(txt, a[0], a[1]); c.fillText(txt, a[0], a[1]); }
  if (fly > .6) { const b = clamp((fly - .6) / .4), pb = prog(st, 113.7, 113.9); glow2d(c, home[0], home[1], 30 + 60 * b + 20 * beat, '255,236,170'); c.fillStyle = `rgba(255,250,225,${.9 * pb})`; c.fillRect(home[0] - 2000, home[1] - 2000, 4000, 4000); }
  c.restore();
  if (st >= 113.25 && st < 113.9) { const kk = clamp((st - 113.25) / .25); c.save(); c.translate(960, 715); c.scale(.6 + .4 * backOut(kk), .6 + .4 * backOut(kk)); c.globalAlpha = kk * (1 - prog(st, 113.7, 113.9)); c.font = F(72); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = 'rgba(20,24,60,.9)'; c.strokeText('Back to school!', 0, 0); c.fillStyle = '#fff4d8'; c.fillText('Back to school!', 0, 0); c.restore(); }
}

// ════════ 2D 四格（畫面裡是 3D 小畫面 mini[...]）/ the four panels, each holding a little 3D render ════════
const PANELS = [['beach', 'at the beach', '2:00 p.m.', '#ffe9a8', '#5a3a1a'], ['mountain', 'in the mountains', '6:00 p.m.', '#ffc79a', '#5a2a1a'], ['grandma', "at Grandma's", '9:00 p.m.', '#28346e', '#e6ecff'], ['vietnam', 'in Vietnam', '8:00 p.m.', '#3a2a66', '#f0e6ff']];
function drawPanels(c, st, mini) {
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b1030'); bg.addColorStop(1, '#1a1f4a'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,246,216,.7)'; for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(hash(i + 300) * W, hash(i + 400) * H, 1 + hash(i) * 1.6, 0, 7); c.fill(); }
  const pw = 420, ph = 440, gap = 24, x0 = 84, y0 = 372, tops = [];
  PANELS.forEach(([pic, label, time, tbg, tfg], i) => { const kk = clamp((st - 105.4 - i * .3) / .4), x = x0 + i * (pw + gap); tops.push([x + pw / 2, y0 - 26, kk]); if (kk <= 0) return; const s = .6 + .4 * backOut(kk);
    c.save(); c.globalAlpha = Math.min(1, kk * 2); c.translate(x + pw / 2, y0 + ph / 2); c.scale(s, s); c.rotate((i % 2 ? .012 : -.012)); c.translate(-pw / 2, -ph / 2);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 22; c.shadowOffsetY = 8; c.fillStyle = '#fff8e8'; c.beginPath(); c.roundRect(-10, -10, pw + 20, ph + 20, 30); c.fill(); c.shadowColor = 'transparent';
    c.save(); c.beginPath(); c.roundRect(0, 0, pw, ph - 78, 22); c.clip(); c.drawImage(mini[pic], 0, 0, pw, ph - 78); c.restore();
    c.font = F(26); const tw = c.measureText(time).width + 28; c.fillStyle = tbg; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.roundRect(pw - tw - 12, 12, tw, 42, 21); c.fill(); c.stroke(); c.fillStyle = tfg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(time, pw - tw / 2 - 12, 34);
    c.fillStyle = '#3b2a2e'; c.font = F(40); c.fillText(label, pw / 2, ph - 34); c.restore(); });
  const beat = beatP(st); c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const g = ease(prog(st, 106.6 + i * .2, 107.1 + i * .2)); if (g <= 0) continue; const A = tops[i], B = tops[i + 1];
    for (const [lw, col] of [[10 + 8 * beat, `rgba(255,214,120,${.18 + .22 * beat})`], [4, 'rgba(255,240,200,.95)']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(A[0], A[1]); for (let j = 1; j <= 20; j++) { const q = arcPt(A, B, g * j / 20); c.lineTo(q[0], q[1]); } c.stroke(); } }
  tops.forEach(([x, y, kk], i) => { if (kk > .5) glow2d(c, x, y, 44 * clamp((kk - .5) * 2) * (1 + .3 * beat), i === 3 ? '255,170,200' : '255,224,138'); });
}

function calendar(c, x, y, month, prev, k) {
  const w = 230, h = 236; const page = (m, sy, a) => { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(1, sy); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 16; c.shadowOffsetY = 6; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(0, 0, w, h, 16); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#e0475a'; c.beginPath(); c.roundRect(0, 0, w, 70, [16, 16, 0, 0]); c.fill(); c.fillStyle = '#fff'; c.font = F(m.length > 5 ? 40 : 46); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m, w / 2, 38);
    for (let i = 0; i < 28; i++) { c.fillStyle = i % 7 === 0 || i % 7 === 6 ? '#e8a0a8' : '#b8b0a8'; c.beginPath(); c.arc(28 + (i % 7) * 29, 98 + Math.floor(i / 7) * 34, 8, 0, 7); c.fill(); }
    c.fillStyle = '#8a8a90'; for (const rx of [50, 180]) { c.beginPath(); c.roundRect(rx - 6, -14, 12, 30, 6); c.fill(); } c.restore(); };
  page(month, 1, 1); if (k < 1) page(prev, 1 - ease(k), 1 - k * .6);
}

// ════════ 骨架角色共用 / rigged-cast helpers ════════
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const rightOf = ry => V(-Math.cos(ry), 0, Math.sin(ry)), fwdOf = ry => V(Math.sin(ry), 0, Math.cos(ry));   // 角色自己的右手邊、前方（世界座標）
const lipLine = (st, l) => { const c = SONG.cues.find(c => Math.abs(c[0] - l) < .01); return !!c && st >= c[0] - .05 && st < c[1] + .1; };
const _v = V(0, 0, 0), _pc = V(0, 0, 0), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const CURL = Number(QS.get('curl') || .5), CURL_T = Number(QS.get('curlt') || .35);   // 每一節彎多少（弧度）
// 比 YA 的手指：無名指、小指往掌心彎（食指、中指伸直）/ V-sign: curl ring + pinky toward the palm
function curlV(ch, side, k) {
  const Hd = ch.bones[side + 'Hand'], R = ch.handRest[side]; Hd.updateWorldMatrix(true, true); Hd.getWorldQuaternion(_q0);
  const f = R.f.clone().applyQuaternion(_q0), n = R.n.clone().applyQuaternion(_q0), ax = f.clone().cross(n).normalize();
  for (const fn of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) for (let j = 1; j <= 3; j++) { const nm = side + 'Hand' + fn + j, b = ch.bones[nm]; if (!b) continue;
    b.quaternion.slerp(ch.restLocal[nm].q, k); b.updateWorldMatrix(false, true);   // 先把手指拉直（T-pose 手指是直的）/ straighten first
    if (fn === 'Index' || fn === 'Middle') continue;
    const a = (fn === 'Thumb' ? CURL_T : CURL) * k * (j === 1 ? 1.15 : 1); _q1.setFromAxisAngle(ax, a); b.getWorldQuaternion(_q2); _q1.multiply(_q2); b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(_q1)); b.updateWorldMatrix(false, true); }
}
// 手伸到 want（掌心位置）：先完整 IK 修三次找手腕目標，再由 replay() 重放動作、照 k 過渡（s03r 的 slap 做法）
function reach(ch, items, k, replay) {
  if (k <= 0) return; const tg = [];
  for (const it of items) { replay(); const wr = it.want.clone().addScaledVector(it.F, -.05);
    for (let i = 0; i < 3; i++) { armIK(ch, it.side, wr, it.pole); orientHand(ch, it.side, it.F, it.N); wr.add(it.want.clone().sub(palmPos(ch, it.side, _pc))); }
    tg.push([it, wr]); }
  replay(); for (const [it, wr] of tg) { armIK(ch, it.side, wr, it.pole, k); orientHand(ch, it.side, it.F, it.N, k); if (it.v) curlV(ch, it.side, k); }
}
const YA_OUT = .27, YA_UP = .14, YA_FWD = .1;   // 比 YA 的手：頭骨往外 27 公分、往上 14 公分、往前 10 公分（在臉旁邊，不擋臉）
function yaItems(ch, sides, ry) {
  ch.bones.Head.getWorldPosition(_v); const fd = fwdOf(ry), out = [];
  for (const s of sides) { const R = s === 'Right' ? rightOf(ry) : rightOf(ry).negate();
    out.push({ side: s, want: _v.clone().addScaledVector(R, YA_OUT).add(V(0, YA_UP, 0)).addScaledVector(fd, YA_FWD), F: V(0, 1, 0).addScaledVector(R, .3).normalize(), N: fd.clone(), pole: R.clone().add(V(0, -1, 0)).addScaledVector(fd, -.3), v: true }); }
  return out;
}
function runSpeed(ch) {   // run 動作本身的地面速度（著地那隻腳往後滑的速度，取中位數）/ ground speed of the in-place run
  ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0); const D = ch.clips.run.duration, N = 90, L = [], R = [];
  for (let i = 0; i <= N; i++) { ch.play('run', D * i / N); L.push(ch.bones.LeftFoot.getWorldPosition(V(0, 0, 0))); R.push(ch.bones.RightFoot.getWorldPosition(V(0, 0, 0))); }
  let lo = 1e9; for (const p of [...L, ...R]) lo = Math.min(lo, p.y); const sp = [];
  for (const Fo of [L, R]) for (let i = 0; i < N; i++) if (Fo[i].y < lo + .025 && Fo[i + 1].y < lo + .025) sp.push((Fo[i].z - Fo[i + 1].z) / (D / N));
  sp.sort((a, b) => a - b); return { v: sp.length ? sp[sp.length >> 1] : 2.4, n: sp.length, lo };
}
function landTimes(ch) {   // jump 動作裡腳落地的時間（水花用）/ when the feet land in the jump clip
  ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0); const D = ch.clips.jump.duration, N = 120, ys = [];
  for (let i = 0; i <= N; i++) { ch.play('jump', D * i / N, { loop: false }); ys.push(Math.min(ch.bones.LeftFoot.getWorldPosition(_v).y, ch.bones.RightFoot.getWorldPosition(_v).y)); }
  const lo = Math.min(...ys), out = []; let air = false;
  for (let i = 0; i <= N; i++) { if (ys[i] > lo + .07) air = true; else if (air && ys[i] < lo + .02) { out.push(D * i / N); air = false; } }
  return { land: out, lo, hi: Math.max(...ys) };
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

  // ════════ 小畫面舞台 P：2D 背景畫＋3D 骨架角色（四格、泡泡共用）/ the mini stage: painted backdrop + rigged kids ════════
  const PS = new THREE.Scene(); PS.background = C('#000000');
  const pHemi = new THREE.HemisphereLight('#ffffff', '#888888', 1), pKey = new THREE.DirectionalLight('#ffffff', 2), pLamp = new THREE.PointLight('#ffd890', 0, 7, 1.6);
  pKey.castShadow = true; pKey.shadow.mapSize.set(1024, 1024); Object.assign(pKey.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 30 }); pKey.shadow.bias = -.0004; pKey.shadow.normalBias = .02;
  PS.add(pHemi, pKey, pKey.target, pLamp);
  const pCam = new THREE.PerspectiveCamera(30, MW / MH, .05, 100);
  const BD = {}; for (const k of Object.keys(PIC)) { const cv = document.createElement('canvas'); cv.width = 1254; cv.height = 1080; PIC[k](cv.getContext('2d'), 1254, 1080); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; BD[k] = tx; }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false })); back.position.z = -6; PS.add(back);
  const shPl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .3 })); shPl.rotation.x = -Math.PI / 2; shPl.position.y = .003; shPl.receiveShadow = true; PS.add(shPl);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(12, 6.3), new THREE.MeshStandardMaterial({ color: '#46b4e0', transparent: true, opacity: .5, roughness: .12, depthWrite: false }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, .06, -2.85); PS.add(water);
  const spr = (col, n) => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; PS.add(s); return s; });
  const drops = spr('#ffffff', 14), flies = spr('#fff0a0', 12);
  const mini = {}; for (const k of Object.keys(PIC)) { const cv = document.createElement('canvas'); cv.width = MW; cv.height = MH; mini[k] = cv; }

  // ════════ 骨架角色 / the rigged cast ════════
  const CODE = { K: 'KT', A: 'AT', M: 'MT', L: 'LT', C1: 'C1T', C2: 'C2T', T: 'TT' }, CAST = {}, HOFF = {};
  for (const [id, code] of Object.entries(CODE)) CAST[id] = await loadCast(G, code, id === 'K' || id === 'A' ? ['idle', 'wave', 'cheer', 'jump', 'run'] : ['idle', 'wave', 'cheer', 'jump']);
  CAST.G = await loadCast(PS, 'GT', ['idle']);
  const SEED = { K: 1, A: 4, M: 2, L: 3, C1: 5, C2: 6, T: 7, G: 8 }, PH = { K: 0, A: .9, M: 1.7, L: 2.4, C1: .5, C2: 1.3, T: 2.9, G: 1.1 };
  const INFO = { head: {} };
  for (const [id, ch] of Object.entries(CAST)) { ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0); ch.play('idle', 0); const hy = ch.bones.Head.getWorldPosition(_v).y; HOFF[id] = (id === 'T' ? 1.62 : 1.45) + .2 - hy; INFO.head[id] = +hy.toFixed(3); }
  const RUN = runSpeed(CAST.K), JUMP = landTimes(CAST.A), JD = CAST.K.clips.jump.duration;
  Object.assign(INFO, { run: RUN, jump: JUMP, dur: Object.fromEntries(Object.entries(CAST.K.clips).map(([k, c]) => [k, c.duration])) }); window.S05R_INFO = INFO;
  const GATE = ['K', 'A', 'M', 'L', 'C1', 'C2', 'T'];
  function act(id, x, z, ry, anim, t, o = {}) { const ch = CAST[id]; ch.obj.visible = true; ch.obj.position.set(x, o.y || 0, z); ch.obj.rotation.set(0, ry, 0); ch.play(anim, t, { mix: o.mix || null, loop: o.loop !== false }); }
  // 臉：唱歌（lip＝這段要對嘴的句子開始秒數）→ 張嘴對嘴；否則照 mood。每個人都會眨眼。
  function look(id, st, lip = null, mood = 'happy') { const ch = CAST[id], b = ch.blinkAt(st, SEED[id]);
    if (lip !== null && lipLine(st, lip)) ch.face.set(b ? 'blink' : 'base', mouthAt(SONG.cues, st, [lip]));
    else if (mood === 'happy') ch.face.set(b ? 'blink' : 'happy', 'happy'); else ch.face.set(b ? 'blink' : 'base', 'base'); }

  const hd = lightNet(G, { size: .46, width: .013 }); GATE.forEach(id => hd.point(id, V(0, 0, 0), id === 'K' ? '#9fd0ff' : '#ffe08a')); hd.point('gate', V(0, 4.75, 0), '#fff0c0'); hd.pts.gate.base = 1.1;
  [['T', 'L'], ['L', 'K'], ['K', 'C1'], ['C1', 'A'], ['A', 'M'], ['M', 'C2'], ['K', 'A'], ['L', 'C1'], ['C1', 'M'], ['T', 'K'], ['A', 'C2'], ['C1', 'T'], ['C1', 'L']].forEach(([a, b]) => hd.line(a, b));
  const dotAt = id => { CAST[id].bones.Head.getWorldPosition(_v); const p = hd.pts[id]; p.p.set(_v.x, _v.y + HOFF[id], _v.z); p.s.position.copy(p.p); };
  function pulseNet(n, st, amt = 1) { const b = beatP(st); for (const Q of Object.values(n.pts)) if (Q.s.visible) Q.s.scale.multiplyScalar(1 + .5 * amt * b);
    for (const L of Object.values(n.lines)) if (L.m.visible) { L.m.scale.x = L.m.scale.z = 1 + .9 * amt * b; L.m.material.opacity = .55 + .45 * b; } }
  function env(n, morning = false) {
    if (morning) { setSky(sky, { top: '#4a9cec', mid: '#b4dcff', bot: '#eef8ff', sunDir: V(.55, .5, -.7), sunCol: '#fff6d8', sunSize: .012, sunGlow: .3 });
      gL.key.color.set('#fff0d4'); gL.key.intensity = 3.0; gL.hemi.color.set('#e4f2ff'); gL.hemi.groundColor.set('#a89878'); gL.hemi.intensity = 1.25; n = 0;
    } else { setSky(sky, { top: mix('#5868ac', '#0b1130', n), mid: mix('#f29658', '#242a62', n), bot: mix('#ffd08a', '#5a4a80', n), sunDir: V(-.06, .05 - .3 * n, -1), sunCol: '#ffd9a0', sunSize: .02 * (1 - n), sunGlow: .6 * (1 - n) });
      gL.key.color.set(mix('#ffae6c', '#8c9ce0', n)); gL.key.intensity = lerp(2.6, 1.0, n); gL.hemi.color.set(mix('#ffc9a0', '#6a78c0', n)); gL.hemi.groundColor.set(mix('#6a5040', '#2a2a48', n)); gL.hemi.intensity = lerp(.95, .85, n); }
    stars.material.opacity = n; lampM.emissiveIntensity = 1.1 * n; lamps.forEach(l => l.intensity = 9 * n); G.userData.nb.material.emissiveIntensity = .12 * n; G.userData.winM.emissiveIntensity = .0; G.userData.winM.color.set(mix('#9cc4e8', '#2a3350', n));
    gL.fill.intensity = 0;
  }

  // ── #19 夕陽 See you：圍成弧形，一個接一個開始揮手；Kai、Angela 唱第 19 句 / the sunset goodbye
  const ARC = [['T', -2.9, 1.0], ['L', -1.95, 1.9], ['K', -.95, 2.35], ['C1', 0, 1.35], ['A', .95, 2.35], ['M', 1.95, 1.9], ['C2', 2.9, 1.1]];
  const WAVE0 = { K: 94.5, A: 94.62, L: 94.85, M: 95.0, T: 95.2, C1: 95.45, C2: 95.65 };
  function goodbye(st, lipOn) { for (const [id, x, z] of ARC) { const ry = face(x, z, x * .35, 7.5), w = ease(clamp((st - WAVE0[id] + .3) / .45));
      act(id, x, z, ry, 'idle', st + PH[id], { mix: w > 0 ? { name: 'wave', t: st - WAVE0[id] + PH[id] * .2, w } : null });
      look(id, st, lipOn && (id === 'K' || id === 'A') ? 94.8 : null); dotAt(id); } }
  // ── #20 合照：排一排，比 YA（armIK 把手放在臉旁）或歡呼；99.3 拍下去就停格 / the group photo
  const ROW = [['T', -2.85, 1.15], ['C2', -1.9, 1.65], ['L', -.95, 1.35], ['K', 0, 1.75], ['A', .95, 1.4], ['M', 1.9, 1.7], ['C1', 2.85, 1.3]];
  const YA = { T: ['Right'], L: ['Right'], K: ['Right'], A: ['Left'], M: ['Right', 'Left'] }, CHEER = { C2: 1, C1: 1 };
  function photo(fz) { ROW.forEach(([id, x, z], i) => { const ry = face(x, z, x * .25, 9), t0 = 98.62 + i * .035, k = ease(prog(fz, t0, t0 + .32));
      const replay = () => act(id, x, z, ry, 'idle', fz + PH[id], { mix: CHEER[id] && k > 0 ? { name: 'cheer', t: fz - t0 + .25, w: k } : null });
      replay(); if (YA[id]) reach(CAST[id], yaItems(CAST[id], YA[id], ry), k, replay);
      look(id, fz); dotAt(id); }); }
  // ── #26 開學日：Kai 和 Angela 從兩邊跑過來（速度＝run 動作的步幅速度，腳不滑）→ 停下、擊掌（拍點）→ 一起開心跳；其他人揮手 → 歡呼
  const RV = RUN.v, TS = 114.85, DEC = .35, ENDK = V(-.26, 0, 2.2), ENDA = V(.26, 0, 2.2), RYK = .6, RYA = -.6;
  const DIRK = V(2.55, 0, .5).normalize(), DIRA = V(-2.55, 0, .5).normalize();
  const remain = st => st >= TS ? 0 : st > TS - DEC ? RV * (TS - st) ** 2 / (2 * DEC) : RV * (TS - DEC - st) + RV * DEC / 2;
  const HFT = bt(105), JT = bt(105) + .32, CT = V(0, 1.0, 2.2 + .16);   // 擊掌點在胸口高度、往鏡頭 16 公分；兩人站 0.52 m（Q 版手臂只有約 0.34 m，11/29 量過 0.70 m 會差 14 公分）（Q 版手短舉不過頭；放在臉的高度會擋臉）
  const raise = st => st < HFT + .05 ? ease(clamp((st - HFT + .34) / .3)) : 1 - ease(clamp((st - HFT - .05) / .3));
  function slap(ch, side, palmN, k, replay) {
    if (k <= 0) return; const want = CT.clone().addScaledVector(palmN, -.024 - .08 * (1 - k)), Fd   /* 伸手途中兩手多隔一點，碰到才貼齊 */ = V(palmN.x * -.12, 1, .1).normalize();
    reach(ch, [{ side, want, F: Fd, N: palmN, pole: V(-palmN.x * .5, -1, -.2) }], k, replay);
  }
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#fffbe0', transparent: true, depthWrite: false, depthTest: false })); G.add(flash);
  const sparks = []; for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: i % 2 ? '#ffd24a' : '#ffffff', transparent: true, depthWrite: false, depthTest: false })); G.add(s); sparks.push(s); }
  function runner(id, st, end, dir, ryRun, ryEnd, side, palmN, lipOn) {
    const rem = remain(st), w = clamp((st - (TS - DEC)) / DEC), p = end.clone().addScaledVector(dir, -rem), ry = lerp(ryRun, ryEnd, ease(w));
    const tj = st - JT, wj = tj > 0 && tj < JD ? Math.min(1, tj / .2, (JD - tj) / .3) : 0;
    if (tj > 0) p.x += Math.sign(end.x) * .14 * ease(clamp(tj / .35));   // 11/29 穿透檢查：一起跳時手臂甩進對方 5 公分 → 兩人各往外跳開 14 公分
    const replay = () => { if (w < 1) act(id, p.x, p.z, ry, 'run', st - 113.9 + PH[id] * .1, { mix: w > 0 ? { name: 'idle', t: st, w } : null });
      else act(id, p.x, p.z, ry, 'idle', st + PH[id], { mix: wj > 0 ? { name: 'jump', t: tj, w: ease(wj) } : null }); };
    replay(); slap(CAST[id], side, palmN, raise(st), replay);
    look(id, st, lipOn ? 112.9 : null); dotAt(id);
  }
  const OTH = [['T', -2.6, .55], ['C1', -1.8, .9], ['L', -1.0, 1.1], ['M', 1.0, 1.1], ['C2', 1.8, .9]];
  function others(st, lipOn) { OTH.forEach(([id, x, z], i) => { const ry = face(x, z, x * .3, 5.5), w1 = ease(clamp((st - 114.0 - i * .12) / .5)), w2 = ease(clamp((st - HFT - .05 - i * .06) / .4));
    if (w2 > 0) act(id, x, z, ry, 'wave', st - 114.0 + PH[id] * .2, { mix: { name: 'cheer', t: st - HFT + PH[id] * .1, w: w2 } });
    else act(id, x, z, ry, 'idle', st + PH[id], { mix: w1 > 0 ? { name: 'wave', t: st - 114.0 + PH[id] * .2, w: w1 } : null });
    look(id, st, lipOn && (id === 'M' || id === 'L') ? 112.9 : null); dotAt(id); }); }

  // ════════ 小畫面：每一格的人和動作 / what happens inside each mini picture ════════
  const LT = { day: ['#e8f6ff', '#f6dfa4', 1.35, '#fff2d8', 2.6, [3, 6, 5]], sunset: ['#ffc9a0', '#4a3050', 1.0, '#ffa868', 2.4, [-6, 2.6, 3]], night: ['#7f8ed8', '#1e2c44', .85, '#9aaae8', .9, [2, 6, 4]], room: ['#fff8ec', '#c9a77a', 1.4, '#fff2d8', 1.8, [2, 6, 5]] };
  function stage(name, who, light, bubble, st) {
    for (const id of Object.keys(CAST)) { const o = CAST[id].obj; if (who.includes(id)) { if (o.parent !== PS) PS.add(o); o.visible = true; } else if (o.parent === PS) o.visible = false; }
    const [hs, hg, hi, kc, ki, kp] = LT[light]; pHemi.color.set(hs); pHemi.groundColor.set(hg); pHemi.intensity = hi; pKey.color.set(kc); pKey.intensity = ki; pKey.position.set(...kp); pKey.target.position.set(0, .8, -.3);
    pLamp.intensity = 0; water.visible = name === 'beach'; drops.forEach(s => s.visible = false); flies.forEach(s => s.visible = false);
    const d0 = bubble ? 5.4 : 4.4, cz = d0 - .18 * prog(st, bubble ? 102.9 : 105.4, bubble ? 105.4 : 108.2), cy = bubble ? 1.0 : .95;
    pCam.aspect = MW / MH; pCam.fov = 30; pCam.position.set(0, cy, cz); pCam.updateProjectionMatrix(); pCam.lookAt(0, cy, -10);
    const d = cz - back.position.z, hh = 2 * d * Math.tan(15 * Math.PI / 180); back.scale.set(hh * MW / MH, hh, 1); back.position.set(0, cy, -6); back.material.map = BD[name]; back.material.needsUpdate = true;
    return { bw: hh * MW / MH, bh: hh, cy };
  }
  function shoot(name) { renderer.setViewport(0, 0, MW, MH); renderer.render(PS, pCam); const c = mini[name].getContext('2d'); c.drawImage(renderer.domElement, 0, H - MH, MW, MH, 0, 0, MW, MH); renderer.setViewport(0, 0, W, H); }
  const SCN = {
    beach(st, bubble) {   // Angela 在淺水裡一直跳（落地濺水花），紫衣同學歡呼 / Angela hops in the shallows, splashing; C1 cheers
      stage('beach', ['A', 'C1'], 'day', bubble, st);
      const ta = st - 103.0 + .2, jt = ((ta % JD) + JD) % JD;
      act('A', -.42, -.3, .3, 'jump', jt); look('A', st); act('C1', .5, -.4, -.3, 'cheer', st + PH.C1); look('C1', st);
      for (const lt of JUMP.land) { const age = jt - lt; if (age < 0 || age > .55) continue; const ft = CAST.A.bones.LeftFoot.getWorldPosition(V(0, 0, 0)).add(CAST.A.bones.RightFoot.getWorldPosition(V(0, 0, 0))).multiplyScalar(.5);
        drops.forEach((s, i) => { const a = i / drops.length * Math.PI * 2 + hash(i) * .5, sp = .5 + hash(i + 20) * .5, u = age / .55; s.visible = true;
          s.position.set(-.42 + Math.cos(a) * sp * .55 * u, .07 + 1.9 * sp * age - 4.9 * age * age, -.3 + Math.sin(a) * sp * .35 * u); s.scale.setScalar(.07 + .05 * hash(i + 7)); s.material.opacity = (1 - u) * .95; if (s.position.y < .05) s.visible = false; }); }
      shoot('beach'); },
    mountain(st) {   // 山上看夕陽：Luke 指著太陽（右手 IK），紅衣同學對鏡頭揮手 / Luke points at the sunset, C2 waves
      const s = stage('mountain', ['L', 'C2'], 'sunset', false, st);
      // 太陽畫在背景左邊；手往「左上偏後」指，從鏡頭看就是指著太陽（直接指向背景會整隻手藏到身體後面）
      const ry = -.6, k = ease(prog(st, 105.75, 106.25));
      const replay = () => act('L', -.45, -.25, ry, 'idle', st + PH.L);
      replay(); if (k > 0) { CAST.L.bones.RightArm.getWorldPosition(_v); const dir = V(-1, .38, -.55).normalize(), want = _v.clone().addScaledVector(dir, .62);
        reach(CAST.L, [{ side: 'Right', want, F: dir, N: V(0, -1, 0), pole: V(0, -1, -.4) }], k, replay); }
      look('L', st); const w = ease(clamp((st - 105.6) / .4)); act('C2', .48, -.3, -.15, 'idle', st + PH.C2, { mix: w > 0 ? { name: 'wave', t: st - 105.6, w } : null }); look('C2', st);
      shoot('mountain'); },
    grandma(st, bubble) {   // 阿嬤家晚上：Kai 在門口對鏡頭揮手，螢火蟲飛 / Kai waves at Grandma's door, fireflies
      stage('grandma', ['K'], 'night', bubble, st); pLamp.position.set(-.9, 2.0, 1.6); pLamp.intensity = 5;
      act('K', .05, -.25, .1, 'wave', st + PH.K * .2); look('K', st);
      flies.forEach((s, i) => { s.visible = true; s.position.set(-2.2 + hash(i) * 4.4 + .25 * Math.sin(st * (.7 + hash(i + 3)) + i), .4 + hash(i + 9) * 1.6 + .15 * Math.sin(st * 1.3 + i * 2), -1.8 + hash(i + 5) * 2.2); s.scale.setScalar(.09); s.material.opacity = .55 + .45 * Math.sin(st * 4 + i * 1.7); });
      shoot('grandma'); },
    vietnam(st) {   // 越南外婆家：Mandy 揮手，外婆的手搭在她肩上 / Mandy waves, Grandma's hand on her shoulder
      stage('vietnam', ['M', 'G'], 'night', false, st); pLamp.position.set(.9, 2.0, 1.6); pLamp.intensity = 5;
      act('M', -.26, -.25, .15, 'wave', st + PH.M * .2); look('M', st);
      const ry = -.35, replay = () => act('G', .4, -.42, ry, 'idle', st + PH.G);
      replay(); CAST.M.bones.LeftArm.getWorldPosition(_v); const want = _v.clone().add(V(.05, .14, .0));   // 11/29：原本壓進 Mandy 上臂 4.3 公分 → 放高、往外
      reach(CAST.G, [{ side: 'Right', want, F: V(-.15, -.35, 1).normalize(), N: V(0, -1, .2).normalize(), pole: V(.3, -1, -.6) }], 1, replay); look('G', st);
      shoot('vietnam'); },
    cls(st) {   // 安親班：Luke 在黑板前對鏡頭揮手 / Luke at cram school, waving
      stage('cls', ['L'], 'room', true, st); act('L', -.35, -.25, .2, 'wave', st + PH.L * .2); look('L', st); shoot('cls'); },
  };

  // ════════ T. 夜晚小鎮 / the night town ════════
  const T = new THREE.Scene(); T.background = C('#0e1430'); T.fog = new THREE.Fog('#121a3a', 60, 240);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(42, 16 / 9, .1, 900);
  const big = lightNet(T, { size: 5.5, width: .13 }); const UP = V(0, 6.2, 0);
  const othersH = tw.group.children.filter(o => o.userData && o.userData.wins && !Object.values(tw.houses).includes(o)), used = new Set();
  const near = (x, z) => { let b = null, bd = 1e9; for (const o of othersH) { if (used.has(o)) continue; const d = Math.hypot(o.position.x - x, o.position.z - z); if (d < bd) { bd = d; b = o; } } used.add(b); return b.position.clone(); };
  const HOME = { kai: PLACES.kai, angela: PLACES.angela, mandy: PLACES.mandy, luke: PLACES.luke, mate5: PLACES.mate5, e1: near(23, 9), e2: near(-25, -13), e3: near(1, -12), e4: near(-2, 13), e5: near(13, -23), f1: near(27, -4), f2: near(-25, 2) };
  for (const [id, p] of Object.entries(HOME)) big.point(id, p.clone().add(UP), id === 'kai' ? '#9fd0ff' : id[0] === 'f' ? '#ffa8c8' : '#ffe08a');
  const TL = [['kai', 'angela'], ['kai', 'mandy'], ['kai', 'luke'], ['kai', 'mate5'], ['kai', 'e3'], ['kai', 'e4'], ['angela', 'e1'], ['angela', 'e5'], ['mandy', 'e2'], ['mandy', 'e3'], ['luke', 'e4'], ['luke', 'e1'], ['mate5', 'e4'], ['mate5', 'e2'], ['e3', 'e5'], ['angela', 'f1'], ['e1', 'f1'], ['mate5', 'f2'], ['mandy', 'f2']];
  TL.forEach(([a, b]) => big.line(a, b));
  const ON = {}, GROW = {}; ['kai', 'angela', 'mandy', 'luke', 'mate5', 'e1', 'e2', 'e3', 'e4', 'e5'].forEach((id, i) => ON[id] = 100.75 + i * .15); ON.f1 = 103.25; ON.f2 = 103.6;
  TL.forEach(([a, b], i) => { const t0 = i < 15 ? 101.5 + i * .16 : 103.5 + (i - 15) * .22; GROW[a + '-' + b] = [t0, t0 + .7]; });

  const post = makePost(renderer, G, gCam);
  const stash = document.createElement('canvas'); stash.width = 1040; stash.height = 585; const sctx = stash.getContext('2d');
  const keys = []; let bub = [], zoomPic = null;
  // 泡泡：Angela 海邊、Kai 阿嬤家、Luke 安親班 / bubbles: Angela at the beach, Kai at Grandma's, Luke at class
  const BUB = [['angela', 'beach', 'at the beach', 60, -250, 103.0], ['kai', 'grandma', "at Grandma's", -330, -245, 103.5], ['luke', 'cls', 'at class', 70, -235, 104.0]];

  function gateShot(st, kc, focus) { post.set({ scene: G, camera: gCam }); camAt(gCam, kc, st);
    if (QCAM) { const q = QCAM.split(',').map(Number); gCam.position.set(q[0], q[1], q[2]); gCam.fov = q[6] || 30; gCam.clearViewOffset(); gCam.updateProjectionMatrix(); gCam.lookAt(q[3], q[4], q[5]); }
    post.set({ focus: gCam.position.distanceTo(V(...focus)), aperture: .0006, maxblur: .004 }); }
  function home() { for (const id of GATE) { const o = CAST[id].obj; if (o.parent !== G) G.add(o); o.visible = true; } }
  function frame(t, st) {
    keys.length = 0; bub = []; zoomPic = null; flash.visible = false; sparks.forEach(s => s.visible = false);
    if (st < 98.55) keys.push('night', 'forever'); else if (st < 100.45) keys.push('together'); else if (st >= 105.4 && st < 108.2) keys.push('anywhere', 'whenever'); else if (st >= 108.2 && st < 110.38) keys.push('apart');
    post.set({ sat: 1, tint: '#ffffff', vig: .3, fade: 0, fadeCol: '#ffffff', t: st, aperture: .0008, maxblur: .004, bloom: .5, threshold: .85, radius: .5 });

    if (st < 96.7) {            // ── #19a 夕陽的校門口，中景：Kai、Angela 揮手唱這句，後面的人一個接一個揮手 / mid shot: Kai and Angela wave and sing
      home(); env(0); goodbye(st, true); hd.update(st, {}, {});
      gateShot(st, [[94.5, [.15, 1.32, 5.7], [0, 1.12, 2.0], 34, 'cut'], [96.7, [.05, 1.3, 5.3], [0, 1.12, 2.0], 33]], [0, 1.2, 2.3]);
      gL.fill.position.copy(gCam.position); gL.fill.color.set('#ffe6c8'); gL.fill.distance = 9; gL.fill.intensity = 3;
      post.set({ tint: '#fff0e0', bloom: .45, threshold: .9, aperture: .0009 });
    } else if (st < 98.55) {    // ── #19b 夕陽變成夜色；頭上的光點一顆顆亮起來，連成線（7）/ sunset turns to night; seven dots light up and join
      home(); const n = ease(prog(st, 96.7, 98.3)); env(n); goodbye(st, false);
      const on = {}, gr = {}; ARC.forEach(([id], i) => on[id] = 97.0 + i * .12); Object.keys(hd.lines).forEach((k, i) => { if (i < 9) gr[k] = [97.5 + i * .09, 98.1 + i * .09]; });
      hd.update(st, on, gr); pulseNet(hd, st, .8);
      gateShot(st, [[96.7, [-2.4, 2.5, 8.7], [0, 1.02, 1.6], 38, 'cut'], [98.55, [-2.1, 2.45, 8.4], [0, 1.02, 1.6], 37.5]], [0, 1.3, 2]);
      gL.fill.position.copy(gCam.position); gL.fill.color.set('#ffe6c8'); gL.fill.distance = 16; gL.fill.intensity = 14 * n;
      post.set({ bloom: lerp(.45, .55, n), threshold: lerp(.9, .8, n) });
    } else if (st < 100.45) {   // ── #20 校門口拍合照：比 YA／歡呼 → 閃光 → 拍立得 / the group photo, the flash, a polaroid
      home(); const fz = Math.min(st, 99.3); env(1); photo(fz);
      const on = {}; ROW.forEach(([id]) => on[id] = 0); hd.update(fz, on, {}); pulseNet(hd, fz, .6);
      gateShot(fz, [[98.55, [0, 1.5, 9.5], [0, 1.52, 1.4], 40.5, 'cut'], [99.3, [0, 1.5, 9.2], [0, 1.52, 1.4], 40.5]], [0, 1.3, 1.5]);
      gL.fill.position.copy(gCam.position); gL.fill.color.set('#fff0dc'); gL.fill.distance = 18; gL.fill.intensity = 22;
      post.set({ bloom: .5, threshold: .82, fade: st < 99.5 ? ease(prog(st, 99.3, 99.42)) : 0 });
      if (st >= 99.5) { gL.fill.intensity = 40; post.set({ vig: .15 }); post.render(); sctx.drawImage(renderer.domElement, 0, 0, W, H, 0, 0, 1040, 585); return; }
    } else if (st < 105.4) {    // ── #21＋#22 夜晚小鎮：每個家亮起一顆光點（10）→ 3D 小畫面泡泡、家人的光點（12）/ the night town, then the bubbles
      if (st >= 102.9) { for (const [, pic, , , , t0] of BUB) if (st >= t0 || ZQ === pic) SCN[pic](st, true); if (ZQ && SCN[ZQ]) { zoomPic = ZQ; return; } }
      post.set({ scene: T, camera: tCam }); big.update(st, ON, GROW); pulseNet(big, st, 1.2);
      const kc = st < 102.9 ? [[100.45, [0, 36, 43], [0, 4, -2], 42, 'cut'], [102.9, [0, 39, 46], [0, 4, -2], 42]] : [[102.9, [1, 31, 40], [0, 3, -1], 42, 'cut'], [105.4, [1, 33, 42], [0, 3, -1], 42]];
      const lk = camAt(tCam, kc, st);
      post.set({ focus: tCam.position.distanceTo(lk), aperture: .0002, maxblur: .002, bloom: .95, threshold: .5, radius: .6, vig: .35 });
      if (st >= 102.9) { tCam.updateMatrixWorld(); bub = BUB.map(([id, pic, label, dx, dy, t0]) => { const p = big.pts[id].p.clone().project(tCam); return { pic, label, ax: (p.x + 1) / 2 * W, ay: (1 - p.y) / 2 * H, dx, dy, k: clamp((st - t0) / .35) }; }); }
    } else if (st < 108.2) {    // ── #23 四格：先算 3D 小畫面，再由 under() 貼進格子 / the four panels: render the minis, under() lays them out
      PANELS.forEach(([pic], i) => { if (st >= 105.4 + i * .3 || ZQ === pic) SCN[pic](st, false); }); if (ZQ && SCN[ZQ]) zoomPic = ZQ; return;
    } else if (st < 113.9) { return;   // ── #24–#26a 地圖（2D，畫在 under）/ the map, drawn in under()
    } else {                    // ── #26b 開學日早上的校門口：Kai 和 Angela 跑向對方、擊掌、開心跳；大家都在 / first morning back
      home(); env(0, true); const close = st >= 115.0;
      runner('K', st, ENDK, DIRK, Math.atan2(DIRK.x, DIRK.z), RYK, 'Left', V(1, 0, 0), close);
      runner('A', st, ENDA, DIRA, Math.atan2(DIRA.x, DIRA.z), RYA, 'Right', V(-1, 0, 0), close);
      others(st, close);
      if (QS.get('dbg')) { const pk = palmPos(CAST.K, 'Left', V(0, 0, 0)), pa = palmPos(CAST.A, 'Right', V(0, 0, 0)), sk = CAST.K.bones.LeftArm.getWorldPosition(V(0, 0, 0)), sa = CAST.A.bones.RightArm.getWorldPosition(V(0, 0, 0));
        const r = v => v.toArray().map(x => +x.toFixed(3)); window.S05R_DBG = { pk: r(pk), pa: r(pa), gap: +pk.distanceTo(pa).toFixed(3), toCT: [+pk.distanceTo(CT).toFixed(3), +pa.distanceTo(CT).toFixed(3)], sk: r(sk), sa: r(sa), reachK: +sk.distanceTo(CT).toFixed(3) }; }
      const f = st >= HFT - .03 && st < HFT + .32 ? (st - HFT + .03) / .35 : -1;
      if (f >= 0) { flash.visible = true; flash.position.copy(CT); flash.scale.setScalar(.18 + .34 * Math.sin(Math.min(1, f * 2.2) * Math.PI / 2)); flash.material.opacity = 1 - f * f;
        sparks.forEach((s, i) => { const a = i * Math.PI / 4 + .3, r = .1 + .34 * f; s.visible = true; s.position.set(CT.x + Math.cos(a) * r, CT.y + Math.sin(a) * r, CT.z + .02); s.scale.setScalar(.13 * (1 - f * .6)); s.material.opacity = 1 - f; }); }
      const on = {}, gr = {}; GATE.forEach(id => on[id] = 113.9); [['C1', 'T'], ['T', 'L'], ['L', 'K'], ['K', 'A'], ['A', 'M'], ['M', 'C2'], ['C1', 'L'], ['T', 'K'], ['A', 'C2']].forEach(([a, b], i) => gr[a + '-' + b] = [114.2 + i * .12, 114.8 + i * .12]);
      hd.update(st, on, gr); pulseNet(hd, st); if (close) Object.values(hd.lines).forEach(L => L.m.visible = false);   // 近景不畫線（線橫在畫面上方太亮）
      if (!close) gateShot(st, [[113.9, [.2, 1.5, 9.4], [0, 1.25, 1.6], 39, 'cut'], [115.0, [.1, 1.48, 8.9], [0, 1.2, 1.7], 37.5]], [0, 1.2, 2.0]);
      else gateShot(st, [[115.0, [.05, 1.25, 5.75], [0, 1.0, 2.2], 40, 'cut'], [116.5, [0, 1.25, 5.45], [0, 1.0, 2.2], 39]], [0, 1.1, 2.4]);   // 擊掌點在畫面中間，不被字幕蓋
      gL.fill.position.copy(gCam.position); gL.fill.color.set('#fff4e4'); gL.fill.distance = 9; gL.fill.intensity = close ? 4 : 0;
      post.set({ sat: 1.06, tint: '#fffaf0', bloom: .4, threshold: .92, vig: .22, fade: clamp(1 - (st - 113.9) / .35), fadeCol: '#fffae1' });
    }
    post.render();
  }

  function under(c, st) {
    if (zoomPic) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.drawImage(mini[zoomPic], (W - MW * H / MH) / 2, 0, MW * H / MH, H); return; }
    if (st >= 99.5 && st < 100.45) {
      c.fillStyle = '#141a38'; c.fillRect(0, 0, W, H); const k = clamp((st - 99.5) / .4), s = lerp(1.12, 1, easeOut(k));
      c.save(); c.translate(760, 440); c.rotate(lerp(.01, -.035, easeOut(k))); c.scale(s, s); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.fillStyle = '#fffdf6'; c.fillRect(-548, -322, 1096, 720); c.shadowColor = 'transparent';
      c.drawImage(stash, -520, -294); c.fillStyle = '#4a3a3e'; c.font = F(54); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('See you soon!', 0, 344); c.restore();
      c.fillStyle = `rgba(255,255,255,${1 - clamp((st - 99.5) / .3)})`; c.fillRect(0, 0, W, H);
    } else if (st >= 105.4 && st < 108.2) drawPanels(c, st, mini);
    else if (st >= 108.2 && st < 113.9) drawMap(c, st);
  }
  function overlay(c, t, st) {
    if (zoomPic) return;
    if (st >= 100.45 && st < 105.4) calendar(c, 60, 56, 'JULY', 'JUNE', prog(st, 100.7, 101.35));
    if (st >= 110.38 && st < 112.9) { c.save(); c.globalAlpha = clamp((st - 110.38) / .25) * clamp((112.9 - st) / .2); calendar(c, 60, 56, 'AUGUST', 'JULY', prog(st, 110.9, 111.55)); c.restore(); }
    for (const b of bub) { if (b.k <= 0) continue; const bw = 300, bh = 236, x = clamp(b.ax + b.dx, 320, W - bw - 30), y = clamp(b.ay + b.dy, 40, 800 - bh), s = .5 + .5 * backOut(b.k);
      c.save(); c.globalAlpha = Math.min(1, b.k * 2); c.strokeStyle = 'rgba(255,253,246,.95)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.ax, b.ay); c.lineTo(x + bw / 2, y + bh / 2); c.stroke();
      c.translate(x + bw / 2, y + bh / 2); c.scale(s, s); c.translate(-bw / 2, -bh / 2); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 20; c.shadowOffsetY = 6; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(0, 0, bw, bh, 26); c.fill(); c.shadowColor = 'transparent';
      c.save(); c.beginPath(); c.roundRect(12, 12, bw - 24, 160, 18); c.clip(); c.drawImage(mini[b.pic], 0, MH * .24, MW, MW / 1.725, 12, 12, bw - 24, 160); c.restore();
      c.fillStyle = '#3b2a2e'; c.font = F(36); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.label, bw / 2, 204); c.restore(); }
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay, under };
}
