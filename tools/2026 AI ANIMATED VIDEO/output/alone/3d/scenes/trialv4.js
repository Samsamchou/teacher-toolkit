// trialv4 — v4 試作：Tripo AI Animation 三段動作，左＝原始套用、右＝加上手的定位（不是正片）
import { THREE, V, C, ease, clamp, makePost, camAt, lightRig } from '../engine/world.js';
import { loadAnimGLB, loadRigged, armIK, orientHand, palmPos } from '../engine/rig.js';
const GLB = '../../models/anim/trial-kpt.glb', D = 6.95;
const SEG = [['3a  Kai', 'KPT', 2], ['6b  Kai', 'KPT', 0], ['8a  Mandy', 'MT', 1]], ramp = (t, a, b, c, d) => ease(clamp((t - a) / (b - a))) * (1 - ease(clamp((t - c) / (d - c))));
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
function worldTurn(b, ax, a) { q1.setFromAxisAngle(ax, a); b.getWorldQuaternion(q2); q1.multiply(q2); b.parent.getWorldQuaternion(q2); b.quaternion.copy(q2.invert().multiply(q1)); b.updateWorldMatrix(false, true); }
function fingers(ch, side, spread, k) {   // 手指自然微彎、左右錯開，不是平板手
  const H = ch.bones[side + 'Hand'], R = ch.handRest[side]; H.updateWorldMatrix(true, true); H.getWorldQuaternion(q0);
  const f = R.f.clone().applyQuaternion(q0), n = R.n.clone().applyQuaternion(q0), ax = f.clone().cross(n).normalize();
  ['Index', 'Middle', 'Ring', 'Pinky'].forEach((fn, i) => { for (let j = 1; j <= 3; j++) { const b = ch.bones[side + 'Hand' + fn + j]; if (!b) continue;
    b.quaternion.slerp(ch.restLocal[side + 'Hand' + fn + j].q, k); b.updateWorldMatrix(false, true); worldTurn(b, ax, spread(i) * k); } });
}
function headBox(ch) {   // 頭的範圍（綁定姿勢、世界座標），用來算手要放哪裡
  const P = [], bx = new THREE.Box3(), face = new THREE.Box3(), v = V(0, 0, 0); ch.obj.updateWorldMatrix(true, true);
  ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry, hi = o.skeleton.bones.findIndex(b => /Head$/.test(b.name)), M = o.matrixWorld;
    for (let i = 0; i < g.attributes.position.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (g.attributes.skinIndex.getComponent(i, k) === hi) w += g.attributes.skinWeight.getComponent(i, k);
      if (w < .6) continue; v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(M); bx.expandByPoint(v); P.push(v.clone()); } });
  bx.P = P; return bx;
}
const halfW = (b, sx, y, z) => b.P.reduce((m, p) => Math.abs(p.y - y) < .025 && Math.abs(p.z - z) < .03 ? Math.max(m, sx * p.x) : m, 0);   // 這個高度、這一側頭的半寬
function gap(ch, side) {   // 掌心到頭表面的距離（公分）
  const p = palmPos(ch, side), v = V(0, 0, 0); let d = 9; ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const hi = o.skeleton.bones.findIndex(b => /Head$/.test(b.name)), g = o.geometry, M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert();
    for (let i = 0; i < g.attributes.position.count; i++) { if (g.attributes.skinIndex.getComponent(i, 0) !== hi) continue; o.getVertexPosition(i, v); v.applyMatrix4(M); d = Math.min(d, v.distanceTo(p)); } });
  return Math.round(d * 1000) / 10;
}
function reach(ch, side, palmT, fing, palm, pole, k) {   // 掌心到 palmT；IK 疊代，再照 k 和原動作混合
  const names = ['Arm', 'ForeArm', 'Hand'], keep = names.map(n => ch.bones[side + n].quaternion.clone()); let w = palmT.clone();
  for (let i = 0; i < 4; i++) { armIK(ch, side, w, pole, 1); orientHand(ch, side, fing, palm, 1); w.add(palmT.clone().sub(palmPos(ch, side))); }
  const p = palmPos(ch, side).distanceTo(palmT);
  names.forEach((n, i) => { const b = ch.bones[side + n], z = b.quaternion.clone(); b.quaternion.copy(keep[i]).slerp(z, k); }); ch.bones[side + 'Arm'].updateWorldMatrix(true, true);
  return p;
}
export async function setup({ renderer }) {
  const T = new THREE.Scene(); T.background = C('#20304f');
  const L = lightRig(T); L.hemi.intensity = 1.4; L.key.position.set(3, 5, 6); L.rim.position.set(-4, 5, -6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#3a4c70', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; T.add(floor);
  const cam = new THREE.PerspectiveCamera(28, 16 / 9, .1, 100), A = [];
  for (const [, code, idx] of SEG) { const pair = [];
    for (const x of [-.62, .62]) { const ch = await loadRigged(`../../models/${code}.glb`, 1.45); ch.hq = ch.bones.Head.getWorldQuaternion(new THREE.Quaternion()).invert(); ch.hp = ch.bones.Head.getWorldPosition(V(0, 0, 0)); ch.hb = headBox(ch);
      ch.bake('m', await loadAnimGLB(GLB, idx)); await ch.loadFace('../../characters/faces', code); ch.obj.position.x = x; ch.obj.visible = false; T.add(ch.obj); pair.push(ch); } A.push(pair); }
  const post = makePost(renderer, T, cam), keys = []; window.TRIAL = {};
  function fix(ch, s, t) {
    const Hb = ch.bones.Head, body = new THREE.Quaternion(); ch.bones.Spine2.getWorldQuaternion(body);
    if (s === 0) {   // 3a：左右搖晃（動作檔幾乎不晃，程式補）＋雙手貼頭兩側
      const g = ramp(t, 1.2, 2.2, 6.3, 6.9), a = Math.sin((t - 1.2) * 2.6) * g; const z = V(0, 0, 1);
      worldTurn(ch.bones.Hips, z, a * .05); worldTurn(ch.bones.Spine, z, a * .09); worldTurn(ch.bones.Spine2, z, a * .07); worldTurn(ch.bones.Head, z, Math.sin((t - 1.45) * 2.6) * g * .12);
    }
    const hq = Hb.getWorldQuaternion(new THREE.Quaternion()).multiply(ch.hq), hp = Hb.getWorldPosition(V(0, 0, 0)), off = v => v.clone().applyQuaternion(hq);
    const b = ch.hb, h = b.max.y - b.min.y, w = Math.max(b.max.x, -b.min.x), zc = (b.max.z + b.min.z) / 2; let err = 0;
    for (const side of ['Left', 'Right']) { const sx = side === 'Left' ? 1 : -1;
      if (s === 0) { const k = ramp(t, .3, 1.15, 6.5, 6.95); err = Math.max(err, reach(ch, side, hp.clone().add(off(V(sx * (halfW(b, sx, b.min.y + h * .5, zc) + .004), b.min.y + h * .5 - ch.hp.y, zc - ch.hp.z))), off(V(-sx * .15, 1, .12)), off(V(-sx, 0, -.1)), off(V(sx, -.7, .5)), k)); fingers(ch, side, i => .12 + i * .04, k); }
      if (s === 2) { const k = ramp(t, .55, 1.2, 3.9, 4.6); err = Math.max(err, reach(ch, side, hp.clone().add(off(V(sx * (w + .05), b.min.y + h * .42 - ch.hp.y, zc + .07 - ch.hp.z))), off(V(sx * .35, 1, .1)), off(V(sx * -.15, 0, 1)), off(V(sx, -.8, .3)), k)); fingers(ch, side, i => .18 + .32 * (1 + Math.sin(t * 15 - i * .9)) / 2, k); }
      if (s === 1 && side === 'Right') { const k = ramp(t, .5, 1.3, 3.0, 4.1), sh = ch.bones.RightArm.getWorldPosition(V(0, 0, 0)); err = reach(ch, side, sh.clone().add(V(.0, -.05, .34)), V(0, 1, .1), V(0, 0, 1), V(-.5, -1, 0), k); fingers(ch, side, i => .06 + i * .05, k); }
    }
    return err;
  }
  const FACE = [['sad', 'sad'], ['happy', 'happy'], ['happy', 'happy']];
  function frame(t) {
    keys.length = 0; const s = Math.min(2, Math.floor(t / D)), lt = t - s * D;
    A.forEach((p, i) => p.forEach(ch => ch.obj.visible = i === s)); const [l, r] = A[s];
    l.play('m', lt, { loop: false }); r.play('m', lt, { loop: false }); window.TRIAL.err = fix(r, s, lt); if (window.GAP) window.TRIAL.gap = [gap(r, 'Left'), gap(r, 'Right')];
    for (const ch of [l, r]) { const on = s === 1 ? lt > 1.6 : s === 2 ? lt > .9 : true; if (ch.face) ch.face.set(ch.blinkAt(lt, s) ? 'blink' : on ? FACE[s][0] : 'base', on ? FACE[s][1] : 'base'); }
    for (const [ch, x] of [[l, -.62], [r, .62]]) { ch.obj.position.x = x; ch.obj.rotation.y = s === 1 ? -.45 : 0; }
    if (s === 1) { r.obj.updateWorldMatrix(true, true); }
    const look = camAt(cam, [[0, [0, 1.05, 3.9], [0, .8, 0], 28, 'cut'], [30, [0, 1.05, 3.9], [0, .8, 0], 28]], t);
    post.set({ scene: T, camera: cam, sat: 1.05, tint: '#ffffff', vig: .2, t, focus: 3.9, aperture: .0001, maxblur: .001, bloom: .1, threshold: .95, radius: .4, fade: 0 }); post.render();
  }
  function overlay(c, t) { const s = Math.min(2, Math.floor(t / D)); c.save(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 46px "Comic Relief",sans-serif';
    c.fillText(SEG[s][0], 960, 80); c.font = '700 38px "Comic Relief","Microsoft JhengHei",sans-serif'; c.fillText('Tripo', 600, 150); c.fillText('Tripo＋手的定位', 1320, 150); c.restore(); }
  return { dur: D * 3, songStart: 0, frame, keys, overlay };
}
