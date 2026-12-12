// 載入 GLB：量外框 → 縮放到目標大小 → 底部貼地；材質改成輕量的 Lambert
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { LANDMARKS } from "@shared/world.js";
import { hexToWorld } from "@shared/hex.js";
import { heightAt } from "./terrain.js";

const base = import.meta.env?.BASE_URL ?? "/";
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
/** 失敗時重試一次（教室網路偶爾會斷） */
export async function loadGlb(name) {
  const url = `${base}models/${name}.glb`;
  try { return await loader.loadAsync(url); }
  catch { await new Promise((r) => setTimeout(r, 800)); return loader.loadAsync(url); }
}
export function simplify(root, { lift = 0 } = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const old = o.material, m = new THREE.MeshLambertMaterial({ map: old.map, side: old.side, alphaTest: old.alphaTest || 0 });
    if (lift) { m.emissiveMap = old.map; m.emissive = new THREE.Color(lift, lift, lift); } // 把很暗的貼圖提亮一點
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    if (m.map) m.map.anisotropy = 4;
    for (const k of ["normalMap", "roughnessMap", "metalnessMap", "aoMap"]) old[k]?.dispose();
    old.dispose(); o.material = m;
  });
  return root;
}
/** 去掉模型外側的破碎三角形（超市右側有生成時留下的碎片） */
function trim(root, keep) {
  const v = new THREE.Vector3(), b = new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.index) return; const ix = o.geometry.index, p = o.geometry.attributes.position, out = [];
    for (let i = 0; i < ix.count; i += 3) { let ok = true; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld); if (!keep(v)) ok = false; } if (ok) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
    const used = new Set(out), q = new Float32Array(p.count * 3); out.length && used.forEach((i) => b.fromBufferAttribute(p, i).toArray(q, i * 3)); const any = out[0]; for (let i = 0; i < p.count; i++) if (!used.has(i)) b.fromBufferAttribute(p, any).toArray(q, i * 3); // 沒用到的點收到同一處，量外框才正確
    o.geometry.setAttribute("position", new THREE.BufferAttribute(q, 3)); o.geometry.setIndex(out); o.geometry.boundingBox = null; o.geometry.computeBoundingSphere();
  });
  return root;
}
const TRIM = { bld_market: (v) => v.x < 0.375 && !(v.z > 0.27 && ((v.x > 0.12 && v.y < 0.09) || v.x > 0.35)) };
/** 把朝上的屋頂面染色（超市原本是一大片空白） */
function tintRoof(root, color, from) {
  const b = new THREE.Box3().setFromObject(root, true), c = new THREE.Color(color), v = new THREE.Vector3(), n = new THREE.Vector3(), H = b.max.y - b.min.y;
  root.traverse((o) => {
    if (!o.isMesh) return; const p = o.geometry.attributes.position, nm = o.geometry.attributes.normal, a = new Float32Array(p.count * 3).fill(1);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(nm, i).transformDirection(o.matrixWorld); if ((v.y - b.min.y) / H > from && n.y > 0.55) c.toArray(a, i * 3); }
    o.geometry.setAttribute("color", new THREE.BufferAttribute(a, 3)); o.material.vertexColors = true; o.material.needsUpdate = true;
  });
}
/** 以外框中心為原點、底部 y=0、水平最長邊＝size */
export function fit(root, size, sy = 1) {
  root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(root, true), s = b.getSize(new THREE.Vector3()), k = size / Math.max(s.x, s.z);
  const inner = new THREE.Group(), g = new THREE.Group();
  root.position.x -= (b.min.x + b.max.x) / 2; root.position.y -= b.min.y; root.position.z -= (b.min.z + b.max.z) / 2;
  inner.add(root); inner.scale.set(k, k * sy, k); g.add(inner); g.userData.height = s.y * k * sy; return g;
}
export const LANDMARK_JOBS = LANDMARKS.reduce((n, l) => n + 1 + (l.parts?.length ?? 0), 0);
/** 逐一載入景點；step() 每載完一個呼叫一次 */
export async function loadLandmarks(scene, step, late) {
  const tops = new Map(), groups = [];
  const one = async (l, p) => {
    try {
      const gltf = await loadGlb(p.model); if (TRIM[p.model]) trim(gltf.scene, TRIM[p.model]); simplify(gltf.scene, { lift: p.model === "steam_locomotive" ? 0.4 : 0.1 }); if (p.model === "bld_market") tintRoof(gltf.scene, "#7dbb8a", 0.7); const g = fit(gltf.scene, p.size, p.sy ?? 1);
      const [x, z] = hexToWorld(l.q, l.r), y = heightAt(l.q, l.r);
      g.position.set(x + (p.x ?? 0), y, z + (p.z ?? 0)); g.rotation.y = p.rotY ?? 0; g.name = `${l.id}:${p.model}`;
      g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      scene.add(g); g.updateMatrixWorld(true); g.traverse((o) => { o.matrixAutoUpdate = false; }); groups.push(g);
      tops.set(l.id, Math.max(tops.get(l.id) ?? 0, y + g.userData.height));
      return true;
    } catch (e) { console.warn("[map] 模型載入失敗", p.model, e?.message); return false; }
  };
  const missing = [];
  const jobs = LANDMARKS.flatMap((l) => [l, ...(l.parts ?? [])].map((p) => async () => { if (!(await one(l, p))) missing.push(() => one(l, p)); step(l); }));
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); })); // 同時最多 4 個
  // 網路不穩而缺的景點：先讓學生玩，背後隔一陣子再補
  if (missing.length) (async () => {
    for (const s of [5, 15, 45, 120]) {
      await new Promise((r) => setTimeout(r, s * 1000));
      for (const f of missing.splice(0)) if (!(await f())) missing.push(f);
      late?.(tops);
      if (!missing.length) return;
    }
  })();
  return { tops, groups };
}
