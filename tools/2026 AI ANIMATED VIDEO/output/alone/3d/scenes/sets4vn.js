// sets4vn.js — v4 越南：外婆家房間（夜）、市場（白天）、學校操場（回憶）。Tripo 家具 V01–V10、P05、O06。
import { THREE, V, C, hash, lerp, tree } from '../engine/world.js';
import { std, box, canvasTex, setEnv, prop, put, wood, wallTex, clock, outside } from './sets4.js';

const tiles = (a, b, n = 8) => { const t = canvasTex(512, 512, (c, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * s, j * s, s, s); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(i * s + 3, j * s + 3, s - 6, s * .3); } c.strokeStyle = 'rgba(60,30,20,.25)'; c.lineWidth = 3; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); } }); t.tx.wrapS = t.tx.wrapT = THREE.RepeatWrapping; return t.tx; };
const plaque = (txt, col) => canvasTex(256, 72, (c, w, h) => { c.fillStyle = col; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 18); c.fill(); c.fillStyle = '#fffaf0'; c.font = '800 40px "Comic Relief"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 2); });

// ═════════ 外婆家房間（夜）═════════ 後牆 z=−2；窗在左後；木板床靠後牆（長邊沿 x），床前緣 z＝BED.z＋dep/2，可坐；枕頭在 +x 那頭
export async function vnRoom4(scene, renderer) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .22);
  const wm = new THREE.MeshStandardMaterial({ map: wallTex('#8fbfa8', 'rgba(255,255,255,.12)'), roughness: .95 }), T = .12, Hh = 2.8, x0 = -2.05, x1 = -.85, y0 = 1.0, y1 = 2.15, z = -2, zc = z - T / 2;
  const ft = tiles('#c9774f', '#d98a5f'); ft.repeat.set(3, 3); const fl = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6), new THREE.MeshStandardMaterial({ map: ft, roughness: .55 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, .8); fl.receiveShadow = true; g.add(fl);
  g.add(box(6.4, T, 6, std('#f1ede2'), 0, Hh + T / 2, .8), box(T, Hh, 6, wm, -3.2 - T / 2, Hh / 2, .8), box(T, Hh, 6, wm, 3.2 + T / 2, Hh / 2, .8));
  g.add(box(x0 + 3.2, Hh, T, wm, (x0 - 3.2) / 2, Hh / 2, zc), box(3.2 - x1, Hh, T, wm, (x1 + 3.2) / 2, Hh / 2, zc), box(x1 - x0, y0, T, wm, (x0 + x1) / 2, y0 / 2, zc), box(x1 - x0, Hh - y1, T, wm, (x0 + x1) / 2, (Hh + y1) / 2, zc));
  g.add(box(6.4, .9, .02, std('#6f9f88', { roughness: .9 }), 0, .45, z + .01));   // 牆腳一圈深綠
  // 木窗框＋兩扇打開的木百葉
  const wd = std('#7a4a2c', { roughness: .7 }), xm = (x0 + x1) / 2, ym = (y0 + y1) / 2; g.add(box(x1 - x0 + .14, .07, .2, wd, xm, y0 - .03, z + .03), box(x1 - x0 + .1, .07, .1, wd, xm, y1 + .03, z), box(.07, y1 - y0, .1, wd, x0 - .03, ym, z), box(.07, y1 - y0, .1, wd, x1 + .03, ym, z), box(.035, y1 - y0, .05, wd, xm, ym, z - .02));
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s < 0 ? x0 - .03 : x1 + .03, ym, z + .06); sh.rotation.y = s * 1.15; const w = (x1 - x0) / 2; for (let i = 0; i < 9; i++) sh.add(box(w, .08, .02, std('#4f8a6d', { roughness: .8 }), -s * w / 2, (i - 4) * .12, .0)); g.add(sh); }
  const out = outside(g, { x: xm, z: -2.6 });
  // 木板床（V01）：長 1.9 沿 x
  const bed = await prop('V01', 1.9, 'z'), ray = new THREE.Raycaster(); bed.updateMatrixWorld(true); ray.set(V(0, 5, 0), V(0, -1, 0)); const top0 = ray.intersectObject(bed, true)[0].point.y;
  bed.rotation.y = Math.PI / 2; const BED = { x: .35, z: z + .06 + bed.dim.x / 2, len: 1.9, dep: bed.dim.x }; bed.position.set(BED.x, 0, BED.z); g.add(bed);
  const setBedTop = h => { bed.scale.y = h / top0; BED.top = h; }; setBedTop(.4);
  // 竹蓆（床面上薄薄一層）＋枕頭（+x 那頭）＋摺好的薄被
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.7, .012, BED.dep - .1), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#e7cf95'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(140,100,40,.35)'; c.lineWidth = 2; for (let i = 0; i < w; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } }).tx, roughness: .9 })); mat.receiveShadow = true; g.add(mat);
  const pil = await prop('R02', .5, 'z'); pil.rotation.y = 0; g.add(pil); pil.traverse(o => o.isMesh && o.material.color.set('#f6e9ef'));
  const quilt = box(.42, .09, .7, std('#d96a7a', { roughness: .95 }), 0, 0, 0); g.add(quilt);
  const setTops = h => { setBedTop(h); mat.position.set(BED.x, h + .006, BED.z); pil.position.set(BED.x + .66, h + .01, BED.z - .05); quilt.position.set(BED.x - .62, h + .055, BED.z - .02); };
  setTops(.4);
  // 木櫃（V02）、茶壺茶杯（V05）放櫃上、立扇（V03）、木矮凳（V04）
  const cab = put(g, await prop('V02', 1.05, 'x'), 2.25, 0, z + .4, 0); put(g, await prop('V05', .42, 'x'), 2.15, cab.dim.y, z + .42, -.3);
  const fan = put(g, await prop('V03', 1.15), -.55, 0, -1.25, .45);
  const stool = put(g, await prop('V04', .42, 'x'), -.95, 0, -.95, .2), ST = { x: -.95, z: -.95, top: stool.dim.y };
  // 兩個鐘：越南 1:00、台灣 2:00（越南慢 1 小時）
  const clocks = []; for (const [x, hh, txt, col] of [[-.12, 1, 'Vietnam', '#c8452e'], [.82, 2, 'Taiwan', '#2f6fd0']]) {
    const k = put(g, await clock(.36), x, 1.72, z + .05); k.face.draw(hh); const p = plaque(txt, col), m = new THREE.Mesh(new THREE.PlaneGeometry(.34, .096), new THREE.MeshStandardMaterial({ map: p.tx, roughness: .9 })); m.position.set(x, 1.6, z + .02); g.add(m); clocks.push(k); }
  // 燈：窗外月光（冷）＋屋頂一顆暖燈泡（低）
  const hemi = new THREE.HemisphereLight('#8ea3d6', '#4a3a36', .55), key = new THREE.DirectionalLight('#a9bdff', 1.0), front = new THREE.DirectionalLight('#ffe2c4', .45);
  key.position.set(-3, 3.4, -4); key.target.position.set(.3, .4, -1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3, bottom: -3, near: .3, far: 12 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  front.position.set(1.4, 2.2, 3.5); front.target.position.set(.3, .7, -1.2); g.add(hemi, key, key.target, front, front.target);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd38a', toneMapped: false })); bulb.position.set(.6, 2.55, -.9); bulb.userData.noAO = true; g.add(bulb, box(.01, .25, .01, std('#333'), .6, 2.68, -.9));
  const lamp = new THREE.PointLight('#ffc27a', 2.2, 5.5, 1.6); lamp.position.copy(bulb.position).add(V(0, -.1, 0)); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.002; g.add(lamp);
  const setLamp = k => { lamp.intensity = 2.2 * k; bulb.material.color.set('#3a3a3a').lerp(C('#ffd38a'), k); };
  out.set(0); return { g, BED, ST, pil, quilt, fan, clocks, setTops, setLamp, out, hemi, key, front };
}

// ═════════ 市場（白天）═════════ 路沿 z；攤子在兩邊；遠處是河和小船
export async function market4(scene, renderer) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .5); scene.background = C('#bfe4ff'); scene.fog = new THREE.Fog('#d6ecff', 14, 40);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: (() => { const t = tiles('#d9c7a6', '#cfbb98', 10).clone(); t.repeat.set(10, 10); t.needsUpdate = true; return t; })(), roughness: .9 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(60, 6), new THREE.MeshStandardMaterial({ color: '#5aa6b8', roughness: .2, metalness: .1 })); river.rotation.x = -Math.PI / 2; river.position.set(0, .01, -9); g.add(river);
  put(g, await prop('V10', 2.6, 'x'), -2.2, .02, -8.4, .15); put(g, await prop('V10', 2.4, 'x'), 3.5, .02, -9.6, -.2);
  // 兩邊的店屋（彩色門面）
  const cols = ['#f2c14e', '#e98a6a', '#8fc7a8', '#f4e3b5', '#b9a6e0', '#f0a7b5'];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const w = 2.2, h = 3.4 + hash(i * 3 + s) * 1.2, x = s * 4.6, zz = 2.5 - i * 2.3; const f = box(1.2, h, w - .06, std(cols[(i + (s > 0 ? 3 : 0)) % 6], { roughness: .9 }), x + s * .6, h / 2, zz); g.add(f);
    g.add(box(.05, .9, w * .55, std('#3d5a6a', { roughness: .4 }), x - s * .03, 1.0, zz), box(.9, .06, w - .2, std('#7a4a2c'), x - s * .45, 2.25, zz)); }
  // 攤子：左水果、右蔬菜、斗笠堆
  const fr = put(g, await prop('V07', 1.6, 'x'), -2.6, .55, -.6, Math.PI / 2), vg = put(g, await prop('V08', 1.6, 'z'), 2.6, .55, -.8, 0);
  for (const [x, z] of [[-2.6, -.6], [2.6, -.8]]) { g.add(box(1.0, .55, 1.7, std('#8a5a36', { roughness: .8 }), x, .275, z)); const aw = box(1.4, .04, 2.0, std('#e0475a', { roughness: .8 }), x, 2.0, z); aw.rotation.z = x < 0 ? -.18 : .18; g.add(aw, box(.05, 2.0, .05, std('#7a4a2c'), x + (x < 0 ? .6 : -.6), 1.0, z + .85), box(.05, 2.0, .05, std('#7a4a2c'), x + (x < 0 ? .6 : -.6), 1.0, z - .85)); }
  for (let i = 0; i < 3; i++) put(g, await prop('V06', .5, 'x'), 2.75, .58 + i * .09, .45, i);
  put(g, await prop('V09', 1.6, 'x'), -3.6, 0, 1.6, .35);
  // 燈籠串
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? '#e0475a' : '#f2c14e', emissive: i % 2 ? '#7a1a20' : '#7a5a10', roughness: .6 })); l.scale.y = 1.25; l.position.set(-3.2 + i * .8, 2.85 - .25 * Math.sin(Math.PI * i / 8), -2.2); g.add(l); }
  for (const [x, z, s] of [[-6.5, -6, 1], [6.8, -6.5, 2], [-1.5, -7, 3]]) { const t = tree({ h: 5.2, r: 1.7, crown: '#4f9a52', seed: s }); t.position.set(x, 0, z); g.add(t); }
  const sun = new THREE.DirectionalLight('#fff0d2', 2.6); sun.position.set(-5, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .5, far: 30 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  g.add(sun, sun.target, new THREE.HemisphereLight('#eaf6ff', '#b8a27a', 1.25)); return { g };
}

// ═════════ 學校操場（回憶，白天）═════════ 校舍 O06 在後面
export async function schoolyard4(scene, renderer) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .5); scene.background = C('#bfe6ff');
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std('#8fc46a')); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  const tr = new THREE.Mesh(new THREE.PlaneGeometry(60, 3), std('#d99a6a')); tr.rotation.x = -Math.PI / 2; tr.position.set(0, .01, -4.2); g.add(tr);
  put(g, await prop('O06', 18, 'x'), 0, 0, -11.5, 0);
  for (const [x, z, s] of [[-6.2, -6, 1], [6.4, -6.5, 2]]) { const t = tree({ h: 5, r: 1.6, crown: '#5fa24a', seed: s }); t.position.set(x, 0, z); g.add(t); }
  const sun = new THREE.DirectionalLight('#fff2d8', 2.8); sun.position.set(-4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 30 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  g.add(sun, sun.target, new THREE.HemisphereLight('#eaf6ff', '#9fb07a', 1.3)); return { g };
}
