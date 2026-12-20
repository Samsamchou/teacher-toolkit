// shots4b.js — 第 2 段（三個故事）與第 4 段（對答案、一起說、結尾）。3D 沙盤逐格在 art/3d/s/（S3D 清單），沒有時用 B04／B07 暫代。
// 學習單第二大題的排列（學習單 build_worksheet 要用同一順序）：左 水圳／水源／淺山；中 聚落／野生動物／農田；右 稻子長得好／保護動物／人住下來變成村莊
const WS2 = { left: ['水圳', '水源', '淺山'], mid: ['聚落', '野生動物', '農田'], right: ['稻子長得好', '保護動物', '人住下來變成村莊'],
  ans: [[0, 2, 0], [1, 0, 2], [2, 1, 1]] };   // [左, 中, 右] 的索引

function relCard(c, a, b, imgA, imgB, k, y = 470) { // 關係卡：左圖＋a → b＋右圖
  if (k <= 0) return;
  c.save(); c.translate(960, y); c.scale(backOut(clamp(k)), backOut(clamp(k)));
  rrect(c, -820, -210, 1640, 420, 40); c.fillStyle = '#fffbe8'; c.fill(); c.lineWidth = 12; c.strokeStyle = INK; c.stroke();
  [[imgA, -580], [imgB, 580]].forEach(([key, x]) => { const im = IMG[key]; c.save(); rrect(c, x - 200, -150, 400, 225, 20); c.clip();
    if (im) c.drawImage(im, x - 200, -150, 400, 225); c.restore(); c.lineWidth = 6; c.strokeStyle = INK; rrect(c, x - 200, -150, 400, 225, 20); c.stroke(); });
  text(c, a, -580, 140, 64, { color: INK, stroke: false }); text(c, b, 580, 140, 64, { color: INK, stroke: false });
  c.save(); c.fillStyle = '#e8763a'; c.beginPath(); c.moveTo(-300, -40); c.lineTo(180, -40); c.lineTo(180, -95); c.lineTo(310, 0); c.lineTo(180, 95); c.lineTo(180, 40); c.lineTo(-300, 40); c.closePath(); c.fill();
  c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.restore();
  c.restore();
}
function miniRel(c, a, b, x, y, k, hot) { // 小關係卡（三張排一列）
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(backOut(clamp(k)), backOut(clamp(k)));
  rrect(c, -270, -80, 540, 160, 28); c.fillStyle = hot ? '#ffe36e' : '#fffbe8'; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
  text(c, `${a} → ${b}`, 0, 4, 52, { color: INK, stroke: false }); c.restore();
}
// 2.5D 地形剖面：左八卦山、中田與村莊、右濁水溪
function profile(c, lt, T, arrows) {
  sky(c, '#bfe3ff', '#f4fbff');
  const g0 = 760;
  const kH = ease(prog(lt, .2, 1.2)), kF = ease(prog(lt, 1.0, 2.0)), kR = ease(prog(lt, 1.8, 2.8));
  // 土壤剖面
  c.fillStyle = '#b98a5a'; c.fillRect(0, g0, W, H - g0); c.fillStyle = '#a0764b'; c.fillRect(0, g0 + 90, W, H);
  // 八卦山（左）
  c.save(); c.translate(0, (1 - kH) * 300); c.fillStyle = '#3f8f3a'; c.beginPath(); c.moveTo(-40, g0);
  c.bezierCurveTo(80, 300, 420, 260, 620, g0); c.closePath(); c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  c.fillStyle = '#2f7a2e'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(90 + i * 55, 470 + Math.abs(i - 4) * 38, 34, 0, 7); c.fill(); }
  c.restore();
  // 田＋村莊（中）
  c.save(); c.globalAlpha = kF; c.fillStyle = '#8cc95a'; c.fillRect(600, g0 - 18, 820, 18);
  for (let i = 0; i < 7; i++) { c.fillStyle = '#5aa83a'; for (let j = 0; j < 5; j++) c.fillRect(1010 + i * 58, g0 - 18 - 24, 6, 24); }
  for (let i = 0; i < 5; i++) { const x = 650 + i * 70; c.fillStyle = ['#f2ece0', '#d8b59a', '#efe7d7'][i % 3]; c.fillRect(x, g0 - 90, 56, 72); c.fillStyle = '#9a3b2c'; c.beginPath(); c.moveTo(x - 8, g0 - 90); c.lineTo(x + 28, g0 - 122); c.lineTo(x + 64, g0 - 90); c.closePath(); c.fill(); }
  c.fillStyle = '#2e8cff'; c.fillRect(980, g0 - 10, 20, 14);
  c.restore();
  // 濁水溪（右）
  c.save(); c.globalAlpha = kR; c.fillStyle = '#c9c3b5'; c.fillRect(1420, g0 - 10, 520, 16);
  c.fillStyle = '#4fa3e8'; c.beginPath(); c.moveTo(1460, g0 + 6); c.quadraticCurveTo(1680, g0 + 50, 1940, g0 + 6); c.closePath(); c.fill(); c.restore();
  label(c, '八卦山', 300, 330, 54, pop(lt, 1.0), { bg: '#d9f2c9', tail: true });
  label(c, '田和村莊', 1000, 590, 54, pop(lt, 1.8), { bg: '#fffbe8', tail: true });
  label(c, '濁水溪', 1680, 640, 54, pop(lt, 2.6), { bg: '#dff0ff', tail: true });
  if (arrows) { // 三條虛線箭頭＋問號（先不寫答案）
    const A = [[[1700, 700], [1000, 660]], [[990, 700], [760, 640]], [[330, 430], [330, 560]]];
    A.forEach(([p0, p1], i) => { const k = ease(prog(T, arrows + i * .6, arrows + i * .6 + .8)); if (k <= 0) return;
      c.save(); c.setLineDash([22, 16]); c.lineWidth = 12; c.strokeStyle = '#e8763a'; c.lineCap = 'round';
      c.beginPath(); c.moveTo(...p0); c.lineTo(lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)); c.stroke(); c.restore();
      label(c, '？', (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - 50, 56, pop(T, arrows + i * .6 + .7), { bg: '#ffe36e' }); });
  }
}
// 3D 沙盤逐格（S3D = {A: 格數, B: 格數}）
function sandbox(c, shotKey, lt, fallback) {
  const n = (typeof S3D !== 'undefined' && S3D[shotKey]) || 0;
  if (!n) { c.drawImage(IMG[fallback] || OFF, 0, 0, W, H); label(c, '（3D 沙盤製作中）', 960, 160, 36, 1, { bg: 'rgba(255,255,255,.9)' }); return; }
  const f = Math.min(n, 1 + Math.floor(lt * 30)), im = IMG[`s${shotKey}${f}`];
  if (im) c.drawImage(im, 0, 0, W, H);
}
function recFrame(c, lt) { // 紅外線相機框：四角、REC、日期
  c.save(); c.strokeStyle = '#fff'; c.lineWidth = 6;
  for (const [x, y, sx, sy] of [[70, 70, 1, 1], [1850, 70, -1, 1], [70, 1010, 1, -1], [1850, 1010, -1, -1]]) { c.beginPath(); c.moveTo(x, y + 70 * sy); c.lineTo(x, y); c.lineTo(x + 70 * sx, y); c.stroke(); }
  if (Math.floor(lt * 2) % 2 === 0) { c.fillStyle = '#ff3b3b'; c.beginPath(); c.arc(130, 140, 16, 0, 7); c.fill(); }
  text(c, 'REC', 210, 142, 44, { color: '#fff', stroke: false, font: EN, weight: 700 });
  text(c, '2024', 1740, 142, 44, { color: '#fff', stroke: false, font: EN, weight: 700 });
  c.restore();
}
function nameFlip(c, lt) { // 地名卡「二八水」→「二水」＋水圳一分為二
  sky(c, '#fff3d6', '#fffaf0');
  const fl = prog(lt, 2.4, 3.1), sx = Math.abs(Math.cos(fl * Math.PI)), back = fl >= .5;
  c.save(); c.translate(960, 380); c.scale(Math.max(.02, sx), 1);
  rrect(c, -380, -170, 760, 340, 36); c.fillStyle = back ? '#d9f2c9' : '#fffbe8'; c.fill(); c.lineWidth = 12; c.strokeStyle = INK; c.stroke();
  text(c, back ? '二水' : '二八水', 0, 0, 150, { color: INK, stroke: false });
  text(c, back ? '（1920 年改名）' : '以前的名字', 0, 120, 40, { color: '#555', stroke: false }); c.restore();
  // 水圳一分為二（Y 字）
  const k = ease(prog(lt, .6, 2.2)); c.save(); c.lineCap = 'round'; c.lineWidth = 34; c.strokeStyle = '#2e8cff';
  c.beginPath(); c.moveTo(960, 900); c.lineTo(960, lerp(900, 720, clamp(k * 2))); c.stroke();
  if (k > .5) { const q = (k - .5) * 2; c.beginPath(); c.moveTo(960, 720); c.lineTo(lerp(960, 700, q), lerp(720, 600, q)); c.moveTo(960, 720); c.lineTo(lerp(960, 1220, q), lerp(720, 600, q)); c.stroke(); }
  c.restore();
  label(c, '分水的水圳', 1420, 700, 44, pop(lt, 1.4), { bg: '#dff0ff' });
}

function buildPart2(T) {
  const l = s => LT(s), S = s => l(s).t0 - .15, E = s => { const ln = l(s), nx = T.lines.find(x => x.t0 > ln.t0 + .01 && !x.kind); return nx ? nx.t0 - .15 : T.dur; };
  // 2a
  shot(S('二水的後面是八卦山'), E('二水的後面是八卦山'), (c, lt, d, TT) => profile(c, lt, TT, 0));
  const a13 = l('這些線索不是各自分開的');
  shot(S('這些線索不是各自分開的'), E('這些線索不是各自分開的'), (c, lt, d, TT) => profile(c, lt + 4, TT, a13.t0 + .3));
  // 2b
  imgShot(S('先看水和田'), E('先看水和田'), 'B03', [768, 432, 1.0], [900, 470, 1.15], null, null, (c, lt) => label(c, '1719 年', 1250, 230, 80, pop(lt, 1.6), { bg: '#ffe36e', font: EN }));
  const sA0 = S('八堡圳把濁水溪的水'), sA1 = E('田有了水，稻子就長得好');
  shot(sA0, sA1, (c, lt) => { sandbox(c, 'A', lt, 'B04');
    label(c, '濁水溪', 420, 900 - 120, 44, pop(lt, .4) * clamp(1 - prog(lt, 3.2, 3.6)), { bg: '#dff0ff' });
    label(c, '八堡圳', 900, 300, 48, pop(lt, 1.2) * clamp(1 - prog(lt, 4, 4.4)), { bg: '#fffbe8' });
    label(c, '田', 1300, 260, 52, pop(lt, 4.3), { bg: '#d9f2c9' }); });
  shot(S('所以，水圳讓農田有水'), E('所以，水圳讓農田有水'), (c, lt) => { blurBg(c, 'B05'); relCard(c, '水圳', '農田', 'B04', 'B05', pop(lt, .1, .5)); });
  // 2c
  imgShot(S('再來看水和聚落'), E('再來看水和聚落'), 'B06', [768, 432, 1.1], [700, 450, 1.0]);
  shot(S('所以，有水可以用的地方'), E('所以，有水可以用的地方'), (c, lt) => sandbox(c, 'B', lt, 'B07'));
  shot(S('二水以前叫做'), E('二水以前叫做'), (c, lt, d, TT) => { nameFlip(c, lt);
    const u = TL.units.find(u => u.text.startsWith('也有其他說法')); if (u && TT > u.t0 - .1) label(c, '也有其他說法喔！', 1560, 260, 50, pop(TT - u.t0, 0), { bg: '#ffe36e' }); });
  shot(S('所以，有水的地方'), E('所以，有水的地方'), (c, lt) => { blurBg(c, 'B07'); relCard(c, '水源', '聚落', 'B04', 'B07', pop(lt, .1, .5)); });
  // 2d
  imgShot(S('最後看山和動物'), E('最後看山和動物'), 'B08', [768, 432, 1.0], [700, 470, 1.12], null, null, (c, lt) => label(c, '淺山：不太高的山', 520, 260, 56, pop(lt, 1.4), { bg: '#d9f2c9' }));
  imgShot(S('淺山裡住著臺灣獼猴'), E('淺山裡住著臺灣獼猴'), 'B08', [700, 300, 1.25], [1000, 230, 1.6], null, null, (c, lt) => {
    badge(c, '29', 1740, 860, 130, pop(lt, .5), lt); label(c, '臺灣海拔最低的獼猴保護區', 760, 900 - 60, 46, pop(lt, 2.2), { bg: '#fffbe8' }); });
  imgShot(S('二〇二四年，相機還拍到了石虎'), E('二〇二四年，相機還拍到了石虎'), 'B09', [800, 470, 1.25], [980, 450, 1.35], null, null, (c, lt) => { recFrame(c, lt);
    label(c, '石虎：身上是斑點', 560, 900 - 60, 46, pop(lt, 1.6), { bg: '#fffbe8' }); });
  imgShot(S('志工叔叔阿姨'), E('志工叔叔阿姨'), 'B10', [500, 470, 1.3], [1100, 450, 1.3]);
  shot(S('所以，照顧好淺山'), E('所以，照顧好淺山'), (c, lt) => { blurBg(c, 'B08'); relCard(c, '淺山', '野生動物', 'B08', 'B09', pop(lt, .1, .5)); });
  // 2e 安全
  imgShot(S('看到野生動物，不靠近'), E('看到野生動物，不靠近'), 'B11', [768, 432, 1.0], [768, 432, 1.03], null, null, (c, lt) => {
    bigMark(c, true, 480, 300, .9, pop(lt, .8)); bigMark(c, false, 1440, 300, .9, pop(lt, 1.8)); });
  imgShot(S('保育基地是保護動物的地方'), E('保育基地是保護動物的地方'), 'B12b', [900, 520, 1.25], [1000, 500, 1.15], null, null, (c, lt) => { label(c, '保育基地：保護動物，不開放', 700, 900 - 60, 48, pop(lt, .8), { bg: '#fffbe8' }); bigMark(c, false, 1640, 300, .8, pop(lt, 1.6)); });
  imgShot(S('看火車的時候'), E('看火車的時候'), 'L3B11', [768, 432, 1.0], [768, 432, 1.04], null, null, (c, lt) => bigMark(c, false, 1640, 300, .8, pop(lt, 1.0)));
  shot(S('三條關係記住了嗎'), E('三條關係記住了嗎'), (c, lt) => { sky(c, '#fff3d6', '#fffaf0');
    miniRel(c, '水圳', '農田', 960, 260, pop(lt, .2)); miniRel(c, '水源', '聚落', 960, 460, pop(lt, .5)); miniRel(c, '淺山', '野生動物', 960, 660, pop(lt, .8));
    label(c, 'Kahoot!', 960, 860, 72, pop(lt, 1.6), { bg: '#7b3fe4', color: '#fff', font: EN }); });
}

// 第 4 段：第二大題對答案（程式畫的連連看，和學習單同一順序）
function ws2(c, lt, T, upto, red) {
  sky(c, '#ffffff', '#f4f7ff');
  c.save(); rrect(c, 120, 120, 1680, 760, 30); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.restore();
  text(c, '二、連一連：三條關係', 960, 190, 52, { color: '#2f6b3f', stroke: false });
  const X = [400, 960, 1520], Y = [360, 540, 720];
  const cols = [WS2.left, WS2.mid, WS2.right];
  cols.forEach((arr, ci) => arr.forEach((s, i) => { c.save(); rrect(c, X[ci] - 200, Y[i] - 55, 400, 110, 24); c.fillStyle = '#fffbe8'; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.restore();
    text(c, s, X[ci], Y[i] + 2, s.length > 6 ? 38 : 50, { color: INK, stroke: false }); }));
  WS2.ans.slice(0, upto.length).forEach((a, k) => { const st = upto[k]; const kk = ease(prog(T, st, st + 1.2)); if (kk <= 0) return;
    c.save(); c.strokeStyle = '#e23b3b'; c.lineWidth = 12; c.lineCap = 'round';
    const p0 = [X[0] + 200, Y[a[0]]], p1 = [X[1] - 200, Y[a[1]]], p2 = [X[1] + 200, Y[a[1]]], p3 = [X[2] - 200, Y[a[2]]];
    c.beginPath(); c.moveTo(...p0); c.lineTo(lerp(p0[0], p1[0], clamp(kk * 2)), lerp(p0[1], p1[1], clamp(kk * 2))); c.stroke();
    if (kk > .5) { const q = (kk - .5) * 2; c.beginPath(); c.moveTo(...p2); c.lineTo(lerp(p2[0], p3[0], q), lerp(p2[1], p3[1], q)); c.stroke(); }
    c.restore(); });
  if (red) { const k = pop(T, red); if (k > 0) { c.save(); c.translate(130, 820); c.rotate(.6); c.scale(k, k); c.fillStyle = '#e23b3b'; rrect(c, -20, -150, 40, 240, 10); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(-20, 90); c.lineTo(20, 90); c.lineTo(0, 140); c.closePath(); c.fill(); c.restore(); label(c, '用紅筆改一改', 1560, 190, 46, k, { bg: '#ffe36e' }); } }
}
function chorus(c, s, lt, ln) {
  sky(c, '#fff3d6', '#fffaf0');
  text(c, s.replace(/^跟我們一起說：/, ''), 960, 440, 110, { color: INK, stroke: false });
  const after = ln.t1;
  label(c, '一起說！', 960, 660, 70, pop(lt, .2), { bg: '#ffe36e' });
  const k = clamp(prog(TLT, after + .1, after + .3)) * clamp(1 - prog(TLT, after + 2.2, after + 2.5));
  if (k > 0) label(c, '換你們說！', 960, 800, 60, k, { bg: '#5fb8ff' });
}
let TLT = 0;
function buildPart4(T) {
  const l = s => LT(s), S = s => l(s).t0 - .15, E = s => { const ln = l(s), nx = T.lines.find(x => x.t0 > ln.t0 + .01 && !x.kind); return nx ? nx.t0 - .15 : T.dur; };
  const st = ['水圳連農田', '水源連聚落', '淺山連野生動物'].map(s => l(s).t0 + .4);
  shot(S('我們來對答案'), E('淺山連野生動物'), (c, lt, d, TT) => ws2(c, lt, TT, st.filter(x => TT >= x)));
  shot(S('寫錯的同學'), E('寫錯的同學'), (c, lt, d, TT) => ws2(c, lt, TT, st, l('寫錯的同學').t0 + .2));
  ['跟我們一起說：水圳讓田種稻！', '有水，人就住下來！', '照顧淺山，保護動物！'].forEach(s => {
    const ln = l(s); shot(S(s), E(s), (c, lt, d, TT) => { TLT = TT; chorus(c, s, lt, ln); }); });
  const w4 = T.words.filter(w => w.part === '4');
  shot(S('再念一次英文單字'), w4[0].t0 - .2, (c, lt) => { board(c); text(c, 'Read again!', 960, 300, 120, { color: '#fff', stroke: false, font: EN, weight: 700 });
    chr(c, '28', 420, 1050, 620, pop(lt, .3), lt); chr(c, '20', 1500, 1050, 640, pop(lt, .6), lt); });
  imgShot(S('下一節，我們要用今天學的'), E('下一節，我們要用今天學的'), 'L3B12', [768, 432, 1.08], [768, 440, 1.0], null, null, (c, lt) => {
    chr(c, '23', 560, 1040, 560, pop(lt, .2), lt); chr(c, '19', 940, 1050, 590, pop(lt, .4), lt); });
  imgShot(S('二水探索隊，下次見'), T.pauses[3].t0 - .3, 'L3B12', [768, 440, 1.0], [768, 432, 1.06], null, null, (c, lt) => {
    chr(c, '28', 560, 1040, 560, pop(lt, .1), lt); chr(c, '20', 940, 1050, 590, pop(lt, .25), lt); chr(c, '36', 1380, 1040, 360, pop(lt, .4), lt); });
}

// 第 3 段 3a：學習單說明。有 art/worksheet.png（真的學習單正面）就用它，沒有就畫簡圖。WS_BOX＝五大題在紙上的比例位置（做好學習單後對齊）
const WS_BOX = [[0, .05, .113, .9, .425], [0, .05, .547, .9, .32], [1, .05, .024, .9, .215], [1, .05, .244, .9, .285], [1, .05, .532, .9, .30]];  // [頁, x, y, w, h]，依 build_worksheet.py 的 cm 位置換算
const WS_NAME = ['一、找一找', '二、連一連', '三、填一填', '四、想一想', '五、英文'];
function paper(c, x, y, w, h, hi, lt, pg = 0) {
  c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 30; c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.restore();
  const im = pg ? IMG.ws2 : IMG.ws;
  if (im) c.drawImage(im, x, y, w, h);
  else {
    text(c, '水和山，怎麼改變二水人的生活？', x + w / 2, y + h * .06, w * .045, { color: INK, stroke: false });
    WS_BOX.forEach(([bp, bx, by, bw, bh], i) => { if (bp !== pg) return; c.save(); c.strokeStyle = '#9aa'; c.lineWidth = 3; c.strokeRect(x + bx * w, y + by * h, bw * w, bh * h); c.restore();
      text(c, WS_NAME[i], x + bx * w + w * .12, y + by * h + w * .04, w * .036, { color: '#2f6b3f', stroke: false }); });
  }
  (hi || []).forEach(i => { const [bp, bx, by, bw, bh] = WS_BOX[i]; if (bp !== pg) return; const a = .55 + .45 * Math.sin(lt * 6);
    c.save(); c.strokeStyle = `rgba(232,118,58,${a})`; c.lineWidth = 12; rrect(c, x + bx * w - 8, y + by * h - 8, bw * w + 16, bh * h + 16, 14); c.stroke(); c.restore(); });
}
function buildPart3(T) {
  const l = s => LT(s), S = s => l(s).t0 - .15, E = s => { const ln = l(s), nx = T.lines.find(x => x.t0 > ln.t0 + .01 && !x.kind); return nx ? nx.t0 - .15 : T.dur; };
  const PW = 620, PH = 877, PX = 650, PY = 110;
  shot(S('現在，請拿出學習單'), E('現在，請拿出學習單'), (c, lt) => { sky(c, '#eef6ff', '#ffffff');
    const k = backOut(clamp(lt / .6)); c.save(); c.translate(960, 548); c.scale(k, k); c.translate(-960, -548); paper(c, PX, PY, PW, PH, [], lt); c.restore();
    chr(c, '23', 330, 1050, 560, pop(lt, .3), lt); label(c, '一個人自己完成', 1560, 420, 54, pop(lt, 1.2), { bg: '#ffe36e' }); });
  shot(S('第一大題，看圖找線索'), E('第一大題，看圖找線索'), (c, lt) => { sky(c, '#eef6ff', '#ffffff');
    // 放大第一大題：左邊一格山的圖（B08 山的裁切），右邊格子手寫出「山」
    c.save(); rrect(c, 260, 220, 1400, 560, 30); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.restore();
    text(c, '一、找一找：看圖寫線索', 960, 290, 54, { color: '#2f6b3f', stroke: false });
    const im = IMG.B01; if (im) { c.save(); rrect(c, 480, 360, 480, 360, 20); c.clip(); c.drawImage(im, 0, 470, 520, 390, 480, 360, 480, 360); c.restore(); }   // 和學習單第 1 格同一張（B01 八卦山，老師 12/20 指定）
    c.save(); c.strokeStyle = INK; c.lineWidth = 6; rrect(c, 1120, 400, 420, 280, 20); c.stroke(); c.restore();
    const k = prog(lt, 1.2, 2.6); if (k > 0) { c.save(); c.beginPath(); c.rect(1120, 400, 420 * k, 280); c.clip(); text(c, '山', 1330, 545, 200, { color: '#2a62c9', stroke: false }); c.restore();
      const px = 1120 + 420 * k; c.save(); c.translate(px, 600); c.rotate(-.5); c.fillStyle = '#f2c14e'; rrect(c, -14, -170, 28, 170, 6); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.lineTo(0, 36); c.closePath(); c.fill(); c.restore(); } });
  shot(S('第二大題最重要'), E('第二大題最重要'), (c, lt) => { sky(c, '#eef6ff', '#ffffff'); paper(c, PX, PY, PW, PH, [1], lt);
    label(c, '最重要！', 1560, 380, 64, pop(lt, .5), { bg: '#ffe36e' }); label(c, '三條關係連起來', 1560, 520, 48, pop(lt, 1.0), { bg: '#fffbe8' }); });
  const l35 = l('第三到第五大題');
  shot(S('第三到第五大題'), E('第三到第五大題'), (c, lt) => { sky(c, '#eef6ff', '#ffffff');
    const d = l35.t1 - l35.t0, i = 2 + Math.min(2, Math.floor(lt / Math.max(1, d / 3))); paper(c, PX, PY, PW, PH, [i], lt, 1);
    ['填空', '畫 ○ ×', '寫英文單字'].forEach((s, j) => label(c, s, 1560, 330 + j * 150, 50, pop(lt, j * d / 3 + .1), { bg: j + 2 === i ? '#ffe36e' : '#fffbe8' })); });
  shot(S('寫完的人，可以用小卡'), E('寫完的人，可以用小卡'), (c, lt) => { sky(c, '#eef6ff', '#ffffff');
    ['mountain', 'field', 'water'].forEach((w, j) => { const k = pop(lt, .2 + j * .25); if (k <= 0) return; c.save(); c.translate(620 + j * 340, 470); c.rotate((j - 1) * .12); c.scale(k, k);
      rrect(c, -140, -190, 280, 380, 24); c.fillStyle = '#fffbe8'; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
      text(c, w, 0, 120, 52, { color: '#2f6b3f', stroke: false, font: EN, weight: 700 }); text(c, '?', 0, -40, 150, { color: '#e8763a', stroke: false, font: EN, weight: 700 }); c.restore(); });
    chr(c, '21', 1500, 1050, 560, pop(lt, .3), lt); chr(c, '13', 1760, 1050, 580, pop(lt, .5), lt, true); label(c, '和同桌互考', 960, 860, 56, pop(lt, 1.2), { bg: '#ffe36e' }); });
  shot(S('時間十二分鐘'), T.countdown ? T.countdown.t0 : E('時間十二分鐘'), (c, lt) => { sky(c, '#fff3d6', '#fffaf0');
    text(c, '12:00', 960, 470, 260, { color: INK, stroke: false, font: EN, weight: 700 }); label(c, '準備好了嗎？', 960, 720, 70, pop(lt, .4), { bg: '#ffe36e' }); });
}
