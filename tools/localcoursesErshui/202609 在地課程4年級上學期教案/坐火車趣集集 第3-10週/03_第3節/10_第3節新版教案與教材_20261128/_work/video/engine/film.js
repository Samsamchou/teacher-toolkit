// film.js — 坐火車趣集集 第3節教學影片：共用工具＋全片鏡頭表＋draw(T)
// 同一個 T 永遠畫出同一格（可平行渲染）。時刻資料＝臺鐵 2026-11-28 查詢、乘車日 2026/12/12（與紙本 l3data.py 相同）。
const W = 1920, H = 1080;
const FONT = '"Microsoft JhengHei","Noto Sans TC",sans-serif';
const EN = '"Comic Relief","Microsoft JhengHei",sans-serif';
const INK = '#3b2a2e', CREAM = '#fffbf0', GREEN = '#2f6b3f', MUSTARD = '#f2b134', RED = '#d01f1f', SKY = '#e8f3ec', HL = '#ffe36e';
const IMG = {}, FILES = {
  kids: 'kids_window.png', platform: 'train_platform.png', grandpa: 'c_grandpa.png', grandma: 'c_grandma.png', father: 'c_father.png',
  ershui: 's_ershui.png', yuanquan: 's_yuanquan.png', jiji: 's_jiji.png', shuili: 's_shuili.png', checheng: 's_checheng.png',
  w_timetable: 'w_timetable.png', w_ticket: 'w_ticket.png', w_train: 'w_train.png',
};
function loadImages() {
  return Promise.all(Object.entries(FILES).map(([k, f]) => new Promise(res => {
    const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => { console.error('missing', f); res(); };
    im.src = 'media/' + encodeURIComponent(f);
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

// ---------- 鏡頭表 ----------
const U = n => TL.units[n - 1];
const SEC = k => TL.sections.find(s => s.key === k);
const SHOTS = [];
function shot(t0, t1, fn) { SHOTS.push({ t0, t1, fn }); }
const end = n => (n < TL.units.length ? U(n + 1).t0 : TL.dur);

function buildShots() {
  // ===== 段落一：回想與今天的任務 =====
  // 1–2 嗨我是小晨／我是小哲：車窗揮手圖，鏡頭依說話者推近，名牌彈出
  shot(0, U(3).t0, (c, lt, d, T) => {
    const k = ease(prog(T, U(2).t0 - .3, U(2).t0 + .5)); const z = 1.25, cx = lerp(1010, 1150, k);   // cx 上限 1152：避免右側露黑邊
    c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-cx, -470); img(c, 'kids', 0, 0, 1920, 1079); c.restore();
    label(c, '小晨', 820, 250, 52, pop(T, U(1).t0 + .2), { bg: '#5fb8ff', tail: true });
    label(c, '小哲', 1330, 230, 52, pop(T, U(2).t0), { bg: '#ff9a3c', tail: true });
  });
  // 3 上次搭小火車從二水玩到車埕：五站路線，小火車從二水開到車埕
  const route = (c, lt, opts = {}) => {
    bg(c, SKY); const y = 560, xs = [260, 610, 960, 1310, 1660];
    c.save(); c.lineCap = 'round'; c.lineWidth = 30; c.strokeStyle = INK; c.beginPath(); c.moveTo(xs[0], y); c.lineTo(xs[4], y); c.stroke();
    c.lineWidth = 18; c.strokeStyle = '#d8343a'; c.stroke(); c.restore();
    xs.forEach((x, i) => {
      const on = opts.lit ? opts.lit[i] : 1;
      c.save(); c.beginPath(); c.arc(x, y, 30 + 10 * on, 0, 7); c.fillStyle = on > .5 ? MUSTARD : '#fff'; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.restore();
      txt(c, STN[i][0], x, y + 110, 64, {});
    });
    return xs;
  };
  shot(U(3).t0, U(4).t0, (c, lt, d) => {
    const xs = route(c, lt), k = ease(prog(lt, .4, d - .3));
    trainIcon(c, lerp(xs[0], xs[4], k), 470, 1.6);
    label(c, '起點', xs[0], 380, 40, pop(lt, .3), { bg: MUSTARD, tail: true });
    label(c, '終點', xs[4], 380, 40, pop(lt, d - .6), { bg: MUSTARD, tail: true });
  });
  // 4 五站：五張車站照片依序彈出
  const fiveStations = (c, lt, gap = .6, badge = 0) => {
    bg(c, SKY);
    STN.forEach(([zh, key], i) => {
      const k = pop(lt, .15 + i * gap), x = 50 + i * 368, y = 300;
      if (k <= 0) return;
      c.save(); c.globalAlpha = clamp(k * 1.5); c.translate(x + 165, y + 120); c.scale(k, k); c.translate(-(x + 165), -(y + 120));
      img(c, key, x, y, 340, 260, { cover: true, frame: true });
      txt(c, zh, x + 170, y + 330, 64, {}); c.restore();
    });
  };
  shot(U(4).t0, U(6).t0, (c, lt, d, T) => {
    fiveStations(c, T < U(5).t0 ? lt : 99, (U(4).t1 - U(4).t0 - .4) / 5);
    if (T >= U(5).t0) { label(c, '你記得哪一站？', W / 2, 150, 64, pop(T, U(5).t0), { bg: '#fff' }); }
  });
  // 6 售票小幫手：小晨小哲＋大車票
  shot(U(6).t0, U(7).t0, (c, lt) => {
    bg(c, CREAM);
    c.save(); rr(c, 90, 220, 860, 484, 30); c.clip(); img(c, 'kids', 90, 220, 860, 484, { cover: true }); c.restore();
    c.save(); rr(c, 90, 220, 860, 484, 30); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.restore();
    const k = pop(lt, .6); if (k > 0) { c.save(); c.translate(1420, 470); c.scale(k, k); c.rotate(-.06); ticket(c, -430, -180, 860, TK('？', '？', '？', '？', '？')); c.restore(); }
    label(c, '售票小幫手', 520, 150, 60, pop(lt, .2), { bg: MUSTARD });
  });
  // 7 阿公阿嬤爸爸 12/12 星期六：三人依序出現＋日曆
  const family = (c, lt, opt = {}) => {
    bg(c, CREAM);
    [['grandpa', '阿公', '集集'], ['grandma', '阿嬤', '車埕'], ['father', '爸爸', '水里']].forEach(([k, nm, to], i) => {
      const cx = 330 + i * 520, kk = opt.all ? 1 : pop(lt, .2 + i * .5);
      person(c, k, cx, 900, 660, kk);
      if (kk > 0) label(c, nm, cx, 190, 50, kk, { bg: '#fff' });
      if (opt.dest) label(c, '去' + to, cx + 150, 330, 46, pop(lt, opt.dest[i]), { bg: MUSTARD, tail: true });
      if (opt.q) { const q = pop(lt, opt.q[i]); if (q > 0) { c.save(); c.translate(cx + 160, 360); c.rotate(Math.sin(lt * 5 + i) * .12); c.scale(q, q); txt(c, '？', 0, 0, 170, { color: '#ffd84a', stroke: INK, lw: 22 }); c.restore(); } }
    });
  };
  const calendar = (c, x, y, k) => {
    if (k <= 0) return; c.save(); c.translate(x, y); c.scale(k, k);
    rr(c, -150, -120, 300, 240, 22); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    c.fillStyle = RED; rr(c, -150, -120, 300, 70, 22); c.fill(); c.stroke();
    txt(c, '星期六', 0, -84, 38, { color: '#fff' }); txt(c, '12/12', 0, 30, 76, { en: true }); c.restore();
  };
  shot(U(7).t0, U(8).t0, (c, lt) => { family(c, lt); calendar(c, 1680, 760, pop(lt, 1.8)); });
  // 8 各自要去的站
  shot(U(8).t0, U(9).t0, (c, lt, d) => family(c, lt, { all: true, dest: [.3, d * .35, d * .68] }));
  // 9 他們要搭哪一班車：每人頭上大問號＋「查出來！」
  shot(U(9).t0, SEC('s1').t1, (c, lt) => {
    family(c, lt, { all: true, q: [.2, .45, .7] });
    label(c, '要搭哪一班車？', 1650, 560, 56, pop(lt, 1.4), { bg: MUSTARD });
  });

  // ===== 段落二：手指走讀時刻表與六欄車票 =====
  const TTX = 300, TTY = 300, TTW = 1320;
  // 10 要買票先會看時刻表
  shot(SEC('s2').t0, U(11).t0, (c, lt) => {
    bg(c, CREAM); const k = ease(prog(lt, .3, 1.1));
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 60); timetable(c, TTX, TTY, TTW, { rows: 0 }); c.restore();
    label(c, '時刻表', W / 2, 170, 64, pop(lt, .2), { bg: MUSTARD });
  });
  // 11–12 Timetable. 換你說
  shot(U(11).t0, U(13).t0, (c, lt) => {
    bg(c, SKY); card(c, 560, 170, 800, 600); img(c, 'w_timetable', 600, 200, 720, 540);
    txt(c, 'timetable', W / 2, 860, 110, { en: true });
  });
  // 13 早上 9 點到下午 2 點從二水出發
  shot(U(13).t0, U(14).t0, (c, lt) => {
    bg(c, CREAM); const g = timetable(c, TTX, TTY, TTW, { rows: 0, hlCol: lt > 1.2 ? 1 : null });
    label(c, '二水出發　09:00–14:00', W / 2, 170, 60, pop(lt, .3), { bg: '#fff' });
  });
  // 14 四班：逐列出現
  shot(U(14).t0, U(15).t0, (c, lt, d) => {
    bg(c, CREAM); const r = prog(lt, 1.0, d - .3) * 4; timetable(c, TTX, TTY, TTW, { rows: r });
    label(c, '4 班車', W / 2, 170, 60, pop(lt, d - .4), { bg: MUSTARD });
  });
  // 15 例題卡
  const quest = (c, lt) => { card(c, 360, 120, 1200, 120, '#fff'); txt(c, '例題：我要去車埕，10:15 以前到。', W / 2, 180, 56, {}); };
  shot(U(15).t0, U(16).t0, (c, lt) => { bg(c, CREAM); timetable(c, TTX, TTY + 40, TTW); c.save(); c.globalAlpha = pop(lt, .2); quest(c, lt); c.restore(); });
  // 16 第一步：找車埕到那一欄（手指移過去）
  shot(U(16).t0, U(17).t0, (c, lt, d) => {
    bg(c, CREAM); quest(c, lt); const g = timetable(c, TTX, TTY + 40, TTW, { hlCol: lt > 1.4 ? 4 : null });
    const k = ease(prog(lt, .3, 1.4)); finger(c, lerp(900, TTX + g.cw * 4.5, k), lerp(900, TTY + 40 + 60, k), 1.2);
    label(c, '① 抵達站', 1760, 420, 44, pop(lt, 1.5), { bg: MUSTARD });
  });
  // 17 第二步：往下看時間
  shot(U(17).t0, U(18).t0, (c, lt, d) => {
    bg(c, CREAM); quest(c, lt); const g = timetable(c, TTX, TTY + 40, TTW, { hlCol: 4 });
    const k = ease(prog(lt, .3, d - .3)); const [fx] = g.cell(4, 0); finger(c, fx + 40, lerp(TTY + 140, TTY + 40 + g.rh * 4.7, k), 1.2);
    label(c, '② 看時間', 1760, 420, 44, pop(lt, .3), { bg: MUSTARD });
  });
  // 18 3、2、1 倒數
  shot(U(18).t0, U(19).t0, (c, lt, d, T) => {
    bg(c, CREAM); quest(c, lt); timetable(c, TTX, TTY + 40, TTW, { hlCol: 4 });
    const u = U(18), cd = ['3', '2', '1'], seg = (u.t1 - u.t0) * .55, st = u.t0 + (u.t1 - u.t0) * .4;
    const i = Math.floor((T - st) / (seg / 3)); if (T >= st && i >= 0 && i < 3) { c.save(); c.globalAlpha = .85; c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, 560, 170, 0, 7); c.fill(); c.restore(); txt(c, cd[i], W / 2, 570, 240, { en: true, color: RED }); }
    else if (T < st) label(c, '是哪一班？', W / 2, 560, 80, pop(lt, .1), { bg: MUSTARD });
  });
  // 19 答案 2707
  shot(U(19).t0, U(20).t0, (c, lt) => {
    bg(c, CREAM); quest(c, lt); timetable(c, TTX, TTY + 40, TTW, { hlCol: 4, hlRow: 0 });
    label(c, '③ 2707', 1760, 420, 50, pop(lt, .1), { bg: '#dff5c8', en: true }); sparkle(c, TTX + 130, TTY + 40 + 140, 60, lt, .2);
    label(c, '09:15 出發', 1760, 560, 40, pop(lt, 1.6), { bg: '#fff', en: true }); label(c, '10:08 到車埕', 1760, 660, 40, pop(lt, 3.2), { bg: '#fff' });
  });
  // 20–21 Point to the train. 換你說
  shot(U(20).t0, U(22).t0, (c, lt) => {
    bg(c, CREAM); const g = timetable(c, TTX, TTY + 40, TTW, { hlRow: 0 });
    const [x, y] = g.cell(0, 0); finger(c, x + 30, y + 10 + Math.sin(lt * 6) * 6, 1.3);
    label(c, 'Point to the train.', W / 2, 180, 64, pop(lt, .1), { bg: '#fff', en: true });
  });
  // 22 核對車票
  const T2707 = TK('車埕', '2707', '09:15', '10:08');
  shot(U(22).t0, U(23).t0, (c, lt) => {
    bg(c, SKY); const k = ease(prog(lt, .2, 1.0)); c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 80); ticket(c, 360, 250, 1200, T2707); c.restore();
    label(c, '核對車票', W / 2, 160, 60, pop(lt, .1), { bg: MUSTARD });
  });
  // 23 六個地方：六欄依序亮
  shot(U(23).t0, U(24).t0, (c, lt, d) => {
    bg(c, SKY); const n = Math.min(6, Math.floor(prog(lt, .4, d) * 6.99));
    ticket(c, 360, 250, 1200, T2707, { on: FIELDS.slice(0, n).map(f => f[0]) });
    label(c, '6 個地方', W / 2, 160, 60, pop(lt, .1), { bg: MUSTARD });
  });
  // 24–26 from/to、date/train、depart/arrive
  [[24, ['from', 'to'], 'from 從　to 到'], [25, ['date', 'train'], 'date 日期　train 車次'], [26, ['depart', 'arrive'], 'depart 出發　arrive 抵達']].forEach(([n, on, lab]) => {
    shot(U(n).t0, end(n), (c, lt) => { bg(c, SKY); ticket(c, 360, 250, 1200, T2707, { on }); label(c, lab, W / 2, 160, 56, pop(lt, .1), { bg: '#fff', en: true }); });
  });
  // 27 和時刻表對一對：上車票、下時刻表那一列
  shot(U(27).t0, U(28).t0, (c, lt) => {
    bg(c, SKY); ticket(c, 520, 120, 880, T2707, { on: ['train', 'depart', 'arrive'] });
    const g = timetable(c, 300, 560, 1320, { rh: 70, hlRow: 0 });
    c.save(); c.setLineDash([14, 10]); c.lineWidth = 6; c.strokeStyle = RED; c.globalAlpha = prog(lt, .5, 1.2);
    [[0, 650], [1, 960], [4, 1260]].forEach(([col, tx]) => { const [x, y] = g.cell(col, 0); c.beginPath(); c.moveTo(x, y - 30); c.lineTo(tx, 480); c.stroke(); });
    c.restore();
  });
  // 28–30 核對對話
  shot(U(28).t0, SEC('s2').t1, (c, lt, d, T) => {
    bg(c, SKY); ticket(c, 1180, 600, 620, T2707, { on: ['train'] });
    const q = pop(T, U(28).t0), a = pop(T, U(29).t0);
    if (q > 0) { card(c, 120, 230, 1000, 170); txt(c, '核對員', 230, 270, 30, { color: '#8a5a2b' }); txt(c, 'Is the train number right?', 620, 335, 58, { en: true }); }
    if (a > 0) { card(c, 520, 440, 560, 150); txt(c, '查表員', 630, 478, 30, { color: '#8a5a2b' }); txt(c, 'Yes, it is.', 800, 535, 64, { en: true }); }
    if (T >= U(30).t0) label(c, '兩個人一起說！', W / 2, 150, 60, pop(T, U(30).t0), { bg: MUSTARD });
  });

  // ===== 段落三：雙人三輪任務說明 =====
  // 31 兩人一組：查表員／核對員
  shot(SEC('s3').t0, U(32).t0, (c, lt) => {
    bg(c, CREAM); c.save(); rr(c, 360, 200, 1200, 675, 30); c.clip(); img(c, 'kids', 360, 200, 1200, 675, { cover: true }); c.restore();
    c.save(); rr(c, 360, 200, 1200, 675, 30); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.restore();
    label(c, '查表員', 760, 300, 50, pop(lt, 1.6), { bg: '#5fb8ff', tail: true }); label(c, '核對員', 1200, 280, 50, pop(lt, 2.6), { bg: '#ff9a3c', tail: true });
    label(c, '兩人一組', W / 2, 140, 60, pop(lt, .2), { bg: MUSTARD });
  });
  // 32 查表圈車次 → 訂票單六欄
  const stepBox = (c, x, n, t, k) => { if (k <= 0) return; c.save(); c.globalAlpha = clamp(k * 1.5); card(c, x, 260, 760, 560); label(c, String(n), x + 70, 320, 50, 1, { bg: MUSTARD }); txt(c, t, x + 380, 760, 50, {}); c.restore(); };
  shot(U(32).t0, U(33).t0, (c, lt, d) => {
    bg(c, CREAM);
    stepBox(c, 140, 1, '查表圈車次', pop(lt, .2)); if (lt > .2) { img(c, 'w_timetable', 260, 360, 520, 390); c.save(); c.lineWidth = 8; c.strokeStyle = RED; c.beginPath(); c.ellipse(345, 455, 70, 34, 0, 0, 7); c.stroke(); c.restore(); }
    const k2 = pop(lt, d * .5); stepBox(c, 1020, 2, '訂票單寫六欄', k2);
    if (k2 > 0) { c.save(); c.globalAlpha = clamp(k2 * 1.5); for (let i = 0; i < 6; i++) { c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(1110 + (i % 3) * 190, 400 + Math.floor(i / 3) * 140, 170, 110); } c.restore(); }
  });
  // 33 甲乙兩張票：選正確、圈錯欄（用示範例子，不洩漏任務答案）
  shot(U(33).t0, U(34).t0, (c, lt, d) => {
    bg(c, SKY); const demo = TK('集集', '2711', '10:40', '11:10');
    ticket(c, 120, 300, 820, demo, { tag: '票 甲', ok: lt > d * .45 ? true : null });
    ticket(c, 980, 300, 820, Object.assign({}, demo, { date: '12/13' }), { tag: '票 乙', bad: lt > d * .7 ? 'date' : null, ok: lt > d * .45 ? false : null });
    label(c, '選出正確的票，圈出錯的那一欄', W / 2, 170, 50, pop(lt, .2), { bg: '#fff' });
  });
  // 34 每輪交換，三輪：阿公、阿嬤、爸爸
  shot(U(34).t0, U(35).t0, (c, lt, d) => {
    bg(c, CREAM);
    [['grandpa', '第 1 輪'], ['grandma', '第 2 輪'], ['father', '第 3 輪']].forEach(([k, r], i) => {
      const cx = 360 + i * 600, kk = pop(lt, .3 + i * d * .22);
      person(c, k, cx, 880, 560, kk); if (kk > 0) label(c, r, cx, 250, 48, kk, { bg: MUSTARD });
      if (i < 2 && lt > .6 + i * d * .22) { c.save(); c.lineWidth = 10; c.strokeStyle = GREEN; c.beginPath(); c.arc(cx + 300, 520, 70, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.restore(); txt(c, '交換', cx + 300, 560, 36, { color: GREEN }); }
    });
  });
  // 35 找不到車不要亂選：時段 12:00–13:00 空白
  shot(U(35).t0, U(36).t0, (c, lt) => {
    bg(c, CREAM); const g = timetable(c, TTX, TTY + 40, TTW);
    c.save(); c.globalAlpha = .9; const y = TTY + 40 + g.rh * 3 - 10; c.fillStyle = 'rgba(208,31,31,.15)'; c.fillRect(TTX, y, TTW, 20); c.restore();
    label(c, '12:00–13:00 出發的車？', W / 2, 180, 56, pop(lt, .2), { bg: '#fff' });
    const q = pop(lt, 1.0); if (q > 0) { c.save(); c.translate(1720, 520); c.scale(q, q); txt(c, '？', 0, 0, 200, { color: '#ffd84a', stroke: INK, lw: 24 }); c.restore(); }
  });
  // 36 寫沒有車，再換時段
  shot(U(36).t0, U(37).t0, (c, lt, d) => {
    bg(c, CREAM); timetable(c, TTX, TTY + 40, TTW, { hlRow: lt > d * .55 ? 3 : null });
    const k = pop(lt, .2); if (k > 0) { c.save(); c.translate(560, 170); c.rotate(-.05); c.scale(k, k); label(c, '沒有車', 0, 0, 80, 1, { bg: '#ffd6d6', color: RED, border: RED }); c.restore(); }
    label(c, '換成 13:00–14:00 再查', 1550, 170, 44, pop(lt, d * .55), { bg: '#dff5c8' });
  });
  // 37 下一節網站
  shot(U(37).t0, U(38).t0, (c, lt) => {
    bg(c, SKY); const steps = ['學號', '日期時段', '選站', '選車次', '核對六欄', '練習車票', '交給老師'];
    steps.forEach((s, i) => { const x = 90 + i * 255, k = pop(lt, .2 + i * .25); if (k <= 0) return; c.save(); c.globalAlpha = clamp(k * 1.5); card(c, x, 360, 230, 280); label(c, String(i + 1), x + 115, 430, 44, 1, { bg: MUSTARD }); txt(c, s, x + 115, 560, 38, {}); c.restore(); });
    label(c, '下一節：在 iPad 上訂票', W / 2, 190, 60, pop(lt, .1), { bg: '#fff' });
  });
  // 38–43（新增 11/29）每一組會拿到什麼：時刻表、任務袋（三張任務卡，各配甲乙兩張票）、我的訂票單；出口票做完才發
  shot(U(38).t0, SEC('s3').t1, (c, lt, d, T) => {
    bg(c, CREAM);
    label(c, '每一組會拿到', W / 2, 120, 60, pop(T, U(38).t0 + .1), { bg: MUSTARD });
    // 還沒出現的位置先畫虛線空框，標 ①②③
    c.save(); c.setLineDash([16, 12]); c.lineWidth = 5; c.strokeStyle = 'rgba(59,42,46,.35)';
    [[70, 230, 460, 470, U(39).t0, '①'], [580, 230, 760, 600, U(40).t0, '②'], [1390, 230, 460, 470, U(42).t0, '③']].forEach(([x, y, w, h, t, n]) => {
      if (T < t) { rr(c, x, y, w, h, 28); c.stroke(); txt(c, n, x + w / 2, y + h / 2, 90, { color: 'rgba(59,42,46,.3)' }); } });
    c.restore();
    // ① 時刻表
    const k1 = pop(T, U(39).t0);
    if (k1 > 0) { c.save(); c.globalAlpha = clamp(k1 * 1.5); card(c, 70, 230, 460, 470); img(c, 'w_timetable', 100, 300, 400, 300);
      label(c, '① 時刻表', 300, 640, 40, 1, { bg: '#fff' }); txt(c, '1 張', 300, 740, 40, { color: GREEN }); c.restore(); }
    // ② 任務袋：三張任務卡＋每張配甲乙兩張票
    const k2 = pop(T, U(40).t0), k3 = T >= U(41).t0;
    if (k2 > 0) { c.save(); c.globalAlpha = clamp(k2 * 1.5); card(c, 580, 230, 760, 600, '#f6ecd6');
      [['grandpa', '阿公'], ['grandma', '阿嬤'], ['father', '爸爸']].forEach(([key, nm], i) => {
        const x = 630 + i * 240; c.save(); rr(c, x, 270, 210, 300, 18); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.restore();
        person(c, key, x + 105, 530, 230, 1); txt(c, nm + '任務卡', x + 105, 552, 26, {});
        if (k3) { const kk = pop(T, U(41).t0 + i * .35); if (kk > 0) { c.save(); c.globalAlpha = clamp(kk * 1.5);
          ['甲', '乙'].forEach((tg, j) => { const tx = x + 5 + j * 105, ty = 600; rr(c, tx, ty, 98, 64, 10); c.fillStyle = '#fffae8'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
            c.fillStyle = GREEN; c.fillRect(tx + 2, ty + 2, 94, 16); txt(c, '票' + tg, tx + 49, ty + 42, 24, {}); }); c.restore(); } }
      });
      label(c, '② 任務袋', 960, 730, 40, 1, { bg: '#fff' }); txt(c, '3 張任務卡＋6 張票', 960, 800, 36, { color: GREEN }); c.restore(); }
    // ③ 我的訂票單
    const k4 = pop(T, U(42).t0);
    if (k4 > 0) { c.save(); c.globalAlpha = clamp(k4 * 1.5); card(c, 1390, 230, 460, 470);
      c.fillStyle = GREEN; c.fillRect(1420, 290, 400, 40); for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) { c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(1420 + q * 66.6, 330 + r * 80, 66.6, 80); }
      label(c, '③ 我的訂票單', 1620, 640, 40, 1, { bg: '#fff' }); txt(c, '1 張', 1620, 740, 40, { color: GREEN }); c.restore(); }
    // 出口票：做完才發
    const k5 = pop(T, U(43).t0);
    if (k5 > 0) { label(c, '出口票', 1740, 845, 50, k5, { bg: '#ffd6d6' }); c.save(); c.globalAlpha = Math.min(1, k5); txt(c, '做完任務才發', 1740, 925, 36, { color: RED }); c.restore(); }
  });
  // ===== 段落四（11/29 教師要求）：兩人示範一輪 =====
  // 版面固定：左邊＝查表員、右邊＝核對員（頭像從車窗圖裁圓）；正在做事的人亮、另一人變淡。示範題沿用例題（車埕 10:15 以前到 → 2707）。
  const DT = 360, DW = 1200, DY = 340;                       // 示範時刻表（左右讓出頭像位置）
  const DQ = c => { card(c, DT, 120, DW, 120, '#fff'); txt(c, '示範卡：我要去車埕，10:15 以前到。', W / 2, 180, 54, {}); };
  const OKT = TK('車埕', '2707', '09:15', '10:08'), BADT = Object.assign({}, OKT, { arrive: '09:49' });
  // roles：act＝'L'／'R'／'both'；sw＝交換進度 0→1（小晨從左走到右、小哲從右走到左）
  const roles = (c, act, sw = 0, k = 1) => {
    if (k <= 0) return;
    const L = [190, 500], R = [1730, 500], s = ease(sw);
    const pos = { F: [lerp(L[0], R[0], s), L[1] - Math.sin(s * Math.PI) * 60], M: [lerp(R[0], L[0], s), R[1] + Math.sin(s * Math.PI) * 60] };
    const side = { F: s < .5 ? 'L' : 'R', M: s < .5 ? 'R' : 'L' };
    c.save(); c.globalAlpha = clamp(k * 1.5);
    label(c, '查表員', L[0], 650, 40, 1, { bg: '#5fb8ff' }); label(c, '核對員', R[0], 650, 40, 1, { bg: '#ff9a3c' });
    ['F', 'M'].forEach(w => {
      const on = act === 'both' || act === side[w], [x, y] = pos[w];
      if (on && sw === 0) { c.save(); c.fillStyle = 'rgba(255,227,110,.75)'; c.beginPath(); c.arc(x, y, 118, 0, 7); c.fill(); c.restore(); }
      avatar(c, w, x, y, 95, { alpha: on || sw > 0 ? 1 : .4 });
      txt(c, w === 'F' ? '小晨' : '小哲', x, y - 128, 34, { stroke: '#fff', lw: 8 });
    });
    c.restore();
  };
  // 我的訂票單（示範列）：n＝已寫幾欄（可為小數，逐欄彈出）；pick＝圈甲／乙；check＝核對句打勾
  const BCOL = [['', 130], ['from 從', 140], ['to 到', 140], ['date 日期', 150], ['train 車次', 160], ['depart 出發', 170], ['arrive 抵達', 170], ['正確的票', 160]];
  const BVAL = ['二水', '車埕', '12/12', '2707', '09:15', '10:08'];
  const booking = (c, x, y, o = {}) => {
    const s = o.s || 1, hh = 64 * s, rh = 110 * s; let xx = x; const xs = BCOL.map(([, w]) => { const v = xx; xx += w * s; return v; }), w = xx - x;
    c.save(); rr(c, x - 12, y - 58 * s, w + 24, hh + rh + 70 * s, 20); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.restore();
    txt(c, '我的訂票單', x + 12, y - 28 * s, 30 * s, { align: 'left' });
    c.fillStyle = GREEN; c.fillRect(x, y, w, hh);
    BCOL.forEach(([t, cw], i) => { if (t) txt(c, t, xs[i] + cw * s / 2, y + hh / 2, 24 * s, { color: '#fff', en: true }); });
    c.save(); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x, y, w, hh + rh); xs.slice(1).forEach(v => { c.beginPath(); c.moveTo(v, y); c.lineTo(v, y + hh + rh); c.stroke(); }); c.restore();
    txt(c, '示範', xs[0] + 65 * s, y + hh + rh / 2, 34 * s, {});
    const n = o.n == null ? 6 : o.n;
    BVAL.forEach((v, i) => { const k = pop(n, i + .01, .9); if (k <= 0) return; c.save(); c.globalAlpha = clamp(k * 1.5);
      const cx = xs[i + 1] + BCOL[i + 1][1] * s / 2, cy = y + hh + rh / 2; c.translate(cx, cy); c.scale(k, k);
      txt(c, v, 0, 0, 40 * s, { en: i > 1, color: '#1d4fbf' }); c.restore(); });
    const px = xs[7] + 80 * s, py = y + hh + rh * .38;
    txt(c, '甲　乙', px, py, 34 * s, {});
    if (o.pick) { c.save(); c.lineWidth = 6; c.strokeStyle = RED; c.globalAlpha = clamp(o.pick * 1.5); c.beginPath(); c.arc(px - 30 * s, py, 28 * s, 0, 7); c.stroke(); c.restore(); }
    txt(c, o.check ? '☑ 核對句' : '☐ 核對句', px, y + hh + rh * .78, 24 * s, { color: o.check ? GREEN : INK });
    return { x, y, w, h: hh + rh, cell: i => [xs[i + 1] + BCOL[i + 1][1] * s / 2, y + hh + rh / 2] };
  };
  // 44–45 介紹兩個角色＋示範卡
  shot(SEC('s4').t0, U(46).t0, (c, lt, d, T) => {
    bg(c, CREAM);
    const k1 = pop(T, U(44).t0 + .2), k2 = pop(T, U(44).t0 + 1.6);
    [['F', 600, '查表員', '#5fb8ff', k1], ['M', 1320, '核對員', '#ff9a3c', k2]].forEach(([w, x, r, col, k]) => {
      if (k <= 0) return; c.save(); c.globalAlpha = clamp(k * 1.5); c.translate(x, 500); c.scale(k, k);
      avatar(c, w, 0, 0, 170); label(c, r, 0, 240, 56, 1, { bg: col }); txt(c, w === 'F' ? '小晨' : '小哲', 0, -215, 46, {}); c.restore();
    });
    label(c, '兩人示範一輪', W / 2, 130, 56, pop(lt, .2), { bg: MUSTARD });
    const q = pop(T, U(45).t0 + .2);
    if (q > 0) { c.save(); c.globalAlpha = clamp(q * 1.5); c.fillStyle = 'rgba(255,251,240,.85)'; c.fillRect(0, 0, W, H);
      c.translate(W / 2, 520); c.scale(q, q); card(c, -620, -110, 1240, 220, '#fff'); label(c, '示範卡', -480, -110, 40, 1, { bg: MUSTARD });
      txt(c, '我要去車埕，10:15 以前到。', 0, 15, 70, {}); c.restore(); }
  });
  // 46 查表員念任務卡、用手指查表
  shot(U(46).t0, U(47).t0, (c, lt, d) => {
    bg(c, CREAM); roles(c, 'L'); DQ(c); timetable(c, DT, DY, DW);
    const k = ease(prog(lt, d * .45, d - .2)); finger(c, lerp(700, DT + 140, k), lerp(200, DY + 30, k), 1.2);
    label(c, '① 念任務卡', 190, 820, 36, pop(lt, .2), { bg: '#fff' });
  });
  // 47 車埕到那一欄 → 往下找 → 2707 圈起來
  shot(U(47).t0, U(48).t0, (c, lt, d) => {
    bg(c, CREAM); roles(c, 'L'); DQ(c);
    const g = timetable(c, DT, DY, DW, { hlCol: 4, hlRow: lt > d * .6 ? 0 : null });
    const k = ease(prog(lt, .2, d * .5)); const [fx, fy] = g.cell(4, 0); finger(c, fx + 40, lerp(DY + 20, fy + 10, k), 1.2);
    const e = prog(lt, d * .6, d * .85); if (e > 0) { const [x, y] = g.cell(0, 0); c.save(); c.lineWidth = 9; c.strokeStyle = RED; c.beginPath(); c.ellipse(x, y, 110, 42, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e); c.stroke(); c.restore(); }
    label(c, '② 圈車次', 190, 820, 36, pop(lt, d * .6), { bg: '#fff' });
  });
  // 48 核對員說 Point to the train. → 查表員手指 2707
  shot(U(48).t0, U(49).t0, (c, lt) => {
    bg(c, CREAM); roles(c, 'R'); DQ(c);
    const g = timetable(c, DT, DY, DW, { hlRow: 0 }); const [x, y] = g.cell(0, 0);
    c.save(); c.lineWidth = 9; c.strokeStyle = RED; c.beginPath(); c.ellipse(x, y, 110, 42, 0, 0, 7); c.stroke(); c.restore();
    finger(c, x + 30, y + 14 + Math.sin(lt * 6) * 6, 1.3);
    label(c, 'Point to the train.', 1745, 215, 30, pop(lt, .1), { bg: '#fff', en: true, tail: true });
  });
  // 49 查表員讀出出發、抵達時間
  shot(U(49).t0, U(50).t0, (c, lt, d) => {
    bg(c, CREAM); roles(c, 'L'); DQ(c);
    const g = timetable(c, DT, DY, DW, { hlRow: 0 }); const [x, y] = g.cell(0, 0);
    c.save(); c.lineWidth = 9; c.strokeStyle = RED; c.beginPath(); c.ellipse(x, y, 110, 42, 0, 0, 7); c.stroke(); c.restore();
    [[1, '出發', d * .3], [4, '到車埕', d * .6]].forEach(([col, t, a]) => { const k = pop(lt, a); if (k <= 0) return; const [cx, cy] = g.cell(col, 0);
      c.save(); c.lineWidth = 7; c.strokeStyle = '#1d4fbf'; c.globalAlpha = clamp(k * 1.5); rr(c, cx - 105, cy - 40, 210, 80, 14); c.stroke(); c.restore();
      label(c, t, cx, DY - 2, 32, k, { bg: '#dbe7ff', tail: true }); });
  });
  // 50 核對員把答案寫進訂票單（空的訂票單出現，筆移過去）
  shot(U(50).t0, U(51).t0, (c, lt) => {
    bg(c, SKY); roles(c, 'R');
    const k = ease(prog(lt, .1, .7)); c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 60); booking(c, 380, 380, { n: 0, s: 1.05 }); c.restore();
    label(c, '③ 寫訂票單六欄', W / 2, 180, 52, pop(lt, .3), { bg: MUSTARD });
    timetable(c, 560, 650, 800, { rh: 46, hlRow: 0 });
  });
  // 51 一欄一欄寫上去（跟著旁白逐欄出現）
  shot(U(51).t0, U(52).t0, (c, lt, d) => {
    bg(c, SKY); roles(c, 'R');
    const n = prog(lt, .1, d - .3) * 6.2, b = booking(c, 380, 380, { n, s: 1.05 });
    label(c, '③ 寫訂票單六欄', W / 2, 180, 52, 1, { bg: MUSTARD });
    timetable(c, 560, 650, 800, { rh: 46, hlRow: 0 });
    const i = Math.min(5, Math.floor(n)); if (n < 6) { const [x, y] = b.cell(i); finger(c, x + 20, y + 10, 1); }
  });
  // 52–54 甲乙兩張票和訂票單對一對；乙票 arrive 錯 → 圈起來；甲票正確 → 訂票單圈甲
  shot(U(52).t0, U(55).t0, (c, lt, d, T) => {
    bg(c, SKY); roles(c, 'R');
    const pick = T >= U(54).t0 ? pop(T, U(54).t0 + .8) : 0;
    booking(c, 470, 175, { s: .9, pick });
    const scan = T < U(53).t0 ? FIELDS[Math.min(5, Math.floor(prog(T, U(52).t0 + .4, U(53).t0 - .2) * 6))][0] : null;
    const bad = T >= U(53).t0 + 1.2 ? 'arrive' : null;
    ticket(c, 350, 420, 590, OKT, { tag: '票 甲', on: scan ? [scan] : (T >= U(54).t0 ? FIELDS.map(f => f[0]) : null) });
    ticket(c, 985, 420, 590, BADT, { tag: '票 乙', on: scan ? [scan] : null, bad });
    if (T >= U(54).t0) label(c, '✔ 正確', 645, 715, 36, pop(T, U(54).t0 + .2), { bg: '#dff5c8' });
    if (bad) { label(c, '✘ 錯一欄', 1280, 715, 36, pop(T, U(53).t0 + 1.2), { bg: '#ffd6d6' }); label(c, '09:49 是集集到的時間', 1280, 800, 32, pop(T, U(53).t0 + 1.6), { bg: '#fff', en: true }); }
    label(c, '④ 甲、乙和訂票單對一對', W / 2, 100, 44, pop(lt, .2), { bg: MUSTARD });
  });
  // 55–57 核對句一問一答 → 打勾，完成一輪
  shot(U(55).t0, U(58).t0, (c, lt, d, T) => {
    bg(c, SKY); roles(c, T >= U(57).t0 ? 'both' : (T >= U(56).t0 ? 'L' : 'R'));
    booking(c, 470, 175, { s: .9, pick: 1, check: T >= U(57).t0 + .6 });
    const q = pop(T, U(55).t0), a = pop(T, U(56).t0);
    if (q > 0) { c.save(); c.globalAlpha = clamp(q * 1.5); card(c, 760, 420, 820, 160); txt(c, '核對員問', 870, 455, 28, { color: '#8a5a2b' }); txt(c, 'Is the train number right?', 1170, 520, 50, { en: true }); c.restore(); }
    if (a > 0) { c.save(); c.globalAlpha = clamp(a * 1.5); card(c, 340, 610, 560, 150); txt(c, '查表員答', 450, 645, 28, { color: '#8a5a2b' }); txt(c, 'Yes, it is.', 620, 705, 56, { en: true }); c.restore(); }
    const f = pop(T, U(57).t0 + .9); if (f > 0) label(c, '✔ 第 1 輪完成！', 1250, 690, 50, f, { bg: '#dff5c8' });
    label(c, '⑤ 說核對句、打勾', W / 2, 100, 44, pop(lt, .2), { bg: MUSTARD });
  });
  // 58 下一輪交換：小晨、小哲換位置
  shot(U(58).t0, U(59).t0, (c, lt, d) => {
    bg(c, CREAM); roles(c, 'both', prog(lt, d * .3, d * .75));
    label(c, '第 2 輪：交換工作！', W / 2, 200, 66, pop(lt, .2), { bg: MUSTARD });
    const k = prog(lt, d * .3, d * .75); if (k > 0 && k < 1) { c.save(); c.lineWidth = 12; c.strokeStyle = GREEN; c.globalAlpha = Math.sin(k * Math.PI);
      c.beginPath(); c.arc(W / 2, 580, 260, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.arc(W / 2, 480, 260, Math.PI * .15, Math.PI * .85); c.stroke(); c.restore(); }
    txt(c, '阿公 → 阿嬤 → 爸爸，每一輪都交換', W / 2, 850, 44, { color: GREEN });
  });
  // 59 準備好了嗎？開始！
  shot(U(59).t0, TL.dur, (c, lt, d) => {
    bg(c, CREAM); img(c, 'platform', 0, 0, 1920, 1079); c.save(); c.globalAlpha = .25; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.restore();
    const k = pop(lt, 1.2, .5); if (k > 0) { c.save(); c.translate(W / 2, 420); c.scale(k, k); txt(c, '訂票任務，開始！', 0, 0, 130, { color: '#ffe36e', stroke: INK, lw: 22 }); c.restore(); }
    sparkle(c, 500, 300, 90, lt, 1.5); sparkle(c, 1450, 330, 80, lt, 1.8);
    const f = prog(lt, d - .8, d); if (f > 0) { c.save(); c.globalAlpha = f; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); }
  });
}

// ---------- 主畫面 ----------
const XF = .35, OFF = document.createElement('canvas'); OFF.width = W; OFF.height = H;
function draw(c, T) {
  const cur = SHOTS.findIndex(s => T >= s.t0 && T < s.t1), i = cur < 0 ? SHOTS.length - 1 : cur, s = SHOTS[i];
  s.fn(c, T - s.t0, s.t1 - s.t0, T);
  if (i > 0 && T - s.t0 < XF) {
    const p = SHOTS[i - 1], o = OFF.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.clearRect(0, 0, W, H);
    p.fn(o, T - p.t0, p.t1 - p.t0, T);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - ease((T - s.t0) / XF); c.drawImage(OFF, 0, 0); c.restore();
  }
  pauseOverlay(c, T); drawSectionTag(c, T); drawSubtitle(c, T);
}
