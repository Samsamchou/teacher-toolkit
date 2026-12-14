// 二水怪獸小遊戲 v2（規格 rdq/RDQ-spec-minigame-v2-shooting-20261214.md）：佔領或升級的那一刻，怪獸從格子冒出來，
// 角色轉身朝牠發射 8 種「不用武器」的攻擊（泡泡、光束、棒球、籃球、星星、水柱、火焰、強風），把牠頭上的愛心打完。
// 三種操作：button＝按 Attack! 就發射（墨水史萊姆）、block＝牠丟齒輪過來，飛到身前的光圈時按下把它打回去（齒輪小妖）、aim＝牠會動，點到牠才打得中（稻田蛙）。魔王三種各一段。
// 一定打得完：時間到會自動把剩下的打完。會心一擊（Critical）一次扣 2 顆。最後一擊慢動作＋煙火。鏡頭由這裡接手，拉到很近。
import * as THREE from "three";
import { loadGlb, simplify, fit } from "./models.js";
import { hexToWorld } from "@shared/hex.js";
import { standAt } from "./terrain.js";

/** h＝站在格子上的高度（角色約 1.1）；hp＝愛心數 */
export const MONSTERS = {
  ink_slime: { mode: "button", h: 0.95, hp: 6 }, gear_gremlin: { mode: "block", h: 1.2, hp: 6 }, paddy_frog: { mode: "aim", h: 0.95, hp: 6 },
  boss_dragon: { mode: "combo", h: 1.9, hp: 10 }, boss_serpent: { mode: "combo", h: 1.9, hp: 10 },
};
// 8 種攻擊輪流出場：dur＝飛多久、arc＝拋物線高度
export const ATTACKS = [
  { id: "bubble", word: "POP!", color: "#bfe9ff", dur: 0.5, arc: 0.35 }, { id: "beam", word: "Zap!", color: "#ffe27a", dur: 0.24, arc: 0 },
  { id: "baseball", word: "Strike!", color: "#ffffff", dur: 0.3, arc: 0.22 }, { id: "basketball", word: "Swish!", color: "#f08a2c", dur: 0.52, arc: 0.85 },
  { id: "star", word: "Twinkle!", color: "#ffd23f", dur: 0.4, arc: 0.3 }, { id: "water", word: "Splash!", color: "#58c4ee", dur: 0.36, arc: 0.15 },
  { id: "fire", word: "Fwoosh!", color: "#ff7a2e", dur: 0.38, arc: 0.1 }, { id: "wind", word: "Whoosh!", color: "#d8fff0", dur: 0.44, arc: 0 },
];
export const MINI_VIEWS = ["a", "b"]; // a＝貼近那一格（從旁邊看兩個人對打）、b＝第一人稱近景（鏡頭在角色肩膀後面）
const READY = 1.6, FIN = 1.5, BACK = 0.45, PULSE_S = 1.0, COOL = 0.3;
// 擋回去：齒輪飛行進度 u（1＝到光圈）。CATCH 之間按下＝打回去，SWEET 之間＝會心一擊，超過 BONK 還沒按＝打到角色（只晃一下，不扣東西）
const CATCH = [0.8, 1.05], SWEET = [0.92, 1.0], BONK = 1.14;
const back = (k) => { const c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const ease = (k) => k * k * (3 - 2 * k);
const mat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

export function createMini({ scene, camera, canvas, controls, avatar, fx, wake, clearView }) {
  const cache = new Map(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const holder = new THREE.Group(), body = new THREE.Group(); holder.visible = false; holder.add(body); scene.add(holder);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: "varying vec2 v; void main(){ v = position.xz / .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 v; void main(){ gl_FragColor = vec4(.16, .12, .05, .42 * smoothstep(1., .2, length(v))); }" }));
  blob.position.y = 0.04; blob.renderOrder = 4; holder.add(blob);
  // 飛出去的攻擊：3 組輪流用；每組有 6 顆球、1 顆星、3 個風圈、1 道光束，依種類顯示
  const sph = new THREE.IcosahedronGeometry(1, 2), oct = new THREE.OctahedronGeometry(1, 0), tor = new THREE.TorusGeometry(1, 0.16, 6, 20), cyl = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2);
  const shots = Array.from({ length: 3 }, () => {
    const grp = new THREE.Group(), balls = Array.from({ length: 6 }, () => new THREE.Mesh(sph, mat("#fff"))), star = new THREE.Mesh(oct, mat("#ffd23f")), rings = Array.from({ length: 3 }, () => new THREE.Mesh(tor, mat("#d8fff0", 0.8))), beam = new THREE.Mesh(cyl, mat("#ffe27a", 0.9));
    beam.material.side = THREE.DoubleSide; beam.material.blending = THREE.AdditiveBlending; grp.add(...balls, star, ...rings, beam); grp.visible = false; grp.renderOrder = 8; scene.add(grp);
    return { grp, balls, star, rings, beam, on: false, from: new THREE.Vector3(), to: new THREE.Vector3() };
  });

  // 擋回去用的齒輪和角色身前的光圈
  const gear = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.08, 6, 10), new THREE.MeshLambertMaterial({ color: "#eef3f7", emissive: "#6a7a88" })); gear.visible = false; scene.add(gear);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 28), mat("#ffd23f", 0.9)); hoop.visible = false; hoop.renderOrder = 7; scene.add(hoop);
  const gFrom = new THREE.Vector3(), gTo = new THREE.Vector3();

  let g = null;
  async function model(id) {
    if (!cache.has(id)) cache.set(id, loadGlb(`mon_${id}`).then((gltf) => { const n = fit(simplify(gltf.scene, { lift: 0.14 }), 1); n.scale.setScalar(MONSTERS[id].h / n.userData.height); n.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); return n; }));
    try { return await cache.get(id); } catch (e) { cache.delete(id); throw e; }
  }
  /** 世界座標 → 視窗上的位置（像素） */
  function screen(v, out) { const rc = canvas.getBoundingClientRect(); out.copy(v).project(camera); return [rc.left + (out.x * 0.5 + 0.5) * rc.width, rc.top + (0.5 - out.y * 0.5) * rc.height]; }
  const headAt = () => screen(V.set(holder.position.x, holder.position.y + body.position.y + g.def.h * g.size * 1.12, holder.position.z), V2);
  const emit = () => g?.onState?.({ phase: g.phase, monster: g.monster, boss: !!g.boss, mode: g.mode, hp: Math.max(0, g.hp), max: g.max, left: Math.max(0, g.left), limit: g.limit, crits: g.crits, shots: g.fired, head: headAt() });
  function overMonster(cx, cy) { const p = holder.position, h = g.def.h * g.size, [mx, my] = screen(V.set(p.x, p.y + body.position.y + h * 0.5, p.z), V2), [, ty] = screen(V.set(p.x, p.y + body.position.y + h, p.z), V2); return Math.hypot(cx - mx, cy - my) <= Math.max(46, Math.abs(my - ty) * 1.15); }
  const modeNow = () => (g.def.mode !== "combo" ? g.def.mode : g.hp > g.max * 0.66 ? "button" : g.hp > g.max * 0.33 ? "block" : "aim");

  /** 發射一擊。target＝要打的世界座標（沒給＝怪獸現在的位置）；miss＝一定打不中 */
  function fire(dmg, crit, miss = false, target = null) {
    const s = shots.find((x) => !x.on); if (!s) return false;
    const a = avatar.root.position, k = ATTACKS[g.fired % ATTACKS.length]; g.fired++;
    s.on = true; s.t = 0; s.k = k; s.dmg = dmg; s.crit = crit; s.miss = miss; s.follow = !target; s.from.set(a.x + g.aim.x * 0.3, a.y + 0.78, a.z + g.aim.z * 0.3);
    if (target) s.to.copy(target); if (!miss) g.pend += dmg; s.grp.visible = true; avatar.cheer({ calm: true }); wake(); return true;
  }
  function land(s) {
    const p = holder.position, [x, y] = screen(V.set(s.to.x, s.to.y + 0.35, s.to.z), V2);
    if (s.miss) { g.onHit?.({ x, y, word: "Miss!", kind: s.k.id, ok: false }); return; }
    g.pend -= s.dmg; g.hp -= s.dmg; g.squash = 1; g.kick = 1; if (s.crit) { g.crits++; g.shake = 0.16; }
    if (!g.simple) fx.pop(g.q, g.r, s.k.color, { dx: p.x - g.x, dz: p.z - g.z, up: p.y - g.y + g.def.h * g.size * 0.55, size: 0.5, amt: 0.4 });
    g.onHit?.({ x, y, word: s.k.word, kind: s.k.id, ok: true, crit: s.crit, last: g.hp <= 0 });
    if (g.hp <= 0) { if (g.phase !== "fin" && g.phase !== "back") finale(); } else { const m = modeNow(); if (m !== g.mode) setMode(m); emit(); }
  }
  function setMode(m) { g.mode = m; g.cd = 0.25; g.mt = 0; g.gear = null; g.gt = 0.5; gear.visible = false; }
  function throwGear(demo) { const p = holder.position; g.gear = { t: 0, dur: demo ? 1.15 : Math.max(0.62, 1.2 - g.thrown * 0.08), demo }; if (!demo) g.thrown++; gFrom.set(p.x - g.aim.x * 0.6, p.y + g.def.h * g.size * 0.45, p.z - g.aim.z * 0.6); /* 從牠靠主角這一側的手邊丟出來，不蓋住牠的臉 */ gear.visible = true; }
  const gearU = () => (g?.gear ? g.gear.t / g.gear.dur : -1);
  function finale() {
    g.phase = "fin"; g.ft = 0; g.slow = g.simple ? 0 : 0.85; g.shake = g.boss ? 0.3 : 0.12; g.gear = null; gear.visible = false; emit();
    if (!g.simple) for (let i = 0; i < (g.boss ? 5 : 3); i++) fx.pop(g.q, g.r, ["#ffd23f", "#ff7aa2", "#7fd8ff", "#9be564", "#ffffff"][i], { dx: holder.position.x - g.x + (i - (g.boss ? 2 : 1)) * 1.25, dz: holder.position.z - g.z - 0.6, up: g.def.h * g.size + 0.9 + (i % 2) * 0.5, wait: 0.1 + i * 0.16, size: 0.55, amt: 0.6 }); // 煙火放在怪獸頭頂上方和兩旁的天空，不蓋住牠
  }
  // 按下／放開（Attack! 按鈕、空白鍵、點畫面）
  function down(cx, cy) {
    if (!g || g.phase !== "play") return;
    if (g.mode === "button") {
      if (g.cd > 0 || g.hp - g.pend <= 0) return; const crit = 0.5 + 0.5 * Math.sin((g.t / PULSE_S) * Math.PI * 2) > 0.78;
      if (fire(crit ? 2 : 1, crit)) g.cd = COOL;
    } else if (g.mode === "block") {
      if (g.cd > 0 || !g.gear || g.gear.demo) return; const u = gearU();
      if (u < CATCH[0]) { g.cd = 0.4; const [x, y] = screen(gTo, V2); g.onHit?.({ x, y, word: "太早！", kind: "miss", ok: false }); return; } // 揮空
      const crit = u >= SWEET[0] && u <= SWEET[1]; g.gear = null; gear.visible = false; g.gt = 0.45; g.flash = 1; g.cd = 0.15; fire(crit ? 2 : 1, crit);
    }
    else {
      if (g.cd > 0 || g.hp - g.pend <= 0) return; g.cd = 0.35;
      if (cx == null) { const hit = Math.abs(g.lat) < 0.22; fire(1, false, !hit, hit ? null : new THREE.Vector3(g.mx, g.y + 0.3, g.mz)); return; } // 用鍵盤：朝正前方打，牠剛好在中間才打得中
      if (overMonster(cx, cy)) return void fire(g.hopY > 0.32 ? 2 : 1, g.hopY > 0.32);
      const rc = canvas.getBoundingClientRect(); ndc.set(((cx - rc.left) / rc.width) * 2 - 1, 1 - ((cy - rc.top) / rc.height) * 2); ray.setFromCamera(ndc, camera);
      const o = ray.ray.origin, d = ray.ray.direction, t = d.y < -0.01 ? Math.min(8, (g.y + 0.3 - o.y) / d.y) : 6; fire(1, false, true, new THREE.Vector3(o.x + d.x * t, g.y + 0.3, o.z + d.z * t));
    }
  }
  function cleanup() {
    const o = g; g = null; holder.visible = gear.visible = hoop.visible = false; for (const s of shots) { s.on = false; s.grp.visible = false; } if (o?.node) body.remove(o.node);
    canvas.removeEventListener("pointerdown", onDown, true);
    if (!o) return; o.unclear?.(); avatar.root.scale.setScalar(1); controls.setEnabled(true); avatar.put(o.q, o.r); const c = controls.goal; controls.goTo(c.x, c.z, c.d, 4); wake(8);
  }
  function onDown(e) { if (!g || e.button !== 0) return; e.preventDefault(); e.stopPropagation(); down(e.clientX, e.clientY); }

  const api = {
    get active() { return !!g; },
    get state() { return g ? { phase: g.phase, mode: g.mode, hp: g.hp, max: g.max, left: g.left, crits: g.crits, shots: g.fired } : null; },
    /** 給畫面每一格讀的即時數值：pulse＝按鈕光圈的亮度 0–1（button）、gearU＝齒輪飛到哪（block，-1＝沒有齒輪）、inZone＝現在按下打得回去、sweet＝現在按下是會心一擊、hopY＝牠跳多高（aim） */
    info() { if (!g) return null; const u = g.gear && !g.gear.demo ? gearU() : -1; return { mode: g.mode, phase: g.phase, pulse: 0.5 + 0.5 * Math.sin((g.t / PULSE_S) * Math.PI * 2), gearU: u, inZone: u >= CATCH[0] && u <= CATCH[1], sweet: u >= SWEET[0] && u <= SWEET[1], ready: g.cd <= 0, hopY: g.hopY, lat: g.lat, head: headAt(), where: api.where() }; },
    /** 怪獸現在在視窗上的位置 [x, y]（自動測試、畫面定位用） */
    where() { const p = holder.position; return g ? screen(V.set(p.x, p.y + body.position.y + g.def.h * g.size * 0.5, p.z), V2) : null; },
    /** 開始一場。傳回 false＝模型下載失敗。o＝{ monster, boss, q, r, limitMs, view:"a"|"b", simple, onState, onHit, onEnd({won, crits, shots, ms}) } */
    async start(o) {
      if (g) cleanup();
      const def = MONSTERS[o.monster]; if (!def) return false;
      let node; try { node = await model(o.monster); } catch (e) { console.warn("[mini] 怪獸載入失敗", o.monster, e?.message); return false; }
      if (g) cleanup();
      const [x, z] = hexToWorld(o.q, o.r), y = standAt(o.q, o.r), view = o.view === "b" ? "b" : "a", size = view === "b" && !o.boss ? 1.15 : 1;
      // a：角色在左、怪獸在右，鏡頭在南邊近處；b：斜角構圖（規格 rdq/RDQ-spec-minigame-diagonal-view-20261215.md）——角色在畫面左下（背後斜側、半身）、怪獸在右上，兩個不重疊，攻擊由左往右飛
      const A = view === "a" ? [x - 0.55, z + 0.12] : [x - 0.85, z + 1.05], M = view === "a" ? [x + 0.42, z - 0.08] : [x + 0.75, z - 0.4];
      const big = o.boss ? 1.35 : 1, camTo = view === "a" ? new THREE.Vector3(x, y + 1.55 * big, z + 3.5 * big) : new THREE.Vector3(x - 0.4, y + 1.55 * big, z + 2.95 * big), lookTo = view === "a" ? new THREE.Vector3(x - 0.05, y + 0.86 * big, z) : new THREE.Vector3(x - 0.15, y + 0.82 * big, z - 0.1);
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      g = { ...o, def, node, x, y, z, view, size, ax: A[0], az: A[1], mx: M[0], mz: M[1], aim: new THREE.Vector3(M[0] - A[0], 0, M[1] - A[1]).normalize(), side: view === "a" ? [0, 1] : [1, 0],
        max: def.hp, hp: def.hp, pend: 0, crits: 0, fired: 0, limit: o.limitMs / 1000, left: o.limitMs / 1000, phase: "ready", t: 0, tick: 0, squash: 0, kick: 0, shake: 0, slow: 0, cd: 0, mt: 0, gear: null, gt: 0.5, thrown: 0, flash: 0, demo: false, lat: 0, hopY: 0, auto: 0, began: performance.now(),
        camFrom: camera.position.clone(), lookFrom: camera.position.clone().addScaledVector(fwd, 12), camTo, lookTo, camT: 0 };
      g.unclear = clearView?.(camTo.x, camTo.z, x, z - 0.6, view === "b" ? 2.1 : 1.55); g.mode = modeNow(); body.add(node); body.rotation.set(0, 0, 0); holder.position.set(g.mx, y, g.mz); holder.visible = true; blob.scale.setScalar(def.h * size * 0.9);
      controls.setEnabled(false); avatar.put(o.q, o.r); avatar.root.position.set(g.ax, y, g.az); avatar.root.scale.setScalar(view === "b" ? 0.85 : 1); avatar.face(Math.atan2(g.aim.x, g.aim.z));
      { const d = view === "b" ? 0.62 : 0.55; gTo.set(g.ax + g.aim.x * d, y + 0.8, g.az + g.aim.z * d); } /* b：光圈在角色和怪獸中間的空地上 */ hoop.position.copy(gTo); hoop.lookAt(g.mx, y + 0.8, g.mz);
      canvas.addEventListener("pointerdown", onDown, true);
      emit(); wake(8); return true;
    },
    /** 按鈕、鍵盤：按下／放開 */
    input(kind) { if (kind === "down") down(null, null); wake(); },
    skip() { cleanup(); }, stop() { cleanup(); },
    update(real) {
      if (!g) return;
      const dt = g.slow > 0 ? real * 0.28 : real; g.slow = Math.max(0, g.slow - real); g.t += dt; g.cd = Math.max(0, g.cd - dt);
      const h = g.def.h * g.size; let scale = g.size * (g.t < 0.5 ? Math.max(0.001, back(g.t / 0.5)) : 1), yy = 0, lat = 0; const tilt = Math.sin(g.t * 2.2) * 0.05;
      if (g.phase === "ready" && g.t >= READY) { g.phase = "play"; emit(); }
      else if (g.phase === "play") {
        g.left -= real;
        if (g.left <= 0) { g.phase = "auto"; g.gear = null; gear.visible = false; emit(); } else if ((g.tick += real) >= 0.1) { g.tick = 0; emit(); }
      } else if (g.phase === "auto") { if ((g.auto -= dt) <= 0 && g.hp - g.pend > 0 && fire(1, false)) g.auto = 0.22; } // 時間到：自動把剩下的打完
      // 擋回去：齒輪從怪獸飛向角色身前的光圈；開場先丟一顆示範的（不算）
      const blocking = g.mode === "block" && (g.phase === "play" || g.phase === "ready"); hoop.visible = blocking; g.flash = Math.max(0, g.flash - real * 3);
      if (blocking) {
        if (g.phase === "ready") { if (!g.demo && g.t > 0.3) { g.demo = true; throwGear(true); } } else if (!g.gear && (g.gt -= dt) <= 0 && g.hp - g.pend > 0) throwGear(false);
        if (g.gear) {
          g.gear.t += dt; const u = gearU(), w = Math.min(u, 1.3); gear.position.lerpVectors(gFrom, gTo, w); gear.position.y += Math.sin(Math.min(1, u) * Math.PI) * 0.28; gear.rotation.set(g.t * 9, g.t * 4, 0);
          if (g.gear.demo) { if (u >= 0.97) { g.gear = null; gear.visible = false; g.flash = 1; } }
          else if (u >= BONK) { g.gear = null; gear.visible = false; g.gt = 0.6; avatar.shake(); const [x, y] = screen(V.set(g.ax, g.y + 1.0, g.az), V2); g.onHit?.({ x, y, word: "咚！", kind: "miss", ok: false }); }
        }
        const u = gearU(), hot = u >= CATCH[0] && u <= CATCH[1]; hoop.material.color.set(g.flash > 0 ? "#ffffff" : hot ? "#3ee06a" : "#ffd23f"); hoop.scale.setScalar((g.view === "b" ? 0.72 : 1) * (1 + g.flash * 0.35 + (hot ? 0.12 : 0))); hoop.material.opacity = 0.55 + (hot ? 0.4 : 0) + g.flash * 0.3;
      } else if (gear.visible) { gear.visible = false; g.gear = null; }
      if (g.mode === "aim" && (g.phase === "play" || g.phase === "auto")) { g.mt += dt; lat = Math.sin(g.mt * 1.9) * 0.55; g.hopY = Math.abs(Math.sin(g.mt * 3.8)) * 0.5; yy += g.hopY; } else g.hopY = 0;
      g.lat += (lat - g.lat) * Math.min(1, dt * 10); g.kick = Math.max(0, g.kick - dt * 5);
      holder.position.set(g.mx + g.side[0] * g.lat + g.aim.x * g.kick * 0.16, g.y, g.mz + g.side[1] * g.lat + g.aim.z * g.kick * 0.16);
      if (g.phase === "fin") {
        g.ft += real; const k = Math.min(1, g.ft / FIN); scale *= Math.max(0.001, 1 - k * k); body.rotation.y += dt * 18; yy += k * 1.1; // 打倒：轉圈、往上飄、化成星光
        if (g.ft >= FIN) { g.phase = "back"; g.bt = 0; holder.visible = false; }
      } else if (g.phase === "back") {
        g.bt += real; if (g.bt >= BACK) { const o = g, r = { won: true, crits: o.crits, shots: o.fired, ms: Math.round(performance.now() - o.began) }; cleanup(); o.onEnd?.(r); return; }
      } else body.rotation.y = Math.atan2(g.ax - holder.position.x + (camera.position.x - holder.position.x) * 0.5, g.az - holder.position.z + (camera.position.z - holder.position.z) * 0.5); // 半面向角色、半面向鏡頭
      let sx = 1, sy = 1; if (g.squash > 0) { g.squash = Math.max(0, g.squash - dt * 6); const s = Math.sin(g.squash * Math.PI); sx = 1 + s * 0.22; sy = 1 - s * 0.26; } else { const b = Math.sin(g.t * 3.1) * 0.03; sx = 1 - b; sy = 1 + b; }
      body.rotation.z = tilt; body.position.y = yy; body.scale.set(scale * sx, scale * sy, scale * sx); blob.visible = scale > 0.2;
      // 飛行中的攻擊
      for (const s of shots) {
        if (!s.on) continue; s.t += dt; const k = s.k, u = Math.min(1, s.t / k.dur), p = holder.position;
        if (s.follow) s.to.set(p.x, p.y + body.position.y + h * 0.55, p.z);
        const at = (v, out) => { const w = Math.max(0, v); return out.lerpVectors(s.from, s.to, w).setY(s.from.y + (s.to.y - s.from.y) * w + Math.sin(w * Math.PI) * k.arc); };
        for (const m of [...s.balls, s.star, ...s.rings, s.beam]) m.visible = false;
        const ball = (i, v, r, color, op = 1) => { const m = s.balls[i]; m.visible = v > 0 || i === 0; at(v, m.position); m.scale.setScalar(r); m.material.color.set(color); m.material.opacity = op; };
        if (k.id === "bubble") for (let i = 0; i < 3; i++) ball(i, u - i * 0.09, 0.19 - i * 0.045 + Math.sin(s.t * 20 + i) * 0.012, i ? "#e9f8ff" : k.color, 0.62);
        else if (k.id === "baseball") ball(0, u, 0.1, "#ffffff");
        else if (k.id === "basketball") ball(0, u, 0.19, k.color);
        else if (k.id === "water") for (let i = 0; i < 6; i++) ball(i, u - i * 0.055, 0.13 - i * 0.015, i % 2 ? "#bfeaff" : k.color, 0.85);
        else if (k.id === "fire") for (let i = 0; i < 5; i++) ball(i, u - i * 0.06, (0.16 - i * 0.022) * (1 + Math.sin(s.t * 40 + i * 2) * 0.25), i % 2 ? "#ffd23f" : k.color, 0.9);
        else if (k.id === "star") { s.star.visible = true; at(u, s.star.position); s.star.scale.setScalar(0.2); s.star.rotation.set(s.t * 14, s.t * 11, 0); ball(1, u - 0.1, 0.07, "#fff6c8", 0.8); ball(2, u - 0.2, 0.05, "#fff6c8", 0.6); }
        else if (k.id === "wind") s.rings.forEach((m, i) => { const v = u - i * 0.13; m.visible = v > 0; at(v, m.position); m.lookAt(s.to); m.scale.setScalar(0.12 + Math.max(0, v) * 0.3); m.material.opacity = 0.85 - i * 0.2; });
        else { const m = s.beam, e = at(Math.min(1, u * 1.6), V), len = e.distanceTo(s.from); m.visible = true; m.position.lerpVectors(s.from, e, 0.5); m.lookAt(e); m.scale.set(0.07 + Math.sin(s.t * 60) * 0.015, 0.07, Math.max(0.01, len)); m.material.opacity = u < 0.7 ? 0.95 : (1 - u) * 3; }
        if (u >= 1) { s.on = false; s.grp.visible = false; land(s); if (!g) return; }
      }
      // 鏡頭：0.6 秒拉近 → 停住（會心一擊時抖一下）→ 結束時 0.45 秒回到原位
      g.camT = Math.min(1, g.camT + real / 0.6); g.shake = Math.max(0, g.shake - real * 0.5);
      const k = g.phase === "back" ? 1 - ease(Math.min(1, g.bt / BACK)) : ease(g.camT), sh = g.shake ? Math.sin(g.t * 70) * g.shake * 0.25 : 0;
      camera.position.lerpVectors(g.camFrom, g.camTo, k); camera.position.x += sh; camera.position.y += sh * 0.6; camera.lookAt(V.lerpVectors(g.lookFrom, g.lookTo, k)); camera.updateMatrixWorld();
    },
  };
  return api;
}
