// stairs.js — 有輪子的木階梯（像圖書館的取書梯）：最上面是平台，往 +z 一階一階下來。
// A wheeled wooden staircase (like library steps): a platform on top, descending toward +z.
import * as THREE from 'three';
export function stairs(top, { w = 1.25, plat = 1.0, rise = 0.29, run = 0.3 } = {}) {
  const g = new THREE.Group(); g.name = 'stairs'; const wood = new THREE.MeshStandardMaterial({ color: '#a9743c', roughness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: '#7a4f27', roughness: 0.9 }), tyre = new THREE.MeshStandardMaterial({ color: '#2b2b33', roughness: 0.9 });
  const add = (a, b, c, x, y, z, m, rx = 0) => { const k = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); k.position.set(x, y, z); k.rotation.x = rx; k.castShadow = true; k.receiveShadow = true; k.name = 'stairs'; g.add(k); return k; };
  const n = Math.round(top / rise) - 1, r = top / (n + 1), D = plat + n * run;
  add(w, 0.1, plat, 0, top - 0.05, plat / 2, wood); for (let i = 1; i <= n; i++) add(w, 0.08, run + 0.04, 0, top - i * r - 0.04, plat + (i - 0.5) * run, wood);
  const len = Math.hypot(n * run, n * r), ang = Math.atan2(r, run);
  for (const s of [-1, 1]) { add(0.09, 0.2, len + 0.2, s * (w / 2 + 0.02), top - 0.16 - n * r / 2, plat + n * run / 2, dark, ang);
    add(0.12, top - 0.2, 0.12, s * (w / 2 - 0.06), (top - 0.2) / 2 + 0.15, 0.08, dark); add(0.12, top - 0.2, 0.12, s * (w / 2 - 0.06), (top - 0.2) / 2 + 0.15, plat - 0.08, dark);
    add(0.06, 0.12, plat + n * run - 0.3, s * (w / 2 - 0.06), 0.28, (plat + n * run - 0.3) / 2, dark);
    for (const z of [0.1, D - 0.35]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 10), tyre); wh.rotation.z = Math.PI / 2; wh.position.set(s * (w / 2 + 0.02), 0.15, z); wh.castShadow = true; wh.name = 'stairs'; g.add(wh); } }
  add(w - 0.1, 0.1, 0.06, 0, top * 0.5, 0.06, dark); g.userData = { top, plat, D, w }; return g;
}
