// 鏡頭與滑鼠鍵盤：左鍵拖曳平移、滾輪朝游標縮放、右鍵旋轉（有限度）、方向鍵／WASD 平移
// 觸控：一根手指拖曳平移、點一下選格、兩根手指捏合縮放（朝兩指中間）
import * as THREE from "three";
import { hexToWorld, worldToHex, key } from "@shared/hex.js";
import { COLS, ROWS } from "@shared/rules.js";
import { TILES } from "@shared/world.js";
import { clamp, lerp, smooth } from "./util.js";
import { heightAt, MAX_H } from "./terrain.js";

export const MIN_DIST = 8, MAX_DIST = 66, MAP_W = Math.sqrt(3) * COLS, MAP_D = 1.5 * (ROWS - 1);
const YAW_MAX = 0.9, KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
const typing = () => { const e = document.activeElement; return !!e && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable || !!e.closest?.("dialog,[role=dialog]")); };

export function createControls(canvas, camera, cb) {
  // cur＝目前、goal＝目標；yaw 0＝從南邊往北看。總覽往南一點，畫面下緣才看得到濁水溪
  const cur = { x: MAP_W * 0.5, z: MAP_D * 0.56, d: 92, yaw: 0.55, tilt: 0 }, goal = { x: MAP_W * 0.47, z: MAP_D * 0.57, d: 57, yaw: 0, tilt: 0 };
  let rate = 1.7, W = 1, H = 1, shakeT = 0, enabled = true, moved = true; const down = new Set();
  const pitch = (d, tilt) => clamp(lerp(0.85, 1.03, smooth(10, 56, d)) + tilt, 0.5, 1.3);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), O = ray.ray.origin, D = ray.ray.direction, G = { x: 0, z: 0 };
  const limit = () => { goal.d = clamp(goal.d, MIN_DIST, MAX_DIST); const m = smooth(30, 66, goal.d); goal.x = clamp(goal.x, lerp(1, MAP_W * 0.36, m), lerp(MAP_W - 1, MAP_W * 0.64, m)); goal.z = clamp(goal.z, lerp(0, MAP_D * 0.36, m), lerp(MAP_D, MAP_D * 0.7, m)); goal.yaw = clamp(goal.yaw, -YAW_MAX, YAW_MAX); goal.tilt = clamp(goal.tilt, -0.24, 0.26); };
  function apply(shake = 0) {
    const p = pitch(cur.d, cur.tilt), c = Math.cos(p) * cur.d, sx = shake ? Math.sin(shakeT * 71) * shake : 0, sy = shake ? Math.cos(shakeT * 57) * shake : 0;
    camera.position.set(cur.x + Math.sin(cur.yaw) * c + sx, 0.5 + Math.sin(p) * cur.d + sy, cur.z + Math.cos(cur.yaw) * c); camera.lookAt(cur.x + sx, 0.5 + sy, cur.z); camera.updateMatrixWorld();
  }
  const cast = (px, py) => { ndc.set((px / W) * 2 - 1, 1 - (py / H) * 2); ray.setFromCamera(ndc, camera); };
  const ground = (px, py) => { cast(px, py); const t = (0.5 - O.y) / Math.min(D.y, -0.02); G.x = O.x + D.x * t; G.z = O.z + D.z * t; return G; };
  /** 沿射線由高往低找第一個碰到的六角柱 */
  function pick(px, py) {
    cast(px, py); if (D.y > -0.02) return null; const step = 0.08 / -D.y; let t = (MAX_H + 0.1 - O.y) / D.y;
    for (let i = 0; i < 70; i++, t += step) { const y = O.y + D.y * t; if (y < -0.2) break; const h = worldToHex(O.x + D.x * t, O.z + D.z * t); if (TILES.has(key(h[0], h[1])) && y <= Math.max(0.12, heightAt(h[0], h[1])) + 0.02) return h; }
    return null;
  }
  const px = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const zoomAt = (f, x = W / 2, y = H / 2) => { const g = ground(x, y), gx = g.x, gz = g.z, d0 = goal.d; goal.d = clamp(goal.d * f, MIN_DIST, MAX_DIST); const k = goal.d / d0; goal.x = gx + (goal.x - gx) * k; goal.z = gz + (goal.z - gz) * k; rate = 9; limit(); cb.wake(); };

  let drag = null; const on = (t, n, f, o) => { t.addEventListener(n, f, o); offs.push(() => t.removeEventListener(n, f, o)); }, offs = [];
  // 兩指捏合：fingers 記住每根手指的位置；第二根手指放下就取消拖曳（放開時不算點一下）
  const fingers = new Map(); let pinch = null;
  const span = () => { const [a, b] = [...fingers.values()]; return { d: Math.max(24, Math.hypot(a[0] - b[0], a[1] - b[1])), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  const lift = (e) => { if (!fingers.delete(e.pointerId)) return; if (fingers.size < 2) pinch = null; };
  on(canvas, "pointerdown", (e) => {
    if (e.pointerType !== "touch" || !enabled) return; fingers.set(e.pointerId, px(e)); try { canvas.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ }
    if (fingers.size === 2) { pinch = span(); if (drag) { drag = null; canvas.style.cursor = ""; } cb.hover(-1, -1); }
  });
  on(canvas, "pointermove", (e) => {
    if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, px(e)); if (!pinch || !enabled || fingers.size < 2) return;
    const now = span(); zoomAt(clamp(pinch.d / now.d, 0.8, 1.25), now.x, now.y); rate = 22; pinch = now;
  });
  on(canvas, "pointerup", lift); on(canvas, "pointercancel", lift);
  on(canvas, "pointerdown", (e) => { if (!enabled || drag || pinch || fingers.size > 1) return; if (document.activeElement && document.activeElement !== document.body && !document.activeElement.closest("dialog,[role=dialog]")) document.activeElement.blur?.(); const [x, y] = px(e); drag = { id: e.pointerId, b: e.button, x, y, sx: x, sy: y, far: false, t: performance.now() }; try { canvas.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } });
  on(canvas, "pointermove", (e) => {
    if (!enabled) return; const [x, y] = px(e);
    if (!drag) { if (e.pointerType !== "touch") cb.hover(x, y); return; } if (e.pointerId !== drag.id) return;
    const dx = x - drag.x, dy = y - drag.y; if (!drag.far && Math.hypot(x - drag.sx, y - drag.sy) < 6) return; if (!drag.far) { drag.far = true; canvas.style.cursor = "grabbing"; cb.hover(-1, -1); }
    drag.x = x; drag.y = y;
    if (drag.b === 2) { goal.yaw -= dx * 0.005; goal.tilt += dy * 0.003; }
    else { const u = (2 * Math.tan((camera.fov * Math.PI) / 360) * cur.d) / H, c = Math.cos(cur.yaw), s = Math.sin(cur.yaw), mx = -dx * u, mz = (-dy * u) / Math.sin(pitch(cur.d, cur.tilt)); goal.x += mx * c + mz * s; goal.z += -mx * s + mz * c; }
    rate = 22; limit(); cb.wake();
  });
  const up = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; canvas.style.cursor = ""; if (e.type === "pointerup" && !d.far && d.b === 0) { const [x, y] = px(e); cb.click(x, y); } };
  on(canvas, "pointerup", up); on(canvas, "pointercancel", up); on(canvas, "pointerleave", () => cb.hover(-1, -1)); on(canvas, "contextmenu", (e) => e.preventDefault());
  on(canvas, "wheel", (e) => { e.preventDefault(); if (!enabled) return; const [x, y] = px(e), dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); zoomAt(Math.exp(clamp(dy, -240, 240) * 0.0014), x, y); }, { passive: false });
  on(window, "keydown", (e) => {
    if (!enabled || e.ctrlKey || e.altKey || e.metaKey || typing()) return;
    if (KEYS[e.code]) { down.add(e.code); e.preventDefault(); cb.wake(); } else if (e.key === "+" || e.key === "=") zoomAt(0.8); else if (e.key === "-" || e.key === "_") zoomAt(1.25);
  });
  on(window, "keyup", (e) => down.delete(e.code)); on(window, "blur", () => down.clear());

  return {
    cur, goal, pick, get pitch() { return pitch(cur.d, cur.tilt); }, get dragging() { return !!drag?.far; },
    size(w, h) { W = w; H = h; moved = true; },
    project(q, r, v) { const [x, z] = hexToWorld(q, r); v.set(x, heightAt(q, r), z).project(camera); return { x: (v.x * 0.5 + 0.5) * W, y: (0.5 - v.y * 0.5) * H }; },
    setEnabled(v) { enabled = v; if (!v) { down.clear(); drag = null; pinch = null; fingers.clear(); canvas.style.cursor = ""; } },
    zoom: (f) => zoomAt(f), home() { goal.x = MAP_W * 0.47; goal.z = MAP_D * 0.57; goal.d = 57; goal.yaw = goal.tilt = 0; rate = 4; limit(); cb.wake(); },
    focus(q, r, instant, dist) { const [x, z] = hexToWorld(q, r); goal.x = x; goal.z = z; goal.d = dist ?? Math.min(goal.d, 17); rate = cur.d > 60 ? 2 : 4; limit(); if (instant) Object.assign(cur, goal); moved = true; cb.wake(); },
    /** 直接指定鏡頭目標（世界座標 x、z 和距離）；r＝移動的快慢 */
    goTo(x, z, d, r = 4) { goal.x = x; goal.z = z; goal.d = d; rate = r; limit(); moved = true; cb.wake(); },
    /** 傳回 true＝鏡頭有動 */
    update(dt, shake) {
      if (down.size) { let dx = 0, dz = 0; for (const k of down) { dx += KEYS[k][0]; dz += KEYS[k][1]; } const v = goal.d * 0.62 * dt, c = Math.cos(cur.yaw), s = Math.sin(cur.yaw); goal.x += (dx * c + dz * s) * v; goal.z += (-dx * s + dz * c) * v; rate = 10; limit(); }
      const f = 1 - Math.exp(-rate * dt); let diff = 0; for (const k in cur) { const d = goal[k] - cur[k]; diff += Math.abs(d); cur[k] += d * f; }
      const still = diff < 0.004; if (still) Object.assign(cur, goal); shakeT += dt; if (still && !shake && !moved) return false; moved = shake > 0; apply(shake); return true;
    },
    dispose() { offs.forEach((f) => f()); down.clear(); },
  };
}
