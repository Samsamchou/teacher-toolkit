// deepsnow.js — 深雪層：一大片雪，可以在指定範圍切開一個坑（看得到雪的剖面和腳）。
// A deep snow layer that can be cut open over a rectangle to show its cross-section.
import * as THREE from 'three';
import { pixTex, noisy, PAINT } from './voxel.js';
export function deepSnow(parent, { x = 0, depth = 0.34, half = 45, near = 30, far = -45 } = {}) {
  const top = pixTex(16, 16, PAINT.snowTop, 'deeptop').clone(); top.wrapS = top.wrapT = THREE.RepeatWrapping; top.needsUpdate = true;
  const side = pixTex(8, 10, (g) => ['#ffffff', '#f1f5fd', '#e3ebf8', '#d3dff3', '#c4d3ee', '#d6e1f5', '#c2d1ed', '#b3c6e8', '#a9bee4', '#9fb6df'].forEach((c, y) => noisy(g, 8, 1, c, 0.03, 950 + y, 0, y)), 'deepside');
  const sm = new THREE.MeshStandardMaterial({ map: side, roughness: 1, emissive: new THREE.Color('#5a6d99'), emissiveIntensity: 0.18 });
  const mk = () => { const t = top.clone(); t.needsUpdate = true; const tm = new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [sm, sm, tm, tm, sm, sm]); m.name = 'deepslab'; m.receiveShadow = true; m.userData.tex = t; parent.add(m); return m; };
  const B = [mk(), mk(), mk(), mk()];
  const set = (m, x0, x1, z0, z1, y = 0) => { m.visible = x1 > x0 + 0.01 && z1 > z0 + 0.01; if (!m.visible) return; m.scale.set(x1 - x0, depth, z1 - z0); m.position.set((x0 + x1) / 2, depth / 2 + y, (z0 + z1) / 2); m.userData.tex.repeat.set(x1 - x0, z1 - z0); m.userData.tex.offset.set(x0 % 1, -(z1 % 1)); };
  // pit＝{ x0, x1, z0, z1 }（世界座標）或 null；open＝0–1 前面那塊往下沉多少
  function cut(pit, open = 1) {
    const X0 = x - half, X1 = x + half; if (!pit || open <= 0) { set(B[0], X0, X1, far, near); for (const m of B.slice(1)) m.visible = false; return; }
    const z1 = THREE.MathUtils.lerp(pit.z0, pit.z1, open);
    set(B[0], X0, X1, far, pit.z0); set(B[1], X0, pit.x0, pit.z0, near); set(B[2], pit.x1, X1, pit.z0, near); set(B[3], pit.x0, pit.x1, z1, near);
  }
  cut(null); return { cut, depth };
}
