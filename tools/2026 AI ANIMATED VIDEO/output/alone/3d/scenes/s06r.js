// s06r — s06 的骨架人物版：Luke、同學、老師、新同學全部換成骨架角色（會揮手、走路、坐、拿筆寫字、開鉛筆盒、眨眼、換表情、對嘴）。
// s06 — 間奏 3（電音）＋Post-Chorus 2 前半（全曲 116.5–136.0 s；本地秒 t＝全曲秒 − 116.5）情境 4：Luke 轉學
//   116.5 道別：Luke（LT）站在教室門口揮手，難過（眼眶有淚）
//   118.5 同學（KT 難過、AT 難過、MT、C1T、C2T）和老師（TT）揮手回應，頭上的光點連成一片
//   120.4 簽名卡：Kai 和 Angela 站在 Luke 的空桌兩邊，手拿筆（程式畫的筆＋IK）在卡片上寫名字，字跟著筆尖出現
//   #27 122.2（副歌第 11 次） → Luke 的空位：桌上立著卡片和名牌，Angela 站在椅子旁、手扶椅背，低頭看空位（難過，對嘴）；一條線從空位穿出窗外，她抬頭看
//   126.4 傍晚空拍：線從舊學校（一群光點）越過小鎮，拉到另一所學校（降飽和、暖色）
//   129.5 新學校的教室：Luke（LT）一個人坐著（sit），難過，左右看看
//   #28 132.1（副歌第 12 次） → 近看 Luke 左手打開鉛筆盒，右手拿起紙條（對嘴）；看到紙條眨一下眼 → 開心；其他紙條飄出來
//   134.3 新同學（C1T、C2T、AT 換衣服顏色）過來打招呼：一個走過來揮手、一個跳一下、一個雙手歡呼；Luke 轉頭、左手揮手。三顆新光點連上 Luke（14＋1＋3＝18）
// 光點和線跟著拍子閃：97 BPM，一拍 0.6186 秒（116.55 是拍點）。
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, camAt } from '../engine/world.js';
import { classroom, town, lightNet, box, PLACES, DESK } from './sets.js';
import { loadCast, armIK, orientHand, palmPos, mouthAt, skinnedWorld } from '../engine/rig.js';

const S0 = 116.5, DUR = 19.5;
const BEAT0 = 116.865, BEAT = .6186;   // 11/29 主程式：原本 116.55 剛好錯半拍；全片統一用 50.675＋n×0.6186 的大鼓拍點
const DBG = new URLSearchParams(location.search).get('dbg');
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const FONT = (w, px) => `${w} ${px}px "Comic Relief",sans-serif`;
const UP = V(0, 1, 0);
function ctex(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return { cv, g, tx }; }
function heart(g, x, y, s, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s * .3); g.bezierCurveTo(x - s * .6, y - s * .2, x - s * .4, y - s * .75, x, y - s * .38); g.bezierCurveTo(x + s * .4, y - s * .75, x + s * .6, y - s * .2, x, y + s * .3); g.fill(); }
const LINES = [122.2, 132.1];   // 這一段對嘴的兩句（副歌主句）
const fwdOf = ry => V(Math.sin(ry), 0, Math.cos(ry)), rightOf = ry => V(-Math.cos(ry), 0, Math.sin(ry));   // 角色面向、角色的右手方向
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

// ── 疊在動作上的小工具（都在 play() 之後呼叫）──
// 骨頭在世界空間繞 axis 轉 ang（頭轉向、彎腰）；繞「角色右方」轉正的角度＝抬頭／往後仰，負的＝低頭／彎腰；繞 UP 轉正的＝往左轉
const _q = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qp = new THREE.Quaternion();
function turn(bone, axis, ang) { if (!bone || !ang) return; bone.getWorldQuaternion(_q); _qa.setFromAxisAngle(axis, ang); _q.premultiply(_qa); bone.parent.getWorldQuaternion(_qp); bone.quaternion.copy(_qp.invert().multiply(_q)); bone.updateWorldMatrix(false, true); }
function look(ch, ry, yaw, pitch) { const r = rightOf(ry); turn(ch.bones.Neck, UP, yaw * .4); turn(ch.bones.Head, UP, yaw * .6); turn(ch.bones.Neck, r, pitch * .4); turn(ch.bones.Head, r, pitch * .6); }
function lean(ch, ry, a) { const r = rightOf(ry); turn(ch.bones.Spine, r, -a * .6); turn(ch.bones.Spine1, r, -a * .4); }
// 手指往掌心彎（握筆、捏紙條）/ curl the fingers towards the palm
const _n = new THREE.Vector3(), _d = new THREE.Vector3(), _p0 = new THREE.Vector3(), _ax = new THREE.Vector3(), _hq = new THREE.Quaternion();
function curl(ch, side, amt, thumb = amt * .4) {
  const Hd = ch.bones[side + 'Hand'];
  for (const f of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) for (let i = 1; i <= 3; i++) {
    const b = ch.bones[side + 'Hand' + f + i], c = ch.bones[side + 'Hand' + f + (i + 1)]; if (!b || !c) continue;
    b.updateWorldMatrix(true, true); b.getWorldPosition(_p0); c.getWorldPosition(_d).sub(_p0).normalize();
    Hd.getWorldQuaternion(_hq); _n.copy(ch.handRest[side].n).applyQuaternion(_hq); _ax.crossVectors(_d, _n); if (_ax.lengthSq() < 1e-6) continue; _ax.normalize();
    turn(b, _ax, f === 'Thumb' ? thumb : amt * (i === 1 ? .8 : 1));
  }
}
// 手掌（palmPos）伸到 want：先用 IK 修三次找手腕位置，再照 k 過渡（和 s03r 的 slap 同一個做法）
const _pc = V(0, 0, 0);
function reach(ch, side, want, fingers, palm, pole, k = 1, replay = null) {
  if (k <= 0) return; const tg = want.clone();
  for (let i = 0; i < 3; i++) { armIK(ch, side, tg, pole); orientHand(ch, side, fingers, palm); tg.add(want.clone().sub(palmPos(ch, side, _pc))); }
  if (k < 1 && replay) { replay(); armIK(ch, side, tg, pole, k); orientHand(ch, side, fingers, palm, k); }
}
// 存一隻手臂（含手指）的骨頭角度，replay 之後再放回去（兩隻手都在做 IK 時用）
function snap(ch, side) { const bs = []; for (const k in ch.bones) if (k.startsWith(side + 'Hand') || k === side + 'Arm' || k === side + 'ForeArm' || k === side + 'Shoulder') bs.push([ch.bones[k], ch.bones[k].quaternion.clone()]);
  return () => { for (const [b, q] of bs) b.quaternion.copy(q); ch.inner.updateWorldMatrix(true, true); }; }
// 走路動作本身的速度（公尺／秒）：照這個速度往前移動，腳才不會滑（s03r）
function walkSpeed(ch) { let mn = 1e9, mx = -1e9; const v = V(0, 0, 0); ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0);
  for (let i = 0; i < 24; i++) { ch.play('walk', ch.clips.walk.duration * i / 24); ch.bones.LeftFoot.getWorldPosition(v); mn = Math.min(mn, v.z); mx = Math.max(mx, v.z); } return 2 * (mx - mn) / ch.clips.walk.duration; }
// 量坐姿：屁股最低點、腳最低點、骨盆位置（角色在原點、轉 ry）
function measureSit(ch, ry) {
  ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, ry, 0); ch.play('sit', 0); ch.inner.updateWorldMatrix(true, true);
  const hip = ch.bones.Hips.getWorldPosition(V(0, 0, 0)), v = V(0, 0, 0); let butt = 9, foot = 9;
  ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i += 2) { skinnedWorld(o, i, v); foot = Math.min(foot, v.y); if (Math.hypot(v.x - hip.x, v.z - hip.z) < .12 && v.y < hip.y) butt = Math.min(butt, v.y); } });
  return { hip, butt, foot };
}
// 換衣服顏色：照色相改貼圖（臉的貼片框不動），每條規則 [test(h,s,v), 新色相, 飽和倍數, 亮度倍數, 新飽和(可省)]
function recolor(ch, rect, rules) {
  ch.inner.traverse(o => { if (!o.isSkinnedMesh || !o.material.map || o.material.userData.recol) return; const mat = o.material; mat.userData.recol = 1;
    const img = mat.map.image, s = Math.min(1, 2048 / img.width), w = Math.round(img.width * s), h = Math.round(img.height * s);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); const id = g.getImageData(0, 0, w, h), d = id.data;
    // 臉（貼片框，正面）在貼圖上畫成遮罩：嘴唇、臉頰不換色 / mask the face rect in UV space
    const mk = document.createElement('canvas'); mk.width = w; mk.height = h; const mg = mk.getContext('2d', { willReadFrequently: true }); mg.fillStyle = '#fff'; mg.strokeStyle = '#fff'; mg.lineWidth = 3;
    const pa = o.geometry.attributes.position, uv = o.geometry.attributes.uv, ix = o.geometry.index, n = ix ? ix.count : pa.count, pad = .03;
    const inF = i => pa.getX(i) > rect.x0 - pad && pa.getX(i) < rect.x1 + pad && pa.getY(i) > rect.y0 + .03 && pa.getY(i) < rect.y1 + pad && pa.getZ(i) > (rect.zmin + rect.zmax) / 2 - .02;
    if (rect) for (let i = 0; i < n; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; if (!inF(a) && !inF(b) && !inF(c)) continue;
      mg.beginPath(); mg.moveTo(uv.getX(a) * w, uv.getY(a) * h); mg.lineTo(uv.getX(b) * w, uv.getY(b) * h); mg.lineTo(uv.getX(c) * w, uv.getY(c) * h); mg.closePath(); mg.fill(); mg.stroke(); }
    const md = mg.getImageData(0, 0, w, h).data;
    for (let i = 0; i < d.length; i += 4) { if (md[i] > 60) continue; const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dl = mx - mn;
      let hh = dl < 1e-4 ? 0 : mx === r ? ((gg - b) / dl) % 6 : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4; hh = (hh * 60 + 360) % 360; const sat = mx > 0 ? dl / mx : 0;
      for (const [test, nh, sk = 1, vk = 1, s0] of rules) { if (!test(hh, sat, mx)) continue; const S2 = clamp(s0 !== undefined ? s0 : sat * sk), V2 = clamp(mx * vk), cc = V2 * S2, x = cc * (1 - Math.abs((nh / 60) % 2 - 1)), m = V2 - cc, q = Math.floor(nh / 60) % 6;
        const [R, G, B] = [[cc, x, 0], [x, cc, 0], [0, cc, x], [0, x, cc], [x, 0, cc], [cc, 0, x]][q]; d[i] = (R + m) * 255; d[i + 1] = (G + m) * 255; d[i + 2] = (B + m) * 255; break; } }
    g.putImageData(id, 0, 0); const tx = mat.map.clone(); tx.source = new THREE.Source(cv); tx.needsUpdate = true; mat.map = tx; mat.needsUpdate = true; });
}

// 全班簽名的卡片：fk、fa＝Kai、Angela 寫到哪裡（0–1）；Mandy 和 We will miss you! 早就寫好了
const SIGN = { kai: ['Kai', 250, 330, '#2f6fd8', -.07, 104], ang: ['Angela', 700, 315, '#e8743a', .05, 100], man: ['Mandy', 330, 505, '#c98a08', .04, 104], miss: ['We will miss you!', 512, 640, '#7a4ab8', -.02, 62] };
function drawCard(g, w, h, f) {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h);
  const cols = ['#e0475a', '#f2c230', '#3a7ad8', '#4aa84a', '#9a6ad8']; for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % 5]; g.fillRect(24 + i * 38, 18, 24, 12); g.fillRect(24 + i * 38, h - 30, 24, 12); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a8a4a'; g.font = FONT(800, 100); g.fillText('Good luck, Luke!', w / 2, 140);
  g.strokeStyle = '#f2c230'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(170, 205); g.quadraticCurveTo(512, 235, 854, 205); g.stroke();
  for (const id in SIGN) { const [txt, x, y, col, rot, px] = SIGN[id], k = f[id] === undefined ? 1 : f[id]; if (k <= 0) continue; g.save(); g.translate(x, y); g.rotate(rot); g.font = FONT(800, px); const tw = g.measureText(txt).width;
    g.beginPath(); g.rect(-tw / 2 - 8, -px, k >= 1 ? tw + 16 : tw * k + 8, px * 2); g.clip(); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); }
  heart(g, 800, 500, 120, '#e0475a'); heart(g, 120, 600, 70, '#f08aa0'); heart(g, 930, 300, 56, '#f2a030');
}
const setBoard = (grp, tx) => grp.traverse(o => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 3.4 && o.material.map) { o.material = new THREE.MeshStandardMaterial({ map: tx, roughness: .9 }); } });
const BAGS = ['#e0475a', '#3a7ad8', '#f2c230', '#4aa84a', '#9a6ad8'];
function bags(d, i, o = 0) { for (let j = 0; j < 2; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .27), std(BAGS[(i + j + o) % 5], { roughness: .8 })); b.position.set(.12, DESK.top + .03 + j * .031, -.02); b.rotation.y = .2 * j; b.castShadow = true; d.obj.add(b); } }
// 程式畫的筆：原點在筆尖，筆身沿 +y / a pen whose origin is its tip, body along +y
function makePen(col) { const g = new THREE.Group(), L = .13;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.0065, .016, 12), std('#3a3a44', { roughness: .4 })); tip.rotation.x = Math.PI; tip.position.y = .008; g.add(tip);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.0068, .0068, L, 12), std(col, { roughness: .45 })); body.position.y = .016 + L / 2; g.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.0062, .0062, .03, 12), std('#f4f4f4', { roughness: .4 })); cap.position.y = .016 + L - .012; g.add(cap);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }

export async function setup({ renderer }) {
  // ════════ K. 原本的教室（白天）/ the home classroom ════════
  const K = new THREE.Scene(); K.background = C('#cfe8ff');
  const cls = classroom(K); const kCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 200);
  { const b = ctex(1024, 360), g = b.g; g.fillStyle = '#2f5a44'; g.fillRect(0, 0, 1024, 360); g.fillStyle = 'rgba(255,255,255,.92)'; g.font = FONT(700, 84); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Goodbye, Luke!', 512, 140);
    heart(g, 360, 265, 60, 'rgba(255,170,180,.9)'); heart(g, 512, 265, 60, 'rgba(255,240,170,.9)'); heart(g, 664, 265, 60, 'rgba(170,220,255,.9)'); b.tx.needsUpdate = true; setBoard(cls.group, b.tx); }
  { const fr = std('#8a6a4e'); K.add(box(.04, 2.1, 1.0, std('#a9bccb'), 4.425, 1.05, -3.0), box(.1, 2.2, .08, fr, 4.41, 1.1, -3.54), box(.1, 2.2, .08, fr, 4.41, 1.1, -2.46), box(.1, .1, 1.16, fr, 4.41, 2.15, -3.0));
    K.add(box(.9, 2.05, .05, std('#b88a5a'), 3.93, 1.025, -3.56), box(.05, .05, .07, std('#e0c060', { metalness: .6, roughness: .3 }), 3.58, 1.0, -3.52)); }
  const seat = cls.desks.find(d => d.r === 1 && d.c === 2), empty = cls.desks.find(d => d.r === 1 && d.c === 1);
  cls.desks.forEach((d, i) => { if (d !== seat && d !== empty) bags(d, i); });
  const row0 = cls.desks.filter(d => d.r === 0), eChair = empty.obj.userData.chair;
  const kFill = new THREE.PointLight('#fff4e6', 0, 7, 1.6); K.add(kFill);

  // 骨架角色（舊教室）/ the rigged cast in the old classroom
  const luke = await loadCast(K, 'LT', ['idle', 'wave', 'sad', 'sit']);
  const kai = await loadCast(K, 'KT', ['idle', 'wave', 'sad']), ang = await loadCast(K, 'AT', ['idle', 'wave', 'sad']), man = await loadCast(K, 'MT', ['idle', 'wave', 'sad']);
  const c1 = await loadCast(K, 'C1T', ['idle', 'wave']), c2 = await loadCast(K, 'C2T', ['idle', 'wave']), tea = await loadCast(K, 'TT', ['idle', 'wave']);
  const OLD = [luke, kai, ang, man, c1, c2, tea];
  const LP = V(3.75, 0, -2.95), LRY = -Math.PI / 2 + .25;
  // 同學站位（面向門口的 Luke）：[角色, x, z, 開始揮手, 心情, 眨眼 seed, 動作相位]
  const GROUP = [[kai, 1.5, -3.72, 118.75, 'sad', 1, 0], [ang, 1.5, -3.08, 118.62, 'sad', 2, .35], [man, 1.5, -2.44, 118.95, 'sad', 3, .7], [c2, .75, -3.42, 119.1, 'base', 4, .2], [tea, .65, -2.76, 118.85, 'happy', 5, .55], [c1, 1.45, -1.78, 119.25, 'base', 6, .9]];
  const DOT = { 1: 'K', 2: 'A', 3: 'M', 4: 'C2', 5: 'T', 6: 'C1' };
  // 卡片：平放的大卡（簽名）＋立在桌上的卡和名牌 / the card flat for signing, then standing on the desk with the name tag
  const card = ctex(1024, 720); const cardMat = new THREE.MeshStandardMaterial({ map: card.tx, roughness: .9, side: THREE.DoubleSide });
  const E = V(empty.x, DESK.top + .016, empty.z), CW = .5, CH = .352;
  const cardW = (px, py, out = V(0, 0, 0)) => out.set(E.x - (px / 1024 - .5) * CW, E.y + .004, E.z + (.5 - py / 720) * CH);   // 卡片貼圖座標 → 世界座標
  const flat = new THREE.Group(); K.add(flat);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), cardMat); m.rotation.set(-Math.PI / 2, 0, Math.PI); m.position.set(E.x, E.y + .003, E.z); m.receiveShadow = true; flat.add(m);
    ['#e0475a', '#4aa84a'].forEach((c, i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .14, 10), std(c, { roughness: .5 })); p.rotation.set(Math.PI / 2, 0, .5 + i * .7); p.position.set(E.x + (i ? -.16 : .2), E.y + .007, E.z - .225); p.castShadow = true; flat.add(p); }); }
  const tent = new THREE.Group(); K.add(tent);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.33, .232), cardMat); m.position.set(E.x + .11, E.y + .112, E.z - .02); m.rotation.set(-.3, Math.PI, 0); m.castShadow = true; tent.add(m);
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(.33, .232), std('#fffaf0', { side: THREE.DoubleSide })); bk.position.set(E.x + .11, E.y + .112, E.z + .05); bk.rotation.set(.3, Math.PI, 0); tent.add(bk);
    const t = ctex(256, 128), g = t.g; g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#4aa84a'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); g.fillStyle = '#2a3a5a'; g.font = FONT(800, 78); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Luke', 128, 68); t.tx.needsUpdate = true;
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.2, .1), new THREE.MeshStandardMaterial({ map: t.tx, roughness: .9, side: THREE.DoubleSide })); tag.position.set(E.x - .19, E.y + .05, E.z - .09); tag.rotation.set(-.25, Math.PI, 0); tent.add(tag); }
  // 簽名：筆尖沿著名字走，名字跟著筆尖出現 / the pen tip runs along the name; the name is revealed up to the tip
  const TW = {}; { const g = card.g; for (const id in SIGN) { g.font = FONT(800, SIGN[id][5]); TW[id] = g.measureText(SIGN[id][0]).width; } }
  const penK = makePen('#2f6fd8'), penA = makePen('#7a4ab8'); K.add(penK, penA);
  // [誰, 名字, 落筆, 開始寫, 寫完, 提筆]
  const WR = { kai: ['kai', 120.42, 120.52, 121.08], ang: ['ang', 121.18, 121.3, 122.02] };
  function tipAt(id, f, out) { const [, x, y, , rot, px] = SIGN[id], n = SIGN[id][0].length, lx = -TW[id] / 2 + TW[id] * f, ly = Math.sin(f * Math.PI * 2 * n) * px * .16 + px * .06;
    return cardW(x + lx * Math.cos(rot) - ly * Math.sin(rot), y + lx * Math.sin(rot) + ly * Math.cos(rot), out); }
  function penState(id, st) {   // → { f＝寫到哪, tip＝筆尖世界座標 }
    const [nm, t0, t1, t2] = WR[id], f = prog(st, t1, t2), tip = tipAt(nm, f, V(0, 0, 0));
    const down = st < t1 ? ease(prog(st, t0, t1)) : 1 - ease(prog(st, t2, t2 + .18)); tip.y += .035 * (1 - down);
    return { f, tip }; }
  // 寫字的人站位：卡片兩邊，面向筆尖（偏向鏡頭）
  const KW = { pos: V(E.x + .4, 0, E.z + .05), ry: 0 }, AW = { pos: V(E.x - .43, 0, E.z + .12), ry: 0 };
  KW.ry = faceTo(KW.pos.x, KW.pos.z, E.x + .12, E.z - .12); AW.ry = faceTo(AW.pos.x, AW.pos.z, E.x - .1, E.z - .12);
  const _tip = V(0, 0, 0), _palm = V(0, 0, 0);
  function writer(ch, W, id, pen, st, seed, phase) {
    const replay = () => { ch.obj.position.copy(W.pos); ch.obj.rotation.set(0, W.ry, 0); ch.play('idle', st + phase); lean(ch, W.ry, .45); look(ch, W.ry, 0, -.2); };
    replay(); const { f, tip } = penState(id, st), F = fwdOf(W.ry), R = rightOf(W.ry);
    const axis = UP.clone().addScaledVector(F, -.6).addScaledVector(R, .1).normalize();   // 筆往寫字的人那邊斜（離鏡頭遠），手才不會蓋住剛寫好的字
    const grip = tip.clone().addScaledVector(axis, .065), palmN = R.clone().multiplyScalar(-.7).addScaledVector(UP, -.7).normalize();
    reach(ch, 'Right', grip, axis.clone().negate(), palmN, R.clone().multiplyScalar(.7).addScaledVector(UP, -.6));
    curl(ch, 'Right', .55);
    palmPos(ch, 'Right', _palm); const a = _palm.clone().sub(tip).normalize(); pen.position.copy(tip); pen.quaternion.setFromUnitVectors(UP, a);
    if (DBG === 'pen') { const sh = ch.bones.RightArm.getWorldPosition(V(0, 0, 0)), el = ch.bones.RightForeArm.getWorldPosition(V(0, 0, 0)), wr = ch.bones.RightHand.getWorldPosition(V(0, 0, 0)); console.warn(id, 'palm-tip', _palm.distanceTo(tip).toFixed(3), 'grip err', _palm.distanceTo(grip).toFixed(3), 'arm', (sh.distanceTo(el) + el.distanceTo(wr)).toFixed(3), 'sh-grip', sh.distanceTo(grip).toFixed(3), 'sh', sh.toArray().map(x => x.toFixed(2))); }
    ch.face.set(ch.blinkAt(st, seed) ? 'blink' : 'base', f > 0 && f < 1 ? 'base' : 'happy');
    return f;
  }
  // #27 Angela 站在 Luke 的椅子旁，右手扶椅背
  const CHZ = E.z + DESK.d / 2 + .3 - .016;   // 椅子中心 z
  const AP = V(E.x - .43, 0, E.z + .22), ARY = faceTo(AP.x, AP.z, E.x + .3, E.z - .9);
  const BACK = V(E.x - .25, DESK.top + .015 + .012, E.z + .13);   // 手扶在空桌左後角 / her hand rests on the back-left corner of the empty desk

  const FAR = V(-30, 6, 8.8);
  const kNet = lightNet(K, { size: .3, width: .009 });
  kNet.point('luke', V(LP.x, 1.85, LP.z)); GROUP.forEach(([ch, x, z, , , s]) => { kNet.point(DOT[s], V(x, CAST_TOP(ch) + .4, z), s === 1 ? '#9fd0ff' : '#ffe08a'); kNet.line('luke', DOT[s]); });
  const NETL = [['K', 'A'], ['A', 'M'], ['C2', 'T'], ['T', 'C1'], ['K', 'C2'], ['M', 'C1']]; NETL.forEach(([a, b]) => kNet.line(a, b));
  kNet.point('seat', V(E.x, 1.22, E.z + .5)); kNet.point('far', FAR); kNet.line('seat', 'far', .012); kNet.point('ang', V(AP.x, 1.82, AP.z), '#ffb070'); kNet.line('ang', 'seat');

  // ════════ T. 傍晚的小鎮（空拍）/ the town towards evening ════════
  const T = new THREE.Scene(); T.background = C('#d8bcae'); T.fog = new THREE.Fog('#d4baae', 80, 320);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(42, 16 / 9, .1, 900);
  const NS = V(40, 0, 28);
  { const seen = new Set(); tw.group.children.forEach(o => { if (o.isPoints) { o.visible = false; return; }
      if (o.userData.wins && o !== tw.houses.school && Math.abs(o.position.x - NS.x) < 14.5 && o.position.z - NS.z > -8 && o.position.z - NS.z < 17) { o.visible = false; return; }
      o.traverse(m => { if (!m.isMesh || seen.has(m.material)) return; seen.add(m.material); if (m.material.map) { m.material.emissiveIntensity = .25; m.material.color.set('#c9a88a'); m.material.map = null; m.material.emissiveMap = null; m.material.emissive = C('#ffb070'); m.material.needsUpdate = true; } else if (m.material.isMeshStandardMaterial) { const hk = Math.round(o.position.x * 3 + o.position.z * 7); if (o.userData.wins && m.geometry.type === 'ConeGeometry') m.material.color.set(['#a8766a', '#9a6e66', '#b08a76', '#8a7480'][Math.abs(hk) % 4]); else if (o.userData.wins) m.material.color.set(['#d9c8b0', '#cdb8a6', '#bcc4c8', '#d4bfb6', '#c8ccb8'][Math.abs(hk) % 5]); else m.material.color.multiplyScalar(1.25); } }); });
    tw.group.children[0].material.color.set('#7a8266'); tw.hemi.color.set('#ffe0c8'); tw.hemi.groundColor.set('#7a7470'); tw.hemi.intensity = 1.75; tw.moonL.color.set('#ffc49a'); tw.moonL.intensity = 2.1; tw.moonL.position.set(60, 22, -10);
    const s = new THREE.Group(); s.position.copy(NS); T.add(s); s.add(box(16, 5.5, 6, std('#ddd2bd'), 0, 2.75, 0), box(16.6, .5, 6.6, std('#3f6aa8'), 0, 5.75, 0), box(4, 7.5, 2, std('#d2c6ae'), 0, 3.75, 3.6), box(4.6, .5, 2.6, std('#3f6aa8'), 0, 7.75, 3.6), box(1.6, 2.4, .1, std('#6a5040'), 0, 1.2, 4.62));
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { if (i > 3 && i < 6) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.1), std('#e8b878', { emissive: '#ffb860', emissiveIntensity: .35 })); m.position.set(-6.6 + i * 1.47, 1.6 + j * 2.3, 3.02); s.add(m); }
    s.add(box(22, .05, 9, std('#b8a888'), 0, .03, 9)); }
  const big = lightNet(T, { size: 5.5, width: .16 }); const OLDS = PLACES.school.clone().add(V(0, 11, 0)), NEW = NS.clone().add(V(0, 11, 0));
  big.point('old', OLDS); big.point('new', NEW); big.line('old', 'new');
  const NC = 13; for (let i = 0; i < NC; i++) { const a = i / NC * Math.PI * 2 + hash(i) * .3, r = 4.5 + hash(i + 20) * 4; big.point('o' + i, OLDS.clone().add(V(Math.cos(a) * r, -3 + hash(i + 40) * 5, Math.sin(a) * r * .8)), i === 0 ? '#9fd0ff' : '#ffe08a'); big.pts['o' + i].base = 2.3; big.line('o' + i, 'old', .05); }

  // ════════ N. 新學校的教室 / the new school's classroom ════════
  const N = new THREE.Scene(); N.background = C('#cfe8ff');
  const cl2 = classroom(N); const nCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 200);
  { const map = { f1e6cf: '#bfe3dc', c9a77a: '#93a6ba', b88a5a: '#f0e8d6', '8a6a4e': '#c0c6cc', '7a8a9a': '#3f7fc8' }; const seen = new Set();
    cl2.group.traverse(o => { if (!o.isMesh || seen.has(o.material) || !o.material.color) return; seen.add(o.material); const k = o.material.color.getHexString(); if (map[k]) o.material.color.set(map[k]); });
    const b = ctex(1024, 360), g = b.g; g.fillStyle = '#fbfdff'; g.fillRect(0, 0, 1024, 360); g.strokeStyle = '#9aa6b2'; g.lineWidth = 16; g.strokeRect(8, 8, 1008, 344);
    g.fillStyle = '#2f6fd8'; g.font = FONT(800, 96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Welcome!', 512, 135); g.fillStyle = '#e8743a'; g.font = FONT(700, 54); g.fillText('New friend today', 512, 255); b.tx.needsUpdate = true; setBoard(cl2.group, b.tx);
    [['#f2c230', -2.6, 1.9], ['#e0475a', -2.05, 1.55], ['#4aa84a', -2.6, 1.3], ['#9a6ad8', 2.6, 1.8], ['#3a7ad8', 3.2, 1.5]].forEach(([c, x, y]) => N.add(box(.45, .5, .02, std(c), x, y, -4.42)));
    N.add(box(.02, 1.1, 2.2, std('#c98a5a'), 4.42, 1.7, -.5));
    for (let i = 0; i < 6; i++) N.add(box(.02, .34, .3, std(['#fff', '#ffe9a8', '#d9ecff', '#ffd9d9', '#e3ffd9', '#fff'][i]), 4.39, 1.5 + (i % 2) * .42, -1.3 + Math.floor(i / 2) * .8)); }
  cl2.group.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.material.color.set('#8fbfe6'); });
  const nd = cl2.desks.find(d => d.r === 1 && d.c === 1);
  cl2.desks.forEach((d, i) => { if (d.r === 0 || (d.r === 2 && d.c === 1)) d.obj.visible = false; else if (d !== nd) bags(d, i, 2); });
  const nFill = new THREE.PointLight('#fff4e6', 0, 6, 1.6); N.add(nFill);
  // Luke 坐在新教室：量 sit 的屁股高度，對到椅面（DESK.seat＋板厚一半）
  const SRY = Math.PI, CHN = V(nd.x, 0, nd.z + DESK.d / 2 + .3);
  const sm = measureSit(luke, SRY), LKY = .004 - sm.foot, SEAT = LKY + sm.butt, LKP = V(CHN.x - sm.hip.x, LKY, CHN.z + .03 - sm.hip.z);
  // 新學校的椅子比較矮：椅面做在量出來的屁股高度，腳剛好踩地 / a lower chair, seat exactly under his bottom, feet on the floor
  nd.obj.userData.chair.visible = false;
  { const wd = std('#f0e8d6'), mt = std('#3f7fc8', { metalness: .4, roughness: .5 }), c = new THREE.Group(); c.position.copy(CHN); N.add(c);
    c.add(box(.38, .03, .36, wd, 0, SEAT - .015, 0), box(.38, .3, .025, wd, 0, SEAT + .2, .18)); for (const [x, z] of [[-.17, -.16], [.17, -.16], [-.17, .16], [.17, .16]]) c.add(box(.022, SEAT - .03, .022, mt, x, (SEAT - .03) / 2, z)); }
  if (DBG) console.warn('sit hip', sm.hip.toArray().map(x => x.toFixed(3)), 'butt', sm.butt.toFixed(3), 'foot', sm.foot.toFixed(3), '→ obj y', LKP.y.toFixed(3), 'foot y', (sm.foot + LKP.y).toFixed(3));
  const LK = V(CHN.x, 0, CHN.z);   // Luke 坐的地方（椅子中心）
  // 鉛筆盒：放在桌上靠 Luke 那一邊；蓋子的轉軸在遠端（−z），前緣往上掀
  const DT = DESK.top + .015, PC = V(nd.x + .04, DT, nd.z + .1);
  const pcase = new THREE.Group(); pcase.position.copy(PC); N.add(pcase);
  const lid = new THREE.Group(); lid.position.set(0, .042, -.04); pcase.add(lid);
  { const blue = std('#3f7fc8', { roughness: .5 }), inner = std('#f3eedf');
    pcase.add(box(.22, .006, .08, blue, 0, .003, 0)); for (const [w, d, x, z] of [[.22, .006, 0, -.037], [.22, .006, 0, .037], [.006, .08, -.107, 0], [.006, .08, .107, 0]]) pcase.add(box(w, .04, d, blue, x, .023, z));
    pcase.add(box(.208, .002, .068, inner, 0, .007, 0));
    [['#e0475a', -.05], ['#f2c230', -.02], ['#4aa84a', .065]].forEach(([c, x], i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .15, 8), std(c, { roughness: .5 })); p.rotation.z = Math.PI / 2; p.position.set(.0, .014 + i * .0005, -.025 + i * .012); pcase.add(p); });
    const lb = box(.22, .006, .08, blue, 0, .003, .04); lid.add(lb); const st2 = new THREE.Mesh(new THREE.CircleGeometry(.014, 5), std('#f2c230', { roughness: .4 })); st2.rotation.x = -Math.PI / 2; st2.position.set(.06, .0065, .04); lid.add(st2); }
  // 新同學：C1T、C2T、AT 換衣服顏色（紫毛衣→青綠、灰裙→深藍；紅上衣→綠、深藍褲→卡其；橘外套→深藍、牛仔裙→酒紅、頭髮變深）
  const rectOf = async code => (await fetch(`../../characters/faces/${code}-base.json`)).json();
  const nC1 = await loadCast(N, 'C1T', ['idle', 'cheer']), nC2 = await loadCast(N, 'C2T', ['idle', 'jump']), nA = await loadCast(N, 'AT', ['idle', 'walk', 'wave']);
  recolor(nC1, await rectOf('C1T'), [[(h, s, v) => h > 225 && h < 348 && s > .05 && v > .15, 172, 1.3, .9], [(h, s, v) => s < .13 && v > .28 && v < .78, 222, 1, .62, .42]]);
  recolor(nC2, await rectOf('C2T'), [[(h, s, v) => (h < 16 || h > 338) && s > .42 && v > .2, 128, .85, .88], [(h, s, v) => h > 205 && h < 250 && s > .2 && v < .55, 38, 1, 2.1, .38]]);
  recolor(nA, await rectOf('AT'), [[(h, s, v) => h < 35 && s > .2 && v < .42, 24, .45, .5], [(h, s, v) => (h < 18 || h > 350) && s > .5 && v > .42, 222, .95, .62], [(h, s, v) => h > 195 && h < 228 && s > .22 && v > .3, 348, 1.1, .82]]);
  const NEWM = [nA, nC2, nC1], NV = walkSpeed(nA), CH0 = .8;   // 歡呼從手已經舉高的那一格開始，手臂不會從臉前面掃過
  // 位置（Luke 面向 −z；+x 是他的右手邊，在畫面左邊）
  const AST = V(LK.x - .76, 0, LK.z + .05), ADIR = V(.2, 0, -.98).normalize(), AW0 = 134.3, AW1 = 135.05;
  const C2P = V(LK.x + .76, 0, LK.z - .02), C1P = V(LK.x - .58, 0, LK.z - .98);
  const NOTES = [['Miss you!', '#ffe27a'], ['Kai', '#bfe3ff'], ['Good luck!', '#ffc4d0'], ['Angela', '#ffd9a8'], ['Mandy', '#d6f5c0'], ['Best friends', '#e6d4ff']];
  const notes = NOTES.map(([txt, bg], i) => { const t = ctex(256, 200), g = t.g; g.fillStyle = bg; g.fillRect(0, 0, 256, 200); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, 256, 26); g.fillStyle = '#3a2a3a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ws = txt.split(' '); g.font = FONT(800, ws.length > 1 ? 54 : 62); if (ws.length > 1) { g.fillText(ws[0], 128, 86); g.fillText(ws[1], 128, 146); } else { g.fillText(txt, 128, 100); heart(g, 128, 170, 44, '#e0475a'); } t.tx.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.115, .09), new THREE.MeshStandardMaterial({ map: t.tx, roughness: .9, side: i ? THREE.DoubleSide : THREE.FrontSide, emissive: '#ffffff', emissiveMap: t.tx, emissiveIntensity: .25 })); m.castShadow = true; N.add(m);
    if (!i) { const bk = new THREE.Mesh(new THREE.PlaneGeometry(.115, .09), std(bg)); bk.rotation.y = Math.PI; bk.position.z = -.0005; m.add(bk); }
    return m; });
  const nNet = lightNet(N, { size: .3, width: .009 });
  nNet.point('far', FAR.clone().add(V(0, 0, LK.z - (E.z + .5)))); nNet.point('luke', V(LK.x, 1.5, LK.z), '#a8f0b0'); nNet.line('far', 'luke', .012);
  [AST, C2P, C1P].forEach((p, i) => { nNet.point('n' + i, V(p.x, 1.85, p.z), '#ffe08a'); nNet.line('n' + i, 'luke'); });

  const post = makePost(renderer, K, kCam);
  const keys = [];
  const setBase = (net, id, b) => { net.pts[id].base = b; };
  const thick = (net, k) => { for (const L of Object.values(net.lines)) if (L.m.visible) { L.m.scale.x = k; L.m.scale.z = k; } };
  const fill = (L, cam, k) => { L.position.copy(cam.position).add(V(0, .3, 0)); L.intensity = k; };

  // Luke 坐著：sit＋（需要時）低頭／轉頭 / Luke seated
  function lukeSit(st, yaw = 0, pitch = 0, leanA = 0) { luke.obj.position.copy(LKP); luke.obj.rotation.set(0, SRY, 0); luke.play('sit', st - 129.5); if (leanA) lean(luke, SRY, leanA); look(luke, SRY, yaw, pitch); }
  // 打開鉛筆盒、拿紙條（132.1–134.3）
  const LID0 = 132.35, LID1 = 132.85, GRAB0 = 132.95, GRAB1 = 133.3, LIFT1 = 133.75, HAPPY = 133.66;
  const READ = V(LK.x - .07, .69, LK.z - .3);
  function lukeCase(st) {
    const lidA = ease(prog(st, LID0, LID1)) * 1.95; lid.rotation.x = -lidA;
    const pitch = st < LIFT1 ? -.2 : lerp(-.2, -.26, ease(prog(st, LIFT1, LIFT1 + .3)));
    const replay = () => lukeSit(st, 0, pitch, .1); replay();
    const R = rightOf(SRY), F = fwdOf(SRY);
    // 右手：伸進盒子捏起紙條，拿到胸前看 / right hand picks the note and lifts it to read
    const NOTE0 = PC.clone().add(V(.04, .02, .005));
    const g = ease(prog(st, GRAB0 - .3, GRAB0)), lift = ease(prog(st, GRAB1, LIFT1));
    if (g > 0) { const want = st < GRAB1 ? NOTE0.clone().add(V(0, .04, 0)).lerp(NOTE0.clone().add(V(0, .045, 0)), prog(st, GRAB0, GRAB1)) : NOTE0.clone().add(V(0, .045, 0)).lerp(READ, lift);
      const fing = st < GRAB1 ? F.clone().addScaledVector(UP, -.6) : F.clone().addScaledVector(UP, -.6).lerp(UP.clone().addScaledVector(F, .3), lift);
      const palm = st < GRAB1 ? V(0, -1, 0) : V(0, -1, 0).lerp(F.clone().negate(), lift);
      reach(luke, 'Right', want, fing, palm, V(R.x * .8, -.6, R.z * .8), g, replay); curl(luke, 'Right', .5 * g); }
    const keepR = snap(luke, 'Right'), replay2 = () => { replay(); keepR(); };

    // 左手：放在蓋子前緣，跟著掀開，再放回桌上 / left hand rides the lid's front edge, then rests on the desk
    { const e = V(0, .006, .08).applyEuler(new THREE.Euler(-lidA, 0, 0)).add(V(-.07, .042, -.04)).add(PC), rest = V(PC.x - .2, DT + .03, PC.z + .06);
      const on = st < LID0 ? ease(prog(st, LID0 - .3, LID0)) : 1, back = ease(prog(st, LID1 + .05, LID1 + .4)), want = e.clone().lerp(rest, back);
      const palm = back < 1 ? V(0, -1, .25) : V(0, -1, 0); reach(luke, 'Left', want.add(V(0, .018, 0)), F.clone().addScaledVector(UP, -.2), palm, V(-R.x, -.6, -R.z), on, replay2); }
    if (DBG === 'pen' && g > 0) console.warn('note palm→want', palmPos(luke, 'Right', V(0, 0, 0)).toArray().map(x => x.toFixed(2)), 'READ', READ.toArray().map(x => x.toFixed(2)), 'head', luke.bones.Head.getWorldPosition(V(0, 0, 0)).toArray().map(x => x.toFixed(2)));
    return { lift, g };
  }
  // 紙條拿在右手 / the note rides the right palm
  const _nq = new THREE.Quaternion(), _m4 = new THREE.Matrix4();
  function holdNote(m, ch, side, faceDir) { const p = palmPos(ch, side, V(0, 0, 0)), Hd = ch.bones[side + 'Hand']; Hd.getWorldQuaternion(_hq);
    const n = ch.handRest[side].n.clone().applyQuaternion(_hq), f = ch.handRest[side].f.clone().applyQuaternion(_hq);
    m.position.copy(p).addScaledVector(n, .012).addScaledVector(f, .03);
    const z = faceDir.clone().normalize(), yv = f.clone().addScaledVector(z, -f.dot(z)).normalize(), x = yv.clone().cross(z); _m4.makeBasis(x, yv, z); m.quaternion.setFromRotationMatrix(_m4); m.scale.setScalar(1.15); }

  function frame(t, st) {
    keys.length = 0;
    const ph = (((st - BEAT0) / BEAT) % 1 + 1) % 1, beat = Math.exp(-ph * 5), B = 1 + .4 * beat;   // 拍子：一拍一下，很快衰減
    post.set({ sat: 1.08, tint: '#f6fbff', vig: .25, fade: 0, t: st, aperture: .0015, maxblur: .006, bloom: .4 + .22 * beat, threshold: .86, radius: .5 });
    kFill.intensity = 0; nFill.intensity = 0;

    if (st < 126.4) {   // ═════ 原本的教室 / the home classroom
      post.set({ scene: K, camera: kCam }); K.add(luke.obj);
      const sign = st >= 120.4 && st < 122.2, desk = st >= 122.2;
      OLD.forEach(c => c.obj.visible = false); flat.visible = sign; tent.visible = desk; penK.visible = penA.visible = sign; eChair.visible = !sign;
      row0.forEach(d => d.obj.visible = st < 120.4 && d.c < 2);
      drawCard(card.g, 1024, 720, sign ? { kai: penState('kai', st).f, ang: penState('ang', st).f } : {}); card.tx.needsUpdate = true;
      for (const id in kNet.pts) setBase(kNet, id, .3 * B);
      if (st < 118.5) {   // ── Luke 在門口揮手道別（難過）/ Luke waves goodbye at the door, sad
        luke.obj.visible = true; luke.obj.position.copy(LP); luke.obj.rotation.set(0, LRY, 0);
        luke.play('sad', st - 116.5 + .4, { mix: { name: 'wave', t: st - 116.5 + .7, w: .9 } });
        look(luke, LRY, 0, .1); luke.face.set(luke.blinkAt(st, 7) ? 'blink' : 'sad', 'sad');
        const on = { luke: 116.6 }, gr = {}; GROUP.forEach(([, , , , , s], i) => gr['luke-' + DOT[s]] = [116.9 + i * .08, 117.7 + i * .08]); kNet.update(st, on, gr); thick(kNet, B);
        camAt(kCam, [[116.5, [1.45, 1.32, -2.15], [3.72, 1.12, -2.95], 38, 'cut'], [118.5, [1.68, 1.31, -2.24], [3.72, 1.14, -2.95], 35]], st);
        post.set({ focus: kCam.position.distanceTo(V(LP.x, 1.2, LP.z)), aperture: .0016 }); fill(kFill, kCam, 1.1);
      } else if (st < 120.4) {   // ── 同學和老師揮手回應 / the class and the teacher wave back
        for (const [ch, x, z, s0, mood, seed, phs] of GROUP) { ch.obj.visible = true; ch.obj.position.set(x, 0, z); const ry = faceTo(x, z, LP.x, LP.z); ch.obj.rotation.set(0, ry, 0);
          const w = 1, sad = mood === 'sad';
          if (ch.clips.sad) ch.play('sad', st + phs * 2, { mix: { name: 'wave', t: st - 118.5 + .5 + phs * 1.3, w: .88 } }); else ch.play('idle', st + phs * 2, { mix: { name: 'wave', t: st - 118.5 + .5 + phs * 1.3, w } });
          if (sad) look(ch, ry, 0, .18);
          ch.face.set(ch.blinkAt(st, seed) ? 'blink' : mood, mood === 'base' ? 'sad' : mood); }
        const on = {}, gr = {}; GROUP.forEach(([, , , , , s], i) => on[DOT[s]] = 118.55 + i * .1); NETL.forEach(([a, b], i) => gr[a + '-' + b] = [118.9 + i * .1, 119.4 + i * .1]);
        kNet.update(st, on, gr); thick(kNet, B);
        camAt(kCam, [[118.5, [3.6, 1.38, -2.95], [1.05, 1.08, -2.72], 46, 'cut'], [120.4, [3.42, 1.36, -2.93], [1.05, 1.1, -2.72], 44]], st);
        post.set({ focus: kCam.position.distanceTo(V(1.3, 1.2, -2.9)), aperture: .0008 }); fill(kFill, kCam, 1.0);
      } else if (st < 122.2) {   // ── 簽名卡：Kai、Angela 拿筆寫名字 / Kai and Angela sign the card with real pens
        kai.obj.visible = ang.obj.visible = true;
        writer(kai, KW, 'kai', penK, st, 1, 0); writer(ang, AW, 'ang', penA, st, 2, .8);
        kNet.update(st, {}, {});
        camAt(kCam, [[120.4, [E.x + .02, 1.22, E.z - 1.3], [E.x, .9, E.z + .05], 38, 'cut'], [122.2, [E.x + .02, 1.2, E.z - 1.14], [E.x, .9, E.z + .05], 38]], st);   // 兩人的臉＋卡片，慢慢推近
        post.set({ focus: kCam.position.distanceTo(E), aperture: .0009, bloom: .2 + .08 * beat, threshold: .95 }); fill(kFill, kCam, 1.0);
      } else {   // ── #27 空位：Angela 扶著椅背看空位（對嘴）；線穿出窗外，她抬頭看 / Angela by the empty seat, singing; the line leaves through the window
        ang.obj.visible = true;
        const up = ease(prog(st, 124.6, 125.3)), replay = () => { ang.obj.position.copy(AP); ang.obj.rotation.set(0, ARY, 0); playSadA(st); look(ang, ARY, -.1 + .3 * up, lerp(-.2, .12, up)); };
        replay(); const R = rightOf(ARY), F = fwdOf(ARY);
        reach(ang, 'Right', BACK.clone(), F.clone().addScaledVector(R, .5), V(0, -1, 0), R.clone().addScaledVector(UP, -.8).addScaledVector(F, -.3), ease(prog(st, 122.25, 122.7)), replay);
        ang.face.set(ang.blinkAt(st, 2) ? 'blink' : 'sad', mouthAt(SONG.cues, st, LINES));
        if (DBG === 'pen') console.warn('back gap', palmPos(ang, 'Right', V(0, 0, 0)).distanceTo(BACK).toFixed(3), 'sh-back', ang.bones.RightArm.getWorldPosition(V(0, 0, 0)).distanceTo(BACK).toFixed(3));
        setBase(kNet, 'seat', .34 * B); setBase(kNet, 'ang', .26 * B); setBase(kNet, 'far', .01);
        kNet.update(st, { seat: 122.5, ang: 124.3, far: 0 }, { 'seat-far': [123.3, 125.3], 'ang-seat': [124.5, 125.1] }); thick(kNet, B);
        camAt(kCam, [[122.2, [E.x + .45, .95, E.z - 1.2], [E.x - .28, .86, E.z + .4], 40, 'cut'], [123.5, [E.x + .47, .96, E.z - 1.27], [E.x - .28, .86, E.z + .4], 40], [126.4, [E.x + .8, 1.4, E.z - 2.6], [E.x - .2, .95, E.z + .4], 38]], st);
        post.set({ focus: kCam.position.distanceTo(V(AP.x, 1.1, AP.z)), aperture: .0011 }); fill(kFill, kCam, 1.1);
      }
    } else if (st < 129.5) {   // ═════ 傍晚空拍：線拉到另一所學校 / evening aerial: the line reaches the other school
      post.set({ scene: T, camera: tCam });
      const on = { old: 0, new: 128.9 }, gr = { 'old-new': [126.7, 128.9] }; for (let i = 0; i < NC; i++) { on['o' + i] = 0; gr['o' + i + '-old'] = [0, .1]; big.pts['o' + i].base = 2.3 * B; }
      big.pts.old.base = 5 * B; big.pts.new.base = 6 * B; big.update(st, on, gr); thick(big, B);
      const look2 = camAt(tCam, [[126.4, [OLDS.x + 14, 40, OLDS.z + 44], [OLDS.x + 4, 8, OLDS.z + 2], 44, 'cut'], [129.5, [NEW.x - 6, 30, NEW.z + 44], [NEW.x - 3, 7, NEW.z], 42]], st);
      post.set({ focus: tCam.position.distanceTo(look2), aperture: .0002, maxblur: .002, bloom: .55 + .3 * beat, threshold: .8, radius: .6, sat: .86, tint: '#ffeedd', vig: .3 });
    } else {   // ═════ 新學校的教室 / the new classroom
      post.set({ scene: N, camera: nCam }); N.add(luke.obj); luke.obj.visible = true;
      const greet = st >= 134.3;
      NEWM.forEach(m => m.obj.visible = greet);
      const on = { far: 0, luke: 131.5 }, gr = { 'far-luke': [130.3, 131.6] }; [0, 1, 2].forEach(i => { on['n' + i] = 134.75 + i * .12; gr['n' + i + '-luke'] = [134.95 + i * .12, 135.4 + i * .12]; setBase(nNet, 'n' + i, .28 * B); });
      { const y = st < 132.1 ? 1.5 : st < 134.3 ? 1.36 : 1.6; nNet.pts.luke.p.y = y; nNet.pts.luke.s.position.y = y; }
      setBase(nNet, 'far', .01); setBase(nNet, 'luke', lerp(.16, .36, ease(prog(st, 133.6, 134.2))) * B); nNet.update(st, on, gr); thick(nNet, B);
      const happy = st >= HAPPY, blinkNow = Math.abs(st - HAPPY) < .07, eyes = blinkNow || luke.blinkAt(st, 7) ? 'blink' : happy ? 'happy' : 'sad';
      let caseInfo = { lift: 0, g: 0 };
      if (st < 132.1) {   // ── Luke 一個人坐在新教室（難過，左右看看）/ Luke alone in the new room
        lid.rotation.x = 0; const yaw = .38 * Math.sin((st - 129.5) * 1.5) * ease(prog(st, 129.7, 130.4)); lukeSit(st, yaw, -.22);
        luke.face.set(eyes, 'sad');
        camAt(nCam, [[129.5, [LK.x + 2.3, 1.95, LK.z - 3.7], [LK.x + .15, .85, LK.z - .1], 40, 'cut'], [132.1, [LK.x + 1.9, 1.8, LK.z - 3.2], [LK.x + .1, .85, LK.z - .1], 38]], st);
        post.set({ focus: nCam.position.distanceTo(V(LK.x, .9, LK.z)), aperture: .0012, sat: .98 }); fill(nFill, nCam, .9);
      } else if (st < 134.3) {   // ── #28 打開鉛筆盒、拿起紙條（對嘴）；看到紙條開心 / opens the case, picks up a note, sings; sad → happy
        caseInfo = lukeCase(st); luke.face.set(eyes, mouthAt(SONG.cues, st, LINES));
        camAt(nCam, [[132.1, [LK.x + .85, .98, LK.z - 1.4], [LK.x + .0, .8, LK.z - .3], 42, 'cut'], [134.3, [LK.x + .8, .97, LK.z - 1.32], [LK.x + .0, .82, LK.z - .3], 42]], st);
        post.set({ focus: nCam.position.distanceTo(V(LK.x, .95, LK.z - .2)), aperture: .0016 }); fill(nFill, nCam, 1.0);
      } else {   // ── 新同學過來打招呼 / the new classmates come over
        lid.rotation.x = -1.95;
        // Luke：轉頭看走過來的同學、左手揮手，右手的紙條放低 / turns to the newcomers, waves with the left hand
        const yaw = .42 * ease(prog(st, 134.35, 134.75)), replay = () => lukeSit(st, yaw, -.05, .1); replay();
        const R = rightOf(SRY), F = fwdOf(SRY), sh = luke.bones.LeftArm.getWorldPosition(V(0, 0, 0)), wv = ease(prog(st, 134.55, 134.9));
        const wave = sh.clone().addScaledVector(UP, .22).addScaledVector(R, -.12 + .06 * Math.sin((st - 134.55) * 13)).addScaledVector(F, .12);
        reach(luke, 'Left', wave, UP.clone().addScaledVector(R, .15 * Math.sin((st - 134.55) * 13)), F.clone(), V(-R.x, -.5, -R.z), wv, replay);
        reach(luke, 'Right', V(LK.x + .1, DT + .1, LK.z - .42), F.clone().addScaledVector(UP, .3), F.clone().negate().addScaledVector(UP, -.4), V(R.x, -.6, R.z)); curl(luke, 'Right', .45);
        luke.face.set(luke.blinkAt(st, 7) ? 'blink' : 'happy', mouthAt(SONG.cues, st, LINES));
        // Angela 樣的新同學（深藍外套）：走過來停下揮手 / walks in, stops, waves
        { const tw2 = Math.min(st, AW1) - AW1, p = AST.clone().addScaledVector(ADIR, NV * tw2), k = ease(prog(st, AW1, AW1 + .3)), ry = Math.atan2(ADIR.x, ADIR.z);
          nA.obj.position.copy(p); nA.obj.rotation.set(0, lerp(ry, faceTo(AST.x, AST.z, LK.x, LK.z) + .75, k), 0);
          nA.play('walk', st - AW0, { mix: k > 0 ? { name: 'wave', t: st - AW1 + .9, w: k } : null }); nA.face.set(nA.blinkAt(st, 11) ? 'blink' : 'happy', 'happy'); }
        // 紅衣男孩的新樣子（綠上衣）：開心跳一下 / a happy hop
        { const ry = faceTo(C2P.x, C2P.z, LK.x, LK.z) - .75, tj = st - 134.6, JD = nC2.clips.jump.duration, w = tj > 0 && tj < JD ? Math.min(1, tj / .2, (JD - tj) / .3) : 0;
          nC2.obj.position.copy(C2P); nC2.obj.rotation.set(0, ry, 0); nC2.play('idle', st + .6, { mix: w > 0 ? { name: 'jump', t: tj, w: ease(w) } : null }); nC2.face.set(nC2.blinkAt(st, 12) ? 'blink' : 'happy', 'happy'); }
        // 紫衣女孩的新樣子（青綠毛衣）：雙手舉高歡呼（和舊同學的揮手不同）/ cheers with both hands
        { const ry = 1.75, w = ease(prog(st, 134.45, 134.8));
          nC1.obj.position.copy(C1P); nC1.obj.rotation.set(0, ry, 0); nC1.play('idle', st + 1.1, { mix: { name: 'cheer', t: st - 134.3 + CH0, w: .85 } }); nC1.face.set(nC1.blinkAt(st, 13) ? 'blink' : 'happy', 'happy'); }
        camAt(nCam, [[134.3, [LK.x + .6, 1.45, LK.z - 3.0], [LK.x + .05, .98, LK.z - .2], 40, 'cut'], [136.0, [LK.x + .55, 1.43, LK.z - 2.8], [LK.x + .05, 1.0, LK.z - .2], 39]], st);
        post.set({ focus: nCam.position.distanceTo(V(LK.x, 1.0, LK.z)), aperture: .0008 }); fill(nFill, nCam, .9);
      }
      // 紙條：第一張拿在 Luke 右手；其他從鉛筆盒飄出來，停在他兩旁（不擋臉）
      { const R = V(1, 0, 0).applyQuaternion(nCam.quaternion); R.y = 0; R.normalize();
        notes.forEach((m, i) => { if (i === 0) { m.visible = st >= 132.1; if (!m.visible) return;
            if (st < 134.3 && caseInfo.g <= 0 || st < GRAB0) { m.position.copy(PC).add(V(.04, .012, .005)); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.setScalar(1); m.visible = st >= LID1 - .1; return; }
            holdNote(m, luke, 'Right', UP.clone().lerp(fwdOf(SRY).negate().addScaledVector(UP, 1.2), st < 134.3 ? caseInfo.lift : 1)); return; }
          const t0 = 133.3 + i * .18, k = prog(st, t0, t0 + 1.2), e = easeOut(k), side = [0, 1, -1, -1, 1, 1][i], row = [0, 0, 0, 1, 1, 2][i]; m.visible = st >= 132.1 && st < 134.3 && k > 0;
          const bob = .012 * Math.sin(st * 2.4 + i * 1.7) * e, sp = side * (.08 + (.42 + row * .1) * e);
          m.position.set(PC.x + R.x * sp, PC.y + .03 + (.3 + row * .22 + (i % 2) * .07) * e + bob + .08 * Math.sin(k * Math.PI), PC.z + R.z * sp + .04 * e);
          m.quaternion.copy(nCam.quaternion); m.rotateZ(side * (.22 - .08 * row) + .06 * Math.sin(st * 2 + i)); m.scale.setScalar(.35 + .65 * e); }); }
      if (DBG === 'seat') { nCam.position.set(LK.x + 1.1, .55, LK.z - .05); nCam.fov = 55; nCam.updateProjectionMatrix(); nCam.lookAt(LK.x, .45, LK.z - .05); post.set({ aperture: 0 }); }
      if (DBG === 'mates') { NEWM.forEach((m, i) => { m.obj.visible = true; m.obj.position.set(LK.x - 1 + i * .9, 0, LK.z - 1.6); m.obj.rotation.set(0, Math.PI, 0); m.play('idle', 0); m.face.set('happy', 'happy'); }); nCam.position.set(LK.x - .1, 1.0, LK.z - 4.2); nCam.fov = 34; nCam.updateProjectionMatrix(); nCam.lookAt(LK.x - .1, .8, LK.z - 1.6); post.set({ aperture: 0 }); }
    }
    post.render();
  }
  function playSadA(st) { ang.play('idle', st, { mix: { name: 'sad', t: st, w: .45 } }); }
  return { dur: DUR, songStart: S0, frame, keys };
}
function CAST_TOP(ch) { return ch.code === 'TT' ? 1.62 : 1.45; }
