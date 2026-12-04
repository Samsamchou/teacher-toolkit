// qunyu.js — 二水國小群育館（彩蛋用）。每個部位都照老師 12/02 拍的照片和影片（renders/egg-ref-photos.jpg ①–⑩）。
// Ershui Elementary's hall for the easter egg, built from the teacher's 12/02 photos and video (refs ①–⑩).
// 座標用公尺蓋，整組乘 U；舞台在 −z，觀眾面向 −z；正門在 x=x0（觀眾看過去的舞台左前方，影片 0:42 一進門左手邊就是舞台）。
// Built in metres and scaled by U. Stage at −z, audience faces −z; the main door is on the x0 wall at the stage end.
import * as THREE from 'three';
import { pixTex, noisy, px, rng } from './voxel.js';

export const U = 1.6;   /* 1 公尺 = 1.6 單位（Ken 2.2 單位 ≈ 1.4 公尺）/ 1 m = 1.6 units */
export const HALL = { x0: -13, x1: 13, z0: -17, z1: 17, h: 9.6, stageZ: -11.6, stageH: 1.1, galY: 4.0, galD: 2.6, galZ0: -12.4, backZ: 14.4,
  door: { z0: -12.0, z1: -8.0, h: 2.75 }, outY: -0.8 };
export const toWorld = (x, y, z) => new THREE.Vector3(x * U, y * U, z * U);

const C = { white: '#ebe8e1', wall: '#e4e0d8', pillar: '#4a342a', beige: '#cdbf98', rail: '#56392a', maroonFloor: '#5f2a26', green: '#26483f',
  ceil: '#efeeea', grid: '#c4c3bd', wood: '#8a4630', curtain: '#7b1628', gold: '#d6a63a', stageFloor: '#3c2b23', curtainBeige: '#d7c4a0',
  extWall: '#a87d86', extPink: '#b97c82', canopy: '#b7bbc2', granite: '#9b9b97', purple: '#665a76', hedge: '#a6c93c', brick: '#a6584a' };

function tiled(key, pw, ph, paint, rx, ry) { const t = pixTex(pw, ph, paint, key).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; }
const M = (map, o = {}) => new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : (o.color ?? 0xffffff), roughness: o.rough ?? 0.9, metalness: 0, transparent: !!o.alpha, alphaTest: o.alpha ? 0.5 : 0, side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, emissiveMap: o.emap ?? null });
const flat = (c, k = 0.06, seed = 3) => (g, w, h) => noisy(g, w, h, c, k, seed);
// 近看還是像素（放大用 Nearest），遠看用 mipmap＋非等向過濾，不會出現摩爾紋 / pixel-sharp up close, mipmapped far away (no moire)
const smoothFar = (t) => { t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };

export function buildQunyu(scene, { decor = true } = {}) {
  const G = new THREE.Group(); G.name = 'qunyu'; G.scale.setScalar(U); scene.add(G); const H = HALL;
  const add = (o, name) => { if (name) o.name = name; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); G.add(o); return o; };
  const box = (w, h, d, x, y, z, mat, name = 'hall-part') => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); return add(b, name); };
  const solid = (c, k, seed, rough) => M(pixTex(16, 16, flat(c, k, seed), `qy:${c}:${k}:${seed}`), { rough });
  const W = H.x1 - H.x0, D = H.z1 - H.z0;

  // ---------- 地板：紅棕外圈＋深綠球場（白線羽球場 3×2、黃線排球場）②④⑤ / floor ----------
  box(W + 0.6, 0.3, D + 0.6, 0, -0.15, 0, M(tiled('qyMaroon', 16, 16, flat(C.maroonFloor, 0.05, 41), W / 2, D / 2), { rough: 0.45 }), 'terrain-floor');
  const CX0 = -11, CX1 = 11, CZ0 = -8.4, CZ1 = 15.6, PPM = 10, CL = (CZ1 - CZ0) / 2;
  const court = pixTex((CX1 - CX0) * PPM, (CZ1 - CZ0) * PPM, (g, w, h) => {
    noisy(g, w, h, C.green, 0.05, 42);
    const L = (x0, z0, x1, z1, c = '#d9ded8') => { g.fillStyle = c; const a = Math.round((Math.min(x0, x1) - CX0) * PPM), b = Math.round((Math.min(z0, z1) - CZ0) * PPM); g.fillRect(a, b, Math.max(1, Math.round(Math.abs(x1 - x0) * PPM)), Math.max(1, Math.round(Math.abs(z1 - z0) * PPM))); };
    const gap = (22 - 3 * 6.1) / 4;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {   /* 羽球場（雙打外框 6.1×13.4）/ badminton courts */
      const x0 = CX0 + gap + c * (6.1 + gap), z0 = CZ0 + r * CL, x1 = x0 + 6.1, z1 = z0 + CL, zm = (z0 + z1) / 2;
      L(x0, z0, x1, z0 + 0.04); L(x0, z1 - 0.04, x1, z1); L(x0, z0, x0 + 0.04, z1); L(x1 - 0.04, z0, x1, z1);
      L(x0 + 0.46, z0, x0 + 0.5, z1); L(x1 - 0.5, z0, x1 - 0.46, z1);
      for (const s of [-1, 1]) { L(x0, zm + s * 1.98, x1, zm + s * 1.98 + 0.04); L(x0, s < 0 ? z0 + 0.76 : z1 - 0.8, x1, (s < 0 ? z0 + 0.76 : z1 - 0.8) + 0.04); L((x0 + x1) / 2 - 0.02, s < 0 ? z0 : zm + 1.98, (x0 + x1) / 2 + 0.02, s < 0 ? zm - 1.98 : z1); }
    }
    const Y = '#d4a62c', vx0 = -4.5, vx1 = 4.5, vz0 = -5.4, vz1 = 12.6;   /* 黃線（排球場 9×18）/ the yellow volleyball lines */
    L(vx0, vz0, vx1, vz0 + 0.05, Y); L(vx0, vz1 - 0.05, vx1, vz1, Y); L(vx0, vz0, vx0 + 0.05, vz1, Y); L(vx1 - 0.05, vz0, vx1, vz1, Y); L(vx0, (vz0 + vz1) / 2, vx1, (vz0 + vz1) / 2 + 0.05, Y);
    for (const s of [-1, 1]) L(vx0, (vz0 + vz1) / 2 + s * 3, vx1, (vz0 + vz1) / 2 + s * 3 + 0.05, Y);
  }, 'qyCourt');
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(CX1 - CX0, CZ1 - CZ0), M(court, { rough: 0.4 })); cm.rotation.x = -Math.PI / 2; cm.position.set((CX0 + CX1) / 2, 0.005, (CZ0 + CZ1) / 2); add(cm, 'terrain-court');

  // ---------- 天花板：白色方格＋圓罩吊燈 ②④⑤⑥ / ceiling grid and dome lamps ----------
  const ceilT = tiled('qyCeil', 12, 12, (g) => { noisy(g, 12, 12, C.ceil, 0.03, 43); px(g, 0, 0, C.grid, 12, 1); px(g, 0, 0, C.grid, 1, 12); }, W / 0.6, D / 0.6);
  box(W, 0.2, D, 0, H.h + 0.1, 0, M(ceilT, { rough: 1, emissive: 0xffffff, ei: 0.42, emap: ceilT }), 'hall-ceiling');
  const lampMat = new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: 0.35, metalness: 0 }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.3) });
  const lamps = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    const x = -7.5 + i * 5, z = -9 + j * 4.6, lg = new THREE.Group(); lg.position.set(x, H.h - 0.9, z);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), lampMat); stem.position.y = 0.45; lg.add(stem);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.34, 0.36, 8, 1, true), lampMat); dome.material.side = THREE.DoubleSide; lg.add(dome);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.3, 8), glow); bulb.rotation.x = Math.PI / 2; bulb.position.y = -0.17; bulb.name = 'sky-lamp'; lg.add(bulb); add(lg, 'hall-lamp'); lamps.push(bulb);
  }

  // ---------- 牆：兩側長牆（深咖啡方柱、白牆、上下兩層窗）⑤⑥；後牆 ④ / walls ----------
  const wallM = solid(C.wall, 0.025, 44, 0.95), pillarM = solid(C.pillar, 0.06, 45), beigeM = solid(C.beige, 0.05, 46), railM = solid(C.rail, 0.06, 47);
  const glassM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.3, 1.35) }), frameM = solid('#f3f2ee', 0.02, 48);
  const pleat = (c) => (g, w, h) => { noisy(g, w, h, c, 0.04, 49); for (let x = 0; x < w; x += 3) px(g, x, 0, c === C.curtain ? '#5a0f1d' : '#bda882', 1, h); };
  const curtainBeigeM = M(tiled('qyCurtB', 12, 16, pleat(C.curtainBeige), 2, 1), { rough: 1 });
  function windowOn(side, z, y0, w, h, { bars = false, curtain = true } = {}) {   /* side −1＝左牆 x0、+1＝右牆 x1 / a window on a long wall */
    const x = side < 0 ? H.x0 + 0.02 : H.x1 - 0.02, g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM); gl.position.set(0, h / 2, 0.01); gl.name = 'sky-window'; g.add(gl);
    for (const [bw, bh, bx, by] of [[w + 0.16, 0.1, 0, h + 0.03], [w + 0.16, 0.1, 0, -0.03], [0.1, h, -w / 2, h / 2], [0.1, h, w / 2, h / 2], [0.06, h, 0, h / 2], [w, 0.06, 0, h * 0.62]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.08), frameM); f.position.set(bx, by, 0.04); g.add(f); }
    if (bars) for (let k = 1; k < 8; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.025, h, 0.025), frameM); b.position.set(-w / 2 + k * w / 8, h / 2, 0.1); g.add(b); }
    if (curtain) for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.45, h + 0.3, 0.08), curtainBeigeM); c.position.set(s * (w / 2 + 0.05), h / 2 + 0.05, 0.14); g.add(c); }
    return add(g, 'hall-window');
  }
  const doorM = solid('#f1f0ec', 0.02, 50), doorGlass = new THREE.MeshStandardMaterial({ color: '#9fb6c4', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55 });
  function innerDoor(side, z, w = 1.6, h = 2.3) {   /* 一樓白色鋁門（上半玻璃）⑤⑥ / the white aluminium doors under the gallery */
    const x = side < 0 ? H.x0 + 0.03 : H.x1 - 0.03, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.04, h, 0.05), doorM); d.position.set(s * w / 4, h / 2, 0); g.add(d); const gl = new THREE.Mesh(new THREE.PlaneGeometry(w / 2 - 0.2, h * 0.42), doorGlass); gl.position.set(s * w / 4, h * 0.7, 0.03); g.add(gl); }
    const ex = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.1, 0.4) })); ex.position.set(0, h + 0.25, 0.03); ex.name = 'sky-exit'; g.add(ex);
    return add(g, 'hall-door');
  }
  // 長牆本體（正門處留洞）/ long walls, with the doorway cut on the x0 side
  for (const s of [-1, 1]) {
    const x = s < 0 ? H.x0 - 0.15 : H.x1 + 0.15;
    if (s < 0) { const d = H.door; box(0.3, H.h, d.z0 - H.z0, x, H.h / 2, (H.z0 + d.z0) / 2, wallM, 'hall-wall'); box(0.3, H.h, H.z1 - d.z1, x, H.h / 2, (d.z1 + H.z1) / 2, wallM, 'hall-wall'); box(0.3, H.h - d.h - 0.35, d.z1 - d.z0, x, (H.h + d.h + 0.35) / 2, (d.z0 + d.z1) / 2, wallM, 'hall-wall'); }
    else box(0.3, H.h, D, x, H.h / 2, 0, wallM, 'hall-wall');
    for (let k = 0; k < 7; k++) { const z = H.galZ0 + 1.6 + k * 4.6; if (s < 0 && z > H.door.z0 - 0.4 && z < H.door.z1 + 0.4) continue; box(0.5, H.h, 0.55, s < 0 ? H.x0 + 0.25 : H.x1 - 0.25, H.h / 2, z, pillarM, 'hall-pillar'); }
    for (let k = 0; k < 6; k++) { const z = H.galZ0 + 3.9 + k * 4.6; windowOn(s, z - 0.95, H.galY + 1.2, 1.7, 2.1, { bars: false }); windowOn(s, z + 0.95, H.galY + 1.2, 1.7, 2.1, { bars: false }); }
    for (let k = 0; k < 6; k++) { const z = H.galZ0 + 3.9 + k * 4.6; if (s < 0 && z < H.door.z1 + 1) continue; if (k % 2 === (s < 0 ? 1 : 0)) innerDoor(s, z); else windowOn(s, z, 0.9, 2.4, 1.6, { bars: true }); }
  }
  box(W, H.h, 0.3, 0, H.h / 2, H.z1 + 0.15, wallM, 'hall-wall'); box(W, H.h, 0.3, 0, H.h / 2, H.z0 - 0.15, wallM, 'hall-wall');
  // 後牆的窗、門 ④ / back wall windows and doors
  for (const x of [-8, -3, 3, 8]) { const g = new THREE.Group(); g.position.set(x, H.galY + 1.4, H.z1 - 0.02); g.rotation.y = Math.PI; const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), glassM); gl.name = 'sky-window'; gl.position.y = 0.7; g.add(gl); const f = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.08, 0.1), frameM); f.position.y = 1.44; g.add(f); add(g, 'hall-window'); }
  for (const x of [-9.5, -4.5, 6.5, 10]) { const g = new THREE.Group(); g.position.set(x, 0, H.z1 - 0.03); g.rotation.y = Math.PI; const d = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.05), doorM); d.position.y = 1.15; g.add(d); add(g, 'hall-door'); }
  box(10, 2.6, 0.06, 1, 1.3, H.z1 - 0.05, solid('#3a2a24', 0.05, 51), 'hall-panel');   /* 後牆一樓深咖啡色板 ④ / dark brown panels */

  // ---------- 二樓走廊：兩側＋後方，米黃帶＋壁扇＋咖啡色細欄杆 ②④⑤⑥ / the gallery ----------
  const galFloorM = solid('#d8d2c2', 0.04, 52), fanM = new THREE.MeshStandardMaterial({ color: '#d9d9d6', roughness: 0.6 }), fanBlue = new THREE.MeshStandardMaterial({ color: '#7d9fbf', roughness: 0.6 });
  function rail(x0, z0, x1, z1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.16), a = Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group(); g.position.set(x0, H.galY, z0); g.rotation.y = -a;
    const top = new THREE.Mesh(new THREE.BoxGeometry(L, 0.07, 0.09), railM); top.position.set(L / 2, 1.05, 0); g.add(top); const bot = new THREE.Mesh(new THREE.BoxGeometry(L, 0.05, 0.06), railM); bot.position.set(L / 2, 0.12, 0); g.add(bot);
    const bal = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.95, 0.025), railM, n); const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set((i + 0.5) * L / n, 0.57, 0); o.updateMatrix(); bal.setMatrixAt(i, o.matrix); } g.add(bal); return add(g, 'hall-rail'); }
  function fascia(x0, z0, x1, z1) { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group(); g.position.set((x0 + x1) / 2, H.galY - 0.42, (z0 + z1) / 2); g.rotation.y = -a;
    const f = new THREE.Mesh(new THREE.BoxGeometry(L, 0.84, 0.22), beigeM); g.add(f);
    for (let k = 1.4; k < L - 0.6; k += 2.9) { const fan = new THREE.Group(); fan.position.set(-L / 2 + k, -0.15, 0.24); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10), fanM); c.rotation.x = Math.PI / 2; fan.add(c); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), fanBlue); hub.rotation.x = Math.PI / 2; hub.position.z = 0.03; fan.add(hub); g.add(fan); }
    return add(g, 'hall-fascia'); }
  const GX0 = H.x0 + H.galD, GX1 = H.x1 - H.galD;
  const PZW = H.stageZ - 1.8;   /* 舞台牆的位置 / the stage wall line */
  for (const s of [-1, 1]) { const x = s < 0 ? GX0 : GX1, xm = s < 0 ? (H.x0 + GX0) / 2 : (H.x1 + GX1) / 2;
    box(H.galD, 0.3, H.backZ - PZW, xm, H.galY - 0.15, (PZW + H.backZ) / 2, galFloorM, 'hall-gallery'); fascia(x, H.galZ0, x, H.backZ); rail(x, H.galZ0, x, H.backZ);
    const r = H.galZ0 - PZW, cx = x + s * r; let px0 = x, pz0 = H.galZ0;
    for (let k = 1; k <= 4; k++) { const th = k / 4 * Math.PI / 2, px1 = cx - s * r * Math.cos(th), pz1 = H.galZ0 - r * Math.sin(th); const f = fascia(px0, pz0, px1, pz1); f.children[0].material = solid(C.white, 0.02, 62); rail(px0, pz0, px1, pz1); px0 = px1; pz0 = pz1; } }
  box(W, 0.3, H.z1 - H.backZ, 0, H.galY - 0.15, (H.z1 + H.backZ) / 2, galFloorM, 'hall-gallery'); fascia(GX0, H.backZ, GX1, H.backZ); rail(GX0, H.backZ, GX1, H.backZ);
  // 後方二樓的綠、橘、藍階梯座椅 ④ / the tiered seats on the back gallery: green, orange, blue
  const seatCols = ['#2f6fc2', '#e2772a', '#4f9a4a'];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const w = (GX1 - GX0) / 3; box(w, 0.35 * (r + 1), 0.55, GX0 + w * (k + 0.5), H.galY + 0.175 * (r + 1), H.backZ + 0.5 + r * 0.55, solid(seatCols[k], 0.05, 53 + k), 'hall-seats'); }
  for (const x of [GX0 + 0.2, GX1 - 0.2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, H.h, 12), solid(C.white, 0.02, 56)); c.position.set(x, H.h / 2, H.backZ + 0.3); add(c, 'hall-column'); }
  // 走廊下面的天花板＋冷氣、喇叭 ⑤⑥ / under-gallery ceiling, AC units and speakers
  const acM = solid('#f4f4f1', 0.02, 57), spkM = new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.5 });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z = H.galZ0 + 6 + k * 9.2, x = s < 0 ? H.x0 + 0.5 : H.x1 - 0.5; box(0.55, 1.6, 1.3, x, H.galY + 0.8, z, acM, 'hall-ac'); box(0.4, 0.55, 0.4, s < 0 ? H.x0 + 0.75 : H.x1 - 0.75, H.galY + 3.4, H.galZ0 + 1.6 + 4.6 * (2 * k + 1), spkM, 'hall-speaker'); }

  // ---------- 舞台 ③②⑥：木紋前板（兩端弧形）、酒紅布幕＋金流蘇、波浪垂幔、白色弧牆 / the stage ----------
  const woodT = (rx, ry) => tiled('qyWood', 16, 16, (g) => { noisy(g, 16, 16, C.wood, 0.05, 58); for (let y = 2; y < 16; y += 5) px(g, 0, y, '#6a3020', 16, 1); [[3, 4], [10, 9], [6, 13]].forEach(([x, y]) => px(g, x, y, '#8d4a30', 4, 1)); }, rx, ry);
  const SX = 11.2, SZ = H.stageZ, SH = H.stageH;
  box(2 * SX, SH, 0.2, 0, SH / 2, SZ, M(woodT(12, 1), { rough: 0.5 }), 'hall-stagefront');
  const SR = 1.4; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const a = (k + 0.5) / 7 * Math.PI / 2; const b = box(0.36, SH, 0.2, s * (SX + Math.sin(a) * SR), SH / 2, SZ - SR * (1 - Math.cos(a)), M(woodT(0.4, 1), { rough: 0.5 }), 'hall-stagefront'); b.rotation.y = -s * a; }
  box(2 * SX, SH, SZ - H.z0, 0, SH / 2 - 0.02, (SZ + H.z0) / 2 - 0.1, solid(C.stageFloor, 0.05, 59), 'hall-stage'); for (const s of [-1, 1]) box(SR, SH, SZ - SR - H.z0, s * (SX + SR / 2), SH / 2 - 0.02, (SZ - SR + H.z0) / 2, solid(C.stageFloor, 0.05, 59), 'hall-stage');
  const curtT = (rx, ry) => tiled('qyCurt', 12, 16, pleat(C.curtain), rx, ry), curtM = (rx, ry) => M(curtT(rx, ry), { rough: 1 });
  const goldM = M(tiled('qyGold', 8, 4, (g) => { noisy(g, 8, 4, C.gold, 0.08, 60); for (let x = 0; x < 8; x += 2) px(g, x, 3, '#a87a1e', 1, 1); }, 40, 1), { rough: 0.6 });
  const PW = 16.4, PH = 5.6, PZ = SZ - 1.6;   /* 舞台口寬、高、布幕位置 / proscenium */
  box(PW + 4, 0.1, 0.12, 0, SH + 0.05, PZ + 0.3, goldM, 'hall-stage');
  box(PW + 3.4, H.h - SH - PH, 0.25, 0, SH + PH + (H.h - SH - PH) / 2, PZ, curtM(30, 3), 'hall-valance');   /* 最上面的直褶布幔 / the top pleated valance */
  box(PW + 3.4, 0.16, 0.3, 0, SH + PH + 0.08, PZ + 0.02, goldM, 'hall-fringe');
  const swag = pixTex(256, 48, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 0; k < 8; k++) { const x0 = k * 32; g.fillStyle = C.curtain; g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(x0 + 16, 64, x0 + 32, 0); g.fill(); g.strokeStyle = C.gold; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, 2); g.quadraticCurveTo(x0 + 16, 62, x0 + 32, 2); g.stroke(); g.fillStyle = '#5a0f1d'; for (let y = 2; y < 24; y += 6) g.fillRect(x0 + 6, y, 20, 1); } }, 'qySwag');
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(PW - 1, 1.3), M(swag, { alpha: true, rough: 1, side: THREE.DoubleSide })); sw.position.set(0, SH + PH - 0.65, PZ + 0.24); add(sw, 'hall-swag');   /* 12/03 審片：原本和兩側布幕正面同一個深度（PZ+0.2），金色垂幔閃成條紋 → 往前 4 公分 / it z-fought with the side curtains */
  for (const s of [-1, 1]) { box(2.6, PH, 0.3, s * (PW / 2 - 1.0), SH + PH / 2, PZ + 0.05, curtM(5, 2), 'hall-curtain'); box(0.1, PH, 0.32, s * (PW / 2 - 1.0) + (s < 0 ? 1.3 : -1.3), SH + PH / 2, PZ + 0.06, goldM, 'hall-fringe'); }
  box(PW, PH + 1, 0.2, 0, SH + (PH + 1) / 2, H.z0 + 0.6, curtM(26, 2), 'hall-backcurtain');
  // 舞台兩旁：白色弧牆往上包住舞台口 ②；右側柱子金色直條（照片上是金色大字，不寫字）⑥ / white curved walls beside the stage
  for (const s of [-1, 1]) {
    const xi = s * (PW / 2 + 1.7), xo = s < 0 ? H.x0 : H.x1;
    box(Math.abs(xo - xi), H.h, 0.4, (xi + xo) / 2, H.h / 2, PZ - 0.2, solid(C.white, 0.02, 61), 'hall-procwall');
    box(0.36, H.h - SH, 0.5, xi, SH + (H.h - SH) / 2, PZ + 0.05, solid('#cfc9bc', 0.03, 63), 'hall-procpillar');
    box(Math.abs(xo - xi) - 0.4, H.galY - 0.1, 0.25, (xi + xo) / 2 - s * 0.2, (H.galY - 0.1) / 2, PZ + 0.1, curtM(6, 2), 'hall-sidecurtain'); box(Math.abs(xo - xi) - 0.4, 0.12, 0.3, (xi + xo) / 2 - s * 0.2, 0.06, PZ + 0.12, goldM, 'hall-fringe');
    if (s > 0) for (let k = 0; k < 7; k++) box(0.12, 0.34, 0.06, xi - 0.0, 1.6 + k * 0.42, PZ + 0.47, M(null, { color: '#d9a83a', rough: 0.4 }), 'hall-goldtext');
  }
  // 舞台上：左邊白色壓克力講台、右邊木講桌、右後方白色投影幕 ③ / the props on the stage
  const acry = new THREE.Group(); acry.position.set(-1.4, SH, SZ - 1.0);   /* 12/03 審片：原本在 x −4.2，剛好在 Santa 頭後面像天線 / it read as an antenna on Santa's hat */
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), M(null, { color: '#f4f6f8', rough: 0.2 })); b.position.set(s * (0.16 + 0.1 * Math.sin(k / 5 * Math.PI)), 0.1 + k * 0.2, 0); acry.add(b); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.45), M(null, { color: '#e8eef2', rough: 0.15 })); top.position.set(0, 1.25, 0); top.rotation.x = -0.25; acry.add(top); add(acry, 'hall-podium');
  box(0.9, 1.15, 0.6, 6.6, SH + 0.575, SZ - 1.6, M(woodT(1, 1), { rough: 0.5 }), 'hall-lectern');
  box(2.4, 2.6, 0.05, 5.5, SH + 2.3, H.z0 + 1.0, solid('#f5f5f3', 0.01, 64), 'hall-screen');
  // 舞台前：白色小櫃子、小木椅 ③② / the white cabinet and small wooden chair in front of the stage
  box(0.75, 1.15, 0.5, -9.6, 0.575, SZ + 0.45, solid('#ece9e0', 0.02, 65), 'hall-cabinet');
  const chair = new THREE.Group(); chair.position.set(-10.6, 0, SZ + 0.5); const cw = M(woodT(0.3, 0.3), { rough: 0.6 });
  for (const [w, h, d, x, y, z] of [[0.42, 0.04, 0.4, 0, 0.42, 0], [0.04, 0.42, 0.04, -0.18, 0.21, -0.17], [0.04, 0.42, 0.04, 0.18, 0.21, -0.17], [0.04, 0.42, 0.04, -0.18, 0.21, 0.17], [0.04, 0.42, 0.04, 0.18, 0.21, 0.17], [0.04, 0.4, 0.04, -0.18, 0.62, -0.18], [0.04, 0.4, 0.04, 0.18, 0.62, -0.18], [0.4, 0.06, 0.03, 0, 0.66, -0.18], [0.4, 0.06, 0.03, 0, 0.8, -0.18]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cw); p.position.set(x, y, z); chair.add(p); }
  add(chair, 'hall-chair');

  // ---------- 聖誕布置：後幕中間原本國旗的位置改成大花圈＋兩條花圈帶（規格卡已確認）/ Christmas decor where the flag hangs ----------
  const decorG = new THREE.Group(); decorG.name = 'hall-decor'; G.add(decorG); decorG.visible = decor;
  { const wr = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.28, 6, 16), M(pixTex(16, 16, (g) => { noisy(g, 16, 16, '#1f6b3a', 0.18, 66); const r = rng(3); for (let i = 0; i < 10; i++) px(g, (r() * 16) | 0, (r() * 16) | 0, '#c8202c'); }, 'qyWreath'))); wr.position.set(0, SH + 3.6, H.z0 + 0.85); decorG.add(wr);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.12), M(null, { color: '#d0202e', rough: 0.6 })); bow.position.set(0, SH + 2.85, H.z0 + 1.05); decorG.add(bow);
    for (const s of [-1, 1]) { const gar = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.12, 5, 14, Math.PI), M(pixTex(16, 16, (g) => noisy(g, 16, 16, '#24753f', 0.2, 67), 'qyGar'))); gar.rotation.z = Math.PI; gar.position.set(s * 4.2, SH + 4.6, H.z0 + 0.8); decorG.add(gar); } }

  // ---------- 正門（室內那面）＋門外：灰色石階、雨遮、紫紅外牆 ①⑦⑧⑨⑩ / the main door and the outside ----------
  const d = H.door, dw = d.z1 - d.z0, DX = H.x0 - 0.15;
  const alu = M(null, { color: '#c9ccd0', rough: 0.35 }), clearGlass = new THREE.MeshStandardMaterial({ color: '#a9c3d1', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.35 });
  const doorG = new THREE.Group(); doorG.position.set(DX, 0, (d.z0 + d.z1) / 2); add(doorG, 'hall-maindoor');
  const fr = (w, h, x, y, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, w), alu); m.position.set(0, y, z + x); doorG.add(m); };
  fr(dw + 0.1, 0.1, 0, d.h); fr(dw + 0.1, 0.04, 0, -0.012);   /* 門檻和地板一樣平（腳踩過不會穿過）/ flush threshold */ fr(0.1, d.h, -dw / 2, d.h / 2); fr(0.1, d.h, dw / 2, d.h / 2); fr(0.08, d.h, -dw / 4, d.h / 2); fr(0.08, d.h, dw / 4, d.h / 2); fr(dw, 0.08, 0, d.h - 0.45);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, d.h - 0.5, dw / 4 - 0.1), clearGlass); p.position.set(0, (d.h - 0.5) / 2 + 0.05, s * dw * 3 / 8); doorG.add(p);
    const cu = new THREE.Mesh(new THREE.BoxGeometry(0.06, d.h - 0.6, dw / 4 - 0.25), curtainBeigeM); cu.position.set(0.12, (d.h - 0.6) / 2 + 0.1, s * dw * 3 / 8); doorG.add(cu); }
  const tr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, dw - 0.1), clearGlass); tr.position.set(0, d.h - 0.22, 0); doorG.add(tr);
  // 兩扇門：左扇（靠舞台）白色下半板＋上半玻璃、右扇整片玻璃；鉸鏈在外側，往室內開 / two leaves hinged at their outer edges, opening inward
  const leaves = [];
  for (const s of [-1, 1]) { const hinge = new THREE.Group(); hinge.position.set(0.0, 0, s * dw / 4); doorG.add(hinge); const lw = dw / 4 - 0.02, leaf = new THREE.Group(); leaf.position.set(0, 0, -s * lw / 2); hinge.add(leaf);
    const rimM = s < 0 ? doorM : alu; for (const [h, y] of [[0.1, d.h - 0.5], [0.1, 0.05]]) { const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, lw), rimM); r2.position.y = y; leaf.add(r2); }
    for (const zz of [-lw / 2, lw / 2]) { const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, d.h - 0.5, 0.07), rimM); r2.position.set(0, (d.h - 0.5) / 2, zz); leaf.add(r2); }
    if (s < 0) { const low = new THREE.Mesh(new THREE.BoxGeometry(0.05, (d.h - 0.5) * 0.52, lw), M(tiled('qyDoorLow', 8, 16, (g) => { noisy(g, 8, 16, '#f3f2ee', 0.02, 68); for (let x = 1; x < 8; x += 2) px(g, x, 0, '#dedcd4', 1, 16); }, 1, 1))); low.position.y = (d.h - 0.5) * 0.26 + 0.05; leaf.add(low);
      const up = new THREE.Mesh(new THREE.BoxGeometry(0.03, (d.h - 0.5) * 0.44, lw - 0.1), clearGlass); up.position.y = (d.h - 0.5) * 0.76; leaf.add(up); }
    else { const gl = new THREE.Mesh(new THREE.BoxGeometry(0.03, d.h - 0.6, lw - 0.1), clearGlass); gl.position.y = (d.h - 0.5) / 2 + 0.03; leaf.add(gl); }
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.05), alu); handle.position.set(0.05, 1.05, -s * (lw / 2 - 0.12)); leaf.add(handle);
    leaves.push({ hinge, s }); }
  // 門外：平台＋4 階石階、灰色雨遮＋燈管、右邊紫灰柱、紫紅外牆、窗（白鐵窗）、二樓窗＋冷氣 ①⑩ / outside the door
  const OY = H.outY, ext = new THREE.Group(); ext.name = 'hall-exterior'; G.add(ext);
  const xb = (w, h, dd, x, y, z, mat, name = 'ext-part') => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; b.name = name; ext.add(b); return b; };
  const graniteM = M(tiled('qyGranite', 16, 16, (g) => { noisy(g, 16, 16, C.granite, 0.12, 69); const r = rng(6); for (let i = 0; i < 24; i++) px(g, (r() * 16) | 0, (r() * 16) | 0, i % 2 ? '#6f6f6c' : '#c4c4c0'); }, 4, 4), { rough: 0.7 });
  const zc = (d.z0 + d.z1) / 2, ewx0 = H.x0 - 0.45, ex0 = ewx0 - 0.15, RISE = -OY / 5;
  xb(1.7, -OY, 6.4, ex0 - 0.85, OY / 2, zc, graniteM, 'terrain-landing');
  for (let k = 0; k < 4; k++) { const top = -(k + 1) * RISE; xb(0.34, top - OY, 6.4, ex0 - 1.7 - 0.17 - k * 0.34, (top + OY) / 2, zc, graniteM, 'terrain-step'); }
  const extM = M(tiled('qyExt', 16, 16, flat(C.extWall, 0.025, 70), 3, 3), { rough: 0.95 });
  const ewx = ewx0, EH = 9.0;
  xb(0.3, EH - OY, d.z0 - 2.6 - (-24), ewx, (EH + OY) / 2, (d.z0 - 2.6 - 24) / 2, extM, 'ext-wall');
  xb(0.3, EH - OY, 24 - (d.z1 + 2.6), ewx, (EH + OY) / 2, (d.z1 + 2.6 + 24) / 2, extM, 'ext-wall');
  xb(0.3, EH - d.h, d.z1 - d.z0 + 5.2, ewx, (EH + d.h) / 2, zc, extM, 'ext-wall');
  for (const s of [-1, 1]) xb(0.3, d.h - OY, 2.6 - 0.0, ewx, (d.h + OY) / 2, zc + s * (dw / 2 + 1.3), extM, 'ext-wall');
  xb(0.5, d.h + 0.6 - OY, 0.7, ewx - 0.12, (d.h + 0.6 + OY) / 2, d.z1 + 0.45, solid(C.purple, 0.05, 71), 'ext-pillar');
  xb(1.8, 1.5, 5.6, ewx - 0.9, d.h + 0.45 + 0.75, zc - 0.1, M(tiled('qyCanopy', 16, 16, flat(C.canopy, 0.07, 72), 2, 1), { rough: 0.95 }), 'ext-canopy');
  xb(0.08, 0.06, 1.3, ewx - 0.75, d.h + 0.4, zc - 0.1, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.3, 1.25) }), 'sky-tube');
  xb(0.06, 0.55, d.z1 - d.z0 + 0.4, ewx - 0.18, d.h + 0.18, zc, solid('#d8c9b0', 0.04, 73), 'ext-header');
  const barWin = (z, y, w, h) => { const g = new THREE.Group(); g.position.set(ewx - 0.16, y, z); const gl = new THREE.Mesh(new THREE.BoxGeometry(0.02, h, w), M(null, { color: '#5a6670', rough: 0.2 })); gl.position.y = h / 2; g.add(gl);
    for (let k = 0; k <= 8; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.05), frameM); b.position.set(-0.05, h / 2, -w / 2 + k * w / 8); g.add(b); } for (const yy of [0, h / 2, h]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, w), frameM); b.position.set(-0.05, yy, 0); g.add(b); } ext.add(g); return g; };
  barWin(d.z0 - 2.0, 0.6, 1.2, 1.6); barWin(d.z1 + 2.2, 0.6, 1.6, 1.9); barWin(zc, 4.7, 4.2, 1.2); barWin(d.z1 + 2.2, 3.9, 1.6, 2.4); barWin(d.z0 - 2.0, 3.9, 1.2, 2.4);
  xb(0.5, 0.6, 0.7, ewx - 0.45, 5.25, zc + 1.4, acM, 'ext-ac');
  for (let k = 0; k < 4; k++) xb(0.12, 1.3, 1.1, ewx - 0.08, 6.6, zc - 1.8 + k * 1.2, solid('#874049', 0.05, 74 + k), 'ext-panel');   /* 二樓窗上方 4 片方板 ① / four recessed panels above */
  xb(0.36, 0.7, 50, ewx - 0.05, EH - 0.35, 0, M(tiled('qyBand', 16, 16, flat('#a7b6c6', 0.06, 78), 30, 1), { rough: 0.95 }), 'ext-band');   /* 屋頂邊淺藍灰帶 ⑦⑧⑨ */
  // 牆上淺藍方框＋粉紅菱形 ⑧⑨、波浪壁畫 ⑨ / the blue square with a pink diamond, and the pastel wave mural
  const emb = pixTex(16, 16, (g) => { noisy(g, 16, 16, '#9fb8d6', 0.05, 79); g.fillStyle = '#e59aa0'; g.beginPath(); g.moveTo(8, 2); g.lineTo(14, 8); g.lineTo(8, 14); g.lineTo(2, 8); g.fill(); }, 'qyEmb');
  for (const z of [d.z0 - 8, d.z1 + 7, -20]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), M(emb)); e.rotation.y = -Math.PI / 2; e.position.set(ewx - 0.16, 7.4, z); ext.add(e); }
  const mural = pixTex(64, 16, (g) => { noisy(g, 64, 16, '#f1e3c6', 0.03, 80); g.fillStyle = '#86bde3'; g.beginPath(); g.moveTo(0, 16); for (let x = 0; x <= 64; x += 4) g.lineTo(x, 10 + Math.sin(x / 9) * 3); g.lineTo(64, 16); g.fill(); g.fillStyle = '#f3c65a'; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= 64; x += 4) g.lineTo(x, 5 + Math.sin(x / 7 + 1) * 2); g.lineTo(64, 0); g.fill(); g.fillStyle = '#ef9fb0'; g.fillRect(40, 0, 3, 16); }, 'qyMural');
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), M(mural)); m.rotation.y = -Math.PI / 2; m.position.set(ewx - 0.16, 1.1, d.z1 + 7.5); ext.add(m); }
  // 地面：紅磚步道＋黃綠樹叢（片中世界有雪：薄薄一層）⑦⑧ / the brick path and yellow-green hedges, lightly snowed
  const brickT = tiled('qyBrick', 16, 16, (g) => { noisy(g, 16, 16, '#b8aca4', 0.04, 86); const r = rng(9), cols = ['#a2645a', '#99706a', '#ab6a60', '#94675f', '#8f7a74'];   /* 紅磚、灰紅磚，交錯排（照片⑦）＋薄雪 / staggered red and grey-red pavers, lightly snowed */
    for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? -4 : 0; x < 16; x += 8) { const c = cols[(r() * 5) | 0]; for (let yy = y; yy < y + 3; yy++) for (let xx = Math.max(0, x); xx < Math.min(16, x + 7); xx++) px(g, xx, yy, c); }
    for (let k = 0; k < 26; k++) px(g, (r() * 16) | 0, (r() * 16) | 0, k % 3 ? '#eef2f8' : '#dfe6ef'); }, 75, 107);
  smoothFar(brickT); xb(42, 0.2, 60, ex0 - 21, OY - 0.1, 0, M(brickT, { rough: 0.85 }), 'terrain-brick');   /* 12/03 審片：遠處紅磚出現同心圓波紋（摩爾紋）→ 遠處用 mipmap / moire rings in the distance */
  { const far = tiled('qyBrickFar', 16, 16, (g) => { noisy(g, 16, 16, '#a26a60', 0.05, 87); const r = rng(10); for (let k = 0; k < 18; k++) px(g, (r() * 16) | 0, (r() * 16) | 0, '#e8eef6'); }, 160, 200);
    smoothFar(far); xb(320, 0.2, 400, ex0 - 21, OY - 0.12, 0, M(far, { rough: 0.9 }), 'terrain-far'); }   /* 12/03 審片：紅磚地只有 42×60 公尺，遠景的樹和大樓底下沒有地 → 外面再鋪一大片 / a large ground under the far trees and buildings */
  const hedgeM = M(tiled('qyHedge', 16, 16, (g) => { noisy(g, 16, 16, C.hedge, 0.18, 85); const r = rng(4); for (let i = 0; i < 20; i++) px(g, (r() * 16) | 0, (r() * 16) | 0, i % 3 ? '#7fa52a' : '#d8e86a'); px(g, 0, 0, '#f2f6ff', 16, 2); }, 6, 1), { rough: 1 });
  for (const [z0, z1] of [[-24, d.z0 - 3.0], [d.z1 + 3.0, 24]]) xb(1.0, 0.85, z1 - z0, ewx - 0.75, OY + 0.42, (z0 + z1) / 2, hedgeM, 'ext-hedge');

  // ---------- 光線：白天，從兩側大窗戶進來 ②⑤⑥ / daylight through the side windows ----------
  const hemi = new THREE.HemisphereLight('#fffaf0', '#d9cfbf', 1.35), sun = new THREE.DirectionalLight('#fff1d6', 1.6); sun.position.set(12, 30, 30);   /* 照片①正門在陰影裡（太陽在館的另一邊）/ the main door is in shade in photo ① */ sun.target.position.set(0, 0, 0); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 140 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight('#e8f0ff', 0.45); fill.position.set(20, 18, -12);
  scene.add(hemi, sun, sun.target, fill);
  sun.position.multiplyScalar(U); fill.position.multiplyScalar(U); sun.shadow.camera.left *= U; sun.shadow.camera.right *= U; sun.shadow.camera.top *= U; sun.shadow.camera.bottom *= U; sun.shadow.camera.far *= U; sun.shadow.camera.updateProjectionMatrix();
  // dim 0–1：倒數時館內變暗；door 0–1：右扇門打開 / dim the hall for the countdown; open the right leaf
  function set({ dim = 0, door = 0, doorL = 0 } = {}) {   /* doorL＝左扇也打開（Santa 帶大袋子進門）/ also open the left leaf */
    hemi.intensity = 1.35 * (1 - 0.55 * dim); sun.intensity = 1.6 * (1 - 0.6 * dim); fill.intensity = 0.45 * (1 - 0.5 * dim); lamps.forEach(l => l.visible = dim < 0.5);
    for (const { hinge, s } of leaves) hinge.rotation.y = s > 0 ? -door * 1.6 : doorL * 1.6;
  }
  set({});
  return { group: G, set, leaves, ext, decor: decorG, U };
}
