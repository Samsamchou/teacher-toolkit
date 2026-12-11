// 動詞 -s／-es／has 文法動畫 第二集｜講解段（規格卡 rdq/RDQ-spec-verb-s-es-ies-ep2-20261211.md，英文稿 英文稿-draft-20261211.md v1）。
// 引擎＝第一集 film.html（畫風 I 雪人國度）；第一集時間軸備份在 src/_ep1_film.js。秒數由配音長度自動排。
(function () {
  POSW = ["gets", "takes", "goes", "does", "has"]; SUBW = ["i", "im", "you", "he", "she", "we", "they"];
  const L = k => window.LINES[k], D = k => L(k).dur, W = (k, i) => L(k).words[i].t0;
  const F = { segs: [], captions: [], hud: [], audio: [], need: {}, duck: [] }; let NOW = 0;
  const seg = (dur, draw, pre) => { const s = { t0: NOW, dur, draw: (lt, gt) => { draw(lt, gt); wipeIn(lt); }, pre }; F.segs.push(s); NOW += dur; return s; };
  const say = (key, at, o = {}) => { if (!o.nocap) F.captions.push(Object.assign({ key, t0: at }, o)); F.audio.push([`audio/${key.slice(0, 3)}/${key}.mp3`, at, 0]); };
  const sfx = (f, at, db = 0, len) => F.audio.push(len ? [f, at, db, len] : [f, at, db]);
  const need = (n, u) => { F.need[n] = u; };
  [["ken", "ken_cut"], ["mom", "mom_A_cut"], ["shuiling", "shuiling_cut"],
   ["snow", "bg_snowland"], ["camp", "campfire_group"], ["snowc", "snowman_cold_cut"], ["snoww", "snowman_warm_cut"], ["snowm", "snowman_magic_cut"],
   ["flame", "flame_cut"], ["iconI", "icon3_I_cut"], ["icHe", "icon3_He_cut"], ["icShe", "icon3_She_cut"], ["lunch", "prop_lunch_cut"], ["dinner", "prop_dinner_cut"],
   ["a_getup", "act_getup_cut"], ["a_shower", "act_shower_cut"], ["a_schoolF", "act_school_fig_cut"], ["a_schoolB", "act_school_bld_cut"],
   ["a_homeF", "act_home_fig_cut"], ["a_homeB", "act_home_bld_cut"], ["a_hw", "act_homework_cut"]].forEach(([n, f]) => need(n, `assets/${f}.png`));

  // ---------- 小工具（雪人、火苗、字尾紅字：沿用第一集） ----------
  const K = (lt, t, d = 0.35) => clamp((lt - t) / d);
  const talk = (gt, at, key) => gt > at && gt < at + D(key) ? Math.abs(Math.sin(gt * 9)) * 6 : 0;
  function wipeIn(lt) {   // 段落轉場：雪白閃一下再散開（每個場景開頭 0.45 秒）
    const k = 1 - clamp(lt / 0.45); if (k <= 0) return; X.save(); X.fillStyle = `rgba(235,244,255,${0.85 * k * k})`; X.fillRect(0, 0, 1920, 1080); X.restore();
  }
  function snowfall(t, n = 70, seed = 7) {
    const r = rnd(seed); X.save(); X.fillStyle = "#fff";
    for (let i = 0; i < n; i++) { const x0 = r() * 1920, sp = 40 + r() * 70, s = 2 + r() * 4, ph = r() * 1080, sw = r() * 6;
      X.globalAlpha = 0.35 + r() * 0.5; X.beginPath(); X.arc((x0 + Math.sin(t * 1.2 + sw) * 30 + 1920) % 1920, (ph + t * sp) % 1080, s, 0, Math.PI * 2); X.fill(); }
    X.restore();
  }
  function snowBg(t, dark = 0, cold = 0) {
    cover("snow", 0.5); snowfall(t);
    if (cold > 0) { X.save(); X.fillStyle = `rgba(60,120,255,${0.18 * cold})`; X.fillRect(0, 0, 1920, 1080); X.restore(); }
    if (dark > 0) { X.save(); X.fillStyle = `rgba(20,12,52,${dark})`; X.fillRect(0, 0, 1920, 1080); X.restore(); }
  }
  function glow(cx, cy, r, a, c = "255,170,80") { if (a <= 0) return; X.save(); const g = X.createRadialGradient(cx, cy, 8, cx, cy, r);
    g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); X.fillStyle = g; X.fillRect(cx - r, cy - r, r * 2, r * 2); X.restore(); }
  function snowman(cx, foot, h, warm = 0, k = 1) {
    if (k <= 0) return; const hh = h * (0.4 + 0.6 * back(k)), a = clamp(k * 3);
    if (warm < 1) { char("snowc", cx + Math.sin(T * 38) * 3 * (1 - warm), foot, hh, { alpha: a }); if (warm < 0.5) puffs(T, cx + hh * 0.2, foot - hh * 0.72, Math.round(cx)); }
    if (warm > 0) { glow(cx, foot - hh * 0.5, hh * 0.9, 0.4 * warm); char("snoww", cx, foot, hh, { alpha: a * warm, sy: 1 + Math.sin(T * 4) * 0.012 * warm }); }
  }
  function flame(cx, cy, h, k = 1, label, lsize = 60) {
    if (k <= 0) return; const yy = cy + Math.sin(T * 5 + cx) * 8;
    X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(cx, yy, 5, cx, yy, h * 0.9);
    g.addColorStop(0, `rgba(255,150,40,${0.45 * clamp(k * 2)})`); g.addColorStop(1, "rgba(255,150,40,0)"); X.fillStyle = g; X.fillRect(cx - h, yy - h, h * 2, h * 2); X.restore();
    sprite("flame", cx, yy, h * (0.4 + 0.6 * back(k)) * (1 + Math.sin(T * 9 + cx) * 0.03), Math.sin(T * 4 + cx) * 0.05, clamp(k * 3));
    if (label) tag(cx, yy + h * 0.62, label, k, lsize, 0);
  }
  function vword(base, end, cx, y, size, k = 1, endK = 1, o = {}) {
    if (k <= 0) return cx; const wb = tw(base, size), we = end ? tw(end, size) : 0, x0 = cx - (wb + we) / 2, a = clamp(k * 3) * (o.alpha ?? 1);
    txt(base, x0 + wb / 2, y, size, o.color || "#fff", { alpha: a });
    if (end && endK > 0) { X.save(); X.shadowColor = "rgba(255,120,40,0.9)"; X.shadowBlur = 30 * clamp(endK * 2);
      txt(end, x0 + wb + we / 2, y, size, RED, { alpha: a * clamp(endK * 3), sc: 0.4 + 0.6 * back(endK), strokeColor: "#fff", lw: 0.1 }); X.restore(); }
    return x0 + wb + we / 2;
  }
  function pair(a, base, end, cx, y, size, k1, k2, gap = 200) {   // get → gets
    const wa = tw(a, size), wb = tw(base + end, size), x0 = cx - (wa + gap + wb) / 2;
    if (k1 > 0) txt(a, x0 + wa / 2, y, size, "#fff", { alpha: clamp(k1 * 3), sc: 0.5 + 0.5 * back(k1) });
    arrowR(x0 + wa + 45, x0 + wa + gap - 55, y, clamp(k2 * 1.5));
    vword(base, end, x0 + wa + gap + wb / 2, y, size, k2, clamp(k2 * 1.5 - 0.5));
  }
  function zcard(s, cx, y, k, size = 50, stroke = ORANGE) {
    if (k <= 0) return; const w = tw(s, size, true) + size * 1.6, h = size * 1.9;
    panel(cx - w / 2, y - h / 2, w, h, k, "rgba(20,12,48,0.82)", stroke, 24); txt(s, cx, y + 2, size, "#fff", { zh: true, stroke: false, alpha: clamp(k * 3) });
  }
  const DBLUE = "#1c56c8";
  function label(s, cx, y, size, color, k) { if (k > 0) txt(s, cx, y, size, color, { alpha: clamp(k * 3), sc: 0.5 + 0.5 * back(k), strokeColor: "#fff", lw: 0.12 }); }
  function line(parts, cx, y, size, k = 1) {   // 一句話：[[字, 顏色, 字尾紅字?], …]，回傳每個字的中心 x
    if (k <= 0) return []; const sp = tw(" ", size), ws = parts.map(p => tw(p[0] + (p[2] || ""), size)); let x = cx - (ws.reduce((a, b) => a + b, 0) + sp * (parts.length - 1)) / 2;
    return parts.map((p, i) => { const c = x + ws[i] / 2; if (p[2] && p[3] === false) txt(p[0] + p[2], c, y, size, "#fff", { alpha: clamp(k * 3) }); else if (p[2]) vword(p[0], p[2], c, y, size, k, 1); else txt(p[0], c, y, size, p[1] || "#fff", { alpha: clamp(k * 3) }); x += ws[i] + sp; return c; });
  }
  function bigX(cx, cy, r, k) {   // 紅色大叉
    if (k <= 0) return; X.save(); X.strokeStyle = RED; X.lineWidth = r * 0.16; X.lineCap = "round"; X.shadowColor = "rgba(0,0,0,0.5)"; X.shadowBlur = 12;
    const a = clamp(k * 2), b = clamp(k * 2 - 1);
    X.beginPath(); X.moveTo(cx - r, cy - r); X.lineTo(cx - r + 2 * r * a, cy - r + 2 * r * a); X.stroke();
    if (b > 0) { X.beginPath(); X.moveTo(cx + r, cy - r); X.lineTo(cx + r - 2 * r * b, cy - r + 2 * r * b); X.stroke(); } X.restore();
  }
  function clock(cx, cy, r, h, m, k = 1, day = true) {   // 時鐘＋太陽／月亮＋數字時間
    if (k <= 0) return; const s = 0.4 + 0.6 * back(k); X.save(); X.translate(cx, cy); X.scale(s, s); X.globalAlpha = clamp(k * 3);
    X.fillStyle = "#fffaf0"; X.strokeStyle = NAVY; X.lineWidth = r * 0.1; X.beginPath(); X.arc(0, 0, r, 0, Math.PI * 2); X.fill(); X.stroke();
    X.fillStyle = NAVY; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; X.beginPath(); X.arc(Math.sin(a) * r * 0.8, -Math.cos(a) * r * 0.8, r * (i % 3 ? 0.035 : 0.06), 0, Math.PI * 2); X.fill(); }
    const hand = (a, len, w, c) => { X.strokeStyle = c; X.lineWidth = w; X.lineCap = "round"; X.beginPath(); X.moveTo(0, 0); X.lineTo(Math.sin(a) * len, -Math.cos(a) * len); X.stroke(); };
    hand(((h % 12) + m / 60) / 12 * Math.PI * 2, r * 0.48, r * 0.1, NAVY); hand(m / 60 * Math.PI * 2, r * 0.72, r * 0.065, RED);
    X.fillStyle = NAVY; X.beginPath(); X.arc(0, 0, r * 0.07, 0, Math.PI * 2); X.fill();
    const bx = r * 0.82, by = -r * 0.82;   // 右上角太陽或月亮
    if (day) { X.fillStyle = "#ffc93c"; X.strokeStyle = "#ff9a3c"; X.lineWidth = r * 0.04; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + T; X.beginPath(); X.moveTo(bx + Math.cos(a) * r * 0.27, by + Math.sin(a) * r * 0.27); X.lineTo(bx + Math.cos(a) * r * 0.36, by + Math.sin(a) * r * 0.36); X.stroke(); }
      X.beginPath(); X.arc(bx, by, r * 0.22, 0, Math.PI * 2); X.fill(); }
    else { X.fillStyle = "#ffe48a"; X.beginPath(); X.arc(bx, by, r * 0.24, 0, Math.PI * 2); X.fill(); X.fillStyle = "#352670"; X.beginPath(); X.arc(bx + r * 0.1, by - r * 0.06, r * 0.21, 0, Math.PI * 2); X.fill(); }
    X.restore();
    txt(`${h}:${String(m).padStart(2, "0")}`, cx, cy + r * s + 62, r * 0.42, "#fff", { alpha: clamp(k * 3) });
  }
  function poof(cx, cy, p, size = 260, seed = 4) {   // 變身煙霧＋星星（p 0→1）
    if (p <= 0 || p >= 1) return; const r = rnd(seed); X.save();
    for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = size * (0.2 + 0.8 * ease(p)) * (0.5 + r() * 0.6), rr = size * (0.18 + r() * 0.14) * (0.6 + p);
      X.globalAlpha = 0.85 * (1 - p); X.fillStyle = i % 3 ? "#f2f0ff" : "#d9d2ff"; X.beginPath(); X.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, rr, 0, Math.PI * 2); X.fill(); }
    for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2, d = size * 1.2 * ease(p) * (0.5 + r() * 0.7); X.globalAlpha = 1 - p; star(cx + Math.cos(a) * d, cy + Math.sin(a) * d, size * 0.09 * (1 - p * 0.5), "#ffe066"); }
    X.restore();
  }
  function star(x, y, s, c) { X.fillStyle = c; X.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? s * 0.45 : s; X.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } X.closePath(); X.fill(); }
  function sparkles(t, cx, cy, rad, n = 8, a = 1) { if (a <= 0) return; X.save(); for (let i = 0; i < n; i++) { const ang = i / n * Math.PI * 2 + t * 0.8, tw2 = 0.5 + 0.5 * Math.sin(t * 6 + i * 2);
    X.globalAlpha = a * tw2; star(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.8, 12 + 10 * tw2, "#ffe066"); } X.restore(); }

  // ---------- R：回顧第一集 — 雪人國度、三團小火苗 ----------
  const SX = [470, 960, 1450], NAMES = ["Ken", "Mom", "Shuiling"], FL = ["-s", "-es", "-ies"];
  const trio = (lt, ks, warm = [0, 0, 0], foot = 800, h = 430) => {
    ["he", "she"].forEach((w, i) => { snowman(SX[i], foot, h, warm[i], ks[i]); label(w, SX[i], foot - h * 0.3, 92, DBLUE, ks[i]); });
    snowman(SX[2], foot, h, warm[2], ks[2]); label(NAMES[Math.floor(lt / 0.9) % NAMES.length], SX[2], foot - h * 0.3, 60, DBLUE, ks[2]);
  };
  {
    const t0 = NOW, a = t0 + 1.0, b = a + D("r00_back") + 1.2;
    say("r00_back", a); say("r00_fire", b);
    const wn = [0, 1, 2].map(i => W("r00_fire", [0, 1, 2][i])), wf = b + W("r00_fire", 6), ww = b + W("r00_fire", 9);
    sfx("sfx/whoosh.wav", t0 + 0.1, -8); wn.forEach(w => sfx("sfx/pop.wav", b + w, -8)); sfx("sfx/whoosh.wav", wf - 0.3, -8); sfx("sfx/ding.wav", ww, -6);
    seg(b - t0 + D("r00_fire") + 2.2, lt => {
      const gt = t0 + lt, warmK = K(gt, ww, 0.9); snowBg(lt, 0, 1 - warmK);
      const out = 1 - K(gt, b - 0.3, 0.3);
      if (out > 0) { X.save(); X.globalAlpha = out; bigText("SNOWMAN LAND", 960, 300, 150, K(lt, 0.3)); zcard("歡迎回到雪人國度", 960, 470, K(lt, 0.8), 60); X.restore(); }
      const ks = [0, 1, 2].map(i => K(gt, b + wn[i])); trio(lt, ks, [warmK, warmK, warmK]);
      FL.forEach((f, i) => { const k = K(gt, wf + i * 0.2, 0.7); if (k > 0) flame(SX[i] + 150, lerp(-150, 330, ease(k)), 170, 1, f, 52); });
      if (ks[2] > 0 && warmK <= 0) zcard("he、she、一個人名 → 動詞要加小火苗", 960, 140, K(gt, b + wn[2] + 0.4), 50);
      if (warmK > 0) bigText("Warm!", 960, 140, 110, warmK, ORANGE);
    });
  }
  // ---------- C：I 句和 He／She 句同畫面對照（老師 12/11：每組念兩次、I 先出停 1 秒、He／She 滑入、火苗飛到字尾、中文小卡） ----------
  const ICON = { He: "icHe", She: "icShe" };
  function badge(name, cx, cy, h, k, speak = 0) { if (k <= 0) return; const s = 1 + 0.05 * speak; if (speak > 0) glow(cx, cy, h * 0.75, 0.35 * speak, "255,220,120"); sprite(name, cx, cy, h * s * (0.4 + 0.6 * back(k)), 0, clamp(k * 3)); }
  const speakK = (gt, at, key) => gt > at - 0.1 && gt < at + D(key) + 0.2 ? 1 : 0;
  {
    const t0 = NOW, a = t0 + 0.8; say("c00_cmp", a);
    sfx("sfx/whoosh.wav", t0 + 0.2, -8); ["iconI", "icHe", "icShe"].forEach((n, i) => sfx("sfx/pop.wav", a + 0.2 + i * 0.35, -8));
    seg(a - t0 + D("c00_cmp") + 1.6, lt => {
      const gt = t0 + lt; snowBg(lt + 40, 0.45);
      bigText("Listen and compare!", 960, 220, 110, K(gt, a));
      [["iconI", "I"], ["icHe", "He"], ["icShe", "She"]].forEach(([n, w], i) => { const k = K(gt, a + 0.2 + i * 0.35, 0.45), x = 480 + i * 480;
        badge(n, x, 560, 330, k); label(w, x, 800, 90, BLUE, k); });
    });
  }
  // 動作圖（老師 12/11 v3：靜態圖＋程式小動作；角色＝Ken's Day 的 Ken／水鈴）。座標＝去背後原圖像素。
  const ACT = {
    p01: { W: 1346, H: 999, parts: [["a_getup", 0, 0, 1346, 999]], fx: "stretch" },
    p02: { W: 741, H: 1008, parts: [["a_shower", 0, 0, 741, 1008]], fx: "water" },
    p03: { W: 1053, H: 997, parts: [["a_schoolF", 0, 0, 621, 997, 1], ["a_schoolB", 632, 283, 425, 329]], fx: "walk" },
    p04: { W: 1330, H: 987, parts: [["a_homeF", 0, 0, 564, 987, 1], ["a_homeB", 639, 67, 716, 738]], fx: "walk" },
    p05: { W: 984, H: 993, parts: [["a_hw", 0, 0, 984, 993]], fx: "write" },
    p06: { W: 1, H: 1, parts: [["lunch"]] },
  };
  function actPic(key, cx, cy, bw, bh, k, t, card = true) {
    if (k <= 0) return; const A = ACT[key], kk = 0.6 + 0.4 * back(k), al = clamp(k * 3);
    if (card) panel(cx - bw / 2, cy - bh / 2, bw, bh, k, "rgba(255,250,240,0.92)", "#cfd3ff", Math.min(bw, bh) * 0.1);
    if (key === "p06") { const im = img("lunch"); if (im && im.width) sprite("lunch", cx, cy, bh * 0.8 * kk, 0, al); return; }
    const s = Math.min(bw * 0.9 / A.W, bh * 0.88 / A.H) * kk, ox = cx - A.W * s / 2, oy = cy - A.H * s / 2;
    X.save(); X.globalAlpha = al;
    A.parts.forEach(([n, px, py, pw, ph, walker]) => { const im = img(n); if (!im || !im.width) return;
      let x = ox + px * s, y = oy + py * s, w = pw * s, h = ph * s;
      X.save();
      if (walker) { const st = Math.abs(Math.sin(t * 6)); X.translate(x + w / 2, y + h); X.rotate(Math.sin(t * 6) * 0.025); X.translate(-(x + w / 2), -(y + h)); y -= st * h * 0.035; }
      if (A.fx === "stretch") { const sy = 1 + 0.03 * (0.5 + 0.5 * Math.sin(t * 3)); X.translate(0, y + h); X.scale(1, sy); X.translate(0, -(y + h)); }
      if (A.fx === "write") { X.translate(0, Math.sin(t * 2) * h * 0.004); }
      X.drawImage(im, x, y, w, h); X.restore(); });
    const W2 = A.W * s, H2 = A.H * s;
    if (A.fx === "water") {   // 蓮蓬頭的水滴往下落
      X.strokeStyle = "rgba(90,170,255,0.9)"; X.lineWidth = Math.max(2, W2 * 0.012); X.lineCap = "round";
      for (let i = 0; i < 14; i++) { const ph = ((t * 1.3 + i * 0.37) % 1), x = ox + W2 * (0.5 + ((i * 0.61) % 1 - 0.5) * 0.42), y = oy + H2 * (0.1 + ph * 0.42);
        X.globalAlpha = al * (1 - ph) ; X.beginPath(); X.moveTo(x, y); X.lineTo(x, y + H2 * 0.03); X.stroke(); } }
    if (A.fx === "stretch") {   // 伸懶腰的小弧線
      X.strokeStyle = "rgba(255,160,60,0.9)"; X.lineWidth = Math.max(2, W2 * 0.008); X.lineCap = "round";
      [[0.07, 0.07], [0.33, 0.04]].forEach(([fx, fy], i) => { const ph = (t * 1.2 + i * 0.5) % 1, cx2 = ox + W2 * fx, cy2 = oy + H2 * fy, r = W2 * (0.04 + 0.03 * ph);
        X.globalAlpha = al * (1 - ph); for (let j = -1; j <= 1; j++) { const a0 = -Math.PI / 2 + j * 0.7; X.beginPath(); X.moveTo(cx2 + Math.cos(a0) * r, cy2 + Math.sin(a0) * r); X.lineTo(cx2 + Math.cos(a0) * r * 1.6, cy2 + Math.sin(a0) * r * 1.6); X.stroke(); } }); }
    if (A.fx === "write") {   // 鉛筆在筆記本上寫出小波浪線
      const ph = 0.25 + 0.75 * ((t * 0.7) % 1), x0 = ox + W2 * 0.455, y0 = oy + H2 * 0.585; X.strokeStyle = "rgba(40,40,90,0.85)"; X.lineWidth = Math.max(2.5, W2 * 0.007);
      X.beginPath(); for (let i = 0; i <= 20 * ph; i++) { const x = x0 + i * W2 * 0.004, y = y0 + Math.sin(i * 1.3) * H2 * 0.006; i ? X.lineTo(x, y) : X.moveTo(x, y); } X.stroke(); }
    if (A.fx === "walk") {   // 腳邊小煙塵
      for (let i = 0; i < 3; i++) { const ph = (t * 1.2 + i / 3) % 1, x = ox + W2 * (0.05 - ph * 0.08), y = oy + H2 * (0.97 - ph * 0.05);
        X.globalAlpha = al * 0.6 * (1 - ph); X.fillStyle = "#cfc6ee"; X.beginPath(); X.arc(x, y, W2 * (0.015 + ph * 0.03), 0, Math.PI * 2); X.fill(); } }
    X.restore();
  }
  const PAIRS = [
    ["p01", [["I", BLUE], ["get"], ["up."]], "He", [["He", BLUE], ["get", null, "s"], ["up."]], "主詞是 he → get 要加 s"],
    ["p02", [["I", BLUE], ["take"], ["a"], ["shower."]], "He", [["He", BLUE], ["take", null, "s"], ["a"], ["shower."]], "主詞是 he → take 要加 s"],
    ["p03", [["I", BLUE], ["go"], ["to"], ["school."]], "He", [["He", BLUE], ["go", null, "es"], ["to"], ["school."]], "主詞是 he → go 要加 es"],
    ["p04", [["I", BLUE], ["go"], ["home."]], "She", [["She", BLUE], ["go", null, "es"], ["home."]], "主詞是 she → go 要加 es"],
    ["p05", [["I", BLUE], ["do"], ["my", ORANGE], ["homework."]], "She", [["She", BLUE], ["do", null, "es"], ["her", ORANGE], ["homework."]], "主詞是 she → do 要加 es，my 變成 her"],
  ];
  const lineW = (parts, size) => parts.reduce((a, q) => a + tw(q[0] + (q[2] || ""), size), 0) + tw(" ", size) * (parts.length - 1);
  const fit = (parts, maxw, base) => { const w = parts.reduce((a, q) => a + tw(q[0] + (q[2] || ""), base), 0) + tw(" ", base) * (parts.length - 1); return w > maxw ? base * maxw / w : base; };
  const PICY = 275, SY = 600;
  function fitPair(a, b) { let f = 100; for (let i = 0; i < 4; i++) f = Math.min(fit(a, 830 - Math.min(150, f * 1.5), 100), fit(b, 830 - Math.min(150, f * 1.5), 100)); return f; }
  function centerLine(lt) { X.save(); X.globalAlpha = 0.5 * K(lt, 0.3); X.strokeStyle = "#cfd3ff"; X.lineWidth = 4; X.setLineDash([16, 14]); X.beginPath(); X.moveTo(960, 480); X.lineTo(960, 720); X.stroke(); X.restore(); }
  function group(parts, cx, FS) {   // 圖示＋句子一起置中：回傳圖示中心、圖示高、句子中心
    const ih = Math.min(150, FS * 1.5), gap = 22, sw = lineW(parts, FS), x0 = cx - (ih + gap + sw) / 2; return { ix: x0 + ih / 2, ih, sx: x0 + ih + gap + sw / 2 }; }
  PAIRS.forEach(([p, iP, who, hP, zh]) => {
    const ki = p + "_i", kh = p + "_h", t0 = NOW, a = t0 + 0.8, b = a + D(ki) + 1.0, land = b + W(kh, 1) + 0.15, cz = b + D(kh) + 0.5, d = cz + 2.0, e = d + D(ki) + 0.8;
    say(ki, a, { x: 480, maxw: 820 }); say(kh, b, { x: 1440, maxw: 820 }); say(ki, d, { x: 480, maxw: 820 }); say(kh, e, { x: 1440, maxw: 820 });
    sfx("sfx/whoosh.wav", b - 0.5, -10); sfx("sfx/whoosh.wav", land - 0.55, -10); sfx("sfx/ding.wav", land, -6); sfx("sfx/pop.wav", cz, -10);
    seg(e - t0 + D(kh) + 1.4, lt => {
      const gt = t0 + lt; snowBg(lt + 50, 0.5);
      centerLine(lt); actPic(p, 960, PICY, 560, 350, K(gt, a - 0.2, 0.5), lt);
      const FS = fitPair(iP, hP);
      // 左：I（圖示小、放句子左邊）
      const gI = group(iP, 470, FS); badge("iconI", gI.ix, SY - 4, gI.ih, K(lt, 0.3), speakK(gt, a, ki) || speakK(gt, d, ki)); line(iP, gI.sx, SY, FS, K(gt, a));
      // 右：He／She 滑入
      const kH = K(gt, b - 0.5, 0.5), dx = (1 - ease(kH)) * 320;
      if (kH > 0) { const gH = group(hP, 1450, FS); X.save(); X.translate(dx, 0); X.globalAlpha = clamp(kH * 2);
        badge(ICON[who], gH.ix, SY - 4, gH.ih, 1, speakK(gt, b, kh) || speakK(gt, e, kh));
        const parts = hP.map(q => q[2] ? [q[0], q[1], q[2], gt >= land] : q), xs = line(parts, gH.sx, SY, FS, 1);
        X.restore();
        const end = hP[1][2], sx = xs[1] + tw(hP[1][0] + end, FS) / 2 - tw(end, FS) / 2, kf = K(gt, land - 0.6, 0.6);
        if (gt < land) flame(lerp(1820, sx, ease(kf)), lerp(110, SY - 112, ease(kf)), lerp(190, 96, ease(kf)), K(gt, b + 0.2), kf < 0.25 ? "-" + end : null, 48);
        else { const fo = K(gt, land + 0.5, 0.6); flame(sx, lerp(SY - 112, SY - 128, fo), lerp(96, 66, fo), 1); glow(sx, SY, 130, 0.35 * (1 - K(gt, land + 1.2, 1))); }
      }
      zcard(zh, 960, 775, K(gt, cz), 46);
    });
  });
  {   // 第 6 組：I have lunch. → He ____ lunch? → He haves lunch? No!（接魔法雪人）
    const t0 = NOW, a = t0 + 0.8, b = a + D("p06_i") + 1.2, c = b + 1.6;
    say("p06_i", a, { x: 480, maxw: 820 }); say("h01_no", c, { x: 1440, maxw: 820 });
    const wHaves = c + W("h01_no", 1), wNo = c + W("h01_no", 3);
    sfx("sfx/whoosh.wav", b - 0.5, -10); sfx("sfx/tag.wav", wHaves, -8); sfx("sfx/beep.wav", wNo, -6);
    seg(c - t0 + D("h01_no") + 2.0, lt => {
      const gt = t0 + lt; snowBg(lt + 70, 0.5);
      centerLine(lt); actPic("p06", 960, PICY, 560, 350, K(gt, a - 0.2, 0.5), lt);
      const P6I = [["I", BLUE], ["have"], ["lunch."]], P6H = [["He", BLUE], ["haves"], ["lunch?"]];
      const F6 = fitPair(P6I, P6H), gI = group(P6I, 470, F6); badge("iconI", gI.ix, SY - 4, gI.ih, K(lt, 0.3), speakK(gt, a, "p06_i")); line(P6I, gI.sx, SY, F6, K(gt, a));
      const kH = K(gt, b - 0.5, 0.5), dx = (1 - ease(kH)) * 320;
      if (kH > 0) { const gH = group(P6H, 1450, F6); X.save(); X.translate(dx, 0); X.globalAlpha = clamp(kH * 2);
        badge("icHe", gH.ix, SY - 4, gH.ih, 1, speakK(gt, c, "h01_no"));
        const xs = line([["He", BLUE], [gt >= wHaves ? "haves" : "_____", gt >= wHaves ? "#fff" : ORANGE], ["lunch?"]], gH.sx, SY, F6, 1);
        X.restore(); if (xs.length) bigX(xs[1], SY, F6 * 0.8, K(gt, wNo, 0.5)); }
      if (gt < wHaves) bigText("?", 1450, 440, 120, K(gt, b + 0.4), ORANGE);
      zcard("he 不能說 haves！那要說什麼？", 960, 775, K(gt, wNo + 0.4), 50, RED);
    });
  }

  // ---------- H2：have 是魔法雪人 → has ----------
  {
    const t0 = NOW, a = t0 + 1.0, b = a + D("h02_magic") + 1.8;
    say("h02_magic", a); say("h02_ex", b);
    const wHave = a + W("h02_magic", 5), wHas = a + W("h02_magic", 6);
    sfx("sfx/whoosh.wav", a + W("h02_magic", 3), -8); sfx("sfx/whoosh.wav", wHas - 0.35, -4); sfx("sfx/ding.wav", wHas, -2);
    sfx("sfx/pop.wav", b + W("h02_ex", 1), -8); sfx("sfx/pop.wav", b + W("h02_ex", 4), -8);
    seg(b - t0 + D("h02_ex") + 2.2, lt => {
      const gt = t0 + lt, ph2 = K(gt, b - 0.5, 0.5); snowBg(lt + 80, 0.4);
      if (ph2 < 1) {
        X.save(); X.globalAlpha = 1 - ph2;
        const kM = K(lt, 0.3, 0.5), spin = K(gt, wHave, wHas - wHave), p = clamp((gt - wHas + 0.25) / 0.9);
        glow(560, 480, 400, 0.35 * kM, "200,160,255"); char("snowm", 560, 800, 600 * (0.4 + 0.6 * back(kM)), { alpha: clamp(kM * 3), sy: 1 + Math.sin(T * 4) * 0.012 });
        sparkles(lt, 560, 470, 300, 9, kM);
        // 大字：have（白）轉一圈 → 整個變成紅色 has
        const cx = 1330, cy = 400, sc = 1 + 0.15 * Math.sin(spin * Math.PI), rot = spin < 1 && gt < wHas ? spin * Math.PI * 2 : 0;
        X.save(); X.translate(cx, cy); X.rotate(rot); X.scale(sc, sc);
        if (gt < wHas) txt("have", 0, 0, 170, "#fff", { alpha: K(gt, a + W("h02_magic", 0)) });
        else { X.shadowColor = "rgba(255,120,40,0.9)"; X.shadowBlur = 40; txt("has", 0, 0, 170, RED, { sc: 0.5 + 0.5 * back(K(gt, wHas, 0.45)), strokeColor: "#fff", lw: 0.1 }); }
        X.restore(); poof(cx, cy, p, 260);
        if (gt > wHas + 0.4) { txt("haves", 1330, 620, 90, "#cfd3ff", { alpha: K(gt, wHas + 0.4) }); bigX(1330, 620, 70, K(gt, wHas + 0.6, 0.4)); }
        zcard("have 不加 s → 整個變成 has！", 1330, 790, K(gt, wHas + 0.5), 54);
        X.restore();
      }
      if (ph2 > 0) {   // He has lunch. She has dinner.
        const kA = K(gt, b + W("h02_ex", 0)), kB = K(gt, b + W("h02_ex", 3));
        snowman(440, 800, 420, 1, kA); label("he", 440, 800 - 126, 90, DBLUE, kA); iconImg("lunch", 760, 640, 210, kA, 0);
        snowman(1400, 800, 420, 1, kB); label("she", 1400, 800 - 126, 90, DBLUE, kB); iconImg("dinner", 1720, 640, 210, kB, 0);
        line([["He", BLUE], ["has", RED], ["lunch."]], 520, 220, 96, kA); line([["She", BLUE], ["has", RED], ["dinner."]], 1450, 220, 96, kB);
      }
    });
  }

  // ---------- H3：I／You／We／They 圍火堆 — have 不變 ----------
  {
    const t0 = NOW, a = t0 + 0.7; say("h03_many", a);
    const BIG = ["I", "You", "We", "They"]; BIG.forEach((x, i) => sfx("sfx/pop.wav", a + W("h03_many", i * 2), -8)); sfx("sfx/beep.wav", a + W("h03_many", 8), -10); sfx("sfx/whoosh.wav", t0, -8);
    seg(a - t0 + D("h03_many") + 1.6, lt => {
      const gt = t0 + lt; camAt(lt, 0, 12, 1.0, 1.05);
      withCam(() => cover("camp", 0.62)); snowfall(lt, 40, 11);
      X.save(); X.fillStyle = "rgba(20,12,52,0.42)"; X.fillRect(0, 0, 1920, 360); X.restore();
      BIG.forEach((w, i) => { const k = K(gt, a + W("h03_many", i * 2)); if (k <= 0) return; line([[w, BLUE], ["have"]], 300 + i * 440, 140, 88, k); });
      zcard("I、you、we、they → have 不變", 960, 290, K(gt, a + W("h03_many", 8)), 54);
    });
  }

  // ---------- H4：總整理表（老師 12/11：每列都是完整句，左 I 句 → 右 He／She 句） ----------
  {
    const ROWS = [["p01", "I get up.", ["He", "get", "s", " up."]], ["p02", "I take a shower.", ["He", "take", "s", " a shower."]], ["p04", "I go home.", ["She", "go", "es", " home."]],
      ["p05", "I do my homework.", ["She", "do", "es", " her homework."]], ["p06", "I have lunch.", ["He", "", "has", " lunch."]]];
    const t0 = NOW; let t = t0 + 1.0; const TT = ROWS.map(([p]) => { const ti = t, th = ti + D(p + "_i") + 0.6; t = th + D(p + "_h") + 1.1; return [ti, th]; });
    ROWS.forEach(([p], i) => { say(p + "_i", TT[i][0]); say(p + "_h", TT[i][1]); sfx(i === 4 ? "sfx/ding.wav" : "sfx/tag.wav", TT[i][1] + W(p + "_h", 1), i === 4 ? -4 : -8); });
    sfx("sfx/whoosh.wav", t0, -10);
    const SZ = 52;
    function row(subj, base, end, rest, cx, y, k, ke) {   // 深藍字、主詞藍、字尾紅
      if (k <= 0) return; const parts = [[subj, DBLUE], [base, NAVY], [end, RED], [rest, NAVY]], ws = parts.map(q => tw(q[0], SZ)); let x = cx - ws.reduce((a, b) => a + b, 0) / 2 - tw(" ", SZ) / 2;
      parts.forEach((q, i) => { if (i === 1) x += tw(" ", SZ); const c = x + ws[i] / 2;
        if (i === 2 && q[0]) { if (ke > 0) { X.save(); X.shadowColor = "rgba(255,120,40,0.8)"; X.shadowBlur = 24; txt(q[0], c, y, SZ, RED, { alpha: clamp(ke * 3), sc: 0.5 + 0.5 * back(ke), stroke: false }); X.restore(); } }
        else if (q[0]) txt(q[0], c, y, SZ, q[1], { alpha: clamp(k * 3), stroke: false }); x += ws[i]; });
    }
    seg(t - t0 + 0.8, lt => {
      const gt = t0 + lt; snowBg(lt + 120, 0.5);
      panel(90, 40, 1740, 720, K(lt, 0.2), "rgba(255,250,240,0.95)", ORANGE, 36);
      ROWS.forEach(([p, iS, [sj, base, end, rest]], i) => { const y = 120 + i * 138, ki = K(gt, TT[i][0]), kh = K(gt, TT[i][1]), ke = K(gt, TT[i][1] + W(p + "_h", 1), 0.4);
        if (i) { X.save(); X.globalAlpha = K(lt, 0.3); X.strokeStyle = "rgba(29,18,64,0.18)"; X.lineWidth = 3; X.beginPath(); X.moveTo(150, y - 69); X.lineTo(1770, y - 69); X.stroke(); X.restore(); }
        actPic(p, 215, y, 180, 122, ki, lt, false);   // v3：每列小動作圖
        if (ki > 0) { sprite("iconI", 360, y, 84, 0, clamp(ki * 3)); row("I", iS.slice(2, -1).split(" ")[0], "", " " + iS.slice(2).split(" ").slice(1).join(" "), 675, y, ki, 0); }
        arrowR(965, 1045, y, clamp(kh * 1.5), "#b9b3d6");
        if (kh > 0) { sprite(ICON[sj], 1100, y, 84, 0, clamp(kh * 3)); row(sj, base, end, rest, 1490, y, kh, ke); if (i === 4) sparkles(lt, 1490, y, 100, 6, ke); }
      });
    });
  }

  // ---------- Q：問句 — 火苗在 does 身上，get 不加；回答時火苗回到 gets ----------
  {
    const t0 = NOW, a = t0 + 0.6, b = a + D("q01_ask") + 0.7, c = b + D("q01_look") + 0.8, d = c + D("q01_ans") + 0.9;
    say("q01_ask", a); say("q01_look", b, { red: [1] }); say("q01_ans", c, { red: [1, 7] }); say("q01_go", d);
    const tDoes = b + W("q01_look", 1), tGet = b + W("q01_look", 6), tGets = c + W("q01_ans", 1), tNow = c + W("q01_ans", 7);
    sfx("sfx/whoosh.wav", tDoes - 0.6, -8); sfx("sfx/ding.wav", tDoes, -6); sfx("sfx/beep.wav", tGet + 0.3, -12);
    sfx("sfx/whoosh.wav", tGets - 0.6, -8); sfx("sfx/ding.wav", tGets, -6); sfx("sfx/whoosh.wav", d, -4);
    const QY = 300, AY = 560, SZ = 100;
    seg(d - t0 + D("q01_go") + 1.8, lt => {
      const gt = t0 + lt, end = K(gt, d - 0.2, 0.5); snowBg(lt + 200, 0.5);
      if (end < 1) { X.save(); X.globalAlpha = 1 - end;
        const kQ = K(gt, a + W("q01_ask", 3)), doesOn = gt >= tDoes;
        const qx = line([["What"], ["time"], ["do", null, "es", doesOn], ["he", BLUE], ["get"], ["up?"]], 960, QY, SZ, kQ);
        // 火苗：先在右上角 → 飛到 does
        const kf = K(gt, tDoes - 0.6, 0.6), fxD = qx.length ? qx[2] + tw("does", SZ) / 2 - tw("es", SZ) / 2 : 960, fyD = QY - 120;
        if (gt < tGets - 0.6) flame(lerp(1750, fxD, ease(kf)), lerp(120, fyD, ease(kf)), lerp(200, 120, ease(kf)), K(gt, a + W("q01_ask", 5)));
        if (gt >= tDoes && gt < tGets) glow(fxD, QY, 160, 0.3);
        if (gt > tGet && qx.length) { X.save(); X.strokeStyle = "#9fdcff"; X.lineWidth = 8; X.setLineDash([14, 10]); X.lineDashOffset = -gt * 50; X.globalAlpha = K(gt, tGet);
          X.beginPath(); X.ellipse(qx[4], QY + 4, tw("get", SZ) * 0.75, 70, 0, 0, Math.PI * 2); X.stroke(); X.restore();
          zcard("問句：火苗在 does 身上 → get 不加 s", 960, 430, K(gt, tGet + 0.2), 50, "#8fd0ff"); }
        // 回答
        const kA = K(gt, c + W("q01_ans", 0)), gotS = gt >= tGets;
        if (kA > 0) { const ax = line([["He", BLUE], ["get", null, "s", gotS], ["up"], ["at"], ["six"], ["thirty."]], 960, AY + 90, SZ, kA);
          const kf2 = K(gt, tGets - 0.6, 0.6), gx = ax[1] + tw("gets", SZ) / 2 - tw("s", SZ) / 2;
          if (gt >= tGets - 0.6) flame(lerp(fxD, gx + 20, ease(kf2)), lerp(fyD, AY - 30, ease(kf2)), 120, 1);
          if (gotS) glow(gx + 20, AY + 90, 150, 0.3 * (1 - K(gt, tGets + 1.5, 1)));
          clock(1680, 820, 110, 6, 30, K(gt, c + W("q01_ans", 4)), true);
          zcard("回答：火苗回到 gets 身上！", 960, 770, K(gt, tNow), 50); }
        X.restore(); }
      if (end > 0) { snowfall(lt * 3, 160, 5); bigText("KEN'S DAY", 960, 420, 190, end, ORANGE); clock(960, 700, 110, 6, 30, K(gt, d + 0.4), true);
        const kw = K(gt, d + D("q01_go") + 0.6, 1.0); if (kw > 0) { X.save(); X.fillStyle = `rgba(235,244,255,${kw})`; X.beginPath(); X.arc(960, 540, 1150 * ease(kw), 0, Math.PI * 2); X.fill(); X.restore(); } }
    });
  }

  F.dur = NOW;
  F.audio.push(["sfx/bgm.mp3", 0, -26, F.dur, "loop", F.duck]);
  window.FILM = F; window.SEG = { dur: F.dur, audio: F.audio };
  window.ready = Promise.all([document.fonts.load('700 40px "Comic Relief"'), ...Object.entries(F.need).map(([n, u]) => load(n, u))]);
})();
