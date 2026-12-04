// solid.js — 骨架角色「身體互穿」檢查：手、前臂、上臂、腿的頂點有沒有跑進自己或別人的頭、身體裡面。
// Body-through-body check for rigged characters: are hand / arm / leg vertices inside a head or torso (own or another's)?
//
// 做法：頭、胸、腰各自幾乎是剛體（頂點都跟著同一根骨頭）→ 在那根骨頭的座標裡，把它做成一個「實心格點」（哪些小格在裡面）。
// 每一格畫面只要把四肢的頂點轉到那根骨頭的座標裡查表。外框方塊會把帽子、鈴鐺旁邊的空氣也算進去，所以不用外框。
// 實心格點用「三個方向的射線穿過表面幾次」決定（至少兩個方向是奇數次才算在裡面），再往內縮一格，剛好貼著表面不算穿過。
// How: head, chest and hips are each nearly rigid, so build an occupancy grid for each in its own bone space, then per frame
// transform limb vertices into that space and look them up. Inside = odd crossings on at least 2 of 3 axes; eroded by one cell.
import * as THREE from 'three';
import { skinnedWorld } from './rig.js';
const key = n => n.replace(/^mixamorig:?/, '');
const SOLIDS = ['Head', 'Spine2', 'Spine1', 'Spine', 'Hips'];
// 12/03：大腿、小腿也做成實心（只拿來擋手和別人的腳）。以前只查頭和身體，Q 版手短，手垂著、盤腿時手陷進自己的大腿／裙子／小腿都沒被抓到。
// Thighs and shins are solids too (tested against arms, and against other actors' legs). Hands sunk into the actor's own thigh, skirt or shin used to go unreported.
const LEGS = ['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'];
const groupName = (b) => { for (let p = b; p && p.isBone; p = p.parent) { const k = key(p.name); if (SOLIDS.includes(k)) return k; if (/Shoulder/.test(k)) return 'Spine2'; if (k === 'Neck') return 'Head';
  if (/^(Left|Right)(Arm|ForeArm|Hand|UpLeg|Leg|Foot)$/.test(k)) return k; } return 'Hips'; };

// 三角面（座標已經在某個固定座標系裡，每 9 個數字一個面）→ 實心格點。回傳 { org, size, dim, core, filled }。
// Triangle soup (already in one fixed space, 9 numbers per triangle) -> occupancy grid.
export function gridFromTris(T, N = 44, erode = true) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < T.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], T[i + a]); hi[a] = Math.max(hi[a], T[i + a]); }
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / (N - 2), dim = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / size) + 2), org = lo.map(x => x - size);
  const votes = new Uint8Array(dim[0] * dim[1] * dim[2]), at = (x, y, z) => x + dim[0] * (y + dim[1] * z);
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, w = (ax + 2) % 3, hits = new Map();
    for (let i = 0; i < T.length; i += 9) { const p = [[T[i], T[i + 1], T[i + 2]], [T[i + 3], T[i + 4], T[i + 5]], [T[i + 6], T[i + 7], T[i + 8]]];
      const U = p.map(q => (q[u] - org[u]) / size - 0.5), W = p.map(q => (q[w] - org[w]) / size - 0.5), D = p.map(q => (q[ax] - org[ax]) / size - 0.5);
      const den = (W[1] - W[2]) * (U[0] - U[2]) + (U[2] - U[1]) * (W[0] - W[2]); if (Math.abs(den) < 1e-12) continue;
      for (let cu = Math.max(0, Math.ceil(Math.min(...U))); cu <= Math.min(dim[u] - 1, Math.floor(Math.max(...U))); cu++) for (let cw = Math.max(0, Math.ceil(Math.min(...W))); cw <= Math.min(dim[w] - 1, Math.floor(Math.max(...W))); cw++) {
        const l0 = ((W[1] - W[2]) * (cu - U[2]) + (U[2] - U[1]) * (cw - W[2])) / den, l1 = ((W[2] - W[0]) * (cu - U[2]) + (U[0] - U[2]) * (cw - W[2])) / den, l2 = 1 - l0 - l1; if (l0 < 0 || l1 < 0 || l2 < 0) continue;
        const k2 = cu + dim[u] * cw; let h = hits.get(k2); if (!h) hits.set(k2, h = []); h.push(l0 * D[0] + l1 * D[1] + l2 * D[2]); } }
    for (const [k2, h] of hits) { h.sort((a, b) => a - b); const cu = k2 % dim[u], cw = (k2 - cu) / dim[u];
      for (let j = 0; j + 1 < h.length; j += 2) for (let d = Math.max(0, Math.ceil(h[j])); d <= Math.min(dim[ax] - 1, Math.floor(h[j + 1])); d++) { const c = [0, 0, 0]; c[ax] = d; c[u] = cu; c[w] = cw; votes[at(c[0], c[1], c[2])]++; } } }
  const inside = new Uint8Array(votes.length); for (let i = 0; i < votes.length; i++) inside[i] = votes[i] >= 2 ? 1 : 0;
  if (!erode) return { org, size, dim, core: inside, filled: inside.reduce((a, b) => a + b, 0) };
  const core = new Uint8Array(votes.length);   /* 往內縮一格：剛好貼著表面不算穿過 / erode by one cell so a touching surface is not a hit */
  for (let z = 1; z < dim[2] - 1; z++) for (let y = 1; y < dim[1] - 1; y++) for (let x = 1; x < dim[0] - 1; x++) { const i = at(x, y, z); if (inside[i] && inside[i - 1] && inside[i + 1] && inside[i - dim[0]] && inside[i + dim[0]] && inside[i - dim[0] * dim[1]] && inside[i + dim[0] * dim[1]]) core[i] = 1; }
  return { org, size, dim, core, filled: core.reduce((a, b) => a + b, 0) };
}
// 道具的實心格點（在道具自己的座標裡，算一次）：彎鉤底下、包口裡面這些空的地方不會被算成實心。
// A prop's occupancy grid in its own space (built once): the air under a hook or inside an open bag is not solid.
export function propSolid(obj, N = 48) {
  if (obj.userData._solid) return obj.userData._solid;
  obj.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(), T = [], v = new THREE.Vector3();
  obj.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), pa = o.geometry.attributes.position, idx = o.geometry.index ? o.geometry.index.array : null, cnt = idx ? idx.length : pa.count;
    for (let i = 0; i < cnt; i++) { v.fromBufferAttribute(pa, idx ? idx[i] : i).applyMatrix4(m); T.push(v.x, v.y, v.z); } });
  return (obj.userData._solid = gridFromTris(T, N));
}
// 角色這一格有幾個頂點在道具的實心裡：回傳 { n, bone }（bone＝最多頂點的那根骨頭）/ how many of the character's posed vertices are inside the prop
export function propHits(ch, obj) {
  const S = propSolid(obj); obj.updateWorldMatrix(true, false); const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(), v = new THREE.Vector3(), by = {}; let n = 0;
  ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const cnt = o.geometry.attributes.position.count, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight;
    for (let i = 0; i < cnt; i++) { skinnedWorld(o, i, v).applyMatrix4(inv); const x = Math.floor((v.x - S.org[0]) / S.size), y = Math.floor((v.y - S.org[1]) / S.size), z = Math.floor((v.z - S.org[2]) / S.size);
      if (x < 0 || y < 0 || z < 0 || x >= S.dim[0] || y >= S.dim[1] || z >= S.dim[2] || !S.core[x + S.dim[0] * (y + S.dim[1] * z)]) continue;
      n++; let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } const nm = key(o.skeleton.bones[bi].name); by[nm] = (by[nm] || 0) + 1; } });
  const bone = Object.keys(by).sort((a, b) => by[b] - by[a])[0] || ''; return { n, bone, cell: S.size };
}

// 建一個角色的資料：每個頂點屬於哪一組、每個實心部位的格點。只在靜止姿勢算一次。
export function buildSolids(ch, N = 44) {
  if (ch._solids) return ch._solids;
  const keep = {}; for (const b in ch.bones) keep[b] = [ch.bones[b].quaternion.clone(), ch.bones[b].position.clone()];
  for (const b in ch.bones) { ch.bones[b].quaternion.copy(ch.restLocal[b].q); ch.bones[b].position.copy(ch.restLocal[b].p); }
  ch.inner.updateWorldMatrix(true, true);
  const meshes = []; ch.inner.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const out = { groups: [], solids: {} }, v = new THREE.Vector3(), tri = {};
  for (const o of meshes) { const n = o.geometry.attributes.position.count, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, gOf = o.skeleton.bones.map(groupName), g = new Array(n), P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } g[i] = gOf[bi]; skinnedWorld(o, i, v); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
    out.groups.push({ o, g });
    const idx = o.geometry.index ? o.geometry.index.array : null, cnt = idx ? idx.length : n;
    for (let i = 0; i < cnt; i += 3) { const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, c = idx ? idx[i + 2] : i + 2; if (g[a] !== g[b] || g[a] !== g[c] || !(SOLIDS.includes(g[a]) || LEGS.includes(g[a]))) continue;
      const bone = ch.bones[g[a]], T = (tri[g[a]] ||= []); for (const q of [a, b, c]) { v.set(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); bone.worldToLocal(v); T.push(v.x, v.y, v.z); } } }
  for (const name in tri) { const G = gridFromTris(tri[name], N); out.solids[name] = { bone: ch.bones[name], ...G, cellWorld: G.size * ch.bones[name].getWorldScale(new THREE.Vector3()).x }; }
  for (const b in ch.bones) { ch.bones[b].quaternion.copy(keep[b][0]); ch.bones[b].position.copy(keep[b][1]); } ch.inner.updateWorldMatrix(true, true);
  return (ch._solids = out);
}

const PART = { Hand: '手', ForeArm: '前臂', Arm: '上臂', UpLeg: '大腿', Leg: '小腿', Foot: '腳' }, SOLID_ZH = { Head: '頭', Spine2: '胸', Spine1: '腰', Spine: '腰', Hips: '臀', LeftUpLeg: '左大腿', RightUpLeg: '右大腿', LeftLeg: '左小腿', RightLeg: '右小腿' };
const zh = (g) => (g.startsWith('Left') ? '左' : '右') + PART[g.replace(/^(Left|Right)/, '')];
// 這一格所有「四肢穿進頭或身體」的地方：回傳 [{ who, part, into, n }]。自己的上臂對自己的胸、大腿對自己的臀本來就連在一起，不算。
// All limb-inside-body hits this frame. An actor's own upper arm vs own chest and own thigh vs own hips are joined, so skipped.
// legs＝true 才查大腿、小腿（檢查工具用）；場景裡拿 bodyHits 當解算分數的（s08n）維持原本只查頭和身體，已定案的畫面不會變。
// legs: true also tests thighs and shins (check.py passes it); scenes that use bodyHits as a solver score keep the old behaviour.
export function bodyHits(actors, minVerts = 4, { legs = false } = {}) {
  const res = [], v = new THREE.Vector3(), inv = new THREE.Matrix4(), l = new THREE.Vector3();
  const A = actors.filter(c => c && c.root.visible).map(c => ({ c, s: buildSolids(c) }));
  for (const a of A) { a.c.inner.updateWorldMatrix(true, true);
    const pts = {};   /* 四肢頂點（世界座標），每組一份 / limb vertices in world space */
    for (const { o, g } of a.s.groups) for (let i = 0; i < g.length; i += 2) { const gn = g[i]; if (SOLIDS.includes(gn)) continue; skinnedWorld(o, i, v); (pts[gn] ||= []).push(v.x, v.y, v.z); }
    for (const b of A) for (const sn in b.s.solids) { const S = b.s.solids[sn]; S.bone.updateWorldMatrix(true, false); inv.copy(S.bone.matrixWorld).invert();
      for (const gn in pts) { const kind = gn.replace(/^(Left|Right)/, '');
        if (a === b && ((kind === 'Arm' && /Spine/.test(sn)) || (kind === 'UpLeg' && /Hips|Spine$/.test(sn)) || (kind === 'ForeArm' && false))) continue;
        if (LEGS.includes(sn) && (!legs || (a === b && !/^(Hand|ForeArm|Arm)$/.test(kind)))) continue;   /* 自己的腿對自己的腿不查（走路、盤腿本來就貼在一起）/ own legs vs own legs are not tested */
        const P = pts[gn]; let n = 0;
        for (let i = 0; i < P.length; i += 3) { l.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv); const x = Math.floor((l.x - S.org[0]) / S.size), y = Math.floor((l.y - S.org[1]) / S.size), z = Math.floor((l.z - S.org[2]) / S.size);
          if (x < 0 || y < 0 || z < 0 || x >= S.dim[0] || y >= S.dim[1] || z >= S.dim[2]) continue; if (S.core[x + S.dim[0] * (y + S.dim[1] * z)]) n++; }
        if (n >= minVerts) res.push({ who: a.c.name, part: zh(gn), into: (a === b ? '自己的' : b.c.name + ' 的') + SOLID_ZH[sn], n }); } } }
  return res;
}

// 手和道具的真正距離（公尺＝格）：手的每個頂點到道具最近的頂點，取最小。外框距離不可靠（12/01、12/01 兩次誤判成 0）。
// True hand-to-prop distance from vertices; bounding boxes gave false zeros twice.
export function handGap(ch, side, obj, C = 0.04) {
  obj.updateWorldMatrix(true, true); const q = new THREE.Matrix4().compose(obj.getWorldPosition(new THREE.Vector3()), obj.getWorldQuaternion(new THREE.Quaternion()), new THREE.Vector3(1, 1, 1)), inv = q.clone().invert(), v = new THREE.Vector3();
  const sk = obj.scale.x.toFixed(3); let H = obj.userData._hash; if (!H || H.sk !== sk) { H = { sk, m: new Map() }; obj.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || (o.material && o.material.visible === false)) return; const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), pa = o.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m); const k = Math.floor(v.x / C) + ',' + Math.floor(v.y / C) + ',' + Math.floor(v.z / C); let a = H.m.get(k); if (!a) H.m.set(k, a = []); a.push(v.x, v.y, v.z); } }); obj.userData._hash = H; }
  let best = 1e9; ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count;
    o.userData._hand ||= {}; const L = (o.userData._hand[side] ||= (() => { const out = []; for (let i = 0; i < n; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } if (key(o.skeleton.bones[bi].name).startsWith(side + 'Hand')) out.push(i); } return out; })());
    for (const i of L) { skinnedWorld(o, i, v).applyMatrix4(inv); const x = Math.floor(v.x / C), y = Math.floor(v.y / C), z = Math.floor(v.z / C);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const A = H.m.get((x + a) + ',' + (y + b) + ',' + (z + c)); if (!A) continue; for (let j = 0; j < A.length; j += 3) best = Math.min(best, Math.hypot(A[j] - v.x, A[j + 1] - v.y, A[j + 2] - v.z)); } } });
  return best > 1 ? 0.04 : best;   /* 附近一格都沒有＝至少離 4 公分 */
}
// 道具 A 有幾個頂點在道具 B 的實心裡（地圖穿過背包這種）/ how many of prop A's vertices are inside prop B
export function propInProp(A, B) {
  const S = propSolid(B); A.updateWorldMatrix(true, true); B.updateWorldMatrix(true, false); const inv = new THREE.Matrix4().copy(B.matrixWorld).invert(), v = new THREE.Vector3(); let n = 0;
  A.traverse(o => { if (!o.isMesh || (o.material && o.material.visible === false)) return; const pa = o.geometry.attributes.position, used = o.geometry.index ? new Set(o.geometry.index.array) : null; for (let i = 0; i < pa.count; i += 2) { if (used && !used.has(i)) continue; v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const x = Math.floor((v.x - S.org[0]) / S.size), y = Math.floor((v.y - S.org[1]) / S.size), z = Math.floor((v.z - S.org[2]) / S.size); if (x < 0 || y < 0 || z < 0 || x >= S.dim[0] || y >= S.dim[1] || z >= S.dim[2]) continue; if (S.core[x + S.dim[0] * (y + S.dim[1] * z)]) n++; } });
  return n;
}
