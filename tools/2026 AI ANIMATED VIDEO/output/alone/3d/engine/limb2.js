// limbcheck.js — 手臂穿透檢查（老師 12/03：抱自己開始／放開時前臂掃過胸口、整排人手臂互穿）。
// 原本的 selfPen 只看「手掌頂點」有沒有插進自己身體，前臂掃過胸口抓不到 → 這裡改看前臂＋手掌的每個頂點：
//   自己：左（右）前臂與手掌 → 自己身體、頭、另一隻手臂（排除同一隻手臂的肩膀、上臂）
//   鄰居：上臂、前臂、手掌 → 旁邊的人（排除兩人的手掌互碰，牽手本來就要碰）
// 做法：最近頂點的法線先篩（插進去多深），最深的幾個再用 6 方向射線數交點（奇數＝在裡面）確認。
// 用法：window.limbScan(th 公分) → [{depth, who}]，由 scan_limbs.py 每格呼叫；不影響正式畫面。
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), _rc = new THREE.Raycaster(), _mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const DIRS = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)];
let FID = 0;
/* 每個角色這一格的世界座標頂點（每格算一次） */
function posed(A) {
  if (A._lc && A._lc.fid === FID) return A._lc.meshes;
  const meshes = [], v = V(0, 0, 0);
  A.ch.inner.traverse(o => {
    if (!o.isSkinnedMesh) return; const g = o.geometry, N = g.attributes.position.count;
    if (!o.userData.lcDom) { const nm = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')), SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, dom = new Array(N);
      for (let i = 0; i < N; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } dom[i] = nm[bi]; } o.userData.lcDom = dom; }
    const M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { o.getVertexPosition(i, v); v.applyMatrix4(M); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
    meshes.push({ pos, dom: o.userData.lcDom, index: g.index, N });
  });
  A._lc = { fid: FID, meshes }; return meshes;
}
const armOf = (n, sd) => n.startsWith(sd + 'Shoulder') || n.startsWith(sd + 'Arm') || n.startsWith(sd + 'ForeArm') || n.startsWith(sd + 'Hand');
const isHand = n => n.startsWith('LeftHand') || n.startsWith('RightHand');
/* src 角色裡 srcOk(骨名) 的頂點，插進 dst 角色（去掉 dstSkip(骨名) 的三角形）多深；回傳 [公分, 說明] */
function pen(src, srcOk, dst, dstSkip) {
  const S = posed(src), D = posed(dst); let worst = 0, who = '';
  for (const d of D) {
    const ix = []; for (let t = 0; t < d.index.count; t += 3) { const a = d.index.getX(t), b = d.index.getX(t + 1), c = d.index.getX(t + 2); if (!dstSkip(d.dom[a]) && !dstSkip(d.dom[b]) && !dstSkip(d.dom[c])) ix.push(a, b, c); }
    if (!ix.length) continue;
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); tg.setIndex(ix); tg.computeVertexNormals(); const nr = tg.attributes.normal.array;
    const cell = .03, grid = new Map(), gk = (x, y, z) => x + ',' + y + ',' + z; for (const i of new Set(ix)) { const k = gk(Math.floor(d.pos[i * 3] / cell), Math.floor(d.pos[i * 3 + 1] / cell), Math.floor(d.pos[i * 3 + 2] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
    const cand = [];
    for (const s of S) for (let h = 0; h < s.N; h++) { if (!srcOk(s.dom[h])) continue; const x = s.pos[h * 3], y = s.pos[h * 3 + 1], z = s.pos[h * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); let dd = 1e9, b = -1;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const q of grid.get(gk(cx + i, cy + j, cz + k)) || []) { const e = (d.pos[q * 3] - x) ** 2 + (d.pos[q * 3 + 1] - y) ** 2 + (d.pos[q * 3 + 2] - z) ** 2; if (e < dd) { dd = e; b = q; } }
      if (b < 0) continue; const dep = -((x - d.pos[b * 3]) * nr[b * 3] + (y - d.pos[b * 3 + 1]) * nr[b * 3 + 1] + (z - d.pos[b * 3 + 2]) * nr[b * 3 + 2]); if (dep > .005) cand.push([Math.min(dep, Math.sqrt(dd)), x, y, z, s.dom[h] + '→' + d.dom[b]]); }
    if (!cand.length) continue; cand.sort((p, q) => q[0] - p[0]);
    const mesh = new THREE.Mesh(tg, _mat); mesh.updateMatrixWorld(true); tg.computeBoundingSphere(); tg.computeBoundingBox();
    for (const c of cand.slice(0, 25)) { if (c[0] <= worst) break; let odd = 0; for (const dir of DIRS) { _rc.set(V(c[1], c[2], c[3]), dir); _rc.far = 4; if (_rc.intersectObject(mesh, false).length % 2) odd++; } if (odd >= 4) { worst = c[0]; who = c[4]; } }
  }
  return [Math.round(worst * 1000) / 10, who];
}
/* 全部看得到的角色：自己兩隻手臂＋相鄰（兩人骨盆距離 < near 公尺）的人 */
/* R4 版：自己那一項分兩次量——「身體／頭」（不含另一隻手臂）和「另一隻手臂／肩膀」，才不會被較深的手臂接觸蓋掉身體穿透 */
export function limbScan2(actors, th = .8, near = 1.1) {
  FID++; const out = [], vis = actors.filter(A => { let v = !window.LIMBWHO || window.LIMBWHO.includes(A.code), o = A.ch.obj; while (o) { if (!o.visible) v = false; o = o.parent; } return v; });
  const hp = A => A.B.Hips.getWorldPosition(V(0, 0, 0)), nm = A => A.code || '?';
  for (const A of vis) for (const sd of ['Left', 'Right']) { const os = sd === 'Left' ? 'Right' : 'Left', src = n => n.startsWith(sd + 'ForeArm') || n.startsWith(sd + 'Hand');
    const b = pen(A, src, A, n => armOf(n, sd) || armOf(n, os)); if (b[0] > th) out.push({ depth: b[0], k: 'body', who: `${nm(A)} 自己 ${b[1]}` });
    const a = pen(A, src, A, n => !armOf(n, os)); if (a[0] > th) out.push({ depth: a[0], k: 'arm', who: `${nm(A)} 自己 ${a[1]}` }); }
  for (let i = 0; i < vis.length; i++) for (let j = 0; j < vis.length; j++) { if (i === j) continue; const A = vis[i], B = vis[j]; if (hp(A).distanceTo(hp(B)) > near) continue;
    const r = pen(A, n => n.startsWith('LeftArm') || n.startsWith('RightArm') || n.startsWith('LeftForeArm') || n.startsWith('RightForeArm') || isHand(n), B, n => isHand(n));
    const r2 = pen(A, n => n.startsWith('LeftArm') || n.startsWith('RightArm') || n.startsWith('LeftForeArm') || n.startsWith('RightForeArm'), B, () => false);
    const w = r[0] >= r2[0] ? r : r2; if (w[0] > th) out.push({ depth: w[0], k: 'nb', who: `${nm(A)}→${nm(B)} ${w[1]}` }); }
  return out.sort((a, b) => b.depth - a.depth);
}
window.limbScan2 = (th, near) => limbScan2(window.ACTORS, th, near);
