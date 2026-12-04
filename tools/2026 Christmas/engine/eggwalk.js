// eggwalk.js — 彩蛋用：照一條路線走路（速度＝走路動作本身的步幅速度 × rate，腳不滑），回傳位置、面向和要不要播走路動作。
// Walk an actor along a polyline at the walk clip's own stride speed (× rate) so the feet do not slide.
//   const W = makeWalker(ch, [p0, p1, …], { t0, rate, ph }); W.pose(t, { idleT }) → { pos, yaw, done, d, L }
import * as THREE from 'three';
import { bend } from './rig.js';
const clamp01 = (x) => Math.max(0, Math.min(1, x)), io = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export function openHands(ch, k = 1) { if (k <= 0) return; for (const n in ch.bones) if (/^(Left|Right)Hand./.test(n)) ch.bones[n].quaternion.slerp(ch.restLocal[n].q, k); }   /* 12/03 審片：走路、待機動作把手指收成拳頭（老師：握拳不能接受）→ 手指回到張開的靜止手形 / the walk and idle clips curl the fingers into fists; return them to the open rest hand */
export function makeWalker(ch, pts, { t0 = 0, rate = 1, ph = 0, anim = 'walk', armsOut = 0.25, rest = 0, open = 1 } = {}) {   /* rest：站著、走路都一直往外張（Q 版手短，待機和走路的手會插進大腿或裙子，12/03 量到最多 100 個頂點）/ always-on abduction */   /* armsOut：背背包走路上臂往外張（擺手才不會打到背包）/ arms out so the swing clears the backpack */
  const v = ch.strideSpeed(anim) * rate, dW = ch.clips[anim].duration, seg = [];
  let L = 0; for (let i = 1; i < pts.length; i++) { const l = pts[i - 1].distanceTo(pts[i]); seg.push(l); L += l; }
  const T1 = t0 + L / v;
  function at(d) { for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = Math.min(1, d / seg[i]); const p = pts[i].clone().lerp(pts[i + 1], k), dir = pts[i + 1].clone().sub(pts[i]); return { p, yaw: Math.atan2(dir.x, dir.z) }; } d -= seg[i]; } }
  // 轉彎時面向平滑一點（往前看 0.6 單位）/ smooth the facing by looking a little ahead
  function pose(t, { idleT = t, endYaw = null, turn = 0.5 } = {}) {
    const d = clamp01((t - t0) / (T1 - t0)) * L, a = at(d), ahead = at(Math.min(L, d + 0.6)), dir = ahead.p.clone().sub(a.p);
    let yaw = dir.lengthSq() > 1e-6 ? Math.atan2(dir.x, dir.z) : a.yaw;
    const w = t < t0 ? 0 : 1 - io(clamp01((t - (T1 - 0.2)) / 0.5));   /* 到了慢慢停 / ease out of the walk */
    if (endYaw !== null && t > T1) { const k = io(clamp01((t - T1) / turn)); let dy = endYaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * k; }
    const wt = (Math.min(t, T1) - t0) * rate + ph;
    ch.play('idle', idleT, { mix: { name: anim, t: ((wt % dW) + dW) % dW, w: t < t0 ? 0 : w } }); openHands(ch, open);
    ch.root.position.copy(a.p); ch.root.rotation.set(0, yaw, 0); ch.root.updateMatrixWorld(true);
    const ww = (t < t0 ? 0 : w) * armsOut + rest; if (ww > 0) { const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); bend(ch, 'RightArm', f, -ww); bend(ch, 'LeftArm', f, ww); }
    return { pos: a.p, yaw, done: t >= T1, d, L, T1 };
  }
  return { pose, T1, L, v };
}
