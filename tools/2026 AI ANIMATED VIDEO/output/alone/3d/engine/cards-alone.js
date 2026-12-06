// cards-alone.js — 〈Alone〉A01–A09 程式圖卡（由 cards.js 載入）/ the Alone code-drawn meaning cards
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const half = (c, w, h, fL, fR) => { c.save(); c.beginPath(); c.rect(0, 0, w / 2 - 3, h); c.clip(); fL(w / 2 - 3, h); c.restore();
  c.fillStyle = '#e3d6bd'; c.fillRect(w / 2 - 3, 0, 6, h); c.save(); c.translate(w / 2 + 3, 0); c.beginPath(); c.rect(0, 0, w / 2 - 3, h); c.clip(); fR(w / 2 - 3, h); c.restore(); };
function heartPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * .3); c.bezierCurveTo(x - s * .6, y - s * .2, x - s * .4, y - s * .75, x, y - s * .38); c.bezierCurveTo(x + s * .4, y - s * .75, x + s * .6, y - s * .2, x, y + s * .3); c.closePath(); }
// 小人：頭、頭髮、衣服、腿、表情（1 開心、-1 難過）/ a tiny kid with a mood
function kid(c, x, y, s, col = '#c8352e', mood = 1, hair = '#2a2024') {
  c.fillStyle = '#f1c9a5'; c.beginPath(); c.arc(x, y - s * .78, s * .16, 0, 7); c.fill(); c.fillStyle = hair; c.beginPath(); c.arc(x, y - s * .82, s * .17, Math.PI, 0); c.fill();
  c.fillStyle = col; c.fillRect(x - s * .15, y - s * .62, s * .3, s * .36); c.fillStyle = '#4a5a7a'; c.fillRect(x - s * .13, y - s * .26, s * .1, s * .26); c.fillRect(x + s * .03, y - s * .26, s * .1, s * .26);
  c.fillStyle = '#2a2026'; c.beginPath(); c.arc(x - s * .06, y - s * .8, Math.max(1.5, s * .02), 0, 7); c.arc(x + s * .06, y - s * .8, Math.max(1.5, s * .02), 0, 7); c.fill();
  c.strokeStyle = '#3a2a25'; c.lineWidth = Math.max(2, s * .02); c.beginPath();
  if (mood > 0) c.arc(x, y - s * .74, s * .05, .2, Math.PI - .2); else c.arc(x, y - s * .68, s * .05, Math.PI + .3, -.3); c.stroke(); }
const dot = (c, x, y, r, col, glow = 24) => { c.save(); c.shadowColor = col; c.shadowBlur = glow; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); };
const glowLine = (c, x0, y0, x1, y1, k, col = '#ffe08a', w = 6) => { if (k <= 0) return; c.save(); c.shadowColor = col; c.shadowBlur = 18; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); c.stroke(); c.restore(); };
const night = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b2350'); g.addColorStop(1, '#3a3f78'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
const paper = (c, w, h) => { c.fillStyle = '#f6efe0'; c.fillRect(0, 0, w, h); };
const big = (c, txt, x, y, px, col) => { c.fillStyle = col; c.font = `900 ${px}px "Comic Relief",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y); };

export const PROG = {
  none() {},
  // #1 lost：小人在打結的線團裡繞圈、頭上一個問號 / a tiny kid wandering in a tangled scribble
  'A01-lost'(c, w, h, t) { paper(c, w, h);
    const P = u => [w * (.5 + .34 * Math.sin(u * 2.1) * Math.cos(u * .7)), h * (.5 + .28 * Math.sin(u * 1.3 + 1) * Math.cos(u * .9))];
    c.strokeStyle = '#9a8aaa'; c.lineWidth = 4; c.beginPath(); for (let u = 0; u < 18; u += .05) { const [x, y] = P(u); u ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    const [x, y] = P(t * 1.1); kid(c, x, y + h * .15, h * .32, '#3a7ad8', -1);
    big(c, '?', x + h * .16, y - h * .16 + Math.sin(t * 5) * 4, h * .16, '#e0475a'); },
  // #2 know：頭上的問號變成燈泡 / a question mark turns into a light bulb
  'A02-know'(c, w, h, t, k) { paper(c, w, h); kid(c, w * .36, h * .98, h * .72, '#e8743a', 1, '#4a3428');
    const x = w * .68, y = h * .3;
    if (k < .5) big(c, '?', x, y + Math.sin(t * 6) * 6, h * .42, '#e0475a');
    else { c.save(); c.translate(x, y); c.shadowColor = '#ffd84d'; c.shadowBlur = 50; c.fillStyle = '#ffe36a'; c.beginPath(); c.arc(0, 0, h * .14, 0, 7); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#9a8a7a'; c.fillRect(-h * .06, h * .12, h * .12, h * .08); c.strokeStyle = '#f2b23a'; c.lineWidth = 5;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * h * .19, Math.sin(a) * h * .19); c.lineTo(Math.cos(a) * h * .26, Math.sin(a) * h * .26); c.stroke(); } c.restore(); } },
  // #3 mind：頭裡的齒輪轉歪、冒煙＋體溫計升到 38.5 / wobbling gears in the head + a rising thermometer
  'A03-mind'(c, w, h, t, k) { half(c, w, h, (W, H) => { paper(c, W, H);
      c.fillStyle = '#f1c9a5'; c.beginPath(); c.arc(W / 2, H * .58, H * .32, 0, 7); c.fill();
      const gear = (x, y, r, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillRect(-r * .18, -r * 1.25, r * .36, r * .4); }
        c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#f1c9a5'; c.beginPath(); c.arc(0, 0, r * .35, 0, 7); c.fill(); c.restore(); };
      const wob = Math.sin(t * 9) * .3 * k; gear(W * .42, H * .54, H * .1, t * 2 + wob, '#8a8a9a'); gear(W * .6, H * .66, H * .08, -t * 2.6 - wob, '#a07a5a');
      for (let i = 0; i < 3; i++) { const p = (t * .6 + i / 3) % 1; c.fillStyle = `rgba(150,150,160,${.6 * (1 - p)})`; c.beginPath(); c.arc(W * (.42 + i * .1), H * (.24 - p * .2), 8 + p * 14, 0, 7); c.fill(); } },
    (W, H) => { paper(c, W, H); const x = W * .38, top = H * .1, bot = H * .76, v = Math.min(1, t / 1.0);   /* 12/03：和場景裡的額溫槍同步（卡片出現後 1 秒內升到 38.5） */
      c.fillStyle = '#fff'; c.strokeStyle = '#7a8a9a'; c.lineWidth = 4; c.beginPath(); c.roundRect(x - 14, top, 28, bot - top, 14); c.fill(); c.stroke();
      c.beginPath(); c.arc(x, bot + 14, 24, 0, 7); c.fillStyle = '#e0475a'; c.fill(); c.stroke();
      const lvl = bot - (bot - top) * (.25 + .6 * v); c.fillStyle = '#e0475a'; c.fillRect(x - 7, lvl, 14, bot - lvl + 6);
      c.fillStyle = '#c8352e'; c.font = `900 ${H * .11}px "Comic Relief",sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText((36.5 + 2 * v).toFixed(1) + '°', x + 30, lvl); }); },
  // #4 let go：兩隻手從兩邊伸過來、緊緊握住 / two hands reach in and hold on tight
  'A04-let-go'(c, w, h, t, k) { paper(c, w, h); const g = ease(Math.min(1, k * 2.2)), cx = w / 2, cy = h * .58;
    const arm = (d, col) => { const x = cx + d * (w * .4 - w * .3 * g); c.fillStyle = col;
      if (d < 0) c.fillRect(0, cy - h * .07, x, h * .14); else c.fillRect(x, cy - h * .07, w - x, h * .14);
      c.fillStyle = '#f1c9a5'; c.beginPath(); c.ellipse(x, cy, h * .13, h * .11, 0, 0, 7); c.fill(); };
    arm(-1, '#3a7ad8'); arm(1, '#e8743a');
    if (g > .95) { const p = 1 + .1 * Math.sin(t * 6); c.save(); c.translate(cx, cy - h * .3); c.scale(p, p); heartPath(c, 0, 0, h * .24); c.fillStyle = '#ff5a7a'; c.fill(); c.restore(); } },
  // #5 night / forever：月亮和時鐘，指針一直走、天慢慢亮 / moon and clock; the hands run and dawn comes
  'A05-night-forever'(c, w, h, t, k) { const day = clamp((k - .55) / .45);
    c.fillStyle = `rgb(${27 + 190 * day},${35 + 170 * day},${80 + 150 * day})`; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(255,246,200,${1 - day})`; c.beginPath(); c.arc(((i * 137) % 97) / 97 * w * .45, ((i * 61) % 89) / 89 * h * .8, 2, 0, 7); c.fill(); }
    dot(c, w * .22, h * (.3 + .45 * day), h * .12, `rgba(255,243,196,${1 - day * .85})`, 30); if (day > 0) dot(c, w * .18, h * (1.1 - .55 * day), h * .13, '#ffcf4a', 40);
    const x = w * .7, y = h * .5, r = h * .32; c.fillStyle = '#fff'; c.strokeStyle = '#5a4636'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillStyle = '#5a4636'; c.beginPath(); c.arc(x + Math.cos(a) * r * .82, y + Math.sin(a) * r * .82, 3, 0, 7); c.fill(); }
    const hr = (11 + 7 * k) / 12 * Math.PI * 2 - Math.PI / 2, mn = (k * 7 % 1) * Math.PI * 2 - Math.PI / 2; c.lineCap = 'round';
    c.lineWidth = 8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(hr) * r * .5, y + Math.sin(hr) * r * .5); c.stroke();
    c.lineWidth = 5; c.strokeStyle = '#c8352e'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(mn) * r * .75, y + Math.sin(mn) * r * .75); c.stroke(); },
  // #6 together：兩個小人頭上的光點拉出一條發光的線 / a glowing line joins two kids
  'A06-together'(c, w, h, t, k) { night(c, w, h); kid(c, w * .24, h * .95, h * .6, '#3a7ad8', 1); kid(c, w * .76, h * .95, h * .6, '#e8743a', 1, '#4a3428');
    dot(c, w * .24, h * .2, 12, '#ffe08a'); dot(c, w * .76, h * .2, 12, '#ffe08a'); glowLine(c, w * .24, h * .2, w * .76, h * .2, ease(clamp(k * 1.6)));
    if (k > .62) { const p = 1 + .08 * Math.sin(t * 6); c.save(); c.translate(w / 2, h * .32); c.scale(p, p); heartPath(c, 0, 0, h * .16); c.fillStyle = '#ff7a8a'; c.fill(); c.restore(); } },
  // #7 alone（大卡，全片只出現一次）：一個人在黑暗裡 → 四周亮起朋友、連線 → alone 被畫掉、變成 not alone
  'A07-alone'(c, w, h, t, k) { night(c, w, h); const cx = w / 2, top = h * .3, F = [[.15, .5, '#e8743a', '#4a3428'], [.85, .5, '#f2c230', '#2a2024'], [.3, .9, '#4aa84a', '#5a3a28'], [.7, .9, '#9a6ad8', '#2a2024']];
    const a1 = clamp((k - .15) / .45);
    F.forEach(([x, y, col, hair], i) => { const kk = clamp(a1 * 4 - i); if (kk <= 0) return; c.globalAlpha = kk; kid(c, w * x, h * y, h * .3, col, 1, hair); c.globalAlpha = 1;
      dot(c, w * x, h * y - h * .34, 7, '#ffe08a'); glowLine(c, cx, top, w * x, h * y - h * .34, ease(kk), '#ffe08a', 4); });
    dot(c, cx, top, 10, '#ffe08a'); kid(c, cx, h * .82, h * .4, '#3a7ad8', a1 > .25 ? 1 : -1);
    c.font = `800 ${h * .12}px "Comic Relief",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const wy = h * .11, done = k > .8; c.fillStyle = done ? '#ffe08a' : '#fff4d8'; c.fillText(done ? 'not alone' : 'alone', cx, wy);
    const s = clamp((k - .62) / .15); if (!done && s > 0) { const tw = c.measureText('alone').width; c.strokeStyle = '#e0475a'; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - tw / 2 - 8, wy); c.lineTo(cx - tw / 2 - 8 + (tw + 16) * s, wy); c.stroke(); } },
  // #9 anywhere / whenever：轉動的地球插上定位點＋三個時間不同的時鐘 / pins on a turning globe + three clocks
  'A08-anywhere-whenever'(c, w, h, t, k) { half(c, w, h, (W, H) => { c.fillStyle = '#dff0fb'; c.fillRect(0, 0, W, H); const x = W / 2, y = H * .55, r = H * .34;
      c.fillStyle = '#5aa7d6'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = '#6fb04a';
      const sp = (t * 18) % (r * 2); [[-.5, -.3, .35, .25], [.2, .1, .4, .3], [-.2, .45, .3, .15]].forEach(([a, b, cw, ch]) => { for (const o of [-r, r]) { c.beginPath(); c.ellipse(x + a * r + sp + o, y + b * r, cw * r, ch * r, 0, 0, 7); c.fill(); } }); c.restore();
      [[-.3, -.2], [.35, .15], [0, .5]].forEach(([a, b], i) => { if (k * 3 < i) return; const px = x + a * r, py = y + b * r - 14; c.fillStyle = '#e0475a'; c.beginPath(); c.arc(px, py, 10, 0, 7); c.fill();
        c.beginPath(); c.moveTo(px - 8, py + 4); c.lineTo(px + 8, py + 4); c.lineTo(px, py + 18); c.fill(); }); },
    (W, H) => { paper(c, W, H); [[.3, .3, 0, '#fff7d6'], [.72, .3, .35, '#ffe3b0'], [.5, .74, .7, '#c9d3ff']].forEach(([fx, fy, ph, bg]) => {
        const x = W * fx, y = H * fy, r = H * .17; c.fillStyle = bg; c.strokeStyle = '#5a4636'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
        const a = (ph + t * .25) * Math.PI * 2 - Math.PI / 2, b = (ph * 12 + t * 3) * Math.PI * 2 - Math.PI / 2; c.lineCap = 'round';
        c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5); c.stroke();
        c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * r * .75, y + Math.sin(b) * r * .75); c.stroke(); }); }); },
  // #10 apart：兩個點被拉遠，中間的線拉長但不斷 / two dots pulled apart; the line stretches but never breaks
  'A09-apart'(c, w, h, t, k) { night(c, w, h); const d = w * (.08 + .32 * ease(clamp(k * 1.4))), y = h * .42;
    const x0 = w / 2 - d, x1 = w / 2 + d; glowLine(c, x0, y, x1, y, 1, '#ffe08a', 5 - 2 * ease(k));
    dot(c, x0, y, 16, '#7ab8ff'); dot(c, x1, y, 16, '#ffb070');
    kid(c, x0, h * .98, h * .36, '#3a7ad8', 1); kid(c, x1, h * .98, h * .36, '#e8743a', 1, '#4a3428'); },
  // #15 sleepy（迷迷糊糊）：眼皮慢慢垂下來、Zzz 往上飄 / eyelids droop, Zzz float up
  'A10-sleepy'(c, w, h, t, k) { night(c, w, h); const lid = clamp(.25 + .6 * ease(clamp(k * 1.5)) + .08 * Math.sin(t * 2.2));
    bigFace(c, w * .4, h * .56, h * .36, lid, 0);
    for (let i = 0; i < 3; i++) { const p = (t * .45 + i / 3) % 1, s = h * (.1 + .09 * p); c.globalAlpha = Math.sin(p * Math.PI);
      big(c, i === 2 ? 'Z' : 'z', w * (.68 + .1 * p + .03 * i), h * (.5 - .36 * p), s + h * .03 * i, '#cfe0ff'); } c.globalAlpha = 1; },
  // #16 wide awake（睡不著）：閉著的眼睛啪地睜大、星星閃 / closed eyes snap wide open, sparkles
  'A11-wide-awake'(c, w, h, t, k) { night(c, w, h); const open = clamp((k - .22) / .06), pop = open > 0 ? 1 + .12 * Math.max(0, 1 - (k - .28) / .12) : 1;
    c.save(); c.translate(w * .5, h * .56); c.scale(pop, pop); bigFace(c, 0, 0, h * .36, 1 - open, open); c.restore();
    if (open >= 1) [[.14, .2, 0], [.86, .24, 1.3], [.2, .78, 2.1], [.82, .74, 3.3], [.5, .08, 4.2]].forEach(([x, y, ph]) => { const s = h * .055 * (1 + .5 * Math.sin(t * 7 + ph)); spark(c, w * x, h * y, s, '#ffe36a'); }); },
  // #17 one last time（再一次）：回憶泡泡裡兩個小人跳繩＋一圈「再一次」的箭頭 / a memory bubble with a loop arrow
  'A12-one-last-time'(c, w, h, t, k) { paper(c, w, h); const bx = w * .6, by = h * .44, r = h * .34;
    kid(c, w * .13, h * .98, h * .42, '#f2c230', 1);
    c.fillStyle = '#fff'; c.strokeStyle = '#b9a98a'; c.lineWidth = 3; [[.25, .5, .028], [.31, .4, .045]].forEach(([x, y, s]) => { c.beginPath(); c.arc(w * x, h * y, h * s * 1.6, 0, 7); c.fill(); c.stroke(); });
    c.save(); c.beginPath(); c.arc(bx, by, r, 0, 7); c.fillStyle = '#dff0fb'; c.fill(); c.clip(); c.fillStyle = '#9fd08a'; c.fillRect(bx - r, by + r * .55, r * 2, r);
    const ph = t * 5, up = Math.max(0, Math.cos(ph)) * h * .05;
    c.strokeStyle = '#e0475a'; c.lineWidth = 4; c.beginPath(); c.ellipse(bx, by + r * .12, r * .62, r * .62 * Math.abs(Math.sin(ph + Math.PI / 2)) + 2, 0, Math.sin(ph + Math.PI / 2) > 0 ? 0 : Math.PI, Math.sin(ph + Math.PI / 2) > 0 ? Math.PI : Math.PI * 2); c.stroke();
    kid(c, bx - r * .24, by + r * .72 - up, h * .34, '#e8743a', 1, '#4a3428'); kid(c, bx + r * .24, by + r * .72 - up, h * .34, '#3a7ad8', 1); c.restore();
    c.strokeStyle = '#b9a98a'; c.lineWidth = 4; c.beginPath(); c.arc(bx, by, r, 0, 7); c.stroke();
    // 繞著泡泡的迴圈箭頭 / the loop arrow drawing itself round the bubble
    const a0 = -Math.PI * .5, sweep = Math.PI * 1.7 * ease(clamp(k * 2.2)), R2 = r * 1.16, a1 = a0 + sweep + (k > .46 ? .12 * Math.sin(t * 5) : 0);
    c.strokeStyle = '#e0475a'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(bx, by, R2, a0, a1); c.stroke();
    const ax = bx + Math.cos(a1) * R2, ay = by + Math.sin(a1) * R2; c.save(); c.translate(ax, ay); c.rotate(a1 + Math.PI / 2); c.fillStyle = '#e0475a'; c.beginPath(); c.moveTo(20, 0); c.lineTo(-10, -17); c.lineTo(-10, 17); c.closePath(); c.fill(); c.restore();
    if (k > .3) { c.globalAlpha = clamp((k - .3) / .1); big(c, '+1', w * .91, h * .16 + Math.sin(t * 5) * 3, h * .17, '#e0475a'); c.globalAlpha = 1; } },
  // #18 pain（難過被帶走）：裂開的心貼上 OK 繃、亮起來，烏雲飄走 / a cracked heart gets a bandage and brightens
  'A13-pain-away'(c, w, h, t, k) { const heal = ease(clamp((k - .42) / .3)); c.fillStyle = `rgb(${Math.round(58 + 190 * heal)},${Math.round(62 + 176 * heal)},${Math.round(98 + 126 * heal)})`; c.fillRect(0, 0, w, h);
    const cx = w * .46, cy = h * .56, s = h * .62 * (1 + .05 * heal * Math.sin(t * 7));
    if (heal > 0) { c.save(); c.translate(cx, cy - s * .2); c.strokeStyle = `rgba(255,190,90,${heal})`; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + t * .5; c.beginPath(); c.moveTo(Math.cos(a) * s * .62, Math.sin(a) * s * .62); c.lineTo(Math.cos(a) * s * .76, Math.sin(a) * s * .76); c.stroke(); } c.restore(); }
    heartPath(c, cx, cy, s); c.fillStyle = `rgb(${Math.round(150 + 105 * heal)},${Math.round(96 - 6 * heal)},${Math.round(118 + 4 * heal)})`; c.fill();
    // 裂痕 / the crack
    c.strokeStyle = `rgba(60,30,44,${1 - heal * .75})`; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); [[0, -.38], [-.06, -.26], [.05, -.16], [-.05, -.04], [.04, .08], [0, .22]].forEach(([x, y], i) => i ? c.lineTo(cx + x * s, cy + y * s) : c.moveTo(cx + x * s, cy + y * s)); c.stroke();
    // OK 繃滑進來貼上 / the bandage slides on
    const b = ease(clamp((k - .14) / .24)); if (b > 0) { c.save(); c.translate(cx + (1 - b) * w * .6, cy - s * .12 - (1 - b) * h * .3); c.rotate(-.5 + (1 - b) * 1.2); const bw = s * .62, bh = s * .2;
      c.fillStyle = '#f3cfa0'; c.strokeStyle = '#c9975e'; c.lineWidth = 3; c.beginPath(); c.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); c.fill(); c.stroke(); c.fillStyle = '#fbe6c6'; c.fillRect(-bw * .16, -bh / 2 + 3, bw * .32, bh - 6);
      c.fillStyle = '#c9975e'; for (const x of [-.36, -.28, .28, .36]) for (const y of [-.2, .2]) { c.beginPath(); c.arc(x * bw, y * bh, 2.5, 0, 7); c.fill(); } c.restore(); }
    // 小烏雲往右上飄走 / the little grey cloud drifts away
    const g = clamp((k - .3) / .6), gx = w * (.8 + .22 * g), gy = h * (.3 - .34 * g); c.fillStyle = `rgba(120,124,150,${.9 * (1 - g)})`; [[0, 0, .1], [-.08, .03, .075], [.08, .03, .075]].forEach(([x, y, r]) => { c.beginPath(); c.arc(gx + x * h * 1.1, gy + y * h, r * h, 0, 7); c.fill(); }); },
};
// 大臉：lid 0 張開 → 1 閉上；wide＝睜大的程度 / a big face: lid 0 open → 1 shut, wide = how startled
function bigFace(c, x, y, r, lid, wide) {
  c.fillStyle = '#2a2024'; c.beginPath(); c.arc(x, y - r * .12, r * 1.08, Math.PI * .95, Math.PI * 2.05); c.fill();
  [-1, 1].forEach(d => { c.beginPath(); c.ellipse(x + d * r * 1.02, y + r * .55, r * .17, r * .5, d * -.15, 0, 7); c.fill(); });
  c.fillStyle = '#f1c9a5'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = '#2a2024'; c.beginPath(); c.arc(x, y - r * .2, r * 1.02, Math.PI * 1.08, Math.PI * 1.92); c.quadraticCurveTo(x, y - r * .5, x - r * .97, y - r * .52); c.fill();
  const ew = r * (.2 + .04 * wide), eh = r * (.2 + .07 * wide), ey = y + r * .08;
  [-1, 1].forEach(d => { const ex = x + d * r * .4; c.save(); c.beginPath(); c.ellipse(ex, ey, ew, eh, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.clip();
    c.fillStyle = '#3a2a25'; c.beginPath(); c.arc(ex, ey + eh * .25 * lid, ew * (.62 - .12 * wide), 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - ew * .2, ey - eh * .25, ew * .16, 0, 7); c.fill();
    c.fillStyle = '#e9b792'; c.fillRect(ex - ew - 2, ey - eh - 2, ew * 2 + 4, (eh * 2 + 2) * lid + 2); c.restore();
    c.strokeStyle = '#3a2a25'; c.lineWidth = Math.max(3, r * .035); c.lineCap = 'round'; c.beginPath();
    if (lid > .96) c.arc(ex, ey + eh * .55, ew * .9, Math.PI * 1.15, Math.PI * 1.85, false); else c.ellipse(ex, ey, ew, eh, 0, Math.PI, Math.PI * 2); c.stroke(); });
  c.strokeStyle = '#3a2a25'; c.lineWidth = Math.max(3, r * .035); c.beginPath();
  if (wide > .5) { c.ellipse(x, y + r * .56, r * .08, r * .1, 0, 0, 7); c.fillStyle = '#7a3a3a'; c.fill(); } else { c.moveTo(x - r * .12, y + r * .56); c.lineTo(x + r * .12, y + r * .56); c.stroke(); } }
function spark(c, x, y, s, col) { c.save(); c.translate(x, y); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * .32 : s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore(); }
