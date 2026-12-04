// themetrees.js — 彩蛋校園路旁的 7 棵主題聖誕樹：雪松（Tripo pinetree）掛滿同一種小裝飾＋彩燈＋樹頂星星。
// The 7 themed trees along the campus path: the snowy pine (Tripo) covered in one kind of mini ornament, plus lights and a top star.
// kind: stocking｜candycane｜bell｜snowman｜star｜reindeer｜gift。裝飾用 InstancedMesh（同一個模型很多份），鈴鐺用程式方塊。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { matte } from './models.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const cache = new Map();
// 模型 → 一份「單位高度」的幾何＋材質＋矩陣（底部在 0、置中）/ a model normalised to height 1 for instancing
async function unitModel(name) {
  if (cache.has(name)) return cache.get(name);
  const g = (await new GLTFLoader().loadAsync(`../tripo/glb/${name}.glb`)).scene; matte(g); g.updateMatrixWorld(true);
  const parts = []; g.traverse(o => { if (o.isMesh) parts.push(o); });
  const b = new THREE.Box3().setFromObject(g), s = 1 / (b.max.y - b.min.y), c = b.getCenter(V());
  const norm = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z));
  const out = parts.map(m => ({ geo: m.geometry, mat: m.material, mtx: norm.clone().multiply(m.matrixWorld) })); cache.set(name, out); return out;
}
// 程式鈴鐺（金色、紅蝴蝶結）：高度 1 / a code-built golden bell with a red bow, height 1
function bellParts() {
  const gold = new THREE.MeshStandardMaterial({ color: '#e8b83a', roughness: 0.35, metalness: 0 }), dark = new THREE.MeshStandardMaterial({ color: '#a8781c', roughness: 0.5 }), red = new THREE.MeshStandardMaterial({ color: '#d0202e', roughness: 0.6 });
  const B = (w, h, d, y, m) => ({ geo: new THREE.BoxGeometry(w, h, d), mat: m, mtx: new THREE.Matrix4().makeTranslation(0, y, 0) });
  return [B(0.9, 0.18, 0.9, 0.09, gold), B(0.72, 0.22, 0.72, 0.29, gold), B(0.56, 0.2, 0.56, 0.5, gold), B(0.42, 0.14, 0.42, 0.67, gold), B(0.16, 0.12, 0.16, 0.0, dark), B(0.12, 0.1, 0.12, 0.79, dark), B(0.7, 0.16, 0.14, 0.9, red), B(0.16, 0.22, 0.16, 0.9, red)];
}
const SIZE = { stocking: 0.5, candycane: 0.55, bell: 0.36, snowman: 0.46, star: 0.4, reindeer: 0.5, gift: 0.34 };
const MODEL = { stocking: 'stocking', candycane: 'candycane', snowman: 'snowman', star: 'star', reindeer: 'reindeer', gift: 'gift' };

// 一棵主題樹；h＝樹高（單位）；n＝裝飾數量 / one themed tree
export async function makeThemeTree(kind, { h = 4.8, n = 72, seed = 1 } = {}) {
  const root = new THREE.Group(); root.name = 'themetree-' + kind;
  const pine = await unitModel('pinetree'), pg = new THREE.Group(); root.add(pg);
  for (const p of pine) { const m = new THREE.Mesh(p.geo, p.mat.clone()); m.matrixAutoUpdate = false; m.matrix.copy(new THREE.Matrix4().makeScale(h, h, h).multiply(p.mtx)); m.castShadow = m.receiveShadow = true; m.name = 'tree-pine'; pg.add(m); }
  root.updateMatrixWorld(true);
  // 找樹的表面：從外面往樹幹射線（高度 28%–90%），裝飾放在表面外一點、面向外 / find the foliage surface by raycasting toward the trunk
  const rc = new THREE.Raycaster(), spots = []; let i = 0;
  const KINDS = kind === 'all' ? TREE_ORDER : [kind];   /* all＝群育館舞台旁的大樹：7 種裝飾輪流掛 / 'all' mixes the seven kinds */
  const szA = (kind === 'all' ? 0.46 : SIZE[kind]) * (h / 4.8) * 1.15;   /* 裝飾大小（老師要「掛滿」：大而多）/ ornament size: big and many */
  // 七成裝飾在正面（local +z，對著路）、三成在其他方向；只放在每層樹的側面（射線打到的外緣）/ 70% on the path side, all on the tier faces
  for (let pass = 0; pass < 2 && spots.length < n; pass++) for (i = 0; i < n * 40 && spots.length < n; i++) {
    const u = (i * 0.6180339 + pass * 0.37) % 1, y = h * (0.22 + 0.7 * u), front = (i % 10) < 7, a = front ? ((i * 2.3999632) % 3.6) - 1.8 : (i * 2.3999632) % (Math.PI * 2);
    const from = V(Math.sin(a) * h, y, Math.cos(a) * h); rc.set(from, V(-Math.sin(a), 0, -Math.cos(a))); const hit = rc.intersectObject(pg, true)[0]; if (!hit) continue;
    const r = Math.hypot(hit.point.x, hit.point.z); if (r < 0.1 * h) continue;
    if (spots.some(s => s.p.distanceTo(hit.point) < szA * (pass ? 0.6 : 0.78))) continue;
    spots.push({ p: hit.point.clone(), a });
  }
  const inst = [], M4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let ki = 0; ki < KINDS.length; ki++) {
    const kd = KINDS[ki], mine = spots.filter((_, k) => k % KINDS.length === ki), sz = SIZE[kd] * (h / 4.8) * 1.15 * (kind === 'all' ? 0.9 : 1);
    const parts = kd === 'bell' ? bellParts() : await unitModel(MODEL[kd]);
    const ims = parts.map(p => { const im = new THREE.InstancedMesh(p.geo, Array.isArray(p.mat) ? p.mat.map(x => x.clone()) : p.mat.clone(), mine.length); im.castShadow = true; im.receiveShadow = true; im.name = 'tree-orn'; root.add(im); const o = { im, p }; inst.push(o); return o; });
    mine.forEach((s, k) => {
      const out = V(Math.sin(s.a), 0, Math.cos(s.a)), pos = s.p.clone().add(out.clone().multiplyScalar(sz * 0.32)).add(V(0, -sz * 0.45, 0));   /* 背面貼著樹的外緣 / the back rests on the tier face */
      const tilt = kd === 'star' ? 0 : ((k * 37) % 11 - 5) * 0.03;
      q.setFromEuler(new THREE.Euler(tilt, s.a + (kd === 'candycane' ? Math.PI / 2 : 0), 0, 'YXZ')); M4.compose(pos, q, V(sz, sz, sz));
      for (const { im, p } of ims) im.setMatrixAt(k, M4.clone().multiply(p.mtx));
    });
    ims.forEach(({ im }) => { im.instanceMatrix.needsUpdate = true; });
  }
  // 禮物樹：樹下再堆一堆大禮物 / gift tree: a pile of bigger gifts under it
  if (kind === 'gift' || kind === 'all') { const gm = await unitModel('gift'), pile = [[0.9, 0, 0.35, 0.55], [-0.75, 0.3, 0.42, 0.62], [0.2, 0.85, 0.36, 0.4], [-0.3, -0.75, 0.3, 0.9], [0.75, -0.6, 0.28, 1.4], [-0.05, 0.2, 0.26, 2.2]];
    for (const [x, z, s0, rot] of pile) for (const p of gm) { const m = new THREE.Mesh(p.geo, p.mat); m.matrixAutoUpdate = false; const s1 = s0 * h * 0.42; m.matrix.compose(V(x * h * 0.22, 0, z * h * 0.22), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0)), V(s1, s1, s1)).multiply(p.mtx); m.castShadow = m.receiveShadow = true; m.name = 'tree-pile'; root.add(m); } }
  // 彩燈＋樹頂星星（亮起來用）/ fairy lights and the top star
  const cols = ['#ffe36a', '#ff6a5a', '#6ad0ff', '#8dff8a', '#ffb0f0'], bulbs = [];
  const bg = new THREE.SphereGeometry(0.06 * h / 4.8, 6, 4);
  for (let k = 0; k < 40; k++) { const y = h * (0.3 + 0.6 * ((k * 0.381966 + 0.13) % 1)), a = (k * 1.7) % (Math.PI * 2); rc.set(V(Math.sin(a) * h, y, Math.cos(a) * h), V(-Math.sin(a), 0, -Math.cos(a))); const hit = rc.intersectObject(pg, true)[0]; if (!hit) continue;
    const c = new THREE.Color(cols[k % 5]), m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(0.25) })); m.position.copy(hit.point).add(V(Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.05)); m.name = 'sky-bulb'; root.add(m); bulbs.push({ m, c, y: y / h }); }
  const starM = await unitModel('star'), top = new THREE.Group(); top.name = 'tree-topstar'; root.add(top);
  const topH = 0.16 * h; let topY = 0; { const rc2 = new THREE.Raycaster(V(0, h * 2, 0), V(0, -1, 0)); const hh = rc2.intersectObject(pg, true)[0]; topY = hh ? hh.point.y : h; }
  const topMats = [];
  for (const p of starM) { const mat = p.mat.clone(); mat.emissive = new THREE.Color('#ffd24a'); mat.emissiveIntensity = 0; topMats.push(mat); const m = new THREE.Mesh(p.geo, mat); m.matrixAutoUpdate = false; m.matrix.compose(V(0, topY - topH * 0.12, 0), new THREE.Quaternion(), V(topH, topH, topH)).multiply(p.mtx); top.add(m); }
  // light 0–1：由下往上亮；t＝時間（閃）/ light up from the bottom; t makes the bulbs twinkle
  function set({ light = 0, t = 0 } = {}) {
    for (const b of bulbs) { const on = THREE.MathUtils.clamp((light * 1.25 - b.y * 0.9) * 6, 0, 1), tw = 0.8 + 0.2 * Math.sin(t * 5 + b.y * 30); b.m.material.color.copy(b.c).multiplyScalar(0.25 + on * 1.9 * tw); }
    const st = THREE.MathUtils.clamp((light - 0.8) * 5, 0, 1); topMats.forEach(m => { m.emissiveIntensity = st * 1.6; });
    inst.forEach(({ im }) => { const mm = Array.isArray(im.material) ? im.material : [im.material]; mm.forEach(m => { if (!m.userData.e0) { m.userData.e0 = true; m.emissive = m.map ? new THREE.Color('#ffffff') : m.color.clone(); m.emissiveMap = m.map; }   /* 沒貼圖的（鈴鐺）用自己的顏色發光，不會變白 / untextured parts glow in their own colour */ m.emissiveIntensity = 0.18 * light; }); });
  }
  set({}); return { root, set, kind, h, count: spots.length };
}
export const TREE_ORDER = ['stocking', 'candycane', 'bell', 'snowman', 'star', 'reindeer', 'gift'];
