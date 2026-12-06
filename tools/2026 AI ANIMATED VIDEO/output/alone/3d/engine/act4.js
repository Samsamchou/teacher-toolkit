// act4.js — v4 場景共用：載入演員、坐下、臉、圖卡白名單、抱相框、小工具
import * as THREE from 'three';
import { loadAnim, loadAnimGLB, loadRigged, mouthAt, CAST_H, ANIM_FIX, palmPos } from './rig.js';
import { makeActor, worldTurn, bodyDir, bodyPt, headSide, headDir, gaze, breath, fingers, reach, handTrack, chorus, ramp, selfPen, armsOut, restOnThigh, chest } from './acting.js';
import { matte } from '../scenes/sets4.js';
export * from './acting.js';
import { limbScan } from './limbcheck.js';
window.ACTORS = window.ACTORS || []; window.limbScan = (th, near) => limbScan(window.ACTORS, th, near);   /* 手臂穿透檢查（scan_limbs.py 用） */
export { palmPos, mouthAt };
const V = (x, y, z) => new THREE.Vector3(x, y, z), ROOT = '../../';
export const BATCH = { a11: 0, b6: 1, a12: 2, silly: 3, a5: 4, b3: 5, b2: 6, a2: 7, a10: 8, a9: 9, a6: 10, a3: 11, a4: 12, a1: 13, b8: 14 };
export async function loadActor(scene, code, anims = ['idle']) {
  const ch = await loadRigged(`${ROOT}models/${code}.glb`, CAST_H[code] || 1.45); matte(ch.inner, .72); const A = makeActor(ch);
  for (const a of anims) ch.bake(a, a in BATCH ? await loadAnimGLB(`${ROOT}models/anim/batch1-kpt.glb`, BATCH[a]) : await loadAnim(`${ROOT}models/anim/${a}.fbx`), { extra: ANIM_FIX[a] || {} });
  await ch.loadFace(ROOT + 'characters/faces', code); ch.code = code; A.code = code; window.ACTORS.push(A); scene.add(ch.obj); ch.obj.visible = false; return A;
}
// 坐姿量測：臀部底、腳底、骨盆 z（角色在原點、面向 +z）
export function measureSit(A) {
  const o = A.ch.obj, p = o.position.clone(), r = o.rotation.y; o.position.set(0, 0, 0); o.rotation.y = 0; A.ch.play('sit', 0); let butt = 9, foot = 9; const v = V(0, 0, 0);
  A.ch.inner.traverse(m => { if (!m.isSkinnedMesh) return; const M = new THREE.Matrix4().copy(m.bindMatrixInverse).invert(), nm = m.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, ''));
    for (let i = 0; i < m.geometry.attributes.position.count; i++) { m.getVertexPosition(i, v); v.applyMatrix4(M); if (nm[m.geometry.attributes.skinIndex.getComponent(i, 0)] === 'Hips') butt = Math.min(butt, v.y); foot = Math.min(foot, v.y); } });
  const hz = A.B.Hips.getWorldPosition(V(0, 0, 0)).z; o.position.copy(p); o.rotation.y = r; A.ch.play('sit', 0); return (A.sit = { butt, foot, hz, h: butt - foot + .012 });
}
// 坐下：坐的前緣在 edge（世界點）、面向 yaw（座面高＝A.sit.h）
export function sitAt(A, edge, yaw = 0, t = 0, { rest = true, back = .2 } = {}) {
  const o = A.ch.obj; o.visible = true; o.rotation.y = yaw; const off = V(0, 0, -back - A.sit.hz).applyAxisAngle(V(0, 1, 0), yaw); o.position.set(edge.x + off.x, -A.sit.foot, edge.z + off.z);
  A.ch.play('sit', 0); worldTurn(A.B.Spine, bodyDir(A, 1, 0, 0), .04); breath(A, t); if (rest) { restOnThigh(A, 'Left', 1, .6); restOnThigh(A, 'Right', 1, .68); }
}
export function standAt(A, p, yaw = 0, t = 0, anim = 'idle', o = {}) { const ob = A.ch.obj; ob.visible = true; ob.position.copy(p); ob.rotation.y = yaw; A.ch.play(anim, t, o); if (anim === 'idle') armsOut(A); breath(A, t); }
// 臉：唱歌照字張嘴（lines＝句首秒的清單；null＝不唱）
export function face(A, st, eyes = 'base', mouth = 'base', lines = null, seed = 0) { if (!A.ch.face) return; const m = lines ? mouthAt(SONG.cues, st, lines) : 'base'; A.ch.face.set(A.ch.blinkAt(st, seed) ? 'blink' : eyes, m === 'base' ? mouth : m); }
export const cueAt = n => SONG.cues[n - 1][0];
export const word = (n, w, k = 0) => SONG.cues[n - 1][3].filter(x => x[2].toLowerCase().replace(/[^a-z']/g, '') === w)[k][0];
// 副歌第 n 句的手勢時間（全曲秒）
export const chorusT = (n, open = null) => ({ know: word(n, 'know'), not: word(n, 'not'), alone: word(n, 'alone'), open: open ?? word(n, 'alone') + .72 });
export function keepCards(list) { if (typeof CARDS === 'undefined') return; for (let i = CARDS.length - 1; i >= 0; i--) if (!list.includes(CARDS[i].n)) CARDS.splice(i, 1); else Object.assign(CARDS[i], { size: 'tiny', big: false }); }
// 雙手握相框看 → 抱進胸口。hug 0–1；回傳相框資料給穿透檢查
export function holdFrame(A, fr, hug) {
  const U = A.arm, c = bodyPt(A, 0, -U * .2, U * 1.55).lerp(bodyPt(A, 0, -U * .1, .162), hug), up = bodyDir(A, 0, 1, -.25 * (1 - hug)).normalize(), out = bodyDir(A, 0, .25 * (1 - hug), 1).normalize(); out.addScaledVector(up, -out.dot(up)).normalize();
  const nz = out.clone().negate(), X = up.clone().cross(nz).normalize(); fr.visible = true; fr.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, up, nz)); fr.position.copy(c);
  const err = ['Left', 'Right'].map((sd, i) => {
    const x = i ? -1 : 1, e = X.clone().multiplyScalar(x * Math.sign(X.dot(bodyDir(A, 1, 0, 0)))), hold = c.clone().addScaledVector(e, fr.hw + .026).addScaledVector(out, .016), hp = c.clone().addScaledVector(e, fr.hw * .8).addScaledVector(out, .046 + (i ? .03 : 0)).addScaledVector(up, i ? .03 : -.015);
    const f = e.clone().multiplyScalar(-hug * .95).add(up.clone().multiplyScalar(.6 - .3 * hug)).addScaledVector(out, .6 * (1 - hug)).addScaledVector(e, -.2 * (1 - hug)).normalize(), n = e.clone().negate().multiplyScalar(1 - hug).addScaledVector(nz, hug).normalize();
    fingers(A, sd, [.42, .42, .42, .44].map(q => q - .26 * hug), 1); return reach(A, sd, hold.lerp(hp, hug).addScaledVector(out, .028 * Math.sin(Math.PI * hug)), f, n, bodyDir(A, x * .7, -1, .25 * hug), 1);
  });
  return { c, X, up, nz, hw: fr.hw, hh: fr.hh, th: fr.th, err };
}
// 道具穿透：角色頂點插進盒子多深（公分）；window.BOXWHO＝最深那個頂點是哪根骨頭
export function boxPen(A, b) {
  let w = 0, who = ''; const p = V(0, 0, 0);
  A.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), g = o.geometry, nm = o.skeleton.bones.map(x => x.name.replace(/^mixamorig:?/, ''));
    for (let i = 0; i < g.attributes.position.count; i++) { o.getVertexPosition(i, p); p.applyMatrix4(M).sub(b.c); const d = Math.min(b.hw - Math.abs(p.dot(b.X)), b.hh - Math.abs(p.dot(b.up)), b.th / 2 - Math.abs(p.dot(b.nz))); if (d > w) { w = d; who = nm[g.attributes.skinIndex.getComponent(i, 0)]; } } });
  window.BOXWHO = who; return Math.round(w * 1000) / 10;
}
