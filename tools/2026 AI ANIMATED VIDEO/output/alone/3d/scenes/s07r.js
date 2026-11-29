// s07r — s07 的骨架人物版（全曲 136.0–155.5 s；本地秒 t＝全曲秒 − 136.0）情境 5：搬家 → 視訊 → 火車站重逢
//   （11/29 改）#29：家裡的轎車在前、搬家公司貨車在後；Angela 坐轎車右後座、搖下車窗揮手，Kai 追轎車；不再有人坐貨車。
//   #29 136.14 → 貨車發動，Angela（AT）在車窗裡揮手（sad、對嘴）；Kai（KT）路邊揮手 → 用 run 追幾步（照步幅速度）→ 停下來揮手（sad、對嘴）；線被拉長
//   #30 141.26 → 紙箱房間：Angela 坐在紙箱上（sit 對到箱面，前面一疊紙箱擋住下半身，頭低、sad）；平板響 → 抬頭 →（越肩鏡頭）Kai 來電 →
//                                                  雙手拿起平板（armIK 握住程式畫的平板）→ happy、對嘴 → 站起來（sit 淡接 idle）
//   #31 145.86 → 群組視訊：每格是骨架角色半身即時算繪（KT MT LT C1T C2T TT），上線時揮手、happy、一起對嘴；Angela 站著拿平板、揮手、對嘴
//   #32 150.9 → 月台：Kai、Angela 用 run 跑向對方、接近時減速、擁抱（armIK 手放到對方背後）→ 大家站在一起：兩人互搭背，其他人 cheer／wave，主角一起對嘴
// 同一個骨架角色在不同場景間每格重新 add（一個角色同一時間只在一個場景），所以 7 套模型就夠。
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, camAt, lightRig, skyDome, setSky, mountain, W, H } from '../engine/world.js';
import { town, lightNet, box, glowTex } from './sets.js';
import { loadCast, playSad, armIK, orientHand, palmPos, mouthAt, aim, skinnedWorld } from '../engine/rig.js';

const S0 = 136.0, DUR = 19.5;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const T_ROOM = 141.26, T_GRID = 145.6, T_STN = 150.9;
const L29 = [136.14, 141.26], L30 = [141.26, 145.6], L31 = [145.86, 150.9], L32 = [150.9, 155.5];
const inL = (st, L, from = -1) => st >= Math.max(L[0] - .05, from) && st < L[1] + .1;
const UP = V(0, 1, 0), fwdOf = ry => V(Math.sin(ry), 0, Math.cos(ry)), sideOf = ry => V(Math.cos(ry), 0, -Math.sin(ry));   // side＝角色的左手邊
const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const DBG = new URLSearchParams(location.search).get('dbg') === '1', CAMQ = (new URLSearchParams(location.search).get('cam') || '').split('_').filter(Boolean).map(Number);   // 檢查用：?cam=x_y_z_tx_ty_tz_fov
// 視訊格子（2D）：平板外框和 3×2 格子的位置 / the 2D tablet frame and its 3×2 tiles
const TAB = { x: 44, y: 34, w: 1290, h: 780 }, TW = 396, TH = 314, GAP = 12, PW = 594, PH = 471;   // PW×PH＝每格即時算繪的大小（1.5 倍）
const tileXY = i => [TAB.x + 27 + GAP + (i % 3) * (TW + GAP), TAB.y + 24 + 58 + GAP + Math.floor(i / 3) * (TH + GAP)];
const TILES = [['Kai', 'KT', '#bfe0ff', 145.6, 143.6], ['Mandy', 'MT', '#ffe6a8', 146.3], ['Luke', 'LT', '#c8efc6', 147.0],
  ['Classmate', 'C1T', '#ecd2ff', 147.8], ['Classmate', 'C2T', '#ffd0c4', 148.5], ['Teacher', 'TT', '#cfeee6', 149.3]];

// 紙箱：盒子＋封箱膠帶 / a cardboard box with a tape strip
function carton(w, h, d, x, y0, z, ry = 0, col = '#c79d6e') {
  const g = new THREE.Group(); g.add(box(w, h, d, std(col, { roughness: .95 }), 0, h / 2, 0));
  g.add(box(w * .16, .004, d + .004, std('#e6cfa6'), 0, h + .001, 0), box(w * .16, h * .3, .004, std('#e6cfa6'), 0, h * .85, d / 2 + .001));
  g.position.set(x, y0, z); g.rotation.y = ry; return g;
}
// 搬家貨車（車頭朝 +x；副駕駛座的窗在 +z 側，是開著的洞）/ the moving van: heads +x, open passenger window on the +z side
function makeTruck() {
  const g = new THREE.Group(), body = std('#d6d0c2'), cab = std('#2f9488'), dark = std('#2a2c36'), inner = std('#7a84a0'), T = .06;
  g.add(box(6.2, .22, 1.8, dark, 0, .62, 0));
  g.add(box(4.1, 2.3, 2.3, body, -1.05, 1.9, 0), box(4.12, .28, 2.32, cab, -1.05, 1.35, 0));
  for (const z of [-.85, .85]) g.add(box(.03, .22, .28, new THREE.MeshStandardMaterial({ color: '#ff5040', emissive: '#ff3020', emissiveIntensity: 1.6 }), -3.115, 1.0, z));
  g.add(box(.03, 1.9, .03, dark, -3.11, 1.95, 0));
  g.add(box(1.9, T, 2.2, cab, 2.05, 2.35, 0), box(1.9, T, 2.2, dark, 2.05, .58, 0), box(T, 1.8, 2.2, cab, 1.13, 1.45, 0), box(1.9, 1.8, T, cab, 2.05, 1.45, -1.07));
  g.add(box(1.9, .67, T, cab, 2.05, .885, 1.07), box(1.9, .27, T, cab, 2.05, 2.215, 1.07), box(.2, .86, T, cab, 1.2, 1.65, 1.07), box(.2, .86, T, cab, 2.9, 1.65, 1.07));
  g.add(box(.012, .62, .012, dark, 1.34, .9, 1.103), box(.14, .03, .03, std('#d8d8d8', { metalness: .5, roughness: .4 }), 1.52, 1.1, 1.11));
  g.add(box(T, .75, 2.2, cab, 2.97, .925, 0), box(T, .15, 2.2, cab, 2.97, 2.275, 0), box(T, .9, .1, cab, 2.97, 1.75, 1.05), box(T, .9, .1, cab, 2.97, 1.75, -1.05));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(.02, .9, 2.0), new THREE.MeshStandardMaterial({ color: '#27405e', transparent: true, opacity: .55, roughness: .2 })); glass.position.set(2.97, 1.75, 0); g.add(glass);
  g.add(box(1.76, 1.7, .02, inner, 2.05, 1.45, -1.03), box(.02, 1.7, 2.06, inner, 1.17, 1.45, 0), box(1.5, .42, 1.15, std('#3d4660'), 2.0, .82, -.42));
  g.add(box(.14, .2, 2.26, dark, 3.03, .62, 0), box(.05, .22, .1, dark, 2.9, 1.78, 1.18));
  for (const z of [-.75, .75]) g.add(box(.03, .16, .3, new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#ffe9a0', emissiveIntensity: 1.5 }), 3.005, .95, z));
  const wheels = [], tyre = std('#1c1c22', { roughness: .95 }), hub = std('#b8bcc4', { metalness: .4, roughness: .5 });
  for (const x of [2.0, -1.9]) for (const z of [-.98, .98]) { const w = new THREE.Group(); w.position.set(x, .42, z);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 20), tyre); c.rotation.x = Math.PI / 2; c.castShadow = true; w.add(c);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .32, 12), hub); h.rotation.x = Math.PI / 2; w.add(h); w.add(box(.3, .05, .33, dark, 0, 0, 0)); g.add(w); wheels.push(w); }
  // 11/29 老師：小女孩不坐貨車 → 貨車只有搬家公司的司機，車窗改深色玻璃、駕駛艙不打燈
  const tint = new THREE.MeshStandardMaterial({ color: '#1d2a3a', roughness: .15, metalness: .3, transparent: true, opacity: .9 });
  { const gw = new THREE.Mesh(new THREE.BoxGeometry(1.5, .86, .02), tint); gw.position.set(2.05, 1.65, 1.07); g.add(gw); }
  g.userData.wheels = wheels; return g;
}

// 家裡的轎車（11/29 老師：搬家＝家人的轎車在前、搬家公司貨車在後）。車頭朝 +x；右後窗（+z 側）搖下來，其他車窗是深色玻璃，看不到駕駛。
// 回傳 g.userData：wheels、seat（右後座在車子座標裡的位置：x、地板 y、z）
function makeCar() {
  const g = new THREE.Group(), paint = std('#6f9fd8', { roughness: .45, metalness: .15 }), dark = std('#23252e'), trim = std('#d9dde4', { roughness: .4, metalness: .4 }), inner = std('#3a3f52');
  const tint = new THREE.MeshStandardMaterial({ color: '#16202e', roughness: .12, metalness: .3, transparent: true, opacity: .92 });
  g.add(box(4.4, .58, 1.8, paint, 0, .64, 0));                                   // 車身下半（y .35–.93）
  g.add(box(4.42, .06, 1.82, trim, 0, .93, 0));                                  // 腰線
  g.add(box(2.7, .07, 1.72, paint, -.3, 1.58, 0));                               // 車頂
  for (const [x, w] of [[1.03, .09], [-.27, .1], [-1.62, .12]]) for (const z of [-.86, .86]) g.add(box(w, .62, .06, paint, x, 1.26, z));   // A、B、C 柱
  for (const z of [-.86, .86]) g.add(box(2.7, .05, .06, paint, -.3, .98, z));     // 窗下緣
  // 車窗：前擋、後擋、左側兩扇、右前都是深色；右後（+z、x −1.57…−.32）是開著的洞
  const glass = (w, h, d, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tint); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); };
  glass(.03, .58, 1.66, 1.12, 1.27, 0); glass(.03, .56, 1.66, -1.72, 1.27, 0);
  glass(1.21, .56, .02, .38, 1.27, -.86); glass(1.25, .56, .02, -.95, 1.27, -.86); glass(1.21, .56, .02, .38, 1.27, .86);
  g.add(box(.5, .02, .02, dark, -.95, 1.0, .87));                                 // 搖下來的玻璃上緣
  // 車內：深色內裝、後座椅（座面高 .64＝地板 .35＋.29）、前座椅背（擋住 Angela 的腿）
  g.add(box(2.6, .02, 1.66, inner, -.3, .36, 0), box(.02, .6, 1.66, inner, -1.68, 1.26, 0), box(2.6, .02, 1.66, inner, -.3, 1.54, 0), box(2.6, .6, .02, inner, -.3, 1.26, -.84));
  g.add(box(.5, .29, 1.5, std('#4a4f62'), -.95, .5, 0), box(.14, .55, 1.5, std('#4a4f62'), -1.25, .92, 0), box(.14, .62, .62, std('#4a4f62'), -.05, .95, .4), box(.14, .62, .62, std('#4a4f62'), -.05, .95, -.4));
  for (const z of [-.62, .62]) { g.add(box(.03, .14, .3, new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#ffe9a0', emissiveIntensity: 1.5 }), 2.215, .8, z));
    g.add(box(.03, .14, .3, new THREE.MeshStandardMaterial({ color: '#ff5040', emissive: '#ff3020', emissiveIntensity: 1.4 }), -2.215, .82, z)); }
  g.add(box(.08, .16, 1.84, dark, 2.2, .47, 0), box(.08, .16, 1.84, dark, -2.2, .47, 0));   // 保險桿
  const wheels = [], tyre = std('#1c1c22', { roughness: .95 }), hub = std('#c4c8d0', { metalness: .4, roughness: .45 });
  for (const x of [1.38, -1.38]) for (const z of [-.83, .83]) { const w = new THREE.Group(); w.position.set(x, .34, z);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .24, 20), tyre); c.rotation.x = Math.PI / 2; c.castShadow = true; w.add(c);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .26, 12), hub); h.rotation.x = Math.PI / 2; w.add(h); w.add(box(.26, .04, .27, dark, 0, 0, 0)); g.add(w); wheels.push(w); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { wheels, seat: V(-.95, .35, .4) };
  return g;
}

// ── 骨架工具（場景自己的；rig.js 不動）──
// 走路／跑步的步幅速度（公尺／秒）：照這個速度前進，腳才不滑
function stepSpeed(ch, name) { let mn = 1e9, mx = -1e9; const v = V(0, 0, 0); ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0);
  for (let i = 0; i < 40; i++) { ch.play(name, ch.clips[name].duration * i / 40); ch.bones.LeftFoot.getWorldPosition(v); mn = Math.min(mn, v.z); mx = Math.max(mx, v.z); } return 2 * (mx - mn) / ch.clips[name].duration; }
// ∫ prof(u) du（a→b），固定步長數值積分；每格都從頭算，不累加狀態
function integ(prof, a, b) { if (b <= a) return 0; const n = Math.max(1, Math.ceil((b - a) * 120)), h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += prof(a + (i + .5) * h); return s * h; }
// 頭往前低 th 弧度（保留動作本身的頭部擺動）；轉頭 yaw 弧度
const _n = V(0, 0, 0), _h = V(0, 0, 0), _qa = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qb = new THREE.Quaternion();
function headDown(ch, ry, th) { if (Math.abs(th) < 1e-4) return; const N = ch.bones.Neck, Hd = ch.bones.Head; N.updateWorldMatrix(true, true); N.getWorldPosition(_n); Hd.getWorldPosition(_h);
  aim(N, Hd, _h.sub(_n).normalize().applyAxisAngle(sideOf(ry), th)); }
function turnBone(b, axis, ang) { if (Math.abs(ang) < 1e-4) return; b.updateWorldMatrix(true, false); _qa.setFromAxisAngle(axis, ang); b.parent.getWorldQuaternion(_qp); b.getWorldQuaternion(_qb);
  b.quaternion.copy(_qp.invert().multiply(_qa.multiply(_qb))); b.updateWorldMatrix(false, true); }
// 手掌碰到 palmT（世界座標）：先用完整 IK 修三次找手腕位置（s03r 的做法），回傳手腕目標
const _pc = V(0, 0, 0);
function solveGrip(ch, side, palmT, fingers, palm, pole) { const tg = palmT.clone().addScaledVector(fingers, -.05);
  for (let i = 0; i < 4; i++) { armIK(ch, side, tg, pole); orientHand(ch, side, fingers, palm); tg.add(palmT.clone().sub(palmPos(ch, side, _pc))); } return tg; }
function applyGrip(ch, side, tg, fingers, palm, pole, k) { if (k <= 0) return; armIK(ch, side, tg, pole, k); orientHand(ch, side, fingers, palm, k); }

export async function setup({ renderer }) {
  // ════════ 骨架角色（7 套，場景之間共用）════════
  const tmp = new THREE.Scene();
  const kai = await loadCast(tmp, 'KT', ['idle', 'wave', 'run', 'sad', 'cheer']);
  const ang = await loadCast(tmp, 'AT', ['idle', 'wave', 'run', 'sad', 'sit', 'cheer']);
  const CAST = { KT: kai, AT: ang };
  for (const c of ['MT', 'LT', 'C1T', 'C2T', 'TT']) CAST[c] = await loadCast(tmp, c, ['idle', 'wave', 'cheer']);
  const VK = stepSpeed(kai, 'run'), VA = stepSpeed(ang, 'run');
  // 動作本身的平均位移（cheer 會往後退約 0.25 m）：站位扣掉它，人才站在指定的位置、腳不滑
  const OFF = {}; for (const [code, ch] of Object.entries(CAST)) { OFF[code] = {}; ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0); ch.play('idle', 0); const h0 = ch.bones.Hips.getWorldPosition(V(0, 0, 0));
    for (const a of ['cheer', 'wave']) { const d = ch.clips[a].duration, m = V(0, 0, 0); for (let i = 0; i < 20; i++) { ch.play(a, d * i / 20); m.add(ch.bones.Hips.getWorldPosition(V(0, 0, 0)).sub(h0)); } m.multiplyScalar(1 / 20); OFF[code][a] = m; } }
  const placeA = (ch, scene, a, x, z, ry) => { const o = OFF[ch.code][a] || V(0, 0, 0), c = Math.cos(ry), s = Math.sin(ry); put(ch, scene, x - (o.x * c + o.z * s), 0, z - (-o.x * s + o.z * c), ry); };
  const SEED = { KT: 1, AT: 2, MT: 3, LT: 4, C1T: 5, C2T: 6, TT: 7 };
  // 臉：眼睛會眨；sing＝[句子]（在那句裡就對嘴，其餘時間照 mouth）
  function faceOf(ch, st, eyes, mouth, sing = null, from = -1) {
    const bl = ch.blinkAt(st, SEED[ch.code]); let m = mouth;
    if (sing && inL(st, sing, from)) m = mouthAt(SONG.cues, st, [sing[0]]);
    ch.face.set(bl ? 'blink' : eyes, m);
  }
  const put = (ch, scene, x, y, z, ry) => { scene.add(ch.obj); ch.obj.visible = true; ch.obj.position.set(x, y, z); ch.obj.rotation.set(0, ry, 0); };

  // ════════ 視訊小畫面：每格一個骨架角色半身，即時算繪到小畫布 / live call tiles ════════
  const PS = new THREE.Scene(); PS.add(new THREE.HemisphereLight('#ffffff', '#b8a898', 1.5));
  { const dl = new THREE.DirectionalLight('#fff4e0', 1.8); dl.position.set(8, 2.5, 3); dl.target.position.set(15, 1, 0); PS.add(dl, dl.target); }
  const tileCv = [], pCams = [];
  TILES.forEach(([, code, bg], i) => { const bd = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), new THREE.MeshBasicMaterial({ color: bg, toneMapped: false })); bd.position.set(i * 6, 1.2, -1.1); PS.add(bd);
    const hk = (CAST[code].code === 'TT' ? 1.62 : 1.45) / 1.45, cam = new THREE.PerspectiveCamera(30, PW / PH, .05, 20); cam.position.set(i * 6, 1.18 * hk, 1.85 * hk); cam.lookAt(i * 6, 1.05 * hk, 0); pCams.push(cam);
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; tileCv.push(cv); });
  // 第 i 格：上線時揮手 2.2 秒再回到 idle；happy；唱第 31 句（Kai 也唱第 30 句後半）
  function poseTile(i, st) { const [, code, , t0, call] = TILES[i], ch = CAST[code], w0 = call || t0;
    put(ch, PS, i * 6, 0, 0, (i % 2 ? -.12 : .12));
    const u = st - w0, w = u < 0 ? 0 : u < .3 ? ease(u / .3) : u < 2.0 ? 1 : 1 - ease(clamp((u - 2.0) / .4));
    ch.play('idle', st + i * .9, { mix: w > 0 ? { name: 'wave', t: u + .2, w } : null });
    const sing = i === 0 && st < L31[0] - .1 ? L30 : L31, from = i === 0 && sing === L30 ? 143.4 : -1;
    faceOf(ch, st, 'happy', 'happy', i < 3 || i === 0 ? sing : null, from);
  }
  function renderTiles(st, ids) {
    renderer.setRenderTarget(null); renderer.setScissorTest(true);
    for (const i of ids) { poseTile(i, st); const vx = (i % 3) * PW, vy = H - (Math.floor(i / 3) + 1) * PH;
      renderer.setViewport(vx, vy, PW, PH); renderer.setScissor(vx, vy, PW, PH); renderer.render(PS, pCams[i]);
      const g = tileCv[i].getContext('2d'); g.clearRect(0, 0, PW, PH); g.drawImage(renderer.domElement, vx, H - vy - PH, PW, PH, 0, 0, PW, PH); }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  }

  // ════════ T. 街道：搬家貨車 / the street and the moving van ════════
  const T = new THREE.Scene(); T.background = C('#161c40'); T.fog = new THREE.Fog('#1a2046', 50, 220);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 900);
  tw.group.traverse(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && Math.abs(o.position.y - 3.2) < .01 && o.position.x > 0 && o.position.x < 42) T.add(box(.09, 3.1, .09, std('#3a3d48'), o.position.x, 1.55, o.position.z)); });
  T.add(box(14.4, .12, 1.7, std('#5d6270'), 15, .06, 7.45));   // 人行道 / sidewalk
  const truck = makeTruck(); T.add(truck); const TZ = 5.4, KP = V(15.95, .12, 7.9);
  const car = makeCar(); T.add(car); const carInL = new THREE.PointLight('#ffe2c0', 0, 1.6, 2); car.add(carInL); carInL.position.set(-.75, 1.4, .35);   // 車內小燈：照得到 Angela 的臉
  [[13.2, 7.6, .5, .4, .2], [13.75, 7.75, .42, .34, -.3], [13.35, 7.65, .36, .3, .5]].forEach(([x, z, w, h, ry], i) => T.add(carton(w, h, w * .8, x, i === 2 ? .52 : .12, z, ry)));
  const lampL = new THREE.PointLight('#ffd9a8', 0, 11, 1.6); T.add(lampL); const faceL = new THREE.PointLight('#ffe6cc', 0, 8, 1.6); T.add(faceL);
  const nearN = lightNet(T, { size: .5, width: .014 }); nearN.point('kai', V(0, 0, 0), '#9fd0ff'); nearN.point('ang', V(0, 0, 0), '#ffb070'); nearN.line('kai', 'ang');
  // 車隊：轎車在前（Angela 的窗一開始正對 Kai），貨車跟在後面，晚 0.25 秒起步
  const carX = st => 16.9 + .95 * Math.pow(Math.max(0, st - 137.2), 2), truckX = st => 10.45 + .9 * Math.pow(Math.max(0, st - 137.45), 2);
  // Kai 追車：137.95 起跑（0.2 秒加速）、138.85 開始減速、139.3 停下來揮手
  const KR0 = 137.95, kRun = st => st < KR0 ? 0 : st < KR0 + .2 ? ease((st - KR0) / .2) : st < 138.85 ? 1 : 1 - ease(prog(st, 138.85, 139.3));
  const ANG_IN = car.userData.seat.clone().add(V(0, .072, 0)), ANG_RY = Math.PI / 2 - .55;   // Angela 坐右後座（轎車座標），身體轉向車窗
  function streetCast(st) {
    const cx = carX(st), tx = truckX(st), AW = V(cx + ANG_IN.x, 0, TZ + ANG_IN.z);
    // Kai
    const r = kRun(st), d = VK * integ(kRun, KR0, st), kx = KP.x + d, ry0 = yawTo(KP.x, KP.z, KP.x + 2.05 - 1.0, TZ + .6), ryR = Math.PI / 2 - .05;
    const ryS = yawTo(kx, KP.z, AW.x, AW.z), ry = st < KR0 ? ry0 : st < 139.3 ? lerp(ry0, ryR, ease(prog(st, KR0, KR0 + .25))) : lerp(ryR, ryS, ease(prog(st, 139.3, 139.7)));
    put(kai, T, kx, KP.y, KP.z, ry);
    kai.play('run', d / VK, { mix: { name: 'wave', t: st - 136 + (st > 139.3 ? .3 : 0), w: 1 - r } });
    faceOf(kai, st, 'sad', 'sad', L29, 138.88);
    // Angela（貨車的子物件）：面向窗外、轉向 Kai 揮手，sad，唱第 29 句
    car.add(ang.obj); ang.obj.visible = true; ang.obj.position.copy(ANG_IN); ang.obj.rotation.set(0, ANG_RY, 0);
    ang.play('sit', st);
    // 右手伸到搖下的車窗邊揮（手腕在窗框內側、比窗下緣高），頭轉向 Kai
    ang.inner.updateWorldMatrix(true, true); const sh = ang.bones.RightArm.getWorldPosition(V(0, 0, 0));
    const w = Math.sin((st - 135.6) * 2 * Math.PI * 1.6), wl = car.localToWorld(V(-.95 + .09 * w, 1.33, .74));
    armIK(ang, 'Right', wl, V(0, -1, -.3)); orientHand(ang, 'Right', V(.15 * w, 1, .15), V(0, 0, 1));
    const kd = V(kx, 1.2, KP.z).sub(ang.bones.Head.getWorldPosition(V(0, 0, 0))), yaw = clamp(Math.atan2(kd.x, kd.z) - ANG_RY, -.7, .7);
    turnBone(ang.bones.Neck, UP, yaw * .6); turnBone(ang.bones.Head, UP, yaw * .4);
    faceOf(ang, st, 'sad', 'sad', L29);
    return { tx, cx, AW, kx };
  }

  // ════════ B. 新家：滿屋紙箱 / the new home, full of boxes ════════
  const B = new THREE.Scene(); B.background = C('#10142c');
  { const wl = std('#b9b4c4'), fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), std('#8d7460', { roughness: .8 })); fl.rotation.x = -Math.PI / 2; fl.position.z = .5; fl.receiveShadow = true; B.add(fl);
    B.add(box(.12, 2.7, 6, wl, -2.56, 1.35, .5), box(.12, 2.7, 6, wl, 2.56, 1.35, .5), box(5.2, 2.7, .12, wl, 0, 1.35, 3.56), box(5.2, .12, 6, wl, 0, 2.76, .5));
    B.add(box(.6, 2.7, .12, wl, -2.2, 1.35, -2.26), box(3.2, 2.7, .12, wl, .9, 1.35, -2.26), box(1.2, 1.0, .12, wl, -1.3, .5, -2.26), box(1.2, .6, .12, wl, -1.3, 2.4, -2.26));
    const fr = std('#ece6da'); B.add(box(1.3, .05, .16, fr, -1.3, .99, -2.22), box(1.24, .04, .05, fr, -1.3, 2.1, -2.24), box(.04, 1.1, .05, fr, -1.9, 1.55, -2.24), box(.04, 1.1, .05, fr, -.7, 1.55, -2.24), box(.03, 1.1, .04, fr, -1.3, 1.55, -2.24));
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({ color: '#1a2350' })); sky.position.set(-1.3, 2, -9); B.add(sky);
    const mo = new THREE.Mesh(new THREE.CircleGeometry(.42, 32), new THREE.MeshBasicMaterial({ color: '#f4ecc8' })); mo.position.set(-1.05, 3.1, -8.9); B.add(mo);
    const ST = [[.6, .45, .5, 1.75, 0, -1.8, .05], [.55, .4, .45, 1.72, .45, -1.82, -.12], [.5, .36, .42, 1.76, .85, -1.8, .2], [.7, .5, .55, .85, 0, -1.82, 0], [.55, .42, .45, .82, .5, -1.84, .15], [.62, .46, .5, .05, 0, -1.84, -.06],
      [.6, .45, .5, -2.15, 0, -1.2, 1.57], [.5, .4, .45, -2.17, .45, -1.22, 1.45], [.66, .5, .55, -2.12, 0, -.35, 1.6], [.6, .44, .5, -2.14, 0, .5, 1.5], [.5, .38, .42, -2.15, .44, .48, 1.7], [.45, .34, .4, -2.16, .5, -.37, 1.5],
      [.6, .45, .5, 2.15, 0, 1.6, 1.57], [.52, .4, .45, 2.16, .45, 1.62, 1.7], [.64, .48, .52, 2.12, 0, 2.4, 1.5], [.5, .36, .44, -1.2, 0, 1.9, .5], [.56, .42, .46, -1.15, 0, -1.55, .3], [.44, .32, .38, -1.12, .42, -1.57, -.2]];
    ST.forEach(([w, h, d, x, y, z, ry], i) => B.add(carton(w, h, d, x, y, z, ry, ['#c79d6e', '#bd9263', '#cfa87a'][i % 3])));
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, 1.5, 14), std('#b0566a')); rug.rotation.z = .12; rug.position.set(2.3, .78, -1.0); rug.castShadow = true; B.add(rug);
    B.add(new THREE.HemisphereLight('#8f9cdc', '#4a3c44', 1.7)); }
  const moonB = new THREE.DirectionalLight('#a8baff', 1.6); moonB.position.set(-3, 5, -7); moonB.target.position.set(.4, .4, .4); moonB.castShadow = true; moonB.shadow.mapSize.set(2048, 2048);
  Object.assign(moonB.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 20 }); moonB.shadow.bias = -.0004; B.add(moonB, moonB.target);
  const bFill = new THREE.PointLight('#e6e9ff', 0, 7, 2); B.add(bFill); const tabL = new THREE.PointLight('#d6e8ff', 0, 3.2, 2); B.add(tabL);
  const bCam = new THREE.PerspectiveCamera(38, 16 / 9, .05, 100);
  // Angela 坐的紙箱（箱面高＝sit 動作的屁股高度）；前面一疊紙箱（上面放平板）擋住她的腿和裙子
  const A0 = V(0, 0, 0), ARY = -.25, AF = fwdOf(ARY), AS = sideOf(ARY), SIT_Y = .072, SEAT_H = .292;
  { const seat = carton(.5, SEAT_H, .44, A0.x, 0, A0.z, ARY); B.add(seat);
    const s0 = A0.clone().addScaledVector(AF, .6); B.add(carton(.52, .3, .38, s0.x, 0, s0.z, ARY + .04), carton(.46, .25, .36, s0.x + AF.x * .01, .3, s0.z + AF.z * .01, ARY - .05, '#bd9263'));
    const pr = A0.clone().addScaledVector(AF, .56).addScaledVector(AS, .13); B.add(carton(.16, .1, .12, pr.x, .55, pr.z, ARY, '#cfa87a')); }
  // 平板（程式畫）：本體＋螢幕；局部 x＝螢幕右、y＝螢幕上、z＝螢幕朝向 / the tablet: local z is the screen normal
  const scv = document.createElement('canvas'); scv.width = 640; scv.height = 448; const sg = scv.getContext('2d'), sTex = new THREE.CanvasTexture(scv); sTex.colorSpace = THREE.SRGBColorSpace; sTex.anisotropy = 8;
  const tab = new THREE.Group(); B.add(tab); tab.add(box(.27, .19, .012, std('#22242c', { roughness: .5 }), 0, 0, 0));
  { const scr = new THREE.Mesh(new THREE.PlaneGeometry(.246, .172), new THREE.MeshBasicMaterial({ map: sTex, color: '#b8b8b8' })); scr.position.z = .0065; tab.add(scr); }   // 11/29 主程式：螢幕壓暗，光暈才不會把她胸口打成一團白
  const TBW = .135;   // 半寬（手握的邊）
  function tabQuat(nrm, rightHint) { const z = nrm.clone().normalize(), x = rightHint.clone().addScaledVector(z, -rightHint.dot(z)).normalize(), y = z.clone().cross(x);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
  // 放在紙箱堆上（靠著小紙箱，螢幕朝她、往上仰 15 度）
  const REST_P = A0.clone().addScaledVector(AF, .43).addScaledVector(AS, .13).add(V(0, .55 + .092, 0)), REST_Q = tabQuat(AF.clone().negate().multiplyScalar(Math.cos(.26)).add(UP.clone().multiplyScalar(Math.sin(.26))), AS.clone().negate());
  function drawScreen(st) {   // 平板螢幕：黑 → 來電（Kai）→ 接通（Kai 的即時畫面）
    const g = sg, w = 640, h = 448; g.fillStyle = '#0a0c14'; g.fillRect(0, 0, w, h);
    if (st >= 142.45 && st < 143.6) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#27407a'); gr.addColorStop(1, '#15203f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) { const k = ((st - 142.45) * 1.6 + i / 3) % 1; g.strokeStyle = `rgba(160,230,180,${.8 * (1 - k)})`; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, 170, 92 + k * 80, 0, 7); g.stroke(); }
      g.save(); g.beginPath(); g.arc(w / 2, 170, 92, 0, 7); g.clip(); g.drawImage(tileCv[0], PW * .22, 0, PW * .56, PW * .56, w / 2 - 92, 78, 184, 184); g.restore();
      g.fillStyle = '#fff'; g.font = '800 62px "Comic Relief",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Kai', w / 2, 318);
      g.font = '800 34px "Comic Relief",sans-serif'; g.fillStyle = '#bfe8c8'; g.fillText('video call...', w / 2, 378);
    } else if (st >= 143.6) { const sh = PW * h / w; g.drawImage(tileCv[0], 0, (PH - sh) / 2, PW, sh, 0, 0, w, h);
      g.fillStyle = 'rgba(20,24,40,.72)'; g.beginPath(); g.roundRect(18, h - 78, 150, 58, 29); g.fill(); g.fillStyle = '#5fe07a'; g.beginPath(); g.arc(46, h - 49, 11, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '800 38px "Comic Relief",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Kai', 68, h - 47); }
    sTex.needsUpdate = true;
  }
  // 時間點：抬頭 142.55、伸手 143.95、拿起 144.2–144.55、換開心 144.28、站起來 144.75–145.35、揮手（Mandy 上線）146.35–147.6
  const RING = 142.45, REACH0 = 143.95, LIFT0 = 144.2, LIFT1 = 144.55, STAND0 = 144.75, STAND1 = 145.35, WAVE0 = 146.35, WAVE1 = 147.6;
  const _hd = V(0, 0, 0);
  // 拿在手上的位置：頭（Head 骨）前 0.28、下 0.13，螢幕朝她的臉
  function holdPose(st) { ang.bones.Head.getWorldPosition(_hd); const p = _hd.clone().addScaledVector(AF, .3).add(V(0, -.2, 0)), face = _hd.clone().add(V(0, .12, 0));
    return { p, q: tabQuat(face.sub(p), AS.clone().negate()) }; }
  function angRoom(st) {
    put(ang, B, A0.x, 0, A0.z, ARY);
    const wSt = ease(prog(st, STAND0, STAND1)), wv = st < WAVE0 ? 0 : st < WAVE0 + .3 ? ease((st - WAVE0) / .3) : st < WAVE1 - .35 ? 1 : 1 - ease(prog(st, WAVE1 - .35, WAVE1));
    const th = st < RING + .1 ? .32 : st < 142.9 ? lerp(.32, .08, ease(prog(st, RING + .1, 142.9))) : st < REACH0 ? .1 : st < LIFT1 ? lerp(.1, .22, ease(prog(st, REACH0, LIFT0))) : lerp(.22, .12, ease(prog(st, LIFT1, STAND1)));
    const base = () => { ang.obj.position.y = SIT_Y * (1 - wSt);
      if (wSt <= 0) ang.play('sit', st); else if (wSt < 1) ang.play('sit', st, { mix: { name: 'idle', t: st, w: wSt } });
      else ang.play('idle', st, { mix: wv > 0 ? { name: 'wave', t: st - WAVE0 + .25, w: wv } : null });
      const lean = .24 * ease(prog(st, REACH0 - .1, LIFT0)) * (1 - ease(prog(st, LIFT0 + .05, LIFT1 + .15)));   // 伸手拿的時候上身往前傾
      turnBone(ang.bones.Spine1, AS, lean); headDown(ang, ARY, th - lean * .5); };
    base();
    // 平板：放著 → 拿起來（位置、方向一起過渡）→ 拿著（跟著頭）
    const hp = holdPose(st), kL = ease(prog(st, LIFT0, LIFT1)); tab.position.copy(REST_P).lerp(hp.p, kL); tab.quaternion.copy(REST_Q).slerp(hp.q, kL); tab.updateMatrixWorld();
    const kGrab = ease(prog(st, REACH0, LIFT0)), kR = ease(prog(st, LIFT0 + .12, LIFT1 + .05)) * (1 - wv);   // 平板在她左前方：左手先拿，拿起來後右手再扶
    if (kGrab > 0) { const tx = V(1, 0, 0).applyQuaternion(tab.quaternion), ty = V(0, 1, 0).applyQuaternion(tab.quaternion), tz = V(0, 0, 1).applyQuaternion(tab.quaternion);
      const eL = tab.position.clone().addScaledVector(tx, -TBW - .012), eR = tab.position.clone().addScaledVector(tx, TBW + .012);
      const fL = ty.clone().multiplyScalar(.55).addScaledVector(tz, -.8).normalize(), fR = fL.clone();
      const poleL = AS.clone().multiplyScalar(.8).add(V(0, -1, 0)), poleR = AS.clone().multiplyScalar(-.8).add(V(0, -1, 0));
      const gL = solveGrip(ang, 'Left', eL, fL, tx, poleL), gR = solveGrip(ang, 'Right', eR, fR, tx.clone().negate(), poleR);
      base(); applyGrip(ang, 'Left', gL, fL, tx, poleL, kGrab); applyGrip(ang, 'Right', gR, fR, tx.clone().negate(), poleR, kR);
      if (DBG) window.S07DBG = { grip: [palmPos(ang, 'Left', V(0, 0, 0)).distanceTo(eL), palmPos(ang, 'Right', V(0, 0, 0)).distanceTo(eR)], kGrab, kR }; }
    // 表情：sad 低頭 → 響了抬頭（base）→ 拿起來換 happy（剛好眨一下眼）→ 唱「I'm not alone」
    const hap = st >= 144.28;
    if (st >= 144.15 && st < 144.28) ang.face.set('blink', 'base');
    else faceOf(ang, st, hap ? 'happy' : st < RING + .1 ? 'sad' : 'base', hap ? 'happy' : st < RING + .1 ? 'sad' : 'base', st < L31[0] - .2 ? L30 : L31, 143.95);
  }
  const netB = lightNet(B, { size: .26, width: .009 }); netB.point('ang', V(0, 1.6, 0), '#ffb070'); netB.point('out', V(-1.3, 1.75, -9)); netB.line('ang', 'out');

  // ════════ P. 清晨的火車站月台（月台面 y=0；火車在 −z 側；太陽在 +x）/ the station platform at dawn ════════
  const P = new THREE.Scene(); P.fog = new THREE.Fog('#f6d2a8', 60, 420);
  const sky = skyDome(); P.add(sky); setSky(sky, { top: '#7fa2dc', mid: '#f8c696', bot: '#ffe2a8', sunDir: V(1, .1, .12), sunCol: '#fff0c0', sunSize: .012, sunGlow: .7 });
  const pL = lightRig(P); pL.key.color.set('#ffd29a'); pL.key.intensity = 3.0; pL.key.position.set(26, 9, 5); pL.key.target.position.set(0, .8, 0);
  pL.hemi.color.set('#fff0dc'); pL.hemi.groundColor.set('#9a8670'); pL.hemi.intensity = 1.6; pL.rim.color.set('#ffc890'); pL.rim.intensity = .7; pL.rim.position.set(-8, 5, -6);
  { const gnd = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), std('#7d8660', { roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -1.0; gnd.receiveShadow = true; P.add(gnd);
    P.add(box(90, 1, 7.2, std('#beb6a8', { roughness: .9 }), 0, -.5, 1.1));
    P.add(box(90, .012, .32, std('#e8c648'), 0, .006, -2.05), box(90, .14, 3.4, std('#6a6258'), 0, -.93, -4.0));
    for (const z of [-3.3, -4.7]) P.add(box(90, .12, .08, std('#8a8f98', { metalness: .6, roughness: .4 }), 0, -.8, z));
    P.add(box(90, 3.5, .3, std('#dccbaa'), 0, 1.75, 4.85), box(90, .5, .34, std('#a8805e'), 0, .25, 4.84));
    for (let i = -7; i <= 7; i++) { if (i % 3 === 0) P.add(box(1.0, 2.1, .06, std('#6a4a36'), i * 4, 1.05, 4.68)); else P.add(box(1.5, 1.1, .05, std('#4a5a78', { roughness: .3 }), i * 4, 1.9, 4.68)); }
    const can = box(90, .14, 3.0, std('#8a5a48'), 0, 3.55, 3.4); can.castShadow = false; P.add(can);
    for (let i = -7; i <= 7; i++) { if (i === 0 || i === -1) continue; const p = box(.16, 3.5, .16, std('#5a6a70'), i * 6 + 3, 1.75, 2.2); P.add(p); }
    for (const x of [-4.2, 7.5]) { P.add(box(1.5, .06, .42, std('#a8754a'), x, .44, 4.2), box(1.5, .4, .05, std('#a8754a'), x, .72, 4.42), box(.06, .44, .4, std('#444'), x - .65, .22, 4.2), box(.06, .44, .4, std('#444'), x + .65, .22, 4.2)); }
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const g = cv.getContext('2d'); g.fillStyle = '#2f5d8a'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 140);
    g.fillStyle = '#fff'; g.font = '800 84px "Comic Relief",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Platform 1', 256, 86); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    for (const [x, ry] of [[-7.4, 0], [7.4, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .5), new THREE.MeshStandardMaterial({ map: tx, roughness: .8, side: THREE.DoubleSide })); m.position.set(x, 2.95, 2.2); m.rotation.y = Math.PI / 2; P.add(m); }
    for (const [x, z, s] of [[-70, -150, 1], [40, -170, 2], [140, -120, 3], [-160, -60, 4]]) { const mt = mountain({ h: 34, r: 46, color: '#8a7a9a', snow: '#f6dcc0', seed: s }); mt.position.x = x; mt.position.z = z; P.add(mt); } }
  { const bodyM = std('#f1ead8', { roughness: .6 }), band = std('#2f8f83'), dk = std('#3a3f4a'), winM = new THREE.MeshStandardMaterial({ color: '#3a4f66', emissive: '#ffdca0', emissiveIntensity: .35, roughness: .3 });
    const icv = document.createElement('canvas'); icv.width = 260; icv.height = 410; const g = icv.getContext('2d'); g.fillStyle = '#d8ccb4'; g.fillRect(0, 0, 260, 410); g.fillStyle = '#9db8cc'; g.fillRect(30, 70, 200, 120); g.fillStyle = '#3a8a80'; g.fillRect(20, 250, 220, 70);
    g.fillStyle = '#7a6a58'; g.fillRect(0, 330, 260, 80); g.fillStyle = '#c8c8cc'; g.fillRect(124, 0, 12, 330); const itx = new THREE.CanvasTexture(icv); itx.colorSpace = THREE.SRGBColorSpace;
    for (const cx of [-16.5, 0, 16.5]) { const car = new THREE.Group(); car.position.set(cx, 0, -3.97); P.add(car);
      car.add(box(16, 2.95, 2.7, bodyM, 0, 1.52, 0), box(16.02, .34, 2.72, band, 0, 1.0, 0), box(16, .16, 2.4, dk, 0, 3.07, 0), box(15.6, .75, 2.5, dk, 0, -.33, 0));
      for (const dx of [-5.2, 0, 5.2]) { const open = cx === 0 && dx === 0;
        if (open) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.05), new THREE.MeshStandardMaterial({ map: itx, emissive: '#ffffff', emissiveMap: itx, emissiveIntensity: .35, roughness: .9 })); d.position.set(dx, 1.08, 1.356); car.add(d);
          car.add(box(.62, 2.05, .03, std('#d9d2c2'), dx - .98, 1.08, 1.37), box(.62, 2.05, .03, std('#d9d2c2'), dx + .98, 1.08, 1.37)); }
        else { car.add(box(.64, 2.05, .02, std('#ddd6c6'), dx - .33, 1.08, 1.36), box(.64, 2.05, .02, std('#ddd6c6'), dx + .33, 1.08, 1.36)); for (const s of [-.33, .33]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.36, .7), winM); w.position.set(dx + s, 1.65, 1.372); car.add(w); } } }
      for (const wx of [-7.0, -3.1, -2.0, 2.0, 3.1, 7.0]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(wx * wx > 40 ? 1.2 : .95, .85), winM); w.position.set(wx, 1.85, 1.356); car.add(w); } } }
  const pCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 900);
  const pFill = new THREE.PointLight('#fff0dc', 0, 12, 1.6); P.add(pFill);
  const netP = lightNet(P, { size: .42, width: .012 }); const IDS = ['KT', 'AT', 'MT', 'LT', 'C1T', 'C2T', 'TT'];
  IDS.forEach(id => netP.point(id, V(0, 0, 0), id === 'KT' ? '#9fd0ff' : id === 'AT' ? '#ffb070' : '#ffe08a'));
  for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) netP.line(IDS[i], IDS[j], (i < 2 && j < 2) ? .014 : .008);
  const _hp = V(0, 0, 0);
  const dotOn = (id, dy = .42) => { const ch = CAST[id]; ch.bones.Head.getWorldPosition(_hp); const p = netP.pts[id]; p.p.set(_hp.x, _hp.y + dy, _hp.z); p.s.position.copy(p.p); };
  // 重逢：Kai 從 +z 跑來、Angela 從車門跑來，同時在 HUG_T 停在擁抱的位置（站位由手的接觸點反推，見 hugPose）
  const HUG_T = 152.2, HK = V(0, 0, .53), HA = V(0, 0, -.19),   /* 11/29：0.44 m 臉太近（側面看像要親到）→ 0.72 m；這一鏡不對嘴、用大笑 */   /* 11/29：擁抱改成面對面雙手掌心相貼（Q 版手短，抱背一定穿過身體）*/ HKRY = Math.PI, HARY = 0;   // 兩人錯開 0.24 m，頭在彼此旁邊（Q 版頭大，不能正對面）
  const kProf = st => st < 151.85 ? 1 : 1 - ease(prog(st, 151.85, HUG_T)), aProf = st => st < 150.95 ? 0 : st < 151.2 ? ease(prog(st, 150.95, 151.2)) : st < 151.85 ? 1 : 1 - ease(prog(st, 151.85, HUG_T));
  function runIn(ch, V0, prof, end, ry, st) { const rem = V0 * integ(prof, Math.min(st, HUG_T), HUG_T), p = end.clone().addScaledVector(fwdOf(ry), -rem), d = V0 * integ(prof, T_STN - 1, Math.min(st, HUG_T));
    return { p, phase: d / V0, r: st < HUG_T ? prof(st) : 0 }; }
  // 擁抱（Q 版手短：繞不到整個背後）：兩人的右側相對。Kai 兩手從 Angela 右側腋下抱到她的右後背（一高一低）；
  // Angela 左手繞過 Kai 右腰抱到他的右後背、右手搭在 Kai 右肩上。接觸點都由對方這一格的骨頭位置算（不是固定座標）。
  function hugPose(st, kHug, base) {
    const fr = (ch, ry) => ({ sp: ch.bones.Spine2.getWorldPosition(V(0, 0, 0)), sh: ch.bones.RightArm.getWorldPosition(V(0, 0, 0)), f: fwdOf(ry), s: sideOf(ry) });
    const K = fr(kai, HKRY), A = fr(ang, HARY), n = v => v.normalize();
    const on = (Q, b, sx, dy) => Q.sp.clone().addScaledVector(Q.f, b).addScaledVector(Q.s, sx).add(V(0, dy, 0));
    const sol = [
      { ch: kai, side: 'Left', pt: on(A, -.06, -.15, .0), fingers: n(A.s.clone().multiplyScalar(.6).addScaledVector(A.f, -.6).add(V(0, .15, 0))), palm: n(A.s.clone().add(A.f)), pole: n(K.s.clone().multiplyScalar(.7).add(V(0, -1, 0))) },
      { ch: kai, side: 'Right', pt: on(A, -.03, -.145, -.15), fingers: n(A.f.clone().multiplyScalar(-.8).addScaledVector(A.s, .3)), palm: A.s.clone(), pole: n(K.s.clone().multiplyScalar(-.4).add(V(0, -1, 0))) },
      { ch: ang, side: 'Left', pt: on(K, -.08, -.155, -.03), fingers: n(K.s.clone().multiplyScalar(.6).addScaledVector(K.f, -.6).add(V(0, .15, 0))), palm: n(K.s.clone().add(K.f)), pole: n(A.s.clone().multiplyScalar(.8).add(V(0, -.6, 0))) },
      { ch: ang, side: 'Right', pt: K.sh.clone().addScaledVector(K.f, -.04).add(V(0, .075, 0)), fingers: n(K.f.clone().multiplyScalar(-.85).add(V(0, -.3, 0))), palm: n(V(0, -.75, 0).addScaledVector(K.f, .45)), pole: n(A.s.clone().multiplyScalar(-.3).add(V(0, -1, 0))) },
    ];
    for (const j of sol) j.tg = solveGrip(j.ch, j.side, j.pt, j.fingers, j.palm, j.pole);
    base(); for (const j of sol) applyGrip(j.ch, j.side, j.tg, j.fingers, j.palm, j.pole, kHug);
    if (DBG) { const sh = j => j.ch.bones[j.side + 'Arm'].getWorldPosition(V(0, 0, 0)).distanceTo(j.pt);
      const hk = kai.bones.Head.getWorldPosition(V(0, 0, 0)), ha = ang.bones.Head.getWorldPosition(V(0, 0, 0));
      window.S07DBG = { hugErr: sol.map(j => +palmPos(j.ch, j.side, V(0, 0, 0)).distanceTo(j.pt).toFixed(3)), reach: sol.map(j => +sh(j).toFixed(3)), headD: +hk.distanceTo(ha).toFixed(3) }; }
  }
  // 兩隻手掌在 P 點相貼（11/29 穿透檢查後改用）：A 的掌心朝 nA，B 的掌心朝 −nA，各退 GAP 讓手指不交錯；fingers＝手指方向
  const GAP = .028;
  function palms(pairs, k, base) { if (k <= 0) return;
    const gap = GAP + .08 * (1 - k);   // 伸手途中兩隻手多隔一點，碰到那一刻才貼齊（不然半路會交錯）
    const sol = []; for (const q of pairs) { sol.push({ ch: q.a, side: q.sa, pt: q.P.clone().addScaledVector(q.n, -gap), palm: q.n.clone(), fingers: q.f, pole: q.poleA },
                                               { ch: q.b, side: q.sb, pt: q.P.clone().addScaledVector(q.n, gap), palm: q.n.clone().negate(), fingers: q.f, pole: q.poleB }); }
    for (const j of sol) j.tg = solveGrip(j.ch, j.side, j.pt, j.fingers, j.palm, j.pole);
    base(); for (const j of sol) applyGrip(j.ch, j.side, j.tg, j.fingers, j.palm, j.pole, k); }
  // 大家在一起（154.0–155.5，鏡頭在 +x 往 −x 看）：[角色, x, z, 動作, 唱?]
  // 11/29 穿透檢查：原本間隔 0.45–0.6 m，歡呼／揮手的手打到隔壁的頭（最深 11 公分）→ 間隔拉到約 0.75 m
  const GROUP = [['MT', .25, -.62, 'wave', 1], ['LT', .2, 1.5, 'cheer', 1], ['C1T', .05, -1.37, 'cheer', 0], ['C2T', -.15, -2.32, 'wave', 0], ['TT', -.5, 2.25, 'wave', 0]];
  const KG = V(.35, 0, .26), AG = V(.35, 0, .74);   // Kai、Angela 並肩（Angela 在 Kai 的右手邊）
  const FR0 = [['MT', -1.5, 1.5], ['LT', -2.2, .7], ['C1T', -2.3, 2.0], ['C2T', -3.0, 1.2], ['TT', -3.2, 2.4]];   // 重逢時同學站在 Kai 後面

  const post = makePost(renderer, T, tCam);
  const keys = []; let gridOn = false, headPx = null;

  function frame(t, st) {
    keys.length = 0; gridOn = false; headPx = null; Object.values(CAST).forEach(ch => { ch.obj.visible = false; tmp.add(ch.obj); });
    post.set({ sat: 1, tint: '#ffffff', vig: .35, fade: 0, fadeCol: '#0a0d1e', t: st, aperture: .0015, maxblur: .006, bloom: .6, threshold: .8, radius: .5 });

    if (st < T_ROOM) {   // ══ #29 搬家貨車 / the moving van
      post.set({ scene: T, camera: tCam }); const idle = st < 137.2 ? 1 : clamp(1 - (st - 137.2));
      car.position.set(carX(st), .004 * Math.sin(st * 51) * idle, TZ); car.userData.wheels.forEach(w => w.rotation.z = -(carX(st) - 16.9) / .34); carInL.intensity = .9;
      const { tx, AW, kx } = streetCast(st);
      truck.position.set(tx, .006 * Math.sin(st * 46) * idle, TZ); truck.userData.wheels.forEach(w => w.rotation.z = -(tx - 10.45) / .42);
      T.background = C('#161c40'); T.fog.color.set('#1a2046'); tw.hemi.intensity = 1.9; tw.moonL.intensity = 2.0; tw.moonL.color.set('#a8b8ff');
      lampL.position.set(15, 3.0, 7.1); lampL.intensity = 2.2; faceL.intensity = 0;
      const wide = st >= 139.9;
      nearN.pts.kai.base = nearN.pts.ang.base = wide ? 1.0 : .5; nearN.pts.kai.p.set(kx, wide ? 2.15 : 1.98, KP.z); nearN.pts.ang.p.set(AW.x, wide ? 2.35 : 2.05, AW.z);
      nearN.pts.kai.s.position.copy(nearN.pts.kai.p); nearN.pts.ang.s.position.copy(nearN.pts.ang.p);
      nearN.update(st, { kai: 0, ang: 0 }, { 'kai-ang': [0, .1] });
      if (st < 137.9) {   // A：路邊看車窗：Angela 揮手唱歌，Kai 在前景揮手（背影）
        camAt(tCam, [[136.0, [17.6, 1.72, 10.6], [16.05, 1.3, 6.2], 34, 'cut'], [137.9, [17.7, 1.72, 10.3], [16.3, 1.3, 6.2], 33]], st);
        faceL.position.set(17.2, 2.0, 8.6); faceL.intensity = 4; post.set({ focus: tCam.position.distanceTo(V(AW.x, 1.7, AW.z)), aperture: .0009, maxblur: .004, bloom: .45, threshold: .88 });
      } else if (st < 139.9) {   // B：從車窗回頭看：Kai 追了幾步、停下來揮手（越來越遠）
        const cx = AW.x + .55, k = prog(st, 137.9, 139.9); tCam.position.set(cx, 1.72, TZ + 1.45); tCam.fov = lerp(50, 26, ease(k)); tCam.clearViewOffset(); tCam.updateProjectionMatrix(); tCam.lookAt(kx + .1, lerp(1.36, 1.26, k), KP.z);
        faceL.position.set(lerp(cx, kx + 1.2, .5), 1.9, 7.35); faceL.intensity = 4; post.set({ focus: tCam.position.distanceTo(V(kx, 1.3, KP.z)), aperture: .0012, maxblur: .005, bloom: .45, threshold: .88 });
      } else {   // C：高處遠景，車開走，線被拉得很長
        const look = camAt(tCam, [[139.9, [36.5, 3.3, 9.2], [26.5, 1.5, 6.5], 40, 'cut'], [141.26, [36.8, 3.6, 9.3], [28.5, 1.6, 6.5], 40]], st);
        faceL.position.set(kx + 1.5, 2.2, KP.z + 1); faceL.intensity = 6; post.set({ focus: tCam.position.distanceTo(look), aperture: .0003, maxblur: .002, bloom: .7, threshold: .7 });
      }
    } else if (st < T_STN) {   // ══ #30＋#31 新家的紙箱房間 / the box room
      if (st >= RING) renderTiles(st, st >= T_GRID ? TILES.map((x, i) => i).filter(i => st >= TILES[i][3] - .05 || i === 0) : [0]);
      post.set({ scene: B, camera: bCam }); drawScreen(st); angRoom(st); const ring = st >= RING;
      const TN = V(0, 0, 1).applyQuaternion(tab.quaternion); tabL.position.copy(tab.position).addScaledVector(TN, .25); tabL.intensity = ring ? (st < 143.6 ? .3 + .15 * Math.sin((st - RING) * 10) : lerp(.25, .08, prog(st, LIFT0, LIFT1))) : 0; tabL.distance = st < LIFT0 ? 3.2 : 1.0;
      ang.bones.Head.getWorldPosition(_hd); const AHEAD = _hd.clone().add(V(0, .55, 0)); netB.pts.ang.p.copy(AHEAD); netB.pts.ang.s.position.copy(AHEAD);
      bCam.clearViewOffset();
      if (st < 142.9) {   // a：一個人坐在紙箱上，頭低低的；平板響了抬頭
        netB.update(st, {}, {});
        camAt(bCam, [[T_ROOM, [-1.25, 1.62, 3.0], [.0, .78, .05], 36, 'cut'], [142.9, [-1.1, 1.56, 2.7], [.0, .8, .05], 35]], st);
        bFill.position.copy(bCam.position).add(V(0, .3, 0)); bFill.intensity = 5; bFill.distance = 9; post.set({ focus: bCam.position.distanceTo(V(0, .9, .1)), aperture: .0009, bloom: .3, threshold: .95, sat: .9 });
      } else if (st < REACH0) {   // b：越肩看平板：Kai 打視訊來 → 接通
        netB.update(st, {}, {});
        const c0 = tab.position.clone(), back = A0.clone().addScaledVector(AF, -.62).addScaledVector(AS, -.6).add(V(0, 1.45, 0)), b2 = back.clone().addScaledVector(AF, .12);
        camAt(bCam, [[142.9, [back.x, back.y, back.z], [c0.x, c0.y, c0.z], 30, 'cut'], [REACH0, [b2.x, b2.y - .02, b2.z], [c0.x, c0.y, c0.z], 28]], st);
        bFill.position.copy(c0).addScaledVector(AF, .5).add(V(0, .2, 0)); bFill.intensity = .35; bFill.distance = 4; post.set({ focus: bCam.position.distanceTo(c0), aperture: .0014, bloom: .25, threshold: .95 });
      } else {   // c：拿起平板、開心、站起來；145.6 起畫面右邊是她、左邊是視訊格子
        netB.update(st, { ang: 144.45 }, { 'ang-out': [144.6, 145.4] });
        const cp = A0.clone().addScaledVector(AF, 2.25).addScaledVector(AS, .35), grid = st >= T_GRID;
        if (!grid) camAt(bCam, [[REACH0, [cp.x, 1.25, cp.z], [A0.x, .98, A0.z], 32, 'cut'], [T_GRID, [cp.x - AF.x * .15, 1.3, cp.z - AF.z * .15], [A0.x, 1.12, A0.z], 32]], st);
        else { const c2 = A0.clone().addScaledVector(AF, 2.3); camAt(bCam, [[T_GRID, [c2.x, 1.32, c2.z], [A0.x, 1.16, A0.z], 34, 'cut'], [T_STN, [c2.x - AF.x * .15, 1.32, c2.z - AF.z * .15], [A0.x, 1.16, A0.z], 33]], st);
          bCam.setViewOffset(W, H, -655, 0, W, H); bCam.updateProjectionMatrix(); gridOn = true;
          bCam.updateMatrixWorld(); bCam.matrixWorldInverse.copy(bCam.matrixWorld).invert(); const p = AHEAD.clone().project(bCam); headPx = [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }
        bFill.position.copy(bCam.position).add(V(0, .2, 0)); bFill.intensity = 3.0 + .5 * prog(st, T_GRID, T_STN); bFill.distance = 7;
        post.set({ focus: bCam.position.distanceTo(V(A0.x, 1.1, A0.z)), aperture: .0012, bloom: .3, threshold: .95, tint: '#fff6ec' });
      }
      bFill.color.set(st < REACH0 ? '#e6e9ff' : '#fff0e0');
    } else {   // ══ #32 清晨的月台：重逢 / the platform at dawn: together again
      post.set({ scene: P, camera: pCam, tint: '#fff6e8', sat: 1.08, bloom: .4, threshold: .9, vig: .28 });
      const on = {}, grow = {};
      if (st < 154.0) {   // a＋b：兩人跑向對方 → 擁抱；同學在 Kai 後面歡呼
        const kR = runIn(kai, VK, kProf, HK, HKRY, st), aR = runIn(ang, VA, aProf, HA, HARY, st);
        // 停下來後一起小跳（兩人同一個相位，手才一直貼著），照拍子
        const hop = st < HUG_T + .35 ? 0 : .055 * Math.max(0, Math.sin(Math.PI * (((st - 50.675) / .6186) % 1)));
        put(kai, P, kR.p.x, hop, kR.p.z, HKRY); put(ang, P, aR.p.x, hop, aR.p.z, HARY);
        const kHug = ease(prog(st, HUG_T - .45, HUG_T + .05));
        const base = () => { kai.play('run', kR.phase, { mix: { name: 'idle', t: st, w: 1 - kR.r } }); ang.play('run', aR.phase, { mix: { name: 'idle', t: st + 2, w: 1 - aR.r } }); };
        base(); if (kHug > 0) { const mz = (kai.obj.position.z + ang.obj.position.z) / 2, y = .95 + hop, Z = V(0, 0, 1);
          palms([{ a: kai, sa: 'Right', b: ang, sb: 'Left', P: V(.15, y, mz), n: Z.clone().negate(), f: V(0, 1, 0), poleA: V(.6, -1, .3).normalize(), poleB: V(.6, -1, -.3).normalize() },
                 { a: kai, sa: 'Left', b: ang, sb: 'Right', P: V(-.15, y, mz), n: Z.clone().negate(), f: V(0, 1, 0), poleA: V(-.6, -1, .3).normalize(), poleB: V(-.6, -1, -.3).normalize() }], kHug, base); }
        faceOf(kai, st, 'happy', 'happy'); faceOf(ang, st, 'happy', 'happy');
        FR0.forEach(([id, x, z], i) => { const ch = CAST[id], a = i % 2 ? 'wave' : 'cheer'; placeA(ch, P, a, x, z, yawTo(x, z, 0, .1)); ch.play(a, st + i * .37); faceOf(ch, st, 'happy', 'happy'); dotOn(id); on[id] = 0; });
        dotOn('KT'); dotOn('AT'); on.KT = 0; on.AT = 0; grow['KT-AT'] = [151.6, 152.3];
        [['KT', 'MT'], ['AT', 'LT'], ['MT', 'C1T'], ['LT', 'C2T'], ['C1T', 'TT'], ['C2T', 'TT'], ['MT', 'LT']].forEach(([a, b], i) => grow[a + '-' + b] = [152.4 + i * .15, 153.0 + i * .15]);
        if (st < 152.0) {   // a：側前方中遠景：Angela 從車門跑出來，Kai 從前面跑過去
          camAt(pCam, [[T_STN, [2.9, 1.45, 3.1], [-.1, .95, -.4], 38, 'cut'], [152.0, [2.7, 1.42, 2.8], [-.05, .98, -.2], 37]], st);
          pFill.position.set(2.0, 2.0, 2.0); pFill.intensity = 5; post.set({ focus: pCam.position.distanceTo(V(0, 1, 0)), aperture: .0006, maxblur: .004 });
        } else {   // b：越過 Kai 的肩膀看 Angela 的臉：擁抱
          camAt(pCam, [[152.0, [2.6, 1.25, 1.2], [0, .85, .17], 36, 'cut'], [154.0, [2.4, 1.25, 1.1], [0, .88, .17], 35]], st);
          pFill.position.set(1.2, 1.9, .9); pFill.intensity = 4; post.set({ focus: pCam.position.distanceTo(V(0, 1.1, .17)), aperture: .0012, maxblur: .005 });
        }
      } else {   // c：大家站在一起，光點全部連起來；Kai、Angela 互搭背，其他人 cheer／wave；主角一起唱
        const kry = yawTo(KG.x, KG.z, 6.5, .45), ary = yawTo(AG.x, AG.z, 6.5, .45);
        placeA(kai, P, 'cheer', KG.x, KG.z, kry); placeA(ang, P, 'wave', AG.x, AG.z, ary);
        const base = () => { kai.play('cheer', st - 153.6); ang.play('wave', st - 153.75); };
        base();
        // 11/29：互搭背改成牽手（Kai 右手 × Angela 左手，在兩人中間、腰的高度，掌心相對）
        { const P = V((KG.x + AG.x) / 2 + .06, .74, (KG.z + AG.z) / 2);
          palms([{ a: kai, sa: 'Right', b: ang, sb: 'Left', P, n: V(0, 0, 1), f: V(.35, -1, 0).normalize(), poleA: V(.2, -.4, -1).normalize(), poleB: V(.2, -.4, 1).normalize() }], 1, base); }
        faceOf(kai, st, 'happy', 'happy', L32, 154.0); faceOf(ang, st, 'happy', 'happy', L32, 154.0);
        GROUP.forEach(([id, x, z, a, sing], i) => { const ch = CAST[id]; placeA(ch, P, a, x, z, yawTo(x, z, 6.5, .3 + (z - .3) * .5)); ch.play(a, st - 153.5 + i * .41); faceOf(ch, st, 'happy', 'happy', sing ? L32 : null, 154.0); });
        IDS.forEach(id => { dotOn(id); on[id] = 0; });
        for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) { const key = IDS[i] + '-' + IDS[j], old = ['KT-AT', 'KT-MT', 'AT-LT', 'MT-C1T', 'LT-C2T', 'C1T-TT', 'C2T-TT', 'MT-LT'].includes(key); grow[key] = old ? [0, .1] : [153.95 + hash(i * 7 + j) * .5, 154.5 + hash(i * 7 + j) * .5]; }
        camAt(pCam, [[154.0, [6.3, 1.45, .2], [-.2, 1.15, .1], 36, 'cut'], [155.5, [7.0, 1.63, .2], [-.2, 1.24, .1], 36]], st);
        pFill.position.set(5, 2.2, .3); pFill.intensity = 3; post.set({ focus: pCam.position.distanceTo(V(0, 1.2, 0)), aperture: .0005, maxblur: .003, bloom: .5 + .15 * prog(st, 154.2, 155.5), threshold: .86 });
      }
      netP.update(st, on, grow, { pulse: 1.5 });
    }
    if (CAMQ.length === 7) { const cm = st < T_ROOM ? tCam : st < T_STN ? bCam : pCam; cm.clearViewOffset(); cm.position.set(CAMQ[0], CAMQ[1], CAMQ[2]); cm.fov = CAMQ[6]; cm.updateProjectionMatrix(); cm.lookAt(CAMQ[3], CAMQ[4], CAMQ[5]); post.set({ aperture: 0, focus: 1 }); }
    post.render();
  }

  // 2D：平板上的群組視訊（字幕上層，但避開字幕區）/ the group call on a tablet, drawn clear of the subtitle strip
  function glowLine(c, x1, y1, x2, y2, k, st) { if (k <= 0) return; const ex = lerp(x1, x2, k), ey = lerp(y1, y2, k); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    c.strokeStyle = `rgba(255,214,120,${.28 + .08 * Math.sin(st * 6)})`; c.lineWidth = 16; c.beginPath(); c.moveTo(x1, y1); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = 'rgba(255,244,200,.95)'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(ex, ey); c.stroke(); c.restore(); }
  function glowDot(c, x, y, r, col = '255,224,138') { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, `rgba(${col},.95)`); g.addColorStop(1, `rgba(${col},0)`); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); }
  function overlay(c, t, st) {
    if (!gridOn) return; const inK = clamp((st - T_GRID) / .25), { x, y, w, h } = TAB;
    c.save(); c.globalAlpha = inK; c.shadowColor = 'rgba(5,6,20,.6)'; c.shadowBlur = 30; c.shadowOffsetY = 10; c.fillStyle = '#1b1d26'; c.beginPath(); c.roundRect(x, y, w, h, 44); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#10131f'; c.beginPath(); c.roundRect(x + 27, y + 24, w - 54, h - 48, 22); c.fill();
    const n = TILES.filter(tl => st >= tl[3]).length;
    c.fillStyle = '#5fe07a'; c.beginPath(); c.arc(x + 62, y + 54, 11, 0, 7); c.fill(); c.fillStyle = '#eef2ff'; c.font = '800 36px "Comic Relief",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Group call', x + 84, y + 56);
    c.textAlign = 'right'; c.fillStyle = '#ffe08a'; c.fillText((n + 1) + ' online', x + w - 50, y + 56);
    const dots = [];
    TILES.forEach(([name, , bg, t0], i) => { const [tx, ty] = tileXY(i), k = clamp((st - t0) / .4);
      c.fillStyle = '#1c2133'; c.beginPath(); c.roundRect(tx, ty, TW, TH, 20); c.fill();
      if (k <= 0) { for (let d = 0; d < 3; d++) { c.fillStyle = `rgba(150,160,200,${.25 + .35 * Math.max(0, Math.sin(st * 6 - d * .9 + i))})`; c.beginPath(); c.arc(tx + TW / 2 + (d - 1) * 34, ty + TH / 2, 9, 0, 7); c.fill(); } return; }
      const s = k < 1 ? .55 + .5 * Math.sin(k * Math.PI / 2) * (1 + .12 * Math.sin(k * Math.PI)) : 1;
      c.save(); c.globalAlpha = inK * Math.min(1, k * 2.5); c.translate(tx + TW / 2, ty + TH / 2); c.scale(s, s); c.translate(-TW / 2, -TH / 2);
      c.beginPath(); c.roundRect(0, 0, TW, TH, 20); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, TW, TH); c.drawImage(tileCv[i], 0, 0, TW, TH);
      c.font = '800 30px "Comic Relief",sans-serif'; const nw = c.measureText(name).width + 34; c.fillStyle = 'rgba(20,24,40,.74)'; c.beginPath(); c.roundRect(12, TH - 56, nw, 44, 22); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(name, 29, TH - 33); c.restore();
      if (k < 1) { c.strokeStyle = `rgba(255,236,170,${1 - k})`; c.lineWidth = 8; c.beginPath(); c.roundRect(tx - 4, ty - 4, TW + 8, TH + 8, 24); c.stroke(); }
      dots[i] = [tx + TW - 30, ty + 30, t0]; });
    c.restore();
    if (headPx) { const [hx, hy] = headPx, L = (a, b) => { if (dots[a] && (b < 0 || dots[b])) { const t0 = Math.max(dots[a][2], b < 0 ? 0 : dots[b][2]) + .25, k = ease(clamp((st - t0) / .5)), e = b < 0 ? [hx, hy] : dots[b]; glowLine(c, dots[a][0], dots[a][1], e[0], e[1], k, st); } };
      L(0, 1); L(1, 2); L(2, -1); L(0, 3); L(3, 4); L(4, 5); L(5, -1); L(1, 4);
      dots.forEach((d, i) => { if (d) glowDot(c, d[0], d[1], 30 * clamp((st - d[2]) / .3) * (1 + .1 * Math.sin(st * 6.3 + i))); }); }
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay };
}
