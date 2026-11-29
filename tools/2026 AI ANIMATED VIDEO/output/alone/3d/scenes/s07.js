// s07 — Post-Chorus 2 後半（全曲 136.0–155.5 s；本地秒 t＝全曲秒 − 136.0）情境 5：搬家 → 視訊 → 火車站重逢
//   #29 136.14 → 搬家貨車發動，Angela（A3）在車窗裡揮手；Kai（K5）站在路邊揮手；車開走，兩顆光點之間的線被拉得很長
//   #30 141.26 → 新家都是紙箱，Angela（A4）一個人坐在紙箱上；平板響了 → Kai 的視訊 → 她站起來驚喜（A5），線又亮起來
//   #31 145.86 → 視訊格子一格一格增加：Kai、Mandy、Luke、兩位同學、老師（2D 平板畫面，每格是模型的小畫面）
//   #32 150.9 → 清晨金色的火車站月台：Angela（A6）下車，Kai（K6）迎上去 → 大家站在一起（A5、K7、M1、L1、C1、C2、T1），光點全部連起來
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, makeChar, camAt, lightRig, skyDome, setSky, mountain, W, H } from '../engine/world.js';
import { town, lightNet, box, glowTex } from './sets.js';

const S0 = 136.0, DUR = 19.5, M = '../../models/';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const T_ROOM = 141.26, T_GRID = 145.6, T_STN = 150.9;
// 視訊格子（2D）：平板外框和 3×2 格子的位置 / the 2D tablet frame and its 3×2 tiles
const TAB = { x: 44, y: 34, w: 1290, h: 780 }, TW = 396, TH = 314, GAP = 12;
const tileXY = i => [TAB.x + 27 + GAP + (i % 3) * (TW + GAP), TAB.y + 24 + 58 + GAP + Math.floor(i / 3) * (TH + GAP)];
const TILES = [['Kai', 'K4', 1.45, '#bfe0ff', 145.6], ['Mandy', 'M1', 1.45, '#ffe6a8', 146.3], ['Luke', 'L1', 1.45, '#c8efc6', 147.0],
  ['Classmate', 'C1', 1.5, '#ecd2ff', 147.8], ['Classmate', 'C2', 1.45, '#ffd0c4', 148.5], ['Teacher', 'T1', 1.62, '#cfeee6', 149.3]];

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
  g.add(box(.03, 1.9, .03, dark, -3.11, 1.95, 0));   // 後門縫 / rear door seam
  g.add(box(1.9, T, 2.2, cab, 2.05, 2.35, 0), box(1.9, T, 2.2, dark, 2.05, .58, 0), box(T, 1.8, 2.2, cab, 1.13, 1.45, 0), box(1.9, 1.8, T, cab, 2.05, 1.45, -1.07));
  g.add(box(1.9, .67, T, cab, 2.05, .885, 1.07), box(1.9, .27, T, cab, 2.05, 2.215, 1.07), box(.2, .86, T, cab, 1.2, 1.65, 1.07), box(.2, .86, T, cab, 2.9, 1.65, 1.07));
  g.add(box(.012, .62, .012, dark, 1.34, .9, 1.103), box(.14, .03, .03, std('#d8d8d8', { metalness: .5, roughness: .4 }), 1.52, 1.1, 1.11));   // 門縫、門把
  g.add(box(T, .75, 2.2, cab, 2.97, .925, 0), box(T, .15, 2.2, cab, 2.97, 2.275, 0), box(T, .9, .1, cab, 2.97, 1.75, 1.05), box(T, .9, .1, cab, 2.97, 1.75, -1.05));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(.02, .9, 2.0), new THREE.MeshStandardMaterial({ color: '#27405e', transparent: true, opacity: .55, roughness: .2 })); glass.position.set(2.97, 1.75, 0); g.add(glass);
  g.add(box(1.76, 1.7, .02, inner, 2.05, 1.45, -1.03), box(.02, 1.7, 2.06, inner, 1.17, 1.45, 0), box(1.5, .42, 1.15, std('#3d4660'), 2.0, .82, -.42));
  g.add(box(.14, .2, 2.26, dark, 3.03, .62, 0), box(.05, .22, .1, dark, 2.9, 1.78, 1.18));
  for (const z of [-.75, .75]) g.add(box(.03, .16, .3, new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#ffe9a0', emissiveIntensity: 1.5 }), 3.005, .95, z));
  const wheels = [], tyre = std('#1c1c22', { roughness: .95 }), hub = std('#b8bcc4', { metalness: .4, roughness: .5 });
  for (const x of [2.0, -1.9]) for (const z of [-.98, .98]) { const w = new THREE.Group(); w.position.set(x, .42, z);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 20), tyre); c.rotation.x = Math.PI / 2; c.castShadow = true; w.add(c);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .32, 12), hub); h.rotation.x = Math.PI / 2; w.add(h); w.add(box(.3, .05, .33, dark, 0, 0, 0)); g.add(w); wheels.push(w); }
  const cabL = new THREE.PointLight('#ffe6c8', 3.6, 3.2, 1.5); cabL.position.set(2.05, 2.1, .95); g.add(cabL);
  g.userData.wheels = wheels; return g;
}

export async function setup({ renderer }) {
  // ════════ 視訊小畫面：每個模型在彩色背景前拍一張，存成 2D 畫布 / call portraits: one render per model on a coloured backdrop ════════
  const portraits = [];
  { const PS = new THREE.Scene(), pc = new THREE.PerspectiveCamera(30, 16 / 9, .05, 20); PS.add(new THREE.HemisphereLight('#ffffff', '#b8a898', 1.5));
    const dl = new THREE.DirectionalLight('#fff4e0', 1.8); dl.position.set(1, 2.5, 3); PS.add(dl);
    for (const [, key, hgt, bg] of TILES) { const m = await makeChar(M, { [key]: key + '.glb' }, { default: hgt }); m.setPose(key); PS.add(m); PS.background = C(bg);
      const cy = hgt * .76; pc.position.set(0, cy + .05, 1.75); pc.lookAt(0, cy, 0); pc.updateProjectionMatrix(); renderer.setRenderTarget(null); renderer.render(PS, pc);
      const cv = document.createElement('canvas'); cv.width = TW * 2; cv.height = TH * 2; const sw = H * TW / TH; cv.getContext('2d').drawImage(renderer.domElement, (W - sw) / 2, 0, sw, H, 0, 0, TW * 2, TH * 2); portraits.push(cv); PS.remove(m); } }

  // ════════ T. 街道：搬家貨車 / the street and the moving van ════════
  const T = new THREE.Scene(); T.background = C('#161c40'); T.fog = new THREE.Fog('#1a2046', 50, 220);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 900);
  tw.group.traverse(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && Math.abs(o.position.y - 3.2) < .01 && o.position.x > 0 && o.position.x < 42) T.add(box(.09, 3.1, .09, std('#3a3d48'), o.position.x, 1.55, o.position.z)); });   // 路燈柱 / lamp posts
  T.add(box(14.4, .12, 1.7, std('#5d6270'), 15, .06, 7.45));   // 人行道 / sidewalk
  const truck = makeTruck(); T.add(truck); const TZ = 5.4;
  const a3 = await makeChar(M, { A3: 'A3.glb' }, { default: 1.45 }); a3.position.set(2.05, .5, .6); truck.add(a3);
  const k5 = await makeChar(M, { K5: 'K5.glb' }, { default: 1.45 }); T.add(k5); const KP = V(15.95, .12, 7.9);
  [[13.2, 7.6, .5, .4, .2], [13.75, 7.75, .42, .34, -.3], [13.35, 7.65, .36, .3, .5]].forEach(([x, z, w, h, ry], i) => T.add(carton(w, h, w * .8, x, i === 2 ? .52 : .12, z, ry)));   // 還沒搬上車的紙箱
  const lampL = new THREE.PointLight('#ffd9a8', 0, 11, 1.6); T.add(lampL); const faceL = new THREE.PointLight('#ffe6cc', 0, 8, 1.6); T.add(faceL);
  const nearN = lightNet(T, { size: .5, width: .014 });
  for (const n of [nearN]) { n.point('kai', V(0, 0, 0), '#9fd0ff'); n.point('ang', V(0, 0, 0), '#ffb070'); n.line('kai', 'ang'); }
  const truckX = st => 14 + .95 * Math.pow(Math.max(0, st - 137.2), 2);

  // ════════ B. 新家：滿屋紙箱 / the new home, full of boxes ════════
  const B = new THREE.Scene(); B.background = C('#10142c');
  { const wl = std('#b9b4c4'), fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), std('#8d7460', { roughness: .8 })); fl.rotation.x = -Math.PI / 2; fl.position.z = .5; fl.receiveShadow = true; B.add(fl);
    B.add(box(.12, 2.7, 6, wl, -2.56, 1.35, .5), box(.12, 2.7, 6, wl, 2.56, 1.35, .5), box(5.2, 2.7, .12, wl, 0, 1.35, 3.56), box(5.2, .12, 6, wl, 0, 2.76, .5));
    // 後牆（z=−2.2）有窗：x −1.9…−.7、y 1.0…2.1 / back wall with a window
    B.add(box(.6, 2.7, .12, wl, -2.2, 1.35, -2.26), box(3.2, 2.7, .12, wl, .9, 1.35, -2.26), box(1.2, 1.0, .12, wl, -1.3, .5, -2.26), box(1.2, .6, .12, wl, -1.3, 2.4, -2.26));
    const fr = std('#ece6da'); B.add(box(1.3, .05, .16, fr, -1.3, .99, -2.22), box(1.24, .04, .05, fr, -1.3, 2.1, -2.24), box(.04, 1.1, .05, fr, -1.9, 1.55, -2.24), box(.04, 1.1, .05, fr, -.7, 1.55, -2.24), box(.03, 1.1, .04, fr, -1.3, 1.55, -2.24));
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({ color: '#1a2350' })); sky.position.set(-1.3, 2, -9); B.add(sky);
    const mo = new THREE.Mesh(new THREE.CircleGeometry(.42, 32), new THREE.MeshBasicMaterial({ color: '#f4ecc8' })); mo.position.set(-1.05, 3.1, -8.9); B.add(mo);
    // 紙箱堆 / stacks of boxes
    const ST = [[.6, .45, .5, 1.75, 0, -1.8, .05], [.55, .4, .45, 1.72, .45, -1.82, -.12], [.5, .36, .42, 1.76, .85, -1.8, .2], [.7, .5, .55, .85, 0, -1.82, 0], [.55, .42, .45, .82, .5, -1.84, .15], [.62, .46, .5, .05, 0, -1.84, -.06],
      [.6, .45, .5, -2.15, 0, -1.2, 1.57], [.5, .4, .45, -2.17, .45, -1.22, 1.45], [.66, .5, .55, -2.12, 0, -.35, 1.6], [.6, .44, .5, -2.14, 0, .5, 1.5], [.5, .38, .42, -2.15, .44, .48, 1.7], [.45, .34, .4, -2.16, .5, -.37, 1.5],
      [.6, .45, .5, 2.15, 0, 1.6, 1.57], [.52, .4, .45, 2.16, .45, 1.62, 1.7], [.64, .48, .52, 2.12, 0, 2.4, 1.5], [.5, .36, .44, -1.2, 0, 1.9, .5], [.56, .42, .46, -1.15, 0, -1.55, .3], [.44, .32, .38, -1.12, .42, -1.57, -.2]];
    ST.forEach(([w, h, d, x, y, z, ry], i) => B.add(carton(w, h, d, x, y, z, ry, ['#c79d6e', '#bd9263', '#cfa87a'][i % 3])));
    // 還沒拆的捲起來的地毯、靠牆的畫框 / a rolled rug and a leaning picture frame
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, 1.5, 14), std('#b0566a')); rug.rotation.z = .12; rug.position.set(2.3, .78, -1.0); rug.castShadow = true; B.add(rug);
    B.add(new THREE.HemisphereLight('#8f9cdc', '#4a3c44', 1.7)); }
  const moonB = new THREE.DirectionalLight('#a8baff', 1.6); moonB.position.set(-3, 5, -7); moonB.target.position.set(.4, .4, .4); moonB.castShadow = true; moonB.shadow.mapSize.set(2048, 2048);
  Object.assign(moonB.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 20 }); moonB.shadow.bias = -.0004; B.add(moonB, moonB.target);
  const bFill = new THREE.PointLight('#e6e9ff', 0, 7, 2); B.add(bFill); const tabL = new THREE.PointLight('#d6e8ff', 0, 3.2, 2); B.add(tabL);
  const bCam = new THREE.PerspectiveCamera(38, 16 / 9, .05, 100);
  const SEAT_RY = -.25, seat = new THREE.Group(); seat.rotation.y = SEAT_RY; seat.add(carton(.52, .355, .46, 0, 0, -.17)); B.add(seat);
  const angB = await makeChar(M, { A4: 'A4.glb', A5: 'A5.glb' }, { default: 1.45, A4: 1.15 }); B.add(angB);
  // 平板：立在兩個紙箱上，靠著一個小紙箱 / the tablet, propped on a two-box stack
  const TP = V(.9, .66, .12), TYAW = -.85, tab = new THREE.Group(); tab.position.copy(TP); tab.rotation.y = TYAW; B.add(tab);
  B.add(carton(.5, .34, .44, TP.x + .03, 0, TP.z - .03, TYAW + .1), carton(.44, .32, .4, TP.x + .02, .34, TP.z - .02, TYAW - .08, '#bd9263'));
  const scv = document.createElement('canvas'); scv.width = 640; scv.height = 448; const sg = scv.getContext('2d'), sTex = new THREE.CanvasTexture(scv); sTex.colorSpace = THREE.SRGBColorSpace; sTex.anisotropy = 8;
  { const tilt = new THREE.Group(); tilt.rotation.x = -.3; tilt.position.y = .004; tab.add(tilt); tilt.add(box(.27, .19, .012, std('#22242c', { roughness: .5 }), 0, .095, 0));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.246, .172), new THREE.MeshBasicMaterial({ map: sTex })); scr.position.set(0, .095, .0065); tilt.add(scr);
    const prop = box(.16, .14, .1, std('#cfa87a'), 0, .07, -.09); tab.add(prop); }
  const TN = V(Math.sin(TYAW) * .955, .295, Math.cos(TYAW) * .955);   // 螢幕朝向 / screen normal
  function drawScreen(st) {   // 平板螢幕：黑 → 來電（Kai）→ 接通 / dark → incoming call → connected
    const g = sg, w = 640, h = 448; g.fillStyle = '#0a0c14'; g.fillRect(0, 0, w, h);
    if (st >= 142.45 && st < 143.6) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#27407a'); gr.addColorStop(1, '#15203f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) { const k = ((st - 142.45) * 1.6 + i / 3) % 1; g.strokeStyle = `rgba(160,230,180,${.8 * (1 - k)})`; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, 170, 92 + k * 80, 0, 7); g.stroke(); }
      g.save(); g.beginPath(); g.arc(w / 2, 170, 92, 0, 7); g.clip(); g.drawImage(portraits[0], 196, 60, 400, 400, w / 2 - 92, 78, 184, 184); g.restore();
      g.fillStyle = '#fff'; g.font = '800 62px "Comic Relief",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Kai', w / 2, 318);
      g.font = '800 34px "Comic Relief",sans-serif'; g.fillStyle = '#bfe8c8'; g.fillText('video call...', w / 2, 378);
    } else if (st >= 143.6) { g.save(); g.translate(w / 2, h); g.rotate(.03 * Math.sin(st * 6)); g.drawImage(portraits[0], -w / 2 - 20, -h - 30, w + 40, (w + 40) * TH / TW); g.restore();
      g.fillStyle = 'rgba(20,24,40,.72)'; g.beginPath(); g.roundRect(18, h - 78, 150, 58, 29); g.fill(); g.fillStyle = '#5fe07a'; g.beginPath(); g.arc(46, h - 49, 11, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '800 38px "Comic Relief",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Kai', 68, h - 47); }
    sTex.needsUpdate = true;
  }
  const AS = V(.08, 0, .46), ARY = Math.atan2(TP.x - AS.x, TP.z - AS.z), ADIR = V(Math.sin(ARY), 0, Math.cos(ARY)), AHEAD = V(AS.x, 1.74, AS.z);
  const netB = lightNet(B, { size: .26, width: .009 }); netB.point('ang', AHEAD, '#ffb070'); netB.point('out', V(-1.3, 1.75, -9)); netB.line('ang', 'out');

  // ════════ P. 清晨的火車站月台（月台面 y=0；火車在 −z 側；太陽在 +x）/ the station platform at dawn ════════
  const P = new THREE.Scene(); P.fog = new THREE.Fog('#f6d2a8', 60, 420);
  const sky = skyDome(); P.add(sky); setSky(sky, { top: '#7fa2dc', mid: '#f8c696', bot: '#ffe2a8', sunDir: V(1, .1, .12), sunCol: '#fff0c0', sunSize: .012, sunGlow: .7 });
  const pL = lightRig(P); pL.key.color.set('#ffd29a'); pL.key.intensity = 3.0; pL.key.position.set(26, 9, 5); pL.key.target.position.set(0, .8, 0);
  pL.hemi.color.set('#fff0dc'); pL.hemi.groundColor.set('#9a8670'); pL.hemi.intensity = 1.6; pL.rim.color.set('#ffc890'); pL.rim.intensity = .7; pL.rim.position.set(-8, 5, -6);
  { const gnd = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), std('#7d8660', { roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -1.0; gnd.receiveShadow = true; P.add(gnd);
    P.add(box(90, 1, 7.2, std('#beb6a8', { roughness: .9 }), 0, -.5, 1.1));   // 月台 z −2.5…4.7
    P.add(box(90, .012, .32, std('#e8c648'), 0, .006, -2.05), box(90, .14, 3.4, std('#6a6258'), 0, -.93, -4.0));
    for (const z of [-3.3, -4.7]) P.add(box(90, .12, .08, std('#8a8f98', { metalness: .6, roughness: .4 }), 0, -.8, z));
    // 站房牆、窗、雨棚、柱子、長椅 / station wall, windows, canopy, posts, bench
    P.add(box(90, 3.5, .3, std('#dccbaa'), 0, 1.75, 4.85), box(90, .5, .34, std('#a8805e'), 0, .25, 4.84));
    for (let i = -7; i <= 7; i++) { if (i % 3 === 0) P.add(box(1.0, 2.1, .06, std('#6a4a36'), i * 4, 1.05, 4.68)); else P.add(box(1.5, 1.1, .05, std('#4a5a78', { roughness: .3 }), i * 4, 1.9, 4.68)); }
    const can = box(90, .14, 3.0, std('#8a5a48'), 0, 3.55, 3.4); can.castShadow = false; P.add(can);
    for (let i = -7; i <= 7; i++) { if (i === 0 || i === -1) continue; const p = box(.16, 3.5, .16, std('#5a6a70'), i * 6 + 3, 1.75, 2.2); P.add(p); }
    for (const x of [-4.2, 7.5]) { P.add(box(1.5, .06, .42, std('#a8754a'), x, .44, 4.2), box(1.5, .4, .05, std('#a8754a'), x, .72, 4.42), box(.06, .44, .4, std('#444'), x - .65, .22, 4.2), box(.06, .44, .4, std('#444'), x + .65, .22, 4.2)); }
    // 站牌（沒有站名、沒有標誌）/ a plain platform sign
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const g = cv.getContext('2d'); g.fillStyle = '#2f5d8a'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 140);
    g.fillStyle = '#fff'; g.font = '800 84px "Comic Relief",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Platform 1', 256, 86); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    for (const [x, ry] of [[-7.4, 0], [7.4, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .5), new THREE.MeshStandardMaterial({ map: tx, roughness: .8, side: THREE.DoubleSide })); m.position.set(x, 2.95, 2.2); m.rotation.y = Math.PI / 2; P.add(m); }
    for (const [x, z, s] of [[-70, -150, 1], [40, -170, 2], [140, -120, 3], [-160, -60, 4]]) { const mt = mountain({ h: 34, r: 46, color: '#8a7a9a', snow: '#f6dcc0', seed: s }); mt.position.x = x; mt.position.z = z; P.add(mt); } }
  // 火車（沒有標誌）：三節車廂，中間那節 x=0 的門開著 / a plain train, the door at x=0 is open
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
  const kaiP = await makeChar(M, { K6: 'K6.glb', K7: 'K7.glb' }, { default: 1.4, K7: 1.72 }); P.add(kaiP);
  const angP = await makeChar(M, { A6: 'A6.glb', A5: 'A5.glb' }, { default: 1.4, A5: 1.45 }); P.add(angP);
  const FR = {}; for (const [k, h] of [['M1', 1.45], ['L1', 1.45], ['C1', 1.5], ['C2', 1.45], ['T1', 1.62]]) { FR[k] = await makeChar(M, { [k]: k + '.glb' }, { default: h }); P.add(FR[k]); }
  const pFill = new THREE.PointLight('#fff0dc', 0, 12, 1.6); P.add(pFill);
  const netP = lightNet(P, { size: .42, width: .012 }); const IDS = ['kai', 'ang', 'M1', 'L1', 'C1', 'C2', 'T1'];
  IDS.forEach((id, i) => netP.point(id, V(0, 0, 0), id === 'kai' ? '#9fd0ff' : id === 'ang' ? '#ffb070' : '#ffe08a'));
  for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) netP.line(IDS[i], IDS[j], (i < 2 && j < 2) ? .014 : .008);
  const setDot = (id, x, y, z) => { const p = netP.pts[id]; p.p.set(x, y, z); p.s.position.copy(p.p); };
  const hop = (st, ph) => .085 * Math.max(0, Math.sin((st / .5 + ph) * Math.PI * 2));
  const face = (g, x, z, tx, tz) => { g.rotation.y = Math.atan2(tx - x, tz - z); };

  const post = makePost(renderer, T, tCam);
  const keys = []; let gridOn = false, headPx = null;

  function frame(t, st) {
    keys.length = 0; gridOn = false; headPx = null;
    post.set({ sat: 1, tint: '#ffffff', vig: .35, fade: 0, fadeCol: '#0a0d1e', t: st, aperture: .0015, maxblur: .006, bloom: .6, threshold: .8, radius: .5 });

    if (st < T_ROOM) {   // ══ #29 搬家貨車 / the moving van
      post.set({ scene: T, camera: tCam }); const tx = truckX(st), idle = st < 137.2 ? 1 : clamp(1 - (st - 137.2));
      truck.position.set(tx, .006 * Math.sin(st * 46) * idle, TZ); truck.userData.wheels.forEach(w => w.rotation.z = -(tx - 14) / .42); a3.setPose('A3');
      const AW = V(tx + 2.05, 0, TZ + .6);   // Angela 的世界位置 / Angela in world space
      k5.setPose('K5'); k5.position.copy(KP); face(k5, KP.x, KP.z, AW.x, AW.z);
      T.background = C('#161c40'); T.fog.color.set('#1a2046'); tw.hemi.intensity = 1.9; tw.moonL.intensity = 2.0; tw.moonL.color.set('#a8b8ff');
      lampL.position.set(15, 3.0, 7.1); lampL.intensity = 2.2; faceL.intensity = 0;
      const wide = st >= 139.5;
      for (const n of [nearN]) { n.pts.kai.base = n.pts.ang.base = wide ? 1.0 : .5; n.pts.kai.p.set(KP.x, wide ? 2.15 : 1.98, KP.z); n.pts.ang.p.set(AW.x, wide ? 2.95 : 2.72, AW.z); n.pts.kai.s.position.copy(n.pts.kai.p); n.pts.ang.s.position.copy(n.pts.ang.p); }
      nearN.update(st, { kai: 0, ang: 0 }, { 'kai-ang': [0, .1] });
      if (st < 137.9) {   // A：路邊看車窗，Kai 在前景（背影）/ from the kerb: Angela in the window, Kai's back in the foreground
        const look = camAt(tCam, [[136.0, [17.7, 1.7, 10.9], [16.0, 1.22, 6.2], 36, 'cut'], [137.9, [17.8, 1.7, 10.6], [16.25, 1.24, 6.2], 35]], st);
        faceL.position.set(17.2, 2.0, 8.6); faceL.intensity = 4; post.set({ focus: tCam.position.distanceTo(V(AW.x, 1.7, AW.z)), aperture: .0009, maxblur: .004, bloom: .45, threshold: .88 });
      } else if (st < 139.5) {   // B：從車窗回頭看，Kai 越來越遠 / looking back from the window: Kai gets farther away
        const cx = AW.x + .15, k = prog(st, 137.9, 139.5); tCam.position.set(cx, 1.72, TZ + 1.45); tCam.fov = lerp(40, 25, ease(k)); tCam.clearViewOffset(); tCam.updateProjectionMatrix(); tCam.lookAt(KP.x + .1, lerp(1.32, 1.12, k), KP.z);
        faceL.position.set(lerp(cx, KP.x + 1.2, .5), 1.9, 6.6); faceL.intensity = 5; post.set({ focus: tCam.position.distanceTo(V(KP.x, 1.3, KP.z)), aperture: .0012, maxblur: .005, bloom: .45, threshold: .88 });
      } else {   // C：高處遠景，車開走，線被拉得很長 / high and wide: the van drives off, the line stretches
        const look = camAt(tCam, [[139.5, [36.5, 3.3, 9.2], [26.5, 1.5, 6.5], 40, 'cut'], [141.26, [36.8, 3.6, 9.3], [28.5, 1.6, 6.5], 40]], st);
        faceL.position.set(KP.x + 1.5, 2.2, KP.z + 1); faceL.intensity = 6; post.set({ focus: tCam.position.distanceTo(look), aperture: .0003, maxblur: .002, bloom: .7, threshold: .7 });
      }
    } else if (st < T_STN) {   // ══ #30＋#31 新家的紙箱房間 / the box room
      post.set({ scene: B, camera: bCam }); drawScreen(st); const ring = st >= 142.45;
      tabL.position.copy(TP).add(V(TN.x * .25, .2, TN.z * .25)); tabL.intensity = ring ? (st < 143.6 ? .5 + .25 * Math.sin((st - 142.45) * 10) : .9) : 0;
      if (st < 143.2) {   // a：一個人坐在紙箱上 / alone on a box
        angB.setPose('A4'); angB.position.set(0, 0, 0); angB.rotation.y = SEAT_RY; netB.update(st, {}, {});
        camAt(bCam, [[T_ROOM, [-1.5, 1.4, 2.7], [.3, .66, 0], 38, 'cut'], [143.2, [-1.3, 1.32, 2.35], [.32, .66, 0], 37]], st);
        bFill.position.copy(bCam.position).add(V(0, .3, 0)); bFill.intensity = 5; bFill.distance = 9; post.set({ focus: bCam.position.distanceTo(V(0, .8, 0)), aperture: .0009, bloom: .5, threshold: .85, sat: .9 });
      } else if (st < 144.3) {   // b：平板特寫，Kai 打視訊來 / the tablet: Kai is calling
        angB.setPose('A4'); angB.position.set(0, 0, 0); angB.rotation.y = SEAT_RY; netB.update(st, {}, {});
        const c0 = TP.clone().add(V(0, .1, 0)), a = c0.clone().addScaledVector(TN, .66), b = c0.clone().addScaledVector(TN, .52);
        camAt(bCam, [[143.2, [a.x, a.y, a.z], [c0.x, c0.y, c0.z], 30, 'cut'], [144.3, [b.x, b.y, b.z], [c0.x, c0.y, c0.z], 30]], st);
        bFill.position.copy(bCam.position); bFill.intensity = 1.2; bFill.distance = 4; post.set({ focus: bCam.position.distanceTo(c0), aperture: .0025, bloom: .25, threshold: .95 });
      } else {   // c：她站起來，驚喜（A5）；線又亮起來 → 145.6 起畫面右邊是她、左邊是視訊格子 / she jumps up, delighted; from 145.6 she is on the right, the call grid on the left
        angB.setPose('A5'); angB.position.copy(AS); angB.rotation.y = ARY; const pop = st < 144.75 ? .07 * Math.sin(prog(st, 144.3, 144.75) * Math.PI) : 0; angB.position.y = pop;
        netB.update(st, { ang: 144.45 }, { 'ang-out': [144.6, 145.4] });
        const cp = AS.clone().addScaledVector(ADIR, 2.3), grid = st >= T_GRID;
        if (!grid) camAt(bCam, [[144.3, [cp.x, 1.3, cp.z], [AS.x, 1.2, AS.z], 30, 'cut'], [T_GRID, [cp.x - ADIR.x * .2, 1.3, cp.z - ADIR.z * .2], [AS.x, 1.2, AS.z], 29]], st);
        else { camAt(bCam, [[T_GRID, [cp.x, 1.3, cp.z], [AS.x, 1.16, AS.z], 35, 'cut'], [T_STN, [cp.x - ADIR.x * .15, 1.3, cp.z - ADIR.z * .15], [AS.x, 1.16, AS.z], 34]], st);
          bCam.setViewOffset(W, H, -655, 0, W, H); bCam.updateProjectionMatrix(); gridOn = true;
          bCam.updateMatrixWorld(); bCam.matrixWorldInverse.copy(bCam.matrixWorld).invert(); const p = AHEAD.clone().project(bCam); headPx = [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }
        bFill.position.copy(bCam.position).add(V(0, .2, 0)); bFill.intensity = 2.2 + .5 * prog(st, T_GRID, T_STN); bFill.distance = 7; bFill.color.set('#fff0e0');
        post.set({ focus: bCam.position.distanceTo(V(AS.x, 1.3, AS.z)), aperture: .0016, bloom: .5, threshold: .85, tint: '#fff6ec' });
      }
      bFill.color.set(st < 144.3 ? '#e6e9ff' : '#fff0e0');
    } else {   // ══ #32 清晨的月台：重逢 / the platform at dawn: together again
      post.set({ scene: P, camera: pCam, tint: '#fff6e8', sat: 1.08, bloom: .4, threshold: .9, vig: .28 });
      Object.values(FR).forEach(g => g.setPose(null)); const on = {}, grow = {};
      if (st < 152.3) {   // a：Angela 下車，Kai 迎上去（背影）/ Angela steps off; Kai (from behind) runs to meet her
        const k = easeOut(prog(st, T_STN, 152.3));
        angP.setPose('A6'); angP.position.set(.15, hop(st, 0), lerp(-1.75, -1.45, k)); angP.rotation.y = 0;
        kaiP.setPose('K6'); kaiP.position.set(-.8, hop(st, .5), lerp(1.2, 1.0, k)); kaiP.rotation.y = Math.PI + .12;
        FR.M1.setPose('M1'); FR.M1.position.set(1.5, 0, 1.2); FR.M1.rotation.y = Math.PI - .2;
        setDot('ang', .15, 1.85, -1.5); setDot('kai', -.8, 1.85, 1.1); setDot('M1', 1.5, 1.9, 1.2); on.ang = 0; on.kai = 0; on.M1 = 0; grow['kai-ang'] = [151.2, 152.0];
        camAt(pCam, [[T_STN, [.3, 1.5, 4.35], [.05, 1.0, -1.5], 41, 'cut'], [152.3, [.3, 1.48, 4.15], [.05, 1.02, -1.5], 40]], st);
        pFill.position.set(1.2, 2.0, 2.2); pFill.intensity = 5; post.set({ focus: pCam.position.distanceTo(V(.15, 1.2, -1.5)), aperture: .0007, maxblur: .004 });
      } else if (st < 153.9) {   // b：兩人面對面跳著靠近，同學在旁邊歡迎 / face to face, hopping closer; friends cheering beside them
        angP.setPose('A6'); angP.position.set(0, hop(st, 0), -.72); angP.rotation.y = 0; kaiP.setPose('K6'); kaiP.position.set(0, hop(st, .5), .72); kaiP.rotation.y = Math.PI;
        const F = [['M1', 2.0, .55], ['L1', 2.7, -.75], ['C1', 3.2, .95], ['C2', 3.9, -.15], ['T1', 4.6, .9]];
        F.forEach(([id, x, z]) => { const g = FR[id]; g.setPose(id); g.position.set(x, 0, z); face(g, x, z, 0, 0); setDot(id, x, g === FR.T1 ? 2.0 : 1.88, z); on[id] = 0; });
        setDot('ang', 0, 1.85, -.72); setDot('kai', 0, 1.85, .72); on.ang = 0; on.kai = 0; grow['kai-ang'] = [0, .1];
        [['kai', 'M1'], ['ang', 'L1'], ['M1', 'C1'], ['L1', 'C2'], ['C1', 'T1'], ['C2', 'T1'], ['M1', 'L1']].forEach(([a, b], i) => grow[a + '-' + b] = [152.4 + i * .15, 153.0 + i * .15]);
        camAt(pCam, [[152.3, [-3.4, 1.5, 3.3], [.8, 1.05, -.1], 36, 'cut'], [153.9, [-3.1, 1.48, 3.1], [.8, 1.07, -.1], 35]], st);
        pFill.position.set(-2.2, 2.0, 2.6); pFill.intensity = 6; post.set({ focus: pCam.position.distanceTo(V(0, 1.2, 0)), aperture: .0007, maxblur: .004 });
      } else {   // c：大家站在一起，光點全部連起來 / everyone together, every dot linked
        const G = [['ang', angP, 'A5', .4, .6, 1.82], ['kai', kaiP, 'K7', .3, 1.42, 1.95], ['M1', FR.M1, 'M1', .2, -.2, 1.85], ['L1', FR.L1, 'L1', -.1, 2.3, 1.85], ['C1', FR.C1, 'C1', 0, -1.0, 1.88], ['C2', FR.C2, 'C2', -.25, -1.85, 1.85], ['T1', FR.T1, 'T1', -.75, .22, 2.02]];
        G.forEach(([id, g, pose, x, z, dy], i) => { g.setPose(pose); const j = (id === 'ang' || id === 'kai') ? .05 * Math.max(0, Math.sin((st / .5 + i * .5) * Math.PI * 2)) : 0; g.position.set(x, j, z); face(g, x, z, 6.5, .3 + (z - .3) * .5); setDot(id, x, dy, z); on[id] = 0; });
        for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) { const key = IDS[i] + '-' + IDS[j], old = ['kai-ang', 'kai-M1', 'ang-L1', 'M1-C1', 'L1-C2', 'C1-T1', 'C2-T1', 'M1-L1'].includes(key); grow[key] = old ? [0, .1] : [153.95 + hash(i * 7 + j) * .5, 154.5 + hash(i * 7 + j) * .5]; }
        camAt(pCam, [[153.9, [6.0, 1.42, .3], [-.2, 1.15, .25], 33, 'cut'], [155.5, [6.7, 1.6, .3], [-.2, 1.24, .25], 33]], st);
        pFill.position.set(5, 2.2, .3); pFill.intensity = 3; post.set({ focus: pCam.position.distanceTo(V(0, 1.2, 0)), aperture: .0005, maxblur: .003, bloom: .5 + .15 * prog(st, 154.2, 155.5), threshold: .86 });
      }
      netP.update(st, on, grow, { pulse: 1.5 });
    }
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
    const n = TILES.filter(tl => st >= tl[4]).length;
    c.fillStyle = '#5fe07a'; c.beginPath(); c.arc(x + 62, y + 54, 11, 0, 7); c.fill(); c.fillStyle = '#eef2ff'; c.font = '800 36px "Comic Relief",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Group call', x + 84, y + 56);
    c.textAlign = 'right'; c.fillStyle = '#ffe08a'; c.fillText((n + 1) + ' online', x + w - 50, y + 56);
    const dots = [];
    TILES.forEach(([name, , , bg, t0], i) => { const [tx, ty] = tileXY(i), k = clamp((st - t0) / .4);
      c.fillStyle = '#1c2133'; c.beginPath(); c.roundRect(tx, ty, TW, TH, 20); c.fill();
      if (k <= 0) { for (let d = 0; d < 3; d++) { c.fillStyle = `rgba(150,160,200,${.25 + .35 * Math.max(0, Math.sin(st * 6 - d * .9 + i))})`; c.beginPath(); c.arc(tx + TW / 2 + (d - 1) * 34, ty + TH / 2, 9, 0, 7); c.fill(); } return; }
      const s = k < 1 ? .55 + .5 * Math.sin(k * Math.PI / 2) * (1 + .12 * Math.sin(k * Math.PI)) : 1;
      c.save(); c.globalAlpha = inK * Math.min(1, k * 2.5); c.translate(tx + TW / 2, ty + TH / 2); c.scale(s, s); c.translate(-TW / 2, -TH / 2);
      c.beginPath(); c.roundRect(0, 0, TW, TH, 20); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, TW, TH);
      c.save(); c.translate(TW / 2, TH + 40); c.rotate(.035 * Math.sin(st * 6.3 + i * 1.7)); c.drawImage(portraits[i], -TW / 2 - 14, -TH - 40 - 8 + 3 * Math.sin(st * 12.6 + i), TW + 28, (TW + 28) * TH / TW); c.restore();
      c.font = '800 30px "Comic Relief",sans-serif'; const nw = c.measureText(name).width + 34; c.fillStyle = 'rgba(20,24,40,.74)'; c.beginPath(); c.roundRect(12, TH - 56, nw, 44, 22); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(name, 29, TH - 33); c.restore();
      if (k < 1) { c.strokeStyle = `rgba(255,236,170,${1 - k})`; c.lineWidth = 8; c.beginPath(); c.roundRect(tx - 4, ty - 4, TW + 8, TH + 8, 24); c.stroke(); }
      dots[i] = [tx + TW - 30, ty + 30, t0]; });
    c.restore();
    // 光點和線：每多一個人上線，就多一顆光點連進來 / one more dot joins the net with every person who comes online
    if (headPx) { const [hx, hy] = headPx, L = (a, b) => { if (dots[a] && (b < 0 || dots[b])) { const t0 = Math.max(dots[a][2], b < 0 ? 0 : dots[b][2]) + .25, k = ease(clamp((st - t0) / .5)), e = b < 0 ? [hx, hy] : dots[b]; glowLine(c, dots[a][0], dots[a][1], e[0], e[1], k, st); } };
      L(0, 1); L(1, 2); L(2, -1); L(0, 3); L(3, 4); L(4, 5); L(5, -1); L(1, 4);
      dots.forEach((d, i) => { if (d) glowDot(c, d[0], d[1], 30 * clamp((st - d[2]) / .3) * (1 + .1 * Math.sin(st * 6.3 + i))); }); }
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay };
}
