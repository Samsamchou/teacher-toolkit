// snowland.js — 第 4–6 幕共用的雪地森林（新版，Tripo 松樹、亮一級的藍色傍晚、極光）。
// The snowy forest shared by scenes 4–6 (new look: Tripo pines, a brighter blue dusk, aurora).
import * as THREE from 'three';
import { loadProp } from './models.js';
import { aurora, snow } from './kit.js';
import { pixTex, PAINT } from './voxel.js';
export const DUSK = { top: '#2c4a94', mid: '#6f95d2', bottom: '#dbe6f6', fog: '#b9cdea' };
export async function buildSnowland(scene, { x = 0, pines = null, snowCount = 1600, wind = 1.2 } = {}) {
  const g = new THREE.Group(); g.name = 'snowland'; scene.add(g);
  const tex = pixTex(16, 16, PAINT.snowTop, 'landsnow').clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(140, 140); tex.needsUpdate = true;
  const ground = new THREE.Mesh(new THREE.BoxGeometry(140, 1, 140), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); ground.position.set(x, -0.5, 0); ground.receiveShadow = true; ground.name = 'terrain-land'; g.add(ground);
  // 遠處的雪丘 / far snow hills
  const hill = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#e6eefb', roughness: 1 }), 260), o = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < 260; i++) { const a = i * 2.399, r = 34 + (i % 13) * 2.4, h = 1.5 + ((i * 37) % 11) * 0.5 + (r - 34) * 0.12; o.position.set(x + Math.cos(a) * r, h / 2 - 0.6, Math.sin(a) * r); o.scale.set(6, h, 6); o.updateMatrix(); hill.setMatrixAt(n++, o.matrix); }
  hill.name = 'terrain-hill'; hill.receiveShadow = true; hill.frustumCulled = false; g.add(hill);
  for (const [px, pz, h] of (pines || [[-6.5, -6, 8], [5.5, -8, 9.5], [-11, -2.5, 8], [11.5, -4, 8], [-2.5, -13, 10], [9.5, -14, 11], [-15, -10, 10], [15, -11, 9], [2, -18, 11], [-9, -18, 11], [17, -3, 9], [-18, -1, 9]])) { const p = await loadProp('../tripo/glb/pinetree.glb', h); p.position.set(x + px, 0, pz); p.rotation.y = px * 1.7; p.name = 'pine'; g.add(p); }
  const au = aurora(scene, { y: 42, z: -120 }); au.group.position.x = x; g.add(au.group);
  const sn = snow(scene, { count: snowCount, box: [26, 13, 22], center: [x, 0, 0], wind, size: 0.06, opacity: 0.9 }); g.add(sn.points);
  const hemi = new THREE.HemisphereLight('#cfe0ff', '#8d9cc0', 1.35); g.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', 2.0); key.position.set(x - 7, 12, 10); key.target.position.set(x, 0, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 60 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; g.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9fc4ff', 1.6); rim.position.set(x + 5, 8, -12); rim.target.position.set(x, 1, 0); g.add(rim, rim.target);   /* 輪廓光 / rim light */
  return { group: g, key, hemi, update: (t) => { sn.update(t); au.update(t + 5); } };
}
