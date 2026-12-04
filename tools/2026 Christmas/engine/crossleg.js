// crossleg.js — 骨架角色盤腿坐在地上（Ken、水鈴在群育館集合用）。
// Rigged characters sitting cross-legged on the floor (Ken and Shuiling at the assembly).
// 檢查點（12/02 查證）：屁股貼地、兩膝往外打開而且低、小腿在身體前面交叉（左小腿在前）、腳收向另一腿、手放膝蓋上、背挺直。
// Checkpoints: bottom on the floor, knees out and low, shins crossed in front (left shin in front), feet tucked, hands on knees, back straight.
import * as THREE from 'three';
import { aim, armIK, orientHand } from './rig.js';
import { lowest } from './kneel.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// P.out＝大腿往外（tan）、P.drop＝大腿往下、P.drop2＝小腿往下、P.fz＝小腿前後錯開 / thigh outward, thigh drop, shin drop, shin stagger
function legs(ch, k, P) {
  const q = ch.root.quaternion, D = (x, y, z) => V(x, y, z).applyQuaternion(q), B = ch.bones;
  for (const [s, sx] of [['Left', 1], ['Right', -1]]) {
    const front = s === 'Left';
    aim(B[s + 'UpLeg'], B[s + 'Leg'], D(sx * P.out, -P.drop, 1), k);
    aim(B[s + 'Leg'], B[s + 'Foot'], D(-sx, -P.drop2, front ? P.fz : -P.fz), k);
    if (B[s + 'ToeBase']) aim(B[s + 'Foot'], B[s + 'ToeBase'], D(-sx * 0.9, -0.15, front ? 0.25 : -0.25), k);
  }
}
function hands(ch, P, k = 1) {   /* 手掌放在膝蓋上、手指朝前下 / palms resting on the knees, fingers forward and down */
  const q = ch.root.quaternion, D = (x, y, z) => V(x, y, z).applyQuaternion(q), B = ch.bones;
  for (const [s, sx] of [['Left', 1], ['Right', -1]]) {
    const knee = B[s + 'Leg'].getWorldPosition(V()), w = knee.clone().add(D(-sx * P.hin, P.hup, -P.hback));
    for (let i = 0; i < 2; i++) { armIK(ch, s, w, D(sx, -0.3, -0.8), k); orientHand(ch, s, D(sx * (P.fx ?? 0.25), P.fy ?? -0.55, 1), D(0, -1, 0.15), k); }
  }
}
// 解出坐下的高度：屁股（Hips／大腿根）剛好貼地，小腿、腳不可以穿進地板 / solve the height so the bottom touches the floor and no shin or foot sinks
export function solveCross(ch, { t = 0, sink = 0.02, out = 1.5, drop = 0.1, fz = 0.22, hin = 0.06, hup = 0.13, hback = 0.04, fx = 0.25, fy = -0.55 } = {}) {   /* fx、fy＝手指的方向（往外、往下）/ finger direction */
  const kp = ch.root.position.clone(), kr = ch.root.rotation.clone(); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true);
  let P = { out, drop, drop2: 0.0, fz, hin, hup, hback, fx, fy }, y = 0, rep = null;
  for (const d2 of [0.0, -0.05, -0.1, -0.15, -0.2, -0.25]) {   /* 小腿從水平開始，穿地就往上抬一點 / start the shins level, lift if they sink */
    P = { ...P, drop2: d2 }; ch.play('idle', t); legs(ch, 1, P); ch.root.updateMatrixWorld(true);
    const hip = lowest(ch, /^(Hips|LeftUpLeg|RightUpLeg)$/); y = -hip - sink;
    const shin = lowest(ch, /^(LeftLeg|RightLeg|LeftFoot|RightFoot|LeftToeBase|RightToeBase)$/) + y;
    rep = { hip: +(hip + y).toFixed(3), shin: +shin.toFixed(3), drop2: d2 }; if (shin > -0.012) break;
  }
  ch.root.position.copy(kp); ch.root.rotation.copy(kr); ch.play('idle', 0); return { y, P, t, rep };
}
export function crossPose(ch, G, { x, z, ground = 0, yaw = 0, handK = 1 } = {}) {
  ch.play('idle', G.t); ch.root.rotation.set(0, yaw, 0); ch.root.position.set(x, ground + G.y, z); ch.root.updateMatrixWorld(true);
  legs(ch, 1, G.P); if (handK > 0) hands(ch, G.P, handK);
}
// 檢查用：屁股、小腿、腳、手的最低點 / for checks: lowest points
export function crossReport(ch) { const r = {}; for (const [n, re] of [['hips', /^(Hips|LeftUpLeg|RightUpLeg)$/], ['shin', /^(Left|Right)Leg$/], ['foot', /Foot|Toe/], ['hand', /Hand/]]) r[n] = +lowest(ch, re).toFixed(3); return r; }
