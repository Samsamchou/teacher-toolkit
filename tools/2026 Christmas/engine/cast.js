// cast.js — 骨架角色進場景用的包裝：載入模型＋動作、掛檢查用的隱形方塊、提供臉和手的位置。
// Wrapper that brings a rigged character into a scene: model + animations, invisible proxy boxes for check.py,
// and helpers for the face point and the palms.
//   const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', 2.2, ['idle', 'walk']);
//   scene.add(ken.root); ken.play('walk', t); ken.root.position.set(...); ken.facePoint(); ken.palm('Right');
import * as THREE from 'three';
import { loadRigged, loadAnim, skinnedWorld, palmPos } from './rig.js';
import { matte } from './models.js';
const qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180));
// 頭大手短：揮手、歡呼時上臂往外多轉，手才不會蓋住臉 / big head, short arms: swing the upper arms outward
export const ANIM_FIX = { wave: { RightArm: qe(0, -50, 0) }, cheer: { RightArm: qe(0, -35, 0), LeftArm: qe(0, 35, 0) }, run: { RightArm: qe(0, 0, -20), LeftArm: qe(0, 0, 20) } };   /* run：上臂往外 20 度，擺手不碰頭 / arms out 20 degrees while running */
const GROUPS = ['Head', 'Spine2', 'Spine1', 'Spine', 'Hips', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
const key = n => n.replace(/^mixamorig:?/, '');
export async function loadActor(name, url, height, anims = ['idle'], { animDir = '../tripo/anim/' } = {}) {
  const ch = await loadRigged(url, height); matte(ch.inner);
  for (const a of anims) ch.bake(a, await loadAnim(animDir + a + '.fbx'), { extra: ANIM_FIX[a] || {} });
  ch.root = ch.obj; ch.root.userData.actor = name; ch.name = name;
  ch.inner.updateWorldMatrix(true, true); const restHeadInv = ch.bones.Head.getWorldQuaternion(new THREE.Quaternion()).invert();   /* 靜止時頭骨的世界旋轉（角色朝 +Z）/ head rest rotation while facing +Z */
  // ── 檢查用方塊：每段肢體一個，跟著骨頭動；材質不顯示，check.py 用它算穿透 / one hidden box per limb, following its bone
  ch.inner.updateWorldMatrix(true, true);
  // ── 真正的掌心方向：rig.js 假設 T-pose 掌心朝下，但 Tripo 的方塊角色不一定（12/01 拿信穿模就是這個原因）。
  //    用拇指量：右手 掌心＝拇指方向 × 手指方向；左手相反。量到的結果寫回 handRest.n，之後 orientHand／curlFingers 才是對的。
  //    The true palm normal: rig.js assumes palms face down in the T-pose, which these Tripo characters do not guarantee.
  ch.handSize = {};
  for (const side of ['Left', 'Right']) { const h = ch.bones[side + 'Hand'], t1 = ch.bones[side + 'HandThumb1'], t3 = ch.bones[side + 'HandThumb3'] || ch.bones[side + 'HandThumb2'], hr = ch.handRest[side]; if (!h || !t1 || !t3 || !hr) continue;
    const qi = h.getWorldQuaternion(new THREE.Quaternion()).invert(), f = hr.f.clone();   /* f 已在手骨座標裡 */
    const t = t3.getWorldPosition(new THREE.Vector3()).sub(t1.getWorldPosition(new THREE.Vector3())).applyQuaternion(qi); t.addScaledVector(f, -t.dot(f)).normalize();
    const pn = side === 'Right' ? new THREE.Vector3().crossVectors(t, f) : new THREE.Vector3().crossVectors(f, t); pn.normalize();
    /* 拇指只用來決定正反面；準確的掌面＝手指方向和「食指根→小指根」這兩個方向張成的平面（握邊緣時四指才會和邊緣平行）
       the thumb only decides which side is the palm; the accurate palm plane is spanned by the finger direction and the index-to-pinky knuckle line */
    const i1 = ch.bones[side + 'HandIndex1'], p1 = ch.bones[side + 'HandPinky1'];
    if (i1 && p1) { const across = i1.getWorldPosition(new THREE.Vector3()).sub(p1.getWorldPosition(new THREE.Vector3())).applyQuaternion(qi); across.addScaledVector(f, -across.dot(f)).normalize();
      const p2 = new THREE.Vector3().crossVectors(f, across).normalize(); if (p2.dot(pn) < 0) p2.negate(); pn.copy(p2); t.copy(across); }
    ch.handSize[side] = { assumedDotTrue: +hr.n.dot(pn).toFixed(2), pMin: 1e9, pMax: -1e9, tMax: -1e9, fMax: -1e9, _p: pn.clone(), _t: t.clone(), _f: f.clone() }; hr.n.copy(pn); hr.t = t.clone(); }
  const boxes = {}, v = new THREE.Vector3(), groupOf = (b) => { for (let p = b; p && p.isBone; p = p.parent) { const k = key(p.name); if (GROUPS.includes(k)) return k; if (/Shoulder/.test(k)) return 'Spine2'; if (k === 'Neck') return 'Head'; } return 'Hips'; };
  const skinned = []; ch.inner.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
  for (const o of skinned) { const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count, gOf = o.skeleton.bones.map(groupOf);
    for (let i = 0; i < n; i += 2) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } }
      const g = gOf[bi], bone = ch.bones[g]; skinnedWorld(o, i, v); bone.worldToLocal(v); (boxes[g] ||= new THREE.Box3()).expandByPoint(v);
      const hs = g === 'LeftHand' ? ch.handSize.Left : g === 'RightHand' ? ch.handSize.Right : null;   /* 手的大小（手骨座標，乘上世界縮放才是格）/ hand extents in hand-bone space */
      if (hs) { const isThumb = /Thumb/.test(o.skeleton.bones[bi].name), dp = v.dot(hs._p); if (!isThumb) { hs.pMin = Math.min(hs.pMin, dp); hs.pMax = Math.max(hs.pMax, dp); hs.fMax = Math.max(hs.fMax, v.dot(hs._f)); } else hs.tMax = Math.max(hs.tMax, v.dot(hs._t)); } }
    o.userData.noCheck = true; }
  for (const side in ch.handSize) { const hs = ch.handSize[side], k = ch.bones[side + 'Hand'].getWorldScale(new THREE.Vector3()).x; for (const key of ['pMin', 'pMax', 'tMax', 'fMax']) hs[key] *= k; delete hs._p; delete hs._t; delete hs._f; }
  const hidden = new THREE.MeshBasicMaterial({ visible: false }); ch.proxies = [];
  for (const g in boxes) { const b = boxes[g], s = b.getSize(new THREE.Vector3()), m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), hidden); b.getCenter(m.position); m.name = name + '-' + g; m.userData.proxy = true; ch.bones[g].add(m); ch.proxies.push(m); }
  ch.showProxies = (on) => { hidden.visible = on; hidden.wireframe = true; hidden.color.set('#ff2a2a'); };
  // 臉的位置（世界座標，頭骨往上往前一點）／掌心 / the face point (world) and the palm centres
  const headBox = boxes.Head, faceLocal = new THREE.Vector3((headBox.min.x + headBox.max.x) / 2, (headBox.min.y + headBox.max.y) / 2, (headBox.min.z + headBox.max.z) / 2);
  ch.facePoint = (out = new THREE.Vector3()) => ch.bones.Head.localToWorld(out.copy(faceLocal));
  ch.palm = (side, out = new THREE.Vector3()) => palmPos(ch, side, out);
  ch.proxy = (g) => ch.proxies.find(m => m.name === name + '-' + g);
  // 原地走路／跑步動作本身的前進速度（格／秒）：腳前後範圍 × 2 ÷ 一輪時間；照這個速度移動腳才不會滑
  // forward speed implied by an in-place walk or run clip, so the feet do not slide
  ch.strideSpeed = (anim) => { const d = ch.clips[anim].duration; let lo = 1e9, hi = -1e9; const v = new THREE.Vector3(), keep = [ch.root.position.clone(), ch.root.rotation.clone()];
    ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0);
    for (let i = 0; i < 40; i++) { ch.play(anim, d * i / 40); ch.bones.LeftFoot.getWorldPosition(v); lo = Math.min(lo, v.z); hi = Math.max(hi, v.z); }
    ch.root.position.copy(keep[0]); ch.root.rotation.copy(keep[1]); return (hi - lo) * 2 / d; };
  // 頭轉向某個世界座標點（在 play 之後呼叫）；k＝0–1，最多轉 max 度 / turn the head toward a world point after play()
  const _f = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _pw = new THREE.Quaternion(), _hw = new THREE.Quaternion(), _id = new THREE.Quaternion();
  // 左右轉和上下抬分開算（角色自己的座標裡），頭不會歪；往下看最多 down 度——Q 版頭大，再低下巴就插進上臂、臉也看不到。
  // 12/01：舊寫法 _q.slerpQuaternions(_id, _q, …) 會先把 _q 蓋成 _id，頭從來沒有轉過；改成這個寫法。
  // Yaw and pitch are solved separately in the actor's own frame, so the head never rolls; looking down is limited (big head, short neck).
  const _rq = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  ch.lookAt = (point, k = 1, max = 45, down = 6, up = 16) => { if (k <= 0) return; const H = ch.bones.Head; ch.root.updateMatrixWorld(true); ch.facePoint(_d); ch.root.getWorldQuaternion(_rq); H.getWorldQuaternion(_hw); _q.copy(_rq).invert();
    _f.set(0, 0, 1).applyQuaternion(_qa.copy(_hw).multiply(restHeadInv)).applyQuaternion(_q); _d.subVectors(point, _d).normalize().applyQuaternion(_q);
    const r = Math.PI / 180, y0 = Math.atan2(_f.x, _f.z), p0 = Math.asin(Math.max(-1, Math.min(1, _f.y))), y1 = Math.max(-max * r, Math.min(max * r, Math.atan2(_d.x, _d.z))), p1 = Math.max(-down * r, Math.min(up * r, Math.asin(Math.max(-1, Math.min(1, _d.y)))));
    const yN = y0 + (y1 - y0) * k, pN = p0 + (p1 - p0) * k; _qa.setFromEuler(_e.set(-pN, yN, 0, 'YXZ')); _qb.setFromEuler(_e.set(-p0, y0, 0, 'YXZ')).invert();
    _qa.multiply(_qb); _qa.premultiply(_rq).multiply(_q);   /* 根座標的旋轉換成世界旋轉 / root-frame rotation -> world */
    H.parent.getWorldQuaternion(_pw); H.quaternion.copy(_pw.invert().multiply(_qa.multiply(_hw))); H.updateWorldMatrix(false, true); };
  return ch;
}
