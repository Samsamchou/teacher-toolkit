// s04r — s04 的骨架人物版：所有人物換成骨架角色（會躺、坐、走、跳、揮手、眨眼、換表情、對嘴），佈景、鏡頭、字幕、圖卡、光點沿用 s04。
//   Mandy 睡衣（MPT）蚊帳裡躺著（lie），眼皮慢慢垂下 → 睜大眼睛睡不著（對嘴 #16）→ 舉手機看照片、回憶泡泡（對嘴 #17）
//   → 坐到床邊（sit），外婆（GT）把熱牛奶遞給她、摸摸她的頭，sad → happy（對嘴 #18）
//   跳繩回憶：Luke（LT）、Mandy（MT）甩繩（armIK 沿圓周），Angela（AT）、Kai（KT）跳（jump，繩子在最低點時兩人在最高點），C1T、C2T 歡呼
//   市場：Mandy（MT）、外婆、媽媽（MOT，手握行李箱拉桿）走進來 → 揮手 → 自拍；第 5 天教室（調亮）：全班＋老師（TT）各有動作
//   光點閃爍照 97 BPM（一拍 0.6186 秒，拍點 50.5 起算；每 4 拍、每 16 拍加重）；拍照（bt 62）、回教室（bt 66）都切在拍點上。
// s04 — Verse 2＋間奏 2（全曲 68.5–94.5 s；本地秒 t＝全曲秒 − 68.5）情境 2：Mandy 跟媽媽回越南外婆家 5 天
//   #15 68.74 → 68.5 飛機小窗外的雲（她的光點飛得很遠）｜70.3 外婆家的夜晚：Mandy（M2）躺在蚊帳裡，光點連出窗外的線很細
//   #16 72.5 → 72.4 蚊帳裡俯拍：她睜大眼睛睡不著｜73.7 牆上兩個鐘：Vietnam 1:00、Taiwan 2:00（越南慢 1 小時）
//   #17 75.5 → 75.4 回憶泡泡（第二個 3D 場景畫進泡泡）：下課跳繩，Angela、Kai 在跳，Luke 和 Mandy 甩繩，兩個同學加油（6 人）
//   #18 82.5 → 81.2 外婆（G1）端著熱牛奶站在床邊，Mandy（M3）坐起來捧著杯子笑；手機亮了、同學的訊息；線變亮，外婆的光點連上（7）
//   間奏 2    85.2 越南的白天：市場，Mandy（M1）、外婆、媽媽（MO1 行李箱）｜88.6 拍照傳給同學（閃光、訊息泡泡）｜91.0 第 5 天回到教室，手上提著禮物袋，同學和老師圍著她
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, camAt, lightRig, cloudField, tree, W, H } from '../engine/world.js';
import { classroom, lightNet, box, glowTex } from './sets.js';
import { loadCast, playSad, posedProxy, skinnedWorld, armIK, orientHand, palmPos, mouthAt, aim } from '../engine/rig.js';

const S0 = 68.5, DUR = 26.0;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
// 拍子：97 BPM，拍點 50.5 起算（和 s03r 同一條拍子線）/ the beat grid shared with s03r
const BEAT = 60 / 97, B0 = 50.5, bt = n => B0 + n * BEAT, frac = x => x - Math.floor(x);
const SNAP = bt(62), CLS = bt(66);   // 88.85 拍照、91.33 回教室 / the photo and the classroom cut, on beats
// 每拍一下（1 → 0）；小節頭（每 4 拍）大一點，每 16 拍一段的第一拍最大 / pulse per beat, accents every 4 and 16 beats
const PULSE0 = 50.675;   // 11/29 主程式：原曲大鼓的拍點（只用在光點閃爍）
const beat = st => { const x = (st - PULSE0) / BEAT, n = Math.floor(x + 1e-6); return (n % 16 === 0 ? 1 : n % 4 === 0 ? .8 : .55) * Math.exp(-4 * frac(x)); };
const rotY = (p, a) => V(p.x * Math.cos(a) + p.z * Math.sin(a), p.y, -p.x * Math.sin(a) + p.z * Math.cos(a));
const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// 走路動作本身的速度（公尺／秒）：照這個速度往前移動，腳才不會滑（s03r）
function walkSpeed(ch) { let mn = 1e9, mx = -1e9; const v = V(0, 0, 0); ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0);
  for (let i = 0; i < 24; i++) { ch.play('walk', ch.clips.walk.duration * i / 24); ch.bones.LeftFoot.getWorldPosition(v); mn = Math.min(mn, v.z); mx = Math.max(mx, v.z); } return 2 * (mx - mn) / ch.clips.walk.duration; }
// 手掌碰到指定點（掌心朝 n、手指朝 f）：先用完整 IK 修三次找手腕位置，再照 k 從動作過渡過去（s03r 的 slap 做法，可以一次兩隻手）
// list: [{ side, at, n, f, pole, k }]；replay＝重放這一格的動作（play）
function reach(ch, list, replay) {
  const _p = V(0, 0, 0); list = list.filter(r => r.k > 0); if (!list.length) return;
  for (const r of list) { r.tg = r.at.clone().addScaledVector(r.f, -.05);
    for (let i = 0; i < 3; i++) { armIK(ch, r.side, r.tg, r.pole); orientHand(ch, r.side, r.f, r.n); r.tg.add(r.at.clone().sub(palmPos(ch, r.side, _p))); } }
  if (list.some(r => r.k < 1)) replay();
  for (const r of list) { armIK(ch, r.side, r.tg, r.pole, r.k); orientHand(ch, r.side, r.f, r.n, r.k); }
}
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
  // ── 骨架人物（全部只載一次；回憶、市場、教室共用同一批，渲染哪個場景就搬到哪個場景）/ every rigged character is loaded once and moved between scenes
  const mp = await loadCast(G, 'MPT', ['lie', 'sit']), gt = await loadCast(G, 'GT', ['idle', 'walk']);
  const bw = (ch, n, out = V(0, 0, 0)) => ch.bones[n].getWorldPosition(out);
  // 躺：lie 動作頭朝 −z、臉朝上；量骨盆和頭的方向、最低點，讓背貼蓆面、頭（Head 骨）落在枕頭上 / lying: back on the mat, head on the pillow
  mp.obj.position.set(0, 0, 0); mp.obj.rotation.set(0, 0, 0); mp.play('lie', 0);
  const LIE = (() => { const hip = bw(mp, 'Hips'), head = bw(mp, 'Head'), d = head.clone().sub(hip); const ry = Math.PI - Math.atan2(d.x, d.z);
    mp.obj.rotation.set(0, ry, 0); mp.play('lie', 0); let lo = 1e9; const v = V(0, 0, 0);
    mp.inner.traverse(o => { if (!o.isSkinnedMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i += 3) { skinnedWorld(o, i, v); lo = Math.min(lo, v.y); } });
    const h2 = bw(mp, 'Head'); return { ry, pos: V(BED.x - h2.x, BED.top + .004 - lo, -1.36 - h2.z) }; })();
  const placeLie = t => { mp.obj.rotation.set(0, LIE.ry, 0); mp.obj.position.copy(LIE.pos); mp.play('lie', t); };
  placeLie(0); const LIEZ0 = bw(mp, 'Hips').z - .13; blanket.drape('MPT-lie', posedProxy(mp), LIEZ0);
  const HEADL = bw(mp, 'Head').clone();
  // 坐：坐在床的左邊（房間那一邊，蚊帳掀開的那面）面向 −x，屁股在蓆面上、小腿垂在床外 / sitting on the open side of the bed, legs hanging down
  const SIT = { ry: -Math.PI / 2, hx: BED.x - .6 + .19, hz: -.85, seat: BED.top };
  mp.obj.position.set(0, 0, 0); mp.obj.rotation.set(0, 0, 0); mp.play('sit', 0);
  { const hip = bw(mp, 'Hips'), v = V(0, 0, 0); let lo = 1e9;   // 屁股最低點：骨盆附近、往下的頂點 / the lowest point of the seat
    mp.inner.traverse(o => { if (!o.isSkinnedMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i += 2) { skinnedWorld(o, i, v); if (Math.abs(v.x - hip.x) < .16 && Math.abs(v.z - hip.z) < .1 && v.y < hip.y) lo = Math.min(lo, v.y); } });
    SIT.bottom = lo; SIT.hip = hip.clone(); }
  const placeSit = t => { mp.obj.rotation.set(0, SIT.ry, 0); const h = rotY(SIT.hip, SIT.ry); mp.obj.position.set(SIT.hx - h.x, SIT.seat - SIT.bottom, SIT.hz - h.z); mp.play('sit', t); };
  // 頭頂（頭髮表面）在 Head 骨座標裡的位置：外婆的手要放在這裡 / the top of the hair, in Head-bone space
  placeSit(0); const HAIR = (() => { const H0 = bw(mp, 'HeadTop_End'), v = V(0, 0, 0); let best = null;
    mp.inner.traverse(o => { if (!o.isSkinnedMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i++) { skinnedWorld(o, i, v); if (Math.hypot(v.x - H0.x, v.z - H0.z) < .05 && (!best || v.y > best.y)) best = v.clone(); } });
    return mp.bones.Head.worldToLocal(best); })();
  const hairTop = (out = V(0, 0, 0)) => out.copy(HAIR).applyMatrix4(mp.bones.Head.matrixWorld);
  // 臉朝哪裡：坐姿 t=0 時臉朝 +z（模型正面），記下「臉的方向」在 Head 骨座標裡是什麼 / the face direction, stored in Head-bone space
  const FACE = mp.bones.Head.getWorldQuaternion(new THREE.Quaternion()).invert(), FACEL = rotY(V(0, -.15, 1), SIT.ry).normalize().applyQuaternion(FACE);
  // 轉頭：讓臉朝向世界方向 dir（脖子轉一半、頭轉一半），k＝0–1。lie 動作的頭是歪向一邊的，躺著的鏡頭要把臉轉向鏡頭／手機
  // Turn the head so the face points along dir (half in the neck, half in the head); the lie clip leaves the head turned aside.
  const _hq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _rq = new THREE.Quaternion();
  const rotBone = (b, R) => { b.getWorldQuaternion(_hq); b.parent.getWorldQuaternion(_pq); b.quaternion.copy(_pq.invert().multiply(R.clone().multiply(_hq))); b.updateWorldMatrix(false, true); };
  function turnHead(ch, dir, k = 1) { const Hd = ch.bones.Head; Hd.updateWorldMatrix(true, false); Hd.getWorldQuaternion(_hq);
    const cur = FACEL.clone().applyQuaternion(_hq); _rq.setFromUnitVectors(cur, dir.clone().normalize()); const half = new THREE.Quaternion().slerp(_rq, .5 * k);
    rotBone(ch.bones.Neck, half); rotBone(Hd, half); }
  // 外婆：站在床頭那側（−z）、面向鏡頭方向，左手剛好摸得到 Mandy 的頭頂；右手端牛奶 / grandma stands at the head end, facing the camera; her left hand reaches the hair
  const GRY = Math.atan2(-.8, .6); gt.obj.position.set(0, 0, 0); gt.obj.rotation.set(0, 0, 0); gt.play('idle', 0);
  const GL_SH = bw(gt, 'LeftArm').clone(), GR_SH = bw(gt, 'RightArm').clone();
  const HT0 = hairTop(), GP0 = HT0.clone().sub(V(.19, 0, .21)).sub(rotY(GL_SH, GRY).setY(0)).setY(0);
  // 11/29 主程式：穿透檢查量到外婆腿和 Mandy 腿重疊、左前臂穿過頭 13 公分 → 外婆往外退 G_BACK 公尺
  const G_BACK = +(new URLSearchParams(location.search).get('gback') || .26), GP = GP0.clone().add(GP0.clone().sub(HT0).setY(0).normalize().multiplyScalar(G_BACK));
  // 牛奶交接點：外婆右肩和 Mandy 右肩的正中間 / the hand-over point, halfway between the two right shoulders
  const MR_SH = bw(mp, 'RightArm').clone(), CUP1 = MR_SH.clone().add(GP.clone().add(rotY(GR_SH, GRY))).multiplyScalar(.5).add(V(-.05, -.08, .1));
  const MHIP = bw(mp, 'Hips').clone(), MFWD = V(-1, 0, 0), CUP2 = MHIP.clone().addScaledVector(MFWD, .2).add(V(0, .2, 0));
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
  const mt = await loadCast(J, 'MT', ['idle', 'walk', 'wave']), kt = await loadCast(J, 'KT', ['idle', 'jump', 'wave']), at = await loadCast(J, 'AT', ['idle', 'jump', 'cheer']);
  const lt = await loadCast(J, 'LT', ['idle', 'wave']), c1 = await loadCast(J, 'C1T', ['idle', 'cheer']), c2 = await loadCast(J, 'C2T', ['idle', 'cheer']);
  // 跳繩：Luke（左邊）、Mandy（右邊）面向中間偏鏡頭，用靠中間的那隻手甩；Angela、Kai 在中間跳。
  // 繩子一圈＝3 拍（1.856 秒，和 jump 動作 1.87 秒幾乎一樣長）；繩子在最低點（拍點上）時，jump 動作剛好在最高點（0.87 秒），繩子從腳下過。
  // Rope: one turn = 3 beats; when the rope is at its lowest (on the beat) the jumpers are at the top of their jump.
  const JUMP = { P: 3 * BEAT, peak: .87, jd: kt.clips.jump.duration };
  const TURN = [{ ch: lt, x: -1.6, z: 0, ry: .62, side: 'Left', s: 1 }, { ch: mt, x: 1.6, z: 0, ry: -.62, side: 'Right', s: -1 }];
  for (const T of TURN) { T.ch.obj.position.set(T.x, 0, T.z); T.ch.obj.rotation.set(0, T.ry, 0); T.ch.play('idle', 0);   // 手畫圓的圓心：肩膀往中間、往前、往下一點 / the hand circles around a point in front of the shoulder
    const sh = bw(T.ch, T.side + 'Arm'), f = V(Math.sin(T.ry), 0, Math.cos(T.ry)); T.hc = sh.clone().add(V(.12 * T.s, -.13, 0)).addScaledVector(f, .1); T.pole = V(-T.s * .2, -1, -.4); }
  const JUMPERS = [{ ch: at, x: -.38, z: .02, ry: .08, off: 0 }, { ch: kt, x: .38, z: -.02, ry: -.08, off: .04 }];
  const CHEER = [{ ch: c1, x: -.95, z: -1.55, ry: .25, off: .3 }, { ch: c2, x: 1.0, z: -1.6, ry: -.25, off: .9 }];
  const ropeMat = std('#e0475a', { roughness: .6 }); let rope = new THREE.Mesh(new THREE.BufferGeometry(), ropeMat); rope.castShadow = true; rope.frustumCulled = false; J.add(rope);
  // 繩子：兩端在兩個甩繩人的掌心；中間繞著兩手連線轉，最低點剛好掃過地面（往前甩：從頭上往前、往下、從腳下往後）
  function setRope(RA, RB, ph) { const pts = [], Ry = Math.min(RA.y, RB.y) - .04;
    for (let i = 0; i <= 24; i++) { const u = i / 24, s = Ry * Math.pow(Math.sin(Math.PI * u), .6); pts.push(RA.clone().lerp(RB, u).add(V(0, -Math.cos(ph) * s, -Math.sin(ph) * s))); }
    rope.geometry.dispose(); rope.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .018, 6); }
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
  const mo = await loadCast(Vn, 'MOT', ['idle', 'walk']);
  // 三個人從市場裡面走出來（walk，前進速度＝步幅速度），87.0 停下來 / the three walk out of the market and stop at 87.0
  const WSTOP = 87.0, MK = [{ id: 'g', ch: gt, x: -.8, z: .16, ry: .16, off: .3, top: 1.86 }, { id: 'm', ch: mt, x: 0, z: .1, ry: 0, off: 0, top: 1.8 }, { id: 'mo', ch: mo, x: 1.0, z: -.08, ry: -.14, off: .55, top: 1.96 }];
  for (const P of MK) P.v = walkSpeed(P.ch);
  // 行李箱（程式畫）：直立的四輪箱，拉桿拉起來；媽媽左手握著拉桿上的握把 / an upright spinner suitcase; mum's left hand on its handle
  const suit = new THREE.Group(); Vn.add(suit); const SUIT = { x: .34, z: .04, grip: .84 };
  { const pk = std('#e58aa0', { roughness: .55 }), dk = std('#3a3040', { roughness: .5 }), mt2 = std('#b9bcc6', { metalness: .6, roughness: .35 });
    suit.add(box(.36, .5, .22, pk, 0, .31, 0), box(.37, .04, .23, std('#c96a84'), 0, .31, 0)); for (let i = -1; i <= 1; i += 2) suit.add(box(.012, .46, .225, std('#d97893'), i * .09, .31, 0));
    suit.userData.wheels = []; for (const [x, z] of [[-.14, -.08], [.14, -.08], [-.14, .08], [.14, .08]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .025, 14), dk); w.rotation.z = Math.PI / 2; w.position.set(x, .03, z); suit.add(w); suit.userData.wheels.push(w); }
    for (const z of [-.06, .06]) suit.add(box(.016, SUIT.grip - .56, .016, mt2, 0, (SUIT.grip + .56) / 2, z));
    suit.add(box(.034, .03, .16, dk, 0, SUIT.grip, 0)); }
  const vNet = lightNet(Vn, { size: .22, width: .007 }); vNet.point('m', V(0, 1.78, .1), '#ffd27a'); vNet.point('g', V(-.78, 1.82, 0), '#ffb070'); vNet.point('mo', V(1.02, 1.93, -.1)); vNet.point('sky', V(-7, 9, -14));
  // 手機（拿在手上的那支：螢幕在 +z，用 lookAt 讓螢幕朝她的臉）/ the hand-held phone: screen on +z, aimed at her face with lookAt
  const mkPhone = () => { const g = new THREE.Group(); g.add(box(.075, .15, .011, std('#2a2a33', { roughness: .4 }), 0, 0, 0)); const s = new THREE.Mesh(new THREE.PlaneGeometry(.066, .138), new THREE.MeshBasicMaterial({ color: '#cfe6ff' })); s.position.z = .0058; g.add(s); g.userData.scr = s; return g; };
  const vPhone = mkPhone(); Vn.add(vPhone);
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
  const tt = await loadCast(K, 'TT', ['idle', 'wave']);
  // 第 5 天：Mandy 站中間（右手揮、左手提禮物袋），同學和老師圍成半圈、身體轉向她；每個人一種動作 / day 5: everyone gathers round Mandy, each with their own motion
  const kids = [['m', mt, .32, -2.8, 1.45], ['a', at, -.42, -3.25, 1.45], ['k', kt, -1.0, -2.95, 1.45], ['c2', c2, -1.5, -2.55, 1.45], ['l', lt, 1.08, -3.25, 1.45], ['c1', c1, 1.55, -2.85, 1.47], ['t', tt, 2.65, -3.2, 1.62]];
  const kNet = lightNet(K, { size: .17, width: .005 });
  for (const [id, , x, z, h] of kids) { kNet.point(id, V(x, h + .2, z), id === 'm' ? '#ffd27a' : '#ffe08a'); if (id !== 'm') kNet.line('m', id); }
  kNet.point('gma', V(-9, 4.5, -3.5), '#ffb070'); kNet.line('m', 'gma');
  // 禮物袋（程式畫）：提把的頂端就在 Mandy 左手掌心 / the gift bag: the top of its handle sits in Mandy's left palm
  const bag = new THREE.Group(); K.add(bag);
  { const red = std('#d9483a', { roughness: .7 }); bag.add(box(.2, .2, .09, red, 0, -.17, 0), box(.2, .035, .092, std('#f2c230'), 0, -.17, 0), box(.035, .2, .092, std('#f2c230'), 0, -.17, 0));
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.05, .007, 6, 20, Math.PI), std('#f2c230')); hd.position.set(0, -.067, 0); bag.add(hd); }
  // 教室調亮（v1 這一鏡太暗）：天花板不擋太陽、半球光加強、鏡頭旁補光（s03r 的 day()）/ brighter room, as in s03r
  const kCeil = cls.group.children[1]; kCeil.castShadow = false; cls.sun.intensity = 2.6; cls.hemi.intensity = 1.6; cls.hemi.color.set('#fff8ec'); cls.hemi.groundColor.set('#c8b08e');
  const kFill = new THREE.PointLight('#fff6e8', 1.4, 9, 1.6); K.add(kFill);
  // 杯子（熱牛奶）、躺著看的手機 / the mug of warm milk and the phone she looks at in bed
  const cup = new THREE.Group(); G.add(cup);
  { const cm = std('#f4efe6', { roughness: .45 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(.04, .036, .095, 20), cm); body.castShadow = true; cup.add(body);
    const milk = new THREE.Mesh(new THREE.CircleGeometry(.036, 20), std('#fffaf0', { emissive: '#3a3020' })); milk.rotation.x = -Math.PI / 2; milk.position.y = .04; cup.add(milk);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.024, .006, 6, 14), cm); hd.position.set(.045, 0, 0); cup.add(hd); }
  const gPhone = mkPhone(); G.add(gPhone);

  const post = makePost(renderer, G, gCam);
  const fillG = (k, col = '#dfe6ff', d = 4) => { gL.fill.position.copy(gCam.position).add(V(0, .2, 0)); gL.fill.intensity = k; gL.fill.distance = d; gL.fill.color.set(col); };
  const keys = []; let mode = '', bub = null, msg = null, flash = 0;
  const scr = (p, cam) => { cam.updateMatrixWorld(true); const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };

  // ── 骨架人物共用 / shared helpers for the rigged cast ──
  const ALL = [mp, gt, mt, kt, at, lt, c1, c2, mo, tt], SEED = new Map(ALL.map((c, i) => [c, 1 + i * 1.37]));
  function put(ch, scene, x, y, z, ry) { if (ch.obj.parent !== scene) scene.add(ch.obj); ch.obj.visible = true; ch.obj.position.set(x, y, z); ch.obj.rotation.set(0, ry, 0); }
  const toW = (ch, x, y, z) => rotY(V(x, y, z), ch.obj.rotation.y).add(ch.obj.position);   // 人物自己的座標 → 世界 / character frame → world
  const dirW = (ch, x, y, z) => rotY(V(x, y, z), ch.obj.rotation.y).normalize();
  // 臉：mood＝'happy'|'sad'|'base'|'closed'；line＝要對嘴的那一句（句子開始秒），唱到那句才張嘴 / face: mood plus lip-sync for one lyric line
  const cueOf = line => SONG.cues.find(c => c[0] === line);
  function faceOf(ch, st, mood = 'happy', line = null, blinkNow = null) {
    const blink = blinkNow ?? ch.blinkAt(st, SEED.get(ch)), eyes = mood === 'closed' || blink ? 'blink' : mood, c = line != null ? cueOf(line) : null;
    if (c && st >= c[0] - .05 && st <= c[1] + .1) ch.face.set(eyes, mouthAt(SONG.cues, st, [line]));
    else ch.face.set(eyes, mood === 'happy' ? 'happy' : mood === 'sad' ? 'sad' : 'base'); }
  // 手機黏在掌心：螢幕朝手背的反方向（掌心托著手機背面），長邊沿著手指 / the phone sits in the palm, screen facing away from the palm
  const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
  function holdPhone(ph, ch, side) { const Hd = ch.bones[side + 'Hand'], R = ch.handRest[side]; Hd.getWorldQuaternion(_q);
    const f = R.f.clone().applyQuaternion(_q), n = R.n.clone().applyQuaternion(_q), z = n.clone().negate(), x = f.clone().cross(z).normalize(), y = z.clone().cross(x);
    ph.quaternion.setFromRotationMatrix(_m.makeBasis(x, y, z)); ph.position.copy(palmPos(ch, side)).addScaledVector(n, .013).addScaledVector(f, .02); ph.visible = true; }

  function roomBase(st) {
    post.set({ scene: G, camera: gCam }); pillow.position.z = -1.47; phone.visible = false; gPhone.visible = false; cup.visible = false; phoneL.intensity = 0; lampL.intensity = .5; lampShade.material.emissiveIntensity = .8;
    netP.left.visible = false; netP.front.visible = true; netP.top.visible = true; netP.right.visible = true; clkMat.forEach(m => m.color.set('#8f9cc4')); gL.key.intensity = 1.3; gL.hemi.intensity = .7;
    farDots.forEach((s, i) => { s.material.opacity = .7 + .3 * Math.sin(st * 2.3 + i * 1.7); });
  }
  // 躺在蚊帳裡（lie 呼吸）；hold＝0–1 左手舉起手機看；phoneOn＝手機在手上 / lying in the net; hold = how far the left hand lifts the phone
  function lieM(st, mood, line = null, hold = 0, blinkNow = null, look = null, phoneOn = false) {
    put(mp, G, LIE.pos.x, LIE.pos.y, LIE.pos.z, LIE.ry); const replay = () => mp.play('lie', st); replay(); blanket.drape('MPT-lie', null, LIEZ0); setM(V(BED.x, 1.3, -1.45));
    if (hold > 0) { const ch = bw(mp, 'Spine2'), hd = bw(mp, 'Head'), bob = .012 * Math.sin(st * 2.1);
      const at = ch.clone().add(V(.17, 0, .02)).lerp(hd, .2).setY(ch.y + .2 + bob);   // 左手舉在胸口左上方（離開鏡頭看臉的那條線，不擋臉）/ held up on her left, off the camera's line to her face
      reach(mp, [{ side: 'Left', at, n: V(-.3, 1, 0).normalize(), f: V(-.1, .1, -1).normalize(), pole: V(1, -.3, .3), k: hold }], replay); }
    if (phoneOn) { holdPhone(gPhone, mp, 'Left'); gPhone.userData.scr.material.color.set(hold > .3 ? '#9fc4f0' : '#20242e'); phoneL.position.copy(gPhone.position).add(V(0, -.08, 0)); phoneL.intensity = .06 * hold; phoneL.distance = .6; }
    // 臉轉向 look（鏡頭或手機），不然 lie 的頭歪向一邊、只看得到側臉 / turn the face toward the camera or the phone
    const hd = bw(mp, 'Head'), tgt = look || (hold > 0 ? gPhone.position : V(-1.5, 1.58, 2.6)); turnHead(mp, tgt.clone().sub(hd).normalize().lerp(V(0, 1, 0), look ? 0 : hold > 0 ? .45 : .35), .9);
    faceOf(mp, st, mood, line, blinkNow);
  }
  // #18 坐在床邊；外婆遞牛奶、摸頭 / #18: sitting on the bed edge; grandma hands over the milk and pats her head
  const GFWD = V(Math.sin(GRY), 0, Math.cos(GRY)), G2M = CUP1.clone().sub(GP.clone().add(rotY(GR_SH, GRY))).setY(0).normalize();
  // 摸頭的手放在頭頂「靠外婆這一側」（往回 PAT_IN 公尺、順著頭形低 PAT_Y），手臂才不會橫過 Mandy 的頭
  const PAT_IN = +(new URLSearchParams(location.search).get('patin') || .06), PAT_Y = +(new URLSearchParams(location.search).get('paty') || .035), PAT_FT = +(new URLSearchParams(location.search).get('patft') || .7);   // PAT_FT：手指往上翹（順著圓的頭頂）
  function milkScene(st) {
    // 遞杯子時兩個人都往前傾一點（脊椎轉），手才夠得到（Q 版手短）/ both lean in a little while passing the mug (short cartoon arms)
    const lean = Math.min(ease(prog(st, 81.6, 82.05)), 1 - ease(prog(st, 82.3, 82.75)));
    const gAx = V(0, 1, 0).cross(G2M).normalize(), gPlay = () => { gt.play('idle', st + 1.1); if (lean > 0) rotBone(gt.bones.Spine, new THREE.Quaternion().setFromAxisAngle(gAx, .16 * lean)); };
    const mPlay = () => { placeSit(st - 81.2 + 2.0); if (lean > 0) rotBone(mp.bones.Spine, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), .14 * lean)); };
    mPlay(); mp.obj.visible = true; put(gt, G, GP.x, 0, GP.z, GRY); gPlay();
    // 杯子的路線：外婆手上 → 交接點 → Mandy 胸前 / the mug: grandma's hand → the hand-over point → Mandy's chest
    const CUP0 = GP.clone().add(rotY(V(-.12, .86, .23), GRY)), k1 = ease(prog(st, 81.7, 82.15)), k2 = ease(prog(st, 82.35, 82.8));
    const C = CUP0.clone().lerp(CUP1, k1).lerp(CUP2, k2).add(V(0, .006 * Math.sin(st * 2.4), 0)); cup.visible = true; cup.position.copy(C); cup.rotation.set(0, Math.PI, 0);
    // 外婆：右手掌托著杯底（82.35 起放開），左手 82.45 起伸過去摸頭、輕輕拍 / grandma: right palm under the mug until 82.35; left hand pats the hair from 82.45
    const kR = 1 - ease(prog(st, 82.3, 82.65)), kL = ease(prog(st, 82.45, 82.95)), pat = Math.max(0, Math.sin(Math.PI * 2 * 1.6 * (st - 82.95)));
    const ht = hairTop(), GLW = bw(gt, 'LeftArm'), toM = ht.clone().sub(GLW).setY(0).normalize(), gLeft = dirW(gt, 1, 0, 0);
    reach(gt, [{ side: 'Right', at: C.clone().add(V(0, -.057, 0)), n: V(0, 1, 0), f: G2M, pole: dirW(gt, -.6, -1, -.4), k: kR },
               { side: 'Left', at: ht.clone().add(V(0, PAT_Y + .014 * pat, 0)).addScaledVector(toM, -PAT_IN + .012 * Math.sin(Math.PI * 2 * .8 * (st - 82.95))), n: V(0, -1, 0).addScaledVector(toM, PAT_FT).normalize(), f: toM.clone().add(V(0, PAT_FT, 0)).normalize(), pole: gLeft.clone().add(V(0, -1, 0)).addScaledVector(GFWD, -.3), k: kL }], gPlay);
    faceOf(gt, st, 'happy');
    // Mandy：雙手從 81.7 伸出去，握住杯子兩側 / Mandy: both hands reach out at 81.7 and hold the mug's sides
    const kM = ease(prog(st, 81.65, 82.1)), mf = V(-1, .35, 0).normalize();
    reach(mp, [{ side: 'Right', at: C.clone().add(V(0, .025, -.052)), n: V(0, 0, 1), f: mf, pole: V(.2, -1, -.7), k: kM },
               { side: 'Left', at: C.clone().add(V(0, 0, .052)), n: V(0, 0, -1), f: mf, pole: V(.2, -1, .7), k: kM }], mPlay);
    // 難過 → 83.0 被摸頭時眨一下眼 → 開心；第 18 句對嘴 / sad, a blink at 83.0, then happy; lip-sync line 18
    faceOf(mp, st, st < 83.0 ? 'sad' : 'happy', 82.5, st >= 82.93 && st < 83.07 ? true : null);
    return ht;
  }

  // ── 跳繩回憶（J 場景）/ the jump-rope memory ──
  function poseJ(st) {
    const ph = 2 * Math.PI * (st - B0) / JUMP.P, ends = [];
    for (const T of TURN) { put(T.ch, J, T.x, 0, T.z, T.ry); T.ch.play('idle', st + T.x);
      const w = T.hc.clone().add(V(0, -Math.cos(ph) * .075, -Math.sin(ph) * .075)); armIK(T.ch, T.side, w, T.pole);   // 手腕沿著小圓圈轉，和繩子同一個相位 / the wrist circles in phase with the rope
      orientHand(T.ch, T.side, V(T.s, -.25, .2).normalize(), V(0, -Math.cos(ph + .6), -Math.sin(ph + .6)).add(V(0, 0, .4)).normalize(), .8); faceOf(T.ch, st, 'happy'); ends.push(palmPos(T.ch, T.side)); }
    for (const P of JUMPERS) { put(P.ch, J, P.x, 0, P.z, P.ry); P.ch.play('jump', JUMP.peak + frac((st - B0) / JUMP.P) * JUMP.jd + P.off); faceOf(P.ch, st, 'happy'); }
    for (const P of CHEER) { put(P.ch, J, P.x, 0, P.z, P.ry); P.ch.play('cheer', st + P.off); faceOf(P.ch, st, 'happy'); }
    setRope(ends[0], ends[1], ph);
  }

  function frame(t, st) {
    keys.length = 0; mode = ''; bub = null; msg = null; flash = 0; ALL.forEach(c => c.obj.visible = false); vPhone.visible = false;
    if (st < 72.4) keys.push('mind'); else if (st < 75.4) keys.push('wide awake'); else if (st < 76.88) keys.push('feel'); else if (st < 82.4) keys.push('one last time'); else if (st < 85.2) keys.push('pain');
    post.set({ sat: 1, tint: '#ffffff', vig: .35, fade: 0, fadeCol: '#fff2d8', t: st, aperture: .0015, maxblur: .006, bloom: .6, threshold: .8, radius: .5 });

    if (st < 70.3) {   // ── #15a 飛機小窗外的雲 / clouds outside the plane window
      mode = 'plane'; post.set({ scene: P, camera: pCam });
      pClouds.position.x = -(st - S0) * 7; pClouds2.position.x = -(st - S0) * 3; wingLamp.material.opacity = .3 + .7 * beat(st); wingLamp.scale.setScalar(1.3);
      camAt(pCam, [[68.5, [0, 0, 0], [-1.2, -.9, -10], 42, 'cut'], [70.3, [0, 0, 0], [-1.2, -.8, -10], 41]], st);
      post.set({ focus: 60, aperture: .0002, maxblur: .002, bloom: .5, threshold: .85, fade: clamp(1 - (st - S0) / .35), fadeCol: '#0a0d1e' });
    } else if (st < 72.4) {   // ── #15b 外婆家的夜晚：蚊帳裡半睡半醒，眼皮越閉越久（遠景、不對嘴）/ half asleep: the blinks get longer and longer
      roomBase(st); const k = prog(st, 71.0, 71.85), closed = st > 71.85 || (st > 71.0 && frac((st - 71.0) / .42) > .75 - .5 * k);
      lieM(st, 'sad', null, 0, closed ? true : st > 71.0 ? false : null); thin.update(st, { m: 70.5, far: 0 }, { 'm-far': [70.7, 71.7] }); bright.update(st, {}, {});
      camAt(gCam, [[70.3, [-1.55, 1.6, 2.75], [-.55, 1.02, -1.2], 40, 'cut'], [72.4, [-1.45, 1.55, 2.45], [-.5, 1.0, -1.2], 39]], st);
      fillG(1.1, '#cfd8ff', 8); gL.hemi.intensity = 1.0; post.set({ focus: gCam.position.distanceTo(HEADL), aperture: .0008, maxblur: .004 });
    } else if (st < 73.7) {   // ── #16a 蚊帳裡俯拍：閉著眼 → 72.5 啪地睜開，睡不著（對嘴）/ from above: eyes snap open, wide awake (lip-sync)
      roomBase(st); lieM(st, st < 72.48 ? 'closed' : 'base', 72.5, 0, st < 72.48 ? true : st < 73.4 ? false : null, V(BED.x - .28, 1.63, -.77)); thin.update(st, {}, {}); bright.update(st, {}, {}); netP.top.visible = false;
      camAt(gCam, [[72.4, [BED.x - .3, 1.7, -.72], [BED.x - .02, .55, -1.3], 34, 'cut'], [73.7, [BED.x - .26, 1.56, -.82], [BED.x - .02, .56, -1.34], 32]], st);
      fillG(1.5, '#dfe6ff', 4); post.set({ focus: gCam.position.distanceTo(HEADL), aperture: .0016 });
    } else if (st < 75.4) {   // ── #16b 牆上兩個鐘：Vietnam 1:00、Taiwan 2:00 / the two clocks: Vietnam is one hour behind
      roomBase(st); lieM(st, 'base'); thin.update(st, {}, {}); bright.update(st, {}, {}); clkV.draw(st); clkT.draw(st); clkMat.forEach(m => m.color.set('#e4e9ff'));
      camAt(gCam, [[73.7, [-.6, 1.58, 1.05], [-.6, 1.56, -1.985], 30, 'cut'], [75.4, [-.6, 1.58, .85], [-.6, 1.56, -1.985], 30]], st);
      fillG(.9, '#dfe6ff', 4); post.set({ focus: gCam.position.distanceTo(V(-.26, 1.7, -1.985)), aperture: .001, bloom: .3, threshold: .92 });
    } else if (st < 81.2) {   // ── #17 躺著舉手機看照片 → 回憶泡泡：下課跳繩（對嘴）/ looking at photos on her phone → the jump-rope memory (lip-sync)
      // 先渲染回憶場景，存到泡泡用的畫布 / render the memory first and keep it for the bubble
      poseJ(st);
      jCam.clearViewOffset(); jCam.updateProjectionMatrix(); post.set({ scene: J, camera: jCam, sat: 1.1, tint: '#fff8ea', bloom: .3, threshold: .9, focus: 6.6, aperture: .0002, maxblur: .002, vig: 0 }); post.render();
      sctx.drawImage(renderer.domElement, 420, 0, 1080, 1080, 0, 0, 640, 640);
      roomBase(st); const hold = 1 - ease(prog(st, 77.0, 77.7)); lieM(st, 'sad', 75.5, hold, null, hold > .5 ? null : V(BED.x - .7, 1.75, -.15), true);   // 先舉手機看照片，77.0 放到胸口、臉轉向鏡頭 / looks at photos, then rests the phone on her chest and faces us thin.update(st, { m: 0, far: 0 }, { 'm-far': [0, .1] }); bright.update(st, {}, {}); netP.front.visible = false; netP.top.visible = false;
      camAt(gCam, [[75.4, [BED.x - .8, 1.72, -.12], [BED.x + .1, .72, -1.28], 38, 'cut'], [81.2, [BED.x - .72, 1.66, -.25], [BED.x + .1, .72, -1.28], 36]], st);   // 從房間那側（蚊帳掀開的一面）看她的臉 / from the open side of the net, so her face shows
      fillG(1.3, '#dfe6ff', 5); post.set({ sat: 1, tint: '#ffffff', vig: .35, bloom: .6, threshold: .8, focus: gCam.position.distanceTo(HEADL), aperture: .0012, maxblur: .006 });
      const hp = scr(V(BED.x + .12, 1.2, -1.5), gCam); bub = { cx: 1030, cy: 440, hx: hp[0], hy: hp[1], k: clamp((st - 75.55) / .5), out: clamp((81.2 - st) / .3) };
    } else if (st < 85.2) {   // ── #18 坐到床邊，外婆遞熱牛奶、摸摸頭；手機亮了；線變亮，外婆連上（7）/ grandma's warm milk and a pat on the head; the phone lights up
      roomBase(st); netP.front.visible = false; netP.right.visible = false; lampL.intensity = 1.0; lampShade.material.emissiveIntensity = .45; gL.hemi.intensity = .85;
      blanket.drape('flat', null, -.45); const ht = milkScene(st), HM = ht.clone().add(V(0, .3, 0)); setM(HM);
      const on = st >= 82.7; phone.visible = true; phone.position.set(BED.x - .25, .462, -.42); phone.rotation.y = .4; phone.userData.scr.material.color.set(on ? '#7fa6d8' : '#20242e');
      phoneL.position.set(BED.x - .25, .6, -.42); phoneL.distance = .9; phoneL.intensity = on ? .12 * clamp((st - 82.7) / .3) : 0;
      thin.update(st, { m: 0, far: 0 }, { 'm-far': [0, .1] }); bright.update(st, { m: 83.2, far: 83.2, g: 84.0 }, { 'far-m': [83.2, 84.0], 'g-m': [84.1, 84.7] });
      camAt(gCam, [[81.2, [-1.5, 1.3, .1], [.02, .98, -1.2], 40, 'cut'], [85.2, [-1.36, 1.27, -.02], [.02, .99, -1.2], 38]], st);
      fillG(2.1, '#ffe9d0', 6); post.set({ focus: gCam.position.distanceTo(ht), aperture: .0013, tint: '#fff6ea', fade: clamp((st - 84.95) / .25) });
      if (on) { const pp = scr(phone.position, gCam); msg = { x: pp[0], y: pp[1], k: clamp((st - 82.85) / .35), out: clamp((85.1 - st) / .2) }; }
    } else if (st < CLS) {   // ── 間奏 2a：越南的白天，市場：三個人走出來、揮手、自拍（SNAP）傳給同學 / the market: they walk out, wave, and take a selfie for the classmates
      mode = 'market'; post.set({ scene: Vn, camera: vCam }); const b = beat(st), snap = st >= SNAP;
      for (const P of MK) { const tw = Math.min(st, WSTOP) - WSTOP, k = clamp((st - WSTOP) / .35), d = V(Math.sin(P.ry), 0, Math.cos(P.ry)), p = V(P.x, 0, P.z).addScaledVector(d, P.v * tw);
        put(P.ch, Vn, p.x, 0, p.z, P.ry); P.p = p; P.k = k;
        const wv = P.id === 'm' ? Math.min(ease(prog(st, 87.35, 87.65)), 1 - ease(prog(st, 88.0, 88.3))) : 0;
        P.play = () => (k < 1 ? P.ch.play('walk', st - 85.2 + P.off, { mix: k > 0 ? { name: 'idle', t: st + P.off, w: ease(k) } : null })
          : P.ch.play('idle', st + P.off, { mix: wv > 0 ? { name: 'wave', t: st - 87.35, w: wv } : null })); P.play();
        vNet.pts[P.id].p.set(p.x, P.top, p.z); }
      // 媽媽左手握行李箱拉桿（走路時箱子跟著滾）/ mum's left hand on the suitcase handle; it rolls along with her
      { const M0 = MK[2], ry = M0.ry; suit.position.copy(toW(mo, SUIT.x, 0, SUIT.z)); suit.rotation.set(0, ry, 0); suit.userData.wheels.forEach(w => w.rotation.x = M0.p.z / .03);
        const grip = toW(mo, SUIT.x - .025, SUIT.grip + .02, SUIT.z), replay = M0.play;
        reach(mo, [{ side: 'Left', at: grip, n: V(0, -1, 0), f: dirW(mo, 1, -.2, .15), pole: dirW(mo, .6, -1, -.3), k: 1 }], replay); }
      // Mandy 左手拿手機；88.25 起舉到左前上方自拍 / Mandy's phone in her left hand, raised for a selfie from 88.25
      { const kS = ease(prog(st, 88.2, 88.65)), replay = MK[1].play;
        if (kS > 0) reach(mt, [{ side: 'Left', at: toW(mt, .2, 1.3 + .01 * Math.sin(st * 3), .27), n: dirW(mt, -.15, 0, 1), f: dirW(mt, -.15, 1, 0), pole: dirW(mt, .8, -.6, -.2), k: kS }], replay);
        holdPhone(vPhone, mt, 'Left'); vPhone.userData.scr.material.color.set('#cfe6ff'); }
      MK.forEach(P => faceOf(P.ch, st, 'happy'));
      ['m', 'g', 'mo'].forEach(id => vNet.pts[id].base = .22 * (1 + .35 * b));
      vNet.update(st, { m: 85.6, g: 86.1, mo: 86.6, sky: 89.3 }, { 'm-g': [86.1, 86.7], 'm-mo': [86.6, 87.2], 'm-sky': [89.3, 90.2] });
      Object.values(vNet.lines).forEach(L => { if (L.m.visible) L.m.material.opacity = .55 + .45 * b; });
      if (!snap) camAt(vCam, [[85.2, [.5, 1.7, 7.6], [.1, 1.25, 0], 36, 'cut'], [SNAP, [.3, 1.5, 5.6], [.1, 1.08, 0], 34]], st);
      else camAt(vCam, [[SNAP, [.15, 1.32, 4.1], [.1, 1.08, 0], 34, 'cut'], [CLS, [.15, 1.3, 3.9], [.1, 1.08, 0], 34]], st);
      post.set({ focus: vCam.position.distanceTo(V(0, 1.1, 0)), aperture: .0009, maxblur: .005, bloom: .32, threshold: .92, sat: 1.08, tint: '#fff4e2', vig: .25, fade: clamp(1 - (st - 85.2) / .3) });
      // 拍照閃光：弱一點、短一點（v1 是 0.35 秒近全白）/ a softer, shorter flash than v1
      post.render(); if (snap) { shctx.drawImage(renderer.domElement, 240, 0, 1440, 1080, 0, 0, 480, 360); flash = .32 * Math.pow(clamp(1 - (st - SNAP) / .22), 2); msg = { k: clamp((st - SNAP - .4) / .35), st }; } return;
    } else {   // ── 間奏 2b：第 5 天回到教室，提著禮物袋；大家圍著她 / day 5: back in class with a gift bag
      mode = 'class'; post.set({ scene: K, camera: kCam }); const b = beat(st), tl = st - CLS;
      for (const [id, ch, x, z] of kids) { const ry = id === 'm' ? yawTo(x, z, KC.x, KC.z) : Math.atan2(KC.x - x + (.32 - x) * .9, KC.z - z); put(ch, K, x, 0, z, ry);
        if (id === 'm') { const wv = Math.min(ease(prog(tl, .25, .6)), 1 - ease(prog(tl, 2.5, 2.9))), replay = () => mt.play('idle', st, { mix: wv > 0 ? { name: 'wave', t: tl - .25, w: wv } : null }); replay();
          // 左手提禮物袋，手稍微往前，讓大家看到 / the left hand holds the gift bag a little forward
          reach(mt, [{ side: 'Left', at: toW(mt, .2, .62, .13), n: dirW(mt, -1, 0, .1), f: dirW(mt, 0, -.6, 1), pole: dirW(mt, .6, -1, -.4), k: 1 }], replay);
          bag.position.copy(palmPos(mt, 'Left')); bag.rotation.set(0, ry, 0); }
        else if (id === 'a') { const tj = tl - .55, w = tj > 0 && tj < JUMP.jd ? Math.min(1, tj / .25, (JUMP.jd - tj) / .3) : 0; at.play('idle', st + .4, { mix: w > 0 ? { name: 'jump', t: tj, w: ease(w) } : null }); }
        else if (id === 'k') kt.play('wave', tl + .3);
        else if (id === 'l') lt.play('wave', tl + .75);
        else if (id === 'c1') c1.play('cheer', tl + .2);
        else if (id === 'c2') c2.play('cheer', tl + .9);
        else tt.play('idle', st + 2.3);   // 老師站在後面微笑（不揮手，免得手和 C1 的手疊在一起）/ the teacher just smiles
        faceOf(ch, st, 'happy'); }
      Object.entries(kNet.pts).forEach(([id, p]) => p.base = (id === 'gma' ? .5 : .17) * (1 + .35 * b));
      const on = {}, grow = {}; kids.forEach(([id], i) => { on[id] = CLS + .1 + i * .12; if (id !== 'm') grow['m-' + id] = [CLS + .4 + i * .12, CLS + 1.0 + i * .12]; }); on.gma = CLS + 1.4; grow['m-gma'] = [CLS + 1.4, CLS + 2.2];
      kNet.update(st, on, grow); Object.values(kNet.lines).forEach(L => { if (L.m.visible) L.m.material.opacity = .5 + .5 * b; });
      camAt(kCam, [[CLS, [KC.x, KC.y, KC.z], [.3, .95, -3.1], 47, 'cut'], [94.5, [KC.x, KC.y - .02, KC.z - .15], [.3, .95, -3.1], 46.5]], st);
      kFill.position.copy(kCam.position).add(V(0, .3, 0));
      post.set({ focus: kCam.position.distanceTo(V(.3, 1.1, -3.0)), aperture: .0009, maxblur: .004, bloom: .32, threshold: .92, sat: 1.06, tint: '#fffaf2', vig: .2 });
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
      const k = bub.k, a = Math.min(1, k * 1.6) * bub.out, cx = bub.cx, cy = bub.cy, R = 292 * (k < 1 ? .5 + .5 * Math.sin(k * Math.PI / 2) * (1 + .12 * Math.sin(k * Math.PI)) : 1 + .008 * Math.sin(st * 2.2));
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
      c.save(); c.globalAlpha = msg.out; const x = 1330, y = 560;
      chat(c, x, y, 430, 180, msg.k, 'Angela & Kai', '#e8743a', (c, bw) => { c.fillStyle = '#3a2a3a'; c.font = '800 42px "Comic Relief",sans-serif'; c.fillText('We miss you,', 28, 88); c.fillText('Mandy!', 28, 138); heart(c, bw - 86, 134, 58 * (1 + .07 * Math.sin(st * 7)), '#e0475a'); }, 'l'); c.restore();
    }
    if (mode === 'market' && msg) {   // 間奏：拍照 → 傳給同學 → 同學回訊息 / snap → send → replies
      // 觀景窗四角 / viewfinder corners
      const vk = clamp((st - SNAP) / .2) * clamp((SNAP + .9 - st) / .3); if (vk > 0) { c.save(); c.globalAlpha = vk; c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; const L = 70; for (const [x, y, sx, sy] of [[470, 150, 1, 1], [1450, 150, -1, 1], [470, 800, 1, -1], [1450, 800, -1, -1]]) { c.beginPath(); c.moveTo(x + sx * L, y); c.lineTo(x, y); c.lineTo(x, y + sy * L); c.stroke(); } c.restore(); }
      chat(c, 36, 250, 400, 410, msg.k, 'Mandy', '#d9a21a', (c, bw) => { c.fillStyle = '#eee'; c.fillRect(28, 62, bw - 56, 266); c.drawImage(shot, 32, 66, bw - 64, 258); c.fillStyle = '#3a2a3a'; c.font = '800 34px "Comic Relief",sans-serif'; c.fillText('Hello from Vietnam!', 28, 368); }, 'r');
      chat(c, 1560, 140, 300, 130, clamp((st - SNAP - 1.3) / .3), 'Kai', '#3a7ad8', c => { c.fillStyle = '#3a2a3a'; c.font = '800 42px "Comic Relief",sans-serif'; c.fillText('Wow!', 28, 88); heart(c, 220, 84, 46, '#e0475a'); }, 'l');
      chat(c, 1510, 700, 380, 130, clamp((st - SNAP - 1.7) / .3), 'Angela', '#e8743a', c => { c.fillStyle = '#3a2a3a'; c.font = '800 42px "Comic Relief",sans-serif'; c.fillText('See you soon!', 28, 88); }, 'l');
      if (flash > 0) { c.fillStyle = `rgba(255,250,240,${flash})`; c.fillRect(0, 0, 1920, 1080); }
    }
    if (mode === 'market' && st < SNAP - .2) label(c, 'Vietnam', clamp((st - 85.5) / .4) * clamp((SNAP - .2 - st) / .3));
    if (mode === 'class') label(c, 'Day 5', clamp((st - CLS - .15) / .4) * clamp((94.3 - st) / .3));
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
