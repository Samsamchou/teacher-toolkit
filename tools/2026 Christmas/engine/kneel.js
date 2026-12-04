// kneel.js — 骨架角色：跪在地上（膝蓋剛好碰到地面）、在深雪裡抬腳走、摀耳朵。都在 play() 的位置呼叫，每格只由參數決定。
// Rigged poses: kneeling (knees exactly on the ground), high-step wading through deep snow, covering the ears.
import * as THREE from 'three';
import { armIK, orientHand, aim, bend, skinnedWorld } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), key = n => n.replace(/^mixamorig:?/, ''), RAD = Math.PI / 180;
export function lowest(ch, re) { let m = 1e9; const v = V(); ch.inner.updateWorldMatrix(true, true); ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count; for (let i = 0; i < n; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } if (!re.test(key(o.skeleton.bones[bi].name))) continue; skinnedWorld(o, i, v); m = Math.min(m, v.y); } }); return m; }
// ---- 跪 / kneel ----
function kneelLegs(ch, spread = 0.12) { const q = ch.root.quaternion, D = (x, y, z) => V(x, y, z).applyQuaternion(q);
  for (const [s, sx] of [['Left', 1], ['Right', -1]]) { aim(ch.bones[s + 'UpLeg'], ch.bones[s + 'Leg'], D(sx * spread, -1, 0.22), 1); aim(ch.bones[s + 'Leg'], ch.bones[s + 'Foot'], D(sx * 0.05, -0.1, -1), 1); const toe = ch.bones[s + 'ToeBase']; if (toe) aim(ch.bones[s + 'Foot'], toe, D(sx * 0.05, -0.15, -1), 1); } }
export function solveKneel(ch, { t = 0, sink = 0.05 } = {}) { const kp = ch.root.position.clone(), kr = ch.root.rotation.clone(); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.play('idle', t); kneelLegs(ch); const y = -lowest(ch, /^(Left|Right)(Leg|UpLeg)$/) - sink; ch.root.position.copy(kp); ch.root.rotation.copy(kr); ch.play('idle', 0); return { y, t }; }
// lean＝上身往前彎幾度；head＝頭往上抬回幾度（才看得到臉）/ lean the torso forward, lift the head back up
export function kneelPose(ch, G, { x, z, ground = 0, yaw = 0, lean = 0, head = 0 } = {}) {
  ch.play('idle', G.t); ch.root.rotation.set(0, yaw, 0); ch.root.position.set(x, ground + G.y, z); ch.root.updateMatrixWorld(true); kneelLegs(ch); const ax = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), yaw);
  if (lean) { bend(ch, 'Spine', ax, lean * 0.5 * RAD); bend(ch, 'Spine1', ax, lean * 0.5 * RAD); } if (head) bend(ch, 'Head', ax, -head * RAD);
}
// ---- 深雪裡走：抬高膝蓋、整隻腳拔出雪面 / wading with high knees ----
// 一步的長度（格）：支撐腳從前 20 度到後 20 度 / length of one step
export const wadeStep = (ch) => { const L = ch._legL ||= (() => { const a = ch.bones.LeftUpLeg.getWorldPosition(V()).distanceTo(ch.bones.LeftLeg.getWorldPosition(V())) + ch.bones.LeftLeg.getWorldPosition(V()).distanceTo(ch.bones.LeftFoot.getWorldPosition(V())); return a; })(); return 2 * L * Math.sin(20 * RAD); };
export function wadePose(ch, steps, { amt = 1, lift = 1, lean = 10, t = 0 } = {}) {   /* steps＝走了幾步（小數）/ how many steps taken so far */
  const L = ch._legL ?? (wadeStep(ch), ch._legL), q = ch.root.quaternion, D = (y, z) => V(0, y, z).applyQuaternion(q); ch.play('idle', t); let drop = 0;
  const ang = (u) => { if (u < 0.5) return [20 - 40 * (u / 0.5), 0]; const s = (u - 0.5) / 0.5, b = Math.sin(Math.PI * s); return [-20 + 40 * s + 48 * b * lift, 100 * Math.pow(b, 0.8) * lift]; };
  for (const [s, o] of [['Left', 0], ['Right', 0.5]]) { const u = (((steps / 2 + o) % 1) + 1) % 1, [a, k] = ang(u).map(v => v * amt); if (u < 0.5) drop = Math.max(drop, (1 - Math.cos(a * RAD)) * L);
    aim(ch.bones[s + 'UpLeg'], ch.bones[s + 'Leg'], D(-Math.cos(a * RAD), Math.sin(a * RAD)).add(V(s === 'Left' ? 0.06 : -0.06, 0, 0).applyQuaternion(q)), amt); aim(ch.bones[s + 'Leg'], ch.bones[s + 'Foot'], D(-Math.cos((a - k) * RAD), Math.sin((a - k) * RAD)), amt); }
  ch.root.position.y -= drop; ch.root.updateMatrixWorld(true); const ax = V(1, 0, 0).applyQuaternion(q); if (lean) bend(ch, 'Spine', ax, lean * RAD * amt);
}
// ---- 摀耳朵（engine/probe.py 搜尋出來的位置：手貼著臉側、不穿進頭）/ hands over the ears ----
const EARS = { Ken: { x: 0.33, y: 0.24, z: 0, fx: 0 }, Shuiling: { x: 0.35, y: 0.24, z: 0, fx: 0.3 } };
export function coverEars(ch, g = 1, { out = 0 } = {}) { if (g <= 0) return; const E = EARS[ch.name], q = ch.root.quaternion;   /* out＝手再往外離開頭幾公尺（12/04 B 案：靠近耳朵但不碰到）/ keep the hands this far off the head */
  for (const [s, sx] of [['Left', 1], ['Right', -1]]) { const sh = ch.bones[s + 'Arm'].getWorldPosition(V()); const w = sh.add(V(sx * (E.x + out), E.y, E.z).applyQuaternion(q)); armIK(ch, s, w, V(sx * 0.8, -1, -0.3).applyQuaternion(q), g); orientHand(ch, s, V(sx * E.fx, 1, 0).applyQuaternion(q), V(-sx, 0, 0).applyQuaternion(q), g); } }
