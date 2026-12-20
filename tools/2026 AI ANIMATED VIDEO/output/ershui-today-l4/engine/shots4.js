// shots4.js — 〈水和山〉逐句鏡頭表。台詞＝timeline.lines（用台詞開頭 LT('…') 找句子）。
// 第 1 段：B01（從八卦山往南看二水，照真實照片重畫）六種線索一個一個亮；五字帶念；暫停畫面。
// 其餘段落先用「畫面說明」暫代，試片通過後再逐段做（第 2 段 3D 沙盤由 RunPod 渲染接入 S3D）。

// ---- 共用小畫 ----
function sky(c, top = '#8fd0ff', bot = '#e8f6ff') { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function blurBg(c, key, a = .55) { c.save(); c.filter = 'blur(14px) brightness(1.05)'; if (IMG[key]) c.drawImage(IMG[key], -40, -30, W + 80, H + 60); c.filter = 'none'; c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(0, 0, W, H); c.restore(); }
function board(c) {
  c.fillStyle = '#7a5332'; c.fillRect(0, 0, W, H);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2f5d48'); g.addColorStop(1, '#244a3a');
  c.fillStyle = g; rrect(c, 40, 40, W - 80, H - 80, 20); c.fill();
}
// 字卡圖：每個單字指定裁切範圍（原圖 1536×864 座標）
const WORD_CROP = { 'mountain': ['B01', 0, 500, 700, 359], 'field': ['B05', 700, 230, 760, 400], 'water': ['B04', 0, 160, 760, 400],
  'village': ['B07', 380, 160, 760, 400], 'wild animal': ['B08', 790, 30, 440, 245] };
function wordCard(c, w, lt) {
  const flip = prog(lt, 0, .7), sx = Math.abs(Math.cos(flip * Math.PI)), front = flip >= .5;
  c.save(); c.translate(960, 440); c.scale(Math.max(.02, sx), 1);
  rrect(c, -430, -320, 860, 640, 34); c.fillStyle = front ? '#fffbe8' : '#ffd84a'; c.fill(); c.lineWidth = 10; c.strokeStyle = INK; c.stroke();
  if (front) {
    const [key, cx, cy, cw, ch] = WORD_CROP[w.word]; const im = IMG[key];
    c.save(); rrect(c, -390, -280, 780, 400, 20); c.clip();
    if (im) { const sc = im.width / IW; c.drawImage(im, cx * sc, cy * sc, cw * sc, ch * sc, -390, -280, 780, 400); }
    c.restore();
    text(c, w.word, 0, 210, 110, { color: '#2f6b3f', stroke: false, font: EN, weight: 700 });
    text(c, w.zh, 330, -250, 44, { color: '#fff', strokeColor: INK, lw: 10 });
  } else text(c, '?', 0, 0, 260, { color: INK, stroke: false });
  c.restore();
}
function wordShots(block, charL, charR) {
  block.forEach((w, k) => {
    const t1 = k + 1 < block.length ? block[k + 1].t0 - .2 : w.t1;
    shot(w.t0 - .2, t1, (c, lt, d, TT) => {
      board(c); wordCard(c, w, lt);
      const leadF = w.who === '女'; chr(c, leadF ? charL : charR, leadF ? 230 : 1690, 1060, 520, 1, lt);
      const saying = w.say.some(([a, b]) => TT >= a && TT <= b + .1);
      const rep = w.say.find(([a, b]) => TT > b + .15 && TT < b + 1.9);
      if (saying) label(c, (leadF ? '女孩' : '男孩') + '：' + w.word, 960, 900, 48, 1, { bg: leadF ? '#5fb8ff' : '#ff9a3c', font: EN });
      if (rep) label(c, 'Repeat!  跟著念', 960, 900, 56, pop(TT - rep[1], .15), { bg: '#ffe36e', font: EN });
      text(c, `${k + 1} / ${block.length}`, 1790, 100, 40, { color: '#fff', stroke: false });
    });
  });
}

// ---- B01 六種線索（原圖座標） ----
const CLUES = [
  { zh: '山', en: 'mountain', ring: [330, 690, 300, 75], lab: [330, 585] },
  { zh: '田', en: 'field', ring: [1230, 420, 300, 70], lab: [1230, 330] },
  { zh: '水', en: 'water', ring: null, lab: [700, 250] },
  { zh: '鐵道', en: 'railway', ring: [600, 590, 330, 46], lab: [520, 520] },
  { zh: '聚落', en: 'village', ring: [880, 540, 300, 85], lab: [880, 430] },
  { zh: '野生動物', en: 'wild animal', ring: [1370, 730, 140, 95], lab: [1230, 610] },
];
const RIVER = [[0, 300], [200, 290], [420, 270], [640, 262], [860, 270], [1080, 285], [1300, 300], [1536, 312]];
const CANAL = [[1000, 318], [960, 365], [915, 410], [868, 445]];
function flowLine(c, pts, t, k, w) {           // 藍色水線（虛線往前流）
  if (k <= 0) return;
  c.save(); c.globalAlpha = clamp(k); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = w + 8; c.stroke();
  c.strokeStyle = '#2e8cff'; c.lineWidth = w; c.stroke();
  c.setLineDash([w * 1.6, w * 1.4]); c.lineDashOffset = -t * 60; c.strokeStyle = '#bfe6ff'; c.lineWidth = w * .45; c.stroke();
  c.restore();
}
function ringAt(c, r, k, t, color = '#ffd84a', alpha = 1) {
  if (!r || k <= 0) return;
  const [x, y, rx, ry] = r, pul = 1 + .03 * Math.sin(t * 6);
  c.save(); c.globalAlpha = alpha * clamp(k * 1.4); c.lineWidth = 9; c.setLineDash([]);
  c.beginPath(); c.ellipse(x, y, rx * pul, ry * pul, 0, 0, Math.PI * 2 * clamp(k));
  c.strokeStyle = '#fff'; c.lineWidth = 14; c.stroke(); c.strokeStyle = color; c.lineWidth = 8; c.stroke(); c.restore();
}
function clueLabel(c, cl, k) { // 圖上小卡：中文＋英文（畫在原圖座標，跟著鏡頭）
  if (k <= 0) return;
  c.save(); c.translate(...cl.lab); c.scale(k * .8, k * .8);
  label(c, cl.zh, 0, -20, 46, 1, { bg: '#fffbe8', tail: true });
  if (cl.en !== 'railway') text(c, cl.en, 0, 40, 30, { color: '#2f6b3f', strokeColor: '#fff', lw: 8, font: EN, weight: 700 });
  c.restore();
}
function clueChips(c, n, hot, t) { // 右上角收集列：已找到的線索
  for (let i = 0; i < 6; i++) {
    const x = 1010 + i * 145, y = 66, got = i < n;
    c.save(); rrect(c, x - 64, y - 32, 128, 64, 20);
    c.fillStyle = got ? (i === hot ? '#ffd84a' : '#fffbe8') : 'rgba(255,255,255,.35)'; c.fill();
    c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    c.fillStyle = got ? INK : 'rgba(46,42,59,.45)'; c.font = `900 ${CLUES[i].zh.length > 2 ? 26 : 34}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(got ? CLUES[i].zh : (i + 1) + '', x, y + 2); c.restore();
  }
}
function badge(c, id, x, y, r, k, t) { // 圓形頭像框（角色不站在空拍景上，避免懸浮）
  if (k <= 0) return; const im = IMG['c' + id]; if (!im) return;
  c.save(); c.translate(x, y); c.scale(backOut(clamp(k)), backOut(clamp(k)));
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = '#fffbe8'; c.fill(); c.lineWidth = 10; c.strokeStyle = INK; c.stroke();
  c.save(); c.beginPath(); c.arc(0, 0, r - 6, 0, 7); c.clip();
  const h = r * 3.1, w = im.width * h / im.height; c.drawImage(im, -w / 2, -r * .78, w, h); c.restore(); c.restore();
}

// ---- 暫停畫面（每段結尾） ----
function pauseCard(c, q, lt, T) {
  sky(c, '#fff3c4', '#fffaf0');
  c.save(); c.globalAlpha = .12; c.fillStyle = '#e0a21a'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc((i * 263) % W, (i * 397) % H, 60 + i * 9, 0, 7); c.fill(); } c.restore();
  const k = pop(lt, .1, .45);
  // 暫停圖示（兩條直槓）
  c.save(); c.translate(960, 230); c.scale(k, k); c.beginPath(); c.arc(0, 0, 95, 0, 7); c.fillStyle = '#e23b3b'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#fff'; c.stroke();
  c.fillStyle = '#fff'; rrect(c, -40, -48, 26, 96, 8); c.fill(); rrect(c, 14, -48, 26, 96, 8); c.fill(); c.restore();
  const lines = q.big.split('／');
  const size = lines.length > 1 ? 70 : 92;
  lines.forEach((s, i) => text(c, s, 960, 440 + i * (size + 34) - (lines.length - 1) * (size + 34) / 2 + (lines.length > 1 ? 60 : 0), size, { color: INK, stroke: false }) );
  const kh = pop(lt, .9, .4);
  if (kh > 0) {
    c.save(); c.globalAlpha = clamp(kh * 1.5); c.font = `800 38px ${FONT}`;
    let hl = [q.hint];
    if (c.measureText(q.hint).width > 1180) { const ms = [...q.hint.matchAll(/[，、]/g)].map(m => m.index), mid = q.hint.length / 2;
      const cut = ms.reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a, ms[0] ?? Math.floor(mid)); hl = [q.hint.slice(0, cut + 1), q.hint.slice(cut + 1)]; }
    const tw = Math.max(...hl.map(s => c.measureText(s).width)) + 90, th = 40 + hl.length * 54;
    rrect(c, 960 - tw / 2, 760, tw, th, 26); c.fillStyle = '#2e2a3b'; c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; hl.forEach((s, i) => c.fillText(s, 960, 760 + 47 + i * 54)); c.restore();
  }
  const ids = { '1': ['21', '13'], '2': ['23', '15'], '3': ['22', '14'], '4': ['28', '20'] }[q.part];
  chr(c, ids[0], 190, 1060, 420, pop(lt, .3), lt); chr(c, ids[1], 1730, 1060, 440, pop(lt, .5), lt);
}

// ---- 倒數 12 分鐘（第 3 段） ----
function countdownScreen(c, T) {
  const cd = TL.countdown, left = Math.max(0, cd.t1 - T), m = Math.floor(Math.ceil(left) / 60), s = Math.ceil(left) % 60;
  sky(c, '#e8f6ff', '#ffffff');
  const frac = left / cd.sec;
  c.save(); c.translate(560, 500);
  c.beginPath(); c.arc(0, 0, 300, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 14; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 270, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); c.closePath();
  c.fillStyle = left <= 60 ? '#ff8a6b' : '#7cc8ff'; c.fill();
  c.beginPath(); c.arc(0, 0, 190, 0, 7); c.fillStyle = '#fff'; c.fill();
  c.restore();
  text(c, `${m}:${String(s).padStart(2, '0')}`, 560, 505, 150, { color: INK, stroke: false, font: EN, weight: 700 });
  text(c, '自己完成學習單', 560, 880, 60, { color: INK, stroke: false });
  const items = ['一、看圖寫線索', '二、三條關係連一連（必寫）', '三、填空', '四、○ 和 ×', '五、英文單字'];
  c.save(); rrect(c, 1010, 200, 820, 560, 30); c.fillStyle = '#fffbe8'; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.restore();
  text(c, '學習單五大題', 1420, 270, 52, { color: '#2f6b3f', stroke: false });
  items.forEach((it, i) => text(c, it, 1070, 370 + i * 82, 44, { color: i === 1 ? '#c0392b' : INK, stroke: false, align: 'left' }));
  text(c, '寫完：用小卡和同桌互考英文單字', 1420, 820, 40, { color: '#555', stroke: false });
  const mk = cd.marks.find(mm => T >= mm.t && T < mm.t + 6);
  if (mk) label(c, mk.sec === 660 ? '還剩 1 分鐘！' : '還剩 6 分鐘', 560, 140, 60, pop(T - mk.t, .3), { bg: '#ffe36e' });
}

// ---- 暫代畫面（尚未製作的段落：顯示文字稿的「畫面」欄，方便教師看全片節奏） ----
function placeholder(c, ln) {
  const m = (ln.vis || '').match(/(L3 ?)?B\d+b?/); let key = m ? m[0].replace(' ', '') : null;
  if (ln.vis && ln.vis.includes('沿用第3節 B11')) key = 'L3B11';
  if (ln.vis && ln.vis.startsWith('B12 ')) key = 'L3B12';
  if (key && IMG[key]) { c.drawImage(IMG[key], 0, 0, W, H); }
  else { sky(c, '#f4f0ff', '#ffffff'); }
  label(c, '（製作中）' + (ln.vis || '').slice(0, 34), 960, 160, 36, 1, { bg: 'rgba(255,255,255,.9)' });
}

function buildShots() {
  const T = TL;
  const l1 = LT('嗨！'), l2 = LT('今天我們站在'), lw = LT('跟著我們念英文'), lq = LT('你在圖上找到');
  // 1 嗨！我們是二水探索隊（第3節 B12 二水全景）
  imgShot(0, l2.t0 - .15, 'L3B12', [768, 432, 1.12], [768, 440, 1.0], null, null, (c, lt) => {
    chr(c, '21', 560, 1040, 560, pop(lt, 1.0, .45), lt); chr(c, '13', 940, 1050, 590, pop(lt, 1.6, .45), lt); chr(c, '29', 1380, 1040, 330, pop(lt, 2.2, .45), lt);
  });
  // 2–8：B01 六種線索
  const clueLines = ['第一種', '第二種', '第三種', '第四種', '第五種', '第六種'].map(LT);
  const b01t0 = l2.t0 - .15, b01t1 = lw.t0 - .15;
  const CAMS = [[768, 432, 1.0], [520, 560, 1.3], [1150, 430, 1.4], [800, 330, 1.25], [640, 560, 1.45], [880, 500, 1.35], [1250, 680, 1.55]];
  shot(b01t0, b01t1, (c, lt, d, TT) => {
    let ci = 0; clueLines.forEach((l, i) => { if (TT >= l.t0 - .3) ci = i + 1; });
    const st = ci ? clueLines[ci - 1].t0 - .3 : b01t0, prev = CAMS[Math.max(0, ci - 1)], cur = CAMS[ci];
    const cam = ci === 0 ? camAt([768, 432, 1.12], CAMS[0], ease(prog(lt, 0, d))) : camAt(prev, cur, ease(prog(TT, st, st + 1.1)));
    withCam(c, cam, () => {
      drawImg(c, 'B01');
      clueLines.forEach((l, i) => {
        if (TT < l.t0 - .1) return; const k = prog(TT, l.t0, l.t0 + .7), cl = CLUES[i], on = ci === i + 1;
        if (i === 2) { flowLine(c, RIVER, TT, k * (on ? 1 : .3), 14); flowLine(c, CANAL, TT, prog(TT, l.t0 + .8, l.t0 + 1.5) * (on ? 1 : .3), 10); }
        else if (on) ringAt(c, cl.ring, k, TT); else ringAt(c, cl.ring, 1, TT, '#ffffff', .3);
        if (on) clueLabel(c, cl, pop(TT - l.t0, .4, .4));
      });
    });
    clueChips(c, ci, ci - 1, TT);
    if (ci === 6) badge(c, '30', 1760, 300, 120, prog(TT, clueLines[5].t0 + .3, clueLines[5].t0 + .8), TT);
  });
  // 9 跟著我們念英文 → 五字帶念（讀一次＋停 2 秒）
  const w1 = T.words.filter(w => w.part === '1');
  shot(lw.t0 - .15, w1[0].t0 - .2, (c, lt) => { board(c); text(c, 'Let’s read!', 960, 300, 120, { color: '#fff', stroke: false, font: EN, weight: 700 });
    chr(c, '21', 420, 1050, 620, pop(lt, .3), lt); chr(c, '13', 1500, 1050, 640, pop(lt, .6), lt); });
  wordShots(w1, '21', '13');
  // 10 你在圖上找到幾種線索呢？（六個圈同時閃）
  imgShot(w1[w1.length - 1].t1, T.pauses[0].t0 - .3, 'B01', [768, 432, 1.0], [768, 432, 1.04], (c, lt) => {
    const blink = .55 + .45 * Math.sin(lt * 7);
    CLUES.forEach((cl, i) => i === 2 ? (flowLine(c, RIVER, lt, blink, 14), flowLine(c, CANAL, lt, blink, 10)) : ringAt(c, cl.ring, 1, lt, '#ffd84a', blink));
  }, null, (c, lt) => clueChips(c, 6, -1, lt));
  // 暫停畫面（四段）
  T.pauses.forEach(q => shot(q.t0 - .3, q.t1, (c, lt, d, TT) => pauseCard(c, q, lt, TT)));
  // 倒數
  if (T.countdown) shot(T.countdown.t0, T.countdown.t1 + 1.5, (c, lt, d, TT) => countdownScreen(c, TT));
  const w4 = T.words.filter(w => w.part === '4'); if (w4.length) wordShots(w4, '28', '20');
  if (typeof buildPart2 === 'function') buildPart2(T);
  if (typeof buildPart4 === 'function') buildPart4(T);
  if (typeof buildPart3 === 'function') buildPart3(T);
  // 其餘：暫代（結束時間截在下一個已有鏡頭前）
  const used = (t) => SHOTS.some(s => t >= s.t0 && t < s.t1);
  T.lines.forEach((ln, idx) => {
    if (ln.kind) return;
    const nx = T.lines.slice(idx + 1).find(l => !l.kind);
    const t0 = ln.t0 - .15; let t1 = nx ? nx.t0 - .15 : T.dur + 1;
    if (used(ln.t0 + .05)) return;
    SHOTS.forEach(s => { if (s.t0 > t0 + .01 && s.t0 < t1) t1 = s.t0; });
    shot(t0, t1, (c) => placeholder(c, ln));
  });
}
