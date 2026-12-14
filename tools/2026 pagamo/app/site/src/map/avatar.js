// 自己的角色：站在格子上，沿格子走到目的地，臉朝前進方向，腳貼地
import * as THREE from "three";
import { TILES, ownable } from "@shared/world.js";
import { key, parseKey, neighbors, hexToWorld } from "@shared/hex.js";
import { AVATARS } from "@shared/rules.js";
import { loadGlb, simplify } from "./models.js";
import { standAt } from "./terrain.js";
import { smooth } from "./util.js";
import { hatRack } from "./hats.js";

const HEIGHT = { ken: 1.16, zunbo: 1.02, shuiling: 1.08 };
const SAMPLES = 48;

/** 只走可占領的格子（含橋、平交道）；走不到傳回 null */
export function findPath(a, b) {
  const start = key(a.q, a.r), goal = key(b.q, b.r);
  if (!ownable(b.q, b.r)) return null; if (start === goal) return [];
  const prev = new Map([[start, null]]), queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const [q, r] = parseKey(queue[i]);
    for (const [x, y] of neighbors(q, r)) {
      const k = key(x, y); if (prev.has(k) || !ownable(x, y)) continue; prev.set(k, queue[i]);
      if (k === goal) { const out = []; for (let c = k; c !== start; c = prev.get(c)) out.push(c); return out.reverse().map((c) => { const [m, n] = parseKey(c); return { q: m, r: n }; }); }
      queue.push(k);
    }
  }
  return null;
}

export function createAvatar(scene) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: "varying vec2 v; void main(){ v = position.xz / .34; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 v; void main(){ gl_FragColor = vec4(.16, .12, .05, .45 * smoothstep(1., .25, length(v))); }" }));
  shadow.position.y = 0.04; shadow.renderOrder = 4; root.add(shadow);
  const cache = new Map(); let current = null, id = null, token = 0, hat = null;
  let at = null, path = [], seg = 0, from = null, yaw = 0, goalYaw = 0, speed = 1.6, moving = false, phase = 0, t = 0, onArrive = null;
  let act = null; const AXIS_Y = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion(); // 答對歡呼／答錯搖頭：用程式動，不靠動作檔
  function endAct() { const c = act?.c; act = null; if (!c) return; c.g.position.y = 0; c.g.rotation.set(0, 0, 0); c.g.scale.setScalar(c.k); if (c.head && c.headSaved) { c.head.quaternion.copy(c.headQ); c.headSaved = false; } }

  async function build(name) {
    const gltf = await loadGlb(`${name}_rigged`), model = simplify(gltf.scene, { lift: 0.16 });
    const mixer = new THREE.AnimationMixer(model), clip = (n) => gltf.animations.find((a) => a.name === n);
    // 髖部水平位移固定，避免走路時飄離格子
    for (const c of gltf.animations) for (const tr of c.tracks) if (/Hips\.position$/.test(tr.name)) for (let i = 3; i < tr.values.length; i += 3) { tr.values[i] = tr.values[0]; tr.values[i + 2] = tr.values[2]; }
    const walk = mixer.clipAction(clip("walk")), idle = clip("idle") ? mixer.clipAction(clip("idle")) : null, dur = walk.getClip().duration;
    const g = new THREE.Group(); g.add(model); const meshes = [], bones = {};
    model.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; meshes.push(o); } if (/LeftFoot$/.test(o.name)) bones.l = o; if (/RightFoot$/.test(o.name)) bones.r = o; if (/Head$/.test(o.name)) bones.head = o; });
    const v = new THREE.Vector3(), w = new THREE.Vector3();
    const range = (stride) => { // 目前姿勢的最低／最高頂點
      let lo = 1e9, hi = -1e9; g.updateMatrixWorld(true);
      for (const m of meshes) { m.skeleton.update(); const n = m.geometry.attributes.position.count; for (let j = 0; j < n; j += stride) { m.getVertexPosition(j, v); v.applyMatrix4(m.matrixWorld); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; } }
      return [lo, hi];
    };
    walk.play();
    // 取樣走路片段：最低腳底、步幅（支撐腳往後滑的距離）、最接近站直的時間
    const floor = new Float32Array(SAMPLES); let dist = 0, best = 1e9, stand = 0, pl = 0, pr = 0;
    for (let i = 0; i <= SAMPLES; i++) {
      walk.time = (dur * (i % SAMPLES)) / SAMPLES; mixer.update(0); const lo = range(6)[0]; if (i < SAMPLES) floor[i] = lo;
      if (bones.l && bones.r) {
        bones.l.getWorldPosition(v); bones.r.getWorldPosition(w); const diff = Math.abs(v.z - w.z) + 2 * Math.abs(v.y - w.y); if (diff < best) { best = diff; stand = walk.time; }
        if (i) dist += Math.max(0, v.y < w.y ? pl - v.z : pr - w.z); pl = v.z; pr = w.z;
      }
    }
    if (idle) { walk.stop(); idle.play(); } else walk.time = stand; mixer.update(0);
    const [lo, hi] = range(1), k = HEIGHT[name] / (hi - lo); g.scale.setScalar(k); g.visible = false; root.add(g); if (idle) { walk.play(); walk.setEffectiveWeight(0); }
    const c = { name, g, model, mixer, walk, idle, dur, floor, stand, lo, k, stride: Math.max(0.3, dist * k), y0: model.position.y, head: bones.head ?? null, headQ: new THREE.Quaternion(), headSaved: false };
    c.setHat = hatRack(c); return c;
  }
  function pose(c, on) {
    if (c.idle) { c.walk.setEffectiveWeight(on ? 1 : 0); c.idle.setEffectiveWeight(on ? 0 : 1); } else if (!on) { c.walk.time = c.stand; c.mixer.update(0); }
    if (!on) c.model.position.y = c.y0 - c.lo;
  }
  const finish = () => { const f = onArrive; onArrive = null; f?.(); };
  const api = {
    root, get id() { return id; }, get tile() { return at; }, get moving() { return moving; }, get model() { return current; }, get acting() { return !!act; },
    /** 歡呼：跳起來轉一圈（big＝佔領，跳三下）；calm＝減少動態，只輕輕跳一下 */
    cheer({ big = false, calm = false } = {}) { endAct(); if (current) act = { kind: "cheer", c: current, t: 0, hops: calm ? 1 : big ? 3 : 2, dur: calm ? 0.45 : big ? 1.8 : 1.15, high: calm ? 0.14 : big ? 0.5 : 0.4, spin: !calm }; },
    /** 搖搖頭（答錯）；沒有頭的骨頭就整個身體輕輕左右轉 */
    shake() { endAct(); if (current) act = { kind: "no", c: current, t: 0, dur: 0.95 }; },
    stopAct: endAct,
    /** 圖鑑的帽子：strawhat｜redscarf｜stationcap｜null；換角色時會跟著換過去 */
    setHat(h) { h = h || null; if (h === hat) return; hat = h; current?.setHat(hat); }, get hat() { return hat; },
    async set(name) {
      if (name && !AVATARS.includes(name)) name = null; if (name === id) return; endAct(); id = name; const my = ++token;
      if (!name) { if (current) current.g.visible = false; current = null; root.visible = false; return; }
      try {
        if (!cache.has(name)) cache.set(name, build(name)); const c = await cache.get(name); if (my !== token) return;
        if (current) current.g.visible = false; current = c; c.setHat(hat); c.g.visible = true; pose(c, moving); root.visible = !!at;
      } catch (e) { cache.delete(name); if (my === token) id = null; console.warn("[map] 角色載入失敗", name, e?.message); }
    },
    put(q, r) { if (!TILES.has(key(q, r))) return; if (!moving) endAct(); at = { q, r }; path = []; moving = false; const [x, z] = hexToWorld(q, r); root.position.set(x, standAt(q, r), z); root.visible = !!current; if (current) pose(current, false); },
    /** 走到 (q,r)；不能走的格子傳回 false；太遠時先跳到近處再走 */
    moveTo(q, r, done) {
      if (!at) { api.put(q, r); done?.(); return ownable(q, r); }
      const p = findPath(moving ? path[seg] : at, { q, r }); if (!p) return false;
      finish(); onArrive = done ?? null; if (!p.length && !moving) { finish(); return true; }
      if (p.length > 9) { const s = p[p.length - 7]; api.put(s.q, s.r); path = p.slice(-6); } else path = moving ? [path[seg], ...p] : p;
      seg = 0; speed = path.length > 4 ? 2 : 1.45; if (!moving) { from = at; t = 0; } moving = true; if (current) pose(current, true); return true;
    },
    faceCamera(y) { if (!moving) goalYaw = y; }, /** 面向指定方向（小遊戲：轉身面對怪獸） */ face(y) { goalYaw = y; },
    update(dt, animate) {
      if (moving) {
        const to = path[seg], [ax, az] = hexToWorld(from.q, from.r), [bx, bz] = hexToWorld(to.q, to.r);
        t += (dt * speed) / Math.sqrt(3); goalYaw = Math.atan2(bx - ax, bz - az);
        const u = Math.min(t, 1), y0 = standAt(from.q, from.r), dh = standAt(to.q, to.r) - y0, hop = Math.abs(dh) > 0.12 ? Math.sin(Math.min(1, Math.max(0, (u - 0.34) / 0.32)) * Math.PI) * Math.min(0.3, 0.06 + Math.abs(dh) * 0.35) : 0;
        root.position.set(ax + (bx - ax) * u, y0 + dh * smooth(0.4, 0.6, u) + hop, az + (bz - az) * u); // 高度在格線附近切換
        if (t >= 1) { at = to; from = to; t -= 1; seg++; if (seg >= path.length) { api.put(to.q, to.r); finish(); } }
      }
      let d = goalYaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 11); root.rotation.y = yaw;
      if (!current) return; const c = current; phase += dt;
      if (moving) {
        c.mixer.update(dt * Math.min(2.3, (speed * c.dur) / c.stride)); // 小短腿角色加上限，避免腳步過快 c.g.scale.y = c.k;
        const f = ((c.walk.time % c.dur) / c.dur) * SAMPLES, i = Math.floor(f) % SAMPLES; c.model.position.y = c.y0 - (c.floor[i] + (c.floor[(i + 1) % SAMPLES] - c.floor[i]) * (f % 1));
      } else if (c.idle) { if (animate) c.mixer.update(dt); } else c.g.scale.y = c.k * (animate ? 1 + Math.sin(phase * 2.4) * 0.012 : 1); // 呼吸感
      if (!act || moving) return; // 還在走路：等走到了再做動作
      if (act.c !== c) return endAct();
      act.t += dt; const u = act.t / act.dur;
      if (u >= 1) return endAct();
      if (act.kind === "cheer") {
        const n = Math.min(act.hops - 1, Math.floor(u * act.hops)), k = u * act.hops - n, h = Math.sin(k * Math.PI) * act.high * (1 - n * 0.22), sq = Math.sin(k * Math.PI); // 一下比一下低
        c.g.position.y = h; c.g.rotation.y = act.spin && n === 0 ? smooth(0.05, 0.95, k) * Math.PI * 2 : 0;
        c.g.scale.set(c.k * (1.06 - sq * 0.1), c.k * (0.9 + sq * 0.16), c.k * (1.06 - sq * 0.1)); // 落地時扁一點，跳起來拉長
      } else {
        const a = Math.sin(u * Math.PI * 5) * Math.sin(u * Math.PI) * 0.75;
        if (c.head) { // 每一格先記住動作檔給的姿勢，再疊上左右轉，結束時放回去
          if (!c.headSaved || (c.idle && animate)) { c.headQ.copy(c.head.quaternion); c.headSaved = true; }
          c.head.quaternion.copy(c.headQ).multiply(turn.setFromAxisAngle(AXIS_Y, a)); c.g.rotation.y = a * 0.3;
        } else c.g.rotation.y = a * 0.7;
        c.g.rotation.x = Math.sin(u * Math.PI) * 0.06; // 微微低頭
      }
    },
  };
  return api;
}
