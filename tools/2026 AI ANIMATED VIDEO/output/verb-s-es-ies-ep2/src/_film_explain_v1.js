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
   ["flame", "flame_cut"], ["lunch", "prop_lunch_cut"], ["dinner", "prop_dinner_cut"]].forEach(([n, f]) => need(n, `assets/${f}.png`));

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
    const t0 = NOW, a = t0 + 0.6, b = a + D("r00_back") + 0.5;
    say("r00_back", a); say("r00_fire", b);
    const wn = [0, 1, 2].map(i => W("r00_fire", [0, 1, 2][i])), wf = b + W("r00_fire", 6), ww = b + W("r00_fire", 9);
    sfx("sfx/whoosh.wav", t0 + 0.1, -8); wn.forEach(w => sfx("sfx/pop.wav", b + w, -8)); sfx("sfx/whoosh.wav", wf - 0.3, -8); sfx("sfx/ding.wav", ww, -6);
    seg(b - t0 + D("r00_fire") + 1.4, lt => {
      const gt = t0 + lt, warmK = K(gt, ww, 0.9); snowBg(lt, 0, 1 - warmK);
      const out = 1 - K(gt, b - 0.3, 0.3);
      if (out > 0) { X.save(); X.globalAlpha = out; bigText("SNOWMAN LAND", 960, 300, 150, K(lt, 0.3)); zcard("歡迎回到雪人國度", 960, 470, K(lt, 0.8), 60); X.restore(); }
      const ks = [0, 1, 2].map(i => K(gt, b + wn[i])); trio(lt, ks, [warmK, warmK, warmK]);
      FL.forEach((f, i) => { const k = K(gt, wf + i * 0.2, 0.7); if (k > 0) flame(SX[i] + 150, lerp(-150, 330, ease(k)), 170, 1, f, 52); });
      if (ks[2] > 0 && warmK <= 0) zcard("he、she、一個人名 → 動詞要加小火苗", 960, 140, K(gt, b + wn[2] + 0.4), 50);
      if (warmK > 0) bigText("Warm!", 960, 140, 110, warmK, ORANGE);
    });
  }
  {   // get→gets、take→takes（火苗 1）；go→goes、do→does（火苗 2）
    const t0 = NOW, a = t0 + 0.6, b = a + D("r00_gt") + 0.9;
    say("r00_gt", a); say("r00_gd", b);
    [1, 3].forEach(i => sfx("sfx/tag.wav", a + W("r00_gt", i), -6)); [1, 3].forEach(i => sfx("sfx/tag.wav", b + W("r00_gd", i), -6)); sfx("sfx/whoosh.wav", t0, -10);
    seg(b - t0 + D("r00_gd") + 1.5, lt => {
      const gt = t0 + lt; snowBg(lt + 40, 0.45);
      flame(330, 330, 200, K(lt, 0.2), "-s", 60); flame(330, 690, 200, K(gt, b - 0.4), "-es", 60);
      pair("get", "get", "s", 1000, 280, 110, K(gt, a + W("r00_gt", 0)), K(gt, a + W("r00_gt", 1)));
      pair("take", "take", "s", 1000, 430, 110, K(gt, a + W("r00_gt", 2)), K(gt, a + W("r00_gt", 3)));
      pair("go", "go", "es", 1000, 640, 110, K(gt, b + W("r00_gd", 0)), K(gt, b + W("r00_gd", 1)));
      pair("do", "do", "es", 1000, 790, 110, K(gt, b + W("r00_gd", 2)), K(gt, b + W("r00_gd", 3)));
    });
  }

  // ---------- H1：Ken 吃午餐 — He haves lunch? No! ----------
  {
    const t0 = NOW, a = t0 + 0.6, b = a + D("h01_ken") + 0.8;
    say("h01_ken", a, { who: "Ken" }); say("h01_no", b);
    const wHave = a + W("h01_ken", 3), wHaves = b + W("h01_no", 1), wNo = b + W("h01_no", 3);
    sfx("sfx/pop.wav", wHave, -8); sfx("sfx/tag.wav", wHaves, -8); sfx("sfx/beep.wav", wNo, -6);
    seg(b - t0 + D("h01_no") + 1.4, lt => {
      const gt = t0 + lt, kHe = K(gt, b - 0.3); nightBg(lt, 5);
      char("ken", 360, 830, 560, { bob: talk(gt, a, "h01_ken") }); iconImg("lunch", 640, 700, 230, K(gt, a + W("h01_ken", 4)), 0);
      clock(1620, 330, 150, 12, 0, K(gt, a + W("h01_ken", 6)), true);
      line([["I", BLUE], ["have"], ["lunch"]], 1060, 250, 104, K(gt, a + W("h01_ken", 2)));
      if (kHe > 0) {   // He ＋ haves（被打叉）
        const xs = line([["He", BLUE], ["haves"], ["lunch?"]], 1060, 470, 104, kHe);
        if (xs.length) { bigX(xs[1], 470, 90, K(gt, wNo, 0.5)); }
        zcard("he 不能說 haves！", 1100, 650, K(gt, wNo + 0.3), 56, RED);
      }
    });
  }

  // ---------- H2：have 是魔法雪人 → has ----------
  {
    const t0 = NOW, a = t0 + 0.6, b = a + D("h02_magic") + 0.9;
    say("h02_magic", a); say("h02_ex", b);
    const wHave = a + W("h02_magic", 5), wHas = a + W("h02_magic", 6);
    sfx("sfx/whoosh.wav", a + W("h02_magic", 3), -8); sfx("sfx/whoosh.wav", wHas - 0.35, -4); sfx("sfx/ding.wav", wHas, -2);
    sfx("sfx/pop.wav", b + W("h02_ex", 1), -8); sfx("sfx/pop.wav", b + W("h02_ex", 4), -8);
    seg(b - t0 + D("h02_ex") + 1.6, lt => {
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

  // ---------- H4：五個動詞總整理（課本動詞表樣式） ----------
  {
    const t0 = NOW, a = t0 + 0.6; say("h04_sum", a);
    const ROW = [["get", "get", "s", 0], ["take", "take", "s", 2], ["go", "go", "es", 4], ["do", "do", "es", 6], ["have", "", "has", 8]];
    sfx("sfx/whoosh.wav", t0, -10); ROW.forEach(r => sfx(r[3] === 8 ? "sfx/ding.wav" : "sfx/tag.wav", a + W("h04_sum", r[3] + 1), r[3] === 8 ? -4 : -7));
    seg(a - t0 + D("h04_sum") + 1.6, lt => {
      const gt = t0 + lt; snowBg(lt + 120, 0.5);
      panel(520, 40, 880, 700, K(lt, 0.2), "rgba(255,250,240,0.95)", ORANGE, 36);
      ROW.forEach(([v, base, end, wi], i) => { const y = 115 + i * 130, k1 = K(gt, a + W("h04_sum", wi)), k2 = K(gt, a + W("h04_sum", wi + 1));
        if (i) { X.save(); X.globalAlpha = K(lt, 0.3); X.strokeStyle = "rgba(29,18,64,0.18)"; X.lineWidth = 3; X.beginPath(); X.moveTo(580, y - 65); X.lineTo(1340, y - 65); X.stroke(); X.restore(); }
        if (k1 > 0) txt(v, 760, y, 96, NAVY, { alpha: clamp(k1 * 3), stroke: false });
        arrowR(890, 1010, y, clamp(k2 * 1.5), "#b9b3d6");
        if (k2 > 0) { if (base) { const wb = tw(base, 96), we = tw(end, 96), x0 = 1190 - (wb + we) / 2, ke = K(gt, a + W("h04_sum", wi + 1) + 0.1, 0.4); txt(base, x0 + wb / 2, y, 96, NAVY, { alpha: clamp(k2 * 3), stroke: false }); if (ke > 0) txt(end, x0 + wb + we / 2, y, 96, RED, { alpha: clamp(ke * 3), sc: 0.4 + 0.6 * back(ke), stroke: false }); }
          else { X.save(); X.shadowColor = "rgba(255,120,40,0.9)"; X.shadowBlur = 30; txt(end, 1190, y, 96, RED, { sc: 0.4 + 0.6 * back(k2), stroke: false }); X.restore();
            sparkles(lt, 1190, y, 110, 6, k2); } }
      });
      flame(1640, 260, 180, K(lt, 0.4), "-s", 54); flame(1640, 560, 180, K(gt, a + W("h04_sum", 4)), "-es", 54);
      if (K(gt, a + W("h04_sum", 9)) > 0) { char("snowm", 300, 760, 440, { alpha: K(gt, a + W("h04_sum", 9)) }); }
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
