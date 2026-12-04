// read2d-ov.js — 2D 朗讀版的疊字：卡拉 OK（88 px、說話者分色、斷行規則）、說話者頭像、Your turn、全體學生圖示。
// Overlays for the 2D reading version. 2D-only settings; kit.js (3D film) defaults are not changed.
// 不 import kit.js：播放器 player2d.html 會把這個檔直接包進單一離線 HTML / standalone so the offline player can inline it
export const W = 1920, H = 1080;

// bottom：字幕框底邊離畫面底邊。共用規則是 84 px；這部片老師 12/03 指定例外改 40 px（rdq/RDQ-spec-christmas-2d-subdown-L09retake-20261203.md），其他影片照舊
export const SUB = { size: 88, bottom: 40, maxW: W - 220, shift: 0.16 };   /* shift：edge-tts 逐字時間早約 0.16 秒（共用規則 §9.4）/ word timings run ~0.16 s early */
const EMPH = 1.35, ART = new Set(['a', 'an', 'the']);

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function segsOf(text, target) { let ti = -1, tl = 0; if (target) { ti = text.toLowerCase().indexOf(target.toLowerCase()); tl = target.length; } return ti < 0 ? [[text, false, 0]] : [[text.slice(0, ti), false, 0], [text.slice(ti, ti + tl), true, ti], [text.slice(ti + tl), false, ti + tl]]; }
function widthOf(g, s, size) { g.font = `bold ${size}px "Comic Relief"`; return g.measureText(s).width; }
function lineW(g, text, target, size, emph) { let w = 0; for (const [s, isT] of segsOf(text, target)) if (s) w += widthOf(g, s, isT && emph != null ? Math.round(size * EMPH) : size); return w; }

// 斷行：先找最靠近中間、兩行都放得下的標點後空白；沒有才找一般空白；不拆目標單字、不拆冠詞＋名詞
// break: punctuation nearest the middle that fits; else a space; never inside the target phrase or after an article
export function breakLine(g, text, target, size) {
  const full = widthOf(g, text, size); if (full <= SUB.maxW) return null;
  const ti = target ? text.toLowerCase().indexOf(target.toLowerCase()) : -1, te = ti + (target ? target.length : 0);
  const cands = [];
  for (let i = 1; i < text.length - 1; i++) {
    if (text[i] !== ' ') continue; if (ti >= 0 && i > ti && i < te) continue;
    const prev = text.slice(0, i).split(' ').pop().toLowerCase().replace(/[^a-z]/g, ''); if (ART.has(prev)) continue;
    const wa = widthOf(g, text.slice(0, i), size), wb = widthOf(g, text.slice(i + 1), size); if (wa > SUB.maxW || wb > SUB.maxW) continue;
    cands.push({ i, d: Math.abs(wa - full / 2), punct: /[,!?.;:]/.test(text[i - 1]) });
  }
  const p = cands.filter(c => c.punct).sort((a, b) => a.d - b.d)[0], s = cands.sort((a, b) => a.d - b.d)[0];
  const pick = p && p.d < full * 0.22 ? p : s; return pick ? pick.i : -1;
}
export function subFits(g, text, target, size) { const i = breakLine(g, text, target, size); return i !== -1; }

function sweepLine(g, text, prog, { target, y, size, emph, read, x0 = null }) {
  g.save(); g.textBaseline = 'middle'; g.lineJoin = 'round';
  const tw = lineW(g, text, target, size, emph), xs = x0 ?? (W - tw) / 2, baseW = widthOf(g, text, size);
  let x = xs, xb = 0;
  for (const [s, isT] of segsOf(text, target)) {
    if (!s) continue; const big = isT && emph != null, fs = big ? Math.round(size * EMPH) : size;
    const swb = widthOf(g, s, size), sw = widthOf(g, s, fs); g.font = `bold ${fs}px "Comic Relief"`;
    const yy = big ? y - Math.abs(Math.sin(emph * 5.5)) * 12 : y, k = Math.max(0, Math.min(1, (prog * baseW - xb) / swb));
    g.lineWidth = big ? 16 : 12; g.strokeStyle = big ? '#7a1230' : '#141a3a'; g.strokeText(s, x, yy);
    g.fillStyle = big ? '#ffe36a' : isT ? '#ffe9a8' : '#ffffff'; g.fillText(s, x, yy);
    if (k > 0) { g.save(); g.beginPath(); g.rect(x, yy - fs, sw * k, fs * 2); g.clip(); g.fillStyle = big ? '#ff6a3d' : read; g.fillText(s, x, yy); g.restore(); }
    x += sw; xb += swb;
  }
  g.restore();
}

// 卡拉 OK 本體 / the karaoke subtitle. prog 0..1; spk = SPEAKERS 的一筆；emph＝秒數（目標單字放大跳動）
export function karaoke2d(g, text, prog, { target = null, spk, emph = null, a = 1 } = {}) {
  if (a <= 0) return; g.save(); g.globalAlpha = a;
  let size = SUB.size; g.font = `bold ${size}px "Comic Relief"`;
  let cut = breakLine(g, text, target, size);
  while (cut === -1 && size > 60) { size -= 4; cut = breakLine(g, text, target, size); }   /* 兩行還放不下才縮字（第 18 句）/ shrink only if two lines don't fit */
  const lh = size * 1.25, padX = 46;
  if (cut == null) {
    const tw = lineW(g, text, target, size, emph), bh = size * 1.75, y = H - SUB.bottom - bh / 2;
    box(g, (W - tw) / 2 - padX, y - bh / 2, tw + padX * 2, bh, spk);
    sweepLine(g, text, prog, { target, y, size, emph, read: spk.read });
  } else {
    const A = text.slice(0, cut), B = text.slice(cut + 1), wa = widthOf(g, A, size), wb = widthOf(g, B, size);
    const tgtA = target && A.toLowerCase().includes(target.toLowerCase()) ? target : null, tgtB = target && !tgtA ? target : null;
    const bw = Math.max(lineW(g, A, tgtA, size, emph), lineW(g, B, tgtB, size, emph)), bh = size * 1.75 + lh, yc = H - SUB.bottom - bh / 2;
    box(g, (W - bw) / 2 - padX, yc - bh / 2, bw + padX * 2, bh, spk);
    const px = prog * (wa + wb);
    sweepLine(g, A, Math.min(1, px / wa), { target: tgtA, y: yc - lh / 2, size, emph, read: spk.read });
    sweepLine(g, B, Math.max(0, (px - wa) / wb), { target: tgtB, y: yc + lh / 2, size, emph, read: spk.read });
  }
  g.restore();
}
function box(g, x, y, w, h, spk) { g.fillStyle = 'rgba(12,16,40,0.74)'; rr(g, x, y, w, h, 28); g.fill(); g.lineWidth = 6; g.strokeStyle = spk.edge; g.stroke(); }
export function subTop(g, text, target) { g.save(); let size = SUB.size; let cut = breakLine(g, text, target, size); while (cut === -1 && size > 60) { size -= 4; cut = breakLine(g, text, target, size); } g.restore(); const bh = cut == null ? size * 1.75 : size * 3; return H - SUB.bottom - bh; }

// 依逐字時間算進度 / progress from word timings
export function progAt(g, text, words, tl) {
  g.save(); g.font = `bold ${SUB.size}px "Comic Relief"`;
  const low = text.toLowerCase(); let from = 0, ci = 0;
  for (const w of words) {
    const i = low.indexOf(w.w.toLowerCase(), from); if (i < 0) continue; const e = i + w.w.length; from = e;
    if (tl >= w.t1) ci = e; else if (tl > w.t0) { ci = i + Math.round((tl - w.t0) / Math.max(0.01, w.t1 - w.t0) * w.w.length); break; } else break;
  }
  if (words.length && tl >= words[words.length - 1].t1) ci = text.length;
  const p = g.measureText(text.slice(0, ci)).width / Math.max(1, g.measureText(text).width); g.restore(); return p;
}

// ---------- 頭像 / avatars ----------
export function bookIcon(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), u = size / 16;
  g.fillStyle = '#fff3d6'; g.fillRect(0, 0, size, size);
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * u, y * u, w * u, h * u); };
  P(2, 4, 6, 9, '#c83a33'); P(8, 4, 6, 9, '#c83a33'); P(2.6, 4.5, 5, 8, '#fffaf0'); P(8.4, 4.5, 5, 8, '#fffaf0'); P(7.6, 4, 0.8, 9.4, '#7a1f1a');
  for (let i = 0; i < 4; i++) { P(3.4, 6 + i * 1.6, 3.6, 0.5, '#9aa4c4'); P(9.0, 6 + i * 1.6, 3.6, 0.5, '#9aa4c4'); }
  P(11.5, 1.2, 1.2, 1.2, '#ffd23a'); P(12.7, 2.4, 0.8, 0.8, '#ffd23a'); P(3, 1.8, 0.8, 0.8, '#ffd23a');
  return c;
}
export function everyoneIcon(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), u = size / 32;
  g.fillStyle = '#e9ffe6'; g.fillRect(0, 0, size, size);
  const kids = [[3, 13, '#2b2b2b', '#e9b98f'], [11, 10, '#6b3e1f', '#f0c8a0'], [19, 13, '#1f2a5a', '#e2b088'], [7, 19, '#a0522d', '#f2cfa8'], [15, 19, '#3a3a3a', '#e8bb92'], [23, 19, '#704214', '#f3caa4']];
  for (const [x, y, hair, skin] of kids) { g.fillStyle = skin; g.fillRect(x * u, y * u, 7 * u, 7 * u); g.fillStyle = hair; g.fillRect(x * u, y * u, 7 * u, 2.2 * u); g.fillStyle = '#20202a'; g.fillRect((x + 1.6) * u, (y + 3.4) * u, 1.1 * u, 1.3 * u); g.fillRect((x + 4.3) * u, (y + 3.4) * u, 1.1 * u, 1.3 * u); g.fillStyle = '#c0504d'; g.fillRect((x + 2.4) * u, (y + 5.5) * u, 2.2 * u, 0.7 * u); }
  return c;
}
// 左上角的說話者標籤：圓形頭像＋名字；pop 0..1 出現的彈跳 / top-left speaker tag
export function speakerTag(g, img, spk, { a = 1, pop = 1, big = false } = {}) {
  if (a <= 0) return; g.save(); g.globalAlpha = a;
  const R = big ? 96 : 70, x = 56, y = 48, s = 0.6 + 0.4 * pop;
  g.translate(x + R, y + R); g.scale(s, s); g.translate(-(x + R), -(y + R));
  g.font = `bold ${big ? 64 : 50}px "Comic Relief"`; const tw = g.measureText(spk.name).width;
  g.fillStyle = 'rgba(12,16,40,0.78)'; rr(g, x + R, y + R - (big ? 52 : 40), R + tw + 60, big ? 104 : 80, 40); g.fill(); g.lineWidth = 5; g.strokeStyle = spk.edge; g.stroke();
  g.save(); g.beginPath(); g.arc(x + R, y + R, R, 0, Math.PI * 2); g.clip(); g.drawImage(img, x, y, R * 2, R * 2); g.restore();
  g.lineWidth = 8; g.strokeStyle = spk.edge; g.beginPath(); g.arc(x + R, y + R, R, 0, Math.PI * 2); g.stroke();
  g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#141a3a'; g.strokeText(spk.name, x + 2 * R + 26, y + R + 2); g.fillStyle = spk.read; g.fillText(spk.name, x + 2 * R + 26, y + R + 2);
  g.restore();
}
// 「Your turn! Read together!」橫幅（畫面上方中間）/ the banner before the second play
export function yourTurn(g, img, k, t) {
  if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k * 1.4);
  /* 12/03 人物放大後縮成 0.82 倍、往上貼，少蓋到頭頂 / scaled to 0.82 and raised after the characters were enlarged */
  g.translate(W / 2, 0); g.scale(0.82, 0.82); g.translate(-W / 2, -26);
  const w = 1040, h = 230, x = (W - w) / 2, y = 70 - (1 - k) * 40, b = Math.abs(Math.sin(t * 5)) * 6;
  g.fillStyle = '#2f8f3a'; rr(g, x, y - b, w, h, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = '#fff6d8'; g.stroke();
  g.save(); rr(g, x + 26, y + 26 - b, h - 52, h - 52, 26); g.clip(); g.drawImage(img, x + 26, y + 26 - b, h - 52, h - 52); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const cx = x + h + (w - h) / 2 - 20;
  g.font = 'bold 92px "Comic Relief"'; g.lineWidth = 14; g.strokeStyle = '#123d18'; g.strokeText('Your turn!', cx, y + 78 - b); g.fillStyle = '#ffe36a'; g.fillText('Your turn!', cx, y + 78 - b);
  g.font = 'bold 60px "Comic Relief"'; g.lineWidth = 10; g.strokeText('Read together!', cx, y + 160 - b); g.fillStyle = '#ffffff'; g.fillText('Read together!', cx, y + 160 - b);
  g.restore();
}

// 畫面最上層的扁平飄雪（依時間決定，停格時也繼續飄）/ flat drifting snow on top (time-based, keeps falling during holds)
export function snow2d(g, t, { n = 70, size = 9, wind = 30, speed = 70, alpha = 0.85 } = {}) {
  g.save(); g.fillStyle = '#ffffff';
  for (let i = 0; i < n; i++) {
    const h1 = ((i * 7919) % 1000) / 1000, h2 = ((i * 104729) % 1000) / 1000, h3 = ((i * 1299709) % 1000) / 1000, sp = 0.6 + h3 * 0.8;
    const y = ((h2 * (H + 40) + t * speed * sp) % (H + 40)) - 20, x = ((h1 * (W + 80) + t * wind * sp + Math.sin(t * 1.3 + i) * 14) % (W + 80) + W + 80) % (W + 80) - 40, r = size * (0.55 + h3 * 0.7);
    g.globalAlpha = alpha * (0.55 + 0.45 * h1); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// 隧道光點：從畫面中心往外飛的彩色小方塊（停格時隧道還在「動」）/ coloured specks flying out of the tunnel centre (motion during holds)
export function stream2d(g, t, { n = 60, cx = W / 2, cy = H * 0.42, speed = 0.55, size = 10, colors = ['#fff6a8', '#a8f0ff', '#ffc2e8', '#c8ffb0', '#ffffff'] } = {}) {
  g.save(); const R = Math.hypot(W, H) * 0.62;
  for (let i = 0; i < n; i++) {
    const h1 = ((i * 7919) % 1000) / 1000, h2 = ((i * 104729) % 1000) / 1000, h3 = ((i * 1299709) % 1000) / 1000;
    const k = (h2 + t * speed * (0.7 + h3 * 0.6)) % 1, r = R * k * k, a = h1 * Math.PI * 2, s = size * (0.3 + 1.4 * k);
    g.globalAlpha = Math.min(1, k * 4) * (1 - Math.max(0, k - 0.8) * 5) * 0.9; g.fillStyle = colors[i % colors.length];
    g.fillRect(cx + Math.cos(a) * r - s / 2, cy + Math.sin(a) * r - s / 2, s, s);
  }
  g.restore();
}

// ---------- 一頁的疊字（read2d.html 樣片和 player2d.html 播放器共用，兩邊畫面才一樣）----------
// The page overlay, shared by read2d.html and the player so both look identical.
//   st.tau：這一頁從頭算的秒數；st.tFx：雪／光點用的時間（停住時也繼續走）；st.seg：{ p1, yt, p2, end }；st.slow：第二次播放的倍率（1.2／1.5／2）
//   st.M：這句的資料（text、words、target）；st.spk／st.every：說話者和全體的顏色；st.avatar／st.evIcon：頭像圖；st.P：頁面設定（snow2d、stream2d、frameLetter）
const clamp1 = (x) => Math.max(0, Math.min(1, x)), backOut = (x) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export function drawPage(g, st) {
  const { tau, tFx = tau, seg, slow = 1.5, M, spk, every, avatar, evIcon, P = {}, clean = false } = st;
  g.clearRect(0, 0, W, H);
  if (P.snow2d) snow2d(g, tFx, P.snow2d); if (P.stream2d) stream2d(g, tFx, P.stream2d);
  if (P.frameLetter) letterFrame(g);
  if (clean || !M) return;
  const pop = (x) => backOut(clamp1(x / 0.35));
  if (tau < seg.yt) speakerTag(g, avatar, spk, { a: 1, pop: pop(tau), big: tau < seg.p1 });
  else if (tau >= seg.p2) speakerTag(g, evIcon, every, { a: 1, pop: pop(tau - seg.p2) });
  if (tau >= seg.yt - 0.05 && tau < seg.p2 + 0.35) yourTurn(g, evIcon, clamp1((tau - seg.yt + 0.05) / 0.25) * clamp1((seg.p2 + 0.35 - tau) / 0.3), tFx);
  // 卡拉 OK：第一次跟配音；Your turn 時字幕歸零；第二次放慢 slow 倍、目標單字放大 / karaoke
  if (tau < seg.yt) karaoke2d(g, M.text, tau < seg.p1 ? 0 : progAt(g, M.text, M.words, tau - seg.p1 - SUB.shift), { target: M.target, spk, a: clamp1(tau / 0.25) });
  else if (tau < seg.p2) karaoke2d(g, M.text, 0, { target: M.target, spk: every, emph: M.target ? 0 : null });
  else karaoke2d(g, M.text, progAt(g, M.text, M.words, (tau - seg.p2) / slow - SUB.shift), { target: M.target, spk: every, emph: M.target ? tau - seg.p2 : null });
}
// 一頁的時間表 / the timetable of one page
export function pageSeg(dur, slow = 1.5, lead = 0.5) { const p1 = lead, yt = p1 + dur + 0.4, p2 = yt + 0.8; return { lead: 0, p1, yt, p2, end: p2 + dur * slow }; }

// 信紙邊框（第 3 句：信裡寫的事，和 3D 版一樣）/ letter-paper border (line 3: what the letter says, as in the 3D film)
export function letterFrame(g) {
  g.save(); g.lineJoin = 'round'; g.strokeStyle = '#fbf4e2'; g.lineWidth = 44; g.strokeRect(22, 22, W - 44, H - 44); g.strokeStyle = '#c4282c'; g.lineWidth = 6; g.strokeRect(46, 46, W - 92, H - 92); g.restore();
}
// 片名（和 3D 版同樣的字和顏色）/ the title, same words and colours as the 3D film
export function titleCard(g, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 112px "Comic Relief"'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#1f2a5a'; g.strokeText('Ken and Shuiling', W / 2, 330); g.strokeText('Save Christmas', W / 2, 460);
  g.fillStyle = '#ffffff'; g.fillText('Ken and Shuiling', W / 2, 330); g.fillStyle = '#ffd23f'; g.fillText('Save Christmas', W / 2, 460);
  g.restore();
}
// 紙張頁（試片結尾、片尾用）/ a plain paper page (end of the pilot, end credits)
export function paperPage(g, lines = [], a = 1) {
  g.save(); g.fillStyle = '#f6eedb'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { const h1 = ((i * 7919) % 1000) / 1000, h2 = ((i * 104729) % 1000) / 1000; g.fillStyle = i % 2 ? 'rgba(120,90,40,0.06)' : 'rgba(255,255,255,0.25)'; g.fillRect(h1 * W, h2 * H, 3, 3); }
  g.strokeStyle = '#c4282c'; g.lineWidth = 6; g.strokeRect(46, 46, W - 92, H - 92);
  g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  /* 12/04 每行依自己的字級往下排（舊算法用各行字級算間距，小字那行會壓到上一行：片尾 Merry Christmas! 和片名疊在一起）/ stack lines by their own heights */
  const LH = 1.45, tot = lines.reduce((a, l) => a + l[1] * LH, 0); let yy = H / 2 - tot / 2;
  lines.forEach(([txt, size, col], i) => { g.font = `bold ${size}px "Comic Relief"`; g.lineWidth = size / 7; g.strokeStyle = '#1f2a5a'; const y = yy + size * LH / 2; yy += size * LH; g.strokeText(txt, W / 2, y); g.fillStyle = col; g.fillText(txt, W / 2, y); });
  g.restore();
}
// 換幕翻頁：舊的一頁從右邊翻到左邊，露出新的一頁（k 0..1）/ page turn between scenes: the old page lifts from the right edge
export function pageTurn(g, from, to, k) {
  const s = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, x = W * (1 - s), tilt = 120 * Math.sin(s * Math.PI);   /* 折線稍微斜一點，像真的翻書 / a slightly slanted fold */
  g.save(); g.clearRect(0, 0, W, H); g.drawImage(to, 0, 0, W, H);
  // 新的一頁上、折線右邊的陰影 / shadow cast on the new page next to the fold
  const sh = g.createLinearGradient(x, 0, x + 140, 0); sh.addColorStop(0, 'rgba(20,16,10,0.45)'); sh.addColorStop(1, 'rgba(20,16,10,0)');
  g.fillStyle = sh; g.beginPath(); g.moveTo(x - tilt, 0); g.lineTo(x + 140 - tilt, 0); g.lineTo(x + 140 + tilt, H); g.lineTo(x + tilt, H); g.closePath(); g.fill();
  // 還沒翻起來的舊頁（折線左邊）/ the part of the old page still lying flat
  g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(x - tilt, 0); g.lineTo(x + tilt, H); g.lineTo(0, H); g.closePath(); g.clip(); g.drawImage(from, 0, 0, W, H); g.restore();
  // 翻起來那一面的紙背（米色漸層）/ the back of the lifted paper
  const bw = Math.min(W - x, x + tilt) * 0.5;
  if (bw > 2) {
    const bk = g.createLinearGradient(x - bw, 0, x, 0); bk.addColorStop(0, '#fbf6ea'); bk.addColorStop(0.75, '#efe4cc'); bk.addColorStop(1, '#d8c9a8');
    g.fillStyle = bk; g.beginPath(); g.moveTo(x - tilt - bw, 0); g.lineTo(x - tilt, 0); g.lineTo(x + tilt, H); g.lineTo(x + tilt - bw * 0.85, H); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(90,70,40,0.55)'; g.lineWidth = 3; g.stroke();
  }
  g.restore();
}
