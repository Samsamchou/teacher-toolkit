// 中英雙語浮動標籤：螢幕上大小固定；擠在一起時先錯開，仍重疊就淡出次要的
import * as THREE from "three";
import { LANDMARKS } from "@shared/world.js";
import { hexToWorld, offsetToAxial } from "@shared/hex.js";
import { LAND_Y } from "./terrain.js";

const DPR = 2, PLACES = [["river", "濁水溪", "Zhuoshui River", 13, 26, "#2f6f74"], ["canal", "八堡圳", "Babao Canal", 10, 21, "#1f6f95"], ["rail", "集集線", "Jiji Line", 24, 14, "#8a4b2d"]];
function plate(zh, en, color, place) {
  const cv = document.createElement("canvas"), c = cv.getContext("2d"), fz = `700 ${place ? 20 : 23}px "Comic Relief","Microsoft JhengHei",sans-serif`, fe = `700 ${place ? 15 : 15}px "Comic Relief","Microsoft JhengHei",sans-serif`;
  c.font = fz; const a = c.measureText(zh).width; c.font = fe; const b = c.measureText(en).width, w = Math.ceil(Math.max(a, b) + 24), h = place ? 43 : 60;
  cv.width = w * DPR; cv.height = h * DPR; c.scale(DPR, DPR); c.textAlign = "center"; c.textBaseline = "middle";
  if (place) { // 地名：淺色圓角底＋描邊文字（在藍色水面上也看得清楚）
    c.fillStyle = "rgba(255,251,236,.88)"; c.beginPath(); c.roundRect(2, 1, w - 4, h - 2, 12); c.fill();
    c.lineJoin = "round"; c.strokeStyle = "rgba(255,252,238,.92)"; c.lineWidth = 5; c.fillStyle = color;
    for (const [t, f, y] of [[zh, fz, 14], [en, fe, 33]]) { c.font = f; c.strokeText(t, w / 2, y); c.fillText(t, w / 2, y); }
  } else {
    c.fillStyle = "rgba(72,44,18,.28)"; c.beginPath(); c.roundRect(3, 5, w - 6, 48, 13); c.fill();
    c.beginPath(); c.roundRect(3, 2, w - 6, 48, 13); c.moveTo(w / 2 - 7, 50); c.lineTo(w / 2, 58); c.lineTo(w / 2 + 7, 50); c.fillStyle = "#fffaea"; c.fill(); c.strokeStyle = "#b5763a"; c.lineWidth = 2; c.beginPath(); c.roundRect(3, 2, w - 6, 48, 13); c.stroke();
    c.fillStyle = "#4a2b10"; c.font = fz; c.fillText(zh, w / 2, 17); c.fillStyle = "#a5562a"; c.font = fe; c.fillText(en, w / 2, 37);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return { t, w, h };
}

export function createLabels(scene) {
  const root = new THREE.Group(), items = []; scene.add(root);
  const add = (id, zh, en, x, y, z, color, place, rank) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 0 })); s.center.set(0.5, 0); s.renderOrder = place ? 7 : 8; s.visible = false; root.add(s);
    items.push({ id, zh, en, color, place, rank, s, x, y, z, w: 1, h: 1, sx: 0, sy: 0, d: 0, shift: 0, goal: 0, a: 0, on: false, vis: false });
  };
  LANDMARKS.forEach((l, i) => { const [x, z] = hexToWorld(l.q, l.r); add(l.id, l.zh, l.en, x, LAND_Y + 1.8, z + (l.z < 0 ? l.z - 0.35 : -0.9), "", false, l.id === "station" || l.id === "school" ? 0 : 1 + i * 0.01); });
  for (const [id, zh, en, c, r, color] of PLACES) { const [x, z] = hexToWorld(...offsetToAxial(c, r)); add(id, zh, en, x, LAND_Y + 0.1, z, color, true, 5); }
  items.sort((a, b) => a.rank - b.rank);
  const draw = () => { for (const it of items) { it.s.material.map?.dispose(); const p = plate(it.zh, it.en, it.color, it.place); it.s.material.map = p.t; it.s.material.needsUpdate = true; it.w = p.w; it.h = p.h; } }; draw();
  const V = new THREE.Vector3(), UP = new THREE.Vector3(); let settle = 0;
  return {
    items, redraw: draw, setTop(id, y) { const it = items.find((i) => i.id === id); if (it) it.y = Math.max(LAND_Y + 1.1, y + 0.12); },
    /** 傳回 true＝還在淡入淡出 */
    update(camera, W, H, dt, dist, avoid = []) {
      const k = (2 * Math.tan((camera.fov * Math.PI) / 360)) / H, scale = dist > 42 ? 0.86 : 1; UP.set(0, 1, 0).applyQuaternion(camera.quaternion); let busy = false;
      for (const it of items) {
        V.set(it.x, it.y, it.z).applyMatrix4(camera.matrixWorldInverse); it.d = -V.z; V.applyMatrix4(camera.projectionMatrix); it.sx = (V.x * 0.5 + 0.5) * W; it.sy = (0.5 - V.y * 0.5) * H;
        it.vis = it.d > 1 && it.sx > -60 && it.sx < W + 60 && it.sy > 8 && it.sy < H + 40 && !(it.place && dist < 12);
      }
      // 依重要性放置：原位 → 往上一格 → 往下半格 → 隱藏（已顯示的優先，避免閃爍）
      for (let i = 0; i < items.length; i++) {
        const it = items[i]; it.on = false; if (!it.vis) continue; const w = it.w * scale + 6, h = it.h * scale + 2;
        for (let o = 0; o < 4 && !it.on; o++) {
          const g = o === 0 ? it.goal : o === 1 ? 0 : o === 2 ? h * 0.62 : h * 1.1; let hit = false;
          for (let j = 0; j < i && !hit; j++) { const b = items[j]; if (b.on) hit = Math.abs(b.sx - it.sx) < (w + b.w * scale) / 2 && it.sy - g > b.sy - b.goal - b.h * scale - 3 && it.sy - g - h < b.sy - b.goal; }
          // 旗子和 HUD 也不能蓋：[左, 上, 寬, 高]
          for (let j = 0; j < avoid.length && !hit; j++) { const [ax, ay, aw, ah] = avoid[j]; hit = it.sx + w / 2 > ax && it.sx - w / 2 < ax + aw && it.sy - g > ay && it.sy - g - h < ay + ah; }
          if (!hit) { it.on = true; it.goal = g; }
        }
        if (!it.on) it.goal = 0;
      }
      const f = Math.min(1, dt * 9);
      for (const it of items) {
        const to = it.on ? 1 : 0; it.a += (to - it.a) * f; it.shift += (it.goal - it.shift) * f; if (Math.abs(to - it.a) < 0.02) it.a = to; else busy = true; if (Math.abs(it.goal - it.shift) > 0.5) busy = true; else it.shift = it.goal;
        it.s.visible = it.a > 0.02; if (!it.s.visible) continue; const u = k * it.d; it.s.material.opacity = it.a; it.s.scale.set(it.w * scale * u, it.h * scale * u, 1); it.s.position.set(it.x, it.y, it.z).addScaledVector(UP, it.shift * u);
      }
      return busy || settle-- > 0;
    },
  };
}
