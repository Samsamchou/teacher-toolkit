// 二水小鎮立體地圖引擎。用法見 docs/CONTRACT.md「Map engine API」
import * as THREE from "three";
import { TILES, LANDMARKS, ownable } from "@shared/world.js";
import { key, neighbors, hexToWorld } from "@shared/hex.js";
import { buildTerrain, shared } from "./terrain.js";
import { buildProps } from "./props.js";
import { loadLandmarks, LANDMARK_JOBS } from "./models.js";
import { createOverlay } from "./overlay.js";
import { createAvatar } from "./avatar.js";
import { createEffects } from "./effects.js";
import { createMoment, MOMENT_STYLES } from "./moment.js";
import { createMini } from "./mini.js";
import { createLabels } from "./labels.js";
import { createItemFx } from "./itemfx.js";
import { serverNow } from "../common/clock.js";
import { createControls, MAP_W, MAP_D } from "./controls.js";
import { TOUCH } from "../common/device.js";
import { createGovernor, LEVELS } from "./quality.js";
export { seatColor, seatTextColor } from "./colors.js";

const FOG = "#d9ecef";
function skyTexture() {
  const cv = document.createElement("canvas"); cv.width = 4; cv.height = 256; const c = cv.getContext("2d"), g = c.createLinearGradient(0, 0, 0, 256);
  for (const [p, k] of [[0, "#8fcdea"], [0.4, "#c3e5ee"], [0.72, "#f3efdc"], [1, "#fbe3c4"]]) g.addColorStop(p, k); c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
async function loadFonts() {
  const b = import.meta.env?.BASE_URL ?? "/";
  try { await Promise.all(["400", "700"].map(async (w) => { const f = new FontFace("Comic Relief", `url(${b}fonts/comic-relief-latin-${w}-normal.woff2)`, { weight: w }); document.fonts.add(await f.load()); })); } catch { /* 沒有字型就用系統字 */ }
}

export function createMap(canvas, { quality = "auto", onReady, onProgress } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const scene = new THREE.Scene(); scene.background = skyTexture(); scene.fog = new THREE.Fog(FOG, 60, 150);
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 260);
  const hemi = new THREE.HemisphereLight("#e9f5ff", "#c9a977", 1.9), sun = new THREE.DirectionalLight("#ffedc8", 2.7); scene.add(hemi, sun, sun.target);
  // 太陽在西南方；整張地圖是靜態的，影子只畫一次
  sun.position.set(MAP_W / 2 - 24, 40, MAP_D / 2 + 26); sun.target.position.set(MAP_W / 2, 0, MAP_D / 2); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 27, bottom: -27, near: 8, far: 100 }); sun.shadow.mapSize.set(3072, 2560); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.025; sun.shadow.radius = 2;

  const terrain = buildTerrain(scene), props = buildProps(scene), overlay = createOverlay(scene), avatar = createAvatar(scene), fx = createEffects(scene), moment = createMoment(scene), labels = createLabels(scene), itemFx = createItemFx(scene, serverNow); itemFx.setHomes((uid) => overlay.home(uid));
  const landmarkOf = new Map(); for (const l of LANDMARKS) for (const [q, r] of [[l.q, l.r], ...neighbors(l.q, l.r)]) landmarkOf.set(key(q, r), l);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // 減少動態：不搖頭、不放煙火
  const clicks = new Set(), hovers = new Set(), ctxCbs = new Set(), V = new THREE.Vector3(); let lostOnce = false, hoverKey = "", pendingHover = null, dirty = 10, W = 1, H = 1, level = LEVELS[0], lost = false, disposed = false, paused = false, raf = 0, last = 0, time = 0, me = null, players = new Map(), placed = false, idleT = 0;
  const wake = (n = 3) => { dirty = Math.max(dirty, n); };
  // 鏡頭推近一下再回到原位（學生中途自己動了鏡頭就不拉回去）
  let pushT = 0, pushFrom = null, pushTo = null;
  function camPush(q, r, dist, hold) { if (controls.dragging) return; const g = controls.goal; pushFrom ??= { x: g.x, z: g.z, d: g.d }; const [x, z] = hexToWorld(q, r); controls.goTo(x, z, Math.min(g.d, dist), 5); pushTo = { x: g.x, z: g.z, d: g.d }; pushT = hold; }
  function camTick(dt) { if (pushT <= 0) return; pushT -= dt; if (pushT > 0) return; const g = controls.goal; if (pushFrom && g.x === pushTo.x && g.z === pushTo.z && g.d === pushTo.d) controls.goTo(pushFrom.x, pushFrom.z, pushFrom.d, 3); pushFrom = null; }
  const rich = (style) => MOMENT_STYLES.includes(style) && !calm && level.animate; // 加強效果只在電腦夠快時播
  const info = (q, r) => { const t = TILES.get(key(q, r)); return { q, r, type: t.type, ownable: ownable(q, r), landmark: landmarkOf.get(key(q, r)) ?? null, ...overlay.info(q, r) }; };
  const controls = createControls(canvas, camera, {
    wake, click(x, y) { const h = controls.pick(x, y); if (!h) return; const i = info(h[0], h[1]); clicks.forEach((f) => f(h[0], h[1], i)); wake(); },
    hover(x, y) { (pendingHover ??= [0, 0])[0] = x; pendingHover[1] = y; hoverNow = true; wake(); },
  });
  let miniWas = false; // 小遊戲進行中：道具圖示、座號旗、座號牌都收起來
  const mini = createMini({ scene, camera, canvas, controls, avatar, fx, wake,
    // 鏡頭和那一格之間的樹先收起來；影子是預先畫好的，收和放都要重畫一次
    clearView(ax, az, bx, bz, r) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, undo = props.clear((x, z) => { const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t) < r; }); if (level.shadows) renderer.shadowMap.needsUpdate = true; return () => { undo(); if (level.shadows) renderer.shadowMap.needsUpdate = true; wake(4); }; } });
  let hoverNow = false, farView = false; const showDetails = () => { for (const m of props.details) m.visible = !farView; props.setSimple(farView); }; // 拉遠時收起小草、改用簡化的樹
  function doHover() { // 每個畫面最多算一次
    hoverNow = false; const h = pendingHover[0] < 0 ? null : controls.pick(pendingHover[0], pendingHover[1]), k = h ? key(h[0], h[1]) : ""; if (k === hoverKey) return; hoverKey = k;
    if (!h) { overlay.hover(null); canvas.style.cursor = ""; hovers.forEach((f) => f(null, null, null)); return; }
    const i = info(h[0], h[1]); overlay.hover(h[0], h[1], i.ownable); canvas.style.cursor = i.ownable || i.landmark ? "pointer" : ""; hovers.forEach((f) => f(h[0], h[1], i));
  }
  // ── 畫質 ──
  const gov = createGovernor((l) => {
    const sh = level.shadows !== l.shadows; level = l; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, l.ratio)); sun.castShadow = l.shadows; 
    if (l.shadows) renderer.shadowMap.needsUpdate = true; if (sh) scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); hemi.intensity = l.shadows ? 1.9 : 2.1; api?.resize(); wake(6);
  }, { auto: quality === "auto", level: quality === "low" ? 2 : 0, start: TOUCH ? 1 : 0 });
  // ── 主迴圈 ──
  const ms = new Float32Array(60); let mi = 0, mc = 0, cont = false; const stats = { fps: 0, avgMs: 0, drawCalls: 0, triangles: 0, quality: "high", renderer: "" };
  function frame(now) {
    raf = requestAnimationFrame(frame); const raw = now - last; last = now; if (cont) gov.frame(raw, now); if (raw > 400) cont = false; const dt = Math.min(raw, 150) / 1000; if (cont) { ms[mi] = raw; mi = (mi + 1) % 60; if (mc < 60) mc++; } // 只算連續畫面
    if (hoverNow) doHover();
    const anim = level.animate, moved = controls.update(dt, fx.camShake), acting = avatar.moving || avatar.acting || fx.active || itemFx.flowing || moment.active || mini.active || pushT > 0; time += dt; if (anim || acting) shared.uTime.value = time; shared.uYaw.value = controls.cur.yaw; shared.uTilt.value = controls.pitch * 0.7; shared.uFar.value = Math.min(2.1, Math.max(1, controls.cur.d / 24));
    if (!anim && !moved && !acting && dirty <= 0 && (idleT += dt) < 0.25) { cont = false; return; } idleT = 0; if (dirty > 0) dirty--; // 低畫質靜止時每秒只畫 4 次
    if (anim) props.train.update(dt); if (!mini.active) avatar.faceCamera(controls.cur.yaw); avatar.update(dt, anim); overlay.update(dt, time, anim); fx.update(dt); moment.update(dt); mini.update(dt); camTick(dt); itemFx.update(dt); shared.uFlag.value = Math.max(1, (39 * controls.cur.d) / H); if (mini.active !== miniWas) { miniWas = mini.active; itemFx.setHidden(miniWas); overlay.hideFlags(miniWas); } if (overlay.setDistance(mini.active ? 99 : controls.cur.d)) wake(1); /* 小遊戲鏡頭很近：先收起每塊地的座號牌 */ if (labels.update(camera, W, H, dt, controls.cur.d, avoidRects())) wake(1);
    const d = controls.cur.d, near = level.details && d < (farView ? 27 : 31); if (near === farView) { farView = !near; showDetails(); } scene.fog.near = d * 1.05 + 8; scene.fog.far = d * 2.1 + 55;
    renderer.info.reset(); renderer.render(scene, camera); cont = true;
  }
  const run = () => { if (!raf && !disposed && !lost && !paused && !document.hidden) { last = performance.now(); cont = false; gov.rest(800); raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const onVis = () => (document.hidden ? stop() : (wake(5), run())); document.addEventListener("visibilitychange", onVis);
  // 顯示晶片重設：停住 → 恢復後重畫影子
  const onLost = (e) => { e.preventDefault(); lost = lostOnce = true; stop(); ctxCbs.forEach((f) => f(false)); };
  const onBack = () => { lost = false; renderer.shadowMap.needsUpdate = true; wake(10); run(); ctxCbs.forEach((f) => f(true)); };
  canvas.addEventListener("webglcontextlost", onLost); canvas.addEventListener("webglcontextrestored", onBack);
  const ro = new ResizeObserver(() => api.resize()); ro.observe(canvas);

  // 標籤要避開的地方：旗子、畫面上的 HUD（由 setSafeAreas 提供，螢幕座標）
  let safeAreas = null, safeRects = [], safeAt = -1e9; const FV = new THREE.Vector3();
  function avoidRects() {
    const out = [], k = (2 * Math.tan((camera.fov * Math.PI) / 360)) / H;
    for (const [x, y, z, w, h] of overlay.flagSpots()) {
      FV.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const d = -FV.z; if (d <= 1) continue; FV.applyMatrix4(camera.projectionMatrix);
      const pw = w / (k * d), ph = h / (k * d), sx = (FV.x * 0.5 + 0.5) * W, sy = (0.5 - FV.y * 0.5) * H; out.push([sx - pw / 2, sy - ph / 2, pw, ph]);
    }
    // HUD 位置每 0.5 秒才重新量一次（量版面很花時間，不要每個畫面都量）
    if (safeAreas && performance.now() - safeAt > 500) { safeAt = performance.now(); const c = canvas.getBoundingClientRect(); safeRects = safeAreas().filter((r) => r && r.width).map((r) => [r.left - c.left, r.top - c.top, r.width, r.height]); }
    for (const r of safeRects) out.push(r);
    return out;
  }
  // 第一次知道自己的家：角色站到家
  function placeMe() { if (placed || !me) return; const p = players.get(me); if (!p) return; const h = overlay.home(me) ?? (p.home ? [p.home.q, p.home.r] : null); if (!h) return; placed = true; avatar.put(h[0], h[1]); }
  const api = {
    setMe(uid) { if (uid !== me) placed = false; me = uid; overlay.setMe(uid); placeMe(); wake(); },
    setTiles(m) { overlay.setTiles(m); itemFx.setTiles(m); placeMe(); wake(); },
    setPlayers(m) { players = m ?? new Map(); overlay.setPlayers(players); itemFx.setPlayers(players); const p = players.get(me); if (p) avatar.setHat(p.hat); if (p?.avatar && !avatar.id) avatar.set(p.avatar).then(() => wake()); placeMe(); wake(); },
    setSelected(q, r) { overlay.select(q, r); wake(); },
    setAvatar(id) { return avatar.set(id).then(() => wake()); }, setHat(id) { avatar.setHat(id); wake(); },
    /** 走到格子；opts.onArrive 到達時呼叫。不能走的格子傳回 false */
    moveAvatarTo(q, r, { onArrive, instant = false } = {}) { wake(); if (instant) { avatar.put(q, r); onArrive?.(); return true; } return avatar.moveTo(q, r, onArrive); },
    focus(q, r, { instant = false, distance } = {}) { controls.focus(q, r, instant, distance); },
    onTileClick(f) { clicks.add(f); return () => clicks.delete(f); }, onTileHover(f) { hovers.add(f); return () => hovers.delete(f); },
    /** opts.big＝佔領成功的完整慶祝（插旗＋煙火，約 3 秒）；opts.color 可指定顏色（資料還沒同步時用）；opts.style＝"a"｜"b" 加強版（格子彈起、鏡頭推近） */
    playCapture(q, r, { big = false, color, style } = {}) {
      const c = color ?? overlay.colorAt(q, r);
      if (rich(style)) { moment.capture(q, r, c, style); if (big) camPush(q, r, 11.5, 1.3); }
      big ? fx.celebrate(q, r, c, calm || !level.animate) : fx.capture(q, r, c); wake();
    },
    /** 自己的角色歡呼（答對）／搖頭（答錯）。走路中會等走到再做 */
    playCheer({ big = false } = {}) { avatar.cheer({ big, calm }); wake(); }, /** 開閘：水從佔領的格子流到旁邊的空地 {q,r} → {q,r} */
    playFlow(a, b, color) { if (!calm) itemFx.flow(a, b); fx.capture(b.q, b.r, color ?? "#58c4ee", calm ? 0 : 0.85); wake(); },
    /** 火車票的目標 {q,r,until}；選地模式的亮格 [[q,r],…]（null＝結束） */
    setPass(p) { itemFx.setPass(p); wake(); }, setPick(list) { itemFx.setPick(list); wake(); },
    playShake() { if (!calm) { avatar.shake(); wake(); } }, stopEffects() { fx.stop(); moment.stop(); itemFx.stop(); avatar.stopAct(); wake(); },
    /** ratio＝剩下的體力比例（hp / maxHp，0–1）；opts.style＝"a" 水球從自己的地飛過去｜"b" 天上的光束，打到才震動、扣血、出現裂痕 */
    playHit(q, r, ratio, { style } = {}) {
      if (!rich(style)) { fx.hit(q, r, ratio); return wake(); }
      const from = neighbors(q, r).find(([a, b]) => TILES.has(key(a, b)) && overlay.info(a, b).owner === me) ?? null;
      moment.attack(q, r, from, style, 1 - (Number.isFinite(ratio) ? ratio : 1), () => { fx.hit(q, r, ratio); wake(); }); camPush(q, r, 12.5, 1.25); wake();
    },
    /** 二水怪獸小遊戲（見 mini.js）：傳回 Promise<是否開始>；skipMini＝馬上收起來 */
    startMini(o) { wake(6); return mini.start({ ...o, simple: calm || !level.animate }); }, skipMini() { mini.skip(); wake(); }, /** kind＝"down"｜"up"：Attack! 按鈕或空白鍵 */ miniInput(kind) { mini.input(kind); }, /** 每一格讀的即時數值（按鈕光圈、蓄力條、愛心位置） */ miniInfo: () => mini.info(), get miniActive() { return mini.active; },
    getStats() { let s = 0; for (let i = 0; i < mc; i++) s += ms[i]; stats.avgMs = mc ? +(s / mc).toFixed(2) : 0; stats.fps = mc ? Math.round((1000 * mc) / s) : 0; stats.drawCalls = renderer.info.render.calls; stats.triangles = renderer.info.render.triangles; stats.quality = level.name; return { ...stats }; },
    setQuality(q) { gov.set(q); },
    resize() { const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height; if (!w || !h) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = camera.aspect < 1.2 ? 46 : 34; camera.updateProjectionMatrix(); controls.size(w, h); wake(); },
    dispose() { disposed = true; stop(); ro.disconnect(); controls.dispose(); document.removeEventListener("visibilitychange", onVis); canvas.removeEventListener("webglcontextlost", onLost); canvas.removeEventListener("webglcontextrestored", onBack); if (!lostOnce) scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.uniforms?.uTex?.value?.dispose?.(); m.dispose(); } }); scene.background.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); clicks.clear(); hovers.clear(); },
    // ── 契約以外的小工具 ──
    zoomIn() { controls.zoom(0.75); }, zoomOut() { controls.zoom(1.33); }, resetView() { controls.home(); }, setHints(v) { overlay.setHints(v); wake(); },
    /** fn() 傳回 DOMRect 陣列（HUD 面板），地名標籤會避開 */ setSafeAreas(fn) { safeAreas = fn; wake(); }, setControlsEnabled(v) { controls.setEnabled(v); },
    setPaused(v) { paused = v; v ? stop() : (wake(5), run()); }, onContext(f) { ctxCbs.add(f); return () => ctxCbs.delete(f); }, tileInfo: info, screenOf: (q, r) => controls.project(q, r, V),
    getAvatarTile: () => avatar.tile, debug: { renderer, scene, camera, controls, avatar, labels, gov, terrain, sun, fx, itemFx, moment, mini },
  };
  { const gl = renderer.getContext(), e = gl.getExtension("WEBGL_debug_renderer_info"); stats.renderer = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); }
  if (calm) Object.assign(controls.cur, controls.goal);
  gov.set(quality); api.resize(); renderer.shadowMap.needsUpdate = true; run();

  let done = 0; const step = () => { done++; onProgress?.(Math.min(1, done / (LANDMARK_JOBS + 1))); };
  loadFonts().then(() => { if (disposed) return; labels.redraw(); overlay.redrawText(); step(); wake(); });
  loadLandmarks(scene, () => { step(); gov.rest(1500); wake(); }, (tops) => { if (disposed) return; for (const [id, y] of tops) labels.setTop(id, y); if (level.shadows) renderer.shadowMap.needsUpdate = true; wake(10); }).then(({ tops, groups }) => { if (disposed) return; for (const [id, y] of tops) labels.setTop(id, y); api.debug.landmarks = groups; if (level.shadows) renderer.shadowMap.needsUpdate = true; gov.rest(2000); wake(10); onProgress?.(1); onReady?.(api); });
  return api;
}
