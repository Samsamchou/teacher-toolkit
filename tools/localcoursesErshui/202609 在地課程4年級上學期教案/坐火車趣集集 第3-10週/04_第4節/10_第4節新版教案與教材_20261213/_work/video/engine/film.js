// film.js — 坐火車趣集集 第4節教學影片（網站訂票）：共用工具（沿用第 3 節）＋iPad 網站畫面＋鏡頭表＋draw(T)
// 同一個 T 永遠畫出同一格（可平行渲染）。網站畫面＝record_site.py 本機 QA 模式截圖（media/site/，shots.js 有每個按鈕的框）。
const W = 1920, H = 1080;
const FONT = '"Microsoft JhengHei","Noto Sans TC",sans-serif';
const EN = '"Comic Relief","Microsoft JhengHei",sans-serif';
const INK = '#3b2a2e', CREAM = '#fffbf0', GREEN = '#2f6b3f', MUSTARD = '#f2b134', RED = '#d01f1f', SKY = '#e8f3ec', HL = '#ffe36e';
const IMG = {}, FILES = {
  kids: 'kids_window.png', platform: 'train_platform.png', w_ticket: 'w_ticket.png',
  'site_01-step1-empty': 'site/01-step1-empty.png', 'site_02-step1-typed': 'site/02-step1-typed.png', 'site_03-step2-empty': 'site/03-step2-empty.png', 'site_04-step2-sat': 'site/04-step2-sat.png', 'site_05-step2-ready': 'site/05-step2-ready.png', 'site_06-step3-empty': 'site/06-step3-empty.png', 'site_07-step3-che': 'site/07-step3-che.png', 'site_08-step4-list': 'site/08-step4-list.png', 'site_09-step4-2707': 'site/09-step4-2707.png', 'site_10-step5-empty': 'site/10-step5-empty.png', 'site_11-step5-checked': 'site/11-step5-checked.png', 'site_12-step6-ticket': 'site/12-step6-ticket.png', 'site_13-step7-before': 'site/13-step7-before.png', 'site_14-step7-done': 'site/14-step7-done.png', 'site_15-step2-notrain': 'site/15-step2-notrain.png',
};
function loadImages() {
  return Promise.all(Object.entries(FILES).map(([k, f]) => new Promise(res => {
    const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => { console.error('missing', f); res(); };
    im.src = 'media/' + f.split('/').map(encodeURIComponent).join('/');
  })));
}
const TRAINS = [['2707', '09:15', '09:49', '10:02', '10:08'], ['2711', '10:40', '11:10', '11:23', '11:29'],
                ['2713', '11:57', '12:30', '12:43', '12:49'], ['2715', '13:20', '13:50', '14:03', '14:09']];
const STN = [['二水', 'ershui'], ['源泉', 'yuanquan'], ['集集', 'jiji'], ['水里', 'shuili'], ['車埕', 'checheng']];

// ---------- 補間 ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, a, b) => b <= a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const backOut = k => { if (k <= 0) return 0; if (k >= 1) return 1; const s = 1.7; k -= 1; return k * k * ((s + 1) * k + s) + 1; };
const pop = (t, a, d = .35) => t < a ? 0 : backOut(prog(t, a, a + d));

// ---------- 畫圖工具 ----------
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function bg(c, col = CREAM) { c.fillStyle = col; c.fillRect(0, 0, W, H); }
function txt(c, s, x, y, size, o = {}) {
  c.save(); c.font = `${o.weight || 900} ${size}px ${o.en ? EN : FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.lw || size * .16; c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
  c.fillStyle = o.color || INK; c.fillText(s, x, y); c.restore();
}
function label(c, s, x, y, size, k, o = {}) {
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(k, k); c.globalAlpha = clamp(k * 1.5);
  c.font = `900 ${size}px ${o.en ? EN : FONT}`; const w = c.measureText(s).width + size * 1.1, h = size * 1.55;
  rr(c, -w / 2, -h / 2, w, h, h * .32); c.fillStyle = o.bg || '#fff'; c.fill(); c.lineWidth = size * .1; c.strokeStyle = o.border || INK; c.stroke();
  if (o.tail) { c.beginPath(); c.moveTo(-size * .3, h / 2 - 2); c.lineTo(0, h / 2 + size * .45); c.lineTo(size * .3, h / 2 - 2); c.closePath(); c.fillStyle = o.bg || '#fff'; c.fill(); c.stroke(); }
  c.fillStyle = o.color || INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, size * .04); c.restore();
}
function img(c, key, x, y, w, h, o = {}) {
  const im = IMG[key]; if (!im) return;
  if (o.cover) { // 填滿框、置中裁切
    const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
    c.drawImage(im, (im.width - sw) / 2 + (o.dx || 0), (im.height - sh) / 2 + (o.dy || 0), sw, sh, x, y, w, h);
  } else if (h == null) { c.drawImage(im, x, y, w, w * im.height / im.width); }
  else c.drawImage(im, x, y, w, h);
  if (o.frame) { c.save(); rr(c, x, y, w, h || w * im.height / im.width, 0); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.restore(); }
}
function person(c, key, cx, by, h, k = 1) { // 人物站在 by 底線，高度 h
  const im = IMG[key]; if (!im || k <= 0) return;
  const w = h * im.width / im.height; c.save(); c.globalAlpha = clamp(k * 1.5);
  c.translate(cx, by); c.scale(k, k); c.drawImage(im, -w / 2, -h, w, h); c.restore();
}
const AV = { F: [866, 408, 150], M: [1266, 372, 160] }; // 車窗圖 kids_window.png 裡小晨、小哲臉的中心與半徑
function avatar(c, who, cx, cy, r, o = {}) { // 圓形頭像
  const im = IMG.kids; if (!im) return; const [sx, sy, sr] = AV[who];
  c.save(); c.globalAlpha *= (o.alpha == null ? 1 : o.alpha); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.closePath();
  c.save(); c.clip(); c.fillStyle = '#fff'; c.fill(); c.drawImage(im, sx - sr, sy - sr, sr * 2, sr * 2, cx - r, cy - r, r * 2, r * 2); c.restore();
  c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.restore();
}
function card(c, x, y, w, h, col = '#fff') { c.save(); rr(c, x, y, w, h, 28); c.fillStyle = col; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.restore(); }
function sparkle(c, x, y, s, t, a, d = .8) {
  const k = prog(t, a, a + d); if (k <= 0 || k >= 1) return; const g = Math.sin(k * Math.PI);
  c.save(); c.translate(x, y); c.rotate(k * 1.2); c.scale(g * s, g * s); c.fillStyle = '#fff6b0'; c.strokeStyle = INK; c.lineWidth = .08;
  c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? .28 : 1, an = i * Math.PI / 4; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
  c.closePath(); c.fill(); c.stroke(); c.restore();
}
function trainIcon(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rr(c, -60, -26, 120, 52, 12); c.fillStyle = '#c9ccd1'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  c.fillStyle = '#ef6b2a'; c.fillRect(-55, 6, 90, 8);
  rr(c, 32, -26, 30, 52, 9); c.fillStyle = '#ffc928'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(35, -4); c.lineTo(47, 12); c.lineTo(59, -4); c.strokeStyle = '#ef6b2a'; c.lineWidth = 6; c.stroke(); c.restore();
}
function finger(c, x, y, s = 1) { // 指示手指（圓頭指標）
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(26, 70); c.lineTo(10, 64); c.lineTo(4, 96); c.lineTo(-8, 92); c.lineTo(-2, 60); c.lineTo(-18, 66); c.closePath();
  c.fillStyle = '#fff'; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.restore();
}
function speakBadge(c, k, x = W / 2, y = 150) { // 「換你說！」
  if (k <= 0) return; label(c, '換你說！', x, y, 72, k, { bg: MUSTARD });
}
function countdownRing(c, x, y, r, frac) { // 停頓倒數圈
  c.save(); c.lineWidth = 16; c.strokeStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  c.strokeStyle = GREEN; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - frac)); c.stroke(); c.restore();
}

// ---------- 時刻表與車票 ----------
function timetable(c, x, y, w, o = {}) {
  const cols = ['車次', '二水出發', '集集到', '水里到', '車埕到'], cw = w / 5, rh = o.rh || 96;
  rr(c, x - 10, y - 10, w + 20, rh * 5 + 20, 22); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
  c.fillStyle = GREEN; c.fillRect(x, y, w, rh);
  cols.forEach((s, i) => txt(c, s, x + cw * i + cw / 2, y + rh / 2, rh * .38, { color: '#fff' }));
  TRAINS.forEach((r, j) => {
    const yy = y + rh * (j + 1), show = o.rows == null ? 1 : clamp(o.rows - j);
    if (show <= 0) return;
    c.save(); c.globalAlpha = show;
    c.fillStyle = o.hlRow === j ? HL : (j % 2 ? '#f3f8f4' : '#fff'); c.fillRect(x, yy, w, rh);
    r.forEach((v, i) => txt(c, v, x + cw * i + cw / 2, yy + rh / 2, rh * .42, { en: true, color: i === 0 ? RED : INK }));
    c.restore();
  });
  c.save(); c.strokeStyle = INK; c.lineWidth = 3;
  for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x + cw * i, y); c.lineTo(x + cw * i, y + rh * 5); c.stroke(); }
  for (let j = 1; j < 5; j++) { c.beginPath(); c.moveTo(x, y + rh * j); c.lineTo(x + w, y + rh * j); c.stroke(); }
  c.restore();
  if (o.hlCol != null) { c.save(); c.lineWidth = 10; c.strokeStyle = RED; rr(c, x + cw * o.hlCol + 4, y + 4, cw - 8, rh * 5 - 8, 10); c.stroke(); c.restore(); }
  return { cw, rh, cell: (col, row) => [x + cw * col + cw / 2, y + rh * (row + 1) + rh / 2] };
}
const FIELDS = [['date', 'DATE', '日期'], ['train', 'TRAIN', '車次'], ['from', 'FROM', '從'], ['depart', 'DEPART', '出發'], ['to', 'TO', '到'], ['arrive', 'ARRIVE', '抵達']];
function ticket(c, x, y, w, v, o = {}) {
  const h = w * .42;
  c.save(); rr(c, x + 10, y + 12, w, h, 30); c.fillStyle = 'rgba(0,0,0,.12)'; c.fill();
  rr(c, x, y, w, h, 30); c.fillStyle = '#fffae8'; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.clip();
  c.fillStyle = GREEN; c.fillRect(x, y, w, h * .2); c.restore();
  txt(c, '練習車票  PRACTICE TICKET', x + 30, y + h * .1, h * .07, { color: '#fff', align: 'left', en: true });
  if (o.tag) txt(c, o.tag, x + w - 30, y + h * .1, h * .08, { color: '#fff', align: 'right' });
  const cw = (w - 60) / 3, ch = (h * .8 - 40) / 2;
  FIELDS.forEach(([k, en, zh], i) => {
    const cx = x + 30 + Math.floor(i / 2) * cw, cy = y + h * .2 + 20 + (i % 2) * ch;
    const on = o.on ? o.on.includes(k) : false;
    if (on) { c.save(); rr(c, cx - 8, cy - 4, cw - 14, ch - 6, 14); c.fillStyle = HL; c.fill(); c.lineWidth = 5; c.strokeStyle = RED; c.stroke(); c.restore(); }
    txt(c, en + ' ' + zh, cx + 6, cy + ch * .2, ch * .2, { align: 'left', en: true });
    txt(c, v[k], cx + 6, cy + ch * .62, ch * .36, { align: 'left', en: k !== 'from' && k !== 'to' });
    if (o.bad === k) { c.save(); c.lineWidth = 8; c.strokeStyle = RED; c.beginPath(); c.ellipse(cx + cw * .35, cy + ch * .55, cw * .42, ch * .42, 0, 0, 7); c.stroke(); c.restore(); }
  });
  if (o.ok != null) label(c, o.ok ? '✔ 正確' : '✘ 錯一欄', x + w - 120, y + h * .32, h * .08, 1, { bg: o.ok ? '#dff5c8' : '#ffd6d6' });
  return h;
}
const TK = (to, train, dep, arr, date = '12/12') => ({ from: '二水', to, date, train, depart: dep, arrive: arr });

// ---------- 字幕與段落標籤 ----------
const SPK = { F: ['小晨', '#5fb8ff'], M: ['小哲', '#ff9a3c'], EF: ['小晨', '#5fb8ff'], EM: ['小哲', '#ff9a3c'] };
function unitAt(t) { return TL.units.find(u => t >= u.t0 - .05 && t < u.t1 + .25); }
function drawSubtitle(c, t) {
  if (window.NOSUB) return; const u = unitAt(t); if (!u) return;
  const [nm, col] = SPK[u.who], en = u.en;
  c.save(); c.font = `900 50px ${en ? EN : FONT}`;
  const tw = c.measureText(u.text).width, chip = 140, w = tw + chip + 70, h = 86, x = (W - w) / 2, y = H - 84 - h; // 字幕往上 56 px：底邊離畫面底 84 px
  c.globalAlpha = clamp(prog(t, u.t0 - .05, u.t0 + .1)) * clamp(1 - prog(t, u.t1 + .05, u.t1 + .2));
  rr(c, x, y, w, h, 24); c.fillStyle = 'rgba(30,22,26,.8)'; c.fill();
  rr(c, x + 14, y + 13, chip - 10, h - 26, 18); c.fillStyle = col; c.fill();
  c.fillStyle = '#1e161a'; c.font = `900 36px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm, x + 14 + (chip - 10) / 2, y + h / 2 + 1);
  c.fillStyle = '#fff'; c.font = `900 50px ${en ? EN : FONT}`; c.textAlign = 'left'; c.fillText(u.text, x + chip + 30, y + h / 2 + 2);
  c.restore();
}
function drawSectionTag(c, t) {
  const s = TL.sections.find(s => t >= s.t0 && t < s.t1) || TL.sections[TL.sections.length - 1];
  const k = prog(t, s.t0 + .2, s.t0 + .6); if (k <= 0) return;
  const n = TL.sections.indexOf(s) + 1;
  c.save(); c.globalAlpha = k; c.font = `900 36px ${FONT}`; const lab = `第${n}段｜${s.label}`, w = c.measureText(lab).width + 50;
  rr(c, 30, 26, w, 62, 18); c.fillStyle = 'rgba(255,255,255,.93)'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(lab, 55, 58); c.restore();
}
function pauseOverlay(c, T) { // 停頓：句子說完後出現「換你說！」＋倒數圈
  const u = TL.units.find(u => u.pause > 0 && T >= u.t1 && T < u.t1 + u.pause + .55); if (!u) return;
  const lt = T - u.t1, frac = clamp(lt / u.pause);
  speakBadge(c, pop(lt, 0, .3), W / 2 - 70, 830);            // 放在字幕上方，不蓋畫面主體
  countdownRing(c, W / 2 + 170, 830, 46, frac);
  txt(c, String(Math.max(1, Math.ceil(u.pause - lt))), W / 2 + 170, 832, 44, { en: true });
}

// ---------- 第 4 節：iPad 外框＋網站真實畫面（record_site.py 用本機 QA 模式拍，不寫入 Firebase） ----------
const SC = .9, SX = 100, SY = 120, VW = 1180, VH = 820;   // iPad 往下讓出左上段落標籤（螢幕 1062×738）
// 放大：切掉網站左側「YOUR MISSION」欄，只看主要操作區（CSS x ≥ CX0），字比較大
const CX0 = 335, CW = VW - CX0, CH = VH * CW / VW, ZS = SC * VW / CW;          // 網站 CSS px → 畫面 px
const STEPN = ['輸入學號', '選日期與搭車時段', '選起訖站', '選正式車次', '核對行程摘要', '確認練習車票', '完成任務'];
function sbox(k, n) {   // 同一步驟的截圖版面相同：這張沒量到就借同一步驟另一張的框
  let r = SITE.shots[k][n]; const st = k.split('-')[1];
  if (!r) { const o = Object.keys(SITE.shots).find(q => q.split('-')[1] === st && SITE.shots[q][n]); if (o) r = SITE.shots[o][n]; }
  if (!r) throw new Error('no box ' + k + ' ' + n); return r;
}
function scrollFor(k, names) {   // 讓 names 這些框都在 iPad 畫面裡
  const ph = SITE.shots._size[k][1]; if (!names || !names.length) return 0;
  let t = 1e9, b = -1e9; names.forEach(n => { const r = sbox(k, n); t = Math.min(t, r[1]); b = Math.max(b, r[1] + r[3]); });
  const s = (b - t > CH - 80) ? t - 40 : (t + b) / 2 - CH / 2 + 20;
  return clamp(s, 0, Math.max(0, ph - CH));
}
const WARN = new Set();   // 檢查：框超出 iPad 螢幕（stills/check 會讀 window.WARN）
function bxy(k, n, sy) { const r = sbox(k, n), b = [SX + (r[0] - CX0) * ZS, SY + (r[1] - sy) * ZS, r[2] * ZS, r[3] * ZS];
  if (b[0] < SX - 2 || b[1] < SY - 2 || b[0] + b[2] > SX + VW * SC + 2 || b[1] + b[3] > SY + VH * SC + 2) WARN.add(k + ':' + n + ':' + b.map(Math.round).join(','));
  return b; }
function ipad(c, k, sy, o = {}) {
  c.save(); rr(c, SX - 36, SY - 36, VW * SC + 72, VH * SC + 72, 54); c.fillStyle = '#2b2f36'; c.fill();
  rr(c, SX - 36, SY - 36, VW * SC + 72, VH * SC + 72, 54); c.lineWidth = 6; c.strokeStyle = '#11141a'; c.stroke();
  c.beginPath(); c.arc(SX - 18, SY + VH * SC / 2, 7, 0, 7); c.fillStyle = '#555b66'; c.fill();       // 鏡頭
  rr(c, SX, SY, VW * SC, VH * SC, 10); c.clip(); c.fillStyle = '#fff'; c.fillRect(SX, SY, VW * SC, VH * SC);
  const im = IMG['site_' + k]; if (im) { if (o.full) c.drawImage(im, 0, 0, VW * 2, VH * 2, SX, SY, VW * SC, VH * SC); else c.drawImage(im, CX0 * 2, sy * 2, CW * 2, CH * 2, SX, SY, VW * SC, VH * SC); }
  (o.paste || []).forEach(([k2, n, a]) => {        // 從另一張圖貼回某一塊（第 5 步逐格打勾）
    const im2 = IMG['site_' + k2], r = sbox(k2, n); if (!im2 || a <= 0) return;
    c.save(); c.globalAlpha = clamp(a); c.drawImage(im2, r[0] * 2, r[1] * 2, r[2] * 2, r[3] * 2, SX + (r[0] - CX0) * ZS, SY + (r[1] - sy) * ZS, r[2] * ZS, r[3] * ZS); c.restore();
  });
  if (o.dim) { c.fillStyle = `rgba(255,251,240,${o.dim})`; c.fillRect(SX, SY, VW * SC, VH * SC); }
  c.restore();
}
function hl(c, k, n, sy, a, T, col = '#ff7a00') {   // 黃框（閃動）
  if (a <= 0) return; const [x, y, w, h] = bxy(k, n, sy), p = 6 + Math.sin(T * 7) * 3;
  c.save(); c.globalAlpha = clamp(a * 1.5); c.shadowColor = 'rgba(255,200,0,.9)'; c.shadowBlur = 24;
  rr(c, x - p, y - p, w + 2 * p, h + 2 * p, 16); c.lineWidth = 9; c.strokeStyle = col; c.stroke(); c.restore();
}
function tap(c, k, n, sy, lt, ta) {                 // 手指點下去＋水波
  const [x, y, w, h] = bxy(k, n, sy), cx = x + w / 2, cy = y + h / 2;
  const kin = ease(prog(lt, ta - .6, ta)); if (kin <= 0) return;
  const r = prog(lt, ta, ta + .5);
  if (r > 0 && r < 1) { c.save(); c.globalAlpha = 1 - r; c.lineWidth = 8; c.strokeStyle = '#ff7a00'; c.beginPath(); c.arc(cx, cy, 20 + r * 70, 0, 7); c.stroke(); c.restore(); }
  const press = lt > ta - .08 && lt < ta + .18 ? .9 : 1;
  finger(c, lerp(cx + 160, cx, kin), lerp(cy + 220, cy, kin), 1.25 * press);
}
function bubble(c, s, x, y, k, o = {}) { label(c, s, x, y, o.size || 42, k, Object.assign({ bg: '#fff', en: true, tail: true }, o)); }
// 右側說明欄：示範卡、STEP n/7、步驟名、做什麼（逐條出現）、角色
function panel(c, T, step, lines, o = {}) {
  const X = 1260, PW = 610;
  card(c, X, 40, PW, 150, '#fff'); label(c, '示範卡', X + 90, 40, 30, 1, { bg: MUSTARD });
  txt(c, '我要去車埕，', X + PW / 2, 100, 40, {}); txt(c, '10:15 以前到。', X + PW / 2, 152, 40, {});
  if (step) {
    c.save(); c.beginPath(); c.arc(X + 80, 290, 62, 0, 7); c.fillStyle = '#5b4bdb'; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.restore();
    txt(c, String(step), X + 80, 293, 70, { color: '#fff', en: true });
    txt(c, `STEP ${step}／7`, X + 165, 262, 30, { align: 'left', en: true, color: '#5b4bdb' });
    txt(c, STEPN[step - 1], X + 165, 315, STEPN[step - 1].length > 6 ? 42 : 50, { align: 'left' });
  }
  (lines || []).forEach(([s, t0], i) => {
    const k = pop(T, t0); if (k <= 0) return; const y = 410 + i * 100;
    c.save(); c.globalAlpha = clamp(k * 1.5); rr(c, X, y, PW, 84, 20); c.fillStyle = i === (o.cur ?? -1) ? HL : '#fff'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    txt(c, s, X + 26, y + 43, s.length > 13 ? 32 : 36, { align: 'left', en: /^[A-Za-z]/.test(s) }); c.restore();
  });
  roleBar(c, o.act || 'L');
}
function roleBar(c, act) {   // 右下角：操作員小晨、核對員小哲（亮＝正在做事）
  [['F', 1440, '操作員'], ['M', 1700, '核對員']].forEach(([w, x, r]) => {
    const on = act === 'both' || (act === 'L' && w === 'F') || (act === 'R' && w === 'M');
    if (on) { c.save(); c.fillStyle = 'rgba(255,227,110,.85)'; c.beginPath(); c.arc(x, 762, 64, 0, 7); c.fill(); c.restore(); }
    avatar(c, w, x, 762, 50, { alpha: on ? 1 : .45 }); label(c, r, x, 848, 28, 1, { bg: on ? (w === 'F' ? '#5fb8ff' : '#ff9a3c') : '#eee' });
  });
}
function taskCard(c, x, y, s = 1, o = {}) {   // 任務卡（核對員手上那張）
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(o.rot || -.04);
  rr(c, -150, -100, 300, 200, 18); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  c.fillStyle = MUSTARD; c.fillRect(-147, -97, 294, 44); txt(c, o.title || '任務卡', 0, -75, 28, {});
  for (let i = 0; i < 3; i++) { c.fillStyle = '#d6cbb8'; c.fillRect(-120, -30 + i * 40, 240 - i * 50, 14); }
  c.restore();
}
function ipadIcon(c, x, y, s = 1, k = 1) {
  if (k <= 0) return; c.save(); c.translate(x, y); c.scale(s * k, s * k);
  rr(c, -170, -120, 340, 240, 26); c.fillStyle = '#2b2f36'; c.fill(); rr(c, -150, -100, 300, 200, 8); c.fillStyle = '#e9f6ff'; c.fill();
  c.fillStyle = '#5b4bdb'; c.fillRect(-150, -100, 300, 34); for (let i = 0; i < 3; i++) { c.fillStyle = '#c9d7f0'; rr(c, -120, -40 + i * 46, 240, 30, 8); c.fill(); }
  c.restore();
}
function noIcon(c, x, y, r, k) { if (k <= 0) return; c.save(); c.globalAlpha = clamp(k * 1.5); c.lineWidth = 14; c.strokeStyle = RED; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x - r * .7, y - r * .7); c.lineTo(x + r * .7, y + r * .7); c.stroke(); c.restore(); }

// ---------- 鏡頭表 ----------
const U = n => TL.units[n - 1];
const SEC = k => TL.sections.find(s => s.key === k);
const SHOTS = [];
function shot(t0, t1, fn) { SHOTS.push({ t0, t1, fn }); }

function buildShots() {
  // ===== 段落一：今天的任務與兩人分工（2D） =====
  // 1 上次在紙上當售票小幫手：車窗圖＋紙本訂票單
  shot(0, U(2).t0, (c, lt, d) => {
    const z = 1.2 + lt * .01; c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-1060, -480); img(c, 'kids', 0, 0, 1920, 1079); c.restore();
    label(c, '上次：在紙上訂票', W / 2, 140, 64, pop(lt, .4), { bg: MUSTARD });
  });
  // 2 今天在 iPad 上用網站
  shot(U(2).t0, U(3).t0, (c, lt) => {
    bg(c, SKY); label(c, '今天：在 iPad 上用網站訂票', W / 2, 140, 60, pop(lt, .1), { bg: MUSTARD });
    const k = pop(lt, .3, .5); if (k > 0) { c.save(); c.globalAlpha = clamp(k * 1.5); c.translate(W / 2, 560); c.scale(.62 * k, .62 * k); c.translate(-(SX + VW * SC / 2), -(SY + VH * SC / 2)); ipad(c, '01-step1-empty', 0, { full: true }); c.restore(); }
  });
  // 3 兩人一組、一台 iPad
  shot(U(3).t0, U(4).t0, (c, lt) => {
    bg(c, CREAM); ipadIcon(c, W / 2, 560, 1.1, pop(lt, .9));
    avatar(c, 'F', 560, 520, 150 * pop(lt, .2)); avatar(c, 'M', 1360, 520, 150 * pop(lt, .5));
    label(c, '2 人', 560, 760, 52, pop(lt, .3), { bg: '#fff' }); label(c, '1 台 iPad', W / 2, 790, 52, pop(lt, 1.1), { bg: '#fff' });
    label(c, '兩個人一組', W / 2, 150, 60, pop(lt, .1), { bg: MUSTARD });
  });
  // 4–5 操作員 Operator：負責按 iPad
  shot(U(4).t0, U(6).t0, (c, lt, d, T) => {
    bg(c, CREAM); avatar(c, 'F', 520, 480, 190); label(c, '操作員', 520, 740, 60, pop(lt, .2), { bg: '#5fb8ff' });
    ipadIcon(c, 1250, 500, 1.35, 1);
    const kt = (lt % 1.4) / 1.4; finger(c, 1230 + Math.sin(kt * Math.PI) * 10, 470 + (kt < .3 ? 0 : 30), 1.4);
    label(c, 'Operator', 520, 840, 52, pop(T, U(5).t0), { bg: '#fff', en: true });
    txt(c, '按 iPad', 1250, 760, 54, { color: GREEN });
  });
  // 6–7 核對員 Checker：拿任務卡，每一步都檢查
  shot(U(6).t0, U(8).t0, (c, lt, d, T) => {
    bg(c, CREAM); avatar(c, 'M', 520, 480, 190); label(c, '核對員', 520, 740, 60, pop(lt, .2), { bg: '#ff9a3c' });
    taskCard(c, 1250, 470, 1.6 * pop(lt, .5));
    label(c, '每一步都檢查 ✔', 1250, 760, 50, pop(lt, 1.6), { bg: '#dff5c8' });
    label(c, 'Checker', 520, 840, 52, pop(T, U(7).t0), { bg: '#fff', en: true });
  });
  // 8 核對員說「好」，操作員才按確認
  shot(U(8).t0, U(9).t0, (c, lt, d) => {
    bg(c, SKY); avatar(c, 'M', 1500, 430, 140); taskCard(c, 1500, 680, .9); avatar(c, 'F', 420, 430, 140);
    ipadIcon(c, 960, 520, 1.2, 1);
    label(c, '好！', 1500, 230, 64, pop(lt, .3), { bg: '#dff5c8', tail: true });
    const k = prog(lt, d * .45, d * .7); if (k > 0) { finger(c, lerp(700, 940, ease(k)), lerp(640, 520, ease(k)), 1.3); }
    label(c, '核對員說好 → 才按確認', W / 2, 150, 54, pop(lt, .1), { bg: MUSTARD });
  });
  // 9–11 第一輪做完換同伴用自己的學號；It's your turn.；換你說
  shot(U(9).t0, U(12).t0, (c, lt, d, T) => {
    bg(c, CREAM); const s = ease(prog(T, U(9).t0 + 1.2, U(9).t1));
    const L = 520, R = 1400;
    avatar(c, 'F', lerp(L, R, s), 470 - Math.sin(s * Math.PI) * 70, 140); avatar(c, 'M', lerp(R, L, s), 470 + Math.sin(s * Math.PI) * 70, 140);
    label(c, '操作員', L, 660, 44, 1, { bg: '#5fb8ff' }); label(c, '核對員', R, 660, 44, 1, { bg: '#ff9a3c' });
    label(c, '第 1 輪 → 第 2 輪：交換！', W / 2, 150, 56, pop(lt, .1), { bg: MUSTARD });
    label(c, '換同伴的學號', W / 2, 760, 44, pop(lt, 1.6), { bg: '#fff' });
    bubble(c, "It's your turn.", W / 2, 300, pop(T, U(10).t0), { size: 50 });
  });
  // 12 練習：不用付錢、不會真的買到票
  shot(U(12).t0, SEC('s1').t1, (c, lt) => {
    bg(c, CREAM); label(c, '這是課堂練習', W / 2, 150, 64, pop(lt, .1), { bg: MUSTARD });
    const k1 = pop(lt, .6), k2 = pop(lt, 2.2);
    if (k1 > 0) { c.save(); c.globalAlpha = clamp(k1 * 1.5); txt(c, '$', 620, 470, 220, { en: true, color: '#c99a00' }); c.restore(); noIcon(c, 620, 470, 130, k1); txt(c, '不用付錢', 620, 700, 56, { color: RED }); }
    if (k2 > 0) { c.save(); c.globalAlpha = clamp(k2 * 1.5); img(c, 'w_ticket', 1080, 330, 460, 280); c.restore(); label(c, '練習', 1310, 470, 60, k2, { bg: '#ffd6d6', color: RED, border: RED }); txt(c, '不會真的買到票', 1310, 700, 56, { color: RED }); }
  });

  // ===== 段落二：網站訂票七步驟（真實畫面） =====
  const S = (k, names) => scrollFor(k, names);
  // 13 示範卡
  shot(SEC('s2').t0, U(14).t0, (c, lt) => {
    bg(c, SKY); ipad(c, '01-step1-empty', 0, { dim: .55, full: true }); panel(c, 1e9, 0, []);
    const q = pop(lt, .4); if (q > 0) { c.save(); c.translate(690, 470); c.scale(q, q); card(c, -520, -120, 1040, 240, '#fff'); label(c, '示範卡', -390, -120, 40, 1, { bg: MUSTARD }); txt(c, '我要去車埕，10:15 以前到。', 0, 10, 62, {}); c.restore(); }
  });
  // 14 第一步：輸入學號、按開始
  shot(U(14).t0, U(15).t0, (c, lt, d, T) => {
    bg(c, SKY); const typed = lt > d * .45, k = typed ? '02-step1-typed' : '01-step1-empty', sy = S('01-step1-empty', ['input', 'start']);
    ipad(c, k, sy); hl(c, k, 'input', sy, typed ? 0 : pop(lt, .3), T); hl(c, k, 'start', sy, typed ? pop(lt, d * .6) : 0, T);
    if (!typed) tap(c, k, 'input', sy, lt, d * .35); else tap(c, k, 'start', sy, lt, d - .25);
    panel(c, T, 1, [['輸入五位數學號', U(14).t0 + .3], ['按「開始練習」', U(14).t0 + d * .55]], { act: 'L' });
  });
  // 15 iPad 寫不支援網頁錄影：沒關係
  shot(U(15).t0, U(16).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '02-step1-typed', sy = S('01-step1-empty', ['input', 'start']);
    ipad(c, k, sy); hl(c, k, 'note', sy, pop(lt, .2), T, '#2f9e44');
    panel(c, T, 1, [['輸入五位數學號', -1], ['按「開始練習」', -1], ['寫不支援錄影：沒關係', U(15).t0 + .3]], { act: 'L', cur: 2 });
  });
  // 16 第二步：選這個週末的星期六
  shot(U(16).t0, U(17).t0, (c, lt, d, T) => {
    bg(c, SKY); const on = lt > d * .62, k = on ? '04-step2-sat' : '03-step2-empty', sy = S('03-step2-empty', ['dates', 'query']);
    ipad(c, k, sy); hl(c, k, on ? 'sat' : 'dates', sy, pop(lt, .3), T); tap(c, '03-step2-empty', 'sat', sy, lt, d * .6);
    panel(c, T, 2, [['日期：這個週末的星期六', U(16).t0 + .4]], { act: 'L', cur: 0 });
  });
  // 17 時段：開始 9 點，結束下午 2 點
  shot(U(17).t0, U(18).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '04-step2-sat', sy = S('03-step2-empty', ['dates', 'query']);
    ipad(c, k, sy); hl(c, k, 'start', sy, pop(lt, .3), T); hl(c, k, 'end', sy, pop(lt, d * .5), T);
    panel(c, T, 2, [['日期：這個週末的星期六', -1], ['時段：09:00 → 14:00', U(17).t0 + .3]], { act: 'L', cur: 1 });
  });
  // 18 幾班車 → 按查詢這個時段
  shot(U(18).t0, U(19).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '05-step2-ready', sy = S('03-step2-empty', ['dates', 'query']);
    ipad(c, k, sy); hl(c, k, 'preview', sy, pop(lt, .2), T); hl(c, k, 'query', sy, pop(lt, d * .55), T); tap(c, k, 'query', sy, lt, d - .25);
    panel(c, T, 2, [['日期：這個週末的星期六', -1], ['時段：09:00 → 14:00', -1], ['按「查詢這個時段」', U(18).t0 + d * .5]], { act: 'L', cur: 2 });
  });
  // 19 第三步：出發二水、抵達選車埕
  shot(U(19).t0, U(20).t0, (c, lt, d, T) => {
    bg(c, SKY); const on = lt > d * .62, k = on ? '07-step3-che' : '06-step3-empty', sy = S('06-step3-empty', ['origin', 'grid', 'confirm']);
    ipad(c, k, sy); hl(c, k, 'origin', sy, pop(lt, .3), T, '#2f9e44'); hl(c, k, 'che', sy, pop(lt, d * .45), T); tap(c, '06-step3-empty', 'che', sy, lt, d * .6);
    panel(c, T, 3, [['出發站：二水（固定）', U(19).t0 + .3], ['抵達站：車埕', U(19).t0 + d * .45]], { act: 'L', cur: 1 });
  });
  // 20–21 Can you find the station? / Yes, I can.
  shot(U(20).t0, U(22).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '07-step3-che', sy = S('06-step3-empty', ['origin', 'grid', 'confirm']);
    ipad(c, k, sy); hl(c, k, 'che', sy, 1, T);
    panel(c, T, 3, [], { act: T >= U(21).t0 ? 'L' : 'R' });
    const q = pop(T, U(20).t0), a = pop(T, U(21).t0);
    if (q > 0) { c.save(); c.globalAlpha = clamp(q * 1.5); card(c, 1260, 395, 610, 110, '#fff'); txt(c, '核對員問', 1300, 422, 24, { align: 'left', color: '#8a5a2b' }); txt(c, 'Can you find the station?', 1565, 468, 34, { en: true }); c.restore(); }
    if (a > 0) { c.save(); c.globalAlpha = clamp(a * 1.5); card(c, 1260, 520, 610, 100, '#dbefff'); txt(c, '操作員答', 1300, 545, 24, { align: 'left', color: '#8a5a2b' }); txt(c, 'Yes, I can.', 1565, 587, 40, { en: true }); c.restore(); }
  });
  // 22 按確認起訖站
  shot(U(22).t0, U(23).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '07-step3-che', sy = S('06-step3-empty', ['origin', 'grid', 'confirm']);
    ipad(c, k, sy); hl(c, k, 'confirm', sy, pop(lt, .1), T); tap(c, k, 'confirm', sy, lt, d - .2);
    panel(c, T, 3, [['出發站：二水（固定）', -1], ['抵達站：車埕', -1], ['按「確認起訖站」', U(22).t0 + .1]], { act: 'L', cur: 2 });
  });
  // 23 第四步：四班車，看車埕的時間（抵達欄掃一遍）
  shot(U(23).t0, U(24).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '08-step4-list', sy = S(k, ['summary', 'list', 'pick']);
    ipad(c, k, sy); hl(c, k, 'list', sy, pop(lt, .3), T);
    const [x, y, w, h] = bxy(k, 'list', sy), a = pop(lt, d * .45);
    if (a > 0) { c.save(); c.globalAlpha = clamp(a * 1.5); c.lineWidth = 8; c.strokeStyle = RED; rr(c, x + w * .565, y + 6, w * .12, h - 12, 12); c.stroke(); c.restore();
      label(c, '到車埕的時間', x + w * .625, y - 30, 30, a, { bg: '#ffd6d6', tail: true }); }
    panel(c, T, 4, [['看「到車埕」的時間', U(23).t0 + .4], ['10:15 以前到的是？', U(23).t0 + d * .55]], { act: 'L', cur: 1 });
  });
  // 24 是 2707，10:08 到 → 點它 → 選擇這班火車
  shot(U(24).t0, U(25).t0, (c, lt, d, T) => {
    bg(c, SKY); const on = lt > d * .55, k = on ? '09-step4-2707' : '08-step4-list', sy = S('08-step4-list', ['summary', 'list', 'pick']);
    ipad(c, k, sy); hl(c, k, 't2707', sy, pop(lt, .2), T); hl(c, k, 'pick', sy, on ? pop(lt, d * .7) : 0, T);
    if (!on) tap(c, '08-step4-list', 't2707', sy, lt, d * .5); else tap(c, k, 'pick', sy, lt, d - .2);
    panel(c, T, 4, [['看「到車埕」的時間', -1], ['2707　10:08 到車埕', U(24).t0 + .2], ['按「選擇這班火車」', U(24).t0 + d * .65]], { act: 'L', cur: on ? 2 : 1 });
  });
  // 25 第五步：核對員拿任務卡一欄一欄對
  const s5 = (c, T, n, act, extra = {}) => {
    const k = '10-step5-empty', sy = S(k, ['checks', 'prompt', 'done']);
    const paste = [0, 1, 2, 3, 4, 5].map(i => ['11-step5-checked', 'c' + i, clamp(n - i)]);
    ipad(c, k, sy, { paste }); return sy;
  };
  shot(U(25).t0, U(26).t0, (c, lt, d, T) => {
    bg(c, SKY); const sy = s5(c, T, 0); hl(c, '10-step5-empty', 'checks', sy, pop(lt, .3), T);
    panel(c, T, 5, [['核對員拿任務卡', U(25).t0 + .2], ['一欄一欄對', U(25).t0 + 1.2]], { act: 'R', cur: 1 });
    taskCard(c, 1720, 520, .45 * pop(lt, .3));
  });
  // 26 六欄逐一打勾
  shot(U(26).t0, U(27).t0, (c, lt, d, T) => {
    bg(c, SKY); const n = prog(lt, .3, d - .2) * 6.05, sy = s5(c, T, n);
    const i = Math.min(5, Math.floor(n)); if (n < 6) { hl(c, '10-step5-empty', 'c' + i, sy, 1, T); tap(c, '10-step5-empty', 'c' + i, sy, (n - i) * .9 + .6, .9); }
    panel(c, T, 5, [['核對員拿任務卡', -1], ['一欄一欄對', -1], [`對了就打勾 ✔ ${Math.min(6, Math.floor(n))}／6`, U(26).t0 + .2]], { act: 'both', cur: 2 });
  });
  // 27–29 Is the train number right? / Yes, it is. / 一起說
  shot(U(27).t0, U(30).t0, (c, lt, d, T) => {
    bg(c, SKY); const sy = s5(c, T, 6); hl(c, '10-step5-empty', 'prompt', sy, pop(lt, .2), T);
    panel(c, T, 5, [['核對員問', -1], ['操作員答', -1]], { act: T >= U(28).t0 ? 'L' : 'R' });
    const q = pop(T, U(27).t0), a = pop(T, U(28).t0);
    if (q > 0) { c.save(); c.globalAlpha = clamp(q * 1.5); card(c, 1260, 395, 610, 110, '#fff'); txt(c, '核對員問', 1300, 422, 24, { align: 'left', color: '#8a5a2b' }); txt(c, 'Is the train number right?', 1565, 468, 34, { en: true }); c.restore(); }
    if (a > 0) { c.save(); c.globalAlpha = clamp(a * 1.5); card(c, 1260, 520, 610, 100, '#dbefff'); txt(c, '操作員答', 1300, 545, 24, { align: 'left', color: '#8a5a2b' }); txt(c, 'Yes, it is.', 1565, 587, 40, { en: true }); c.restore(); }
  });
  // 30 按六項都核對完成
  shot(U(30).t0, U(31).t0, (c, lt, d, T) => {
    bg(c, SKY); const sy = s5(c, T, 6); hl(c, '10-step5-empty', 'done', sy, pop(lt, .1), T); tap(c, '10-step5-empty', 'done', sy, lt, d - .2);
    panel(c, T, 5, [['核對員拿任務卡', -1], ['一欄一欄對', -1], ['按「六項都核對完成」', U(30).t0 + .1]], { act: 'L', cur: 2 });
  });
  // 31 第六步：練習車票，不要拍照、不要傳給別人
  shot(U(31).t0, U(32).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '12-step6-ticket', sy = lerp(S(k, ['ticket']), S(k, ['safety', 'confirm']), ease(prog(lt, d * .35, d * .55)));
    ipad(c, k, sy); hl(c, k, 'safety', sy, pop(lt, d * .58), T, '#2f9e44');
    panel(c, T, 6, [['看練習車票', U(31).t0 + .2], ['不要拍照、不要傳', U(31).t0 + d * .5]], { act: 'both', cur: 1 });
  });
  // 32 按確認練習車票
  shot(U(32).t0, U(33).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '12-step6-ticket', sy = S(k, ['safety', 'confirm']);
    ipad(c, k, sy); hl(c, k, 'confirm', sy, pop(lt, .1), T); tap(c, k, 'confirm', sy, lt, d - .2);
    panel(c, T, 6, [['看練習車票', -1], ['不要拍照、不要傳', -1], ['按「確認練習車票」', U(32).t0 + .1]], { act: 'L', cur: 2 });
  });
  // 33 第七步：完成並交給老師
  shot(U(33).t0, U(34).t0, (c, lt, d, T) => {
    bg(c, SKY); const k = '13-step7-before', sy = S(k, ['score', 'finish']);
    ipad(c, k, sy); hl(c, k, 'finish', sy, pop(lt, .2), T); tap(c, k, 'finish', sy, lt, d - .2);
    panel(c, T, 7, [['按「完成並交給老師」', U(33).t0 + .2]], { act: 'L', cur: 0 });
  });
  // 34 100 分，完成！
  shot(U(34).t0, SEC('s2').t1, (c, lt, d, T) => {
    bg(c, SKY); const k = '14-step7-done', sy = S(k, ['score', 'next']);
    ipad(c, k, sy); hl(c, k, 'score', sy, pop(lt, .2), T, '#2f9e44');
    panel(c, T, 7, [['按「完成並交給老師」', -1], ['100 分，完成！', U(34).t0 + .2]], { act: 'both', cur: 1 });
    const [x, y, w] = bxy(k, 'score', sy); sparkle(c, x - 30, y, 70, lt, .3); sparkle(c, x + w + 30, y + 20, 60, lt, .6);
  });

  // ===== 段落三：交換與遇到問題怎麼辦 =====
  // 35 按「下一位學生」換同伴輸入學號
  shot(SEC('s3').t0, U(36).t0, (c, lt, d, T) => {
    bg(c, CREAM); const k = '14-step7-done', sy = S(k, ['score', 'next']);
    ipad(c, k, sy); hl(c, k, 'next', sy, pop(lt, .3), T); tap(c, k, 'next', sy, lt, d * .55);
    panel(c, T, 0, [['按「下一位學生」', U(35).t0 + .3], ['換同伴輸入學號', U(35).t0 + d * .6]], { act: 'both', cur: 1 });
  });
  // 36 It's your turn.（兩人交換位置）
  shot(U(36).t0, U(37).t0, (c, lt, d) => {
    bg(c, CREAM); const s = ease(prog(lt, .2, d - .3)), L = 560, R = 1360;
    avatar(c, 'F', lerp(L, R, s), 500 - Math.sin(s * Math.PI) * 70, 150); avatar(c, 'M', lerp(R, L, s), 500 + Math.sin(s * Math.PI) * 70, 150);
    label(c, '操作員', L, 700, 44, 1, { bg: '#5fb8ff' }); label(c, '核對員', R, 700, 44, 1, { bg: '#ff9a3c' });
    bubble(c, "It's your turn.", W / 2, 220, pop(lt, .1), { size: 64 });
  });
  // 37–38 這個時段沒有合適的火車 → 看任務卡換時段
  shot(U(37).t0, U(39).t0, (c, lt, d, T) => {
    bg(c, CREAM); const k = '15-step2-notrain', sy = S(k, ['start', 'message']);
    ipad(c, k, sy); hl(c, k, 'message', sy, T < U(38).t0 ? pop(lt, .3) : 0, T, RED);
    hl(c, k, 'start', sy, T >= U(38).t0 ? pop(T, U(38).t0 + .3) : 0, T); hl(c, k, 'end', sy, T >= U(38).t0 ? pop(T, U(38).t0 + .3) : 0, T);
    panel(c, T, 0, [['沒有車：不要緊張', U(37).t0 + .3], ['看任務卡，換時段', U(38).t0 + .1]], { act: 'both', cur: T >= U(38).t0 ? 1 : 0 });
  });
  // 39 第四步選錯可以按「修改時段」
  shot(U(39).t0, U(40).t0, (c, lt, d, T) => {
    bg(c, CREAM); const k = '08-step4-list', sy = S(k, ['summary', 'list', 'pick']);
    ipad(c, k, sy); hl(c, k, 'summary', sy, pop(lt, .2), T, '#2f9e44'); hl(c, k, 'back', sy, pop(lt, d * .45), T); tap(c, k, 'back', sy, lt, d - .3);
    panel(c, T, 4, [['時段選錯了？', U(39).t0 + .2], ['按「修改時段」回去改', U(39).t0 + d * .45]], { act: 'L', cur: 1 });
  });
  // 40 網路斷了 → 舉手，拿紙本任務包
  shot(U(40).t0, U(41).t0, (c, lt, d) => {
    bg(c, SKY); ipadIcon(c, 600, 480, 1.3, 1); const k = pop(lt, .3);
    if (k > 0) { c.save(); c.globalAlpha = clamp(k * 1.5); c.lineWidth = 10; c.strokeStyle = RED; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(600, 470, 40 + i * 34, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); } c.restore(); noIcon(c, 600, 430, 120, k); }
    txt(c, '✋', 1060, 470, 170, {}); label(c, '舉手', 1060, 660, 50, pop(lt, d * .35), { bg: '#fff' });
    const p = pop(lt, d * .55); if (p > 0) { c.save(); c.globalAlpha = clamp(p * 1.5); card(c, 1320, 330, 420, 300, '#f6ecd6'); txt(c, '紙本', 1530, 430, 56, {}); txt(c, '任務包', 1530, 520, 56, {}); c.restore(); }
    label(c, '網路斷了、iPad 怪怪的', W / 2, 150, 56, pop(lt, .1), { bg: MUSTARD });
  });
  // 41 要付錢、要身分證、陌生連結 → 停下來，找大人
  shot(U(41).t0, U(42).t0, (c, lt, d) => {
    bg(c, CREAM); label(c, '停下來，找大人', W / 2, 150, 64, pop(lt, d * .7), { bg: '#ffd6d6', color: RED, border: RED });
    [['$', '要付錢', 480, .3], ['ID', '要填身分證', 960, 1.2], ['🔗', '陌生連結', 1440, 2.2]].forEach(([ic, s, x, a]) => {
      const k = pop(lt, a); if (k <= 0) return; c.save(); c.globalAlpha = clamp(k * 1.5); card(c, x - 190, 330, 380, 380, '#fff');
      txt(c, ic, x, 480, ic === 'ID' ? 120 : 140, { en: true, color: '#555' }); txt(c, s, x, 640, 46, {}); c.restore(); noIcon(c, x, 480, 110, k);
    });
  });
  // 42 準備好了嗎？網站訂票任務，開始！
  shot(U(42).t0, TL.dur, (c, lt, d) => {
    bg(c, CREAM); img(c, 'platform', 0, 0, 1920, 1079); c.save(); c.globalAlpha = .25; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.restore();
    const k = pop(lt, 1.2, .5); if (k > 0) { c.save(); c.translate(W / 2, 420); c.scale(k, k); txt(c, '網站訂票任務，開始！', 0, 0, 120, { color: '#ffe36e', stroke: INK, lw: 22 }); c.restore(); }
    sparkle(c, 420, 300, 90, lt, 1.5); sparkle(c, 1500, 330, 80, lt, 1.8);
    const f = prog(lt, d - .8, d); if (f > 0) { c.save(); c.globalAlpha = f; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); }
  });
}

// ---------- 主畫面 ----------
const XF = .35, OFF = document.createElement('canvas'); OFF.width = W; OFF.height = H;
function draw(c, T) {
  const cur = SHOTS.findIndex(s => T >= s.t0 && T < s.t1), i = cur < 0 ? SHOTS.length - 1 : cur, s = SHOTS[i];
  s.fn(c, T - s.t0, s.t1 - s.t0, T);
  const secStart = TL.sections.some(q => Math.abs(q.t0 - s.t0) < 1e-6);   // 段落開頭硬切：分段影片第一格才不會疊到上一段
  if (i > 0 && !secStart && T - s.t0 < XF) {
    const p = SHOTS[i - 1], o = OFF.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.clearRect(0, 0, W, H);
    p.fn(o, T - p.t0, p.t1 - p.t0, T);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - ease((T - s.t0) / XF); c.drawImage(OFF, 0, 0); c.restore();
  }
  pauseOverlay(c, T); drawSectionTag(c, T); drawSubtitle(c, T);
}
