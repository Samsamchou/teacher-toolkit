// acting.js — 共用演技：手的定位、手指、眼神、呼吸、副歌固定手勢（know → not → alone → open）。
// 用法：A = makeActor(ch)（載入後、play 之前呼叫一次）→ 每格 ch.play(...) 之後再呼叫這裡的函式。
// 方向都用「身體座標」：+x＝角色的左手邊、+y 上、+z 角色的正前方（由 Spine2 的轉動決定），所以角色轉身、彎腰都跟著。
import * as THREE from 'three';
import { armIK, orientHand, palmPos } from './rig.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ramp = (t, a, b, c = 1e9, d = 1e9 + 1) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
const _q1 = Q(), _q2 = Q(), _q3 = Q();

export function worldTurn(b, axis, a) {          // 骨頭繞世界軸多轉 a 弧度
  _q1.setFromAxisAngle(axis, a); b.getWorldQuaternion(_q2); _q1.multiply(_q2); b.parent.getWorldQuaternion(_q3); b.quaternion.copy(_q3.invert().multiply(_q1)); b.updateWorldMatrix(false, true);
}
export function makeActor(ch) {
  ch.obj.updateWorldMatrix(true, true);
  const inv = b => b.getWorldQuaternion(Q()).invert(), B = ch.bones, pos = b => b.getWorldPosition(V(0, 0, 0)), o = ch.obj.position, yaw = ch.obj.getWorldQuaternion(Q()).invert();
  const loc = v => v.clone().sub(o).applyQuaternion(yaw);     // 靜止時相對角色原點（角色面向 +z）
  const P = []; let v = V(0, 0, 0), sh = null;
  ch.inner.traverse(m => { if (!m.isSkinnedMesh) return; sh = sh || m; const g = m.geometry, hi = m.skeleton.bones.findIndex(b => /Head$/.test(b.name));
    for (let i = 0; i < g.attributes.position.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (g.attributes.skinIndex.getComponent(i, k) === hi) w += g.attributes.skinWeight.getComponent(i, k);
      if (w < .6) continue; m.getVertexPosition(i, v); v.applyMatrix4(new THREE.Matrix4().copy(m.bindMatrixInverse).invert()); P.push(loc(v)); } });
  const bx = new THREE.Box3().setFromPoints(P), q0 = {}; for (const k of ['Head', 'Spine2', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm']) q0[k] = inv(B[k]).multiply(ch.obj.getWorldQuaternion(Q()));
  const hp = loc(pos(B.Head)), h = bx.max.y - bx.min.y;
  const armR = {};   // 上臂粗細（綁定姿勢，上臂中段的頂點到骨頭軸線的中位距離）
  for (const s of ['Left', 'Right']) { const a = loc(pos(B[s + 'Arm'])), b = loc(pos(B[s + 'ForeArm'])), ax = b.clone().sub(a), L = ax.length(); ax.normalize(); let R = 0;
    ch.inner.traverse(m => { if (!m.isSkinnedMesh) return; const g = m.geometry, bi = m.skeleton.bones.findIndex(x => x.name.replace(/^mixamorig:?/, '') === s + 'Arm'), M = new THREE.Matrix4().copy(m.bindMatrixInverse).invert();
      for (let i = 0; i < g.attributes.position.count; i++) { if (g.attributes.skinIndex.getComponent(i, 0) !== bi || g.attributes.skinWeight.getComponent(i, 0) < .6) continue; m.getVertexPosition(i, v); const q = loc(v.applyMatrix4(M)).sub(a), t = q.dot(ax) / L; if (t < .15 || t > .7) continue; R = Math.max(R, q.addScaledVector(ax, -q.dot(ax)).length()); } });
    armR[s] = R || .045; }
  return { ch, B, q0, head: { P, box: bx, hp, h }, arm: loc(pos(B.LeftForeArm)).distanceTo(loc(pos(B.LeftArm))), armR };
}
const frameQ = (A, bone) => A.B[bone].getWorldQuaternion(Q()).multiply(A.q0[bone]);
export const bodyDir = (A, x, y, z) => V(x, y, z).applyQuaternion(frameQ(A, 'Spine2'));
export const chest = A => A.B.LeftArm.getWorldPosition(V(0, 0, 0)).add(A.B.RightArm.getWorldPosition(V(0, 0, 0))).multiplyScalar(.5);
export const bodyPt = (A, x, y, z) => chest(A).add(bodyDir(A, x, y, z));              // 以兩肩中點為原點
export const headDir = (A, x, y, z) => V(x, y, z).applyQuaternion(frameQ(A, 'Head'));
// 頭側面上的點：sx＝±1、fy＝高度（0 下巴、1 頭頂）、dz＝相對頭中心往前；out＝離表面多遠
export function headSide(A, sx, fy, dz = 0, out = .004, band = 1) {   // band＝取樣帶放大倍數（碰頭髮用 2.2，才會停在頭髮外面）
  const { P, box, hp, h } = A.head, y = box.min.y + h * fy, z = (box.min.z + box.max.z) / 2 + dz;
  const w = P.reduce((m, p) => Math.abs(p.y - y) < .025 * band && Math.abs(p.z - z) < .03 * band ? Math.max(m, sx * p.x) : m, 0);
  return A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, sx * (w + out), y - hp.y, z - hp.z));
}
// 坐姿手的休息位置：掌心放在自己大腿上（k＝混合；nudge 讓兩手不對稱）
export function restOnThigh(A, side, k = 1, along = .62, lift = .088) {
  const a = A.B[side + 'UpLeg'].getWorldPosition(V(0, 0, 0)), b = A.B[side + 'Leg'].getWorldPosition(V(0, 0, 0)), d = b.clone().sub(a).normalize(), up = bodyDir(A, 0, 1, 0); up.addScaledVector(d, -up.dot(d)).normalize(); const x = side === 'Left' ? 1 : -1;
  fingers(A, side, [.16, .2, .24, .28], k); return reach(A, side, a.lerp(b, along).addScaledVector(up, lift).add(bodyDir(A, x * .012, 0, 0)), d.clone().add(bodyDir(A, -x * .35, 0, 0)), up.clone().negate(), bodyDir(A, x, -.6, -.5), k);
}
// 眼神：頭頸轉向世界座標 target（限制角度），k＝0–1
export function gaze(A, target, k = 1, max = .9) {
  for (const [bone, share] of [['Neck', .35], ['Head', 1]]) { const b = A.B[bone], f = headDir(A, 0, 0, 1), d = target.clone().sub(A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, .12, 0))).normalize();
    const ang = Math.min(f.angleTo(d), max) * share * k; if (ang < 1e-3) continue; worldTurn(b, f.clone().cross(d).normalize(), ang); }
}
// 呼吸：胸口微微起伏、肩膀跟著；deep＝深呼吸加倍
export function breath(A, t, amp = 1, rate = 1.7) {
  const s = Math.sin(t * rate), ax = bodyDir(A, 1, 0, 0); worldTurn(A.B.Spine1, ax, -s * .012 * amp); worldTurn(A.B.Spine2, ax, -s * .014 * amp); worldTurn(A.B.Head, ax, s * .018 * amp);
}
// 站姿：兩臂往外張一點，手才不會插進腿側
export function armsOut(A, a = .12) { const z = bodyDir(A, 0, 0, 1); worldTurn(A.B.LeftArm, z, a); worldTurn(A.B.RightArm, z, -a); }
// 手指：curl＝四指每節彎多少（陣列或數字；食指 小指），thumb＝拇指；k＝和原動作混合
export function fingers(A, side, curl = .15, k = 1) {
  const ch = A.ch, H = A.B[side + 'Hand'], R = ch.handRest[side]; H.updateWorldMatrix(true, true); H.getWorldQuaternion(_q1);
  const f = R.f.clone().applyQuaternion(_q1), n = R.n.clone().applyQuaternion(_q1), ax = f.clone().cross(n).normalize();
  ['Index', 'Middle', 'Ring', 'Pinky'].forEach((fn, i) => { const c = Array.isArray(curl) ? curl[i] : curl + i * .035; for (let j = 1; j <= 3; j++) { const b = A.B[side + 'Hand' + fn + j]; if (!b) continue;
    b.quaternion.slerp(ch.restLocal[side + 'Hand' + fn + j].q, k); b.updateWorldMatrix(false, true); worldTurn(b, ax, c * k); } });
}
const tip = (A, side, fn = 'Index') => { const b = A.B[side + 'Hand' + fn + '4'] || A.B[side + 'Hand' + fn + '3']; b.updateWorldMatrix(true, false); return b.getWorldPosition(V(0, 0, 0)); };
// 手到 p（anchor＝'palm' 掌心｜'tip' 食指尖）；f 手指方向、n 掌心方向、pole 手肘方向（都是世界方向）；回傳誤差（公尺）
export function reach(A, side, p, f, n, pole, k = 1, anchor = 'palm') {
  const ch = A.ch, names = ['Arm', 'ForeArm', 'Hand'], keep = names.map(x => A.B[side + x].quaternion.clone()), at = () => anchor === 'tip' ? tip(A, side) : palmPos(ch, side); const w = p.clone();
  if (anchor === 'tip') w.addScaledVector(f.clone().normalize(), -.14);
  if (A.push && A.push[side]) p = p.clone().add(A.push[side]);
  for (let i = 0; i < 6; i++) { armIK(ch, side, w, pole, 1); orientHand(ch, side, f, n, 1); w.add(p.clone().sub(at())); }
  const e = at().distanceTo(p);
  if (k < 1) { names.forEach((x, i) => { const b = A.B[side + x], z = b.quaternion.clone(); b.quaternion.copy(keep[i]).slerp(z, k); }); A.B[side + 'Arm'].updateWorldMatrix(true, true); }
  return e;
}
// 一隻手照關鍵姿勢走：keys＝[{t, p(), f(), n(), pole(), curl, anchor, arc}]，t 之前 lead 秒從原動作接手，最後一個 key 之後維持；rel＝放手時間
export function handTrack(A, side, t, keys, lead = .35, rel = 1e9, relDur = .5) {
  if (t < keys[0].t - lead) return 0; let i = 0; while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], hold = a.hold || 0, s = b ? ease((t - a.t - hold) / Math.max(.01, b.t - a.t - hold)) : 0, k = ease((t - keys[0].t + lead) / lead) * (1 - ease((t - rel) / relDur));
  const L = (x, y) => b ? x.clone().lerp(y, s) : x, curl = (a.curl || [.15, .18, .22, .25]).map((c, j) => b ? c + ((b.curl || [.15, .18, .22, .25])[j] - c) * s : c);
  fingers(A, side, curl, k);
  const palmOf = (key) => { let p = key.p(); return p; };
  let p = palmOf(a), f = a.f(), n = a.n(), pole = a.pole();
  // tip 與 palm 混合時，先把 tip 目標換成掌心目標（手指方向往回退一段）
  const conv = (key, pp) => key.anchor === 'tip' ? pp.clone().addScaledVector(key.f().normalize(), -(A.tipLen || (A.tipLen = palmTip(A, side)))) : pp;
  if (!b) return reach(A, side, p, f, n, pole, k, a.anchor || 'palm') * k;
  if (s <= 0) return reach(A, side, p, f, n, pole, k, a.anchor || 'palm') * k;
  if (s >= 1) return reach(A, side, b.p(), b.f(), b.n(), b.pole(), k, b.anchor || 'palm') * k;
  p = conv(a, p).lerp(conv(b, b.p()), s); if (b.arc) p.add(b.arc().multiplyScalar(Math.sin(Math.PI * s)));
  f = L(f, b.f()).normalize(); n = L(n, b.n()).normalize(); pole = L(pole, b.pole());
  return reach(A, side, p, f, n, pole, k) * k;
}
function palmTip(A, side) { return palmPos(A.ch, side).distanceTo(tip(A, side)); }

// ═════════ 副歌固定手勢 ═════════  T＝{know, not, alone, open}（場景秒），end＝放手時間
const POINT = [.03, .75, .85, .9], SOFT = [.12, .16, .2, .24];
export function chorus(A, t, T, { end = 1e9, openTo = null } = {}) {
  const sw = Math.min(.24, (T.alone - T.not) * .8), R = -1, U = A.arm;
  const armPt = (side, fr, nx) => { const a = A.B[side + 'Arm'].getWorldPosition(V(0, 0, 0)), b = A.B[side + 'ForeArm'].getWorldPosition(V(0, 0, 0)); return a.lerp(b, fr).addScaledVector(bodyDir(A, nx, 0, -.8).normalize(), -(A.armR[side] + .016)); };
  // 手臂短又粗的體型搆不到對側上臂（交叉時兩手會互相擠）：雙手並排按在自己胸口（A.hug＝{in, chestR, down}）
  const H = A.hug, wp = n => A.B[n].getWorldPosition(V(0, 0, 0)), onChest = sd => wp(sd + 'Arm').lerp(chest(A), H.in).addScaledVector(bodyDir(A, 0, 0, 1), H.chestR).addScaledVector(bodyDir(A, 0, 1, 0), -H.down);
  const hugR = () => H ? onChest('Right') : armPt('Left', .22, -.5), hugL = () => H ? onChest('Left') : armPt('Right', .3 + (A.hugFr || 0), .2);
  const D = (x, y, z) => () => bodyDir(A, x, y, z);
  // 放開時，手的出發點固定在「抱好那一刻」的位置（不跟著另一隻正在離開的手臂跑）
  const FZ = {}, loc = P => { const d = P.clone().sub(bodyPt(A, 0, 0, 0)); return [d.dot(bodyDir(A, 1, 0, 0)), d.dot(bodyDir(A, 0, 1, 0)), d.dot(bodyDir(A, 0, 0, 1))]; }, unloc = q => bodyPt(A, q[0], q[1], q[2]);
  const open = sx => openTo ? openTo[sx > 0 ? 'Left' : 'Right'] : null;
  const OP = sx => ({ t: T.open + (sx > 0 ? .1 - (A.openDt || 0) : -.06 + (A.openDt || 0)), p: () => open(sx) || bodyPt(A, sx * U * 1.45, -U * .55, U * .75), f: D(sx * .75, .12, .65), n: D(0, .75, .65), pole: D(sx * .5, -1, -.2), curl: SOFT, arc: () => bodyDir(A, sx * .02, sx > 0 ? .0 : .05, (sx > 0 ? .12 + (A.openArcL || 0) : .2 + (A.openArcR || 0))) });
  const kR = [
    { t: T.know - .14, p: () => headSide(A, R, .48, .06, .075, 1.8), f: D(.66, .74, -.12), n: D(.55, -.45, -.1), pole: D(-.75, -1, .3), curl: POINT, anchor: 'tip' },
    { t: T.know, hold: Math.min(.28, (T.not - T.know) * .35), p: () => headSide(A, R, .5, .05, .012, 1.8), f: D(.66, .74, -.12), n: D(.55, -.45, -.1), pole: D(-.75, -1, .3), curl: POINT, anchor: 'tip' },
    { t: T.not - sw * .5, p: () => bodyPt(A, -U * 1.15, -U * .1, U * 1.12), f: D(-.25, 1, .1), n: D(0, 0, 1), pole: D(-.7, -1, 0), curl: SOFT, arc: () => bodyDir(A, -.11, 0, .09) },
    { t: T.not + sw * .4, p: () => bodyPt(A, -U * .3, -U * .1, U * 1.25), f: D(.28, 1, .1), n: D(0, 0, 1), pole: D(-.6, -1, 0), curl: SOFT },
    { t: T.alone, hold: Math.max(.1, (T.open - T.alone) * .45), p: () => FZ.R ? unloc(FZ.R) : hugR(), f: H ? D(.55, .8, -.1) : D(.78, .3, -.55), n: H ? D(0, .1, -1) : D(-.5, 0, -.8), pole: H ? D(-.8, -1, .1) : D(-.45, -1, .55), curl: [.38, .42, .46, .5], arc: () => bodyDir(A, 0, .02, .09 + (A.hugArcR || 0)) },
    OP(-1)];
  const t0 = T.not - sw * .6, kL = [   // 左手先收在左腰前（讓右手先過去），右手抱好後才從前面繞上去
    { t: t0, hold: Math.max(0, T.alone - .06 - t0), p: () => bodyPt(A, U * .95, -U * 1.25, U * .6), f: D(-.3, -.2, .9), n: D(-.9, 0, -.3), pole: D(.8, -1, -.2), curl: SOFT },
    { t: T.alone + .2, hold: Math.max(.12, T.open - T.alone - .3), p: () => FZ.L ? unloc(FZ.L) : hugL(), f: H ? D(-.55, .8, -.1) : D(-.78, .3, -.55), n: H ? D(0, .1, -1) : D(.2, 0, -.95), pole: H ? D(.8, -1, .1) : D(.45, -1, .55), curl: [.38, .42, .46, .5], arc: () => bodyDir(A, .04, .03, .13 + (A.hugArc || 0)) },
    OP(1)];
  const bend = ramp(t, T.alone - .25, T.alone + .05, T.open - .25, T.open + .1); worldTurn(A.B.Spine1, bodyDir(A, 1, 0, 0), .12 * bend); worldTurn(A.B.Head, bodyDir(A, 1, 0, 0), .1 * bend - .1 * ramp(t, T.open - .1, T.open + .2));
  worldTurn(A.B.Head, bodyDir(A, 0, 1, 0), .16 * Math.sin((t - T.not) * 14) * ramp(t, T.not - .25, T.not - .05, T.not + .15, T.not + .3));   // not：頭也輕輕搖
  const run = (tt = t) => [handTrack(A, 'Right', tt, kR, .4, end), handTrack(A, 'Left', tt, kL, .35, end)]; A.push = { Left: V(0, 0, 0), Right: V(0, 0, 0) };
  const tH = T.alone + kR[4].hold - .01; if (t > tH && A.freezeHug) { run(tH); run(tH); const r = loc(hugR()), l = loc(hugL()); FZ.R = r; FZ.L = l; }
  let e = run();
  if (t > T.know + .1 && t < T.open + .45) { if (t > T.not - .1) { run(); e = run(); }
    for (let i = 0; i < 7; i++) { let moved = false; for (const sd of ['Left', 'Right']) { const q = selfPen(A, sd); if (q[0] > .8) { A.push[sd].add(V(q[2], q[3], q[4]).multiplyScalar(q[0] / 100 + .007)); moved = true; } } if (!moved) break; run(); e = run(); } }
  A.dbg = [A.push.Left.length(), A.push.Right.length(), A.arm, A.armR.Left]; A.push = null; return e;
}

// ═════════ 檢查：手（含手指）有沒有插進自己的身體、腿、頭、另一隻手臂 ═════════ 回傳 [最深公分, 位置]
// 12/01 改：先用法線找可疑點，再用射線確認真的在「身體封閉面」裡面（頭髮尖刺的法線會誤判）；深度＝到最近表面的距離。
const _rm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), _rc = new THREE.Raycaster(), _DIRS = [V(.31, .92, .23).normalize(), V(-.77, .12, .63).normalize(), V(.2, -.35, -.91).normalize()];
export function selfPen(A, side) {
  const v = V(0, 0, 0); let worst = 0, where = '', wn = [0, 0, 0];
  A.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry, N = g.attributes.position.count, names = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')), SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; const key = 'sp' + side;
    if (!o.userData[key]) { const dom = new Array(N); for (let i = 0; i < N; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } dom[i] = names[bi]; } const own = n => n.startsWith(side + 'Hand') || n.startsWith(side + 'ForeArm'), ix = []; for (let t = 0; t < g.index.count; t += 3) { const a = g.index.getX(t), b = g.index.getX(t + 1), c = g.index.getX(t + 2); if (!own(dom[a]) && !own(dom[b]) && !own(dom[c])) ix.push(a, b, c); } o.userData[key] = { dom, ix, hand: dom.map((n, i) => n.startsWith(side + 'Hand') ? i : -1).filter(i => i >= 0) }; }
    const C = o.userData[key], M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { o.getVertexPosition(i, v); v.applyMatrix4(M); pos.set([v.x, v.y, v.z], i * 3); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setIndex(C.ix); tg.computeVertexNormals(); const nr = tg.attributes.normal.array, cell = .03, grid = new Map(), gk = (x, y, z) => x + ',' + y + ',' + z, seen = new Set(C.ix);
    for (const i of seen) { const k = gk(Math.floor(pos[i * 3] / cell), Math.floor(pos[i * 3 + 1] / cell), Math.floor(pos[i * 3 + 2] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
    const cand = []; for (const h of C.hand) { const x = pos[h * 3], y = pos[h * 3 + 1], z = pos[h * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); let d = 1e9, b = -1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const q of grid.get(gk(cx + i, cy + j, cz + k)) || []) { const e = (pos[q * 3] - x) ** 2 + (pos[q * 3 + 1] - y) ** 2 + (pos[q * 3 + 2] - z) ** 2; if (e < d) { d = e; b = q; } }
      if (b < 0) continue; const dep = -((x - pos[b * 3]) * nr[b * 3] + (y - pos[b * 3 + 1]) * nr[b * 3 + 1] + (z - pos[b * 3 + 2]) * nr[b * 3 + 2]); if (dep > .006) cand.push([Math.min(dep, Math.sqrt(d)), x, y, z, C.dom[h] + '→' + C.dom[b], nr[b * 3], nr[b * 3 + 1], nr[b * 3 + 2]]); }
    cand.sort((p, q) => q[0] - p[0]); const mesh = new THREE.Mesh(tg, _rm); mesh.updateMatrixWorld(true); tg.computeBoundingSphere(); for (const c of cand.slice(0, 40)) { if (c[0] <= worst) break; let odd = 0; for (const d of _DIRS) { _rc.set(V(c[1], c[2], c[3]), d); _rc.far = 4; if (_rc.intersectObject(mesh, false).length % 2) odd++; } if (odd >= 2) { worst = c[0]; where = c[4]; wn = [c[5], c[6], c[7]]; } } });
  return [Math.round(worst * 1000) / 10, where, ...wn];
}
