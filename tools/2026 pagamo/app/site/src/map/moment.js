// 佔領／攻擊「那一瞬間」的加強效果，兩種版本給老師挑：a＝升旗版（格子彈起＋水球），b＝光波版（格子彈起＋六根光柱＋光波＋天上的光束）。
// 全部預先建好、重複使用；每段不超過 1.5 秒。低畫質和「減少動態」不播（由 index.js 決定），舊的彩紙、旗子、血量條照常。
import * as THREE from "three";
import { hexToWorld } from "@shared/hex.js";
import { standAt } from "./terrain.js";
import { CORNER, hash2 } from "./util.js";

export const MOMENT_STYLES = ["a", "b"];
const hexShape = (k) => new THREE.Shape(CORNER.map(([x, z]) => new THREE.Vector2(x * k, z * k)));
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const easeOut = (k) => 1 - (1 - k) ** 3;

/** 裂痕貼圖：從中間往外的折線，程式畫的 */
function crackTexture() {
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d"); c.lineCap = "round"; c.lineJoin = "round";
  for (let i = 0; i < 7; i++) {
    let a = (i / 7) * 6.283 + hash2(i, 3) * 0.6, x = S / 2, y = S / 2, len = 0; const max = S * (0.3 + hash2(i, 5) * 0.16);
    for (const [w, col] of [[13, "rgba(255,244,220,.6)"], [6.5, "rgba(38,22,10,.96)"]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(S / 2, S / 2); x = S / 2; y = S / 2; len = 0; let b = a, n = 0;
      while (len < max) { const step = 14 + hash2(i, n, 1) * 16; b += (hash2(i, n, 2) - 0.5) * 1.1; x += Math.cos(b) * step; y += Math.sin(b) * step; len += step; c.lineTo(x, y); n++;
        if (n === 2) { c.moveTo(x, y); c.lineTo(x + Math.cos(b + 1) * 22, y + Math.sin(b + 1) * 22); c.moveTo(x, y); } }
      c.stroke();
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createMoment(scene) {
  // 彈起來的格子：頂面在 y=0，往下 0.8
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(hexShape(0.965), { depth: 0.8, bevelEnabled: false }).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ transparent: true, emissiveIntensity: 0.35 }));
  slab.visible = false; slab.renderOrder = 4; scene.add(slab);
  // 光波：貼地的六角環，往外擴
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 6, 1, Math.PI / 6).rotateX(-Math.PI / 2), glow("#ffffff", 0)); wave.visible = false; wave.renderOrder = 5; scene.add(wave);
  // 六根光柱（b）
  const pillarGeo = new THREE.CylinderGeometry(0.05, 0.09, 1, 5, 1, true).translate(0, 0.5, 0), pillars = new THREE.Group();
  for (const [x, z] of CORNER) { const m = new THREE.Mesh(pillarGeo, glow("#ffffff", 0)); m.position.set(x * 0.9, 0, z * 0.9); pillars.add(m); }
  pillars.visible = false; pillars.renderOrder = 5; scene.add(pillars);
  // 攻擊：水球（a）、天上的光束（b）、裂痕
  const ball = new THREE.Group(), ballGeo = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: i ? "#9fe3ff" : "#ffffff", transparent: true, opacity: i ? 0.55 - i * 0.1 : 0.95, depthWrite: false })); m.scale.setScalar(0.17 - i * 0.03); ball.add(m); }
  ball.visible = false; ball.renderOrder = 6; scene.add(ball);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 9, 8, 1, true).translate(0, 4.5, 0), glow("#ffe9a6", 0)); beam.visible = false; beam.renderOrder = 6; scene.add(beam);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  crack.visible = false; crack.renderOrder = 5; scene.add(crack);

  let st = 9, sy = 0, sStyle = "a", at = 9, aStyle = "a", ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, landed = false, onLand = null, ct = 9, cK = 1;
  const A_FLY = 0.42, C_LIFE = 2.2;
  const api = {
    active: false,
    /** 佔領：格子彈起來（＋ b 版的光柱和光波） */
    capture(q, r, color, style = "a") {
      const [x, z] = hexToWorld(q, r); sy = standAt(q, r) + 0.03; sStyle = style; st = 0;
      slab.position.set(x, sy - 0.8, z); slab.material.color.set(color); slab.material.emissive.set(color); slab.material.opacity = 0.96; slab.visible = true;
      wave.position.set(x, sy + 0.03, z); wave.material.color.set(color); wave.visible = true; wave.scale.setScalar(1);
      pillars.position.set(x, sy, z); pillars.visible = style === "b"; for (const p of pillars.children) p.material.color.set(color);
      api.active = true;
    },
    /** 攻擊：from＝自己最近的一塊地 [q,r]（沒有就從正上方）；land()＝打到的那一刻（播震動和血量條）；damage＝已經打掉的比例 0–1 */
    attack(q, r, from, style, damage, land) {
      const [x, z] = hexToWorld(q, r); bx = x; bz = z; by = standAt(q, r) + 0.12; aStyle = style; at = 0; landed = false; onLand = land;
      if (style === "a") { const f = from ?? [q, r], [fx, fz] = hexToWorld(f[0], f[1]); ax = fx; az = fz; ay = standAt(f[0], f[1]) + 0.9; ball.visible = true; }
      else { beam.position.set(x, by, z); beam.visible = true; beam.material.opacity = 0; }
      cK = Math.min(1, Math.max(0.25, damage)); crack.position.set(x, by - 0.07, z); crack.rotation.y = hash2(q, r) * 6.283; crack.scale.setScalar(0.62 + cK * 0.5);
      api.active = true;
    },
    stop() { st = at = ct = 9; slab.visible = wave.visible = pillars.visible = ball.visible = beam.visible = crack.visible = false; if (!landed && onLand) { landed = true; const f = onLand; onLand = null; f(); } api.active = false; },
    update(dt) {
      let on = false;
      if (st < 1.5) {
        st += dt; on = true; const up = Math.min(1, st / 0.22), fall = Math.max(0, (st - 0.22) / 0.5);
        // 0.22 秒衝上來 → 彈兩下落回原位 → 淡出
        const h = st < 0.22 ? easeOut(up) * 0.62 : 0.62 * Math.abs(Math.cos(fall * Math.PI * 1.5)) * Math.max(0, 1 - fall);
        slab.position.y = sy - 0.8 + 0.8 * Math.min(1, st / 0.12) + h; slab.material.opacity = st > 1.05 ? Math.max(0, (1.5 - st) / 0.45) * 0.96 : 0.96; slab.material.emissiveIntensity = 0.25 + Math.max(0, 1 - st / 0.5) * 0.7;
        const k = Math.min(1, st / (sStyle === "b" ? 0.95 : 0.6)); wave.scale.setScalar(1 + easeOut(k) * (sStyle === "b" ? 4.6 : 1.5)); wave.material.opacity = (1 - k) * 0.85;
        if (sStyle === "b") pillars.children.forEach((p, i) => { const u = Math.min(1, Math.max(0, (st - i * 0.07) / 0.55)); p.scale.set(1, 0.01 + Math.sin(u * Math.PI) * 3.4, 1); p.material.opacity = Math.sin(u * Math.PI) * 0.9; });
        if (st >= 1.5) slab.visible = wave.visible = pillars.visible = false;
      }
      if (at < A_FLY + 0.4) {
        at += dt; on = true; const u = Math.min(1, at / A_FLY);
        if (aStyle === "a") {
          // 水球沿拋物線飛過去，後面拖三顆小的
          ball.children.forEach((m, i) => { const v = Math.max(0, u - i * 0.07); m.position.set(ax + (bx - ax) * v, ay + (by - ay) * v + Math.sin(v * Math.PI) * 1.5, az + (bz - az) * v); });
          ball.visible = u < 1;
        } else { const k = Math.min(1, at / 0.16); beam.scale.set(1.5 - k * 0.6, 1, 1.5 - k * 0.6); beam.material.opacity = at < A_FLY ? k * 0.9 : Math.max(0, 1 - (at - A_FLY) / 0.3) * 0.9; beam.visible = beam.material.opacity > 0.01; }
        if (u >= 1 && !landed) { landed = true; ct = 0; crack.visible = true; const f = onLand; onLand = null; f?.(); }
        if (at >= A_FLY + 0.4) ball.visible = beam.visible = false;
      }
      if (ct < C_LIFE) { ct += dt; on = true; crack.material.opacity = Math.min(1, ct / 0.08) * Math.min(1, Math.max(0, (C_LIFE - ct) / 0.5)) * (0.55 + cK * 0.45); if (ct >= C_LIFE) crack.visible = false; }
      api.active = on;
    },
  };
  return api;
}
