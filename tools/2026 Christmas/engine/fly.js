// fly.js — 骨架角色在空中飛：身體前傾、手往兩側張開、腿往後拖（跳傘「arch」姿勢：髖部最低、手腳往後上張開、左右對稱）。
// Flying pose for rigged characters, based on the skydiver's arch: body pitched forward, arms spread, legs trailing.
// Q 版頭太大，手舉不過頭，所以不用「超人」姿勢。/ The chibi head is too big for an arms-overhead "superman".
import * as THREE from 'three';
import { armIK, orientHand, aim } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// hip＝髖部的世界位置；yaw＝面向（0＝+Z）；pitch＝往前傾幾度；arms＝手張開的程度 0–1；ph＝踢腿相位；only＝只擺這一側的手
export function flyPose(ch, hip, { yaw = 0, pitch = 60, roll = 0, arms = 1, ph = 0, legs = 1, t = 0, only = null } = {}) {
  ch.play('idle', t);
  const R = ch.root; R.rotation.order = 'YXZ'; R.rotation.set(pitch * Math.PI / 180, yaw, roll * Math.PI / 180); R.position.set(0, 0, 0); R.updateMatrixWorld(true);
  const h0 = ch.bones.Hips.getWorldPosition(V()); R.position.copy(hip).sub(h0); R.updateMatrixWorld(true);
  const q = R.quaternion, D = (x, y, z) => V(x, y, z).applyQuaternion(q);
  if (legs > 0) for (const [side, sx] of [['Left', 1], ['Right', -1]]) { const k = Math.sin(ph + (sx > 0 ? 0 : Math.PI)) * 0.14;
    aim(ch.bones[side + 'UpLeg'], ch.bones[side + 'Leg'], D(sx * 0.18, -1, -0.25 + k), legs); aim(ch.bones[side + 'Leg'], ch.bones[side + 'Foot'], D(sx * 0.1, -1, -0.5 + k * 0.6), legs); }
  if (arms > 0) for (const [side, sx] of [['Left', 1], ['Right', -1]]) { if (only && only !== side) continue;
    const sh = ch.bones[side + 'Arm'].getWorldPosition(V()), d = D(sx * 0.9, -0.28 + Math.sin(ph * 0.5 + sx) * 0.04, 0.25).normalize();   /* 手比肩膀低一點，頭往後仰時才不會壓到上臂 / a little below the shoulders, clear of the tilted-back head */
    armIK(ch, side, sh.addScaledVector(d, 0.46), D(sx * 0.2, -0.8, -0.6), arms); orientHand(ch, side, d, D(0, -0.2, 1), arms); }
}
