// Does 問句＋like 小火苗 s 文法動畫｜第一部分：雪人國度講解（規格卡 rdq/RDQ-spec-does-like-s-20261205.md，老師 12/05 確認）。
// 引擎＝verb-s-es-ies 的畫風 I（film.html）；舊時間軸備份在 src/_verbs_ref_film.js。秒數由配音長度自動排。
// 顏色：主詞藍、like 的 s／Does／does／doesn't 紅（小火苗）、名詞複數 s 藍綠＋小雪花（不是火苗）。主詞只用 He、She、Tina。
(function () {
  POSW = ["likes", "does", "doesnt"]; SUBW = ["i", "im", "you", "he", "she", "shes", "we", "they", "tina"];
  window.PLW = ["lions", "monkeys", "horses", "zebras", "fires"];
  const L = k => window.LINES[k], D = k => L(k).dur, W = (k, i) => L(k).words[i].t0;
  const F = { segs: [], captions: [], hud: [], audio: [], need: {}, duck: [] }; let NOW = 0;
  const seg = (dur, draw, pre) => { const s = { t0: NOW, dur, draw, pre }; F.segs.push(s); NOW += dur; return s; };
  const say = (key, at, o = {}) => { if (!o.nocap) F.captions.push(Object.assign({ key, t0: at }, o)); F.audio.push([`audio/${key.slice(0, 3)}/${key}.mp3`, at, 0]); };
  const sfx = (f, at, db = 0, len) => F.audio.push(len ? [f, at, db, len] : [f, at, db]);
  const need = (n, u) => { F.need[n] = u; };
  [["ken", "ken_cut"], ["shuiling", "shuiling_cut"], ["zunbo", "zunbo_cut"],
   ["snow", "bg_snowland"], ["camp", "campfire_group"], ["snowc", "snowman_cold_cut"], ["snoww", "snowman_warm_cut"], ["snowh", "snowman_hot_cut"],
   ["flame", "flame_cut"], ["sled", "sled_cut"], ["lion", "lion_cut"], ["monkey", "monkey_cut"], ["horse", "horse_cut"], ["zebra", "zebra_cut"]].forEach(([n, f]) => need(n, `assets/${f}.png`));
  const CYAN = "#7ff3e6", GREEN = "#6ee87a", DBLUE = "#1c56c8";
  // 雪橇圖上的位置（以圖片高度為 1 的比例；圖換了要重量）：前面板中心、燈籠中心
  const SLED = { panel: [-0.033, -0.33], lantern: [0.45, -0.76], seat: [-0.12, -0.6] };

  // ---------- 小工具 ----------
  const K = (lt, t, d = 0.35) => clamp((lt - t) / d);
  const talk = (gt, at, key) => gt > at && gt < at + D(key) ? Math.abs(Math.sin(gt * 9)) * 6 : 0;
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
  function glow(cx, cy, r, a, rgb = "255,150,40") { if (a <= 0) return; X.save(); X.globalCompositeOperation = "lighter"; const g = X.createRadialGradient(cx, cy, 5, cx, cy, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(cx - r, cy - r, r * 2, r * 2); X.restore(); }
  function snowman(cx, foot, h, warm = 0, k = 1, hot = 0) {   // warm 0＝發抖、1＝溫暖；hot 1＝太熱融化
    if (k <= 0) return; const hh = h * (0.4 + 0.6 * back(k)), a = clamp(k * 3);
    if (hot > 0) { glow(cx, foot - hh * 0.5, hh * 0.9, 0.5 * hot, "255,90,40"); char("snowh", cx + Math.sin(T * 30) * 4 * hot, foot, hh, { alpha: a * hot }); if (hot >= 1) return; }
    const aa = a * (1 - hot);
    if (warm < 1) { char("snowc", cx + Math.sin(T * 38) * 3 * (1 - warm), foot, hh, { alpha: aa }); if (warm < 0.5 && hot <= 0) puffs(T, cx + hh * 0.2, foot - hh * 0.72, Math.round(cx)); }
    if (warm > 0) { glow(cx, foot - hh * 0.5, hh * 0.9, 0.35 * warm, "255,170,80"); char("snoww", cx, foot, hh, { alpha: aa * warm, sy: 1 + Math.sin(T * 4) * 0.012 * warm }); }
  }
  function flame(cx, cy, h, k = 1, label, lsize = 60) {   // 小火苗（＋紅色名牌）
    if (k <= 0) return; const yy = cy + Math.sin(T * 5 + cx) * 8;
    glow(cx, yy, h * 0.9, 0.45 * clamp(k * 2));
    sprite("flame", cx, yy, h * (0.4 + 0.6 * back(k)) * (1 + Math.sin(T * 9 + cx) * 0.03), Math.sin(T * 4 + cx) * 0.05, clamp(k * 3));
    if (label) tag(cx, yy + h * 0.62, label, k, lsize, 0);
  }
  function flake(x, y, r, a = 1) {   // 藍綠色小雪花（名詞複數的 s）
    if (a <= 0) return; X.save(); X.globalAlpha = a; X.translate(x, y); X.rotate(T * 0.8); X.lineCap = "round";
    for (const [col, lw] of [[NAVY, r * 0.32], [CYAN, r * 0.16]]) { X.strokeStyle = col; X.lineWidth = lw;
      for (let i = 0; i < 6; i++) { X.rotate(Math.PI / 3); X.beginPath(); X.moveTo(0, 0); X.lineTo(0, -r); X.moveTo(0, -r * 0.55); X.lineTo(-r * 0.3, -r * 0.8); X.moveTo(0, -r * 0.55); X.lineTo(r * 0.3, -r * 0.8); X.stroke(); } }
    X.restore();
  }
  function zcard(s, cx, y, k, size = 50, stroke = ORANGE) {   // 中文說明卡
    if (k <= 0) return; const w = tw(s, size, true) + size * 1.6, h = size * 1.9;
    panel(cx - w / 2, y - h / 2, w, h, k, "rgba(20,12,48,0.82)", stroke, 24); txt(s, cx, y + 2, size, "#fff", { zh: true, stroke: false, alpha: clamp(k * 3) });
  }
  function title(num, s, k) {   // 左上角標題
    if (k <= 0) return; panel(70, 60, 110, 110, k, RED, "#fff", 55); txt(num, 125, 118, 70, "#fff", { stroke: false, alpha: clamp(k * 3) });
    txt(s, 215, 116, 62, "#fff", { zh: true, align: "left", alpha: clamp(k * 3), lw: 0.14 });
  }
  function label(s, cx, y, size, color, k) { if (k > 0) txt(s, cx, y, size, color, { alpha: clamp(k * 3), sc: 0.5 + 0.5 * back(k), strokeColor: "#fff", lw: 0.12 }); }
  function check(x, y, r, k, ok = true) {   // 綠勾／紅叉
    if (k <= 0) return; const s = 0.4 + 0.6 * back(k); X.save(); X.globalAlpha = clamp(k * 3); X.translate(x, y); X.scale(s, s); X.lineCap = "round"; X.lineJoin = "round";
    for (const [col, lw] of [["#fff", r * 0.42], [ok ? "#2fb84a" : RED, r * 0.26]]) { X.strokeStyle = col; X.lineWidth = lw; X.beginPath();
      if (ok) { X.moveTo(-r * 0.7, 0); X.lineTo(-r * 0.2, r * 0.5); X.lineTo(r * 0.8, -r * 0.6); } else { X.moveTo(-r * 0.6, -r * 0.6); X.lineTo(r * 0.6, r * 0.6); X.moveTo(r * 0.6, -r * 0.6); X.lineTo(-r * 0.6, r * 0.6); }
      X.stroke(); } X.restore();
  }
  // 一行句子。token：{t, c:'sub'|'verb'|'pl'|'red'|'plain', end, k, endK, glow, x(覆寫中心), a}
  function layout(toks, cx, size) {
    const sp = size * 0.3, ws = toks.map(o => tw(o.t + (o.c === "verb" ? o.end || "" : ""), size));
    const tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1); let x = cx - tot / 2;
    return ws.map(w => { const c = x + w / 2; x += w + sp; return { cx: c, w }; });
  }
  function row(toks, cx, y, size, alpha = 1, pos) {
    pos = pos || layout(toks, cx, size);
    toks.forEach((o, i) => {
      const k = (o.k ?? 1), a = clamp(k * 3) * alpha * (o.a ?? 1); if (a <= 0) return; const x = o.x ?? pos[i].cx, yy = o.y ?? y, sc = 0.5 + 0.5 * back(k);
      if (o.c === "verb") {
        const wb = tw(o.t, size), we = tw(o.end || "", size), x0 = x - (wb + we) / 2, ek = o.endK ?? 1;
        txt(o.t, x0 + wb / 2, yy, size, "#fff", { alpha: a });
        if (o.end && ek > 0) { X.save(); X.shadowColor = "rgba(255,120,40,0.9)"; X.shadowBlur = 30 * clamp(ek * 2);
          txt(o.end, x0 + wb + we / 2, yy, size, RED, { alpha: a * clamp(ek * 3), sc: 0.4 + 0.6 * back(ek), strokeColor: "#fff", lw: 0.1 }); X.restore();
          if (o.fl) flame(x0 + wb + we / 2, yy - size * 0.95, size * 0.75, ek * o.fl); }
      } else if (o.c === "pl") {
        const m = o.t.match(/^(.*?)(s)([^A-Za-z]*)$/), b = m[1], s = m[2], p = m[3], wb = tw(b, size), ws = tw(s, size), wp = tw(p, size), x0 = x - (wb + ws + wp) / 2;
        txt(b, x0 + wb / 2, yy, size, "#fff", { alpha: a }); txt(s, x0 + wb + ws / 2, yy, size, CYAN, { alpha: a, strokeColor: NAVY });
        if (p) txt(p, x0 + wb + ws + wp / 2, yy, size, "#fff", { alpha: a });
        flake(x0 + wb + ws / 2, yy - size * 0.78, size * 0.2, a * (o.fk ?? 1));
      } else {
        if (o.glow > 0) glow(x, yy, size * 1.6, 0.55 * o.glow);
        const col = o.c === "sub" ? BLUE : (o.c === "red" ? RED : (o.col || "#fff"));
        txt(o.t, x, yy, size, col, { alpha: a, sc: o.pop ? sc : undefined, strokeColor: o.c === "red" ? "#fff" : NAVY, lw: o.c === "red" ? 0.1 : 0.16 });
      }
    });
    return pos;
  }
  function animal(n, cx, cy, h, k = 1, bob = 0) { if (k > 0) sprite(n, cx, cy + Math.sin(T * 3 + cx) * bob, h * (0.4 + 0.6 * back(k)), 0, clamp(k * 3)); }
  function sled(cx, foot, h, k = 1, warmK = 0, rider = null) {   // Does 雪橇：先畫雪人（坐在座位上）→ 雪橇 → 面板上的 Does → 燈籠光
    if (k <= 0) return; const im = img("sled"); if (!im || !im.width) return; const w = im.width * h / im.height, a = clamp(k * 3);
    const lx = cx + SLED.lantern[0] * h, ly = foot + SLED.lantern[1] * h;
    glow(lx, ly, h * 0.55, (0.35 + 0.15 * Math.sin(T * 5)) * a, "255,180,70");
    if (rider) snowman(cx + SLED.seat[0] * h, foot + SLED.seat[1] * h + h * 0.62 * 0.42, h * 0.62 * 1.0, rider.warm, rider.k ?? 1);
    X.save(); X.globalAlpha = a; X.drawImage(im, cx - w / 2, foot - h, w, h); X.restore();
    txt("Does", cx + SLED.panel[0] * h, foot + SLED.panel[1] * h, h * 0.2, RED, { alpha: a, strokeColor: "#fff", lw: 0.12 });
    if (warmK > 0) glow(lx, ly, h * 0.3, 0.6 * warmK, "255,210,120");
    return { lx, ly, px: cx + SLED.panel[0] * h, py: foot + SLED.panel[1] * h };
  }
  function puff(x, y, k) {   // 火苗熄掉的一縷白煙
    if (k <= 0 || k >= 1) return; X.save(); X.globalAlpha = (1 - k) * 0.8; X.fillStyle = "#e8ecff";
    for (let i = 0; i < 4; i++) { X.beginPath(); X.arc(x + Math.sin(i * 2 + k * 3) * 18 * k, y - k * 90 - i * 22, 16 + i * 6 * k, 0, Math.PI * 2); X.fill(); } X.restore();
  }

  // ---------- V0：Ken like／Shuiling likes — 為什麼多了 s？ ----------
  {
    const t0 = NOW, a = t0 + 0.6, b = a + D("v00_ken") + 0.7, c = b + D("v00_sl") + 0.8;
    say("v00_ken", a, { who: "Ken" }); say("v00_sl", b, { who: "Ken" }); say("v00_why", c);
    const wLike = W("v00_ken", 3), wLikes = W("v00_sl", 3);
    sfx("sfx/pop.wav", a + wLike, -10); sfx("sfx/tag.wav", b + wLikes, -6); sfx("sfx/ding.wav", c + W("v00_why", 2), -8);
    seg(c - t0 + D("v00_why") + 1.6, lt => {
      const gt = t0 + lt; nightBg(lt, 5);
      const kM = K(gt, b - 0.3), kQ = K(gt, c - 0.2);
      char("ken", 380, 830, 560, { bob: talk(gt, a, "v00_ken") || talk(gt, b, "v00_sl") }); animal("lion", 620, 720, 230, K(gt, a + W("v00_ken", 4)), 4);
      txt("I", 380, 170, 96, BLUE, { alpha: K(gt, a + 0.2) });
      if (kM > 0) { char("shuiling", 1540, 830, 540, { alpha: clamp(kM * 2), flip: true }); animal("monkey", 1290, 720, 230, K(gt, b + W("v00_sl", 4)), 4); txt("She", 1540, 170, 96, BLUE, { alpha: clamp(kM * 3) }); }
      row([{ t: "like", c: "verb", k: K(gt, a + wLike) }], 760, 360, 120);
      row([{ t: "like", c: "verb", end: "s", k: K(gt, b + wLikes), endK: K(gt, b + wLikes + 0.25, 0.4) }], 1160, 360, 120);
      if (kQ > 0) { const p = 1 + Math.sin(gt * 6) * 0.04, sx = 1160 + tw("like", 120) / 2 + 2; X.save(); X.translate(sx, 360); X.scale(p, p); X.strokeStyle = ORANGE; X.lineWidth = 9; X.setLineDash([18, 14]); X.lineDashOffset = -gt * 60;
        X.globalAlpha = clamp(kQ * 3); X.beginPath(); X.arc(0, 4, 70, 0, Math.PI * 2); X.stroke(); X.restore();
        bigText("?", sx + 140, 270, 150, K(gt, c + W("v00_why", 3)), ORANGE, 0.2);
        zcard("為什麼多了一個 s？", 960, 560, K(gt, c + W("v00_why", 3)), 56); }
    });
  }

  // ---------- V1：雪人國度 — he、she、Tina：只有一個人，好冷 ----------
  const SX = [470, 960, 1450], WHO = ["he", "she", "Tina"];
  const trio = (ks, warm = [0, 0, 0], foot = 790, h = 440) => WHO.forEach((w, i) => { snowman(SX[i], foot, h, warm[i], ks[i]); label(w, SX[i], foot - h * 0.3, i < 2 ? 92 : 76, DBLUE, ks[i]); });
  {
    const t0 = NOW, a = t0 + 0.8, b = a + D("v01_land") + 0.6, c = b + D("v01_three") + 0.6;
    say("v01_land", a); say("v01_three", b); say("v01_cold", c);
    sfx("sfx/whoosh.wav", t0, -8); [1, 2, 3].forEach(i => sfx("sfx/pop.wav", b + W("v01_three", i), -8)); sfx("sfx/wind.wav", c, -10, D("v01_cold") + 2);
    seg(c - t0 + D("v01_cold") + 1.8, lt => {
      const gt = t0 + lt, cold = K(gt, c, 0.8); snowBg(lt, 0, cold);
      const out = 1 - K(gt, b - 0.4, 0.3);
      if (out > 0) { X.save(); X.globalAlpha = out; bigText("SNOWMAN LAND", 960, 300, 150, K(lt, 0.3)); zcard("雪人國度", 960, 470, K(lt, 0.7), 64); X.restore(); }
      const ks = [1, 2, 3].map(i => K(gt, b + W("v01_three", i))); trio(ks);
      ["他", "她", "一個名字"].forEach((z, i) => zcard(z, SX[i], 838, K(gt, b + W("v01_three", i + 1) + 0.3), 44, "#8fd0ff"));
      if (cold > 0) { bigText("So cold!", 960, 170, 110, K(gt, c + W("v01_cold", 6)), "#9fdcff");
        zcard("只有一個人 → 好孤單、好冷！", 960, 300, K(gt, c + W("v01_cold", 0) + 0.2), 54, "#8fd0ff"); }
    });
  }

  // ---------- V2：一團小火苗來幫忙 → She likes monkeys ----------
  {
    const t0 = NOW, a = t0 + 0.5;
    say("v02_fire", a); sfx("sfx/whoosh.wav", a + 0.3, -8); sfx("sfx/ding.wav", a + 1.3, -8);
    seg(D("v02_fire") + 1.8, lt => {
      const gt = t0 + lt; snowBg(lt + 30, 0, 1); trio([1, 1, 1]);
      const k = K(gt, a + 0.3, 0.9); if (k > 0) flame(960, lerp(-150, 200, ease(k)), 240, 1, K(gt, a + 1.3) > 0 ? "-s" : null, 70);
      zcard("一團小火苗來幫忙！", 960, 900, K(gt, a + 0.5), 54);
    });
  }
  {
    const t0 = NOW, a = t0 + 0.5; say("v02_warm", a, { x: 1180, maxw: 1300 });
    const wLikes = a + W("v02_warm", 3), fly0 = wLikes - 0.7, hit = wLikes + 0.1;
    sfx("sfx/whoosh.wav", fly0, -8); sfx("sfx/ding.wav", hit, -4); sfx("sfx/tag.wav", a + W("v02_warm", 8), -8);
    seg(a - t0 + D("v02_warm") + 2.0, lt => {
      const gt = t0 + lt, warm = K(gt, hit, 1.0); snowBg(lt + 60, 0.15, 1 - warm);
      snowman(400, 820, 520, warm); label("she", 400, 820 - 520 * 0.3, 104, DBLUE, 1);
      const toks = [{ t: "She", c: "sub" }, { t: "like", c: "verb", end: "s", endK: K(gt, hit, 0.4) }, { t: "monkeys.", c: "pl", k: K(gt, a + W("v02_warm", 4)) }];
      const pos = layout(toks, 1190, 120), sx = pos[1].cx + tw("like", 120) / 2 - tw("likes", 120) / 2 + tw("like", 120) / 2 + tw("s", 120) / 2;
      row(toks, 1190, 330, 120, 1, pos);
      const kf = K(gt, fly0, 0.8);
      if (gt < hit + 0.1) flame(lerp(1550, sx, ease(kf)), lerp(110, 330, ease(kf)), lerp(240, 110, ease(kf)), 1, kf < 0.2 ? "-s" : null);
      else glow(sx, 330, 260 * (1 - warm * 0.5), 0.6 * (1 - warm));
      animal("monkey", 1660, 620, 260, K(gt, a + W("v02_warm", 4)), 4);
      zcard("like 後面貼上小火苗 → likes，變溫暖！", 1080, 560, K(gt, hit + 0.3), 50);
      if (warm > 0.6) bigText("Warm!", 400, 140, 100, K(gt, a + W("v02_warm", 8)), ORANGE);
    });
  }
  {   // 三個雪人都變暖：He likes horses.／Tina likes zebras.
    const t0 = NOW, a = t0 + 0.5, b = a + D("v02_he") + 0.6;
    say("v02_he", a, { who: "Ken" }); say("v02_tina", b, { who: "Ken" });
    sfx("sfx/tag.wav", a + W("v02_he", 1), -6); sfx("sfx/tag.wav", b + W("v02_tina", 1), -6);
    seg(b - t0 + D("v02_tina") + 1.6, lt => {
      const gt = t0 + lt, w0 = K(gt, a + W("v02_he", 1), 0.8), w2 = K(gt, b + W("v02_tina", 1), 0.8); snowBg(lt + 90, 0.15, 1 - (w0 + w2) / 2);
      trio([1, 1, 1], [w0, 1, w2], 890, 360);
      [[0, w0], [2, w2]].forEach(([i, w]) => { if (w > 0 && w < 1) flame(SX[i], lerp(380, 560, w), 120, 1 - w); });
      row([{ t: "She", c: "sub" }, { t: "like", c: "verb", end: "s" }, { t: "monkeys.", c: "pl" }], 860, 140, 80);
      animal("monkey", 1500, 140, 150, 1, 3);
      row([{ t: "He", c: "sub" }, { t: "like", c: "verb", end: "s", endK: K(gt, a + W("v02_he", 1), 0.4) }, { t: "horses.", c: "pl" }], 860, 290, 80, K(gt, a - 0.2));
      animal("horse", 1500, 290, 150, K(gt, a + W("v02_he", 2)), 3);
      row([{ t: "Tina", c: "sub" }, { t: "like", c: "verb", end: "s", endK: K(gt, b + W("v02_tina", 1), 0.4) }, { t: "zebras.", c: "pl" }], 860, 440, 80, K(gt, b - 0.2));
      animal("zebra", 1500, 440, 150, K(gt, b + W("v02_tina", 2)), 3);
    });
  }

  // ---------- V3：I／You／We／They 一大群雪人圍著火堆 — like 不加 s ----------
  {
    const t0 = NOW, a = t0 + 0.7, b = a + D("v03_many") + 0.8; say("v03_many", a); say("v03_no", b);
    const BIG = ["I", "You", "We", "They"];
    sfx("sfx/whoosh.wav", t0, -8); BIG.forEach((x, i) => sfx("sfx/pop.wav", a + W("v03_many", i), -8)); sfx("sfx/beep.wav", b + W("v03_no", 0), -8);
    seg(b - t0 + D("v03_no") + 2.0, lt => {
      const gt = t0 + lt, ph2 = K(gt, b - 0.3); camAt(lt, 0, 20, 1.0, 1.06);
      withCam(() => cover("camp", 0.62)); snowfall(lt, 40, 11);
      X.save(); X.fillStyle = "rgba(20,12,52,0.35)"; X.fillRect(0, 0, 1920, 330); X.restore();
      BIG.forEach((w, i) => label(w, 330 + i * 360, lerp(150, 110, ease(ph2)), lerp(120, 84, ease(ph2)), BLUE, K(gt, a + W("v03_many", i))));
      if (ph2 <= 0) zcard("人很多，互相取暖 → 很溫暖！", 960, 300, K(gt, a + W("v03_many", 4)), 54);
      if (ph2 > 0) {
        const kNo = K(gt, b + W("v03_no", 0));
        if (kNo > 0) { flame(1800, 250, 140, kNo); X.save(); X.globalAlpha = clamp(kNo * 3); X.strokeStyle = RED; X.lineWidth = 18; X.lineCap = "round";
          X.beginPath(); X.arc(1800, 250, 95, 0, Math.PI * 2); X.stroke(); X.beginPath(); X.moveTo(1733, 183); X.lineTo(1867, 317); X.stroke(); X.restore(); }
        row([{ t: "They", c: "sub" }, { t: "like", c: "verb" }, { t: "lions.", c: "pl" }], 900, 240, 96, K(gt, b + W("v03_no", 4)));
        zcard("不用小火苗，like 不加 s", 960, 370, K(gt, b + W("v03_no", 2) + 0.2), 54);
      }
    });
  }

  // ---------- V3b：名詞很多隻 → 雪花 s（不是火苗） ----------
  {
    const t0 = NOW, a = t0 + 0.6; say("v03_snow", a);
    const AN = [["lion", "lions"], ["monkey", "monkeys"], ["horse", "horses"], ["zebra", "zebras"]], AX = [300, 740, 1180, 1620];
    AN.forEach((x, i) => sfx("sfx/pop.wav", a + W("v03_snow", i), -8)); sfx("sfx/ding.wav", a + W("v03_snow", 10), -6);
    seg(D("v03_snow") + 2.2, lt => {
      const gt = t0 + lt; snowBg(lt + 120, 0.42); 
      const kF = K(gt, a + W("v03_snow", 10), 0.5);
      AN.forEach(([n, w], i) => { const k = K(gt, a + W("v03_snow", i));
        animal(n, AX[i] - 40, 430, 220, k, 3); animal(n, AX[i] + 50, 470, 200, k, 3);
        row([{ t: w, c: "pl", k, fk: kF }], AX[i], 680, 88);
        if (kF > 0) { const sx = AX[i] + tw(w, 88) / 2 - tw("s", 88) / 2; glow(sx, 680, 120, 0.4 * (1 - kF) + 0.15, "140,240,255"); } });
      zcard("動物很多隻 → 名詞加 s（藍綠色雪花 s，不是小火苗！）", 960, 210, K(gt, a + W("v03_snow", 6)), 46, CYAN);
    });
  }

  // ---------- V4：Does 雪橇 — She likes horses. → Does she like horses? ----------
  {
    const t0 = NOW, a = t0 + 0.6, b = a + D("v04_ask") + 0.6, c = b + D("v04_one") + 0.8, d = c + D("v04_first") + 0.6, e = d + D("v04_warm") + 0.9;
    say("v04_ask", a); say("v04_one", b); say("v04_first", c); say("v04_warm", d); say("v04_q", e, { who: "Ken" });
    const arrive = b + W("v04_one", 4), fly = c + W("v04_first", 0), wDoes = d + W("v04_warm", 0), wNoS = d + W("v04_warm", 3);
    sfx("sfx/ding.wav", a + W("v04_ask", 4), -8); sfx("sfx/whoosh.wav", arrive - 0.6, -6); sfx("sfx/step.wav", arrive + 0.4, -6);
    sfx("sfx/whoosh.wav", fly, -6); sfx("sfx/tag.wav", fly + 0.8, -6); sfx("sfx/ding.wav", wDoes, -6); sfx("sfx/pop.wav", wNoS + 0.3, -6);
    seg(e - t0 + D("v04_q") + 1.8, lt => {
      const gt = t0 + lt; snowBg(lt + 160, 0.32);
      const kq = K(gt, a + W("v04_ask", 3)), kS = K(gt, arrive - 1.0, 1.2), kFly = K(gt, fly, 0.8), kOff = K(gt, wNoS + 0.2, 0.6), kE = K(gt, e - 0.2);
      // 句子：直述句位置 → 問句位置
      const size = 116, Y = 250;
      const st = layout([{ t: "She" }, { t: "like", c: "verb", end: "s" }, { t: "horses." }], 960, size);
      const qt = layout([{ t: "Does" }, { t: "she" }, { t: "like", c: "verb", end: "s" }, { t: "horses?" }], 960, size);
      const m = ease(kFly), sl = sled(lerp(2300, 700, ease(kS)), 930, 400, kS > 0 ? 1 : 0, K(gt, wDoes, 0.4), { warm: K(gt, arrive + 0.3, 1.0) });
      const tok = [
        { t: m < 0.5 ? "She" : "she", c: "sub", x: lerp(st[0].cx, qt[1].cx, m) },
        { t: "like", c: "verb", end: "s", endK: 1 - kOff, fl: 1 - kOff, x: lerp(st[1].cx, qt[2].cx, m) },
        { t: m < 0.5 ? "horses." : "horses?", c: "pl", x: lerp(st[2].cx, qt[3].cx, m) - tw("s", size) * ease(kOff) }];
      row(tok, 960, Y, size);
      puff(qt[2].cx + tw("like", size) / 2, Y - size * 0.9, K(gt, wNoS + 0.2, 1.2));
      if (kFly > 0 && sl) row([{ t: "Does", c: "red", glow: K(gt, wDoes, 0.5), x: lerp(sl.px, qt[0].cx, m), y: lerp(sl.py, Y, m), k: 1 }], 960, Y, lerp(80, size, m));
      animal("horse", 1620, 620, 260, K(gt, a), 3);
      bigText("?", 1640, 380, 140, kq * (1 - kE), ORANGE, 0.2);
      if (kS <= 0) zcard("要問問題了！", 960, 470, kq, 54);
      else if (gt < c) zcard("只有一個人（he、she、Tina）→ 坐上 Does 雪橇！", 960, 470, K(gt, arrive), 48);
      else if (gt < d) zcard("Does 放在句子最前面", 960, 470, K(gt, fly + 0.6), 52);
      else zcard("Does 已經很溫暖 → like 不加 s", 960, 470, K(gt, wDoes + 0.2), 52);
      if (kE > 0) { char("ken", 1700, 1010, 360, { alpha: clamp(kE * 2), flip: true, bob: talk(gt, e, "v04_q") }); }
    });
  }

  // ---------- V5：回答 Yes, she does.／No, she doesn't. ----------
  {
    const t0 = NOW, a = t0 + 0.8, b = a + D("v05_yes") + 0.9, c = b + D("v05_no") + 0.9;
    say("v05_yes", a, { who: "Zun-Bo" }); say("v05_no", b, { who: "Zun-Bo" }); say("v05_rule", c);
    sfx("sfx/ding.wav", a + W("v05_yes", 2), -6); sfx("sfx/beep.wav", b + W("v05_no", 2), -8); sfx("sfx/tag.wav", c + W("v05_rule", 1), -6); sfx("sfx/tag.wav", c + W("v05_rule", 3), -6);
    seg(c - t0 + D("v05_rule") + 2.0, lt => {
      const gt = t0 + lt; snowBg(lt + 200, 0.4);
      row([{ t: "Does", c: "red", glow: 0.6 }, { t: "she", c: "sub" }, { t: "like", c: "verb" }, { t: "horses?", c: "pl" }], 960, 120, 84, K(lt, 0.1));
      char("shuiling", 190, 1010, 470, { alpha: K(lt, 0.2) }); char("zunbo", 1760, 1010, 400, { flip: true, alpha: K(lt, 0.3), bob: talk(gt, a, "v05_yes") || talk(gt, b, "v05_no") });
      const kY = K(gt, a - 0.2), kN = K(gt, b - 0.2), kR = K(gt, c + W("v05_rule", 1));
      panel(360, 250, 1200, 210, kY, "rgba(20,12,48,0.7)", GREEN, 30);
      if (kY > 0) { row([{ t: "Yes,", col: GREEN }, { t: "she", c: "sub" }, { t: "does.", c: "red", glow: K(gt, a + W("v05_yes", 2), 0.4) }], 900, 355, 88, clamp(kY * 3));
        animal("horse", 1430, 350, 170, kY, 3); check(1430, 250, 50, K(gt, a + W("v05_yes", 2)), true); }
      panel(260, 520, 1400, 300, kN, "rgba(20,12,48,0.7)", RED, 30);
      if (kN > 0) { row([{ t: "No,", col: "#ff8080" }, { t: "she", c: "sub" }, { t: "doesn't.", c: "red", glow: K(gt, b + W("v05_no", 2), 0.4) }], 820, 610, 88, clamp(kN * 3));
        row([{ t: "She", c: "sub" }, { t: "like", c: "verb", end: "s" }, { t: "zebras.", c: "pl" }], 820, 730, 80, K(gt, b + W("v05_no", 3)));
        animal("horse", 1400, 600, 150, kN, 2); check(1400, 600, 60, K(gt, b + W("v05_no", 2)), false); animal("zebra", 1540, 730, 160, K(gt, b + W("v05_no", 5)), 3); }
      if (kR > 0) { zcard("肯定：does", 1250, 455, kR, 40, GREEN); zcard("否定：doesn't（= does not）", 1150, 840, K(gt, c + W("v05_rule", 3)), 40, RED); }
    });
  }

  // ---------- V6：常見錯誤 Does she likes? 兩團火 → 太熱融化 ----------
  {
    const t0 = NOW, a = t0 + 0.6, b = a + D("v06_wrong") + 0.8;
    say("v06_wrong", a); say("v06_one", b);
    const wTwo = a + W("v06_wrong", 4), wHot = a + W("v06_wrong", 6), wFix = b + W("v06_one", 4);
    sfx("sfx/beep.wav", a + W("v06_wrong", 2), -6); sfx("sfx/whoosh.wav", wHot, -6); sfx("sfx/pop.wav", b + W("v06_one", 1), -6); sfx("sfx/ding.wav", wFix + 0.6, -4);
    seg(b - t0 + D("v06_one") + 2.0, lt => {
      const gt = t0 + lt; snowBg(lt + 240, 0.38); title("!", "常見錯誤", K(lt, 0.2));
      const kX = K(gt, a + W("v06_wrong", 2)), hot = K(gt, wHot - 0.2, 0.6) * (1 - K(gt, b + W("v06_one", 1), 0.8)), fixed = K(gt, wFix, 0.5);
      snowman(400, 930, 520, fixed, 1, hot);
      if (hot > 0.5) bigText("Too hot!", 400, 330, 96, K(gt, wHot), RED, -0.08);
      const off = K(gt, b + W("v06_one", 1), 0.6);
      const qx = layout([{ t: "Does" }, { t: "she" }, { t: "like", c: "verb", end: "s" }, { t: "horses?" }], 1180, 104);
      row([{ t: "Does", c: "red", glow: 0.7 }, { t: "she", c: "sub" }, { t: "like", c: "verb", end: "s", endK: 1 - off, fl: 1 - off }, { t: "horses?", c: "pl", x: qx[3].cx - tw("s", 104) * ease(off) }], 1180, 330, 104, K(lt, 0.2), qx);
      puff(qx[2].cx + tw("like", 104) / 2, 330 - 95, K(gt, b + W("v06_one", 1), 1.2));
      if (gt < b) { check(1700, 230, 70, kX, false); if (K(gt, wTwo) > 0) { glow(qx[0].cx, 330, 160, 0.5); zcard("兩團火？太熱了，雪人融化了！", 1180, 560, K(gt, wTwo), 50, RED); } }
      else { zcard("火只要一團：有 Does，like 就不加 s", 1180, 560, K(gt, b + W("v06_one", 1)), 48); check(1700, 230, 70, fixed, true); }
    });
  }

  // ---------- V7：總整理 ----------
  {
    const t0 = NOW, a = t0 + 0.6, b = a + D("v07_sum") + 0.9; say("v07_sum", a, { x: 1180, maxw: 1340 }); say("v07_go", b);
    const w = i => a + W("v07_sum", i);
    sfx("sfx/whoosh.wav", t0, -8); [4, 6, 12, 15].forEach(i => sfx("sfx/tag.wav", w(i), -6)); sfx("sfx/ding.wav", b, -6);
    seg(b - t0 + D("v07_go") + 2.2, lt => {
      const gt = t0 + lt, end = K(gt, b - 0.2); snowBg(lt + 280, 0.3);
      if (end < 1) { X.save(); X.globalAlpha = 1 - end;
        snowman(330, 900, 600, 1, K(lt, 0.2));
        label("he", 330, 640, 72, DBLUE, K(gt, w(0))); label("she", 330, 720, 72, DBLUE, K(gt, w(1))); label("Tina", 330, 800, 60, DBLUE, K(gt, w(2)));
        row([{ t: "He", c: "sub" }, { t: "like", c: "verb", end: "s", endK: K(gt, w(4), 0.4) }, { t: "lions.", c: "pl" }], 1180, 190, 84, K(gt, w(3)));
        row([{ t: "Does", c: "red", glow: K(gt, w(6), 0.5) }, { t: "he", c: "sub" }, { t: "like", c: "verb" }, { t: "lions?", c: "pl" }], 1180, 360, 84, K(gt, w(6)));
        row([{ t: "Yes,", col: GREEN }, { t: "he", c: "sub" }, { t: "does.", c: "red" }], 1180, 520, 84, K(gt, w(10)));
        row([{ t: "No,", col: "#ff8080" }, { t: "he", c: "sub" }, { t: "doesn't.", c: "red" }], 1180, 670, 84, K(gt, w(13)));
        animal("lion", 1720, 360, 200, K(gt, w(5)), 3);
        X.restore(); }
      if (end > 0) { bigText("2 STORIES", 960, 360, 170, end, ORANGE); flame(700, 640, 200, K(gt, b + 0.3)); sled(1180, 800, 300, K(gt, b + 0.5)); }
    });
  }

  F.dur = NOW;
  F.audio.push(["sfx/bgm.mp3", 0, -26, F.dur, "loop", F.duck]);
  window.FILM = F; window.SEG = { dur: F.dur, audio: F.audio };
  window.ready = Promise.all([document.fonts.load('700 40px "Comic Relief"'), ...Object.entries(F.need).map(([n, u]) => load(n, u))]);
})();
