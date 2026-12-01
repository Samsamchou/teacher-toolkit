// s03v4 — v4 46.5–68.5：Kai 康復回教室。第 13 句：6 人排成弧形做固定手勢 → 張開手牽成一排；間奏：牽著手跟拍子搖、其他同學和老師走進來；
//   第 14 句：全班 12 人一起做手勢 → 牽成一大排 → 歡呼；最後天色變晚，接下一段的夜晚。
import { THREE, V, C, prog, ease, lerp, clamp, camAt } from '../engine/world.js';
import { classroom4, makePost4, prop } from './sets4.js';
import { loadActor, standAt, face, chorusT, keepCards, worldTurn, bodyDir, headDir, gaze, ramp, selfPen, chorus, breath, armsOut } from '../engine/act4.js';
const S0 = 46.5, DUR = 22, BEAT = 60 / 97, B0 = 50.675;
export async function setup({ renderer }) {
  keepCards([3, 5]);
  const K = new THREE.Scene(); K.background = C('#cfe8ff'); const cls = await classroom4(K, renderer, { board: 'Welcome back, Kai!' });
  const ORDER = ['B1T', 'B2T', 'C2T', 'MT', 'AT', 'KT', 'LT', 'C1T', 'B3T', 'B4T', 'B5T', 'TT'], A = {};
  for (const c of ORDER) A[c] = await loadActor(K, c, c === 'KT' ? ['idle', 'walk', 'wave', 'cheer'] : ['idle', 'walk', 'cheer']);
  A.C2T.hug = window.TUNE || { in: .62, chestR: .15, down: .07 };   // C2T 手臂短又粗：雙手並排按在胸口
  const slot = i => { const x = (i - 5.5) * .62; return V(x, 0, -3.35 + .035 * x * x); }, yawOf = i => -(i - 5.5) * .62 * .16, CORE = [2, 3, 4, 5, 6, 7], SIDE = [0, 1, 8, 9, 10, 11];
  const bag = await prop('P04', .36); K.add(bag);
  const cam = new THREE.PerspectiveCamera(40, 16 / 9, .03, 300), post = makePost4(renderer, K, cam), keys = [], eyeOf = a => a.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(a, 0, .12, .08));
  const C13 = chorusT(13, 54.25), C14 = chorusT(14, 64.1), SING = [50.5, 60.3];
  // 相鄰兩人牽手的位置：兩人中間、腰的高度；左邊那個人的手在下、右邊的在上
  const held = (list, i) => { const k = list.indexOf(i), mid = j => slot(i).lerp(slot(j), .5).add(V(0, .8, .2)), o = {}; if (k < list.length - 1) o.Left = mid(list[k + 1]); if (k > 0) o.Right = mid(list[k - 1]).add(V(0, .032, 0)); return o; };
  function putBag(a) { const X = bodyDir(a, 1, 0, 0), Y = bodyDir(a, 0, 1, 0), Z = bodyDir(a, 0, 0, 1); bag.visible = true; bag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); bag.position.copy(a.B.Spine1.getWorldPosition(V(0, 0, 0))).addScaledVector(Z, -.215).addScaledVector(Y, -.2); }
  function frame(t, st) {
    keys.length = 0; if ((st >= 50.5 && st < 54.6) || (st >= 60.3 && st < 64.6)) keys.push('know', 'alone'); bag.visible = false;
    const night = ramp(st, 65.6, 68.3); cls.setTime(1 - .82 * night); const sway = Math.sin((st - B0) / BEAT * Math.PI) * ramp(st, 54.6, 55.4, 59.6, 60.2), pulse = Math.exp(-4 * (((st - B0) / BEAT) % 1 + 1) % 1);
    ORDER.forEach((code, i) => {
      const a = A[code], p = slot(i), core = CORE.includes(i); let yaw = yawOf(i), anim = 'idle', tt = st + i * .7, vis = true;
      if (code === 'KT') {   // Kai：從右邊走進來 → 停下、轉向大家 → 害羞揮手
        const w = ramp(st, 46.9, 49.3); if (st < 49.3) { p.x = lerp(2.75, p.x, prog(st, 46.9, 49.3)); p.z = lerp(-3.0, p.z, prog(st, 46.9, 49.3)); yaw = -Math.PI / 2 + .25; anim = st > 46.9 ? 'walk' : 'idle'; tt = st - 46.9; } else yaw = lerp(-Math.PI / 2 + .25, yaw, ease(prog(st, 49.3, 49.75)));
        if (st >= 49.3 && st < 50.75) { anim = 'wave'; tt = st - 49.3; }
      } else if (!core) {   // 其他同學和老師：間奏時從兩邊走進來
        const from = i < 5 ? -5.3 : 5.3, t0 = 55.2 + (i < 5 ? 1 - i : i - 8) * .35, t1 = t0 + 2.6; if (st < t0) vis = false; else if (st < t1) { p.x = lerp(from, p.x, prog(st, t0, t1)); p.z = lerp(-2.75, p.z, prog(st, t0, t1)); yaw = (i < 5 ? 1 : -1) * (Math.PI / 2 - .3); anim = 'walk'; tt = st - t0 + i * .3; } else yaw = lerp((i < 5 ? 1 : -1) * (Math.PI / 2 - .3), yaw, ease(prog(st, t1, t1 + .4)));
      }
      const cheer = ramp(st, 64.55, 64.9); a.ch.obj.visible = vis; if (!vis) return; a.ch.obj.position.copy(p); a.ch.obj.rotation.y = yaw;
      if (cheer > 0 && anim === 'idle') a.ch.play('idle', tt, { mix: { name: 'cheer', t: st - 64.55 + i * .13, w: cheer } }); else a.ch.play(anim, tt); if (anim === 'idle' && cheer < .01) armsOut(a); if (cheer > 0 && anim === 'idle') { const k = (window.CK ?? .22) * cheer; worldTurn(a.B.RightArm, bodyDir(a, 0, 0, 1), k); worldTurn(a.B.LeftArm, bodyDir(a, 0, 0, 1), -k); } breath(a, tt);
      if (code === 'KT' && st < 54.4) putBag(a);
      const kai = A.KT, look = core && code !== 'KT' && st < 50.4 ? ramp(st, 47.2 + i * .08, 47.8 + i * .08) : 0; if (look > 0) { worldTurn(a.B.Spine2, V(0, 1, 0), Math.sign(kai.ch.obj.position.x - p.x) * .25 * look); gaze(a, eyeOf(kai), look, .8); }
      if (anim === 'idle') worldTurn(a.B.Spine, V(0, 0, 1), .05 * sway * (i % 2 ? 1 : -1) * 0 + .045 * sway);
      a.err = null;
      if (core && st >= 50.9 && st < 60.2) a.err = chorus(a, st, C13, { end: 59.75, openTo: held(CORE, i) });
      if (st >= 60.9 && st < 65.2 && anim === 'idle') a.err = chorus(a, st, C14, { end: 64.5, openTo: held(ORDER.map((_, j) => j), i) });
      const happy = (st > 54.0 && st < 61.2) || st > 63.9 || (code !== 'KT' && st > 47.8 && st < 51.3) || (code === 'KT' && st > 49.5 && st < 51.3);
      face(a, st, happy ? 'happy' : 'base', happy ? 'happy' : 'base', SING, i);
    });
    const kx = A.KT.ch.obj.position.x;
    camAt(cam, [[46.5, [-.9, 1.3, -.7], [1.1, .95, -3.2], 40, 'cut'], [50.5, [-.5, 1.3, -.5], [.5, .95, -3.2], 40], [50.5, [-.62, 1.22, .75], [-.62, .86, -3.3], 40, 'cut'], [54.5, [-.62, 1.2, .55], [-.62, .86, -3.3], 40], [60.3, [0, 1.75, 2.5], [0, .85, -3.2], 46], [64.5, [0, 1.8, 2.7], [0, .85, -3.2], 46], [68.5, [0, 2.9, 4.2], [0, .8, -3.2], 46]], st);
    if (window.CAMON) { const a = A[window.CAMON], h = a.B.Spine2.getWorldPosition(V(0, 0, 0)), d = window.CAMD || [.5, .25, 1.5]; cam.position.set(h.x + d[0], h.y + d[1], h.z + d[2]); cam.lookAt(h); cam.fov = 30; cam.updateProjectionMatrix(); }
    if (window.GAP) { const L = CORE.map(i => A[ORDER[i]]).filter(a => a.err); window.TRIAL = { err: L.map(a => a.err.map(e => Math.round(e * 1000) / 10)), pen: L.map(a => ['Left', 'Right'].map(x => selfPen(a, x))), dbg: L.map(a => [a.code, ...a.err.map(e => Math.round(e * 1000) / 10), ...(a.dbg || []).map(e => Math.round(e * 1000) / 10)]) }; }
    post.set({ scene: K, camera: cam, sat: 1.06, tint: '#ffffff', vig: .18, fade: clamp((st - 68.0) / .5) * .85 + (1 - clamp((st - 46.5) / .4)) * .6, fadeCol: '#0c1230', t: st, focus: 4, aperture: .0002, maxblur: .002, bloom: .25 + .1 * pulse * ramp(st, 54.6, 55, 64.4, 64.6), threshold: .9, radius: .5 }); post.render();
  }
  return { dur: DUR, songStart: S0, frame, keys };
}
