// s01r — s01 的骨架人物版：Kai（KPT 睡衣，額頭退熱貼）躺床蓋被 → 坐起來抱合照；Angela（AT）坐課桌椅回頭看空位。佈景、鏡頭、字幕、圖卡、光點沿用 s01。
// s01 — 前奏＋Verse 1（全曲 0–22.8 s；本地秒 t＝全曲秒）情境 1：Kai 重感冒在家
//   前奏 0–4.0      夜空往下飛進小鎮，只有 Kai 的窗戶亮著；片名 Alone
//   #1  4.0 → Kai 躺在床上望著天花板（難過、眨眼、對嘴），最後轉頭看床頭櫃上的全班合照
//   #2  9.9 → 教室（白天）：Angela 坐在課桌椅，轉頭看 Kai 的空位（擔心；桌子擋住下半身）
//   #3 12.7 → 從上往下看 Kai（頭昏、頭輕輕晃、對嘴），頭上光點繞圈 → 床頭體溫計升到 38.5（旁邊是合照）
//   #4 20.5 → Kai 抱著合照從躺著坐起來（脊椎 IK），雙手握住相框抱在胸前（對嘴）；照片亮起光點，他頭上也亮起光點
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, camAt, lightRig } from '../engine/world.js';
import { kaiRoom, classroom, town, lightNet, glowTex, box, BED, PLACES, DESK } from './sets.js';
import { loadCast, armIK, orientHand, palmPos, mouthAt, aim, posedProxy, skinnedWorld } from '../engine/rig.js';

const S0 = 0, DUR = 22.8;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const DBG = typeof location !== 'undefined' && new URLSearchParams(location.search).get('dbg') === '1';

// ── 骨架小工具（rig.js 不能改，寫在這裡）──
const _q = new THREE.Quaternion(), _w = new THREE.Quaternion(), _pq = new THREE.Quaternion();
// 骨頭在世界空間繞 axis 轉 ang（疊在動作上）
function rotW(bone, axis, ang) { bone.updateWorldMatrix(true, false); bone.getWorldQuaternion(_w); _q.setFromAxisAngle(axis, ang); _w.premultiply(_q);
  bone.parent.getWorldQuaternion(_pq); bone.quaternion.copy(_pq.invert().multiply(_w)); bone.updateWorldMatrix(false, true); }
// 帶正負號的夾角：從 f 轉到 t（都投影到垂直 axis 的平面）
function sAng(axis, f, t) { const a = f.clone().addScaledVector(axis, -f.dot(axis)), b = t.clone().addScaledVector(axis, -t.dot(axis)); return Math.atan2(axis.dot(a.clone().cross(b)), a.dot(b)); }
const wp = (b, o = V(0, 0, 0)) => b.getWorldPosition(o);
// 人物目前的身體座標：L＝人物的左邊、U＝脊椎往上、F＝胸口朝前
function bodyFrame(ch) { const L = wp(ch.bones.LeftArm).sub(wp(ch.bones.RightArm)).normalize(), U = wp(ch.bones.Neck).sub(wp(ch.bones.Spine)).normalize();
  const F = L.clone().cross(U).normalize(); U.copy(F.clone().cross(L)).normalize(); return { L, U, F }; }
// 一隻手握到 P 點：手指朝 Fi、掌心朝 N（先 IK 修三次，讓掌心真的到 P）
function grip(ch, side, P, Fi, N, pole) { const tg = P.clone().addScaledVector(Fi, -.045), pc = V(0, 0, 0);
  for (let i = 0; i < 4; i++) { armIK(ch, side, tg, pole); orientHand(ch, side, Fi, N); tg.add(P.clone().sub(palmPos(ch, side, pc))); }
  return palmPos(ch, side, pc).distanceTo(P); }
// 臉：眼睛（含眨眼）＋嘴巴（唱歌時照字，不唱時照心情）
function faceOf(ch, st, seed, eyes, mouth, lines) { const b = ch.blinkAt(st, seed), m = lines ? mouthAt(SONG.cues, st, lines) : 'base';
  ch.face.set(b ? 'blink' : eyes, m === 'base' ? mouth : m); }

// 只有腿和骨盆的變形後網格（坐起來蓋被用：上半身、手臂不算，被子才不會被手撐起來、也不會蓋不到腿）
const LEGB = /(Hips|UpLeg|Leg|Foot|Toe)/;
function legProxy(ch) { ch.inner.updateWorldMatrix(true, true); const pos = [], v = V(0, 0, 0);
  ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, bn = o.skeleton.bones;
    for (let i = 0; i < si.count; i++) { let bi = 0, bw = -1; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > bw) { bw = w; bi = si.getComponent(i, j); } }
      if (!LEGB.test(bn[bi].name)) continue; skinnedWorld(o, i, v); pos.push(v.x, v.y, v.z); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g); m.matrixWorld.identity(); m.matrixAutoUpdate = false; return m; }

// 全班合照（canvas）/ the class photo
function photoTex() { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 240); g.addColorStop(0, '#bfe2ff'); g.addColorStop(.62, '#e9f4ff'); g.addColorStop(.62, '#9cc47c'); g.addColorStop(1, '#7fae5f'); c.fillStyle = g; c.fillRect(0, 0, 320, 240);
  c.fillStyle = '#f6e3bd'; c.fillRect(30, 40, 260, 80); c.fillStyle = '#c96a50'; c.fillRect(24, 32, 272, 12);
  const kids = [['#3a7ad8', '#2a1a14'], ['#f2c230', '#3a2418'], ['#e8743a', '#2a1a14'], ['#4aa84a', '#5a3a22'], ['#9a6ad8', '#2a1a14'], ['#e0475a', '#3a2418']];
  kids.forEach(([shirt, hair], i) => { const x = 46 + i * 46, y = 150 + (i % 2) * 6; c.fillStyle = shirt; c.beginPath(); c.roundRect(x - 17, y + 16, 34, 52, 10); c.fill();
    c.fillStyle = '#f2c9a8'; c.beginPath(); c.arc(x, y, 17, 0, 7); c.fill(); c.fillStyle = hair; c.beginPath(); c.arc(x, y - 5, 17, Math.PI, 0); c.fill();
    c.fillStyle = '#3a2a2a'; c.fillRect(x - 7, y + 1, 3, 3); c.fillRect(x + 4, y + 1, 3, 3); c.strokeStyle = '#a0463a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y + 6, 5, .2, Math.PI - .2); c.stroke(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function photoFrame() { const g = new THREE.Group(), wd = std('#8a5a3a', { roughness: .6 }), W2 = .26, H2 = .2, T = .016;
  g.add(box(W2, .02, T, wd, 0, H2 / 2 - .01, 0), box(W2, .02, T, wd, 0, -H2 / 2 + .01, 0), box(.02, H2, T, wd, -W2 / 2 + .01, 0, 0), box(.02, H2, T, wd, W2 / 2 - .01, 0, 0), box(W2 - .03, H2 - .03, .006, std('#6a4a32'), 0, 0, -.004));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(W2 - .04, H2 - .04), new THREE.MeshStandardMaterial({ map: photoTex(), roughness: .5 })); pic.position.z = .002; g.add(pic);
  g.userData.hw = W2 / 2; return g; }

export async function setup({ renderer }) {
  // ════════ T. 夜晚小鎮 / night town ════════
  const T = new THREE.Scene(); T.background = C('#0e1430'); T.fog = new THREE.Fog('#121a3a', 40, 190);
  town(T); const tCam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 800);
  // ════════ R. Kai 的臥室 / Kai's bedroom ════════
  const R = new THREE.Scene(); R.background = C('#141a33');
  const room = kaiRoom(R); const rL = lightRig(R);
  rL.key.color.set('#9fb6ff'); rL.key.intensity = 1.5; rL.key.position.set(-.5, 4.5, -7); rL.key.target.position.set(1.4, .4, -.8);
  rL.hemi.color.set('#8a9ad0'); rL.hemi.groundColor.set('#3a3040'); rL.hemi.intensity = .75; rL.rim.intensity = 0;
  const rCam = new THREE.PerspectiveCamera(36, 16 / 9, .02, 300);
  const kai = await loadCast(R, 'KPT', ['lie']);
  const photo = photoFrame(); R.add(photo);
  const STAND = { p: V(1.3, .5 + .1, -1.83), ry: -.55 };   // 合照立在床頭櫃上（檯燈和體溫計中間），面向床
  const net = lightNet(R, { size: .22, width: .008 });
  net.point('kai', V(BED.x, 1.5, -1.42)); net.point('photo', V(BED.x - .02, .9, -1.31), '#ffb070'); net.pts.photo.base = .09;
  const dizzy = []; for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#cfe0ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.09); R.add(s); dizzy.push(s); }

  // ── 躺姿量測：把頭朝床頭（−z）、背貼床面、頭（中心）落在枕頭上 ──
  kai.obj.position.set(0, 0, 0); kai.obj.rotation.set(0, 0, 0); kai.play('lie', 0);
  const hc = () => wp(kai.bones.Head).lerp(wp(kai.bones.HeadTop_End), .5);
  { const d = hc().sub(wp(kai.bones.Hips)); kai.userData = { ry0: Math.atan2(d.x, d.z) }; }
  const LRY = Math.PI - kai.userData.ry0; kai.obj.rotation.set(0, LRY, 0); kai.play('lie', 0);
  let lo = 1e9; { const v = V(0, 0, 0); kai.inner.traverse(o => { if (!o.isSkinnedMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i += 5) { skinnedWorld(o, i, v); lo = Math.min(lo, v.y); } }); }
  const H0 = wp(kai.bones.Hips), HC0 = hc(), HEADZ = -1.69;
  const LPOS = V(BED.x - H0.x, BED.top + .015 - lo, HEADZ - HC0.z);
  // 腿在 lie 動作裡會不會動（決定被子要不要跟著時間重算）
  let legMove = 0; { const a = V(0, 0, 0), b = V(0, 0, 0); kai.play('lie', 0); wp(kai.bones.LeftFoot, a); const D = kai.clips.lie.duration; for (let i = 1; i < 12; i++) { kai.play('lie', D * i / 12); legMove = Math.max(legMove, wp(kai.bones.LeftFoot, b).distanceTo(a)); } }

  // 每格擺 Kai：lie 動作 → 脊椎坐起來（k 0–1）→ 頭轉向（yaw：繞身體上下軸，正＝往人物的右邊；pitch：低頭）
  const UPDIR = V(0, 1, -.16).normalize();
  function poseKai(t, k = 0, yaw = 0, pitch = 0) {
    kai.obj.position.copy(LPOS); kai.obj.rotation.set(0, LRY, 0); kai.play('lie', t);
    if (k > 0) aim(kai.bones.Spine, kai.bones.Neck, UPDIR, ease(k));
    if (yaw || pitch) { const { L, U } = bodyFrame(kai);
      for (const [b, w] of [[kai.bones.Neck, .45], [kai.bones.Head, .55]]) { if (yaw) rotW(b, U, -yaw * w); if (pitch) rotW(b, L, pitch * w); } }
  }
  // 被子：照坐起來的程度量化 8 格，腿用 lie 第 0 秒的姿勢（腿幾乎不動，見 legMove）→ 每格只由 key 決定
  const seen = new Set();
  // hug＝手抱相框（手臂抬到被子外面，量被子前先擺好手，被子才不會被手撐起來）
  function blanket(k, hug = false) { const kq = Math.round(k * 8) / 8, key = 'KPT-' + kq + (hug ? 'h' : ''); if (seen.has(key)) { room.drape(key, null, 0); return; }
    poseKai(0, kq); if (hug) hugPhoto(lerp(.07, .19, ease(kq)), -.03); const hz = wp(kai.bones.Hips).z; seen.add(key);
    room.drape(key, hug ? legProxy(kai) : posedProxy(kai), hug ? hz + lerp(.02, .1, kq) : hz - .1, { yMax: .84 }); }
  // 抱相框：相框在胸前（照片朝外），兩手握左右兩邊，掌心朝相框
  const _err = { L: 0, R: 0 };
  function hugPhoto(push = .15, lift = -.03) {
    const { L, U, F } = bodyFrame(kai), c = wp(kai.bones.Spine2).addScaledVector(F, push).addScaledVector(U, lift);
    photo.position.copy(c); photo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L, U, F)); photo.visible = true;
    const hw = photo.userData.hw + .012, fing = U.clone().multiplyScalar(.75).addScaledVector(F, .55).normalize();
    _err.L = grip(kai, 'Left', c.clone().addScaledVector(L, hw), fing, L.clone().negate(), U.clone().negate().addScaledVector(L, .7).addScaledVector(F, -.2));
    _err.R = grip(kai, 'Right', c.clone().addScaledVector(L, -hw), fing, L.clone(), U.clone().negate().addScaledVector(L, -.7).addScaledVector(F, -.2));
    net.pts.photo.p.copy(c).addScaledVector(L, -.025).addScaledVector(U, -.012).addScaledVector(F, .012);   // 照片裡 Angela（橘衣）的位置 net.pts.photo.s.position.copy(net.pts.photo.p);
  }

  // ════════ K. 教室（白天）/ classroom by day ════════
  const K = new THREE.Scene(); K.background = C('#cfe8ff');
  const cls = classroom(K); const kCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 200);
  const seat = cls.desks.find(d => d.r === 1 && d.c === 1), empty = cls.desks.find(d => d.r === 1 && d.c === 0);
  cls.desks.forEach((d, i) => { if (d === seat || d === empty) return; if (d.r === 0 && d.c < 2) { d.obj.visible = false; return; }
    for (let j = 0; j < 2; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .27), new THREE.MeshStandardMaterial({ color: ['#e0475a', '#3a7ad8', '#f2c230', '#4aa84a', '#9a6ad8'][(i + j) % 5], roughness: .8 }));
      b.position.set(d.x + .12, DESK.top + .03 + j * .031, d.z - .02); b.rotation.y = .2 * j; b.castShadow = true; K.add(b); } });
  // 桌子前面加一片擋板（從黑板那邊拍時擋住坐著的腿和裙子）/ a modesty panel on every desk front
  cls.desks.forEach(d => { if (d.obj.visible) d.obj.add(box(DESK.w - .04, .26, .015, std('#a77a4c'), 0, DESK.top - .15, -DESK.d / 2 + .02)); });
  { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#3a7ad8'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118);
    g.fillStyle = '#2a3a5a'; g.font = '800 84px "Comic Relief",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Kai', 128, 68); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.26, .13), new THREE.MeshStandardMaterial({ map: tx, roughness: .9, side: THREE.DoubleSide })); tag.position.set(empty.x, DESK.top + .085, empty.z - .05); tag.rotation.set(-.25, Math.PI, 0); K.add(tag); }
  // Angela：sit 動作坐在自己的椅子上（面向黑板 −z）。量屁股最低點對到椅面、骨盆對到椅子中央
  const ang = await loadCast(K, 'AT', ['sit']);
  const CHAIR = V(seat.x, DESK.seat + .015, seat.z + DESK.d / 2 + .3), ARY = Math.PI;
  ang.obj.position.set(0, 0, 0); ang.obj.rotation.set(0, ARY, 0); ang.play('sit', 0);
  const AH = wp(ang.bones.Hips); let butt = 1e9, foot = 1e9; { const v = V(0, 0, 0); ang.inner.traverse(o => { if (!o.isSkinnedMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i += 3) { skinnedWorld(o, i, v);
    if (Math.abs(v.x - AH.x) < .16 && Math.abs(v.z - AH.z) < .1) butt = Math.min(butt, v.y); foot = Math.min(foot, v.y); } }); }
  const APOS = V(CHAIR.x - AH.x, CHAIR.y - butt, CHAIR.z + .02 - AH.z);
  const EMPTYC = V(empty.x, .75, empty.z + DESK.d / 2 + .3);
  function poseAng(st) { ang.obj.position.copy(APOS); ang.obj.rotation.set(0, ARY, 0); ang.play('sit', st - 9.9 + .4);
    // 先低頭看桌面，10.5 起轉頭（脊椎也一起轉一點）看 Kai 的空位
    const k = ease(prog(st, 10.45, 11.15)), { L, U } = bodyFrame(ang), hd = wp(ang.bones.Head), fwd = V(Math.sin(ARY), 0, Math.cos(ARY));
    const yaw = sAng(V(0, 1, 0), fwd, EMPTYC.clone().sub(hd)) * .52 * k;
    for (const [b, w] of [[ang.bones.Spine1, .12], [ang.bones.Spine2, .18], [ang.bones.Neck, .3], [ang.bones.Head, .4]]) rotW(b, V(0, 1, 0), yaw * w);
    rotW(ang.bones.Head, L, lerp(.22, .06, k));   // 一開始低頭，轉過去時抬起一點
    faceOf(ang, st, 4, 'sad', 'sad', null); }

  const post = makePost(renderer, T, tCam);
  const fill = (L, cam, k, col = '#dfe6ff', d = 4) => { L.fill.position.copy(cam.position).add(V(0, .2, 0)); L.fill.intensity = k; L.fill.distance = d; L.fill.color.set(col); };
  const keys = [];
  if (DBG) { kai.obj.position.copy(LPOS); kai.play('lie', 0); console.warn('[s01r] lie', JSON.stringify({ lo, LPOS: LPOS.toArray().map(x => +x.toFixed(3)), hips: wp(kai.bones.Hips).toArray().map(x => +x.toFixed(3)), head: hc().toArray().map(x => +x.toFixed(3)), legMove }));
    console.warn('[s01r] sit', JSON.stringify({ AH: AH.toArray().map(x => +x.toFixed(3)), butt, foot, footAfter: foot + APOS.y, APOS: APOS.toArray().map(x => +x.toFixed(3)) })); }
  const SING = [4.0, 12.7, 20.5];

  function frame(t, st) {
    keys.length = 0; if (st >= 4 && st < 9.9) keys.push('lost'); else if (st >= 9.9 && st < 12.7) keys.push('know'); else if (st >= 12.7 && st < 20.5) keys.push('mind'); else if (st >= 20.5) keys.push('let go');
    post.set({ sat: 1, tint: '#ffffff', vig: .35, fade: 0, t: st, aperture: .0015, maxblur: .006, bloom: .6, threshold: .8, radius: .5 });

    // ───── 前奏：夜空往下飛進小鎮 / intro: descend into the town
    if (st < 4.0) {
      post.set({ scene: T, camera: tCam });
      camAt(tCam, [[0, [10, 70, 60], [0, 0, 0], 40, 'cut'], [4.0, [3.5, 6, 11], [0, 2.2, 0], 36]], st);
      post.set({ focus: tCam.position.distanceTo(PLACES.kai), aperture: .0004, maxblur: .003, bloom: .9, threshold: .55, fade: 1 - clamp(st / .8) });
      post.render(); return;
    }
    // ───── #2 教室：Angela 坐著轉頭看空位 / classroom: Angela turns to the empty seat
    if (st >= 9.9 && st < 12.7) {
      post.set({ scene: K, camera: kCam }); poseAng(st);
      const hd = wp(ang.bones.Head);
      // 從左前方看：Angela 在右、Kai 的空位在左前；她的桌子擋住腿和裙子
      camAt(kCam, [[9.9, [CHAIR.x - .6, 1.08, CHAIR.z - 2.3], [CHAIR.x - .3, .86, CHAIR.z - .2], 36, 'cut'], [12.7, [CHAIR.x - .68, 1.06, CHAIR.z - 2.18], [CHAIR.x - .38, .86, CHAIR.z - .2], 35]], st);
      post.set({ focus: kCam.position.distanceTo(hd), aperture: .002, maxblur: .007, bloom: .35, threshold: .9, sat: 1.05, tint: '#fff8ee' });
      post.render(); return;
    }
    // ───── 臥室 / bedroom
    post.set({ scene: R, camera: rCam });
    room.cal.draw(0); const bx = BED.x; room.lamp.intensity = .9; dizzy.forEach(s => s.visible = false);
    net.update(st, st >= 20.5 ? { photo: 20.9, kai: 21.6 } : {}, {});
    photo.position.copy(STAND.p); photo.rotation.set(-.12, STAND.ry, 0, 'YXZ'); photo.visible = true;
    if (st < 9.9) {   // #1 躺著望天花板（對嘴），最後轉頭看床頭櫃上的合照 / lying, staring up; turns to the photo at the end
      blanket(0);
      const look = ease(prog(st, 8.3, 9.0)), sway = .06 * Math.sin(st * .9);
      poseKai(st, 0, .4 + sway + look * .7, .05);
      faceOf(kai, st, 1, 'sad', 'sad', SING);
      camAt(rCam, [[4.0, [bx - 1.0, 2.35, -.35], [bx - .15, .6, -1.45], 40, 'cut'], [9.9, [bx - .75, 2.0, -.75], [bx - .1, .62, -1.55], 34]], st);
      fill(rL, rCam, 1.1, '#dfe6ff', 5);
      post.set({ focus: rCam.position.distanceTo(hc()), aperture: .0018 });
    } else if (st < 16.4) {   // #3a 從上往下：頭昏，頭輕輕晃；光點繞圈 / top-down: dizzy, head rolls a little, motes circle
      blanket(0);
      poseKai(st, 0, .18 + .2 * Math.sin(st * 1.7), .04 * Math.sin(st * 1.3));
      faceOf(kai, st, 1, 'sad', 'sad', SING);
      const head = hc();
      dizzy.forEach((s, i) => { s.visible = true; const a = st * 1.6 + i * Math.PI * 2 / dizzy.length, r = .2 + .03 * Math.sin(st * 3 + i);
        s.position.set(head.x + Math.cos(a) * r, head.y + .2 + .03 * Math.sin(st * 4 + i), head.z + Math.sin(a) * r); s.material.opacity = .55 + .35 * Math.sin(st * 5 + i); });
      camAt(rCam, [[12.7, [bx - .42, 2.15, -.75], [bx, .55, -1.55], 34, 'cut'], [16.4, [bx - .3, 1.98, -.95], [bx, .55, -1.62], 30]], st);
      fill(rL, rCam, 1.0, '#dfe6ff', 4);
      post.set({ focus: rCam.position.distanceTo(head), aperture: .0016 });
    } else if (st < 20.5) {   // #3b 床頭體溫計 38.5（旁邊立著合照）/ the thermometer climbs to 38.5, the photo beside it
      blanket(0); poseKai(st, 0, .3, 0); faceOf(kai, st, 1, 'sad', 'sad', null);
      const v = lerp(37.0, 38.5, easeOut(prog(st, 16.8, 18.6))); room.tScreen.draw(v);
      const th = room.thermo.position.clone();
      camAt(rCam, [[16.4, [th.x - .42, th.y + .3, th.z + .42], th.toArray(), 30, 'cut'], [20.5, [th.x - .34, th.y + .25, th.z + .34], th.toArray(), 28]], st);
      fill(rL, rCam, .25, '#fff0dc', 2); room.lamp.intensity = .35;
      post.set({ focus: rCam.position.distanceTo(th), aperture: .006, maxblur: .012, bloom: .25, threshold: .95 });
    } else {   // #4 抱著合照坐起來（20.5–21.3），抱在胸前唱第 4 句 / sits up hugging the photo
      const k = prog(st, 20.25, 21.15);
      blanket(k, true);
      poseKai(st, k, lerp(.45, .5, ease(k)), lerp(0, .14, ease(prog(st, 21.3, 21.9))));
      hugPhoto(lerp(.07, .19, ease(k)), lerp(-.05, -.005, k));
      faceOf(kai, st, 1, 'sad', 'sad', SING);
      const hd = hc(); net.pts.kai.p.set(hd.x, hd.y + .34, hd.z); net.pts.kai.s.position.copy(net.pts.kai.p);
      camAt(rCam, [[20.5, [bx - .62, 1.5, .25], [bx - .05, .8, -1.3], 38, 'cut'], [21.4, [bx - .55, 1.12, .12], [bx - .03, .9, -1.25], 36], [22.8, [bx - .48, 1.2, -.02], [bx - .02, .9, -1.22], 34]], st);
      fill(rL, rCam, 1.2, '#e6ebff', 3);
      post.set({ focus: rCam.position.distanceTo(hd), aperture: .0024 });
      if (DBG) window.S01R_ERR = { ..._err, t: st };
    }
    post.render();
  }
  function overlay(c, t, st) {
    if (st > 4.2) return; const a = clamp((st - .6) / .7) * (1 - clamp((st - 3.4) / .6));
    if (a <= 0) return; c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = 'rgba(255,214,120,.9)'; c.shadowBlur = 40; c.fillStyle = '#fff4d8'; c.font = '800 150px "Comic Relief",sans-serif'; c.fillText('Alone', 960, 420);
    c.shadowBlur = 0; c.font = '400 46px "Comic Relief",sans-serif'; c.fillStyle = 'rgba(255,244,216,.85)'; c.fillText((SONG.cues[9] || [])[2] || '', 960, 540)   /* 副標＝第 10 句歌詞，從 song-data.js（不入庫）讀 */; c.restore();
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay };
}
