// sit.js — 骨架角色坐在地上（屁股著地、腿往前伸、兩手撐在身體兩側），高度用頂點量，屁股和手剛好碰到地面。
// Sitting on the ground: bottom down, legs forward, hands propped at the sides; heights solved from vertices so nothing floats or sinks.
import * as THREE from 'three';
import { armIK, orientHand, aim, skinnedWorld, bend } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), key = n => n.replace(/^mixamorig:?/, '');
function minY(ch, test) { let m = 1e9; const v = V(); ch.inner.updateWorldMatrix(true, true); ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count; for (let i = 0; i < n; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } if (!test(key(o.skeleton.bones[bi].name))) continue; skinnedWorld(o, i, v); m = Math.min(m, v.y); } }); return m; }
function leanBack(ch, a) { if (a) bend(ch, 'Spine', V(1, 0, 0).applyQuaternion(ch.root.quaternion), -a); }
function legs(ch, k, spread, knee) { const q = ch.root.quaternion, D = (x, y, z) => V(x, y, z).applyQuaternion(q);
  for (const [s, sx] of [['Left', 1], ['Right', -1]]) { aim(ch.bones[s + 'UpLeg'], ch.bones[s + 'Leg'], D(sx * spread, knee, 1), k); aim(ch.bones[s + 'Leg'], ch.bones[s + 'Foot'], D(sx * spread * 0.7, -knee - 0.02, 1), k); } }
export function solveSit(ch, { spread = 0.34, knee = 0.0, t = 0, sink = 0.03, out = 0.24, back = 0, pole = [1, -0.1, -0.7], lean = 0 } = {}) {   /* out＝撐地的手離肩膀多遠（往外）；back＝往後挪多少（手撐在屁股後面一點）；pole＝手肘朝哪（x 會乘左右）；lean＝上身往後靠幾弧度（手撐在後面時肩膀才低得下來）；12/04 水鈴的大腿寬，3D 版給大一點前臂才不會陷進大腿 / how far out the propped hand is */
  const kp = ch.root.position.clone(), kr = ch.root.rotation.clone(); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.play('idle', t); legs(ch, 1, spread, knee); leanBack(ch, lean);
  const y = -minY(ch, b => /Hips|UpLeg/.test(b)) - sink; ch.root.position.y = y; ch.root.updateMatrixWorld(true);
  const hands = {}; for (const [s, sx] of [['Left', 1], ['Right', -1]]) { const sh = ch.bones[s + 'Arm'].getWorldPosition(V()), fys = [0, -0.35, -0.7, -1.1]; let w, dy = 0, fy = 0; for (fy of fys) { w = V(sh.x + sx * out, 0.22, sh.z + 0.02 - back);   /* 手短的角色搆不到地，就把手指往下指 / short arms: point the fingers down until the hand reaches the ground */
    for (let i = 0; i < 3; i++) { ch.play('idle', t); legs(ch, 1, spread, knee); leanBack(ch, lean); armIK(ch, s, w, V(sx * pole[0], pole[1], pole[2]), 1); orientHand(ch, s, V(sx * 0.75, fy, 0.65), V(sx * -0.2, -1, 0), 1); dy = minY(ch, b => b.startsWith(s + 'Hand')); w.y -= dy + sink * 0.5; }
      if (dy < 0.02) break; }
    hands[s] = w.clone().sub(V(0, y, 0)); hands[s + 'Gap'] = dy; hands[s + 'F'] = fy; }
  ch.root.position.copy(kp); ch.root.rotation.copy(kr); ch.play('idle', 0); return { y, hands, spread, knee, t, pole, lean };
}
// ground＝地面高度；k＝坐姿程度；prop＝手撐地 0–1 / ground height, sit amount, propped hands amount
export function sitPose(ch, G, { x, z, ground = 0, yaw = 0, lift = 0, prop = 1, t = 0, knee = 0 } = {}) {
  ch.play('idle', G.t); ch.root.rotation.set(0, yaw, 0); ch.root.position.set(x, ground + G.y + lift, z); ch.root.updateMatrixWorld(true); legs(ch, 1, G.spread, G.knee + knee); leanBack(ch, (G.lean || 0) * prop);
  if (prop > 0) for (const [s, sx] of [['Left', 1], ['Right', -1]]) { const up = V(0, 1, 0), w = G.hands[s].clone().applyAxisAngle(up, yaw).add(V(x, ground + G.y + lift, z)), d = (a, b, c) => V(a, b, c).applyAxisAngle(up, yaw);
    armIK(ch, s, w, G.pole ? d(sx * G.pole[0], G.pole[1], G.pole[2]) : d(sx, -0.1, -0.7), prop); orientHand(ch, s, d(sx * 0.75, G.hands[s + 'F'], 0.65), d(sx * -0.2, -1, 0), prop); }
}
export function sitReport(ch) { const r = {}; for (const [n, re] of [['hips', /Hips|Spine$/], ['thigh', /UpLeg/], ['shin', /^(Left|Right)Leg/], ['foot', /Foot|Toe/], ['hand', /Hand/]]) r[n] = +minY(ch, b => re.test(b)).toFixed(3); return r; }
