// models.js — Tripo 模型共用：載入道具、縮放到指定高度、材質改成不反光（場景沒有環境貼圖，金屬度 1 會變暗）。
// Shared helpers for Tripo models: load a prop, scale it to a height, and make materials matte
// (scenes have no environment map, so metalness 1 renders dark).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export function matte(obj, { rough = 0.9 } = {}) {
  obj.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    for (const m of [].concat(o.material)) { m.metalness = 0; m.metalnessMap = null; m.roughness = rough; m.roughnessMap = null; if (m.map) { m.map.magFilter = THREE.NearestFilter; m.map.needsUpdate = true; } m.needsUpdate = true; } });
  return obj;
}
// 回傳一個 Group：底部中心在原點、高度 h / returns a group whose bottom centre sits on the origin, scaled to height h
export async function loadProp(url, h, { center = false } = {}) {
  const g = (await new GLTFLoader().loadAsync(url)).scene; matte(g);
  const b = new THREE.Box3().setFromObject(g), s = h / (b.max.y - b.min.y);
  g.scale.multiplyScalar(s); g.position.set(-(b.min.x + b.max.x) / 2 * s, -(center ? (b.min.y + b.max.y) / 2 : b.min.y) * s, -(b.min.z + b.max.z) / 2 * s);
  const w = new THREE.Group(); w.add(g); w.userData.size = b.getSize(new THREE.Vector3()).multiplyScalar(s); return w;
}
// 把一個 Mesh 的三角面依「重心在模型座標的位置」分組（Tripo 模型是一整塊，門板要另外拆出來才能開）。
// Split a mesh's triangles into groups by the centroid position in model space (a Tripo model is one piece;
// door leaves must be cut out before they can swing). groupOf(x, y, z) -> key；回傳 { key: BufferGeometry }，共用同一份頂點。
export function splitByCentroid(mesh, groupOf) {
  const geo = mesh.geometry, pos = geo.attributes.position, idx = geo.index ? geo.index.array : Array.from({ length: pos.count }, (_, i) => i), out = {};
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const k = groupOf((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3);
    (out[k] ||= []).push(a, b, c);
  }
  const res = {};
  for (const k in out) { const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setIndex(out[k]); g.computeBoundingBox(); g.computeBoundingSphere(); res[k] = g; }
  return res;
}

// 開口背包：切掉掀開的蓋子和軟背帶，包口整個朝上打開（東西才能從上面放進去、不會穿過蓋子）；蓋子改成往後翻、垂在背面。
// Open-top bag: the raised flap and loose straps are cut off so things can drop in from above; the flap hangs folded at the back.
export async function openBag(scale = 1, tint = null, lid = '#e8792a', trim = '#24305e') {
  const p = await loadProp('../tripo/glb/backpack.glb', 1); let mesh = null; p.traverse(o => { if (o.isMesh) mesh = o; });
  const parts = splitByCentroid(mesh, (x, y, z) => (z > -0.118 && y < 0.625) ? 'body' : 'cut'); p.updateMatrixWorld(true);
  const m = new THREE.Mesh(parts.body, mesh.material.clone()); m.applyMatrix4(mesh.matrixWorld); m.castShadow = true; m.receiveShadow = true; m.material.side = THREE.DoubleSide; if (tint) m.material.color.set(tint);
  const inner = new THREE.Group(); inner.add(m); const box = (w, h, d, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; inner.add(b); };
  box(0.56, 0.03, 0.06, 0, 0.6, -0.14, trim); box(0.56, 0.34, 0.04, 0, 0.42, -0.15, lid); box(0.56, 0.04, 0.05, 0, 0.25, -0.15, trim);
  inner.scale.setScalar(scale); const g = new THREE.Group(); g.add(inner); return g;
}
