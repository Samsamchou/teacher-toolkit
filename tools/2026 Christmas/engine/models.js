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
