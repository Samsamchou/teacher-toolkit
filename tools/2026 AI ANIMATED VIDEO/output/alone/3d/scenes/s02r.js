// s02r — s02 的骨架人物版：Kai（KPT）坐在床上抱合照、看手機（眨一下眼從難過變開心）、轉頭看窗外光點；Angela（AT）拿著自己畫的卡片；
//   Mandy（MT）、Luke（LT）揮手唱歌；同學在 Kai 家門外揮手、Angela 舉卡片；天亮 Kai（KT＋程式書包）從家門走出來揮手。佈景、鏡頭、字幕、光點沿用 s02。
// s02 — Chorus 1（全曲 22.8–46.5 s；本地秒 t＝全曲秒 − 22.8）同學傳訊息、畫卡片 → 連線
//   #5  22.8 → Kai 坐在床上抱著合照睡不著，望向窗戶｜24.8 Angela 在家檯燈下雙手拿著她畫的卡片
//   #6  26.8 → Kai 的手機亮了（右手拿手機、左手放腿上），訊息泡泡：Angela 的卡片 → 眨眼變開心
//   #7  28.7（副歌第 1 次） → Kai 笑著唱 → 空拍：兩顆光點連起來（2 人）★ alone 大圖卡
//   #8  31.1（副歌第 2 次） → Mandy、Luke 揮手一起唱，頭上亮起光點 → 空拍 4 顆光點（4 人）
//   #9  33.7 → 分割畫面：左＝白天的教室（Angela 拿卡片、Luke 揮手）、右＝夜晚的房間（Kai 看手機笑）
//   #10 36.7 → 空拍拉高
//   #11 38.56（副歌第 3 次） → 同學站在 Kai 家門外：Angela 舉起卡片，Mandy、Luke 朝窗戶揮手，一起唱 → 房間裡 Kai 轉頭看窗外三顆光點，笑著唱（5 人）
//   #12 41.1（副歌第 4 次） → 月曆五天打勾 → 天亮：Kai 從家門走出來，停在門階轉身揮手唱；同學在門外揮手 → 天亮的空拍（6）→ 淡出
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, camAt, lightRig, W, H } from '../engine/world.js';
import { kaiRoom, classroom, town, lightNet, box, glowTex, BED, PLACES, DESK } from './sets.js';
import { loadCast, armIK, orientHand, palmPos, mouthAt, aim, posedProxy, skinnedWorld } from '../engine/rig.js';

const S0 = 22.8, DUR = 23.7;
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

// Angela 畫的卡片（太陽＋愛心＋Get well soon!）/ Angela's card
function cardTex() { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const c = cv.getContext('2d');
  c.fillStyle = '#fff7df'; c.fillRect(0, 0, 320, 240); c.strokeStyle = '#e3a8b8'; c.lineWidth = 10; c.strokeRect(5, 5, 310, 230);
  c.fillStyle = '#f2c230'; c.beginPath(); c.arc(70, 70, 26, 0, 7); c.fill(); c.strokeStyle = '#f2c230'; c.lineWidth = 6; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(70 + Math.cos(a) * 34, 70 + Math.sin(a) * 34); c.lineTo(70 + Math.cos(a) * 46, 70 + Math.sin(a) * 46); c.stroke(); }
  const hx = 238, hy = 80, s = 74; c.fillStyle = '#e0475a'; c.beginPath(); c.moveTo(hx, hy + s * .3); c.bezierCurveTo(hx - s * .6, hy - s * .2, hx - s * .4, hy - s * .75, hx, hy - s * .38); c.bezierCurveTo(hx + s * .4, hy - s * .75, hx + s * .6, hy - s * .2, hx, hy + s * .3); c.fill();
  c.fillStyle = '#3a2a3a'; c.font = '800 42px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Get well', 160, 160); c.fillText('soon!', 160, 204);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function cardProp() { const g = new THREE.Group(), W2 = .24, H2 = .18;
  g.add(box(W2, H2, .006, std('#f0c8d4'), 0, 0, -.004)); const pic = new THREE.Mesh(new THREE.PlaneGeometry(W2 - .01, H2 - .01), new THREE.MeshStandardMaterial({ map: cardTex(), roughness: .8 })); pic.position.z = .0005; g.add(pic);
  g.userData.hw = W2 / 2; return g; }
// 手機（螢幕會亮）/ a phone with a glowing screen
function phoneProp() { const g = new THREE.Group(); g.add(box(.066, .13, .009, std('#2a2f3a', { roughness: .4 }), 0, 0, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.058, .118), new THREE.MeshBasicMaterial({ color: '#8fb4e0' })); scr.position.z = .0052; g.add(scr); return g; }
// 走路動作本身的速度（公尺／秒）：照這個速度往前移動，腳才不會滑（同 s03r）
function walkSpeed(ch) { let mn = 1e9, mx = -1e9; const v = V(0, 0, 0); ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0);
  for (let i = 0; i < 24; i++) { ch.play('walk', ch.clips.walk.duration * i / 24); ch.bones.LeftFoot.getWorldPosition(v); mn = Math.min(mn, v.z); mx = Math.max(mx, v.z); } return 2 * (mx - mn) / ch.clips.walk.duration; }
// 同一個骨架人物在不同場景輪流用（換父節點，不用重載）/ one rigged character shared across scenes
const use = (o, sc) => { if (o.parent !== sc) sc.add(o); o.visible = true; };

export async function setup({ renderer }) {
  // ════════ R. Kai 的臥室 / bedroom ════════
  const R = new THREE.Scene(); R.background = C('#141a33');
  const room = kaiRoom(R); const rL = lightRig(R);
  rL.key.color.set('#9fb6ff'); rL.key.intensity = 1.5; rL.key.position.set(-.5, 4.5, -7); rL.key.target.position.set(1.4, .4, -.8);
  rL.hemi.color.set('#8a9ad0'); rL.hemi.groundColor.set('#3a3040'); rL.hemi.intensity = .75; rL.rim.intensity = 0;
  const rCam = new THREE.PerspectiveCamera(36, 16 / 9, .02, 300);
  const bx = BED.x;
  const kai = await loadCast(R, 'KPT', ['lie']);
  const photo = photoFrame(); R.add(photo); const STAND = { p: V(1.3, .6, -1.83), ry: -.55 };
  const phone = phoneProp(); R.add(phone);
  const phoneL = new THREE.PointLight('#bfe0ff', 0, 1.2, 2);   // 很近臉，強度要很小，臉才不會白掉 R.add(phoneL);
  const net = lightNet(R, { size: .22, width: .008 });
  net.point('kai', V(bx, 1.5, -1.42)); net.point('win', V(-.4, 2.3, -9)); net.line('kai', 'win');
  [['wa', -.75], ['wb', -.4], ['wc', -.05]].forEach(([id, x]) => { net.point(id, V(x, 1.35, -2.6), '#ffd27a'); net.line('kai', id); });
  // 躺姿量測（同 s01r）→ 坐起來＝lie＋脊椎轉直（和 s01r 結尾同一個姿勢）
  kai.obj.position.set(0, 0, 0); kai.obj.rotation.set(0, 0, 0); kai.play('lie', 0);
  const hc = () => wp(kai.bones.Head).lerp(wp(kai.bones.HeadTop_End), .5);
  const ry0 = (() => { const d = hc().sub(wp(kai.bones.Hips)); return Math.atan2(d.x, d.z); })();
  const LRY = Math.PI - ry0; kai.obj.rotation.set(0, LRY, 0); kai.play('lie', 0);
  let lo = 1e9; { const v = V(0, 0, 0); kai.inner.traverse(o => { if (!o.isSkinnedMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i += 5) { skinnedWorld(o, i, v); lo = Math.min(lo, v.y); } }); }
  const H0 = wp(kai.bones.Hips), HC0 = hc(); const LPOS = V(bx - H0.x, BED.top + .015 - lo, -1.69 - HC0.z);
  const UPDIR = V(0, 1, -.16).normalize();
  function poseKai(t, yaw = 0, pitch = 0) {
    kai.obj.visible = true; kai.obj.position.copy(LPOS); kai.obj.rotation.set(0, LRY, 0); kai.play('lie', t);
    aim(kai.bones.Spine, kai.bones.Neck, UPDIR, 1);
    if (yaw || pitch) { const { L, U } = bodyFrame(kai); for (const [b, w] of [[kai.bones.Neck, .45], [kai.bones.Head, .55]]) { if (yaw) rotW(b, U, -yaw * w); if (pitch) rotW(b, L, pitch * w); } }
  }
  const hd = () => { const p = hc(); net.pts.kai.p.set(p.x, p.y + .34, p.z); net.pts.kai.s.position.copy(net.pts.kai.p); return p; };
  let sitDone = false;
  function blanketSit() { if (sitDone) { room.drape('KPT-sit', null, 0); return; } poseKai(0); sitDone = true; room.drape('KPT-sit', legProxy(kai), wp(kai.bones.Hips).z + .1, { yMax: .84 }); }
  // 兩手握住一個道具（相框、卡片）的左右兩邊，道具在胸前、正面朝外
  function holdFront(ch, prop, push, lift) {
    const { L, U, F } = bodyFrame(ch), c = wp(ch.bones.Spine2).addScaledVector(F, push).addScaledVector(U, lift);
    prop.position.copy(c); prop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L, U, F)); prop.visible = true;
    const hw = prop.userData.hw + .012, fing = U.clone().multiplyScalar(.75).addScaledVector(F, .55).normalize();
    const eL = grip(ch, 'Left', c.clone().addScaledVector(L, hw), fing, L.clone().negate(), U.clone().negate().addScaledVector(L, .7).addScaledVector(F, -.2));
    const eR = grip(ch, 'Right', c.clone().addScaledVector(L, -hw), fing, L.clone(), U.clone().negate().addScaledVector(L, -.7).addScaledVector(F, -.2));
    return { c, L, U, F, err: Math.max(eL, eR) };
  }
  // 左手拿手機（螢幕朝臉；鏡頭都在 Kai 的右前方，左手的手機才不會擋臉）、右手放在腿上 / phone in the left hand so it never covers his face; right hand on his lap
  function holdPhone() { const { L, U, F } = bodyFrame(kai), h = hc(), P = wp(kai.bones.Spine2).addScaledVector(F, .24).addScaledVector(U, .0).addScaledVector(L, .05);
    const n = h.clone().sub(P).normalize(), up = U.clone().addScaledVector(n, -U.dot(n)).normalize();
    phone.position.copy(P); phone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(n), up, n)); phone.visible = true;
    const e = grip(kai, 'Left', P.clone().addScaledVector(n, -.016), up, n, U.clone().negate().addScaledVector(L, .8));
    const lap = wp(kai.bones.Hips).addScaledVector(F, .27).addScaledVector(L, -.08).addScaledVector(U, .08);
    grip(kai, 'Right', lap, F.clone().addScaledVector(L, .3).normalize(), U.clone().negate(), U.clone().negate().addScaledVector(L, -.8).addScaledVector(F, -.3));
    phoneL.position.copy(P).addScaledVector(n, .12); return { P, n, err: e }; }
  function kaiFace(st, mood, lines = null, sw = null) {   // sw＝這個時間從難過變開心（切換那一下閉眼）
    let m = mood; if (sw !== null) { m = st < sw ? 'sad' : 'happy'; if (Math.abs(st - sw) < .07) { kai.face.set('blink', m); return; } }
    faceOf(kai, st, 1, m, m, lines); }

  // ════════ A. Angela 的書桌角落 / Angela's desk corner ════════
  const A = new THREE.Scene(); A.background = C('#2a2238');
  { const wl = std('#c9a58a'); A.add(box(6, 3, .1, wl, 0, 1.5, -1.2), box(.1, 3, 6, wl, -2.2, 1.5, 1.2)); const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), std('#8a6a56')); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; A.add(fl);
    const wd = std('#9a7452'); A.add(box(1.3, .05, .6, wd, .95, .72, -.8), box(.05, .72, .55, wd, .35, .36, -.8), box(.05, .72, .55, wd, 1.55, .36, -.8));
    ['#e0475a', '#f2c230', '#3a7ad8', '#4aa84a'].forEach((c, i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .16, 8), std(c)); p.rotation.set(Math.PI / 2, 0, .4 + i * .35); p.position.set(.75 + i * .07, .76, -.72 + i * .03); A.add(p); });
    A.add(box(.3, .004, .22, std('#fffdf6'), 1.15, .748, -.78));
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(.07, .12, .14, 16, 1, true), std('#ffe9c0', { side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: 1.3 })); sh.position.set(1.42, 1.08, -.95); A.add(sh); A.add(box(.02, .28, .02, std('#444'), 1.42, .88, -.95));
    const lp = new THREE.PointLight('#ffc98a', 2.2, 5, 2); lp.position.set(1.3, 1.05, -.7); lp.castShadow = true; A.add(lp);
    [['#ffd9d9', -.9], ['#d9ecff', -.35], ['#e3ffd9', .2]].forEach(([c, x], i) => A.add(box(.36, .28, .01, std(c), x, 1.75 + (i % 2) * .08, -1.14)));
    A.add(new THREE.HemisphereLight('#8a84b8', '#3a2a30', .8)); }
  const aL = { fill: new THREE.PointLight('#ffe8d0', 0, 4, 2) }; A.add(aL.fill);
  const aCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 100);
  const netA = lightNet(A, { size: .24 }); netA.point('ang', V(-.1, 1.83, -.3), '#ffb070');

  // ════════ K. 教室（白天；分割畫面左半）/ classroom for the split screen ════════
  const K = new THREE.Scene(); K.background = C('#cfe8ff');
  const cls = classroom(K); const kCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 200);
  cls.desks.forEach(d => { if (d.r === 0) d.obj.visible = false; });
  { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.strokeStyle = '#5a4636'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillStyle = '#5a4636'; g.beginPath(); g.arc(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95, 6, 0, 7); g.fill(); }
    g.lineCap = 'round'; g.lineWidth = 12; const ha = 10 / 12 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(ha) * 55, 128 + Math.sin(ha) * 55); g.stroke();
    g.strokeStyle = '#c8352e'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 43); g.stroke(); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.CircleGeometry(.24, 40), new THREE.MeshStandardMaterial({ map: tx, transparent: true })); m.position.set(-1.9, 2.3, -4.42); K.add(m); }

  // ════════ T. 夜晚小鎮 / the night town ════════
  const T = new THREE.Scene(); T.background = C('#0e1430'); T.fog = new THREE.Fog('#121a3a', 60, 240);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 900);
  const big = lightNet(T, { size: 5.5, width: .13 }); const UP = V(0, 6.2, 0);
  for (const [id, p] of Object.entries(PLACES)) big.point(id, p.clone().add(id === 'school' ? V(0, 11, 0) : UP), id === 'kai' ? '#9fd0ff' : '#ffe08a');
  [['kai', 'angela'], ['kai', 'mandy'], ['kai', 'luke'], ['angela', 'luke'], ['angela', 'mandy'], ['kai', 'mate5'], ['mandy', 'mate5'], ['kai', 'school'], ['mandy', 'school'], ['angela', 'school'], ['luke', 'mate5']].forEach(([a, b]) => big.line(a, b));
  const KH = tw.houses.kai, kw = KH.userData.wins[0]; kw.material.color.set('#ffd890'); kw.material.emissive.set('#ffc870'); kw.userData.on = true;
  KH.add(box(1.02, 2.1, .02, std('#2a2030'), 0, 1.05, 2.012));
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2.0), new THREE.MeshBasicMaterial({ color: '#e8c69c' })); hall.position.set(0, 1.0, 2.026); hall.visible = false; KH.add(hall);
  const doorG = new THREE.Group(); doorG.position.set(-.45, 0, 2.045); KH.add(doorG); doorG.add(box(.9, 2.0, .05, std('#5a3d2e'), .45, 1.0, 0), box(.05, .05, .06, std('#e0c060', { metalness: .6, roughness: .3 }), .8, 1.0, .04));
  KH.add(box(1.5, .12, .7, std('#8a8490'), 0, .06, 2.37));
  const STEP = .12, WINP = V(-1, 1.76, 2.07);
  const glow = (h, k) => h.userData.wins.forEach(m => { if (m.userData.on) m.material.emissiveIntensity = k; });
  // Kai 家的亮窗在門口鏡頭裡太搶眼 → 那兩個鏡頭把窗玻璃顏色也壓暗（老師退件：背景窗戶不要太亮）
  const KWC = KH.userData.wins.map(m => m.material.color.clone()), dimKH = k => KH.userData.wins.forEach((m, i) => m.material.color.copy(KWC[i]).multiplyScalar(k));
  const warm = new THREE.PointLight('#ffd9a8', 0, 9, 1.6); T.add(warm); const warm2 = new THREE.PointLight('#cfe0ff', 0, 9, 1.6); T.add(warm2);
  const heads = lightNet(T, { size: .5, width: .015 }); ['hA', 'hM', 'hL'].forEach(id => heads.point(id, V(0, 0, 0)));
  heads.point('up', V(0, 5.5, 0), '#9fd0ff'); ['hA', 'hM', 'hL'].forEach(id => heads.line(id, 'up'));
  const setUp = p => { heads.pts.up.p.copy(p); heads.pts.up.s.position.copy(p); };

  // ── 骨架同學（三個場景共用）＋上學的 Kai ──
  const ang = await loadCast(A, 'AT', ['idle', 'wave']), man = await loadCast(T, 'MT', ['idle', 'wave']), luk = await loadCast(T, 'LT', ['idle', 'wave']);
  const kt = await loadCast(T, 'KT', ['walk', 'wave']); const KV = walkSpeed(kt);
  const card = cardProp(); A.add(card);
  const SEED = new Map([[ang, 4], [man, 2], [luk, 3], [kt, 1]]);
  // 站位＋動作＋臉（預設開心；lines＝要對嘴的句子）
  function act(ch, sc, x, z, ry, anim, t, st, { y = 0, lines = null, mix = null, mood = 'happy' } = {}) {
    use(ch.obj, sc); ch.obj.position.set(x, y, z); ch.obj.rotation.set(0, ry, 0); ch.play(anim, t, { mix }); faceOf(ch, st, SEED.get(ch), mood, mood, lines); }
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  // 書包（KT 模型沒有書包，用程式做，每格貼在背上）/ a code-built school bag riding on Kai's back
  const bag = new THREE.Group(); { const nv = std('#2f4f9e', { roughness: .7 }); bag.add(box(.27, .3, .12, nv, 0, 0, 0), box(.25, .13, .03, std('#3d63b8', { roughness: .7 }), 0, -.05, -.07), box(.27, .05, .13, std('#26407e'), 0, .155, -.005));
    for (const s of [-1, 1]) bag.add(box(.035, .018, .2, std('#26407e'), s * .085, .21, .07)); } T.add(bag);
  function bagOn(ch) { const { L, U, F } = bodyFrame(ch); bag.position.copy(wp(ch.bones.Spine1)).addScaledVector(F, -.15).addScaledVector(U, .02); bag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L, U, F)); bag.visible = true; }

  const post = makePost(renderer, T, tCam);
  const stash = document.createElement('canvas'); stash.width = 960; stash.height = 1080; const sctx = stash.getContext('2d'); let split = false;
  const fillR = (k, col = '#dfe6ff', d = 4) => { rL.fill.position.copy(rCam.position).add(V(0, .2, 0)); rL.fill.intensity = k; rL.fill.distance = d; rL.fill.color.set(col); };
  const keys = []; let bubble = null;
  const NIGHT = { bg: '#0e1430', fog: '#121a3a' };
  const ON = { kai: 0, angela: 30.3, mandy: 31.7, luke: 32.0, mate5: 40.2, school: 44.9 };
  const GROW = { 'kai-angela': [29.4, 30.3], 'kai-mandy': [32.4, 33.1], 'kai-luke': [32.5, 33.2], 'angela-luke': [32.8, 33.5], 'angela-mandy': [36.9, 37.8],
    'kai-mate5': [40.2, 41.0], 'mandy-mate5': [44.3, 44.9], 'kai-school': [44.4, 45.0], 'mandy-school': [44.6, 45.2], 'angela-school': [44.7, 45.3], 'luke-mate5': [44.9, 45.5] };
  const SING = [28.7, 31.1, 38.56, 41.1];

  function roomBase(st) { post.set({ scene: R, camera: rCam }); room.cal.draw(0); room.lamp.intensity = .9; phoneL.intensity = 0; room.clk.draw(11.5 + (st - 22.8) * .45);
    photo.position.copy(STAND.p); photo.rotation.set(-.12, STAND.ry, 0, 'YXZ'); photo.visible = true; phone.visible = false; blanketSit(); }
  function aerial(st, keysCam, dawn = 0) {
    post.set({ scene: T, camera: tCam }); warm.intensity = 0; warm2.intensity = 0;
    heads.update(st, {}, {}); big.update(st, ON, GROW);
    const bg = C(NIGHT.bg).lerp(C('#f2a78a'), dawn * .75), fg = C(NIGHT.fog).lerp(C('#e8a890'), dawn * .7); T.background = bg; T.fog.color.copy(fg);
    tw.hemi.intensity = 1.5 + 1.6 * dawn; tw.moonL.color.set(dawn > .1 ? '#ffd9b0' : '#9fb4ff'); tw.moonL.intensity = 1.8 + 1.2 * dawn;
    const look = camAt(tCam, keysCam, st);
    post.set({ focus: tCam.position.distanceTo(look), aperture: .0002, maxblur: .002, bloom: .95 - .35 * dawn, threshold: .5 + .25 * dawn, radius: .6 });
  }
  const headDot = (id, ch) => { const p = wp(ch.bones.HeadTop_End).add(V(0, .22, 0)); heads.pts[id].p.copy(p); heads.pts[id].s.position.copy(p); };
  const _dbg = {};

  function frame(t, st) {
    keys.length = 0; bubble = null; split = false; glow(tw.houses.mandy, 1.4); glow(KH, 1.4); dimKH(1); doorG.rotation.y = 0; hall.visible = false; ['hA', 'hM', 'hL'].forEach(id => heads.pts[id].base = .5);
    for (const ch of [ang, man, luk, kt]) ch.obj.visible = false; kai.obj.visible = false; card.visible = false; bag.visible = false; phone.visible = false;
    if (st < 26.8) keys.push('night', 'forever'); else if (st < 28.7) keys.push('together'); else if (st < 31.1) keys.push('alone');
    else if (st >= 33.7 && st < 36.6) keys.push('anywhere', 'whenever'); else if (st >= 36.6 && st < 38.56) keys.push('apart');
    post.set({ sat: 1, tint: '#ffffff', vig: .35, fade: st > 45.6 ? clamp((st - 45.6) / .8) : 0, fadeCol: '#0a0d1e', t: st, aperture: .0015, maxblur: .006, bloom: .6, threshold: .8, radius: .5 });

    if (st < 24.8) {   // ── #5a 睡不著：坐在床上抱著合照，望向窗戶 / awake, hugging the photo, gazing toward the window
      roomBase(st); net.update(st, { kai: 0 }, {}); room.moon.position.set(7.6, 4.9, -30); room.moonDisc.position.set(7.6, 4.9, -29.9);
      const k = ease(prog(st, 22.9, 23.9)); poseKai(st, lerp(.5, .75, k), lerp(.14, -.1, k));
      _dbg.photo = holdFront(kai, photo, .19, -.005).err; kaiFace(st, 'sad'); const h = hd();
      camAt(rCam, [[22.8, [-1.5, 1.35, 1.25], [.45, 1.15, -1.6], 40, 'cut'], [24.8, [-1.35, 1.32, 1.05], [.5, 1.15, -1.6], 38]], st);
      fillR(1.5, '#dfe6ff', 7); post.set({ focus: rCam.position.distanceTo(h), aperture: .0012 });
    } else if (st < 26.8) {   // ── #5b Angela 在家，雙手拿著她畫的卡片（開心）/ Angela at home with the card she drew
      post.set({ scene: A, camera: aCam });
      act(ang, A, -.1, -.3, .25, 'idle', st - 24.8 + .3, st); use(card, A);
      _dbg.card = holdFront(ang, card, .2, lerp(-.06, .0, ease(prog(st, 25.3, 26.0)))).err;
      netA.update(st, { ang: 25.3 }, {}); netA.pts.ang.p.copy(wp(ang.bones.HeadTop_End)).add(V(0, .25, 0)); netA.pts.ang.s.position.copy(netA.pts.ang.p);
      camAt(aCam, [[24.8, [-.55, 1.2, 2.35], [.25, 1.02, -.3], 34, 'cut'], [26.8, [-.5, 1.18, 2.15], [.25, 1.02, -.3], 32]], st);
      aL.fill.position.copy(aCam.position); aL.fill.intensity = 5; aL.fill.distance = 7;
      post.set({ focus: aCam.position.distanceTo(V(-.1, 1.1, -.3)), aperture: .002, bloom: .55, threshold: .82, tint: '#fff4e6' });
    } else if (st < 29.4) {   // ── #6＋#7 前半：手機亮了 → 眨一下眼變開心；第一條線往窗外飛 / the phone lights up, he blinks and smiles
      roomBase(st); phoneL.intensity = .035 * clamp((st - 26.8) / .3);
      const pk = ease(prog(st, 26.8, 27.15)); poseKai(st, lerp(.2, .06, pk), lerp(.1, .3, pk));
      const ph = holdPhone(); _dbg.phone = ph.err; kaiFace(st, 'happy', st >= 28.7 ? SING : null, 27.1);
      net.update(st, { kai: 0 }, { 'kai-win': [27.9, 29.3] }); const h = hd();
      if (st < 28.7) { camAt(rCam, [[26.8, [bx - .42, 1.3, .12], [bx + .02, 1.02, -1.2], 36, 'cut'], [28.7, [bx - .36, 1.28, -.02], [bx + .02, 1.04, -1.2], 33]], st);   // 從床尾偏右看：手機在胸前偏左，臉不被擋
        const p = ph.P.clone().addScaledVector(ph.n, .02).add(V(0, .08, 0)).project(rCam); bubble = { x: 660, y: (1 - p.y) / 2 * H,   // 泡泡固定在畫面左邊，不蓋到臉
                  k: clamp((st - 27.05) / .35), out: clamp((28.7 - st) / .2) }; fillR(.8, '#e6ebff', 3);
        post.set({ focus: rCam.position.distanceTo(h), aperture: .0022 });
      } else { camAt(rCam, [[28.7, [-.5, 1.45, 1.7], [1.15, 1.25, -1.7], 42, 'cut'], [29.4, [-.4, 1.45, 1.5], [1.1, 1.3, -1.7], 41]], st); fillR(1.3, '#dfe6ff', 7);
        post.set({ focus: rCam.position.distanceTo(h), aperture: .001 }); }
    } else if (st < 31.1) {   // ── #7 後半：空拍，兩顆光點連起來（2 人）/ aerial: two dots joined
      aerial(st, [[29.4, [3, 20, 24], [8.5, 11.5, -5], 42, 'cut'], [31.1, [4, 23, 27], [8.5, 11, -5], 42]]);
    } else if (st < 32.4) {   // ── #8a Mandy、Luke 在 Mandy 家門前揮手、一起唱 / Mandy and Luke wave and sing
      post.set({ scene: T, camera: tCam }); big.update(st, ON, GROW);
      const B = PLACES.mandy;
      act(man, T, B.x - .55, B.z + 3.4, .12, 'wave', st - 31.1 + .15, st, { lines: SING }); act(luk, T, B.x + .6, B.z + 3.5, -.12, 'wave', st - 31.1 + .55, st, { lines: SING });
      headDot('hM', man); headDot('hL', luk); heads.update(st, { hM: 31.45, hL: 31.75 }, {});
      glow(tw.houses.mandy, .22);
      warm.position.set(B.x, 1.6, B.z + 6.2); warm.intensity = 7; warm2.position.set(B.x - 2.5, 2.5, B.z + 4.5); warm2.intensity = 2.5;
      T.background = C(NIGHT.bg); T.fog.color.set(NIGHT.fog); tw.hemi.intensity = 1.5; tw.moonL.intensity = 1.8; tw.moonL.color.set('#9fb4ff');
      camAt(tCam, [[31.1, [B.x + .45, 1.25, B.z + 7.0], [B.x + .05, 1.2, B.z + 3.4], 34, 'cut'], [32.4, [B.x + .4, 1.25, B.z + 6.7], [B.x + .05, 1.22, B.z + 3.4], 33]], st);
      post.set({ focus: tCam.position.distanceTo(V(B.x, 1.2, B.z + 3.4)), aperture: .0018, maxblur: .006, bloom: .4, threshold: .92 });
    } else if (st < 33.7) {   // ── #8b 空拍：4 顆光點（4 人）/ aerial: four dots
      aerial(st, [[32.4, [0, 34, 40], [0, 5, -1], 42, 'cut'], [33.7, [0, 37, 43], [0, 5, -1], 42]]);
    } else if (st < 36.6) {   // ── #9 分割畫面：左＝白天教室（Angela 拿卡片、Luke 揮手）、右＝夜晚房間（Kai 看手機笑）
      post.set({ scene: K, camera: kCam, sat: 1.05, tint: '#fff8ee', bloom: .35, threshold: .9 });
      const d = cls.desks.find(d => d.r === 1 && d.c === 1), ch = V(d.x, 0, d.z);
      act(ang, K, ch.x - .05, ch.z - .75, Math.PI + .1, 'idle', st - 33.7 + .3, st); use(card, K); holdFront(ang, card, .2, -.02);
      act(man, K, ch.x - .85, ch.z - .5, Math.PI - .15, 'idle', st - 33.7 + 1.1, st); act(luk, K, ch.x + .78, ch.z - .45, Math.PI + .25, 'wave', st - 33.7 + .4, st);
      camAt(kCam, [[33.7, [ch.x - .1, 1.3, ch.z - 4.3], [ch.x - .05, 1.05, ch.z - .6], 34, 'cut'], [36.6, [ch.x - .1, 1.3, ch.z - 4.0], [ch.x - .05, 1.05, ch.z - .6], 34]], st);
      kCam.clearViewOffset(); kCam.updateProjectionMatrix();
      post.set({ focus: kCam.position.distanceTo(V(ch.x, 1.1, ch.z - .6)), aperture: .0012 }); post.render(); sctx.drawImage(renderer.domElement, 480, 0, 960, 1080, 0, 0, 960, 1080); split = true;
      for (const c of [ang, man, luk]) c.obj.visible = false; card.visible = false;
      roomBase(st); room.clk.draw(10); poseKai(st, .25, .3); holdPhone(); kaiFace(st, 'happy'); phoneL.intensity = .035;
      net.update(st, { kai: 0 }, { 'kai-win': [0, .1] }); const h = hd();
      camAt(rCam, [[33.7, [bx - 1.0, 1.15, .15], [bx - .05, 1.02, -1.4], 36, 'cut'], [36.6, [bx - .92, 1.13, .0], [bx - .05, 1.03, -1.4], 35]], st);
      rCam.setViewOffset(W, H, -480, 0, W, H); rCam.updateProjectionMatrix(); fillR(.8, '#e6ebff', 3);
      post.set({ sat: 1, tint: '#ffffff', bloom: .6, threshold: .8, focus: rCam.position.distanceTo(h), aperture: .0018 });
    } else if (st < 38.56) {  // ── #10 空拍拉高：離得很遠，線沒有斷 / pull up: far apart, the lines hold
      aerial(st, [[36.6, [0, 40, 46], [0, 3, -3], 42, 'cut'], [38.56, [0, 72, 70], [0, 0, -5], 42]]);
    } else if (st < 40.0) {   // ── #11a 同學在 Kai 家門外：Angela 舉起卡片，Mandy、Luke 朝亮著的窗戶揮手，一起唱 / Angela holds up the card, the others wave
      post.set({ scene: T, camera: tCam }); big.update(st, {}, {}); glow(KH, .12); dimKH(.45);
      const up = ease(prog(st, 38.6, 39.1));
      act(ang, T, .45, 2.95, face(.45, 2.95, WINP.x, WINP.z), 'idle', st - 38.56 + .3, st, { lines: SING }); use(card, T); holdFront(ang, card, lerp(.2, .28, up), lerp(-.02, .02, up));
      act(man, T, .0, 3.75, face(0, 3.75, WINP.x, WINP.z), 'wave', st - 38.56 + .2, st, { lines: SING }); act(luk, T, .8, 4.5, face(.8, 4.5, WINP.x, WINP.z), 'wave', st - 38.56 + .6, st, { lines: SING });
      ['hA', 'hM', 'hL'].forEach(id => heads.pts[id].base = .3); headDot('hA', ang); headDot('hM', man); headDot('hL', luk); setUp(WINP);   // 頭上的光點小一點，不蓋臉
      heads.update(st, { hA: 0, hM: 0, hL: 0, up: 0 }, { 'hA-up': [38.9, 39.6], 'hM-up': [39.0, 39.7], 'hL-up': [39.1, 39.8] });
      warm.position.set(-1.6, 2.5, 4.8); warm.intensity = 5; warm2.position.set(-2.6, 2.0, 4.6); warm2.intensity = 3;
      T.background = C(NIGHT.bg); T.fog.color.set(NIGHT.fog); tw.hemi.intensity = 1.5; tw.moonL.intensity = 1.8; tw.moonL.color.set('#9fb4ff');
      camAt(tCam, [[38.56, [-3.5, 1.5, 4.2], [.0, 1.4, 2.75], 42, 'cut'], [40.0, [-3.35, 1.5, 4.1], [.0, 1.42, 2.75], 41]], st);
      post.set({ focus: tCam.position.distanceTo(V(.3, 1.2, 3.6)), aperture: .0012, maxblur: .005, bloom: .5, threshold: .85 });
    } else if (st < 41.1) {   // ── #11b 房間裡：Kai 轉頭看窗外三顆光點，笑著唱（5 人）/ Kai turns to the three dots at the window and sings
      roomBase(st); phoneL.intensity = .035; room.porch.intensity = 3;
      const k = ease(prog(st, 40.05, 40.55)); poseKai(st, lerp(.25, .95, k), lerp(.3, -.05, k)); holdPhone(); kaiFace(st, 'happy', SING);
      net.update(st, { kai: 0, wa: 0, wb: 0, wc: 0 }, { 'kai-wa': [40.0, 40.6], 'kai-wb': [40.05, 40.7], 'kai-wc': [40.1, 40.8] }); const h = hd();
      camAt(rCam, [[40.0, [.2, 1.45, 1.7], [.75, 1.2, -1.8], 42, 'cut'], [41.1, [.3, 1.43, 1.5], [.75, 1.2, -1.8], 41]], st); fillR(1.3, '#e6ebff', 7);
      post.set({ focus: rCam.position.distanceTo(h), aperture: .001 });
    } else if (st < 42.5) {   // ── #12a 月曆：五天一格一格打勾（Kai 不在床上）/ the calendar: five days ticked off
      post.set({ scene: R, camera: rCam }); room.lamp.intensity = .9; phoneL.intensity = 0; room.clk.draw(11.5 + (st - 22.8) * .45); room.drape('flat', null, -1.25);
      photo.position.copy(STAND.p); photo.rotation.set(-.12, STAND.ry, 0, 'YXZ'); photo.visible = true;
      net.update(st, {}, {}); room.cal.draw(clamp((st - 41.2) / 1.1) * 5); room.porch.intensity = 0;
      camAt(rCam, [[41.1, [.55, 1.5, -.75], [.82, 1.5, -1.935], 30, 'cut'], [42.5, [.6, 1.5, -.9], [.82, 1.5, -1.935], 29]], st); fillR(1.6, '#fff4e0', 3);
      post.set({ focus: rCam.position.distanceTo(V(.82, 1.5, -1.935)), aperture: .001, bloom: .35, threshold: .9 });
    } else if (st < 44.3) {   // ── #12b 天亮：Kai（上學服、書包）從家門走出來，停在門階轉身揮手、唱；同學在門外揮手 / Kai walks out of his door and waves
      post.set({ scene: T, camera: tCam }); big.update(st, {}, {}); glow(KH, .1); dimKH(.5); doorG.rotation.y = -1.75; hall.visible = true;
      const dawn = .6 + .2 * prog(st, 42.5, 44.3);
      const WS = 42.5, WE = 43.35, z0 = 2.45 - KV * (WE - WS), tr = ease(prog(st, WE, WE + .3)), wv = ease(prog(st, WE + .1, WE + .45));
      act(kt, T, 0, z0 + KV * (Math.min(st, WE) - WS), lerp(0, .5, tr), 'walk', st - WS, st, { y: STEP, lines: SING, mix: wv > 0 ? { name: 'wave', t: st - WE - .1, w: wv } : null }); bagOn(kt);
      _dbg.walk = { KV, z0 };
      act(ang, T, 1.35, 3.95, face(1.35, 3.95, 0, 2.4), 'wave', st - 42.5 + .3, st); act(man, T, 2.55, 3.05, face(2.55, 3.05, 0, 2.4), 'wave', st - 42.5 + .7, st); act(luk, T, -1.15, 3.7, face(-1.15, 3.7, 0, 2.4), 'wave', st - 42.5 + .1, st);
      ['hA', 'hM', 'hL'].forEach(id => heads.pts[id].base = .2); headDot('hA', ang); headDot('hM', man); headDot('hL', luk); setUp(V(kt.obj.position.x, 1.98 + STEP, kt.obj.position.z));
      heads.update(st, { hA: 0, hM: 0, hL: 0, up: 42.6 }, { 'hA-up': [42.9, 43.5], 'hM-up': [43.0, 43.6], 'hL-up': [43.1, 43.7] });
      T.background = C(NIGHT.bg).lerp(C('#f2a78a'), dawn * .75); T.fog.color.copy(C(NIGHT.fog).lerp(C('#e8a890'), dawn * .7));
      tw.hemi.intensity = 1.5 + 1.6 * dawn; tw.moonL.color.set('#ffd9b0'); tw.moonL.intensity = 1.8 + 1.2 * dawn;
      warm.position.set(2.0, 2.3, 5.2); warm.intensity = 12; warm2.position.set(.6, 2.2, 3.4); warm2.intensity = 4;
      camAt(tCam, [[42.5, [2.7, 1.55, 6.6], [.3, 1.15, 2.6], 36, 'cut'], [44.3, [2.5, 1.52, 6.3], [.25, 1.18, 2.6], 34]], st);
      post.set({ focus: tCam.position.distanceTo(V(0, 1.2, 2.5)), aperture: .0014, maxblur: .005, bloom: .4, threshold: .9, tint: '#fff2e2' });
    } else {                  // ── #12c 天亮的空拍：學校也亮起來，6 顆光點連成網 / dawn aerial
      const dawn = lerp(.75, 1, ease(prog(st, 44.3, 45.4)));
      aerial(st, [[44.3, [2, 30, 44], [-2, 6, -8], 44, 'cut'], [46.5, [2, 42, 54], [-2, 5, -9], 44]], dawn);
    }
    if (DBG) window.S02R_DBG = _dbg;
    post.render();
  }
  function under(c, st) {
    if (!split) return; c.drawImage(stash, 0, 0); c.fillStyle = '#fff4d8'; c.fillRect(956, 0, 8, 1080);
    const tag = (x, txt, bg, fg) => { c.font = '800 46px "Comic Relief",sans-serif'; const w = c.measureText(txt).width + 56; c.fillStyle = bg; c.beginPath(); c.roundRect(x, 742, w, 70, 35); c.fill(); c.fillStyle = fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, x + 28, 779); };
    tag(40, '10:00 a.m.', 'rgba(255,236,170,.95)', '#5a3a1a'); tag(1004, '10:00 p.m.', 'rgba(40,52,110,.92)', '#e6ecff');
  }
  function overlay(c, t, st) {
    if (!bubble || bubble.k <= 0) return; const k = bubble.k, s = (k < 1 ? .3 + .85 * Math.sin(k * Math.PI / 2) * (1 + .2 * Math.sin(k * Math.PI)) : 1) * (.9 + .1 * bubble.out);
    const bw = 400, bh = 290, x = clamp(bubble.x - 520, 40, 1000), y = clamp(bubble.y - 330, 330, 520);
    c.save(); c.globalAlpha = Math.min(1, k * 2) * bubble.out; c.translate(x + bw / 2, y + bh / 2); c.scale(s, s); c.translate(-bw / 2, -bh / 2);
    c.shadowColor = 'rgba(10,10,30,.5)'; c.shadowBlur = 24; c.shadowOffsetY = 8; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, 0, bw, bh, 34); c.fill();
    c.beginPath(); c.moveTo(bw - 70, bh - 4); c.lineTo(bw - 10, bh + 46); c.lineTo(bw - 130, bh - 4); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#e8743a'; c.font = '800 34px "Comic Relief",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Angela', 30, 38);
    c.fillStyle = '#fff7df'; c.strokeStyle = '#e3d2a8'; c.lineWidth = 3; c.beginPath(); c.roundRect(30, 66, bw - 60, 196, 12); c.fill(); c.stroke();
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(92, 126, 26, 0, 7); c.fill(); c.strokeStyle = '#f2c230'; c.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(92 + Math.cos(a) * 34, 126 + Math.sin(a) * 34); c.lineTo(92 + Math.cos(a) * 46, 126 + Math.sin(a) * 46); c.stroke(); }
    const hx = bw - 96, hy = 132, hs = 62 * (1 + .06 * Math.sin(st * 7)); c.fillStyle = '#e0475a'; c.beginPath(); c.moveTo(hx, hy + hs * .3); c.bezierCurveTo(hx - hs * .6, hy - hs * .2, hx - hs * .4, hy - hs * .75, hx, hy - hs * .38); c.bezierCurveTo(hx + hs * .4, hy - hs * .75, hx + hs * .6, hy - hs * .2, hx, hy + hs * .3); c.fill();
    c.fillStyle = '#3a2a3a'; c.font = '800 40px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.fillText('Get well soon!', bw / 2, 222); c.restore();
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay, under };
}
