// clasp.js — 兩個骨架角色牽手：掌心對掌心、四指繞過對方的手緣；距離和彎度用頂點解（剛好碰到、不互穿）。
// Two rigged characters holding hands: palm to palm, fingers wrapping the other's hand edge; spacing and curl solved from vertices.
//   const G = solveClasp(a, 'Left', b, 'Right');   每格：claspArm(a, 'Left', C, G.a, g); claspArm(b, 'Right', C, G.b, g);
import * as THREE from 'three';
import { armIK, orientHand, curlFingers, splayThumb, skinnedWorld } from './rig.js';
import { gridFromTris } from './solid.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), key = n => n.replace(/^mixamorig:?/, '');
function handTris(ch, side) {   /* 這一格手的三角面（世界座標）＋頂點 / the posed hand's triangles and vertices */
  ch.inner.updateWorldMatrix(true, true); ch._ht ||= {};
  const L = (ch._ht[side] ||= (() => { const out = []; ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count, inH = new Uint8Array(n);
    for (let i = 0; i < n; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } inH[i] = key(o.skeleton.bones[bi].name).startsWith(side + 'Hand') ? 1 : 0; }
    const idx = o.geometry.index ? o.geometry.index.array : Array.from({ length: n }, (_, i) => i); for (let i = 0; i < idx.length; i += 3) if (inH[idx[i]] && inH[idx[i + 1]] && inH[idx[i + 2]]) out.push([o, idx[i]], [o, idx[i + 1]], [o, idx[i + 2]]); }); return out; })());
  const T = new Float32Array(L.length * 3), v = V(); L.forEach(([o, i], k) => { skinnedWorld(o, i, v); T.set([v.x, v.y, v.z], k * 3); }); return T;
}
// 兩隻手互穿幾個頂點、最近距離（格）/ how many vertices are inside each other, and the closest distance
export function handPair(a, sa, b, sb) {
  const A = handTris(a, sa), B = handTris(b, sb); let n = 0;
  for (const [P, Q] of [[A, B], [B, A]]) { const S = gridFromTris(Q, 34); for (let i = 0; i < P.length; i += 3) { const x = Math.floor((P[i] - S.org[0]) / S.size), y = Math.floor((P[i + 1] - S.org[1]) / S.size), z = Math.floor((P[i + 2] - S.org[2]) / S.size); if (x < 0 || y < 0 || z < 0 || x >= S.dim[0] || y >= S.dim[1] || z >= S.dim[2]) continue; if (S.core[x + S.dim[0] * (y + S.dim[1] * z)]) n++; } }
  let gap = 1e9; for (let i = 0; i < A.length; i += 9) for (let j = 0; j < B.length; j += 9) gap = Math.min(gap, (A[i] - B[j]) ** 2 + (A[i + 1] - B[j + 1]) ** 2 + (A[i + 2] - B[j + 2]) ** 2);
  return { n, gap: Math.sqrt(gap) };
}
const rest = (ch, side, g) => { for (const n in ch.bones) if (n.startsWith(side + 'Hand') && n !== side + 'Hand') ch.bones[n].quaternion.slerp(ch.restLocal[n].q, g); };
// C＝牽手中心（世界座標）；P＝{ off, f, n, pole, curl, splay }
export function claspArm(ch, side, C, P, g = 1, curl = 1) {
  if (g <= 0) return; armIK(ch, side, C.clone().add(P.off), P.pole, g); orientHand(ch, side, P.f, P.n, g); rest(ch, side, g); splayThumb(ch, side, P.splay * g); curlFingers(ch, side, P.curl.map(x => x * g * curl));
}
// a 在 −x 邊、b 在 +x 邊，都面向 +Z。手臂往側面伸時自然的牽法：a 手心朝下、b 手心朝上（兩隻手的拇指都不會朝下扭），手指斜斜交叉。
// Natural side-by-side hold with arms out: a's palm down, b's palm up, so neither wrist is twisted thumb-down.
export function solveClasp(a, sa, b, sb, { tilt = -0.45, back = 0.13 } = {}) {
  const keep = [a, b].map(c => [c.root.position.clone(), c.root.rotation.clone()]); const C = V(0, 1, 0);
  a.root.position.set(-0.66, 0, -0.12); b.root.position.set(0.66, 0, -0.12);   /* 要在搆得到的距離內解，不然解出來的位置是錯的 / must be within reach */ a.root.rotation.set(0, 0, 0); b.root.rotation.set(0, 0, 0);
  const A = { f: V(1, 0, tilt).normalize(), n: V(0, -1, 0), pole: V(0, -1, -0.3), curl: [0, 0, 0], splay: 35 }, B = { f: V(-1, 0, tilt).normalize(), n: V(0, 1, 0), pole: V(0, -1, -0.3), curl: [0, 0, 0], splay: 35 };
  const set = (d, r) => { A.off = A.f.clone().multiplyScalar(-back).add(V(0, d, 0)); B.off = B.f.clone().multiplyScalar(-back).add(V(0, -r, 0)); a.play('idle', 0); b.play('idle', 0); claspArm(a, sa, C, A); claspArm(b, sb, C, B); return handPair(a, sa, b, sb); };
  let d = 0.0; for (; d < 0.3; d += 0.006) { if (set(d * 0.65, d * 0.35).n < 3) break; }
  const base = [d * 0.65, d * 0.35]; let best = 0;
  for (let c = 5; c <= 90; c += 5) { A.curl = [c * 0.3, c, c * 0.6]; B.curl = [c * 0.3, c, c * 0.6]; if (set(...base).n >= 4) { best = c - 5; break; } best = c; }
  A.curl = [best * 0.3, best, best * 0.6]; B.curl = [best * 0.3, best, best * 0.6]; const r = set(...base);
  [a, b].forEach((c, i) => { c.root.position.copy(keep[i][0]); c.root.rotation.copy(keep[i][1]); c.play('idle', 0); });
  return { a: A, b: B, d, curl: best, ...r };
}
