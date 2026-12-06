// s06v4 — v4 116.5–136.0：間奏 3＋第 27–28 句。Luke 轉學。每句：準備 → 動作 → 停住 → 反應。
//   116.5 道別：舊教室下午，黑板 Goodbye, Luke!；Luke 背書包站在門邊揮手，同學揮手回應；Kai 雙手拿著鉛筆盒
//   118.6 Kai 走上前，雙手把鉛筆盒遞給 Luke；Luke 兩手托住接過來，捧在身前，微微一笑
//   120.5 Luke 走到門口，停下回頭看一眼；Kai 和同學揮手
//   第 27 句（122.2）：隔天早上，Luke 的空桌：Kai 輕撫桌面 → 對著空位做手勢 → 張手朝窗外 → 停住；Angela、同學一起做
//   126.4 從背後看兩人張手對著窗外 → 亮白轉場 → 新學校教室（藍牆、黑板 Welcome, Luke!）：Luke 一個人坐著，新同學在後面聊天
//   130.1 Luke 低頭看鉛筆盒 → 掀開蓋子 → 看到紙條 → 拿起來
//   第 28 句（132.1）：紙條特寫（We miss you, Luke!）→ Luke 做手勢，新同學走過來 → 張手：右手和新同學握手、左邊的同學揮手
import { THREE, V, C, prog, ease, lerp, clamp, camAt } from '../engine/world.js';
import { classroom4, makePost4, prop, pencilCase, noteSheets } from './sets4.js';
import { palmPos, headSide, chest, restOnThigh, loadActor, measureSit, sitAt, standAt, face, chorusT, keepCards, boxPen, worldTurn, bodyDir, bodyPt, headDir, gaze, handTrack, ramp, selfPen, reach, fingers, chorus, armsOut, breath, holdPt } from '../engine/act4.js';
const S0 = 116.5, DUR = 19.5, UP = V(0, 1, 0);
export async function setup({ renderer }) {
  keepCards([3, 5]);
  const cam = new THREE.PerspectiveCamera(38, 16 / 9, .03, 300), keys = [];
  // ── 舊教室（道別、第 27 句）──
  const K = new THREE.Scene(); K.background = C('#cfe8ff'); const cls = await classroom4(K, renderer, { board: 'Goodbye, Luke!', boardX: 470, door: true }), OA = {};
  for (const c of ['LT', 'KT', 'AT', 'MT', 'C1T', 'C2T']) OA[c] = await loadActor(K, c, ['idle', 'walk', 'wave']); OA.C2T.hug = { in: .62, chestR: .15, down: .07 };   /* 12/05 第三輪：Kai、Angela、Mandy、紫衣的抱自己改回 chorus 內建的全片同一種（右手扣左上臂中段、左手在右手肘上方）；紅衣維持雙手按胸口 */ const oT = await loadActor(K, 'TT', ['idle']);
  const bag = await prop('P04', .36); K.add(bag); const pc = await pencilCase(.21); K.add(pc);
  const LD = cls.desks.find(d => d.r === 1 && d.c === 0), ldb = new THREE.Box3().setFromObject(LD.desk, true), KDB = cls.desks.filter(d => d !== LD).map(d => new THREE.Box3().setFromObject(d.desk, true));
  // ── 新學校教室（第 28 句）──
  const N = new THREE.Scene(); N.background = C('#cfe8ff'); const ncl = await classroom4(N, renderer, { board: 'Welcome, Luke!', wall: '#e3edf7', lower: '#8fb3d9', floor: '#c49a72' });
  const nL = await loadActor(N, 'LT', ['idle', 'sit']); measureSit(nL); const HH27 = {}, HP27 = { AT: { gapR: .05, fR: .65 }, C1T: { fR: .85 }, MT: { gapR: .08, fR: .55, fL: .85, zL: 2.0 } }, HL27 = { KT: .15, AT: .15, C1T: .15, MT: .15 }, OAL27 = { C1T: .08 }   /* 12/06：紫衣放開時左前臂往前繞 8 公分（原本掃過肚子 1.1 公分）；Mandy 右手 fR .55（前臂不碰脖子） */;   /* 12/05 第三輪：坐著抱自己也改用 chorus 內建的抱法（原本雙手按胸口）；抱姿微調在 frame 裡設（luke.hugP） */ const NA = {}; for (const c of ['N1T', 'N2T', 'N3T']) NA[c] = await loadActor(N, c, ['idle', 'walk', 'wave', 'cheer']);
  if ((window.T6 || {}).press) { OA.AT.hug = { in: .66, chestR: .16, down: .09 }; OA.MT.hug = { in: .72, chestR: .2, down: .11 }; OA.KT.hug = { in: .66, chestR: .17, down: .1 }; OA.C1T.hug = { in: .66, chestR: .17, down: .1 }; nL.hug = { in: .66, chestR: .17, down: .1 }; }   /* 除錯用：舊的雙手按胸口（比較用） */
  const pc2 = await pencilCase(.21); N.add(pc2); const { sheet, folded } = noteSheets(); N.add(sheet, folded); const sheetDesk = noteSheets().sheet; N.add(sheetDesk);
  // Luke 的新座位：椅子拉近桌子、座面高度＝Luke 坐姿高度
  // 這些孩子坐高很矮（座面約 32 公分）：整間教室的椅子調到坐得到、桌面調到「座面＋24 公分」，手肘才會在桌面上方（原本 66 公分的桌面比手肘高，前臂會穿過桌子）
  const MD = ncl.desks.find(d => d.r === 1 && d.c === 1), ray = new THREE.Raycaster(); MD.chair.updateMatrixWorld(true); ray.set(V(MD.x, 3, MD.chair.position.z + .04), V(0, -1, 0)); const seat0 = ray.intersectObject(MD.chair, true)[0].point.y, DESKH = nL.sit.h + .24;
  for (const d of ncl.desks) { d.chair.scale.y *= nL.sit.h / seat0; d.desk.scale.y *= DESKH / .66; d.desk.updateMatrixWorld(true); }
  const mdb = new THREE.Box3().setFromObject(MD.desk, true), CH0 = mdb.max.z + .3; MD.chair.position.z = CH0;
  MD.chair.updateMatrixWorld(true); const chb = new THREE.Box3().setFromObject(MD.chair, true), SEAT = V(MD.x, 0, chb.min.z + .03), TOP = mdb.max.y;
  window.S6 = { seat0, sitH: nL.sit.h, desk: [mdb.min.toArray(), mdb.max.toArray()], chair: [chb.min.toArray(), chb.max.toArray()] };

  const post = makePost4(renderer, K, cam), D = (A, x, y, z) => () => bodyDir(A, x, y, z), eyeOf = A => A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, .12, .08));
  const base = { sat: 1.05, tint: '#ffffff', vig: .2, fade: 0, aperture: .0004, maxblur: .003, bloom: .28, threshold: .9, radius: .5 };
  const draw = (scene, st, o = {}) => { if (window.CAMSET) { const [cp, cl, cf] = window.CAMSET; cam.position.set(...cp); cam.fov = cf; cam.updateProjectionMatrix(); cam.lookAt(V(...cl)); }   /* 除錯：固定鏡頭 */ post.set({ ...base, scene, camera: cam, t: st, ...o }); post.render(); };
  const C27 = (T => ({ ...T, alone: T.alone - ((window.T6 || {}).ae ?? 0), open: T.open + ((window.T6 || {}).oe ?? 0) }))(chorusT(27)), C28 = chorusT(28, 135.5), SING = [122.2, 132.1], dbg = { L: [], box: null, who: null };
  const yawTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
  /* 書包：方向跟著上半身（Spine2）轉；每格量背部表面（脊椎骨帶動的頂點，中線左右 10 公分、書包高度範圍內最靠後的點），書包的背帶面貼上去（12/02 全片檢查：浮在背後 15 公分、回頭時沒跟著轉） */
  bag.updateMatrixWorld(true); const bagLB = new THREE.Box3().setFromObject(bag, true); let bagPanel = 9; bag.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position, w = V(0, 0, 0); for (let i = 0; i < pa.count; i++) { w.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(o.matrixWorld); if (Math.abs(w.x) < .03) bagPanel = Math.min(bagPanel, w.z); } });   /* 背板＝中線上最靠背的面（模型的背帶往外拱 14 公分，不能拿背帶當貼背的面） */
  function putBag(a) { const X = bodyDir(a, 1, 0, 0), Y = bodyDir(a, 0, 1, 0), Z = bodyDir(a, 0, 0, 1); bag.visible = true; bag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.clone().negate(), Y, Z.clone().negate()));   /* 模型背帶在 +z 那面 → 轉 180 度，背帶貼背、口袋朝外（12/02 老師：背反了） */
    const S = a.B.Spine1.getWorldPosition(V(0, 0, 0)), y0 = T6().by ?? -.2, v = V(0, 0, 0); let back = 9;
    a._spV = a._spV || domIdx(a).filter(([, , n]) => /^(Spine1|Spine2)$/.test(n));
    for (const [o, i] of a._spV) { o.getVertexPosition(i, v); v.applyMatrix4(o.bindMatrixInverse.clone().invert()).sub(S); const y = v.dot(Y), x = v.dot(X); if (Math.abs(x) < .1 && y > y0 + bagLB.min.y + .02 && y < y0 + bagLB.max.y - .02) back = Math.min(back, v.dot(Z)); }
    const zc = back + bagPanel - (T6().bg ?? .006); bag.position.copy(S).addScaledVector(Z, zc).addScaledVector(Y, y0); a._bagZ = [back, zc]; }
  // 盒子姿勢：c＝中心、X＝長邊、up＝上。鉛筆盒原點在底面中心
  const place = (o, b) => { const Z = b.X.clone().cross(b.up).normalize(); o.visible = true; o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(b.X, b.up, Z)); o.position.copy(b.c).addScaledVector(b.up, -o.hh); return { ...b, nz: Z, hw: o.hw, hh: o.hh, th: o.dep }; };
  // 雙手拿盒子：'ends'＝手掌貼兩端（手指朝前）、'under'＝手掌托在底下靠兩端。回傳兩手誤差（公尺）
  const grip = (A, b, mode, k = 1, off = 0) => ['Left', 'Right'].map(sd => { if (k <= 0) return 0; const x = sd === 'Left' ? 1 : -1, sg = Math.sign(b.X.dot(bodyDir(A, 1, 0, 0))) || 1, e = b.X.clone().multiplyScalar(x * sg), out = bodyDir(A, 0, 0, 1); out.addScaledVector(b.up, -out.dot(b.up)).normalize();
    if (mode === 'ends') { fingers(A, sd, [.3, .32, .36, .4].map(c => c * (T6().ec ?? .85)), k); return reach(A, sd, b.c.clone().addScaledVector(e, b.hw + .024 + off * (T6().ko ?? .05)).addScaledVector(out, -(b.kb ?? T6().kb ?? .03) - off * (T6().kob ?? .03)).addScaledVector(b.up, off * (T6().kou ?? .02))   /* 12/05 第三輪收尾：Kai 握盒子兩端靠自己這半邊 3 公分、手指少彎一點（小指不再伸到 Luke 托盒子的前臂上） */, out.clone().multiplyScalar(.8).addScaledVector(b.up, T6().ef ?? .3).addScaledVector(e, -.12).normalize(), e.clone().negate(), bodyDir(A, x * .7, -1, -.1), k); }
    fingers(A, sd, [.04, .05, .07, .09], k); return reach(A, sd, b.c.clone().addScaledVector(e, b.hw * ((window.T6 || {}).ux ?? 1.0)).addScaledVector(b.up, -(b.hh + ((window.T6 || {}).uy ?? .042) + (sd === 'Left' ? ((window.T6 || {}).uyl ?? -.024) : ((window.T6 || {}).uyr ?? -.02)   /* 盒底兩端是圓角：手要比盒底平面再高一點才貼得到（用盒子網格實量，兩掌 0–0.3 公分） */) + (b.ua || 0))).addScaledVector(out, -(T6().lb2 ?? 0)), out.clone().addScaledVector(e, (window.T6 || {}).fe ?? -.2).addScaledVector(b.up, (window.T6 || {}).fu ?? 0).normalize(), b.up.clone().addScaledVector(e, (window.T6 || {}).ne ?? 0).normalize(), bodyDir(A, x * ((window.T6 || {}).px ?? 1.0), -1, (window.T6 || {}).pz ?? -.3), k); });

  // 穿透檢查用的盒子：桌面板、手掌（握手時量兩人的手有沒有互相穿過）；鉛筆盒的盒身／盒蓋由 pencilCase.boxes() 給
  const slab = bx => ({ name: 'desk', c: V((bx.min.x + bx.max.x) / 2, bx.max.y - .015, (bx.min.z + bx.max.z) / 2), X: V(1, 0, 0), up: V(0, 1, 0), nz: V(0, 0, 1), hw: (bx.max.x - bx.min.x) / 2, hh: .015, th: bx.max.z - bx.min.z });
  const handBox = (A, sd, ins = 0) => { const Hd = A.B[sd + 'Hand']; Hd.updateWorldMatrix(true, false); const q = Hd.getWorldQuaternion(new THREE.Quaternion()), R = A.ch.handRest[sd], f = R.f.clone().applyQuaternion(q).normalize(), n = R.n.clone().applyQuaternion(q).normalize(); return { name: A.code + sd, c: palmPos(A.ch, sd).addScaledVector(n, -ins), X: f.clone().cross(n).normalize(), up: f, nz: n, hw: .022, hh: .026, th: .014 }; };   /* ins：盒子往手裡縮（牽手只量插進手裡，掌心貼掌心不算，同 s03） */
  const T6 = () => window.T6 || {};
  /* 人和人的穿透檢查：別人的軀幹盒、頭盒（第一次用到時從模型量，縮 0.88 倍，頭髮尖不算） */
  const domIdx = A => { if (A._dom) return A._dom; const r = []; A.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry, nm = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')), SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; for (let i = 0; i < g.attributes.position.count; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } r.push([o, i, nm[bi]]); } }); return (A._dom = r); };
  const torsoDim = A => { if (A._tor) return A._tor; const c0 = chest(A), X = bodyDir(A, 1, 0, 0), Y = bodyDir(A, 0, 1, 0), Z = bodyDir(A, 0, 0, 1), lo = [9, 9, 9], hi = [-9, -9, -9], v = V(0, 0, 0);
    for (const [o, i, n] of domIdx(A)) { if (!/^(Spine|Spine1|Spine2)$/.test(n)) continue; o.getVertexPosition(i, v); v.applyMatrix4(new THREE.Matrix4().copy(o.bindMatrixInverse).invert()).sub(c0); const q = [v.dot(X), v.dot(Y), v.dot(Z)]; q.forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }); }
    return (A._tor = { c: lo.map((a, k) => (a + hi[k]) / 2), h: lo.map((a, k) => (hi[k] - a) / 2 * .88) }); };
  const torsoBox = A => { const d = torsoDim(A); return { name: A.code + 'torso', c: bodyPt(A, ...d.c), X: bodyDir(A, 1, 0, 0), up: bodyDir(A, 0, 1, 0), nz: bodyDir(A, 0, 0, 1), hw: d.h[0], hh: d.h[1], th: d.h[2] * 2 }; };
  const headBox = A => { const b = A.head.box, hp = A.head.hp, c = b.getCenter(V(0, 0, 0)), s = b.getSize(V(0, 0, 0)); return { name: A.code + 'head', c: A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, c.x - hp.x, c.y - hp.y, c.z - hp.z)), X: headDir(A, 1, 0, 0), up: headDir(A, 0, 1, 0), nz: headDir(A, 0, 0, 1), hw: s.x / 2 * .88, hh: s.y / 2 * .88, th: s.z * .88 }; };
  /* 只檢查站得近（1.1 公尺內）的兩人：A 的任何部位插進 B 的軀幹或頭 */
  const pairChk = L => { for (const A of L) for (const B of L) { if (A === B || !A.ch.obj.visible || !B.ch.obj.visible) continue; if (A.ch.obj.position.distanceTo(B.ch.obj.position) > 1.1) continue; dbg.chk.push([A, torsoBox(B)], [A, headBox(B)]); } };
  /* 揮手（自己寫的手勢，不用 Mixamo wave）：手掌在頭的外側上方、掌心朝前、手指朝上，左右擺；w＝權重 */
  const waveHand = (A, sd, st, w, ph = 0, out = .12, fy = .62, fw = 0, nx = -.15) => { if (w <= 0) return 0; const x = sd === 'Left' ? 1 : -1, s = Math.sin((st + ph) * 8) * clamp(w * 1.5 - .5), U = A.arm, p = headSide(A, x, fy, .03, out, 1.8).addScaledVector(bodyDir(A, 0, 1, 0), .02).addScaledVector(bodyDir(A, x, 0, 0), .03 * s).addScaledVector(bodyDir(A, 0, 0, 1), fw);   /* fw＝手往前伸（側面鏡頭時手才不會疊在頭上） */
    /* 舉手路徑：先從腿側往外，再沿著身體外側舉到頭旁（直接混合骨頭角度時手會往前掃到旁邊的人） */
    const lo = bodyPt(A, x * U * 1.85, -U * 1.5, U * .2 + fw), u = ease(clamp(w * 1.25 - .15)); p.lerp(lo, 1 - u).addScaledVector(bodyDir(A, x, 0, 0), .07 * Math.sin(Math.PI * u));
    fingers(A, sd, [.04, .05, .06, .08], w); return reach(A, sd, p, bodyDir(A, x * (.2 + .32 * s), 1, .08).normalize().lerp(bodyDir(A, x * .3, -1, .1).normalize(), 1 - u).normalize(), bodyDir(A, x * nx, -.05, 1).normalize(), bodyDir(A, x, -1, -.35), clamp(w * 4)); };
  // 道別的站位（舊教室前面、右牆門邊）
  // Luke 站在黑板右端前面；同學在他前面排成開口朝鏡頭的弧（不擋 Luke、不擋黑板字）；Kai 在弧中間拿著鉛筆盒
  const LP = V(2.3, 0, -3.55), dd = V(-.35, 0, .94).normalize(), pp = V(.94, 0, .35), at = (a, b) => LP.clone().addScaledVector(dd, a).addScaledVector(pp, b);
  const KP0 = at(1.05, .45), kdir = KP0.clone().sub(LP).normalize(), KP1 = LP.clone().addScaledVector(kdir, (window.T6 || {}).kd ?? .56)   /* Kai 遞盒子時站遠一點：頭、手不碰到 Luke */, DOOR = V(3.75, 0, -3.15);
  const FR = [['AT', at(1.3, -.7)], ['MT', at(1.3, .85)], ['C1T', at(T6().c1a ?? 1.45, T6().c1b ?? -1.5)], ['C2T', at(T6().c2a ?? 1.4, T6().c2b ?? 2.1)]], WS = { AT: 'Right', MT: 'Right', C1T: 'Right', C2T: 'Right' }   /* 紅衣站開一點，黃衣、紅衣都用右手揮：手不擋到彼此的臉 */, TP = V(3.35, 0, -3.95), CA = at(4.3, 0).setY(1.6);
  // 第 27 句：Luke 的空桌
  const kx = ldb.max.x + .18, KS = V(kx, 0, LD.z), AS = V(kx + .08, 0, LD.z + (T6().az ?? .7)), BG = [['MT', V(T6().mx ?? -2.0, 0, T6().mz ?? -1.2)], ['C1T', V(T6().px1 ?? -1.78, 0, T6().pz1 ?? .76)]]   /* Angela 往左 6 公分（12/05：垂著的右手碰到 Kai 的左前臂）；黃衣往左、紫衣往右前：摸桌那格黃衣不躲在 Kai 後面，手勢那格紫衣不躲在橘衣後面；12/05 紫衣站近 Angela（垂手剛好牽得到，原本兩肩相距 58 公分搆不到；也不要太近，摸完桌抬手時 Angela 左前臂才不碰紫衣右手） */;
  const AO = { MT: T6().aom ?? .22, C1T: T6().aoc ?? .26, C2T: T6().ao2 ?? .12, AT: T6().aoa ?? 0, KT: T6().aok ?? 0 };   /* 12/05：站著垂手時前臂不貼進腰側、大腿（每人再往外張多少弧度） */
  const deskPt = dz => V(ldb.max.x - (T6().dkx ?? .11),   /* 12/05：手摸桌面再往裡 4 公分、上身多彎一點（手臂往前伸，前臂不貼進自己胸口；IK 誤差 1 公分內） */ ldb.max.y + ((window.T6 || {}).dy ?? .04), LD.z - .09 + dz);
  // 第 28 句：新同學（後面聊天 → 走過來）
  const GRP = { N1T: V(-.25, 0, 1.95), N3T: V(-.85, 0, 2.2), N2T: V(-1.6, 0, 1.95) }, ARR = { N1T: V(-.38, 0, -.22), N2T: V(T6().n2x ?? -1.6, 0, T6().n2z ?? -.3), N3T: V(T6().n3x ?? -.62, 0, T6().n3z ?? .62) }   /* 條紋衣站在青衣和 Luke 之間的後面：從正面看不再整個躲在青衣身後、手臂像穿過青衣（12/03 第二輪） */   /* 粉紅衣站遠一點：揮手的手不會碰到 Luke 的頭 */;
  const PATH = { N1T: [GRP.N1T, V(-.22, 0, .1), ARR.N1T], N2T: [GRP.N2T, V(-1.66, 0, .1), ARR.N2T], N3T: [GRP.N3T, V(T6().n3mx ?? -.6, 0, 1.5), ARR.N3T] }, WALK = { N1T: [133.1, 135.0], N2T: [133.25, 135.15], N3T: [133.4, 135.3] };
  const along = (P, k) => { const L = [P[0].distanceTo(P[1]), P[1].distanceTo(P[2])], d = k * (L[0] + L[1]); return d < L[0] ? [P[0].clone().lerp(P[1], d / L[0]), yawTo(P[0], P[1])] : [P[1].clone().lerp(P[2], (d - L[0]) / L[1]), yawTo(P[1], P[2])]; };
  // 鉛筆盒放在新桌上：鉸鏈朝遠離 Luke 的那邊（−z）
  const CASE2 = V(MD.x + .02, TOP, mdb.max.z - ((window.T6 || {}).cz ?? .21)), noteAt = () => pc2.localToWorld(V(0, pc2.yb + .004, -pc2.s * .03));   // 紙條放在文具最上面（高過盒緣一點），手指不用伸進盒子裡

  /* 紙條讀完放在桌上的位置（Luke 右手邊、鉛筆盒右邊，特寫鏡頭看得到），兩手掌心朝下壓在紙條左右兩邊；12/05 兩手手指朝前不朝內（兩手指尖互碰）、壓在紙條邊往內 2 公分 */
  const DESKN = { c: V(MD.x + (T6().sx ?? .215), TOP + .002, mdb.max.z - (T6().sz ?? .17)),   /* 12/05：紙條放遠一點（原本 7.5 公分，左手伸過去壓紙條時前臂貼進肚子 3.7 公分） */ q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, .15)),
    hold(A, sd) { const X = V(1, 0, 0).applyQuaternion(this.q), x = sd === 'Left' ? 1 : -1, e = X.multiplyScalar(x * Math.sign(X.dot(bodyDir(A, 1, 0, 0)))), fw = bodyDir(A, 0, 0, 1).setY(0).normalize(); return { p: this.c.clone().addScaledVector(e, sheet.hw - (T6().si ?? .02)).addScaledVector(fw, -.01).add(V(0, T6().sy ?? .045, 0)), f: fw.clone().addScaledVector(e, -(T6().nfe ?? 0)).normalize() }; } };
  function frame(t, st) {
    keys.length = 0; dbg.L = []; dbg.box = null; dbg.chk = []; dbg.hs = null; bag.visible = pc.visible = pc2.visible = sheet.visible = folded.visible = sheetDesk.visible = false;
    [...Object.values(OA), oT, nL, ...Object.values(NA)].forEach(a => a.ch.obj.visible = false);
    if ((st >= 122.2 && st < 126.4) || (st >= 132.1)) keys.push('know', 'alone');
    if (st < 122.2) {   // ── 道別 ──
      cls.setTime(.92); const luke = OA.LT, kai = OA.KT, U = kai.arm;
      // Luke：站在門邊揮手（難過）→ 接鉛筆盒 → 走到門口、回頭
      let lp = LP.clone(), ly = yawTo(LP, KP1), lanim = 'idle', ltt = st;
      if (st > 120.55) { const k = ease(prog(st, 120.7, 121.6)); ly = lerp(ly, yawTo(LP, DOOR), ease(prog(st, 120.55, 120.8))); lp = LP.clone().lerp(DOOR, k); if (k > 0 && k < 1) { lanim = 'walk'; ltt = (st - 120.7) * 1.1; } }
      ly -= .75 * ramp(st, 121.55, 121.85); standAt(luke, lp, ly, ltt, lanim); const lw = ramp(st, 116.7, 117.0, 118.3, 118.6); luke.err = lw > 0 ? [waveHand(luke, 'Right', st, lw, 0, (window.T6 || {}).lo ?? .12)] : null;   /* 自己寫的揮手：手在頭外側上方左右擺（Mixamo wave 像敬禮） */
      if (st > 121.55) { const r = ramp(st, 121.55, 121.85); worldTurn(luke.B.Spine, UP, -.1 * r); worldTurn(luke.B.Spine1, UP, -.12 * r); worldTurn(luke.B.Spine2, UP, -.15 * r); worldTurn(luke.B.Head, UP, -.5 * ramp(st, 121.6, 121.9)); }   /* 回頭：腳轉一點、腰胸頭分攤（只轉胸口時書包會卡在側邊） */
      putBag(luke); face(luke, st, 'sad', st > 120.1 && st < 120.9 ? 'base' : 'sad', null, 4);   /* 接過鉛筆盒時閉嘴淺笑（12/05 表情規則：不張嘴大笑） */ gaze(luke, st > 121.6 ? eyeOf(kai) : st > 119.2 && st < 120.0 ? pc.position : eyeOf(kai), st > 120.55 && st < 121.6 ? 0 : st > 119.2 && st < 120.0 ? .45 : .8, .8);
      // Kai：拿著鉛筆盒 → 走上前遞出 → 放手 → 揮手
      let kp = KP0.clone(), ky = st < 120.45 ? yawTo(KP0, LP) : lerp(yawTo(KP0, LP), yawTo(KP1, DOOR), ease(prog(st, 120.45, 120.8))), kanim = 'idle', ktt = st; if (st > 118.6) { const k = ease(prog(st, 118.65, 119.25)); kp = KP0.clone().lerp(KP1, k); if (k > 0 && k < 1) { kanim = 'walk'; ktt = st - 118.65; } }
      standAt(kai, kp, ky, ktt, kanim); const kw = ramp(st, 120.85, 121.15);
      const give = ease(prog(st, 119.2, 119.55)), xfer = ease(prog(st, 119.95, 120.4)), X = bodyDir(kai, 1, 0, 0).setY(0).normalize();
      const T6 = window.T6 || {}, cK = bodyPt(kai, 0, -U * 1.25, U * (T6.kz ?? 1.45))   /* 12/05：盒子再往前 5 公分（Kai 左前臂不貼肚子） */.lerp(bodyPt(kai, 0, -U * (T6.gy ?? .7), U * (T6.gz ?? 1.85)), give);
      const b = st < 119.95 ? { c: cK, X, up: UP.clone() } : { c: cK.clone().lerp(bodyPt(luke, 0, -U * (T6.ly ?? .85), U * (T6.lz ?? 1.25)), xfer), X: X.clone().lerp(bodyDir(luke, -1, 0, 0).setY(0).normalize(), (T6.bxs ?? 1) ? xfer : 1).normalize(), up: UP.clone() };   // 兩人面對面：Kai 的左＝Luke 的右，盒子不會翻面；12/06：盒子方向從 Kai 的左右慢慢轉成 Luke 的（原本 119.95 那格盒子瞬間轉一下，Kai 的手指碰到 Luke 前臂）
      dbg.box = place(pc, b); dbg.box.kb = (T6.kb ?? .03) * ramp(st, T6.kb0 ?? 118.9, T6.kb1 ?? 119.35);   /* 12/06：Kai 的手只在走上前遞盒子時才往自己這邊收 3 公分（一直收著的話，117 秒站著拿盒子時左前臂貼進肚子 1.3 公分） */ dbg.box.ua = ((window.T6 || {}).ua ?? .004) * (1 - ramp(st, 119.85, 120.1));   /* 盒子還在 Kai 手上時 Luke 的手再低一點（不頂進盒底） */
      if (st > 119.95 && st < 120.6) { const bob = ramp(st, 120.0, 120.25, 120.3, 120.55); worldTurn(luke.B.Spine1, bodyDir(luke, 1, 0, 0), .08 * bob); }   /* 點頭要在手托盒子之前做（之後做會把雙手帶離盒底，盒子浮在掌上 3–4 公分） */
      const kOff = (T6.kof ?? 1) ? ramp(st, 119.95, T6.ko1 ?? 120.15) : 0, kRel = (T6.kof ?? 1) ? 1 - ramp(st, T6.kr0 ?? 120.1, T6.kr1 ?? 120.35) : 1 - ramp(st, 119.95, 120.2); kai.err = kRel > 0 ? grip(kai, dbg.box, 'ends', kRel, kOff) : null;   /* 12/06：Kai 放手時兩手先往外、往自己這邊退開盒子兩端，再放下（原本直接放下，手指掃過 Luke 托盒子的前臂 2.3 公分） */ const lk = ramp(st, 119.3, 119.65); luke.err = lk > 0 ? grip(luke, dbg.box, 'under', lk) : luke.err; if (kw > 0) kai.err = [waveHand(kai, T6.kwS ?? 'Left', st, kw, .3)];   /* Kai 用左手揮：右手會擋住後面紅衣男生的臉（12/03 第二輪） */
      face(kai, st, 'sad', 'sad', null, 12);   /* 道別整段都難過（12/03 第二輪：遞盒子時的淺笑也拿掉）；眨眼種子 12：118.6–120.5 近景裡不眨眼（Kai 的閉眼貼片上緣會露出一條睫毛線） */ gaze(kai, st < 118.8 ? pc.position : eyeOf(luke), .85, .8);
      // 老師、同學
      standAt(oT, TP, yawTo(TP, V(1.8, 0, -2.4)), st, 'idle'); gaze(oT, eyeOf(luke), .7, .7); face(oT, st, 'sad', 'calm', null, 9);   /* 老師看著道別：難過的眼睛＋平靜的嘴（不微笑） */
      FR.forEach(([c, p], i) => { const A = OA[c]; standAt(A, p, yawTo(p, lp), st + i * .5); armsOut(A, AO[c]); const w = st < 118.6 ? ramp(st, 116.9 + i * .12, 117.2 + i * .12, 118.3, 118.6) : ramp(st, 120.9 + i * .08, 121.2 + i * .08); A.err = w > 0 ? [waveHand(A, WS[c], st, w, i * .7, c === 'C1T' ? .16 : .12, c === 'C2T' ? .9 : .62)] : null;   /* 紅衣的手舉高一點，門口那格才看得到 */ gaze(A, eyeOf(luke), .7); face(A, st, 'sad', c === 'C1T' || c === 'C2T' ? 'calm' : 'sad', null, i + 2);   /* 配角難過的眼睛＋平靜的嘴：同一畫面不全部同一個表情 */ dbg.L.push(A); });
      dbg.L.unshift(kai, luke); dbg.who = null; pairChk([luke, kai, oT, ...FR.map(([c]) => OA[c])]); pc.setOpen(0); pc.piv.position.y -= (window.T6 || {}).sl ?? .0035; pc.updateMatrixWorld(true);   /* 蓋上時整個蓋子往下 3.5 毫米（盒身前緣中間比較低，原本縫張開露出粉紅內裡；用轉的會讓鉸鏈那端的蓋角翹起來） */ for (const bx of pc.boxes()) { if (kRel > .5) dbg.chk.push([kai, bx]); if (lk > .5) dbg.chk.push([luke, bx]); }
      const lA = CA.clone().add(V(Math.sin(.21) * 4, -.45, -Math.cos(.21) * 4));
      camAt(cam, [[116.5, CA.toArray(), lA.toArray(), 42, 'cut'], [118.6, CA.clone().addScaledVector(dd, -.75).add(V(0, -.06, 0)).toArray(), lA.toArray(), 40], [118.6, [3.85, 1.28, -3.2], [2.3, .98, -3.25], 34, 'cut'], [120.5, [3.8, 1.26, -3.2], [2.3, .98, -3.25], 33], [120.5, [.3, 1.45, -4.0], [3.6, 1.0, -3.15], 36, 'cut'], [122.2, [.45, 1.43, -3.98], [3.6, 1.0, -3.15], 34]], st);
      draw(K, st, { focus: cam.position.distanceTo(eyeOf(st < 118.6 || st > 120.5 ? luke : kai)) }); if (window.GAP) trial(); return;
    }
    if (st < 128.0) {   // ── 第 27 句：隔天早上，Luke 的空桌 ──
      cls.setTime(1); const kai = OA.KT, ang = OA.AT, U = kai.arm, kyaw = -Math.PI / 2;
      standAt(kai, KS.clone().add(V(.07 * ramp(st, 123.0, 123.35) - (T6().kst ?? 0) * ramp(st, 121.95, 122.3, 123.0, 123.35), 0, 0)), kyaw, st);   /* 摸完桌子退小半步，做手勢時手不碰桌緣 */ const lean = ramp(st, 122.2, 122.45, 122.95, 123.3); worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), (T6().kl ?? .4) * lean); worldTurn(kai.B.Spine, bodyDir(kai, 1, 0, 0), .14 * lean); armsOut(kai, (T6().kao ?? .18) * lean);   /* 彎腰時垂著的左手不碰大腿 */
      const sw = Math.sin((st - 122.35) * 6.2) * .055;
      const sf = () => V(-1, -.05, -.25).normalize(), sn = () => V(0, -1, 0), over = () => V(ldb.max.x + .03, ldb.max.y + .13, LD.z - .27), sk = { f: sf, n: sn, pole: D(kai, T6().kpx ?? -1.2, T6().kpy ?? -.6, T6().kpz ?? .2),   /* 手肘往外 */ curl: [.08, .1, .12, .14] };   // 手先抬到桌緣外上方，再放到桌面；離開也先抬起來（不掃過桌緣）
      kai.err = [handTrack(kai, 'Right', st, [{ t: 122.32, p: over, ...sk }, { t: 122.5, hold: .4, p: () => deskPt(sw), ...sk }, { t: 123.04, p: over, ...sk }, { t: (T6().kk ?? 123.34), p: () => headSide(kai, -1, .48, .06, .075, 1.8), f: D(kai, .66, .74, -.12), n: D(kai, .55, -.45, -.1), pole: D(kai, -.75, -1, .3), curl: [.03, .75, .85, .9], anchor: 'tip' }], .28, (T6().kk ?? 123.34), .3)];   /* 12/05：摸完桌子手直接抬到頭側（接第 27 句 know 的指頭），不在兩個動作混合時甩到旁邊黃衣的肩膀 */
      standAt(ang, AS, kyaw - (T6().ay ?? .22), st + .4);
      BG.forEach(([c, p], i) => { const A = OA[c]; standAt(A, p, kyaw + (i ? (T6().cyw ?? .15) : -(T6().myw ?? .15)), st + i); armsOut(A, AO[c]); });   /* 黃衣、紫衣的手垂著時前臂貼進腰側／大腿（12/05 掃描 3–4 公分）→ 手臂再往外張一點（做手勢時 chorus 從這個姿勢接手） */
      /* 12/05 第三輪：四人牽成一排（黃衣－Kai－Angela－紫衣）改成真實並排牽法：holdPt＝相鄰兩人兩肩中點往下、手臂垂下幾乎伸直、大腿高度；四個接觸點在任何人做手勢之前先算好（左右兩人用同一點） */
      const Y = OA.MT, P = OA.C1T, HKA = holdPt(kai, ang), HYK = holdPt(Y, kai), HAP = holdPt(ang, P);
      /* 相鄰兩人錯開一點時間：黃衣、Angela（第 1、3 位）的 know／not／alone 晚 0.06 秒，張手牽住的時間不變（四隻牽著的手同時擺） */
      const lag = (T, d) => ({ ...T, know: T.know + d, not: T.not + d, alone: T.alone + d, open: T.open + (T6().lo ?? d) }), C27L = lag(C27, T6().lag ?? .06); for (const A of [kai, ang, Y, P]) { A.hugHead = (T6().hh2 || {})[A.code] ?? T6().hh ?? HH27[A.code] ?? -.06; A.hugP = { ...(HP27[A.code] || {}), ...((T6().hp || {})[A.code] || {}) }; A.openArcL = (T6().oal || {})[A.code] ?? OAL27[A.code] ?? 0; }   /* 12/05 第三輪收尾：每人抱住時頭抬多少、抱姿微調；12/06：Angela 右手扣在左上臂靠手肘一點（fR .65，前臂不碰下巴）、Mandy 左手扣在右前臂靠手肘（fL .85、zL 2.0，右前臂貼左肩不超過 2 公分） */   /* 12/05 第二輪：錯開時張手也一起往後 0.06 秒（抱住到張手不縮短） */
      if (st > 122.9) kai.err = chorus(kai, st, C27, { openTo: { Left: HKA, Right: HYK }, clasp: .016 });
      gaze(kai, st < 123.2 ? deskPt(0) : eyeOf(kai).add(bodyDir(kai, 0, -.3 + .45 * ramp(st, 125.6, 126.0), 2)), st < 123.2 ? (T6().kg ?? .45) : .6, .8);   /* 摸桌時頭不要垂太低，臉才看得到 */ face(kai, st, st > 125.88 ? 'happy' : 'sad', st > 125.88 ? 'base' : 'sad', SING, 1);   /* 手還抱著時難過；張手牽住時閉嘴微笑（12/05 表情規則：想念 Luke 的一排不張嘴大笑） */
      if (st > 122.9) ang.err = chorus(ang, st, C27L, { openTo: { Right: HKA, Left: HAP }, clasp: .016 }); if (st > 125.9) dbg.chk.push([kai, handBox(ang, 'Right', .011)], [ang, handBox(kai, 'Left', .011)], [kai, handBox(OA.MT, 'Left', .011)], [ang, handBox(OA.C1T, 'Right', .011)]); gaze(ang, st < 123.2 ? deskPt(0) : eyeOf(ang).add(bodyDir(ang, 0, .1 * ramp(st, 125.6, 126.0), 2)), .7); face(ang, st, st > 125.8 ? 'happy' : 'sad', st > 125.8 ? 'base' : 'sad', SING, 2);
      BG.forEach(([c, p], i) => { const A = OA[c]; if (st > 122.9) A.err = chorus(A, st, c === 'MT' ? C27L : C27, c === 'MT' ? { openTo: { Left: HYK, Right: bodyPt(A, -A.arm * (T6().mox ?? 1.6), -A.arm * (T6().moy ?? .55), A.arm * (T6().moz ?? .75)) }, clasp: .016 } : { openTo: { Right: HAP }, clasp: .016 }); gaze(A, eyeOf(A).add(V(-2, 0, 0)), .5); face(A, st, st > 125.8 ? 'base' : 'sad', st > 125.8 ? (c === 'MT' ? 'base' : 'calm') : (c === 'MT' ? 'sad' : 'calm'), SING, i + 3); });   /* 配角：黃衣難過→微笑、紫衣難過的眼睛＋平靜的嘴（同一畫面不全部同一個表情）；黃衣外側那隻手張開的位置再往外一點（12/05：前臂貼進雨衣 1.5 公分） */
      for (const A of [kai, ang, Y, P]) { const T = A === ang || A === Y ? C27L : C27, hl = (T6().hl || {})[A.code] ?? HL27[A.code] ?? 0; if (hl) worldTurn(A.B.Head, bodyDir(A, 1, 0, 0), -hl * ramp(st, T.alone - .25, T.alone + .05, T.open - .25, T.open + .1)); }   /* 12/05 第三輪收尾：抱住時頭再抬一點（眼神會把引擎抬的頭壓回去，要在眼神之後抬；前臂不碰下巴） */
      dbg.L = [kai, ang, OA.MT, OA.C1T]; dbg.chk.push([kai, slab(ldb)], [ang, slab(ldb)]); pairChk(dbg.L); for (const A of dbg.L) for (const bx of KDB) if (bx.distanceToPoint(A.ch.obj.position) < .7 && bx !== ldb) dbg.chk.push([A, slab(bx)]);   /* 旁邊的桌子也查（張手時手不壓進桌面） */
      camAt(cam, [[122.2, [-3.6, T6().cy ?? .9, .5], [-1.95, T6().ly ?? .86, -.55], 32, 'cut'], [123.15, [-3.62, T6().cy ?? .9, .42], [-1.95, T6().ly ?? .86, -.55], 31],   /* 摸桌那格鏡頭放低：看得到 Kai 低頭的臉 */ [123.15, [-3.85, 1.2, -.32], [-1.75, .96, -.32], 38, 'cut'], [126.4, [-3.75, 1.2, -.32], [-1.75, .98, -.32], 37], [126.4, [-.05, T6().by1 ?? 1.4, -.2], [-4.5, T6().bl1 ?? .7, -.42], 44, 'cut'], [128.0, [-.4, T6().by1 ?? 1.4, -.22], [-4.5, T6().bl2 ?? .88, -.42], 42]   /* 背面那格鏡頭往下看一點：牽著的手在字幕框上方（12/03 第二輪） */], st);
      const wf = clamp((st - 127.45) / .55); draw(K, st, { focus: st < 126.4 ? cam.position.distanceTo(eyeOf(kai)) : 3, bloom: .28 + .5 * wf, ...(wf > 0 ? { fade: wf, fadeCol: '#ffffff' } : {}) }); if (window.GAP) trial(); return;
    }
    {   // ── 新學校教室：Luke 一個人 → 打開鉛筆盒、紙條 → 第 28 句 ──
      ncl.setTime(1); const luke = nL, U = luke.arm, sb = st >= 133.0 ? (T6().sb ?? .26) : 0; MD.chair.position.z = CH0 + sb;   /* 第 28 句：椅子往後坐一點，做手勢時手才不會卡到桌子（12/05 新引擎抱得早，再往後 10 公分） */
      sitAt(luke, SEAT.clone().add(V(0, 0, sb)), Math.PI, st, { rest: false, back: .1 }); if (st > 128.9 && st < 130.0) worldTurn(luke.B.Spine2, UP, .6 * ramp(st, 128.9, 129.3, 129.7, 130.0));   /* 回頭看後面的同學（先轉身，手再放到大腿上） */
      const rest = {}; { const rl = (T6().rl ?? .135) + (T6().rx ?? .02) * ramp(st, 131.2, 131.45, 131.75, 131.95); restOnThigh(luke, 'Left', 1, T6().ra ?? .5, rl); restOnThigh(luke, 'Right', 1, T6().ra ?? .5, rl);   /* 12/05：手放在大腿中段（原本 .4 太靠腰，前臂貼進肚子 1.6 公分） */
        for (const sd of ['Left', 'Right']) { const hb = handBox(luke, sd); rest[sd] = { p: hb.c.clone(), f: hb.up.clone(), n: hb.nz.clone(), up: V(hb.c.x + (sd === 'Left' ? -1 : 1) * (T6().ux2 ?? .09), TOP + .1, hb.c.z - (T6().uz ?? -.015)) }; } }   // 沒在做事的手放大腿上（坐姿原本的手會插進桌子）；記下位置給抬手路徑用
      const fd = D(luke, 0, -.3, 1), dn = () => V(0, -1, 0);   /* 抬手路徑共用：手先抬到桌緣上方，再放回大腿 */
      const RK = (sd, t) => ({ t, p: () => rest[sd].p.clone(), f: () => rest[sd].f.clone(), n: () => rest[sd].n.clone(), pole: D(luke, sd === 'Left' ? .7 : -.7, -1, -.2), curl: [.15, .18, .22, .25].map((c, i) => lerp(c, [.3, .4, .45, .5][i], T6().rkc ?? 0)), arc: () => bodyDir(luke, (sd === 'Left' ? 1 : -1) * (T6().rkx ?? .06), 0, T6().rkz ?? 0) }), UK = (sd, t) => ({ t, p: () => rest[sd].up.clone(), f: fd, n: dn, pole: D(luke, sd === 'Left' ? .7 : -.7, -1, -.2), curl: [.15, .3, .4, .5].map((c, i) => lerp(c, [.5, .7, .8, .85][i], T6().ukc ?? 1)), arc: () => bodyDir(luke, (sd === 'Left' ? 1 : -1) * (T6().ukx ?? 0), 0, T6().ukz ?? 0) });   /* arc：手在大腿和桌緣之間上下時往外、往前繞一點（前臂不擦過肚子）；12/05 抬手途中手指彎起來（指尖不戳到桌緣下面） */
      pc2.visible = true; pc2.position.copy(CASE2); pc2.rotation.set(0, pc2.s > 0 ? Math.PI : 0, 0); pc2.updateMatrixWorld(true);
      const lid = ease(prog(st, 130.7, 131.05)) * .7 + .3 * ease(prog(st, 131.05, 131.35));   /* 手指掀到七成就放開，蓋子自己倒到底 */ pc2.setOpen(lid); pc2.piv.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -(T6().lf ?? 1.875) * ease(prog(st, 131.3, 131.52)))); pc2.updateMatrixWorld(true);   /* 蓋子開到底後再往外倒平、躺在桌上：從正面那格也看得到盒子是開的（12/03 第二輪：原本蓋子直立，從正面看像關著） */
      const lean = ramp(st, 130.2, 130.55, 131.85, 132.0) * (st < 133 ? 1 : 0); worldTurn(luke.B.Spine1, bodyDir(luke, 1, 0, 0), .04 * lean + (T6().pl ?? .1) * ramp(st, 131.2, 131.45, 131.75, 131.95));
      // 摺起來的紙條：在盒子裡 → 被右手捏起來
      luke.err = [];
      if (st < 131.9) {
        // 左手掀蓋：食指尖勾在蓋子活動邊的外側下緣（不壓進蓋子、不碰桌面），其他手指收起來
        const [cb, lb] = pc2.boxes(), ld = lb.up.clone(), inner = lb.nz.clone().multiplyScalar(Math.sign(lb.nz.dot(cb.c.clone().sub(lb.c))) || 1), edge = () => pc2.tip().addScaledVector(ld, T6().le ?? .014).addScaledVector(inner, T6().li ?? 0);
        const lf = () => bodyDir(luke, 0, (T6().lf0 ?? -.3) + (T6().lf1 ?? .5) * lid, 1).normalize(), ln = () => bodyDir(luke, 0, -1, .2 + .6 * lid).normalize();   // 手指朝前、略朝下；蓋子越開手指越往上
        // 手從大腿到桌上要走「先抬到桌緣上方 10 公分 → 再往前」的路（直接混合會穿過桌面）；做完也先回到桌緣上方再放下
        const liftL = () => V(MD.x - (T6().lx ?? .17), TOP + (T6().lh ?? .1), mdb.max.z + (T6().lb ?? .03)), liftR = () => V(MD.x + (T6().lx ?? .17), TOP + (T6().lh ?? .1), mdb.max.z + (T6().lb ?? .03));
        if (st > 130.1) luke.err.push(handTrack(luke, 'Left', st, [RK('Left', 130.14), UK('Left', 130.3), { t: 130.46, p: liftL, f: fd, n: dn, pole: D(luke, .7, -1, -.2), curl: [.15, .3, .4, .5] }, { t: 130.66, hold: .36, p: edge, f: lf, n: ln, pole: D(luke, T6().lpx ?? 1.3, -1, -.2), curl: [.2, .85, .95, 1.0], anchor: 'tip', arc: () => V(0, .02, 0).add(bodyDir(luke, T6().lax ?? 0, 0, T6().laz ?? 0)) } /* 12/05：掀蓋時左手肘往外張（前臂不擦過胸口） */, { t: 131.18, p: liftL, f: fd, n: dn, pole: D(luke, .7, -1, -.2), curl: [.15, .3, .4, .5] }, UK('Left', 131.32), RK('Left', 131.46)], .04, 131.46, .06));
        if (st > 130.9) luke.err.push(handTrack(luke, 'Right', st, [RK('Right', 130.98), UK('Right', 131.12), { t: 131.28, p: liftR, f: fd, n: () => bodyDir(luke, .7, -.7, 0).normalize(), pole: D(luke, -.7, -1, -.2), curl: [.3, .9, 1.0, 1.05] }, { t: 131.5, hold: .08, p: () => noteAt().add(V(0, T6().ny ?? .015, 0)), f: () => bodyDir(luke, 0, -(T6().nf ?? .5), 1).normalize(), n: () => bodyDir(luke, T6().nn ?? .8, -.6, 0).normalize(), pole: D(luke, -.7, -1, -.2), curl: [.3, .95, 1.05, 1.1], anchor: 'tip', arc: () => V(0, .02, 0) },
          { t: 131.9, p: () => bodyPt(luke, -U * .05, -U * .2, U * 1.55), f: () => bodyDir(luke, .35, .5, .8).normalize(), n: () => bodyDir(luke, .4, -.3, -.8).normalize(), pole: D(luke, -.7, -1, -.2), curl: [.3, .95, 1.05, 1.1], anchor: 'tip' }], .04));
        gaze(luke, st < 130.0 ? eyeOf(luke).add(V(.35 * ramp(st, 128.9, 129.3, 129.7, 130.0) * 4, .1, 2.2 * (1 - 2 * ramp(st, 128.9, 129.3, 129.7, 130.0)))) : st > 131.65 ? folded.position : pc2.position, st < 130.0 ? .9 : .7, .55);
        face(luke, st, st > 131.15 ? 'base' : 'sad', st > 131.15 ? 'singO' : 'sad', null, 4);
        folded.visible = lid > .5; folded.position.copy(noteAt()); folded.quaternion.copy(pc2.quaternion); const pk = ramp(st, 131.47, 131.55); if (pk > 0) { const g = pinch(luke, 'Right', pk); if (st > 131.5) { const u = ease(prog(st, 131.5, 131.58)); folded.position.lerp(g.c, u); folded.quaternion.slerp(g.q, u); } }   /* 拇指收到食指上、紙條的一邊夾在兩個指尖中間（12/02 全片檢查：指尖插進紙條、紙條黏在指尖下） */
      } else if (st < 133.0) {   // 讀紙條（特寫）→ 132.45 起把紙條放到桌上（壓平）→ 132.85 手抬過桌緣回大腿（接 133.0 的遠景：紙條在桌上、鉛筆盒還開著在原處）
        if (st < 132.9) { const fr = holdFrameNote(luke, st, ease(prog(st, 132.56, 132.9))); dbg.box = fr; }
        else { sheet.visible = true; sheet.position.copy(DESKN.c); sheet.quaternion.copy(DESKN.q); const hk = sd => ({ t: 132.9, p: () => DESKN.hold(luke, sd).p, f: () => DESKN.hold(luke, sd).f, n: () => V(0, -1, 0), pole: D(luke, sd === 'Left' ? .7 : -.7, -1, -.2), curl: [.05, .06, .08, .1] });
          luke.err = ['Left', 'Right'].map(sd => handTrack(luke, sd, st, [hk(sd), { ...UK(sd, 132.955), arc: () => bodyDir(luke, 0, .13, .06) }, RK(sd, 133.0)]   /* 手先往上抬過打開的盒蓋再回大腿 */, .01)); }
        face(luke, st, 'base', 'base', SING, 4);
      } else {   // 紙條放在桌上 → 手勢 → 張手：右手握手
        sheetDesk.visible = true; sheetDesk.position.copy(DESKN.c); sheetDesk.quaternion.copy(DESKN.q);   /* 紙條留在剛才放下的地方（Luke 右手邊）；鉛筆盒維持打開、留在原處（12/02 全片檢查：切鏡頭時鉛筆盒和紙條瞬間換位置） */
        // 握手：兩人的右手在兩人中間相握。a＝Luke 指向新同學的水平方向、m＝Luke 的左方；Luke 掌心朝 m、同學掌心朝 −m，兩個掌心點相隔 5.2 公分（12/05：原本 3.2 公分時手指插進對方手腕 1.6 公分），手指再朝下一點、收攏包住對方的手
        const n1 = NA.N1T, sL = luke.B.RightArm.getWorldPosition(V(0, 0, 0)), sN = n1.B.RightArm.getWorldPosition(V(0, 0, 0)), a = sN.clone().sub(sL).setY(0).normalize(), m = UP.clone().cross(a).normalize();
        const SH0 = T6().sh0 ?? 135.3   /* 12/06：右手 135.3 就離開左上臂往握手點走（135.56 握到，接近 open 拍點）：左前臂 135.4 起往上張開時右手已經離開，不會被抓到 */, SH1 = SH0 + (T6().shd ?? .26), shakeK = ramp(st, SH0, SH1), hp = sL.clone().lerp(sN, T6().hk ?? .5).setY(TOP + (T6().hy ?? .24) + .02 * Math.sin((st - SH1 - .02) * 15.7) * ramp(st, SH1, SH1 + .07)), gap = T6().hg ?? .026, dnk = T6().hd ?? .42, hc = T6().hc ?? .4;
        worldTurn(luke.B.Spine2, UP, -(T6().lt ?? .2) * ramp(st, 135.45, 135.7));   /* 轉頭小一點：臉轉超過三分之二側時，臉部貼圖上畫的眼鏡框會和 3D 眼鏡錯開，臉頰出現黑影（12/03 第二輪） */
        luke.hugP = { gapR: T6().lgr ?? .04, sideR: 0, ...(T6().lhp || {}) }; luke.hugHead = T6().lhh ?? -.06; luke.openArcL = T6().loa ?? -.14;   /* 12/05 第三輪收尾：坐著手臂搆不到左上臂外側 → 右手貼在左上臂正前面；左手張開時不再往前繞（手指不擦過桌面） */ luke.err = chorus(luke, st, C28, { openTo: { Left: bodyPt(luke, U * 1.5, U * (T6().loy ?? .15), U * .9), Right: hp.clone().addScaledVector(m, -gap) } });
        { const fk = ramp(st, 134.84, 134.96, T6().lf1 ?? 135.3, T6().lf2 ?? 135.44) * (T6().lfk ?? 1); if (fk > 0) fingers(luke, 'Right', T6().lfc ?? [.2, .24, .28, .32], fk); }   /* 抱住時右手手指少彎一點（食指尖不插進左上臂） */
        if (shakeK > 0) { fingers(luke, 'Right', [hc, hc + .04, hc + .08, hc + .12], shakeK); const hG = hp.clone().addScaledVector(m, -gap), fG = a.clone().add(V(0, -dnk, 0)).normalize();
          if (T6().sp ?? 1) { const h0 = handBox(luke, 'Right'), tg = h0.c.clone().lerp(hG, shakeK).addScaledVector(bodyDir(luke, 0, T6().say ?? .5, 1).normalize(), (T6().sa ?? .05) * Math.sin(Math.PI * shakeK)); luke.err[0] = reach(luke, 'Right', tg, h0.up.clone().lerp(fG, shakeK).normalize(), h0.nz.clone().lerp(m, shakeK).normalize(), D(luke, -.8, -1, .2)(), Math.min(1, shakeK * 4)); }   /* 12/06：右手從抱住的位置沿直線（往前上方拱一點）移到握手點，不再用姿勢混合（混合時手會往下滑、抓到正在打開的左前臂） */
          else luke.err[0] = reach(luke, 'Right', hG, fG, m.clone(), D(luke, -.8, -1, .2)(), shakeK); }
        gaze(luke, st < 135.2 ? eyeOf(luke).add(V(0, -.2, -2)) : eyeOf(n1), st < 135.2 ? .5 : (T6().lg ?? .4), .9); face(luke, st, st > 135.3 ? 'happy' : 'base', st > 135.3 ? 'happy' : 'base', SING, 4);
        dbg.hs = { hp, a, m, gap, dnk, hc, nk: T6().nk ?? SH1 + .04 };   /* 新同學的手在 Luke 的手到位後 0.04 秒才握上（Luke 的手先到位，不擦到他的前臂） */
      }
      // 新同學：後面聊天 → 走過來 → 握手、揮手、歡呼
      for (const [c, A] of Object.entries(NA)) { const [t0, t1] = WALK[c], k = prog(st, t0, t1); let p, y, anim = 'idle', tt = st + c.length;
        if (k <= 0) { p = GRP[c]; y = yawTo(p, V(-.9, 0, 2.05)); } else if (k < 1) { [p, y] = along(PATH[c], ease(k) * .15 + k * .85); anim = 'walk'; tt = (st - t0) * 1.15; } else { p = ARR[c]; y = lerp(yawTo(PATH[c][1], ARR[c]), yawTo(ARR[c], luke.B.Spine2.getWorldPosition(V(0, 0, 0))), ease(prog(st, t1, t1 + .3))); }
        standAt(A, p, y, tt, anim); if (anim === 'walk') armsOut(A, .16);
        if (k <= 0) { worldTurn(A.B.Head, UP, .25 * Math.sin(st * 1.7 + c.length)); face(A, st, 'happy', Math.sin(st * 9 + c.length * 2) > .3 ? 'singA' : 'base', null, c.length); }   /* 聊天：說話嘴型＋閉嘴微笑（12/05 表情規則：不一直張嘴大笑） */
        else face(A, st, k < 1 ? 'base' : 'happy', k < 1 ? 'calm' : (c === 'N3T' && st > 135.35) || (c === 'N1T' && st > 135.6) ? 'happy' : 'base', null, c.length + 1);   /* 走過來：平靜；到了閉嘴微笑；歡呼、握手那一下（0.4–0.65 秒）才張嘴笑 */
        if (c === 'N1T' && st > 135.1 && dbg.hs) { const h = dbg.hs; A.err = [handTrack(A, 'Right', st, [{ t: h.nk, p: () => h.hp.clone().addScaledVector(h.m, h.gap), f: () => h.a.clone().negate().add(V(0, -h.dnk, 0)).normalize(), n: () => h.m.clone().negate(), pole: D(A, -.8, -1, .2), curl: [h.hc, h.hc + .04, h.hc + .08, h.hc + .12] }], T6().nlead ?? .45)]; gaze(A, eyeOf(luke), .9); if (st > 135.55) dbg.chk.push([luke, handBox(A, 'Right')], [A, handBox(luke, 'Right')]); dbg.chk.push([A, slab(mdb)]); }
        if (c === 'N2T' && st > 135.1) {   /* 先轉身面向 Luke 再舉手（轉身途中舉手，手會掃過自己的臉） */ A.err = [waveHand(A, 'Left', st, ramp(st, T6().p0 ?? 135.36, T6().p1 ?? 135.58), .4, T6().po ?? .06, T6().pf ?? .18, T6().pw ?? .3, .6)   /* 手伸到臉前、朝 Luke 揮（側面鏡頭時手不疊在頭上、手臂不遮臉） */]; gaze(A, eyeOf(luke), .9); }   /* 用靠鏡頭那隻手（左手）在頭外側揮，不像敬禮 */
        if (c === 'N3T' && st > 135.35) { A.ch.play('idle', tt, { mix: { name: 'cheer', t: st - 135.35, w: ramp(st, 135.35, 135.6) } }); }
        dbg.L.push(A); }
      dbg.L.unshift(luke); dbg.chk.push([luke, slab(mdb)]); for (const bx of pc2.boxes()) dbg.chk.push([luke, bx]); pairChk([luke, ...Object.values(NA)]);
      camAt(cam, [[128.0, [-.32, 1.5, 1.55], [-.62, 1.12, -4.4], 44, 'cut'], [128.9, [-.36, 1.47, 1.35], [-.62, 1.15, -4.4], 42], [128.9, [-2.2, 1.42, -2.7], [-.45, .85, .7], 40, 'cut'], [130.1,   /* 先從教室後面看黑板 Welcome, Luke! 和 Luke 一個人的背影（12/02 全片檢查：新黑板從沒入鏡），回頭看同學時切回原本的鏡頭 */ [-2.05, 1.4, -2.5], [-.5, .85, .6], 38], [130.1, [-1.95, 1.02, -.62], [-.95, .8, -.36], 36, 'cut'], [131.9, [-1.88, 1.0, -.58], [-.95, .8, -.36], 34], [133.0, [-1.84, 1.02, -.56], [-.95, .84, -.36], 33]], st);
      if (st >= 133.0) camAt(cam, [[133.0, [-.7, 1.17, -2.05], [-.88, .9, -.2], 37, 'cut'], [136.0, [-.66, 1.17, -1.95], [-.86, .9, -.2], 36]], st);
      const wf = 1 - clamp((st - 128.0) / .45); draw(N, st, { focus: cam.position.distanceTo(eyeOf(luke)), ...(wf > 0 ? { fade: wf, fadeCol: '#ffffff' } : {}) }); if (window.GAP) trial(); return;
    }
  }
  // 雙手拿打開的紙條讀（不用 holdFrame 的抱進胸口）：紙條在臉前下方，輕輕晃
  /* 捏：拇指第一節往食指尖轉，兩指尖中心距離 gap（紙條 6 毫米＋兩個指腹）；回傳紙條該放的位置與方向（紙條的一邊夾在兩指尖中間，其餘往指尖外伸出） */
  function pinch(A, sd, k = 1, gap = (window.T6 || {}).pg ?? .017) {
    const I4 = A.B[sd + 'HandIndex4'], I3 = A.B[sd + 'HandIndex3'], T1 = A.B[sd + 'HandThumb1'], T4 = A.B[sd + 'HandThumb4'] || A.B[sd + 'HandThumb3'], w = b => b.getWorldPosition(V(0, 0, 0));
    for (let it = 0; it < 3; it++) { const pv = w(T1), tb = w(T4), ib = w(I4), tg = ib.clone().add(tb.clone().sub(ib).setLength(gap)), u = tb.sub(pv), v = tg.sub(pv), ax = u.clone().cross(v); if (ax.length() < 1e-6) break; worldTurn(T1, ax.normalize(), u.angleTo(v) * k); }
    const a = w(I4), b = w(T4), y = a.clone().sub(b).normalize(), d = a.clone().sub(palmPos(A.ch, sd)); d.addScaledVector(y, -d.dot(y)).normalize(); const x = y.clone().cross(d).normalize();
    return { c: a.lerp(b, .5).addScaledVector(d, .023 - .006), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, d)), gap: w(I4).distanceTo(w(T4)) };
  }
  /* q＝放到桌上的程度（0 拿在臉前讀、1 平放在桌上，兩手掌心朝下輕壓紙條左右兩邊） */
  function holdFrameNote(A, st, q = 0) {
    const U = A.arm, c0 = bodyPt(A, 0, U * .3, U * 1.55).add(V(0, .004 * Math.sin(st * 3), 0)), up0 = bodyDir(A, 0, 1, -.35).normalize(), out0 = bodyDir(A, 0, .35, 1).normalize(); out0.addScaledVector(up0, -out0.dot(up0)).normalize();
    const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up0.clone().cross(out0.clone().negate()).normalize(), up0, out0.clone().negate())), qq = q0.slerp(DESKN.q, q);
    const c = c0.lerp(DESKN.c, q).add(V(0, (T6().nb ?? .03) * Math.sin(Math.PI * q), 0)).addScaledVector(bodyDir(A, 0, 0, 1).setY(0).normalize(), (T6().nf2 ?? 0) * Math.sin(Math.PI * q)), X = V(1, 0, 0).applyQuaternion(qq), up = V(0, 1, 0).applyQuaternion(qq), nz = V(0, 0, 1).applyQuaternion(qq), out = nz.clone().negate();
    sheet.visible = true; sheet.quaternion.copy(qq); sheet.position.copy(c);
    A.err = ['Left', 'Right'].map((sd, i) => { const x = i ? -1 : 1, e = X.clone().multiplyScalar(x * Math.sign(X.dot(bodyDir(A, 1, 0, 0)))), hd = DESKN.hold(A, sd); fingers(A, sd, [.42, .44, .46, .5].map(k => lerp(k, .05, q)));
      const p = c.clone().addScaledVector(e, sheet.hw + .012).addScaledVector(out, .012).lerp(hd.p.clone().sub(DESKN.c).add(c), q), f = up.clone().multiplyScalar(.7).addScaledVector(out, .5).addScaledVector(e, -(T6().nfe2 ?? 0)).normalize().lerp(hd.f, q).normalize(), n = e.clone().negate().lerp(V(0, -1, 0), q).normalize();
      return reach(A, sd, p, f, n, bodyDir(A, x * (.7 + (T6().npx ?? 0) * Math.sin(Math.PI * q)), -1, 0), 1); });
    return { c, X, up, nz, hw: sheet.hw, hh: sheet.hh, th: .01 };
  }
  function trial(L = dbg.L) { window.TRIAL = { err: L.map(A => (A.err || []).map(e => Math.round(e * 1000) / 10)), pen: L.map(A => ['Left', 'Right'].map(x => selfPen(A, x))), frame: dbg.chk.length ? (() => { let w = 0, nm = ''; for (const [A, bx] of dbg.chk) { const d = boxPen(A, bx); if (d > w) { w = d; nm = A.code + '→' + bx.name + ' ' + window.BOXWHO; } } window.HIT = nm; return w; })() : '', hit: window.HIT }; }
  // 紙條內容：插入畫面（左半邊放大的紙條，Luke 的側臉留在右邊）
  function overlay(c, t, st) {
    if (st < 131.92 || st >= 132.8) return; const a = clamp((st - 131.92) / .16) * clamp((132.8 - st) / .12)   /* 插入畫面早一點收：看得到 Luke 把紙條放到桌上 */, m = .9 + .1 * ease(clamp((st - 131.92) / .25));
    c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(16,20,36,.32)'; c.fillRect(0, 0, W0, H0); c.translate(470, 500); c.rotate(-.04); c.scale(m * .9, m * .9);
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 40; c.shadowOffsetY = 12; c.fillStyle = '#fffdf2'; c.fillRect(-400, -280, 800, 560); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(120,150,210,.35)'; c.lineWidth = 3; for (let y = -190; y < 280; y += 74) { c.beginPath(); c.moveTo(-370, y); c.lineTo(370, y); c.stroke(); } c.strokeStyle = 'rgba(0,0,0,.08)'; c.beginPath(); c.moveTo(0, -280); c.lineTo(0, 280); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#e8743a'; c.font = '800 92px "Comic Relief",sans-serif'; c.fillText('We miss you,', 0, -125); c.fillText('Luke!', 0, -20);
    c.fillStyle = '#3a2a3a'; c.font = '700 54px "Comic Relief",sans-serif'; c.fillText('Kai, Angela, Mandy', 0, 110); c.fillStyle = '#e0475a'; c.font = '92px serif'; c.fillText('♥', 0, 225); c.restore();
  }
  const W0 = 1920, H0 = 1080; window.S6P = { OA, NA, nL, oT, LD, MD, bag, pc, pc2, folded, sheet, sheetDesk, cam, LP, KS, AS, dbg, torsoBox, headBox };   /* 除錯用 */
  return { dur: DUR, songStart: S0, frame, keys, overlay, pop: st => st >= 133.0 ? [960, 84] : [470, 110] };
}
