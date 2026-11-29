// s04 — Verse 2＋間奏 2（全曲 68.5–94.5 s；本地秒 t＝全曲秒 − 68.5）情境 2：Mandy 跟媽媽回越南外婆家 5 天
//   #15 68.74 → 68.5 飛機小窗外的雲（她的光點飛得很遠）｜70.3 外婆家的夜晚：Mandy（M2）躺在蚊帳裡，光點連出窗外的線很細
//   #16 72.5 → 72.4 蚊帳裡俯拍：她睜大眼睛睡不著｜73.7 牆上兩個鐘：Vietnam 1:00、Taiwan 2:00（越南慢 1 小時）
//   #17 75.5 → 75.4 回憶泡泡（第二個 3D 場景畫進泡泡）：下課跳繩，Angela、Kai 在跳，Luke 和 Mandy 甩繩，兩個同學加油（6 人）
//   #18 82.5 → 81.2 外婆（G1）端著熱牛奶站在床邊，Mandy（M3）坐起來捧著杯子笑；手機亮了、同學的訊息；線變亮，外婆的光點連上（7）
//   間奏 2    85.2 越南的白天：市場，Mandy（M1）、外婆、媽媽（MO1 行李箱）｜88.6 拍照傳給同學（閃光、訊息泡泡）｜91.0 第 5 天回到教室，手上提著禮物袋，同學和老師圍著她
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, makeChar, loadModel, camAt, lightRig, cloudField, tree, W, H } from '../engine/world.js';
import { classroom, lightNet, alignModel, box, glowTex } from './sets.js';

const S0 = 68.5, DUR = 26.0, M = '../../models/';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
// M2 躺姿：網格主軸（頂點 PCA 量的）頭朝 (−.797,.487,−.357)；身體正面（左右對稱面＋臉的膚色頂點）朝 (.33,.85,.41)
export const M2_AXES = { head: [-.797, .487, -.357], front: [.33, .85, .41] };
const BED = { x: .9, hw: .6, top: .46, head: -1.85, foot: .05 };
function ctex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const o = { cv, g, tx, draw: (...a) => { draw(g, w, h, ...a); tx.needsUpdate = true; } }; o.draw(); return o; }
const plane = (w, h, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); return m; };

// 布披在人身上：照 sets.js drape() 的高度場做法（量模型頂點的高度，布一定在腿上面 1.5 公分）
// A cloth draped over a figure — same height-field idea as drape() in sets.js, for this scene's own bed.
function makeDrape(parent, { colA = '#e58aa0', colB = '#fbe3ea' } = {}) {
  const BL = { nx: 44, nz: 60, hw: BED.hw + .06, base: BED.top + .02, end: BED.foot - .03, lip: .055, edge: BED.hw - .012 }, NV = (BL.nx + 1) * (BL.nz + 1);
  const geo = new THREE.PlaneGeometry(1, 1, BL.nx, BL.nz); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NV * 3), 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  const cache = {}, cA = C(colA), cB = C(colB), cD = C(colA).multiplyScalar(.82);
  function drape(key, obj, z0, { yMax = BL.base + .32 } = {}) {
    if (mesh.userData.key === key) return; let c = cache[key];
    if (!c) {
      const { nx, nz, hw, base, end, lip, edge } = BL, W1 = nx + 1, zA = z0, zB = end + lip, xA = BED.x - hw, dx = 2 * hw / nx, dz = (zB - zA) / nz;
      const Hf = new Float32Array(NV).fill(base);
      if (obj) { obj.updateWorldMatrix(true, true); const v = V(0, 0, 0);
        obj.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position;
          for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); if (v.z < zA || v.z > zB || v.y > yMax || v.y < base - .1) continue;
            const ix = Math.round((v.x - xA) / dx), iz = Math.round((v.z - zA) / dz); if (ix < 0 || ix > nx || iz < 0 || iz > nz) continue; const k = iz * W1 + ix; if (v.y > Hf[k]) Hf[k] = v.y; } }); }
      const pass = (src, r, fn) => { const out = new Float32Array(NV); for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) { let a = fn === 'max' ? -1 : 0, n = 0;
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = Math.min(nx, Math.max(0, ix + i)), z = Math.min(nz, Math.max(0, iz + j)), q = src[z * W1 + x]; if (fn === 'max') a = Math.max(a, q); else { a += q; n++; } }
        out[iz * W1 + ix] = fn === 'max' ? a : a / n; } return out; };
      const tight = pass(Hf, 1, 'max'); let soft = pass(Hf, 2, 'max'); for (let i = 0; i < 9; i++) soft = pass(soft, 1, 'avg');
      const pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3);
      for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) { const k = iz * W1 + ix; let x = xA + ix * dx - BED.x, z = zA + iz * dz, y = Math.max(soft[k], tight[k]) + (obj ? .015 : 0);
        const ex = Math.max(0, Math.abs(x) - edge), ez = Math.max(0, z - end); x = Math.sign(x) * (Math.min(edge, Math.abs(x)) + ex * .2); z = Math.min(end, z) + ez * .2; y -= (ex + ez) * 4.2;   // 邊角稍微外張，不塌成一條線 / corners flare out a little, never collapse
        pos.set([BED.x + x, y, z], k * 3); const zz = zA + iz * dz, cc = zz < zA + .1 ? cB : (Math.floor((zz - zA) / .22) % 2 ? cD : cA); col.set([cc.r, cc.g, cc.b], k * 3); }
      c = cache[key] = { pos, col }; }
    geo.attributes.position.array.set(c.pos); geo.attributes.position.needsUpdate = true; geo.attributes.color.array.set(c.col); geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
    { const na = geo.attributes.normal; for (let i = 0; i < na.count; i++) if (!(Math.hypot(na.getX(i), na.getY(i), na.getZ(i)) > .5)) na.setXYZ(i, 0, 1, 0); } mesh.userData.key = key;
  }
  return { mesh, drape };
}
// 鐘（canvas）：鐘面＋下面的地名 / a wall clock with its place name underneath
function clockTex(label, hour) {
  return ctex(320, 410, (c, w, h, st = 0) => { c.clearRect(0, 0, w, h); const x = 160, y = 160, r = 140;
    c.fillStyle = '#fffdf4'; c.strokeStyle = '#6b4a34'; c.lineWidth = 16; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#4a3a34'; c.font = '800 40px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2; c.fillText(String(i), x + Math.cos(a) * r * .76, y + Math.sin(a) * r * .76 + 2); }
    const mn = (st - 72) / 60 / 60, ha = (hour + mn) / 12 * Math.PI * 2 - Math.PI / 2, ma = mn * Math.PI * 2 - Math.PI / 2, sa = Math.floor(st) / 60 * Math.PI * 2 - Math.PI / 2; c.lineCap = 'round';
    c.strokeStyle = '#3a2a2a'; c.lineWidth = 14; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ha) * r * .44, y + Math.sin(ha) * r * .44); c.stroke();
    c.lineWidth = 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ma) * r * .68, y + Math.sin(ma) * r * .68); c.stroke();
    c.strokeStyle = '#d23b32'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(sa) * r * .7, y + Math.sin(sa) * r * .7); c.stroke(); c.fillStyle = '#d23b32'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill();
    c.fillStyle = '#fff4d8'; c.strokeStyle = '#6b4a34'; c.lineWidth = 6; c.beginPath(); c.roundRect(30, 322, 260, 78, 18); c.fill(); c.stroke();
    c.fillStyle = '#3a2a2a'; c.font = '800 50px "Comic Relief",sans-serif'; c.fillText(label, x, 363); });
}

export async function setup({ renderer }) {
  // ════════ P. 飛機窗外 / outside the plane window ════════
  const P = new THREE.Scene(); P.background = C('#26346e');
  const pCam = new THREE.PerspectiveCamera(42, 16 / 9, .1, 400);
  const pClouds = cloudField({ n: 70, area: [260, 50], y: [-12, -5], size: [14, 30], seed: 4, color: '#9fb0e6', opacity: .85 }); pClouds.position.z = -55; P.add(pClouds);
  const pClouds2 = cloudField({ n: 30, area: [300, 20], y: [-20, -14], size: [30, 50], seed: 9, color: '#6f80c0', opacity: .9 }); pClouds2.position.z = -90; P.add(pClouds2);
  { const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#fff3cc', depthWrite: false })); moon.scale.setScalar(16); moon.position.set(-2, 9, -90); P.add(moon);
    const md = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: '#fff6d8' })); md.position.set(-2, 9, -89.9); P.add(md);
    const n = 160, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([(hash(i) - .5) * 260, 2 + hash(i + 300) * 60, -150], i * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); P.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff6d8', size: 2, sizeAttenuation: false })));
    P.add(new THREE.HemisphereLight('#aab8ff', '#2a3050', 1.6)); }
  const wing = new THREE.Group(); P.add(wing); wing.add(box(13, .28, 3.4, std('#b9c2dc', { roughness: .5 }), 0, 0, 0), box(.5, 1.1, 1.2, std('#d8deee'), -6.3, .55, .4));
  const wingLamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ff6a5a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); wingLamp.position.set(-6.3, 1.2, .4); wing.add(wingLamp);
  wing.position.set(9.5, -3.6, -13); wing.rotation.set(.05, .35, -.07);

  // ════════ G. 外婆家的房間（夜）/ grandma's bedroom at night ════════
  // x −2.5…2.5、z −2…3、高 2.7；後牆 z=−2：窗（x −2.1…−1.1、y 1.0…2.1）、兩個鐘（x −.52、0）；木板床 x .3…1.5、z −1.85….05、蓆面 y .46
  const G = new THREE.Scene(); G.background = C('#101838');
  const gCam = new THREE.PerspectiveCamera(36, 16 / 9, .02, 300); const gL = lightRig(G);
  gL.key.color.set('#9fb6ff'); gL.key.intensity = 1.3; gL.key.position.set(-4, 4.5, -7); gL.key.target.position.set(.9, .4, -.8);
  gL.hemi.color.set('#8a9ad0'); gL.hemi.groundColor.set('#3a3040'); gL.hemi.intensity = .7; gL.rim.intensity = 0;
  const WIN = { x0: -2.1, x1: -1.1, y0: 1.0, y1: 2.1 };
  const netP = {}; let lampL, lampShade, phone, phoneL, pillow;
  { const wm = std('#7ea39b'), T = .12, Hh = 2.7, wd = std('#6b4a34'), wd2 = std('#8a6444');
    const tile = ctex(256, 256, (c, w, h) => { c.fillStyle = '#9a6f58'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a5646'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); c.fillStyle = '#a67a62'; c.beginPath(); c.moveTo(128, 40); c.lineTo(216, 128); c.lineTo(128, 216); c.lineTo(40, 128); c.fill(); });
    tile.tx.wrapS = tile.tx.wrapT = THREE.RepeatWrapping; tile.tx.repeat.set(10, 10);
    const fl = plane(5, 5, new THREE.MeshStandardMaterial({ map: tile.tx, roughness: .7 }), 0, 0, .5); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl);
    G.add(box(5, T, 5, std('#6f8f88'), 0, Hh + T / 2, .5), box(T, Hh, 5, wm, -2.5 - T / 2, Hh / 2, .5), box(T, Hh, 5, wm, 2.5 + T / 2, Hh / 2, .5), box(5, Hh, T, wm, 0, Hh / 2, 3 + T / 2));
    const { x0, x1, y0, y1 } = WIN, z = -2, zc = z - T / 2;
    G.add(box(x0 + 2.5, Hh, T, wm, (-2.5 + x0) / 2, Hh / 2, zc), box(2.5 - x1, Hh, T, wm, (x1 + 2.5) / 2, Hh / 2, zc), box(x1 - x0, y0, T, wm, (x0 + x1) / 2, y0 / 2, zc), box(x1 - x0, Hh - y1, T, wm, (x0 + x1) / 2, (Hh + y1) / 2, zc));
    G.add(box(5, .5, .02, std('#5f857c'), 0, .25, z + .012));   // 牆裙 / dado
    // 木窗框＋直條窗花＋打開的木窗板 / wooden frame, bars and open shutters
    G.add(box(x1 - x0 + .12, .07, .2, wd, (x0 + x1) / 2, y0 - .02, z - .02), box(x1 - x0 + .1, .06, .08, wd, (x0 + x1) / 2, y1 + .02, z - .04), box(.06, y1 - y0, .08, wd, x0 - .02, (y0 + y1) / 2, z - .04), box(.06, y1 - y0, .08, wd, x1 + .02, (y0 + y1) / 2, z - .04));
    for (let i = 1; i < 5; i++) G.add(box(.022, y1 - y0, .022, wd, x0 + (x1 - x0) * i / 5, (y0 + y1) / 2, z - .07));
    G.add(box(.24, y1 - y0, .03, wd2, x0 - .17, (y0 + y1) / 2, z + .03), box(.24, y1 - y0, .03, wd2, x1 + .17, (y0 + y1) / 2, z + .03));
    // 木板床＋草蓆＋枕頭 / plank bed, woven mat, pillow
    const bx = BED.x; G.add(box(1.24, .1, 1.96, wd, bx, .37, -.9), box(1.24, .5, .06, wd, bx, .62, -1.9));
    for (const [x, zz] of [[-.56, -1.8], [.56, -1.8], [-.56, 0], [.56, 0]]) G.add(box(.09, .34, .09, wd, bx + x, .17, zz));
    const mat = ctex(256, 256, (c, w, h) => { c.fillStyle = '#e6d6a8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(160,130,70,.5)'; c.lineWidth = 2; for (let i = 0; i < 32; i++) { c.beginPath(); c.moveTo(0, i * 8 + 4); c.lineTo(w, i * 8 + 4); c.stroke(); } c.strokeStyle = '#c0523a'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); });
    const matM = box(1.18, .04, 1.9, new THREE.MeshStandardMaterial({ map: mat.tx, roughness: .95 }), bx, .44, -.9); G.add(matM);
    pillow = box(.5, .045, .34, std('#f6f1e4'), bx, .482, -1.47); G.add(pillow);
    // 蚊帳：四根竹竿＋上框＋薄紗（朝房間的那一面掀起來綁在床柱上）/ the mosquito net: posts, top frame, gauze (the room side is tied open)
    const bam = std('#b89a5a'), NX = .66, Z0n = -1.82, Z1n = .1, NT = 1.92;
    for (const [x, zz] of [[-NX, Z0n], [NX, Z0n], [-NX, Z1n], [NX, Z1n]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, NT, 8), bam); p.position.set(bx + x, NT / 2, zz); p.castShadow = true; G.add(p); }
    G.add(box(2 * NX, .03, .03, bam, bx, NT, Z0n), box(2 * NX, .03, .03, bam, bx, NT, Z1n), box(.03, .03, Z1n - Z0n, bam, bx - NX, NT, (Z0n + Z1n) / 2), box(.03, .03, Z1n - Z0n, bam, bx + NX, NT, (Z0n + Z1n) / 2));
    const gz = () => new THREE.MeshStandardMaterial({ color: '#eef4ff', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, roughness: 1 });
    const L = Z1n - Z0n, zm = (Z0n + Z1n) / 2, hh = NT - BED.top;
    netP.top = plane(2 * NX, L, gz(), bx, NT - .01, zm); netP.top.rotation.x = -Math.PI / 2; netP.back = plane(2 * NX, hh, gz(), bx, BED.top + hh / 2, Z0n);
    netP.front = plane(2 * NX, hh, gz(), bx, BED.top + hh / 2, Z1n); netP.right = plane(L, hh, gz(), bx + NX, BED.top + hh / 2, zm); netP.right.rotation.y = Math.PI / 2;
    netP.left = plane(L, hh, gz(), bx - NX, BED.top + hh / 2, zm); netP.left.rotation.y = Math.PI / 2;
    Object.values(netP).forEach(m => { m.renderOrder = 5; G.add(m); });
    // 掀起來的那一面：綁成一束垂在床頭柱旁 / the lifted side, gathered into a bundle by the head post
    netP.tie = new THREE.Group(); G.add(netP.tie); const tm = new THREE.MeshStandardMaterial({ color: '#e6ecf6', transparent: true, opacity: .55, roughness: 1 });
    const bun = new THREE.Mesh(new THREE.CylinderGeometry(.07, .035, 1.0, 10), tm); bun.position.set(bx - NX, 1.4, Z0n + .08); const bun2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .08, .4, 10), tm); bun2.position.set(bx - NX, .7, Z0n + .08);
    netP.tie.add(bun, bun2, box(.09, .03, .09, std('#d9668a'), bx - NX, .9, Z0n + .08));
    // 牆上的斗笠、月曆；床邊小凳上的小夜燈 / a conical hat and a calendar on the wall; a night light on a stool
    const hat = new THREE.Mesh(new THREE.ConeGeometry(.3, .13, 28, 1, true), std('#e2cf98', { side: THREE.DoubleSide })); hat.rotation.z = Math.PI / 2; hat.position.set(2.42, 1.85, .7); G.add(hat);
    G.add(box(.36, .34, .36, wd2, -.05, .17, -1.62)); lampShade = new THREE.Mesh(new THREE.CylinderGeometry(.05, .075, .12, 16, 1, true), std('#f2e2c4', { side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: .8 })); lampShade.position.set(-.05, .46, -1.66); G.add(lampShade);
    G.add(box(.07, .06, .07, std('#5a4636'), -.05, .37, -1.66));
    lampL = new THREE.PointLight('#ffc98a', .5, 3.2, 2); lampL.position.set(-.05, .52, -1.5); G.add(lampL);
    // 手機（放在蓆子上）/ the phone on the mat
    phone = new THREE.Group(); phone.position.set(bx - .4, .462, -1.12); phone.rotation.y = -.3; G.add(phone);
    phone.add(box(.075, .01, .15, std('#2a2a33', { roughness: .4 }), 0, .005, 0)); const scr = plane(.066, .138, new THREE.MeshBasicMaterial({ color: '#cfe6ff' }), 0, .0105, 0); scr.rotation.x = -Math.PI / 2; phone.add(scr); phone.userData.scr = scr;
    phoneL = new THREE.PointLight('#bfe0ff', 0, .9, 2); phoneL.position.set(bx - .4, .6, -1.12); G.add(phoneL);
    // 窗外：月亮、椰子樹剪影、遠方 / outside: moon, palm silhouettes
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#fff3cc', depthWrite: false, fog: false })); moon.scale.setScalar(3.6); moon.position.set(-1.0, 4.3, -30); G.add(moon);
    const md = new THREE.Mesh(new THREE.CircleGeometry(.6, 32), new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false })); md.position.set(-1.0, 4.3, -29.9); G.add(md);
    const dk = new THREE.MeshBasicMaterial({ color: '#0a1024' });
    for (let i = 0; i < 4; i++) { const p = palm(dk, dk, 3.2 + hash(i) * 1.6); p.position.set(-4.6 + i * 1.7 + hash(i + 3), -1.2, -9 - hash(i + 5) * 3); G.add(p); } }
  const clkV = clockTex('Vietnam', 1), clkT = clockTex('Taiwan', 2);
  const clkMat = [clkV, clkT].map(c => new THREE.MeshBasicMaterial({ map: c.tx, transparent: true, color: '#8f9cc4' }));
  G.add(plane(.42, .538, clkMat[0], -.52, 1.72, -1.985), plane(.42, .538, clkMat[1], .0, 1.72, -1.985));
  const blanket = makeDrape(G);
  const m2 = await loadModel(M + 'M2.glb', 1.18, { axis: 'xz' }); alignModel(m2, M2_AXES.head, M2_AXES.front, [0, 0, -1], [0, 1, 0], 1.40); G.add(m2);
  const M2P = V(BED.x, BED.top - .01, -.95), M3P = V(BED.x + .05, BED.top - .012, -1.02), HEADL = V(BED.x, .62, -1.47);
  const m3 = await makeChar(M, { M3: 'M3.glb' }, { default: .80 }); G.add(m3);
  const gma = await makeChar(M, { G1: 'G1.glb' }, { default: 1.5 }); G.add(gma); const GP = V(BED.x + 1.03, 0, -1.22);
  // 光點與線：細線＝離得很遠；亮線＝訊息來了 / dots and lines: the thin line = far away; the bright one = the message arrived
  const FAR = V(-1.75, 1.72, -24);
  const thin = lightNet(G, { size: .2, width: .0035 }); thin.point('m', V(BED.x, 1.3, -1.45), '#ffd27a'); thin.point('far', FAR); thin.line('m', 'far');
  const bright = lightNet(G, { size: .2, width: .011 }); bright.point('m', V(BED.x, 1.3, -1.45), '#ffd27a'); bright.point('far', FAR); bright.point('g', V(GP.x, 1.7, GP.z), '#ffb070'); bright.line('far', 'm'); bright.line('g', 'm');
  const farDots = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: i ? '#ffe08a' : '#9fd0ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(FAR.x - .9 + i * .45, FAR.y + (i % 2 ? .35 : -.2), FAR.z - 2); s.scale.setScalar(.75); G.add(s); farDots.push(s); }
  const setM = p => { for (const n of [thin, bright]) { n.pts.m.p.copy(p); n.pts.m.s.position.copy(p); } };

  // ════════ J. 回憶：下課跳繩（白天，畫進泡泡）/ the memory: jump rope at recess, rendered into the bubble ════════
  const J = new THREE.Scene(); J.background = C('#bfe6ff');
  const jCam = new THREE.PerspectiveCamera(34, 16 / 9, .1, 200); jCam.position.set(0, 1.35, 6.6); jCam.lookAt(0, 1.2, 0);
  { const gr = plane(60, 60, std('#8fc46a'), 0, 0, 0); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; J.add(gr); const tr = plane(60, 3, std('#d99a6a'), 0, .01, -4.2); tr.rotation.x = -Math.PI / 2; J.add(tr);
    J.add(box(16, 5, 3, std('#f1e2c4'), 0, 2.5, -10), box(16.4, .4, 3.4, std('#c9654a'), 0, 5.2, -10)); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) J.add(plane(1.1, 1.0, std('#7fb3d9'), -6.6 + i * 1.9, 1.5 + j * 2.1, -8.48));
    for (const [x, z, s] of [[-5.2, -5.5, 1], [5.6, -6, 2]]) { const t = tree({ h: 5, r: 1.6, crown: '#5fa24a', seed: s }); t.position.set(x, 0, z); J.add(t); }
    const sun = new THREE.DirectionalLight('#fff2d8', 2.8); sun.position.set(-4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 30 }); sun.shadow.bias = -.0004; J.add(sun, sun.target);
    J.add(new THREE.HemisphereLight('#eaf6ff', '#9fb07a', 1.3)); }
  const jA = await makeChar(M, { A5: 'A5.glb' }, { default: 1.45 }), jK = await makeChar(M, { K4: 'K4.glb' }, { default: 1.45 }), jL = await makeChar(M, { L1: 'L1.glb' }, { default: 1.45 }), jM = await makeChar(M, { M1: 'M1.glb' }, { default: 1.45 }),
    jC1 = await makeChar(M, { C1: 'C1.glb' }, { default: 1.5 }), jC2 = await makeChar(M, { C2: 'C2.glb' }, { default: 1.45 });
  [[jA, 'A5', -.44, 0, .08], [jK, 'K4', .46, 0, -.08], [jL, 'L1', -1.55, 0, .3], [jM, 'M1', 1.55, 0, -.3], [jC1, 'C1', -1.02, -1.75, .2], [jC2, 'C2', 1.05, -1.75, -.2]].forEach(([g, p, x, z, r]) => { g.setPose(p); g.position.set(x, 0, z); g.rotation.y = r; J.add(g); });
  // 甩繩的手：L1 舉起的手（模型座標 .22,1.2,.1）、M1 舉起的手（−.24,1.26,.14）/ the rope ends sit in the turners' raised hands
  const handW = (g, x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), g.rotation.y).add(g.position);
  const RA = handW(jL, .22, 1.2, .1), RB = handW(jM, -.24, 1.26, .14);
  const ropeMat = std('#e0475a', { roughness: .6 }); let rope = new THREE.Mesh(new THREE.BufferGeometry(), ropeMat); rope.castShadow = true; rope.frustumCulled = false; J.add(rope);
  function setRope(ph) { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, s = Math.sin(Math.PI * u) * 1.17; pts.push(RA.clone().lerp(RB, u).add(V(0, -Math.cos(ph) * s, Math.sin(ph) * s))); }
    rope.geometry.dispose(); rope.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .018, 6); }
  const stash = document.createElement('canvas'); stash.width = stash.height = 640; const sctx = stash.getContext('2d');

  // ════════ V. 越南的市場（白天）/ the market in Vietnam by day ════════
  const Vn = new THREE.Scene(); Vn.background = C('#a9def5');
  const vCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 300);
  { const gr = plane(80, 80, std('#d8b98c', { roughness: 1 }), 0, 0, 0); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; Vn.add(gr);
    const cols = ['#f2d16b', '#e9967a', '#8fc7b5', '#f4e3c1', '#7fb3d9', '#f0a8b8', '#f2d16b', '#b9d98a'];
    for (let i = 0; i < 8; i++) { const w = 2.6, h = 4.4 + hash(i + 2) * 2.4, x = -9.2 + i * 2.65; Vn.add(box(w, h, 3, std(cols[i]), x, h / 2, -8)); Vn.add(box(w + .1, .25, 3.1, std('#b5533c'), x, h + .12, -8));
      for (let j = 0; j < 2; j++) { if (1.9 + j * 1.7 + .6 > h) continue; Vn.add(plane(.8, 1.1, std('#3f5a54'), x - .5, 1.9 + j * 1.7, -6.48), plane(.8, 1.1, std('#3f5a54'), x + .6, 1.9 + j * 1.7, -6.48)); Vn.add(box(2.2, .08, .5, std('#e8e2d6'), x, 1.3 + j * 1.7, -6.3)); } }
    for (const [x, z, h, s] of [[-6.2, -5.4, 6.2, 1], [5.4, -5.6, 6.8, 2], [-1.6, -5.9, 5.6, 3]]) { const p = palm(std('#8a6a4a'), std('#4f9a4a', { side: THREE.DoubleSide, flatShading: true }), h, s); p.position.set(x, 0, z); Vn.add(p); }
    // 三個攤位：桌子、條紋遮陽棚、水果、斗笠 / three stalls: table, striped awning, fruit, conical hats
    const stripe = (a, b) => { const t = ctex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect(i * 32, 0, 32, h); } }); return t.tx; };
    const sign = (txt, bg) => ctex(512, 128, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff4d8'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#fff4d8'; c.font = '800 84px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 4); }).tx;
    [[-3.3, '#d9483a', 'Fruit', ['#e84a8a', '#f2b632', '#7fb83a']], [0, '#3a9a6a', 'Flowers', ['#f29ab8', '#ffd84d', '#f26a4a']], [3.3, '#3a7ad8', 'Hats', null]].forEach(([x, col, txt, fr], si) => { const z = -2.5, wdm = std('#9a7452');
      Vn.add(box(2.3, .08, 1.0, wdm, x, .82, z), box(2.2, .5, .04, std(col), x, .55, z + .5)); for (const [a, b] of [[-1.05, -.4], [1.05, -.4], [-1.05, .4], [1.05, .4]]) Vn.add(box(.07, .8, .07, wdm, x + a, .4, z + b));
      for (const a of [-1.2, 1.2]) Vn.add(box(.05, 2.5, .05, wdm, x + a, 1.25, z + .55), box(.05, 2.9, .05, wdm, x + a, 1.45, z - .55));
      const aw = plane(2.7, 1.25, new THREE.MeshStandardMaterial({ map: stripe(col, '#fff7e6'), side: THREE.DoubleSide, roughness: .9 }), x, 2.7, z); aw.rotation.x = -Math.PI / 2 + .35; aw.castShadow = true; Vn.add(aw);
      Vn.add(plane(1.5, .38, new THREE.MeshStandardMaterial({ map: sign(txt, col), roughness: .8 }), x, 2.2, z + .58));
      if (fr) for (let b = 0; b < 3; b++) { Vn.add(box(.62, .14, .7, std('#b98a56'), x - .7 + b * .7, .93, z)); for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(si === 1 ? .085 : .1, 12, 10), std(fr[b], { roughness: .6 })); f.position.set(x - .7 + b * .7 - .18 + (i % 3) * .18, 1.06 + (i === 4 ? .08 : 0), z - .2 + Math.floor(i / 3) * .2); f.castShadow = true; Vn.add(f); } }
      else for (let b = 0; b < 3; b++) for (let i = 0; i < 3 - (b % 2); i++) { const hh = new THREE.Mesh(new THREE.ConeGeometry(.3, .17, 24), std('#ecd9a0')); hh.position.set(x - .7 + b * .7, .95 + i * .055, z); hh.castShadow = true; Vn.add(hh); } });
    // 一串燈籠 / a string of lanterns
    const lc = ['#e0475a', '#f2b632', '#3aa89a', '#f07aa0', '#f28a3a'];
    for (let i = 0; i < 13; i++) { const x = -6 + i, y = 3.75 - .28 * Math.sin(Math.PI * ((i % 4) / 4 + .12)); const l = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), std(lc[i % 5], { emissive: lc[i % 5], emissiveIntensity: .25 })); l.scale.y = 1.25; l.position.set(x, y, -3.9); Vn.add(l); Vn.add(box(.1, .05, .1, std('#3a2a2a'), x, y + .22, -3.9)); }
    Vn.add(box(13, .012, .012, std('#3a2a2a'), 0, 3.98, -3.9));
    const cl = cloudField({ n: 14, area: [70, 6], y: [11, 17], size: [9, 16], seed: 6, opacity: .9 }); cl.position.z = -40; Vn.add(cl);
    const sun = new THREE.DirectionalLight('#fff0d0', 3.0); sun.position.set(5, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .5, far: 40 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; Vn.add(sun, sun.target);
    Vn.add(new THREE.HemisphereLight('#e6f6ff', '#d9b98a', 1.5)); }
  const vM = await makeChar(M, { M1: 'M1.glb' }, { default: 1.45 }), vG = await makeChar(M, { G1: 'G1.glb' }, { default: 1.5 }), vMo = await makeChar(M, { MO1: 'MO1.glb' }, { default: 1.6 });
  [[vM, 'M1', 0, .1, 0], [vG, 'G1', -.78, 0, .18], [vMo, 'MO1', 1.02, -.1, -.14]].forEach(([g, p, x, z, r]) => { g.setPose(p); g.position.set(x, 0, z); g.rotation.y = r; Vn.add(g); });
  const vNet = lightNet(Vn, { size: .22, width: .007 }); vNet.point('m', V(0, 1.78, .1), '#ffd27a'); vNet.point('g', V(-.78, 1.82, 0), '#ffb070'); vNet.point('mo', V(1.02, 1.93, -.1)); vNet.point('sky', V(-7, 9, -14));
  vNet.line('m', 'g'); vNet.line('m', 'mo'); vNet.line('m', 'sky');
  const shot = document.createElement('canvas'); shot.width = 480; shot.height = 360; const shctx = shot.getContext('2d');

  // ════════ K. 第 5 天回到教室（白天）/ day 5: back in the classroom ════════
  const K = new THREE.Scene(); K.background = C('#cfe8ff');
  const cls = classroom(K); const kCam = new THREE.PerspectiveCamera(40, 16 / 9, .05, 200);
  cls.desks.forEach(d => { if (d.r < 2) d.obj.visible = false; });
  { const bb = ctex(1024, 360, (c, w, h) => { c.fillStyle = '#2f5a44'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.92)'; c.font = '700 70px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Welcome back, Mandy!', w / 2, 84);
      c.fillStyle = 'rgba(255,240,170,.9)'; for (let i = 0; i < 5; i++) { c.save(); c.translate(312 + i * 100, 190); c.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, r = j % 2 ? 13 : 30; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore(); } });
    K.add(plane(3.4, 1.2, new THREE.MeshStandardMaterial({ map: bb.tx, roughness: .9 }), .3, 1.65, -4.425)); }
  const KC = V(.3, 1.4, .72);
  const kids = [['M1', 'M1.glb', 1.45, .32, -2.95, 'm'], ['A5', 'A5.glb', 1.45, -.4, -3.3, 'a'], ['K4', 'K4.glb', 1.45, -1.02, -3.1, 'k'], ['C2', 'C2.glb', 1.45, -1.62, -2.85, 'c2'], ['L1', 'L1.glb', 1.45, 1.1, -3.3, 'l'], ['C1', 'C1.glb', 1.5, 1.8, -3.05, 'c1'], ['T1', 'T1.glb', 1.62, 2.55, -3.5, 't']];
  const kNet = lightNet(K, { size: .17, width: .005 }); let kMandy;
  for (const [p, f, h, x, z, id] of kids) { const g = await makeChar(M, { [p]: f }, { default: h }); g.setPose(p); g.position.set(x, 0, z); g.rotation.y = Math.atan2(KC.x - x + (id === 'm' ? 0 : (.32 - x) * .9), KC.z - z); K.add(g);
    kNet.point(id, V(x, h + .13, z), id === 'm' ? '#ffd27a' : '#ffe08a'); if (id === 'm') kMandy = g; else kNet.line('m', id); }
  kNet.point('gma', V(-9, 4.5, -3.5), '#ffb070'); kNet.line('m', 'gma');
  // 禮物袋掛在 Mandy 垂下的那隻手上（模型座標 .33,.57,.05）/ a gift bag hanging from Mandy's lowered hand
  { const bag = new THREE.Group(); bag.position.set(.31, .6, .05); kMandy.add(bag); const red = std('#d9483a', { roughness: .7 });
    bag.add(box(.2, .2, .09, red, 0, -.15, 0), box(.2, .035, .092, std('#f2c230'), 0, -.15, 0), box(.035, .2, .092, std('#f2c230'), 0, -.15, 0));
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.055, .008, 6, 20, Math.PI), std('#f2c230')); hd.position.set(0, -.045, 0); bag.add(hd); }

  const post = makePost(renderer, G, gCam);
  const fillG = (k, col = '#dfe6ff', d = 4) => { gL.fill.position.copy(gCam.position).add(V(0, .2, 0)); gL.fill.intensity = k; gL.fill.distance = d; gL.fill.color.set(col); };
  const beat = st => Math.pow(.5 + .5 * Math.cos(Math.PI * 4 * st), 3);   // 拍點約每 0.5 秒 / a pulse every half second
  const keys = []; let mode = '', bub = null, msg = null, flash = 0;
  const scr = (p, cam) => { cam.updateMatrixWorld(true); const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };

  function roomBase(st) {
    post.set({ scene: G, camera: gCam }); pillow.position.z = -1.47; m2.visible = false; m3.setPose(null); gma.setPose(null); phone.visible = false; phoneL.intensity = 0; lampL.intensity = .5; lampShade.material.emissiveIntensity = .8;
    netP.left.visible = false; netP.front.visible = true; netP.top.visible = true; netP.right.visible = true; clkMat.forEach(m => m.color.set('#8f9cc4')); gL.key.intensity = 1.3; gL.hemi.intensity = .7;
    farDots.forEach((s, i) => { s.material.opacity = .7 + .3 * Math.sin(st * 2.3 + i * 1.7); });
  }
  const lie = () => { m2.visible = true; m2.position.copy(M2P); blanket.drape('M2', m2, -.9); setM(V(BED.x, 1.3, -1.45)); };

  function frame(t, st) {
    keys.length = 0; mode = ''; bub = null; msg = null; flash = 0;
    if (st < 72.4) keys.push('mind'); else if (st < 75.4) keys.push('wide awake'); else if (st < 76.88) keys.push('feel'); else if (st < 82.4) keys.push('one last time'); else if (st < 85.2) keys.push('pain');
    post.set({ sat: 1, tint: '#ffffff', vig: .35, fade: 0, fadeCol: '#fff2d8', t: st, aperture: .0015, maxblur: .006, bloom: .6, threshold: .8, radius: .5 });

    if (st < 70.3) {   // ── #15a 飛機小窗外的雲 / clouds outside the plane window
      mode = 'plane'; post.set({ scene: P, camera: pCam });
      pClouds.position.x = -(st - S0) * 7; pClouds2.position.x = -(st - S0) * 3; wingLamp.material.opacity = .3 + .7 * beat(st * .5); wingLamp.scale.setScalar(1.3);
      camAt(pCam, [[68.5, [0, 0, 0], [-1.2, -.9, -10], 42, 'cut'], [70.3, [0, 0, 0], [-1.2, -.8, -10], 41]], st);
      post.set({ focus: 60, aperture: .0002, maxblur: .002, bloom: .5, threshold: .85, fade: clamp(1 - (st - S0) / .35), fadeCol: '#0a0d1e' });
    } else if (st < 72.4) {   // ── #15b 外婆家的夜晚：蚊帳裡半睡半醒（遠、暗）；光點連出窗外的線很細 / grandma's house at night; the line out of the window is thin
      roomBase(st); lie(); thin.update(st, { m: 70.5, far: 0 }, { 'm-far': [70.7, 71.7] }); bright.update(st, {}, {});
      camAt(gCam, [[70.3, [-1.55, 1.6, 2.75], [-.55, 1.02, -1.2], 40, 'cut'], [72.4, [-1.45, 1.55, 2.45], [-.5, 1.0, -1.2], 39]], st);
      fillG(1.1, '#cfd8ff', 8); gL.hemi.intensity = 1.0; post.set({ focus: gCam.position.distanceTo(M2P), aperture: .0008, maxblur: .004 });
    } else if (st < 73.7) {   // ── #16a 蚊帳裡俯拍：睜大眼睛睡不著 / inside the net, from above: eyes wide open
      roomBase(st); lie(); thin.update(st, {}, {}); bright.update(st, {}, {}); netP.top.visible = false;
      camAt(gCam, [[72.4, [BED.x - .3, 1.7, -.72], [BED.x - .02, .55, -1.3], 34, 'cut'], [73.7, [BED.x - .26, 1.56, -.82], [BED.x - .02, .56, -1.34], 32]], st);
      fillG(1.5, '#dfe6ff', 4); post.set({ focus: gCam.position.distanceTo(HEADL), aperture: .0016 });
    } else if (st < 75.4) {   // ── #16b 牆上兩個鐘：Vietnam 1:00、Taiwan 2:00 / the two clocks: Vietnam is one hour behind
      roomBase(st); lie(); thin.update(st, {}, {}); bright.update(st, {}, {}); clkV.draw(st); clkT.draw(st); clkMat.forEach(m => m.color.set('#e4e9ff'));
      camAt(gCam, [[73.7, [-.6, 1.58, 1.05], [-.6, 1.56, -1.985], 30, 'cut'], [75.4, [-.6, 1.58, .85], [-.6, 1.56, -1.985], 30]], st);
      fillG(.9, '#dfe6ff', 4); post.set({ focus: gCam.position.distanceTo(V(-.26, 1.7, -1.985)), aperture: .001, bloom: .3, threshold: .92 });
    } else if (st < 81.2) {   // ── #17 回憶泡泡：下課跳繩 / the memory bubble: jump rope at recess
      // 先渲染回憶場景，存到泡泡用的畫布 / render the memory first and keep it for the bubble
      const ph = (st - 75.4) * Math.PI * 2 / 1.0, hop = .2 * Math.max(0, Math.cos(ph)); setRope(ph); jA.position.y = hop; jK.position.y = hop * .9;
      jCam.clearViewOffset(); jCam.updateProjectionMatrix(); post.set({ scene: J, camera: jCam, sat: 1.1, tint: '#fff8ea', bloom: .3, threshold: .9, focus: 6.6, aperture: .0002, maxblur: .002, vig: 0 }); post.render();
      sctx.drawImage(renderer.domElement, 420, 0, 1080, 1080, 0, 0, 640, 640);
      roomBase(st); lie(); thin.update(st, { m: 0, far: 0 }, { 'm-far': [0, .1] }); bright.update(st, {}, {}); netP.front.visible = false; netP.top.visible = false;
      camAt(gCam, [[75.4, [BED.x - 1.55, 1.42, .55], [BED.x + .5, .72, -1.3], 36, 'cut'], [81.2, [BED.x - 1.45, 1.36, .4], [BED.x + .5, .72, -1.3], 35]], st);
      fillG(1.3, '#dfe6ff', 5); post.set({ sat: 1, tint: '#ffffff', vig: .35, bloom: .6, threshold: .8, focus: gCam.position.distanceTo(HEADL), aperture: .0012, maxblur: .006 });
      const hp = scr(V(BED.x, .82, -1.5), gCam); bub = { hx: hp[0], hy: hp[1], k: clamp((st - 75.55) / .5), out: clamp((81.2 - st) / .3) };
    } else if (st < 85.2) {   // ── #18 外婆端來熱牛奶；手機亮了；線變亮，外婆連上（7）/ grandma brings warm milk; the phone lights up; the line glows, grandma joins
      roomBase(st); netP.front.visible = false; netP.right.visible = false; lampL.intensity = 1.5; lampShade.material.emissiveIntensity = 1.4; gL.hemi.intensity = .85;
      m3.setPose('M3'); m3.position.copy(M3P); m3.rotation.y = -.15; blanket.drape('M3', m3.pose('M3'), -.93);
      gma.setPose('G1'); gma.position.copy(GP); gma.rotation.y = -.9;
      const HM = V(M3P.x, 1.46, M3P.z - .2); setM(HM);
      const on = st >= 82.7; phone.visible = true; phone.userData.scr.material.color.set(on ? '#7fa6d8' : '#20242e'); phoneL.intensity = on ? .3 * clamp((st - 82.7) / .3) : 0; pillow.position.z = -1.68;
      thin.update(st, { m: 0, far: 0 }, { 'm-far': [0, .1] }); bright.update(st, { m: 83.2, far: 83.2, g: 84.0 }, { 'far-m': [83.2, 84.0], 'g-m': [84.1, 84.7] });
      camAt(gCam, [[81.2, [.0, 1.3, 1.75], [1.2, 1.0, -1.1], 37, 'cut'], [85.2, [.08, 1.27, 1.5], [1.2, 1.02, -1.1], 35]], st);
      fillG(2.1, '#ffe9d0', 6); post.set({ focus: gCam.position.distanceTo(HM), aperture: .0013, tint: '#fff6ea', fade: clamp((st - 84.95) / .25) });
      if (on) { const pp = scr(V(BED.x - .4, .5, -1.12), gCam); msg = { x: pp[0], y: pp[1], k: clamp((st - 82.85) / .35), out: clamp((85.1 - st) / .2) }; }
    } else if (st < 91.0) {   // ── 間奏 2a：越南的白天，市場；88.6 拍照傳給同學 / the market by day; at 88.6 a photo for the classmates
      mode = 'market'; post.set({ scene: Vn, camera: vCam }); const b = beat(st), snap = st >= 88.6;
      ['m', 'g', 'mo'].forEach(id => vNet.pts[id].base = .22 * (1 + .35 * b));
      vNet.update(st, { m: 85.6, g: 86.1, mo: 86.6, sky: 89.3 }, { 'm-g': [86.1, 86.7], 'm-mo': [86.6, 87.2], 'm-sky': [89.3, 90.2] });
      Object.values(vNet.lines).forEach(L => { if (L.m.visible) L.m.material.opacity = .55 + .45 * b; });
      if (!snap) camAt(vCam, [[85.2, [.5, 1.7, 7.6], [.1, 1.25, 0], 36, 'cut'], [88.6, [.3, 1.5, 5.6], [.1, 1.08, 0], 34]], st);
      else camAt(vCam, [[88.6, [.15, 1.32, 4.1], [.1, 1.08, 0], 34, 'cut'], [91.0, [.15, 1.3, 3.9], [.1, 1.08, 0], 34]], st);
      post.set({ focus: vCam.position.distanceTo(V(0, 1.1, 0)), aperture: .0009, maxblur: .005, bloom: .32, threshold: .92, sat: 1.08, tint: '#fff4e2', vig: .25, fade: Math.max(clamp(1 - (st - 85.2) / .3), clamp((st - 90.8) / .2) * .0) });
      post.render(); if (snap) { shctx.drawImage(renderer.domElement, 240, 0, 1440, 1080, 0, 0, 480, 360); flash = clamp(1 - (st - 88.6) / .35); msg = { k: clamp((st - 89.0) / .35), st }; } return;
    } else {   // ── 間奏 2b：第 5 天回到教室，提著禮物袋；大家圍著她 / day 5: back in class with a gift bag
      mode = 'class'; post.set({ scene: K, camera: kCam }); const b = beat(st);
      Object.entries(kNet.pts).forEach(([id, p]) => p.base = (id === 'gma' ? .5 : .17) * (1 + .35 * b));
      const on = {}, grow = {}; kids.forEach(([, , , , , id], i) => { on[id] = 91.2 + i * .12; if (id !== 'm') grow['m-' + id] = [91.5 + i * .12, 92.1 + i * .12]; }); on.gma = 92.6; grow['m-gma'] = [92.6, 93.4];
      kNet.update(st, on, grow); Object.values(kNet.lines).forEach(L => { if (L.m.visible) L.m.material.opacity = .5 + .5 * b; });
      camAt(kCam, [[91.0, [KC.x, KC.y, KC.z], [.3, .95, -3.1], 47, 'cut'], [94.5, [KC.x, KC.y - .02, KC.z - .15], [.3, .95, -3.1], 46.5]], st);
      post.set({ focus: kCam.position.distanceTo(V(.3, 1.1, -3.05)), aperture: .0009, maxblur: .004, bloom: .32, threshold: .92, sat: 1.05, tint: '#fff8ee', vig: .25 });
    }
    post.render();
  }

  // 字幕底下的 2D：飛機艙壁＋小窗；回憶泡泡 / 2D under the subtitles: the cabin wall with its window; the memory bubble
  function under(c, st) {
    if (mode === 'plane') {
      const wx = 250, wy = 120, ww = 520, wh = 660, k = clamp((st - 68.7) / 1.2);
      // 她的光點往右飛走，後面拖著一條很細的線 / her dot flies off to the right, trailing a very thin line
      const dx = wx + 130 + 250 * ease(k), dy = wy + 250 - 60 * ease(k); c.save(); const gl = c.createLinearGradient(wx, 0, dx, 0); gl.addColorStop(0, 'rgba(255,224,138,0)'); gl.addColorStop(1, 'rgba(255,224,138,.9)');
      c.strokeStyle = gl; c.lineWidth = 2.5; c.beginPath(); c.moveTo(wx - 20, wy + 330); c.quadraticCurveTo(wx + 150, wy + 300, dx, dy); c.stroke();
      const g2 = c.createRadialGradient(dx, dy, 0, dx, dy, 46); g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(.25, 'rgba(255,226,150,.9)'); g2.addColorStop(1, 'rgba(255,210,120,0)'); c.fillStyle = g2; c.beginPath(); c.arc(dx, dy, 46, 0, 7); c.fill(); c.restore();
      const g = c.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#39425f'); g.addColorStop(1, '#232a42'); c.fillStyle = g; c.beginPath(); c.rect(0, 0, 1920, 1080); c.roundRect(wx, wy, ww, wh, 210); c.fill('evenodd');
      c.strokeStyle = '#6b769c'; c.lineWidth = 26; c.beginPath(); c.roundRect(wx - 13, wy - 13, ww + 26, wh + 26, 222); c.stroke(); c.strokeStyle = '#1a2036'; c.lineWidth = 8; c.beginPath(); c.roundRect(wx + 2, wy + 2, ww - 4, wh - 4, 208); c.stroke();
      c.strokeStyle = 'rgba(20,26,46,.6)'; c.lineWidth = 3; for (const x of [130, 900, 1670]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1080); c.stroke(); }
      // 旁邊一扇只看得到一半的窗 / half of the next window
      c.fillStyle = '#1a2036'; c.beginPath(); c.roundRect(1020, wy, ww, wh, 210); c.fill(); c.strokeStyle = '#6b769c'; c.lineWidth = 26; c.beginPath(); c.roundRect(1007, wy - 13, ww + 26, wh + 26, 222); c.stroke();
      c.fillStyle = '#4a5478'; c.beginPath(); c.roundRect(1022, wy + 2, ww - 4, wh * .82, [208, 208, 30, 30]); c.fill();
    }
    if (bub && bub.k > 0) {
      const k = bub.k, a = Math.min(1, k * 1.6) * bub.out, cx = 880, cy = 468, R = 292 * (k < 1 ? .5 + .5 * Math.sin(k * Math.PI / 2) * (1 + .12 * Math.sin(k * Math.PI)) : 1 + .008 * Math.sin(st * 2.2));
      c.save(); c.globalAlpha = a;
      // 從頭旁邊冒上來的小泡泡 / small bubbles rising from her head
      [[.0, 15], [.3, 24], [.62, 36]].forEach(([u, r], i) => { if (k * 3 < i * .6) return; const x = lerp(bub.hx + 40, cx - R * .92, u), y = lerp(bub.hy - 30, cy + R * .55, u) - 26 * Math.sin(u * Math.PI);
        c.fillStyle = '#fffdf6'; c.strokeStyle = 'rgba(120,130,180,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y + 3 * Math.sin(st * 3 + i), r, 0, 7); c.fill(); c.stroke(); });
      c.shadowColor = 'rgba(10,10,40,.55)'; c.shadowBlur = 30; c.fillStyle = '#fffdf6'; c.beginPath(); for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2; c.moveTo(cx + Math.cos(an) * R * .97 + R * .2, cy + Math.sin(an) * R * .97); c.arc(cx + Math.cos(an) * R * .97, cy + Math.sin(an) * R * .97, R * .2, 0, 7); } c.arc(cx, cy, R, 0, 7); c.fill(); c.shadowColor = 'transparent';
      c.beginPath(); c.arc(cx, cy, R * .98, 0, 7); c.clip(); c.drawImage(stash, cx - R, cy - R, R * 2, R * 2);
      const vg = c.createRadialGradient(cx, cy, R * .72, cx, cy, R); vg.addColorStop(0, 'rgba(255,253,246,0)'); vg.addColorStop(1, 'rgba(255,253,246,.85)'); c.fillStyle = vg; c.fillRect(cx - R, cy - R, R * 2, R * 2);
      c.restore();
    }
  }
  const heart = (c, x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + s * .3); c.bezierCurveTo(x - s * .6, y - s * .2, x - s * .4, y - s * .75, x, y - s * .38); c.bezierCurveTo(x + s * .4, y - s * .75, x + s * .6, y - s * .2, x, y + s * .3); c.fill(); };
  // 訊息泡泡：x,y 左上角；who＝名字；lines＝文字 / a chat bubble
  function chat(c, x, y, bw, bh, k, who, col, draw, tail = 'r') {
    if (k <= 0) return; const s = k < 1 ? .3 + .85 * Math.sin(k * Math.PI / 2) * (1 + .2 * Math.sin(k * Math.PI)) : 1;
    c.save(); c.globalAlpha *= Math.min(1, k * 2); c.translate(x + bw / 2, y + bh / 2); c.scale(s, s); c.translate(-bw / 2, -bh / 2);
    c.shadowColor = 'rgba(10,10,30,.5)'; c.shadowBlur = 24; c.shadowOffsetY = 8; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, 0, bw, bh, 30); c.fill();
    c.beginPath(); if (tail === 'r') { c.moveTo(bw - 70, bh - 4); c.lineTo(bw - 16, bh + 40); c.lineTo(bw - 126, bh - 4); } else { c.moveTo(70, bh - 4); c.lineTo(16, bh + 40); c.lineTo(126, bh - 4); } c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = col; c.font = '800 32px "Comic Relief",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(who, 28, 36); draw(c, bw, bh); c.restore();
  }
  function overlay(c, t, st) {
    if (mode === '' && msg && msg.k > 0) {   // #18 同學的訊息（手機上方）/ the classmates' message above the phone
      c.save(); c.globalAlpha = msg.out; const x = 40, y = 186;
      chat(c, x, y, 430, 180, msg.k, 'Angela & Kai', '#e8743a', (c, bw) => { c.fillStyle = '#3a2a3a'; c.font = '800 42px "Comic Relief",sans-serif'; c.fillText('We miss you,', 28, 88); c.fillText('Mandy!', 28, 138); heart(c, bw - 86, 134, 58 * (1 + .07 * Math.sin(st * 7)), '#e0475a'); }, 'l'); c.restore();
    }
    if (mode === 'market' && msg) {   // 間奏：拍照 → 傳給同學 → 同學回訊息 / snap → send → replies
      // 觀景窗四角 / viewfinder corners
      const vk = clamp((st - 88.6) / .2) * clamp((89.5 - st) / .3); if (vk > 0) { c.save(); c.globalAlpha = vk; c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; const L = 70; for (const [x, y, sx, sy] of [[470, 150, 1, 1], [1450, 150, -1, 1], [470, 800, 1, -1], [1450, 800, -1, -1]]) { c.beginPath(); c.moveTo(x + sx * L, y); c.lineTo(x, y); c.lineTo(x, y + sy * L); c.stroke(); } c.restore(); }
      chat(c, 36, 250, 400, 410, msg.k, 'Mandy', '#d9a21a', (c, bw) => { c.fillStyle = '#eee'; c.fillRect(28, 62, bw - 56, 266); c.drawImage(shot, 32, 66, bw - 64, 258); c.fillStyle = '#3a2a3a'; c.font = '800 34px "Comic Relief",sans-serif'; c.fillText('Hello from Vietnam!', 28, 368); }, 'r');
      chat(c, 1560, 140, 300, 130, clamp((st - 89.9) / .3), 'Kai', '#3a7ad8', c => { c.fillStyle = '#3a2a3a'; c.font = '800 42px "Comic Relief",sans-serif'; c.fillText('Wow!', 28, 88); heart(c, 220, 84, 46, '#e0475a'); }, 'l');
      chat(c, 1510, 700, 380, 130, clamp((st - 90.3) / .3), 'Angela', '#e8743a', c => { c.fillStyle = '#3a2a3a'; c.font = '800 42px "Comic Relief",sans-serif'; c.fillText('See you soon!', 28, 88); }, 'l');
      if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash * .9})`; c.fillRect(0, 0, 1920, 1080); }
    }
    if (mode === 'market' && st < 88.4) label(c, 'Vietnam', clamp((st - 85.5) / .4) * clamp((88.4 - st) / .3));
    if (mode === 'class') label(c, 'Day 5', clamp((st - 91.2) / .4) * clamp((94.3 - st) / .3));
  }
  function label(c, txt, a) { if (a <= 0) return; c.save(); c.globalAlpha = a; c.font = '800 60px "Comic Relief",sans-serif'; const w = c.measureText(txt).width + 70; c.fillStyle = 'rgba(255,244,216,.94)'; c.shadowColor = 'rgba(30,20,10,.35)'; c.shadowBlur = 16; c.beginPath(); c.roundRect(70, 60, w, 96, 48); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#5a3a1a'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, 105, 111); c.restore(); }
  return { dur: DUR, songStart: S0, frame, keys, overlay, under };
}

// 椰子樹（樹幹＋下垂的葉片）/ a palm: trunk plus drooping fronds
function palm(trunkMat, leafMat, h = 6, seed = 1) {
  const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(.1, .17, h, 8), trunkMat); t.position.y = h / 2; t.castShadow = true; g.add(t);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + seed, piv = new THREE.Group(); piv.position.y = h; piv.rotation.y = a; const lf = new THREE.Mesh(new THREE.ConeGeometry(.34, 2.3, 4), leafMat); lf.scale.z = .16; lf.rotation.z = -Math.PI / 2 - .5 - .2 * hash(seed * 9 + i); lf.position.set(.95, -.38, 0); lf.castShadow = true; piv.add(lf); g.add(piv); }
  g.rotation.z = .06 * (hash(seed) - .5); return g;
}
