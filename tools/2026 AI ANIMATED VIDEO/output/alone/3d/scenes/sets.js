// sets.js — 〈Alone〉共用場景：Kai 的臥室（夜）、教室（白天、較亮）、夜晚小鎮、發光連線網
// Shared sets: Kai's bedroom at night, the bright classroom, the night town, and the glowing dot-and-line network.
// 規則：每一格只由時間決定；所有尺寸以公尺計（11 歲孩子站高約 1.45 m）。
import { THREE, V, C, hash, clamp, ease, lerp, prog } from '../engine/world.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
export function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const o = { cv, g, tx, draw: (...a) => { draw(g, w, h, ...a); tx.needsUpdate = true; } }; o.draw(0); return o; }
let _glow;
export function glowTex() { if (_glow) return _glow; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, 'rgba(255,240,190,.95)'); gr.addColorStop(.45, 'rgba(255,214,120,.35)'); gr.addColorStop(1, 'rgba(255,200,100,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); _glow = new THREE.CanvasTexture(cv); _glow.colorSpace = THREE.SRGBColorSpace; return _glow; }

// ── 躺姿模型轉正：用網格主軸把「頭」對到 head、「身體正面」對到 front / lay a pose model down using its mesh axes
// headAxis/frontAxis：模型自己的方向（src 量出來的主軸）；toHead/toFront：世界方向
export function alignModel(holder, headAxis, frontAxis, toHead, toFront, length) {
  const a = V(...headAxis).normalize(), n = V(...frontAxis).normalize(); n.sub(a.clone().multiplyScalar(n.dot(a))).normalize();
  const S = new THREE.Matrix4().makeBasis(a, n, a.clone().cross(n));
  const b = V(...toHead).normalize(), m = V(...toFront).normalize(); const T = new THREE.Matrix4().makeBasis(b, m, b.clone().cross(m));
  const R = T.multiply(S.invert()); const inner = holder.children[0];
  const piv = new THREE.Group(); holder.add(piv); piv.add(inner); piv.quaternion.setFromRotationMatrix(R);
  // 精確外框（逐頂點）：預設的外框是把未旋轉的盒子轉過去，會偏大，人會浮起來 / precise per-vertex box, or the body floats
  holder.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(piv, true);
  if (length) { const ext = Math.abs(bb.getSize(V(0, 0, 0)).dot(V(...toHead).normalize().set(Math.abs(toHead[0]), Math.abs(toHead[1]), Math.abs(toHead[2])))); piv.scale.setScalar(length / ext); holder.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(piv, true); }
  const c = bb.getCenter(V(0, 0, 0));
  piv.position.set(-c.x, -bb.min.y, -c.z); holder.userData.size = bb.getSize(V(0, 0, 0)); return holder;
}

// ═════════ Kai 的臥室 / Kai's bedroom ═════════
// x −2.5…2.5、z −2…3、高 2.7；後牆 z=−2 有窗（x −1.05…0.25、y .9…2.2）；床靠右牆（x 1.45…2.45、z −1.95….05、床墊面 y .48）
export const WIN = { x0: -1.05, x1: .25, y0: .9, y1: 2.2, z: -2 };
export const BED = { x: 1.95, top: .48, head: -1.78, foot: .02 };
export function kaiRoom(scene) {
  const g = new THREE.Group(); scene.add(g);
  const wm = std('#8e9bb8'), fm = std('#7a6656', { roughness: .8 }), T = .12, Hh = 2.7;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), fm); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, .5); fl.receiveShadow = true; g.add(fl);
  for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.01, 5), std('#5e5246')); s.rotation.x = -Math.PI / 2; s.position.set(-2.5 + i * .5, .002, .5); g.add(s); }
  g.add(box(5, T, 5, wm, 0, Hh + T / 2, .5));
  g.add(box(T, Hh, 5, wm, -2.5 - T / 2, Hh / 2, .5), box(T, Hh, 5, wm, 2.5 + T / 2, Hh / 2, .5), box(5, Hh, T, wm, 0, Hh / 2, 3 + T / 2));
  const { x0, x1, y0, y1, z } = WIN, zc = z - T / 2;
  g.add(box(x0 + 2.5, Hh, T, wm, (-2.5 + x0) / 2, Hh / 2, zc), box(2.5 - x1, Hh, T, wm, (x1 + 2.5) / 2, Hh / 2, zc),
        box(x1 - x0, y0, T, wm, (x0 + x1) / 2, y0 / 2, zc), box(x1 - x0, Hh - y1, T, wm, (x0 + x1) / 2, (Hh + y1) / 2, zc));
  const frm = std('#e8e2d6');
  g.add(box(x1 - x0 + .1, .06, .2, frm, (x0 + x1) / 2, y0 - .01, z - .02));
  g.add(box(x1 - x0, .04, .05, frm, (x0 + x1) / 2, y1, z - .06), box(.04, y1 - y0, .05, frm, x0, (y0 + y1) / 2, z - .06), box(.04, y1 - y0, .05, frm, x1, (y0 + y1) / 2, z - .06));
  g.add(box(.035, y1 - y0, .04, frm, (x0 + x1) / 2, (y0 + y1) / 2, z - .06), box(x1 - x0, .035, .04, frm, (x0 + x1) / 2, (y0 + y1) / 2 + .1, z - .06));
  // 窗簾（兩片，拉開）/ curtains, drawn open
  const cur = std('#d97a5a', { roughness: .95 }); g.add(box(.28, 1.6, .04, cur, x0 - .18, 1.55, z + .08), box(.28, 1.6, .04, cur, x1 + .18, 1.55, z + .08));
  // 床、被子、枕頭 / bed, blanket, pillow
  const bed = new THREE.Group(); g.add(bed);
  bed.add(box(1.0, .3, 2.0, std('#6b5444'), BED.x, .15, -.95), box(.96, .16, 1.94, std('#e9eef5'), BED.x, .38, -.95), box(1.0, .8, .06, std('#6b5444'), BED.x, .4, -1.97));
  const pillow = box(.62, .06, .36, std('#f4f1ea'), BED.x, .49, -1.72); bed.add(pillow);
  // 被子：一塊布披在腿上。腿的高度由模型頂點量出來（高度場），布一定在腿上面 1.5 公分，腿不會穿出來。
  // The blanket is a draped cloth: a height field measured from the pose model's own vertices, so legs never poke through.
  const BL = { nx: 44, nz: 60, hw: .56, base: .5, end: BED.foot + .01, lip: .055 }, NV = (BL.nx + 1) * (BL.nz + 1);
  const bGeo = new THREE.PlaneGeometry(1, 1, BL.nx, BL.nz); bGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NV * 3), 3));
  const blanket = new THREE.Mesh(bGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })); blanket.castShadow = true; blanket.receiveShadow = true; blanket.frustumCulled = false; bed.add(blanket);
  const bCache = {}, cA = C('#5a86c8'), cB = C('#e6edf8');
  // drape(key, obj, z0)：obj＝目前姿勢的模型（已放好位置），z0＝被子上緣（腰／大腿）的 z；obj 為 null＝平鋪
  function drape(key, obj, z0, { yMax = .84 } = {}) {
    if (blanket.userData.key === key) return; let c = bCache[key];
    if (!c) {
      const { nx, nz, hw, base, end, lip } = BL, W1 = nx + 1, zA = z0, zB = end + lip, xA = BED.x - hw, dx = 2 * hw / nx, dz = (zB - zA) / nz;
      let Hf = new Float32Array(NV).fill(base);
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
        const ex = Math.max(0, Math.abs(x) - .505), ez = Math.max(0, z - end); x = Math.sign(x) * (Math.min(.505, Math.abs(x)) + ex * .2); z = Math.min(end, z) + ez * .2; y -= (ex + ez) * 4.2;   // 邊角不能塌成一條線（退化三角形的法線是 0，光照會算出 NaN，光暈把它擴成黑色方塊）   // 床邊、床尾往下垂 / hangs over the sides and the foot
        pos.set([BED.x + x, y, z], k * 3); const cc = (zA + iz * dz) < zA + .1 ? cB : cA; col.set([cc.r, cc.g, cc.b], k * 3); }
      c = bCache[key] = { pos, col }; }
    bGeo.attributes.position.array.set(c.pos); bGeo.attributes.position.needsUpdate = true; bGeo.attributes.color.array.set(c.col); bGeo.attributes.color.needsUpdate = true; bGeo.computeVertexNormals(); { const na = bGeo.attributes.normal; for (let i = 0; i < na.count; i++) if (!(Math.hypot(na.getX(i), na.getY(i), na.getZ(i)) > .5)) na.setXYZ(i, 0, 1, 0); } blanket.userData.key = key;
  }
  drape('flat', null, -1.25);
  // 床頭櫃＋檯燈 / nightstand with a lamp
  g.add(box(.42, .5, .38, std('#6b5444'), 1.18, .25, -1.7));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, .14, 16, 1, true), std('#f2e2c4', { side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: .9 })); shade.position.set(1.06, .72, -1.78); g.add(shade);
  g.add(box(.02, .16, .02, std('#444'), 1.06, .58, -1.78));
  const lamp = new THREE.PointLight('#ffc98a', .9, 3.2, 2); lamp.position.set(1.06, .7, -1.7); g.add(lamp);
  // 電子體溫計（螢幕是 canvas）/ digital thermometer on the nightstand
  const thermo = new THREE.Group(); thermo.position.set(1.28, .505, -1.58); thermo.rotation.set(0, -.5, 0); g.add(thermo);
  thermo.add(box(.2, .016, .045, std('#9fb2c8', { roughness: .6 }), 0, .008, 0)); const tip = box(.04, .012, .012, std('#c0c6cc', { metalness: .6, roughness: .3 }), -.115, .008, 0); thermo.add(tip);
  const tScreen = canvasTex(256, 96, (c, w, h, v) => { c.fillStyle = '#8fa88a'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c160c'; c.font = '900 70px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v ? v.toFixed(1) + '°C' : '', w / 2, h / 2 + 4); });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.085, .032), new THREE.MeshBasicMaterial({ map: tScreen.tx })); scr.rotation.x = -Math.PI / 2; scr.position.set(.03, .0175, 0); thermo.add(scr);
  // 月曆（五天圈起來；第 n 天打勾）/ calendar: five sick days circled, ticked one by one
  const cal = canvasTex(400, 440, (c, w, h, ticks = 0) => {
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0475a'; c.fillRect(0, 0, w, 90); c.fillStyle = '#fff'; c.font = '900 56px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MAY', w / 2, 48);
    c.font = '700 30px "Comic Relief",sans-serif'; for (let i = 0; i < 28; i++) { const cx = 36 + (i % 7) * 55, cy = 130 + Math.floor(i / 7) * 74; c.fillStyle = '#5a4a4a'; c.fillText(String(i + 1), cx, cy); }
    for (let d = 0; d < 5; d++) { const i = 8 + d, cx = 36 + (i % 7) * 55, cy = 130 + Math.floor(i / 7) * 74; c.strokeStyle = '#e0475a'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 24, 0, 7); c.stroke();
      if (ticks > d) { const k = clamp(ticks - d); c.strokeStyle = '#2f9a4a'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 18, cy); if (k < .4) c.lineTo(cx - 18 + 14 * k / .4, cy + 14 * k / .4); else { c.lineTo(cx - 4, cy + 14); c.lineTo(cx - 4 + 30 * (k - .4) / .6, cy + 14 - 34 * (k - .4) / .6); } c.stroke(); } } });
  const calM = new THREE.Mesh(new THREE.PlaneGeometry(.5, .55), new THREE.MeshStandardMaterial({ map: cal.tx, roughness: .9 })); calM.position.set(.82, 1.5, -1.935); g.add(calM);
  // 掛鐘（canvas，給時間）/ wall clock
  const clk = canvasTex(256, 256, (c, w, h, hh = 11.5) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.strokeStyle = '#5a4636'; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 118, 0, 7); c.fill(); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillStyle = '#5a4636'; c.beginPath(); c.arc(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95, 6, 0, 7); c.fill(); }
    const ha = hh / 12 * Math.PI * 2 - Math.PI / 2, ma = (hh % 1) * Math.PI * 2 - Math.PI / 2; c.lineCap = 'round'; c.lineWidth = 12; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(ha) * 55, 128 + Math.sin(ha) * 55); c.stroke();
    c.strokeStyle = '#c8352e'; c.lineWidth = 7; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(ma) * 85, 128 + Math.sin(ma) * 85); c.stroke(); });
  const clkM = new THREE.Mesh(new THREE.CircleGeometry(.2, 40), new THREE.MeshStandardMaterial({ map: clk.tx, transparent: true, roughness: .6 })); clkM.position.set(-1.75, 1.95, -1.935); g.add(clkM);
  // 書桌、椅子、書包（房間另一邊）/ desk, chair and school bag on the other side
  const wd = std('#8a6a4e'); g.add(box(1.0, .05, .5, wd, -1.9, .7, .2), box(.05, .7, .45, wd, -2.35, .35, .2), box(.05, .7, .45, wd, -1.45, .35, .2));
  g.add(box(.4, .04, .4, std('#3a7ad8'), -1.55, .4, .75), box(.4, .4, .04, std('#3a7ad8'), -1.55, .62, .95));
  g.add(box(.3, .36, .14, std('#e0475a'), -2.25, .9, .1));
  // 窗外：草地、對面的房子、月亮 / outside: lawn, a house across, the moon
  const out = new THREE.Group(); g.add(out);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), std('#2c3d3a')); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, -.02, -17); lawn.receiveShadow = true; out.add(lawn);
  for (let i = 0; i < 6; i++) { const h = house({ w: 3 + hash(i + 3) * 2, h: 3 + hash(i + 5) * 2, col: ['#6a6f8a', '#7a6a6a', '#5f7a7a'][i % 3], lit: hash(i + 9) > .4, seed: i }); h.position.set(-12 + i * 5.2, 0, -14 - hash(i) * 4); out.add(h); }
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#fff3cc', depthWrite: false, fog: false })); moon.scale.setScalar(5); moon.position.set(-6, 9, -30); out.add(moon);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(.9, 32), new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false })); moonDisc.position.set(-6, 9, -29.9); out.add(moonDisc);
  const porch = new THREE.PointLight('#ffd9a0', 0, 6, 2); porch.position.set(-.4, 2.4, -3.2); g.add(porch);
  return { group: g, bed, blanket, drape, lamp, shade, cal, clk, tScreen, thermo, out, porch, moon, moonDisc };
}
let _win;
// 窗戶貼圖：四格窗框＋窗簾的影子（近看才不會是一塊白板）/ a four-pane window with a curtain hint
function winTex() { if (_win) return _win; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#d8d0c0'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(150,120,90,.55)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(40, 0); g.quadraticCurveTo(30, 70, 6, 128); g.lineTo(0, 128); g.fill(); g.beginPath(); g.moveTo(128, 0); g.lineTo(88, 0); g.quadraticCurveTo(98, 70, 122, 128); g.lineTo(128, 128); g.fill();
  g.fillStyle = '#2a2430'; g.fillRect(0, 0, 128, 8); g.fillRect(0, 120, 128, 8); g.fillRect(0, 0, 8, 128); g.fillRect(120, 0, 8, 128); g.fillRect(60, 0, 8, 128); g.fillRect(0, 60, 128, 8);
  _win = new THREE.CanvasTexture(cv); _win.colorSpace = THREE.SRGBColorSpace; return _win; }
// 小房子（盒子＋屋頂＋窗戶）/ a small house: box, roof and windows that can glow
export function house({ w = 4, d = 4, h = 3.2, col = '#6a6f8a', roof = '#4a3a44', lit = true, seed = 0 } = {}) {
  const g = new THREE.Group(); g.add(box(w, h, d, std(col), 0, h / 2, 0));
  const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * .78, h * .55, 4), std(roof, { flatShading: true })); r.rotation.y = Math.PI / 4; r.position.y = h + h * .27; r.castShadow = true; g.add(r);
  const wins = [];
  for (let i = 0; i < 2; i++) for (const side of [1, -1]) { const on = lit && hash(seed * 7 + i + (side > 0 ? 0 : 3)) > .35;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * .2, h * .22), new THREE.MeshStandardMaterial({ color: on ? '#ffd890' : '#33384a', emissive: on ? '#ffc870' : '#000', emissiveIntensity: on ? 1.4 : 0, map: winTex(), emissiveMap: winTex() })); m.userData.on = on;
    m.position.set((i ? .25 : -.25) * w, h * .55, side * (d / 2 + .01)); if (side < 0) m.rotation.y = Math.PI; g.add(m); wins.push(m); }
  g.userData.wins = wins; return g;
}

// ═════════ 教室（白天）/ the classroom by day ═════════
// 黑板在 z=−4（學生面向 −z）；左牆 x=−4 有大窗；桌椅三排四列
export const DESK = { w: .6, d: .42, top: .62, seat: .34 };
export function classroom(scene) {
  const g = new THREE.Group(); scene.add(g);
  const wall = std('#f1e6cf'), T = .12, Hh = 3;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 10), std('#c9a77a', { roughness: .7 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 0); fl.receiveShadow = true; g.add(fl);
  g.add(box(9, T, 10, wall, 0, Hh + T / 2, 0), box(9, Hh, T, wall, 0, Hh / 2, -4.5), box(9, Hh, T, wall, 0, Hh / 2, 5), box(T, Hh, 10, wall, 4.5, Hh / 2, 0));
  // 左牆：窗下、窗上、窗間柱（光從這裡進來）/ left wall with big windows
  g.add(box(T, .9, 10, wall, -4.5, .45, 0), box(T, .5, 10, wall, -4.5, 2.75, 0)); for (let i = 0; i < 5; i++) g.add(box(T, 1.6, .3, wall, -4.5, 1.7, -4.2 + i * 2.2));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshBasicMaterial({ color: '#bfe2ff', fog: false })); sky.rotation.y = Math.PI / 2; sky.position.set(-12, 3, 0); g.add(sky);
  for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + hash(i) * .6, 1), std('#6fae58', { flatShading: true })); t.position.set(-8 - hash(i + 2) * 3, 1.6 + hash(i + 4), -5 + i * 1.8); g.add(t); }
  // 黑板＋粉筆字（canvas）/ blackboard
  const bb = canvasTex(1024, 360, c => { c.fillStyle = '#2f5a44'; c.fillRect(0, 0, 1024, 360); c.fillStyle = 'rgba(255,255,255,.9)'; c.font = '700 64px "Comic Relief",sans-serif'; c.fillText('Get well soon, Kai!', 60, 120);
    c.font = '700 44px "Comic Relief",sans-serif'; c.fillStyle = 'rgba(255,240,170,.9)'; c.fillText('★ ★ ★', 70, 220); });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.2), new THREE.MeshStandardMaterial({ map: bb.tx, roughness: .9 })); board.position.set(.3, 1.65, -4.43); g.add(board);
  g.add(box(3.6, .08, .1, std('#8a6a4e'), .3, 1.02, -4.4));
  // 桌椅：row 0 在最前面 / desks and chairs
  const desks = [];
  for (let r = 0; r < 3; r++) for (let cI = 0; cI < 4; cI++) { const x = -2.1 + cI * 1.35, zz = -1.6 + r * 1.3; const d = deskChair(); d.position.set(x, 0, zz); g.add(d); desks.push({ x, z: zz, r, c: cI, obj: d }); }
  const sun = new THREE.DirectionalLight('#fff2d8', 2.4); sun.position.set(-9, 6, 2); sun.target.position.set(0, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 30 }); sun.shadow.bias = -.0004; g.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#fff8ec', '#b39a7a', 1.1); g.add(hemi);
  return { group: g, desks, sun, hemi };
}
// 一組桌椅（學生坐在 +z 側，面向 −z）/ one desk + chair; the student sits on the +z side facing −z
export function deskChair() {
  const g = new THREE.Group(), wd = std('#b88a5a'), mt = std('#7a8a9a', { metalness: .4, roughness: .5 }), { w, d, top, seat } = DESK;
  g.add(box(w, .03, d, wd, 0, top, 0)); for (const [x, z] of [[-w / 2 + .03, -d / 2 + .03], [w / 2 - .03, -d / 2 + .03], [-w / 2 + .03, d / 2 - .03], [w / 2 - .03, d / 2 - .03]]) g.add(box(.025, top, .025, mt, x, top / 2, z));
  const ch = new THREE.Group(); ch.position.set(0, 0, d / 2 + .3); g.add(ch); ch.add(box(.38, .03, .36, wd, 0, seat, 0), box(.38, .32, .025, wd, 0, seat + .22, .18));
  for (const [x, z] of [[-.17, -.16], [.17, -.16], [-.17, .16], [.17, .16]]) ch.add(box(.022, seat, .022, mt, x, seat / 2, z));
  g.userData.chair = ch; return g;
}

// ═════════ 夜晚小鎮（空拍、地圖）/ the night town ═════════
// 重要地點（光點都在屋頂上方 2 m）/ key places — the light dots float 2 m above the roofs
export const PLACES = { kai: V(0, 0, 0), angela: V(16, 0, -9), mandy: V(-13, 0, -7), luke: V(9, 0, 12), school: V(-3, 0, -26), mate5: V(-17, 0, 11) };
export function town(scene) {
  const g = new THREE.Group(); scene.add(g);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), std('#1f2b33', { roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  const road = std('#3a3f4a', { roughness: .9 }), lineM = new THREE.MeshBasicMaterial({ color: '#c9b46a' });
  for (const z of [-17, 5, 20]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(200, 3.2), road); r.rotation.x = -Math.PI / 2; r.position.set(0, .01, z); g.add(r);
    for (let i = 0; i < 40; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .12), lineM); l.rotation.x = -Math.PI / 2; l.position.set(-100 + i * 5, .02, z); g.add(l); } }
  for (const x of [-8, 6, 24]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 200), road); r.rotation.x = -Math.PI / 2; r.position.set(x, .012, 0); g.add(r); }
  const lampM = new THREE.MeshBasicMaterial({ color: '#ffe0a0' });
  for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), lampM); p.position.set(-60 + i * 5, 3.2, i % 2 ? 6.8 : 3.2); g.add(p); }
  const houses = {}; const taken = Object.values(PLACES);
  const tooClose = (x, z) => taken.some(p => Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 5) || [-17, 5, 20].some(rz => Math.abs(z - rz) < 3.6) || [-8, 6, 24].some(rx => Math.abs(x - rx) < 3.6);
  let k = 0; for (let ix = -9; ix <= 9; ix++) for (let iz = -9; iz <= 9; iz++) { const x = ix * 6.5 + (hash(k) - .5) * 1.5, z = iz * 6.5 + (hash(k + 1) - .5) * 1.5; k += 2;
    if (tooClose(x, z) || hash(k + 5) < .25) continue; const h = house({ w: 3 + hash(k) * 1.6, d: 3 + hash(k + 3) * 1.6, h: 2.6 + hash(k + 4) * 1.6, col: ['#45506a', '#55506a', '#4a5a5e'][k % 3], roof: '#2f2836', lit: hash(k + 7) > .45, seed: k });
    h.position.set(x, 0, z); h.rotation.y = (hash(k + 8) > .5 ? 0 : Math.PI / 2); g.add(h); }
  for (const [name, p] of Object.entries(PLACES)) { const h = name === 'school' ? school() : house({ w: 4, d: 4, h: 3.2, col: name === 'kai' ? '#5a7ab8' : '#6a6f8a', roof: '#3a2f3a', lit: true, seed: name.length }); h.position.copy(p); g.add(h); houses[name] = h; }
  const moonL = new THREE.DirectionalLight('#9fb4ff', 1.8); moonL.position.set(-30, 40, -20); g.add(moonL);
  const hemi = new THREE.HemisphereLight('#5a6aa8', '#1c2230', 1.5); g.add(hemi);
  // 星星 / stars
  const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = hash(i) * Math.PI * 2, e = .08 + hash(i + 900) * .9; pos.set([Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff6d8', size: 1.4, sizeAttenuation: false, fog: false })));
  return { group: g, houses, moonL, hemi };
}
function school() { const g = new THREE.Group(); g.add(box(14, 6, 6, std('#8a7a6a'), 0, 3, 0)); g.add(box(3, 9, 3, std('#7a6a5a'), 0, 4.5, 3.5));
  for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1), new THREE.MeshStandardMaterial({ color: '#3a3f50' })); m.position.set(-6 + i * 1.33, 1.8 + j * 2.4, 3.02); g.add(m); }
  return g; }

// ═════════ 發光連線網 / the glowing network ═════════
// 每個人一顆光點（Sprite）；線是一條很細的發光圓柱，progress 0–1 從 a 長到 b
export function lightNet(scene, { size = 1.2, width = .06, color = '#ffe08a' } = {}) {
  const pts = {}, lines = {}, grp = new THREE.Group(); scene.add(grp);
  const lineMat = () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  return {
    group: grp,
    point(id, p, col = color) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.copy(p); s.scale.setScalar(size); s.visible = false; grp.add(s); pts[id] = { s, p: p.clone(), base: size }; return s; },
    line(a, b, w = width) { const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, 1, 8, 1, true), lineMat()); m.visible = false; grp.add(m); const halo = new THREE.Mesh(new THREE.CylinderGeometry(w * 3, w * 3, 1, 8, 1, true), lineMat()); halo.material.opacity = .25; m.add(halo); lines[a + '-' + b] = { m, a, b }; return m; },
    // st＝全曲秒；on：{id: 出現時間}；grow：{'a-b': [開始, 結束]}
    update(st, on, grow, { pulse = 1 } = {}) {
      for (const [id, P] of Object.entries(pts)) { const t0 = on[id]; const k = t0 === undefined ? 0 : clamp((st - t0) / .35); P.s.visible = k > 0;
        P.s.scale.setScalar(P.base * (k < 1 ? .3 + 1.1 * Math.sin(k * Math.PI * .5) * (1 + .4 * Math.sin(k * Math.PI)) : 1 + .08 * pulse * Math.sin(st * 3.1 + id.length))); P.s.material.opacity = k; }
      for (const [key, L] of Object.entries(lines)) { const g = grow[key]; const k = g ? ease(clamp((st - g[0]) / Math.max(.01, g[1] - g[0]))) : 0; L.m.visible = k > 0.001; if (!L.m.visible) continue;
        const A = pts[L.a].p, B = pts[L.b].p, E = A.clone().lerp(B, k), len = A.distanceTo(E); L.m.position.copy(A).lerp(E, .5); L.m.scale.set(1, Math.max(.001, len), 1);
        L.m.quaternion.setFromUnitVectors(V(0, 1, 0), E.clone().sub(A).normalize()); L.m.material.opacity = .85 + .15 * Math.sin(st * 4 + key.length); }
    },
    pts, lines,
  };
}
