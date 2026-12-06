// sets4.js — v4 場景：Tripo 道具、Kai 房間、教室、街道（5 款房屋）、家的小景、後製（環境光遮蔽）、分割畫面
// 每一格只由時間決定；單位公尺；孩子站高約 1.45 m。
import { THREE, V, C, hash, clamp, lerp, ease, makePost, loadGLB, W, H } from '../engine/world.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ROOT = '../../';
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
export function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const o = { tx, draw: (...a) => { draw(g, w, h, ...a); tx.needsUpdate = true; } }; o.draw(); return o; }

// ── 環境反光：柔和的棚燈，強度由每個場景自己調 ──
let _env;
export function setEnv(renderer, scene, k = .3) { if (!_env) _env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environment = _env; scene.environmentIntensity = k; scene.userData.env0 = k; }
// ── 皮膚與布料：拿掉 Tripo 的金屬感，改成霧面 ──
export function matte(obj, rough = .8) { obj.traverse(o => { if (!o.isMesh) return; const m = o.material; m.metalness = 0; m.metalnessMap = null; m.roughnessMap = null; m.roughness = rough; if (m.map) m.map.anisotropy = 8; o.castShadow = o.receiveShadow = true; m.needsUpdate = true; }); return obj; }
// ── 道具：底面置中在原點；size 是 axis 那一邊的長度 ──
export async function prop(name, size, axis = 'y', { rough = .78 } = {}) {
  const src = (await loadGLB(`${ROOT}models/props/${name}.glb`)).scene, g = src.clone(true); g.traverse(o => { if (o.isMesh) o.material = o.material.clone(); }); matte(g, rough);
  const b = new THREE.Box3().setFromObject(g, true), z = b.getSize(V(0, 0, 0)), k = size / z[axis], m = b.getCenter(V(0, 0, 0)); g.scale.multiplyScalar(k); g.position.set(-m.x * k, -b.min.y * k, -m.z * k);
  const p = new THREE.Group(); p.add(g); p.dim = z.multiplyScalar(k); return p;
}
/* 吊扇（R14）：Tripo 模型是斜的（扇葉面朝 −z 偏上約 80 度）→ 把吊座方向轉成 +y，原點放在吊座頂端（放在天花板高度即可） */
export async function ceilingFan(size) { const p = await prop('R14', size, 'x'), inner = p.children[0], piv = new THREE.Group(); p.remove(inner); piv.add(inner); p.add(piv);
  piv.quaternion.setFromUnitVectors(V(-.0609, .1666, -.9841).normalize(), V(0, 1, 0)); p.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(piv, true), m = b.getCenter(V(0, 0, 0)); piv.position.set(-m.x, -b.max.y, -m.z); return p; }
export const put = (parent, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };

// ── 後製：原本的景深、光暈、調色＋環境光遮蔽（角落和接觸處變暗）＋平滑邊緣 ──
export function makePost4(renderer, scene, cam) {
  const p = makePost(renderer, scene, cam), ao = new GTAOPass(scene, cam, W, H); ao.blendIntensity = .85; ao.updateGtaoMaterial({ radius: .22, distanceExponent: 1.4, thickness: .6, scale: 1.1 });
  p.comp.insertPass(ao, 1); p.comp.addPass(new SMAAPass(W, H)); p.ao = ao;
  const r0 = ao.render.bind(ao); ao.render = (...a) => { const hid = []; ao.scene.traverse(o => { if ((o.isSprite || o.userData.noAO) && o.visible) { hid.push(o); o.visible = false; } }); r0(...a); hid.forEach(o => o.visible = true); };
  const s0 = p.set; p.set = o => { s0(o); if (o.scene) ao.scene = o.scene; if (o.camera) ao.camera = o.camera; if (o.ao !== undefined) ao.enabled = o.ao; };
  return p;
}
// ── 分割畫面：一格一格算好，裁中間那塊貼到 2D 畫布；player 的 under() 再畫出來 ──
export function makePanels(renderer) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); let on = false;
  return {
    begin() { g.fillStyle = '#0d1226'; g.fillRect(0, 0, W, H); on = true; }, off() { on = false; },
    // 剛剛 render 完的畫面，裁 (sx,sy,w,h) 貼到 (x,y)
    grab(x, y, w, h, sx = (W - w) / 2, sy = (H - h) / 2) { g.drawImage(renderer.domElement, sx, sy, w, h, x, y, w, h); },
    line(x0, y0, x1, y1) { g.strokeStyle = '#fdf3d8'; g.lineWidth = 8; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); },
    under(c) { if (on) c.drawImage(cv, 0, 0); }, get on() { return on; },
  };
}

// ── 貼圖 ──
export const wood = (a, b) => canvasTex(512, 512, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.04)'; c.fillRect(0, i * 64, w, 64); c.fillStyle = b; c.fillRect(0, i * 64, w, 2); c.fillRect((hash(i) * 400) | 0, i * 64, 2, 64); for (let j = 0; j < 14; j++) { c.fillStyle = `rgba(90,60,30,${.03 + .05 * hash(i * 9 + j)})`; c.fillRect(hash(i * 5 + j) * w, i * 64 + hash(j + i) * 60, 60 + 120 * hash(j), 1.5); } } }).tx;
export const wallTex = (base, dot) => { const t = canvasTex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${hash(i) > .5 ? '255,255,255' : '0,0,0'},.018)`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 3, 3); } c.fillStyle = dot; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const px = x * 128 + (y % 2 ? 64 : 0) + 32, py = y * 128 + 64; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 4 : 9; c.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } c.fill(); } }).tx; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1.2); return t; };
// 鐘面：hh＝小時（含小數）
export const clockFace = () => canvasTex(256, 256, (c, w, h, hh = 11) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.fillStyle = '#5a4636'; c.font = '700 34px "Comic Relief"'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2; c.fillText(i, 128 + Math.cos(a) * 98, 130 + Math.sin(a) * 98); }
  const ha = hh / 12 * Math.PI * 2 - Math.PI / 2, ma = (hh % 1) * Math.PI * 2 - Math.PI / 2; c.lineCap = 'round'; c.strokeStyle = '#3d2f28'; c.lineWidth = 12; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(ha) * 52, 128 + Math.sin(ha) * 52); c.stroke(); c.lineWidth = 8; c.strokeStyle = '#c8452e'; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(ma) * 80, 128 + Math.sin(ma) * 80); c.stroke(); });
export async function clock(size = .42) { const g = await prop('R09', size), f = clockFace(), m = new THREE.Mesh(new THREE.CircleGeometry(size * .455, 40), new THREE.MeshStandardMaterial({ map: f.tx, roughness: .9 })); m.position.set(0, size / 2, .0); g.add(m); g.face = f; return g; }
// 全班合照（六個孩子的衣服顏色和本人一樣）
export const classPhoto = () => canvasTex(512, 360, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe2ff'); g.addColorStop(.6, '#eaf5ff'); g.addColorStop(.6, '#9cc47c'); g.addColorStop(1, '#7fae5f'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#f3e0bb'; c.fillRect(40, 50, 432, 130); c.fillStyle = '#c96a50'; c.fillRect(30, 38, 452, 18);
  [['#3a7ad8', '#2a1a14', 0], ['#f2c230', '#3a2418', 1], ['#e8743a', '#2a1a14', 1], ['#4aa84a', '#5a3a22', 0], ['#9a6ad8', '#2a1a14', 1], ['#e0475a', '#3a2418', 0]].forEach(([s, hr, girl], i) => { const x = 62 + i * 78, y = 205 + (i % 2) * 10; c.fillStyle = s; c.beginPath(); c.roundRect(x - 28, y + 26, 56, 110, 16); c.fill(); if (girl) { c.fillStyle = hr; c.beginPath(); c.roundRect(x - 33, y - 16, 66, 62, 22); c.fill(); } c.fillStyle = '#f2c9a8'; c.beginPath(); c.arc(x, y, 28, 0, 7); c.fill(); c.fillStyle = hr; c.beginPath(); c.arc(x, y - 8, 29, Math.PI, 0); c.fill(); c.fillStyle = '#3a2a2a'; for (const e of [-10, 10]) { c.beginPath(); c.arc(x + e, y + 2, 3.4, 0, 7); c.fill(); } c.strokeStyle = '#a0463a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y + 8, 9, .25, Math.PI - .25); c.stroke(); }); });
// 相框：P01 壓薄＋照片貼在前面。局部座標：照片朝 +z，中心在原點
export async function photoFrame(width = .22) { const f = await prop('P01', width, 'x'), g = new THREE.Group(), hh = f.dim.y, box3 = f; f.scale.z = .16; f.position.set(0, -hh / 2, 0); g.add(box3); const pic = new THREE.Mesh(new THREE.PlaneGeometry(width * .8, hh * .72), new THREE.MeshStandardMaterial({ map: classPhoto().tx, roughness: .6 })); pic.position.set(0, 0, f.dim.z * .08 + .003); g.add(pic); g.hw = width / 2; g.hh = hh / 2; g.th = f.dim.z * .16; return g; }
// 手機：螢幕用 canvas（k＝亮度 0–1）。局部：螢幕朝 +z，中心在原點
export async function phone(h = .155) { const p = await prop('P02', h), g = new THREE.Group(); p.position.y = -h / 2; g.add(p); const w = p.dim.x;
  const s = canvasTex(300, 620, (c, W0, H0, k = 0) => { c.fillStyle = '#0a0d18'; c.fillRect(0, 0, W0, H0); if (k <= 0) return; c.globalAlpha = Math.min(1, k); const gr = c.createLinearGradient(0, 0, 0, H0); gr.addColorStop(0, '#ffe6b8'); gr.addColorStop(1, '#ffc9a0'); c.fillStyle = gr; c.fillRect(0, 0, W0, H0); c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(24, 150, 252, 300, 20); c.fill(); c.fillStyle = '#e8743a'; c.font = '700 46px "Comic Relief"'; c.textAlign = 'center'; c.fillText('Get well', 150, 250); c.fillText('soon!', 150, 305); c.fillStyle = '#e0475a'; c.font = '90px serif'; c.fillText('♥', 150, 410); c.fillStyle = '#5a4636'; c.font = '700 34px "Comic Relief"'; c.fillText('Angela', 150, 90); c.globalAlpha = 1; });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * .86, h * .9), new THREE.MeshBasicMaterial({ map: s.tx, toneMapped: false })); scr.position.z = p.dim.z / 2 + .0015; g.add(scr); g.screen = s; g.light = new THREE.PointLight('#ffd9a8', 0, 1.6, 2); g.light.position.z = .16; g.add(g.light); g.hw = w / 2; return g; }
// 額溫槍：螢幕用 canvas。局部：握把往下、槍口朝 −x（量測方向）由使用者轉
export async function thermometer(h = .17) { const p = await prop('P03', h), g = new THREE.Group(); p.position.y = -h * .45; g.add(p); const s = canvasTex(200, 160, (c, w, hh, v) => { c.fillStyle = '#b7d9c0'; c.fillRect(0, 0, w, hh); c.fillStyle = '#16301c'; c.font = '700 84px "Comic Relief"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v ? v.toFixed(1) : '', w / 2, hh / 2 + 4); }); g.screen = s; return g; }

// 鉛筆盒：P08 本來是「蓋子打開」的模型 → 依三角形高度切成盒身＋盒蓋，蓋子繞後緣鉸鏈轉。局部：長邊沿 x、底在 y＝0、鉸鏈在 z＝s 那一側。
// setOpen(k)：0 蓋上、1 模型原本打開的角度。tip()＝蓋子活動邊中點（世界座標，手指掀蓋用）。hh＝蓋上時的半高（拿在手上時用）
export async function pencilCase(len = .21, tilt = .1) {
  const p = await prop('P08', len, 'x'); p.updateMatrixWorld(true); const all = [], meshes = [];
  p.traverse(o => { if (!o.isMesh) return; const ge = o.geometry, pa = ge.attributes.position, M = o.matrixWorld, v = [];
    for (let i = 0; i < pa.count; i++) v.push(V(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(M)); all.push(...v); meshes.push({ o, v }); });
  const ymax = all.reduce((a, v) => Math.max(a, v.y), -9), hi = all.filter(v => v.y > .75 * ymax), s = Math.sign(hi.reduce((a, v) => a + v.z, 0)) || 1, yb = all.filter(v => v.z * s < 0).reduce((a, v) => Math.max(a, v.y), -9), cut = yb + .015 * (ymax - yb);
  // 先用高度估鉸鏈的 z；蓋子往後倒的下緣（比切線低）也要算進蓋子，不然蓋上後會留一片立在後面
  const l1 = all.filter(v => v.y > cut).sort((a, b) => a.y - b.y), hz1 = l1.slice(0, Math.max(1, l1.length * .08 | 0)).reduce((a, v, _, A) => a + v.z / A.length, 0);
  const base = new THREE.Group(), lidG = new THREE.Group(), lidV = [], baseV = [];
  for (const { o, v } of meshes) { const ge = o.geometry, ix = ge.index ? ge.index.array : [...Array(v.length).keys()], nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), N = ge.attributes.normal, UV = ge.attributes.uv, buf = [[], []];
    for (let t = 0; t < ix.length; t += 3) { const tri = [ix[t], ix[t + 1], ix[t + 2]], cy = (v[tri[0]].y + v[tri[1]].y + v[tri[2]].y) / 3, cz = (v[tri[0]].z + v[tri[1]].z + v[tri[2]].z) / 3; buf[cy > cut || (cz - hz1) * s > .002 ? 1 : 0].push(tri); }
    buf.forEach((tris, w) => { if (!tris.length) return; const P = [], Nn = [], U = []; for (const tri of tris) for (const i of tri) { P.push(v[i].x, v[i].y, v[i].z); (w ? lidV : baseV).push(v[i]); if (N) { const n = V(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nm).normalize(); Nn.push(n.x, n.y, n.z); } if (UV) U.push(UV.getX(i), UV.getY(i)); }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g2.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); else g2.computeVertexNormals(); if (UV) g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      const m = new THREE.Mesh(g2, o.material); m.castShadow = m.receiveShadow = true; (w ? lidG : base).add(m); }); }
  const ly = lidV.map(v => v.y).sort((a, b) => a - b), lowY = ly[Math.floor(ly.length * .08)], low = lidV.filter(v => v.y <= lowY), hinge = V(0, low.reduce((a, v) => a + v.y, 0) / low.length, low.reduce((a, v) => a + v.z, 0) / low.length);
  const topY = ly[Math.floor(ly.length * .92)], top = lidV.filter(v => v.y >= topY), tipL = V(0, top.reduce((a, v) => a + v.y, 0) / top.length, top.reduce((a, v) => a + v.z, 0) / top.length).sub(hinge);
  // 蓋上時貼合盒身：只用「蓋子的邊」（離鉸鏈 1.5 公分以外、最低的一圈）對「盒身上緣」：先補轉角讓邊水平，再往下、前後置中。
  // Tripo 的蓋子比盒身短約 2 公分 → 蓋子沿高度方向（打開時是直立的）拉長 f 倍，邊才蓋得滿
  const bz = baseV.reduce((a, v) => [Math.min(a[0], v.z), Math.max(a[1], v.z)], [9, -9]), zc = (bz[0] + bz[1]) / 2, half = (bz[1] - bz[0]) / 2, lidR = lidV.filter(v => v.distanceTo(hinge) > .015);
  const brim = baseV.filter(v => v.y > yb - .006), bzz = brim.reduce((a, v) => [Math.min(a[0], v.z), Math.max(a[1], v.z)], [9, -9]);
  const ends = P => { const H = P.filter(v => (v.z - zc) * s > .3 * half), T = P.filter(v => (v.z - zc) * s < -.3 * half), lo = A => A.reduce((a, v) => Math.min(a, v.y), 9), mz = A => A.reduce((a, v) => a + v.z, 0) / A.length; return { yH: lo(H), yT: lo(T), zH: mz(H), zT: mz(T) }; };
  const fit = f => { const sc = v => V(v.x, hinge.y + f * (v.y - hinge.y), v.z), L = lidR.map(sc), tl = V(tipL.x, f * tipL.y, tipL.z), pts = q => L.map(v => v.clone().sub(hinge).applyQuaternion(q).add(hinge));
    let q = new THREE.Quaternion().setFromUnitVectors(tl.clone().normalize(), V(0, 0, -s)); for (let it = 0; it < 4; it++) { const e = ends(pts(q)), d = Math.atan2(e.yH - e.yT, Math.abs(e.zH - e.zT)) * (e.zH > e.zT ? 1 : -1); q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), d).multiply(q); }
    const SP = pts(q), rimY = SP.reduce((a, v) => Math.min(a, v.y), 9), rz = SP.filter(v => v.y < rimY + .004).reduce((a, v) => [Math.min(a[0], v.z), Math.max(a[1], v.z)], [9, -9]);
    return { f, q, tl, rz, off: V(0, yb + .001 - rimY, (bzz[0] + bzz[1]) / 2 - (rz[0] + rz[1]) / 2) }; };
  const F1 = fit(1), F = fit(clamp((bzz[1] - bzz[0]) / Math.max(.01, F1.rz[1] - F1.rz[0]), 1, 1.4)), off = F.off, tipS = F.tl;
  // 鉸鏈那一側的邊（量測時排除的那 1.5 公分）還是翹一點 → 以活動邊為軸再壓下 tilt 弧度
  const TP = V(0, yb, s > 0 ? bzz[0] : bzz[1]), R2 = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), tilt * s), qShut = R2.clone().multiply(F.q), pShut = TP.clone().add(hinge.clone().add(off).sub(TP).applyQuaternion(R2));
  const piv = new THREE.Group(); piv.position.copy(hinge); lidG.scale.y = F.f; lidG.position.set(-hinge.x, -F.f * hinge.y, -hinge.z); piv.add(lidG);
  const g = new THREE.Group(); g.add(base, piv); const qOpen = new THREE.Quaternion();
  const setOpen = k => { k = clamp(k, 0, 1); piv.quaternion.copy(qShut).slerp(qOpen, k); piv.position.copy(pShut).lerp(hinge, k); };
  setOpen(0); g.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(g, true), hh = (bx.max.y - bx.min.y) / 2;
  const mm = x => Math.round(x * 1e4) / 10; g.fit = { s, f: F.f, rimZ1: F1.rz.map(mm), rimZ: F.rz.map(mm), baseRimZ: bzz.map(mm), off: off.toArray().map(mm) };
  // 穿透檢查用的盒子：盒身（到盒緣）、盒蓋（蓋子中心、沿 tip 方向、厚 lidT）；k＝目前開的程度
  const lidC = lidV.reduce((a, v) => a.add(V(v.x, hinge.y + F.f * (v.y - hinge.y), v.z)), V(0, 0, 0)).multiplyScalar(1 / lidV.length).sub(hinge), lidT = Math.max(.012, 2 * hh - yb - .004);
  const boxes = () => { g.updateMatrixWorld(true); const q = g.getWorldQuaternion(new THREE.Quaternion()), X = V(1, 0, 0).applyQuaternion(q), Y = V(0, 1, 0).applyQuaternion(q), Z = V(0, 0, 1).applyQuaternion(q);
    const baseB = { name: 'case', c: g.localToWorld(V(0, yb / 2, (bz[0] + bz[1]) / 2)), X, up: Y, nz: Z, hw: len / 2 - .003, hh: yb / 2 - .002, th: bz[1] - bz[0] - .006 };
    const pq = piv.getWorldQuaternion(new THREE.Quaternion()), ld = tipS.clone().normalize().applyQuaternion(pq), lx = V(1, 0, 0).applyQuaternion(pq), ln = lx.clone().cross(ld).normalize();
    return [baseB, { name: 'lid', c: piv.localToWorld(lidC.clone()), X: lx, up: ld, nz: ln, hw: len / 2 - .003, hh: tipS.length() / 2 - .002, th: lidT }]; };
  Object.assign(g, { boxes, setOpen, piv, s, yb, hinge, len, dep: p.dim.z, hw: len / 2, hh, th: p.dim.z, tip: () => piv.localToWorld(tipS.clone()) }); return g;
}
// 紙條：摺起來的小紙條（放在鉛筆盒裡）＋打開的紙條（拿在手上讀，照片朝 +z，hw/hh/th 給 holdFrame）
export function noteSheets(lines = ['We miss you,', 'Luke!'], sign = 'Kai, Angela, Mandy') {
  const tx = canvasTex(600, 420, c => { c.fillStyle = '#fffdf2'; c.fillRect(0, 0, 600, 420); c.strokeStyle = 'rgba(120,150,210,.35)'; c.lineWidth = 3; for (let y = 70; y < 420; y += 56) { c.beginPath(); c.moveTo(24, y); c.lineTo(576, y); c.stroke(); }
    c.fillStyle = '#e8743a'; c.font = '800 70px "Comic Relief"'; c.textAlign = 'center'; c.fillText(lines[0], 300, 112); c.fillText(lines[1], 300, 192); c.fillStyle = '#3a2a3a'; c.font = '700 40px "Comic Relief"'; c.fillText(sign, 300, 290); c.fillStyle = '#e0475a'; c.font = '70px serif'; c.fillText('♥', 300, 385); }).tx;
  const sheet = new THREE.Group(), sm = new THREE.Mesh(new THREE.PlaneGeometry(.15, .105), new THREE.MeshStandardMaterial({ map: tx, roughness: .85, side: THREE.DoubleSide })); sheet.add(sm); Object.assign(sheet, { hw: .075, hh: .0525, th: .002 });
  const ft = canvasTex(128, 96, c => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 128, 96); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 3; c.beginPath(); c.moveTo(64, 0); c.lineTo(64, 96); c.stroke(); c.fillStyle = '#e0475a'; c.font = '44px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', 96, 50); }).tx;
  const folded = new THREE.Mesh(new THREE.BoxGeometry(.062, .006, .046), [std('#fffaf0'), std('#fffaf0'), new THREE.MeshStandardMaterial({ map: ft, roughness: .85 }), std('#f4eee0'), std('#fffaf0'), std('#fffaf0')]); folded.castShadow = true;
  return { sheet, folded };
}

// ═════════ 窗外 ═════════
export function outside(g, { x = 0, z = -8, day = 0 } = {}) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), new THREE.MeshBasicMaterial({ color: '#16204a', fog: false, toneMapped: false })); sky.position.set(x, 5, z - 6); g.add(sky); sky.userData.noAO = true;
  const moon = new THREE.Mesh(new THREE.CircleGeometry(.42, 40), new THREE.MeshBasicMaterial({ color: '#fff4cf', fog: false, toneMapped: false })); moon.position.set(x - .9, 2.35, z - 5.8); g.add(moon); moon.userData.noAO = true;
  const stars = []; for (let i = 0; i < 60; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(.012 + .018 * hash(i), 6), new THREE.MeshBasicMaterial({ color: '#dfe8ff', transparent: true, fog: false })); s.position.set(x - 9 + 18 * hash(i + 5), .8 + 6 * hash(i + 9), z - 5.9); s.userData.noAO = true; g.add(s); stars.push(s); }
  const hillM = new THREE.MeshBasicMaterial({ color: '#0f1735', fog: false }); for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.6 + hash(i), 1.2 + 1.4 * hash(i + 3)), hillM); b.position.set(x - 6 + i * 2, .2 + .3 * hash(i), z - 4.5); b.userData.noAO = true; g.add(b); if (hash(i + 20) > .3) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.18, .2), new THREE.MeshBasicMaterial({ color: '#ffcf86', fog: false })); w.position.copy(b.position).add(V(.2, .2, .02)); w.userData.noAO = true; g.add(w); } }
  const cN = C('#16204a'), cW = C('#31508f'), cD = C('#a9dcff');
  return { sky, moon, set(k) { sky.material.color.copy(k < .5 ? cN.clone().lerp(cW, k * 2) : cW.clone().lerp(cD, k * 2 - 1)); moon.material.color.set('#fff4cf').lerp(C('#dff0ff'), k); stars.forEach(s => s.material.opacity = 1 - k); hillM.color.set('#0f1735').lerp(C('#7fb08a'), k); } };
}

// ═════════ Kai 的房間 v4 ═════════ 後牆 z=−2；窗在左後（x −1.75…−.45）；床在右後（床頭朝 +x），床前緣可坐
export const WIN4 = { x0: -1.75, x1: -.45, y0: .95, y1: 2.2 };
export async function kaiRoom4(scene, renderer, { wall = '#7f93bd', star = 'rgba(255,255,255,.16)', curtain = null } = {}) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .28);
  const wm = new THREE.MeshStandardMaterial({ map: wallTex(wall, star), roughness: .95 }), T = .12, Hh = 2.75, { x0, x1, y0, y1 } = WIN4, z = -2, zc = z - T / 2;
  const ft = wood('#b98b5e', 'rgba(70,40,20,.35)'); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(2, 2);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ map: ft, roughness: .65 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, .8); fl.receiveShadow = true; g.add(fl);
  g.add(box(6, T, 6, std('#eef0f4'), 0, Hh + T / 2, .8), box(T, Hh, 6, wm, -3 - T / 2, Hh / 2, .8), box(T, Hh, 6, wm, 3 + T / 2, Hh / 2, .8));
  g.add(box(x0 + 3, Hh, T, wm, (x0 - 3) / 2, Hh / 2, zc), box(3 - x1, Hh, T, wm, (x1 + 3) / 2, Hh / 2, zc), box(x1 - x0, y0, T, wm, (x0 + x1) / 2, y0 / 2, zc), box(x1 - x0, Hh - y1, T, wm, (x0 + x1) / 2, (Hh + y1) / 2, zc));
  const fr = std('#f4efe4', { roughness: .6 }), xm = (x0 + x1) / 2, ym = (y0 + y1) / 2; g.add(box(x1 - x0 + .16, .06, .22, fr, xm, y0 - .02, z + .02), box(x1 - x0 + .1, .06, .08, fr, xm, y1 + .02, z), box(.06, y1 - y0, .08, fr, x0 - .02, ym, z), box(.06, y1 - y0, .08, fr, x1 + .02, ym, z), box(.03, y1 - y0, .04, fr, xm, ym, z - .05), box(x1 - x0, .03, .04, fr, xm, ym + .12, z - .05));
  g.add(box(6, .12, .03, fr, 0, .06, z + .015), box(.03, .12, 6, fr, -2.985, .06, .8), box(.03, .12, 6, fr, 2.985, .06, .8));   // 踢腳板
  const cur = put(g, await prop('R08', 1.95, 'x'), xm, .78, z + .1); if (curtain) cur.traverse(o => o.isMesh && o.material.color.set(curtain));
  // 床：床墊高 .42（坐姿腳踩地），長 1.95
  const bed = await prop('R01', 1.95, 'z'); const ray = new THREE.Raycaster(); bed.updateMatrixWorld(true); ray.set(V(0, 5, .1), V(0, -1, 0)); const top0 = ray.intersectObject(bed, true)[0].point.y;
  const BED = { x: 1.0, z: -1.38, len: 1.95, dep: bed.dim.x }; bed.rotation.y = -Math.PI / 2; bed.position.set(BED.x, 0, BED.z); g.add(bed);
  const setBedTop = h => { bed.scale.y = h / top0; BED.top = h; }; setBedTop(.4);
  const pil = put(g, await prop('R02', .56, 'z'), BED.x + .66, 0, BED.z, 0); const quilt = new THREE.Group(); g.add(quilt);
  { // 摺好的棉被放在床尾
    const q = new THREE.Mesh(new THREE.BoxGeometry(.5, .13, .95, 10, 4, 14), std('#5f8fd0', { roughness: .95 })), pa = q.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), zz = pa.getZ(i); pa.setY(i, y * (1 - .25 * Math.pow(Math.abs(x) / .25, 4) - .2 * Math.pow(Math.abs(zz) / .475, 4)) + .006 * Math.sin(x * 40 + zz * 23)); } q.geometry.computeVertexNormals(); q.castShadow = q.receiveShadow = true; q.position.set(BED.x - .66, .065, BED.z); quilt.add(q); const band = box(.16, .03, .9, std('#e9f0fb', { roughness: .95 }), BED.x - .56, .125, BED.z); quilt.add(band); }
  const ns = put(g, await prop('R03', .52), -.28, 0, -1.72), NS = { x: -.28, z: -1.72, top: .52 };
  const lampP = put(g, await prop('R04', .38), NS.x - .1, NS.top, NS.z - .06); lampP.traverse(o => { if (o.isMesh) { o.material.emissive = C('#ffb864'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = .55; } });
  const lamp = new THREE.PointLight('#ffc07a', 1.5, 4.2, 1.8); lamp.position.set(NS.x - .1, NS.top + .42, NS.z + .18); g.add(lamp);
  put(g, await prop('R05', .74), -2.5, 0, .05, Math.PI / 2); put(g, await prop('R06', .78), -1.95, 0, .1, -Math.PI / 2 + .3); put(g, await prop('R07', 1.25), 2.72, 0, .2, -Math.PI / 2); put(g, await prop('P04', .4), -2.45, .74, -.15, 1.2);
  const clk = put(g, await clock(.4), .55, 2.0, z + .05); const cal = canvasTex(400, 440, (c, w, h, ticks = 0) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0475a'; c.fillRect(0, 0, w, 90); c.fillStyle = '#fff'; c.font = '700 56px "Comic Relief"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MAY', w / 2, 48); c.font = '700 30px "Comic Relief"'; for (let i = 0; i < 28; i++) { c.fillStyle = '#5a4a4a'; c.fillText(String(i + 1), 36 + (i % 7) * 55, 130 + Math.floor(i / 7) * 74); } for (let d = 0; d < 5; d++) { const i = 8 + d, cx = 36 + (i % 7) * 55, cy = 130 + Math.floor(i / 7) * 74; c.strokeStyle = '#e0475a'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 24, 0, 7); c.stroke(); if (ticks > d) { c.strokeStyle = '#2f9a4a'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 18, cy); c.lineTo(cx - 4, cy + 14); c.lineTo(cx + 26, cy - 20); c.stroke(); } } });
  const calM = new THREE.Mesh(new THREE.PlaneGeometry(.46, .5), new THREE.MeshStandardMaterial({ map: cal.tx, roughness: .9 })); calM.position.set(1.75, 1.75, z + .012); calM.receiveShadow = true; g.add(calM);
  const pos = canvasTex(512, 340, (c, w, h) => { c.fillStyle = '#1c2550'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = '#fff'; c.globalAlpha = .3 + .7 * hash(i); c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2.5, 2.5); } c.globalAlpha = 1; [['#ffcf6a', 90, 170, 62], ['#8fb6ff', 220, 120, 26], ['#e8845a', 300, 220, 34], ['#f0d9a0', 410, 130, 48]].forEach(([q, x, y, r]) => { c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,30,.22)'; c.beginPath(); c.arc(x + r * .3, y + r * .2, r * .86, 0, 7); c.fill(); }); c.strokeStyle = '#e8c890'; c.lineWidth = 6; c.beginPath(); c.ellipse(410, 130, 78, 18, -.3, 0, 7); c.stroke(); });
  const posM = new THREE.Mesh(new THREE.PlaneGeometry(.78, .52), new THREE.MeshStandardMaterial({ map: pos.tx, roughness: .9 })); posM.position.set(1.15, 1.8, z + .012); g.add(posM); posM.visible = false; posM.position.x = 2.45;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.05, 48), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, c => { ['#cfdcf2', '#5f8fd0', '#eef3fb', '#f2c46a'].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.arc(128, 128, 126 - i * 22, 0, 7); c.fill(); }); }).tx, roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(.2, .006, .35); rug.receiveShadow = true; g.add(rug);
  const out = outside(g, { x: -1.1, z: -2.6 });
  // 燈：月光從窗進來＋柔和的冷色填光＋暖檯燈＋正面淡淡補光；k＝0 夜、1 日
  const hemi = new THREE.HemisphereLight('#8fa2dc', '#4a3c44', .8), key = new THREE.DirectionalLight('#a9bdff', 1.2), front = new THREE.DirectionalLight('#ffe7cf', .55); key.position.set(-3.2, 3.4, 2.6); key.target.position.set(.3, .6, -.9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3, bottom: -3, near: .3, far: 12 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; key.shadow.radius = 6; front.position.set(1.5, 2.2, 4); front.target.position.set(.2, .8, -1); g.add(hemi, key, key.target, front, front.target);
  const beam = new THREE.SpotLight('#b6c8ff', 18, 9, .42, .7, 1.6); beam.position.set(-1.6, 3.6, -5.2); beam.target.position.set(-.5, .2, -.4); g.add(beam, beam.target);
  const setTime = k => { hemi.color.set('#8fa2dc').lerp(C('#fff6e6'), k); hemi.intensity = lerp(.8, 1.5, k); key.color.set('#a9bdff').lerp(C('#fff0d2'), k); key.intensity = lerp(1.2, 2.2, k); beam.intensity = lerp(18, 40, k); beam.color.set('#b6c8ff').lerp(C('#ffe9bd'), k); lamp.intensity = lerp(1.5, .1, k); front.intensity = lerp(.55, .9, k); out.set(k); }; setTime(0);
  return { g, BED, NS, setBedTop, pil, quilt, lamp, clk, cal, setTime, out, front, hemi, key, setTops(h) { setBedTop(h); pil.position.y = h - .005; quilt.position.y = h; } };
}

// ═════════ 教室 v4（白天）═════════ 黑板 z=−4；學生面向 −z；左牆大窗
export const DESK4 = { h: .66, seat: .38 };
export async function classroom4(scene, renderer, { board = 'Get well soon, Kai!', boardX = 70, wall = '#f4ead6', lower = '#a8c9b0', floor = '#d6b487', door = false } = {}) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .4);
  const wm = std(wall, { roughness: .95 }), low = std(lower, { roughness: .9 }), Hh = 3.1, T = .12; const ft = wood(floor, 'rgba(110,80,40,.3)'); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(3, 3);
  if (door) {   // 右牆前段的門口（打開的門＋走廊暗處）：中心 z＝−3.0，寬 1.0、高 2.1
    const dk = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.1), std('#59606e', { roughness: 1 })); dk.rotation.y = -Math.PI / 2; dk.position.set(4.415, 1.05, -3.0); g.add(dk); const df = std('#8a6a4e', { roughness: .7 });
    g.add(box(.1, 2.2, .08, df, 4.41, 1.1, -3.54), box(.1, 2.2, .08, df, 4.41, 1.1, -2.46), box(.1, .1, 1.16, df, 4.41, 2.15, -3.0), box(.05, 2.06, .95, std('#c99a6a', { roughness: .7 }), 4.36, 1.03, -1.98)); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 10), new THREE.MeshStandardMaterial({ map: ft, roughness: .55 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  g.add(box(9, T, 10, std('#fbf8f0'), 0, Hh + T / 2, 0), box(9, Hh, T, wm, 0, Hh / 2, -4.5), box(9, Hh, T, wm, 0, Hh / 2, 5), box(T, Hh, 10, wm, 4.5, Hh / 2, 0), box(.02, 1, 9.9, low, 4.43, .5, 0), box(8.9, 1, .02, low, 0, .5, 4.93));
  g.add(box(T, .9, 10, wm, -4.5, .45, 0), box(T, .45, 10, wm, -4.5, 2.88, 0)); const fr = std('#e8eef2', { roughness: .5 }); for (let i = 0; i < 5; i++) { g.add(box(T, 1.8, .26, wm, -4.5, 1.78, -4.2 + i * 2.15)); if (i < 4) g.add(box(.05, 1.8, .05, fr, -4.48, 1.78, -3.12 + i * 2.15), box(.05, .05, 1.9, fr, -4.48, 1.78, -3.12 + i * 2.15)); } g.add(box(.3, .05, 10, fr, -4.4, .92, 0));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ color: '#aee0ff', fog: false, toneMapped: false })); sky.rotation.y = Math.PI / 2; sky.position.set(-14, 4, 0); sky.userData.noAO = true; g.add(sky);
  for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + hash(i) * .7, 3), std(['#5f9f55', '#74b565', '#4f8f52'][i % 3])); t.scale.y = 1.15; t.position.set(-8.5 - hash(i + 2) * 3, 1.2 + hash(i + 4) * .8, -6 + i * 1.6); g.add(t); }
  const bb = canvasTex(1024, 360, c => { c.fillStyle = '#2f5a48'; c.fillRect(0, 0, 1024, 360); for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(255,255,255,.02)'; c.fillRect(hash(i) * 1024, hash(i + 1) * 360, 90, 5); } c.fillStyle = 'rgba(255,255,255,.92)'; c.font = '700 70px "Comic Relief"'; c.fillText(board, boardX, 150); c.fillStyle = 'rgba(255,236,150,.92)'; c.font = '700 50px "Comic Relief"'; c.fillText('★ ★ ★', 76, 250); });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.26), new THREE.MeshStandardMaterial({ map: bb.tx, roughness: .95 })); bd.position.set(.2, 1.75, -4.42); g.add(bd, box(3.8, .07, .12, std('#8a6a4e'), .2, 1.08, -4.4), box(3.76, .06, .06, std('#8a6a4e'), .2, 2.41, -4.42));
  const desks = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = -2.4 + c * 1.45, zz = -2 + r * 1.45; const d = put(g, await prop('R10', DESK4.h), x, 0, zz), ch = put(g, await prop('R11', .74), x, 0, zz + .5, 0); ch.rotation.y = Math.PI; desks.push({ x, z: zz, r, c, desk: d, chair: ch }); }
  put(g, await prop('R12', 2.6, 'x'), .9, 0, 4.55, Math.PI); put(g, await prop('R13', 1.35, 'x'), -2.6, 0, 4.5, Math.PI); for (const [x, zz] of [[-1.5, -.6], [1.7, -.6], [-1.5, 2.4], [1.7, 2.4]]) { const f = put(g, await ceilingFan(1.2), x, Hh, zz); f.userData.fan = true; (window.FANS4 = window.FANS4 || []).push(f); }   /* 12/06：登記給 player.html 每格慢轉 */   /* 12/05 老師：吊扇擺錯（扇葉直立對著鏡頭）→ 扇葉水平、吊座貼天花板 */
  const clk = put(g, await clock(.5), -2.4, 2.1, -4.41);
  const sun = new THREE.DirectionalLight('#fff0cf', 2.6); sun.position.set(-8, 5.5, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 30 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5; const hemi = new THREE.HemisphereLight('#fff8ec', '#c2a57e', 1.25), front = new THREE.DirectionalLight('#ffffff', .5); front.position.set(2, 3, -4); g.add(sun, sun.target, hemi, front);
  const setTime = k => { sun.color.set('#8fa6f0').lerp(C('#fff0cf'), k); sun.intensity = lerp(.7, 2.6, k); hemi.color.set('#6a7cc0').lerp(C('#fff8ec'), k); hemi.intensity = lerp(.65, 1.25, k); sky.material.color.set('#1a2654').lerp(C('#aee0ff'), k); front.intensity = lerp(.35, .5, k); };
  return { g, desks, clk, setTime, fans: g.children.filter(o => o.userData.fan) };
}

// ═════════ 家的小景（分割畫面用）：一面牆＋窗＋窗簾＋書架＋檯燈 ═════════
export async function homeSet(scene, renderer, { wall, curtain, night = 1 } = {}) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .3); const wm = new THREE.MeshStandardMaterial({ map: wallTex(wall, 'rgba(255,255,255,.14)'), roughness: .95 }), Hh = 2.75, x0 = -1.1, x1 = 1.1, y0 = .95, y1 = 2.2, z = -1.1, zc = z - .06;
  const ft = wood('#c09766', 'rgba(70,40,20,.35)'); const fl = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshStandardMaterial({ map: ft, roughness: .7 })); fl.rotation.x = -Math.PI / 2; fl.position.z = 1; fl.receiveShadow = true; g.add(fl);
  g.add(box(2, Hh, .12, wm, -2.1, Hh / 2, zc), box(2, Hh, .12, wm, 2.1, Hh / 2, zc), box(2.2, y0, .12, wm, 0, y0 / 2, zc), box(2.2, Hh - y1, .12, wm, 0, (Hh + y1) / 2, zc)); const fr = std('#f4efe4'); g.add(box(2.3, .06, .2, fr, 0, y0 - .02, z + .02), box(2.3, .06, .08, fr, 0, y1 + .02, z), box(.03, 1.25, .04, fr, 0, 1.57, z - .04), box(.06, 1.25, .08, fr, x0, 1.57, z), box(.06, 1.25, .08, fr, x1, 1.57, z));
  const cur = put(g, await prop('R08', 2.7, 'x'), 0, .2, z + .1); cur.scale.y = .78; cur.position.y = .42; cur.traverse(o => { if (o.isMesh) o.material.color.set(curtain); }); put(g, await prop('R07', 1.1), -1.75, 0, z + .28); const out = outside(g, { x: 0, z: -1.8 }); out.set(1 - night);
  const hemi = new THREE.HemisphereLight('#a7b4e6', '#5a4a44', .95), key = new THREE.DirectionalLight('#ffe3c2', 1.5); key.position.set(1.6, 2.8, 3.2); key.target.position.set(0, .9, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -1, near: .3, far: 9 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; const rim = new THREE.DirectionalLight('#9db6ff', 1.3); rim.position.set(-1.5, 2.6, -2.5); g.add(hemi, key, key.target, rim); return { g, out, hemi, key };
}

// ═════════ 街道（5 款房屋）═════════ 房子沿 z=0 排，正面朝 +z；Kai 家＝O02 在 x=0
export async function street4(scene, renderer) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .22);
  const HH = { O01: 8.2, O02: 6.2, O03: 8.8, O04: 4.4, O05: 6.6 }, order = [['O04', -13.6], ['O01', -7.4], ['O02', 0], ['O05', 7.2], ['O03', 13], ['O02', 19.5], ['O01', -19.5]], houses = [];
  for (const [n, x] of order) { const h = await prop(n, HH[n]); put(g, h, x, 0, -h.dim.z / 2, 0); houses.push({ n, x, o: h, dim: h.dim }); }
  for (let i = 0; i < 9; i++) { const n = ['O03', 'O05', 'O01', 'O02', 'O04'][i % 5], h = await prop(n, HH[n]); put(g, h, -24 + i * 6.2, 0, -14 - 3 * hash(i), hash(i + 3) * .3 - .15); houses.push({ n, x: h.position.x, o: h, dim: h.dim, back: true }); }
  for (let i = 0; i < 8; i++) { const n = ['O01', 'O02', 'O03', 'O05'][i % 4], h = await prop(n, HH[n]); put(g, h, -22 + i * 6.4, 0, 17 + 2 * hash(i + 8), Math.PI); houses.push({ n, x: h.position.x, o: h, dim: h.dim, back: true }); }
  const gm = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7f9a66'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { c.fillStyle = hash(i) > .5 ? 'rgba(60,90,40,.18)' : 'rgba(180,200,140,.14)'; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2, 5); } }).tx; gm.wrapS = gm.wrapT = THREE.RepeatWrapping; gm.repeat.set(40, 40); const gr = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), new THREE.MeshStandardMaterial({ map: gm, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  const walk = std('#c9c0b2', { roughness: .95 }), road = std('#5b6068', { roughness: .95 }); g.add(box(160, .12, 2.4, walk, 0, .0, 2.6), box(160, .04, 6.4, road, 0, .0, 7), box(160, .12, 2.2, walk, 0, 0, 11.4)); for (let i = 0; i < 30; i++) g.add(box(1.6, .05, .14, std('#f2ead0'), -60 + i * 4, .003, 7)); for (let i = 0; i < 40; i++) g.add(box(.02, .125, 2.4, std('#aaa092'), -40 + i * 2, .001, 2.6)); g.add(box(2.2, .1, 2.2, walk, 0, .0, .9));
  const trees = [[-3.9, 1.5], [3.9, 1.3], [-10.6, 1.6], [10.4, 1.5], [16.5, 1.4], [-16.6, 1.5]]; for (const [i, [x, zz]] of trees.entries()) { const t = new THREE.Group(), tr = new THREE.Mesh(new THREE.CylinderGeometry(.1, .17, 1.9, 10), std('#7a5a40')); tr.position.y = .95; tr.castShadow = true; t.add(tr); for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.62 + .3 * hash(i * 7 + k), 3), std(['#6da65a', '#7fb868', '#5c9650'][k % 3])); s.position.set((hash(i * 7 + k + 1) - .5) * 1.1, 2.2 + hash(i * 7 + k + 2) * .9, (hash(i * 7 + k + 3) - .5) * 1.1); s.castShadow = true; t.add(s); } put(g, t, x, 0, zz); }
  const lamps = []; for (const x of [-6, 5.4, 14]) { const p = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, 3.2, 10), std('#4a5060', { roughness: .5 })); pole.position.y = 1.6; pole.castShadow = true; const head = new THREE.Mesh(new THREE.SphereGeometry(.17, 20, 14), new THREE.MeshStandardMaterial({ color: '#fff2d0', emissive: '#ffcf86', emissiveIntensity: 2 })); head.position.y = 3.3; p.add(pole, head); put(g, p, x, 0, 3.6); const L = new THREE.PointLight('#ffca86', 14, 11, 1.8); L.position.set(x, 3.2, 3.7); g.add(L); lamps.push({ head, L }); }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 18), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C('#0c1438') }, b: { value: C('#2a3d7c') } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 p;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.55,p.y)),1.);}' })); sky.userData.noAO = true; g.add(sky);
  const st = []; for (let i = 0; i < 260; i++) { const A = hash(i) * 6.283, e = .1 + 1.2 * hash(i + 700); st.push(Math.cos(A) * Math.cos(e) * 130, Math.sin(e) * 130, Math.sin(A) * Math.cos(e) * 130); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff6d8', size: 2, sizeAttenuation: false, transparent: true, fog: false })); g.add(stars);
  const sun = new THREE.DirectionalLight('#9fb4ff', 1.1); sun.position.set(-14, 18, 16); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -8, near: 1, far: 60 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 5; const hemi = new THREE.HemisphereLight('#6a7cc8', '#2a2c38', 1.0); g.add(sun, sun.target, hemi);
  const win = []; for (const h of houses.filter(h => !h.back)) { const L = new THREE.PointLight('#ffb860', 3, 3.2, 2); L.position.set(h.x, 1.9, .8); g.add(L); win.push({ L, h }); }
  const setTime = k => { sky.material.uniforms.a.value.set('#0c1438').lerp(C('#4f9fe8'), k); sky.material.uniforms.b.value.set('#1b2a5e').lerp(C('#ffe2bd'), k); stars.material.opacity = 1 - k; sun.color.set('#9fb4ff').lerp(C('#ffe2ad'), k); sun.intensity = lerp(.42, 3, k); hemi.color.set('#6a7cc8').lerp(C('#dff0ff'), k); hemi.groundColor.set('#2a2c38').lerp(C('#9a8a6a'), k); hemi.intensity = lerp(.34, 1.3, k); lamps.forEach(l => { l.L.intensity = lerp(14, 0, k); l.head.material.emissiveIntensity = lerp(2, .1, k); }); win.forEach(w => w.L.intensity = lerp(3, 0, k)); houses.forEach(h => h.o.traverse(o => { if (o.isMesh) { o.material.emissive.set('#ffb15a'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = lerp(.05, 0, k); } })); scene.environmentIntensity = lerp(.09, .3, k); scene.fog = new THREE.Fog(C('#141c44').lerp(C('#dcefff'), k), 22, 90); }; setTime(0);
  return { g, houses, setTime, lamps, win };
}
