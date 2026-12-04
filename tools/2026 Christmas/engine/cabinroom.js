// cabinroom.js — 第 7–8 幕的小木屋室內：原木牆、木地板、可以開的門、窗外的雪光；亮暗由 set({ warm, door }) 控制。
// The cabin interior for scenes 7–8: log walls, plank floor, a door that opens, and lighting driven by set({ warm, door }).
// 房間：x −5…5、z −4（後牆，壁爐靠這面）…4（前面沒有牆，鏡頭從這邊拍）；門在右牆 x=5、z −0.2…1.4。
import * as THREE from 'three';
import { pixTex, noisy, px } from './voxel.js';
export const ROOM = { x0: -5, x1: 5, z0: -4, z1: 4, h: 4.6, doorZ: [-0.55, 1.75], doorH: 3.5 };
export function buildCabinRoom(scene) {
  const g = new THREE.Group(); g.name = 'cabinroom'; scene.add(g); const R = ROOM;
  const tex = (key, w, h, fn, rx, ry) => { const t = pixTex(w, h, fn, key).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
  const logP = (g2) => { noisy(g2, 16, 16, '#8a5a33', 0.07, 31); px(g2, 0, 0, '#5d3a1f', 16, 1); px(g2, 0, 15, '#6e4526', 16, 1); for (let i = 0; i < 5; i++) px(g2, (i * 5 + 2) % 16, 4 + (i * 3) % 9, '#74492a', 3, 1); };
  const plank = (g2) => { noisy(g2, 16, 16, '#a9743f', 0.06, 32); px(g2, 0, 0, '#7a4f27', 1, 16); px(g2, 8, 0, '#8a5a30', 1, 16); px(g2, 0, 7, '#8a5a30', 8, 1); px(g2, 8, 12, '#8a5a30', 8, 1); };
  const mat = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  const box = (w, h, d, x, y, z, m, name = 'room-wall') => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; b.castShadow = true; b.name = name; g.add(b); return b; };
  const W = R.x1 - R.x0, D = R.z1 - R.z0;
  box(W + 1, 0.5, D + 1, 0, -0.25, 0, mat(tex('cabfloor', 16, 16, plank, W / 2, D / 2)), 'terrain-floor');
  box(W + 1, R.h, 0.5, 0, R.h / 2, R.z0 - 0.25, mat(tex('cablogB', 16, 16, logP, W / 2, R.h / 0.5 / 2)));                       /* 後牆 / back wall */
  box(0.5, R.h, D, R.x0 - 0.25, R.h / 2, 0, mat(tex('cablogL', 16, 16, logP, D / 2, R.h / 0.5 / 2)));                            /* 左牆 / left wall */
  const rm = mat(tex('cablogR', 16, 16, logP, 1.6, R.h / 0.5 / 2)), [d0, d1] = R.doorZ;                                          /* 右牆留門洞 / right wall with the doorway */
  box(0.5, R.h, d0 - R.z0, R.x1 + 0.25, R.h / 2, (R.z0 + d0) / 2, rm); box(0.5, R.h, R.z1 - d1, R.x1 + 0.25, R.h / 2, (d1 + R.z1) / 2, rm); box(0.5, R.h - R.doorH, d1 - d0, R.x1 + 0.25, (R.h + R.doorH) / 2, (d0 + d1) / 2, rm);
  // 門：鉸鏈在 z=d0 那一側，往屋外（+x）開 / the door, hinged at z = d0, opening outward
  const hinge = new THREE.Group(); hinge.position.set(R.x1 + 0.12, 0, d0); g.add(hinge);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, R.doorH, d1 - d0), mat(tex('cabdoor2', 16, 16, (g2) => { noisy(g2, 16, 16, '#6e4824', 0.06, 33); px(g2, 5, 0, '#523418', 1, 16); px(g2, 10, 0, '#523418', 1, 16); }, 1, 2))); door.position.set(0, R.doorH / 2, (d1 - d0) / 2); door.castShadow = true; door.name = 'room-door'; hinge.add(door);
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.14), new THREE.MeshStandardMaterial({ color: '#e8c35a', roughness: 0.5 })); knob.position.set(-0.12, 1.5, d1 - d0 - 0.25); hinge.add(knob);
  // 門外：雪地和雪光 / outside the door: snow and its cold light
  box(8, 0.5, 10, R.x1 + 4.5, -0.25, 0.6, new THREE.MeshStandardMaterial({ color: '#eef3fb', roughness: 1 }), 'terrain-out');
  const outGlow = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.86, 1.15) })); outGlow.rotation.y = -Math.PI / 2; outGlow.position.set(R.x1 + 8, 3, 0.6); outGlow.name = 'sky-out'; g.add(outGlow);
  // 燈光 / lights
  const cold = new THREE.HemisphereLight('#7f9be0', '#1a2340', 0.5), warmA = new THREE.HemisphereLight('#ffe2b8', '#8a5a3a', 0), key = new THREE.DirectionalLight('#ffd9a8', 0); key.position.set(-2, 7, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 30 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02;
  const coldKey = new THREE.DirectionalLight('#8fb0ff', 0.55); coldKey.position.set(-3, 6, 9);
  const doorLight = new THREE.SpotLight('#cfe2ff', 0, 16, 0.5, 0.6, 1.0); doorLight.position.set(R.x1 + 3.5, 2.6, (d0 + d1) / 2); doorLight.target.position.set(R.x1 - 4, 0, (d0 + d1) / 2); doorLight.castShadow = true; doorLight.shadow.mapSize.set(1024, 1024);
  const fire = new THREE.PointLight('#ff9a3c', 0, 14, 1.3);
  g.add(cold, warmA, key, coldKey, doorLight, doorLight.target, fire);
  // warm 0–1：房間由冷藍變暖橘；door 0–1：門打開多少；flick＝火光閃動用的時間 / warm, door opening, flicker time
  function set({ warm = 0, door: dk = 0, t = 0, firePos = null } = {}) {
    hinge.rotation.y = -dk * 1.9; cold.intensity = 0.5 * (1 - warm) + 0.12; coldKey.intensity = 0.55 * (1 - warm); warmA.intensity = 1.25 * warm; key.intensity = 1.5 * warm;
    doorLight.intensity = dk * 60 * (1 - warm * 0.6); if (firePos) fire.position.copy(firePos); fire.intensity = warm * (16 + Math.sin(t * 11) * 2 + Math.sin(t * 23) * 1.2);
  }
  set({}); return { group: g, set, hinge, door, fire };
}
// 火：一疊會跳動的方塊火焰，k＝0–1 火的大小 / block flames, k = size
export function makeFire(parent, n = 16) {
  const g = new THREE.Group(); g.name = 'sky-fire'; parent.add(g); const cols = ['#ffe36a', '#ffb23a', '#ff7a2a', '#ff5a1a'];
  const bs = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % 4]).multiplyScalar(1.5), transparent: true })); m.name = 'sky-fire'; g.add(m); return m; });
  const update = (t, k) => { g.visible = k > 0.01; bs.forEach((m, i) => { const ph = (t * (1.3 + (i % 5) * 0.22) + i * 0.37) % 1, col = (i % 4) - 1.5, row = (i >> 2); m.position.set(col * 0.17 * (0.6 + 0.4 * k) + Math.sin(t * 7 + i) * 0.03, ph * (0.25 + 0.5 * k) + row * 0.02, Math.cos(i * 2.1) * 0.1); m.scale.setScalar(Math.max(0.01, (1 - ph) * (0.5 + 0.9 * k))); m.material.opacity = 1 - ph * 0.7; }); };
  update(0, 0); return { group: g, update };
}
