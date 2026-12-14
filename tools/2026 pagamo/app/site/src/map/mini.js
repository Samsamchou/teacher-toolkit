// 二水怪獸小遊戲：佔領或升級的那一刻，怪獸從格子冒出來，直接在地圖上玩（不換畫面、不答題，只考手眼反應）。
// 三種玩法：tap＝連點把牠點小（墨水史萊姆）、time＝光球轉到亮區時按下（齒輪小妖）、pop＝點到跳出來的牠（稻田蛙）。魔王 combo＝三種各玩一小段。
// 怪獸模型在小遊戲開始時才下載。攻擊只有泡泡、光束、水柱、星星，沒有武器；打倒時化成星光。
import * as THREE from "three";
import { TILES, ownable } from "@shared/world.js";
import { key, neighbors, hexToWorld } from "@shared/hex.js";
import { loadGlb, simplify, fit } from "./models.js";
import { standAt } from "./terrain.js";

/** h＝站在格子上的高度（角色約 1.1） */
export const MONSTERS = {
  ink_slime: { mode: "tap", h: 0.95 }, gear_gremlin: { mode: "time", h: 1.2 }, paddy_frog: { mode: "pop", h: 0.95 },
  boss_dragon: { mode: "combo", h: 1.95 }, boss_serpent: { mode: "combo", h: 1.95 },
};
const NEED = { tap: 14, time: 3, pop: 5 }, BOSS_NEED = { tap: 9, time: 2, pop: 3 };
const SHOTS = [["POP!", "#bfe9ff"], ["Zap!", "#ffe27a"], ["Splash!", "#58c4ee"], ["Twinkle!", "#ffd23f"]];
const READY = 1.9, OUT = 0.85, R_DIAL = 1.18;
const back = (k) => { const c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }; // 衝過頭再彈回來
const top = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
const flat = (g) => g.rotateX(-Math.PI / 2);
const angDiff = (a, b) => { const d = a - b; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };

export function createMini({ scene, camera, canvas, controls, avatar, fx, wake }) {
  const cache = new Map(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
  const holder = new THREE.Group(), body = new THREE.Group(); holder.visible = false; holder.add(body); scene.add(holder);
  const blob = new THREE.Mesh(flat(new THREE.CircleGeometry(0.5, 24)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: "varying vec2 v; void main(){ v = position.xz / .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 v; void main(){ gl_FragColor = vec4(.16, .12, .05, .42 * smoothstep(1., .2, length(v))); }" }));
  blob.position.y = 0.04; blob.renderOrder = 4; holder.add(blob);
  // time：地上的轉盤（底環＋亮區＋會轉的光球）
  const dial = new THREE.Group(), ringBase = new THREE.Mesh(flat(new THREE.RingGeometry(R_DIAL - 0.11, R_DIAL + 0.11, 48)), top("#12323a", 0.72));
  const zone = new THREE.Mesh(new THREE.BufferGeometry(), top("#ffd23f", 0.98)), orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 2), top("#ffffff")), halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2), top("#ff5a4d", 0.45));
  ringBase.renderOrder = 7; zone.renderOrder = 8; halo.renderOrder = 9; orb.renderOrder = 10; dial.add(ringBase, zone, halo, orb); dial.visible = false; scene.add(dial);
  // pop：怪獸現在在哪一格（地上的黃圈＋頭上的箭頭），被樹擋住也看得到
  const mark = new THREE.Group(), mRing = new THREE.Mesh(flat(new THREE.RingGeometry(0.6, 0.76, 24)), top("#ffd23f", 0.9)), mArrow = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 4).rotateX(Math.PI), top("#ffc21f"));
  mRing.renderOrder = 7; mArrow.renderOrder = 9; mark.add(mRing, mArrow); mark.visible = false; scene.add(mark);
  // 飛出去的泡泡／光球
  const shot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 2), top("#ffffff", 0.95)); shot.visible = false; shot.renderOrder = 10; scene.add(shot);

  let g = null, offKeys = null;
  async function model(id) {
    if (!cache.has(id)) cache.set(id, loadGlb(`mon_${id}`).then((gltf) => { const n = fit(simplify(gltf.scene, { lift: 0.14 }), 1); n.scale.setScalar(MONSTERS[id].h / n.userData.height); n.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); return n; }));
    try { return await cache.get(id); } catch (e) { cache.delete(id); throw e; }
  }
  const emit = () => g?.onState?.({ phase: g.phase, monster: g.monster, boss: !!g.boss, mode: g.mode, stage: g.si, stages: g.stages.length, got: g.mode === "tap" ? Math.min(g.need, Math.round(g.p * g.need)) : g.got, need: g.need, left: Math.max(0, g.left), limit: g.limit, won: g.won });
  /** 世界座標 → 視窗上的位置（像素） */
  function screen(x, y, z, out) { const rc = canvas.getBoundingClientRect(); out.set(x, y, z).project(camera); return [rc.left + (out.x * 0.5 + 0.5) * rc.width, rc.top + (0.5 - out.y * 0.5) * rc.height]; }
  function overMonster(cx, cy) {
    const p = holder.position, h = g.def.h * body.scale.y, [mx, my] = screen(p.x, p.y + h * 0.5, p.z, V), [, ty] = screen(p.x, p.y + h, p.z, V2);
    return Math.hypot(cx - mx, cy - my) <= Math.max(40, Math.abs(my - ty) * 2.3); // 範圍放寬一點，小朋友比較好點
  }
  function burst(color, up = 0.5) { if (g.simple) return; fx.pop(g.q, g.r, color, { dx: holder.position.x - g.x, dz: holder.position.z - g.z, up: holder.position.y - g.y + g.def.h * up }); }
  function fire(cx, cy) {
    const [word, color] = SHOTS[g.shots++ % SHOTS.length]; g.squash = 1; burst(color);
    const a = avatar.root.position; g.sx = a.x; g.sy = a.y + 0.85; g.sz = a.z; g.st = 0; shot.material.color.set(color); shot.visible = !g.simple;
    if (cx == null) [cx, cy] = screen(holder.position.x, holder.position.y + g.def.h, holder.position.z, V);
    g.onHit?.({ x: cx, y: cy, word, ok: true });
  }
  function newZone() {
    g.zh = Math.max(0.3, 0.52 * 0.86 ** g.got); g.zc = g.ang + Math.PI * (0.6 + Math.random() * 0.9); g.w = (g.boss ? 2.9 : 2.5) * 1.17 ** g.got * (Math.random() < 0.5 ? 1 : -1);
    zone.geometry.dispose(); zone.geometry = flat(new THREE.RingGeometry(R_DIAL - 0.15, R_DIAL + 0.15, 14, 1, -g.zh, g.zh * 2)); zone.rotation.y = g.zc;
  }
  function nextSpot() { let i; do i = Math.floor(Math.random() * g.spots.length); while (g.spots.length > 1 && i === g.spot); g.spot = i; g.ft = 0; g.up = true; const s = g.spots[i]; holder.position.set(s.x, s.y, s.z); }
  function setStage(i) {
    g.si = i; g.mode = g.stages[i]; g.need = (g.boss ? BOSS_NEED : NEED)[g.mode]; g.got = 0; g.p = 0; g.lock = 0; g.laugh = 9;
    dial.visible = g.mode === "time"; mark.visible = g.mode === "pop"; holder.position.set(g.hx, g.y, g.hz); g.jx = g.jz = 0;
    if (g.mode === "time") { dial.position.set(g.hx, g.y + 0.07, g.hz); g.ang = 0; newZone(); }
    if (g.mode === "pop") { g.spot = -1; g.show = g.boss ? 1.05 : 1.3; nextSpot(); }
  }
  function advance() { if (g.si + 1 < g.stages.length) { burst("#ffffff", 0.7); setStage(g.si + 1); emit(); } else finish(true); }
  function press(cx, cy) {
    if (!g || g.phase !== "play") return;
    if (g.mode === "tap") {
      if (cx != null && !overMonster(cx, cy)) return;
      g.p = Math.min(1, g.p + 1 / g.need); fire(cx, cy);
      if (g.p >= 1) return advance();
      if (g.shots % 4 === 0) { g.jx = (Math.random() - 0.5) * 0.7; g.jz = (Math.random() - 0.5) * 0.5; g.hop = 0; } // 每被點 4 下就跳開一點
    } else if (g.mode === "time") {
      if (g.lock > 0) return;
      if (angDiff(g.ang, g.zc) <= g.zh + 0.06) { g.got++; fire(cx, cy); if (g.got >= g.need) return advance(); newZone(); }
      else { g.lock = 0.7; g.laugh = 0; g.got = Math.max(0, g.got - 1); newZone(); const [x, y] = cx == null ? screen(g.hx, g.y + g.def.h, g.hz, V) : [cx, cy]; g.onHit?.({ x, y, word: "Miss!", ok: false }); } // 沒對準：倒退一格
    } else {
      if (!g.up || g.ft < 0.08 || cx == null || !overMonster(cx, cy)) return;
      g.got++; fire(cx, cy); g.show = Math.max(0.8, g.show - 0.09); if (g.got >= g.need) return advance(); g.up = false; g.ft = 0;
    }
    emit(); wake();
  }
  function finish(won) {
    g.phase = "out"; g.won = won; g.out = 0; dial.visible = mark.visible = shot.visible = false; emit();
    if (won && !g.simple) { for (const [i, c] of ["#ffd23f", "#ff7aa2", "#7fd8ff"].entries()) fx.pop(g.q, g.r, c, { dx: holder.position.x - g.x + (i - 1) * 0.35, dz: holder.position.z - g.z, up: holder.position.y - g.y + g.def.h * (0.4 + i * 0.3), wait: i * 0.14 }); }
  }
  function cleanup() {
    const o = g; g = null; holder.visible = dial.visible = mark.visible = shot.visible = false; if (o?.node) body.remove(o.node);
    offKeys?.(); offKeys = null; canvas.removeEventListener("pointerdown", onDown, true);
    if (!o) return; controls.setEnabled(true); avatar.put(o.q, o.r);
    const c = controls.goal; if (c.x === o.cam.tx && c.z === o.cam.tz && c.d === o.cam.td) controls.goTo(o.cam.x, o.cam.z, o.cam.d, 3); wake(6);
  }
  function onDown(e) { if (!g || e.button !== 0) return; e.preventDefault(); e.stopPropagation(); press(e.clientX, e.clientY); }

  const api = {
    get active() { return !!g; }, get state() { return g ? { phase: g.phase, mode: g.mode, got: g.got, need: g.need, p: g.p, left: g.left } : null; },
    /** 開始一場。傳回 false＝模型下載失敗，這一場不玩。
     * o＝{ monster, boss, q, r, limitMs, simple（低畫質：不放粒子）, onState(狀態), onHit({x,y,word,ok}), onEnd({won, ms}) } */
    async start(o) {
      if (g) cleanup();
      const def = MONSTERS[o.monster]; if (!def) return false;
      let node; try { node = await model(o.monster); } catch (e) { console.warn("[mini] 怪獸載入失敗", o.monster, e?.message); return false; }
      if (g) cleanup();
      const [x, z] = hexToWorld(o.q, o.r), y = standAt(o.q, o.r), c = controls.goal, combo = def.mode === "combo";
      const spots = [[o.q, o.r], ...neighbors(o.q, o.r)].filter(([a, b]) => TILES.has(key(a, b)) && ownable(a, b)).map(([a, b]) => { const [sx, sz] = hexToWorld(a, b); return { x: sx, y: standAt(a, b), z: sz }; });
      g = { ...o, def, node, x, y, z, hx: x - 0.3, hz: z - 0.24, stages: combo ? ["tap", "time", "pop"] : [def.mode], limit: o.limitMs / 1000, left: o.limitMs / 1000, phase: "ready", t: 0, tick: 0, shots: 0, squash: 0, st: 9, hop: 9, spots,
        began: performance.now(), cam: { x: c.x, z: c.z, d: c.d } };
      body.add(node); holder.visible = true; blob.scale.setScalar(def.h * 0.9); setStage(0); dial.visible = mark.visible = false;
      controls.setEnabled(false); controls.goTo(x, z + 0.2, def.mode === "tap" ? 9 : def.mode === "time" ? 9.6 : 11.2, 5); Object.assign(g.cam, { tx: c.x, tz: c.z, td: c.d });
      avatar.put(o.q, o.r); avatar.root.position.x += 0.52; avatar.root.position.z += 0.4;
      canvas.addEventListener("pointerdown", onDown, true);
      const onKey = (e) => { if (!g || e.ctrlKey || e.altKey || e.metaKey) return; if (e.code === "Space" || e.key === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && g.mode === "time") press(null, null); } };
      addEventListener("keydown", onKey, true); offKeys = () => removeEventListener("keydown", onKey, true);
      emit(); wake(6); return true;
    },
    /** 怪獸現在在視窗上的位置 [x, y]（自動測試用） */
    where() { const p = holder.position; return g ? screen(p.x, p.y + g.def.h * body.scale.y * 0.5, p.z, V) : null; }, get inZone() { return !!g && g.mode === "time" && g.lock <= 0 && angDiff(g.ang, g.zc) <= g.zh * 0.7; }, get up() { return !!g && g.up && g.ft > 0.15; },
    /** 鍵盤按了一下（time 玩法） */
    press() { press(null, null); },
    /** 略過：馬上收起來，不呼叫 onEnd */
    skip() { cleanup(); },
    stop() { cleanup(); },
    update(dt) {
      if (!g) return;
      g.t += dt; const pose = body, h = g.def.h; let scale = g.t < 0.5 ? Math.max(0.001, back(g.t / 0.5)) : 1, yy = 0, tilt = Math.sin(g.t * 2.2) * 0.05, sx = 1, syk = 1;
      if (g.phase === "ready" && g.t >= READY) { g.phase = "play"; dial.visible = g.mode === "time"; mark.visible = g.mode === "pop"; emit(); }
      else if (g.phase === "play") {
        g.left -= dt; if (g.left <= 0) finish(false); else if ((g.tick += dt) >= 0.1) { g.tick = 0; emit(); }
      }
      if (g.phase === "play" || g.phase === "ready") {
        if (g.mode === "tap") {
          if (g.phase === "play") g.p = Math.max(0, g.p - dt * 0.03); // 不點牠就會慢慢長回來
          scale *= 1 - 0.52 * g.p; const tx = g.hx + g.jx, tz = g.hz + g.jz, k = Math.min(1, dt * 9); holder.position.x += (tx - holder.position.x) * k; holder.position.z += (tz - holder.position.z) * k;
          if (g.hop < 0.35) { g.hop += dt; yy += Math.sin((g.hop / 0.35) * Math.PI) * 0.4; }
        } else if (g.mode === "time" && g.phase === "play") {
          g.ang += g.w * dt; g.lock = Math.max(0, g.lock - dt); orb.position.set(Math.cos(g.ang) * R_DIAL, 0.12, -Math.sin(g.ang) * R_DIAL); halo.position.copy(orb.position);
          const inZone = angDiff(g.ang, g.zc) <= g.zh; halo.material.color.set(g.lock > 0 ? "#8a8378" : inZone ? "#3ee06a" : "#ff5a4d"); halo.scale.setScalar(inZone ? 1.35 : 1); zone.material.opacity = 0.75 + Math.sin(g.t * 9) * 0.2;
          if (g.laugh < 0.6) { g.laugh += dt; yy += Math.abs(Math.sin(g.laugh * 21)) * 0.22; tilt += Math.sin(g.laugh * 30) * 0.12; } // 沒對準：怪獸跳起來笑
        } else if (g.mode === "pop" && g.phase === "play") {
          g.ft += dt;
          if (g.up) { scale *= Math.min(1, g.ft / 0.14); yy += Math.abs(Math.sin(g.ft * 6.5)) * 0.45; if (g.ft >= g.show) { g.up = false; g.ft = 0; } }
          else { scale *= Math.max(0.001, 1 - g.ft / 0.14); if (g.ft >= 0.2) nextSpot(); }
          const p = holder.position; mark.position.set(p.x, p.y + 0.06, p.z); mArrow.position.y = h + 0.75 + Math.sin(g.t * 7) * 0.09; mRing.scale.setScalar(1 + Math.sin(g.t * 7) * 0.06); mark.visible = g.up;
        }
      } else if (g.phase === "out") {
        g.out += dt; const k = Math.min(1, g.out / OUT);
        if (g.won) { scale *= Math.max(0.001, 1 - k * k); pose.rotation.y += dt * 16; yy += k * 0.9; } // 打倒：轉圈、往上飄、化成星光
        else { yy += k < 0.5 ? Math.abs(Math.sin(k * 12.6)) * 0.3 : 0; scale *= k < 0.5 ? 1 : Math.max(0.001, 1 - (k - 0.5) * 2); } // 沒成功：跳兩下溜走
        if (g.out >= OUT) { const o = g, r = { won: o.won, ms: Math.round(performance.now() - o.began) }; cleanup(); o.onEnd?.(r); return; }
      }
      if (g.squash > 0) { g.squash = Math.max(0, g.squash - dt * 6); const s = Math.sin(g.squash * Math.PI); sx = 1 + s * 0.22; syk = 1 - s * 0.26; } // 被打到：扁一下
      else { const b = Math.sin(g.t * 3.1) * 0.03; sx = 1 - b; syk = 1 + b; } // 平常：呼吸
      if (g.phase !== "out") pose.rotation.y = controls.cur.yaw; pose.rotation.z = tilt; pose.position.y = yy; pose.scale.set(scale * sx, scale * syk, scale * sx); blob.visible = scale > 0.2; blob.material.opacity = 1;
      if (g.st < 0.16) { g.st += dt; const u = Math.min(1, g.st / 0.16), p = holder.position; shot.position.set(g.sx + (p.x - g.sx) * u, g.sy + (p.y + h * 0.5 - g.sy) * u + Math.sin(u * Math.PI) * 0.3, g.sz + (p.z - g.sz) * u); if (u >= 1) shot.visible = false; }
    },
  };
  return api;
}
