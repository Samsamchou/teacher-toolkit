// wear.js — 把背包真的「背」在骨架角色身上：包體背面貼著背部皮膚、背帶沿著胸口和身側的皮膚走，每一格都重新算。
// Wear a backpack for real: every frame the bag is fitted to the skinned back surface and the straps follow the skinned chest and sides.
// 為什麼不用外框或單純掛在骨頭上（12/01 老師退件「背包沒有背在背上，背包跟身體是分開的」）：
//   - Tripo 背包的軟背帶往後凸出一大截，用外框或「推到碰到為止」都是背帶先碰到，包體離背部還有空隙 → 只留包體，背帶自己做。
//   - 只掛在一根骨頭上，跑步彎腰時皮膚會跟好幾根骨頭動，背帶就浮在胸前 → 用靜止姿勢打射線找到皮膚上的三角面，之後每格跟著那些三角面。
import * as THREE from 'three';
import { skinnedWorld } from './rig.js';
import { loadProp, splitByCentroid } from './models.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// 只留包體（切掉軟背帶和掀開的蓋子），補一個蓋上的蓋子。回傳 Group：包體背面在 z=0、底部中心在原點、往 −z 凸出。
// Body only (soft straps and open flap cut off) plus a closed lid; the rear face sits at z = 0 and the bag extends toward −z.
export async function closedBag(h, tint = null, lidColor = '#e8792a', trim = '#24305e') {
  const p = await loadProp('../tripo/glb/backpack.glb', 1); let mesh = null; p.traverse(o => { if (o.isMesh) mesh = o; });
  const parts = splitByCentroid(mesh, (x, y, z) => (z > -0.118 && y < 0.625) ? 'body' : 'cut');
  p.updateMatrixWorld(true);
  const m = new THREE.Mesh(parts.body, mesh.material.clone()); m.applyMatrix4(mesh.matrixWorld); m.castShadow = true; m.receiveShadow = true; m.material.side = THREE.DoubleSide; if (tint) m.material.color.set(tint);
  const inner = new THREE.Group(); inner.add(m);
  const box = (w, hh, d, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; inner.add(b); };
  box(0.6, 0.11, 0.4, 0, 0.63, 0.085, lidColor); box(0.62, 0.04, 0.42, 0, 0.575, 0.09, trim); box(0.2, 0.05, 0.05, 0, 0.705, 0.02, trim);   /* 蓋緣低於包口 0.58–0.62，蓋子整個罩住包口 / the trim sits below the rim so the lid closes over it */
  const k = h / 0.73; inner.scale.setScalar(k); inner.rotation.y = Math.PI; inner.position.z = -0.118 * k;
  const g = new THREE.Group(); g.add(inner); g.userData.h = h; return g;
}

// opts：bot/top＝包底、包頂的高度；sx＝背帶離中線；mid＝背帶往側面拐的高度；strapTop＝背帶上端（都是靜止姿勢的世界高度）
export function wearBag(ch, bag, { bot, top, sx = 0.13, mid, strapTop, color = '#24305e', bagHalf = 0.1, tilt = 0 } = {}) {   /* tilt（弧度）＝坐下時包底被屁股往後頂：包的上緣貼背不動，底部往後傾 / seated: the hips push the bottom of the pack back while its top edge stays on the back */
  const keepP = ch.root.position.clone(), keepR = ch.root.rotation.clone(), par = ch.root.parent, bones = {};
  for (const b in ch.bones) { bones[b] = [ch.bones[b].quaternion.clone(), ch.bones[b].position.clone()]; ch.bones[b].quaternion.copy(ch.restLocal[b].q); ch.bones[b].position.copy(ch.restLocal[b].p); }
  ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true);
  const meshes = []; ch.inner.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  for (const o of meshes) { o.skeleton.update(); o.computeBoundingBox(); o.computeBoundingSphere(); }
  const rc = new THREE.Raycaster(), tri = [V(), V(), V()], bary = V();
  const anchor = (from, dir) => {
    rc.set(from, dir); const h = rc.intersectObjects(meshes, false)[0];
    if (!h) throw new Error('wear: ' + ch.name + ' ray missed the body at ' + from.toArray().map(v => v.toFixed(2)).join(','));
    const ids = [h.face.a, h.face.b, h.face.c]; ids.forEach((i, j) => skinnedWorld(h.object, i, tri[j])); new THREE.Triangle(tri[0], tri[1], tri[2]).getBarycoord(h.point, bary);
    const n = V().subVectors(tri[1], tri[0]).cross(V().subVectors(tri[2], tri[0]));
    return { o: h.object, ids, w: bary.toArray(), flip: n.dot(dir) > 0 ? -1 : 1 };
  };
  const at = (a, lift = 0) => {
    a.ids.forEach((i, j) => skinnedWorld(a.o, i, tri[j])); const p = V(); tri.forEach((q, j) => p.addScaledVector(q, a.w[j]));
    const n = V().subVectors(tri[1], tri[0]).cross(V().subVectors(tri[2], tri[0])).normalize().multiplyScalar(a.flip); return { p: p.addScaledVector(n, lift), n };
  };
  const F = (x, y) => anchor(V(x, y, 5), V(0, 0, -1)), B = (x, y) => anchor(V(x, y, -5), V(0, 0, 1)), S = (s, y, z) => anchor(V(s * 5, y, z), V(-s, 0, 0));
  const c = { bl: B(-bagHalf, bot + 0.03), br: B(bagHalf, bot + 0.03), tl: B(-bagHalf, top - 0.03), tr: B(bagHalf, top - 0.03) };
  /* 包的整個背面範圍都取樣（不只四個角）：彎腰時腰和大腿會往後凸 / sample the whole footprint: the waist and hips bulge when bending */
  const grid = []; for (const gx of [-bagHalf * 1.5, 0, bagHalf * 1.5]) for (let i = 0; i <= 5; i++) grid.push(B(gx, bot - 0.02 + (top - bot) * i / 5));
  const halfW = Math.abs(at(S(1, mid, 0)).p.x), zf = at(F(sx, mid)).p.z, zb = at(B(sx, mid)).p.z;
  const paths = [-1, 1].map(s => [F(s * sx, strapTop), F(s * sx, (strapTop + mid) / 2), F(s * sx, mid), F(s * (halfW - 0.015), mid), S(s, mid, zf - 0.02), S(s, mid, 0), S(s, mid, zb + 0.02), B(s * (halfW - 0.015), mid), B(s * (bagHalf + 0.02), mid)]);
  for (const b in bones) { ch.bones[b].quaternion.copy(bones[b][0]); ch.bones[b].position.copy(bones[b][1]); }
  ch.root.position.copy(keepP); ch.root.rotation.copy(keepR); ch.root.updateMatrixWorld(true);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), segs = []; par.add(bag);
  for (const P of paths) for (let i = 0; i + 1 < P.length; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.055, 0.022), mat); m.castShadow = true; m.name = 'strap'; par.add(m); segs.push({ m, a: P[i], b: P[i + 1] }); }
  const M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), self = { gap: 0 };
  // ch.play()＋IK 之後呼叫；show=false 就藏起來 / call after posing; show=false hides everything
  self.update = (show = true) => {
    bag.visible = show; for (const s of segs) s.m.visible = show; if (!show) return;
    ch.root.updateMatrixWorld(true); for (const o of meshes) o.skeleton.update();
    const bl = at(c.bl).p, br = at(c.br).p, tl = at(c.tl).p, tr = at(c.tr).p;
    X.subVectors(br, bl).add(tr).sub(tl).normalize(); Y.subVectors(tl, bl).add(tr).sub(br).normalize(); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X).normalize();   /* Z＝從背部指向身體前面 / from the back toward the chest */
    const mm = bl.clone().add(br).add(tl).add(tr).multiplyScalar(0.25);
    /* 四個角裡最往後的那個決定包的深度：包不會插進背裡；gap＝最鬆那個角離包多遠（檢查用）/ the rearmost corner sets the depth; gap is the loosest corner, for the checker */
    const ds = [bl, br, tl, tr].map(p => p.dot(Z)), gs = grid.map(a => at(a).p.dot(Z)), back = Math.min(...ds, ...gs); self.gap = Math.min(...ds) - back + 0.004;   /* 最貼近的那個角離包多遠 */
    bag.position.copy(mm).addScaledVector(Z, back - 0.004 - mm.dot(Z)).addScaledVector(Y, -(top - bot) / 2); M.makeBasis(X, Y, Z); bag.quaternion.setFromRotationMatrix(M);
    if (tilt) { const h = top - bot, piv = bag.position.clone().addScaledVector(Y, h); bag.position.copy(piv).addScaledVector(Y, -h * Math.cos(tilt)).addScaledVector(Z, -h * Math.sin(tilt)); bag.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(X, tilt)); }
    bag.updateMatrixWorld(true);
    for (const s of segs) {
      const a = at(s.a, 0.012), b = at(s.b, 0.012); X.subVectors(b.p, a.p); const L = X.length(); if (L < 1e-5) { s.m.visible = false; continue; }
      X.divideScalar(L); Z.copy(a.n).add(b.n).normalize(); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z);
      s.m.quaternion.setFromRotationMatrix(M); s.m.position.copy(a.p).add(b.p).multiplyScalar(0.5); s.m.scale.set(L + 0.02, 1, 1);
    }
  };
  self.update(false); return self;
}
