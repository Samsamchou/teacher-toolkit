// s03 — 間奏 1（電音）＋ Post-Chorus 1（全曲 46.5–68.5 s；本地秒 t＝全曲秒 − 46.5）情境 1 結尾：Kai 康復回學校（白天，明顯比夜晚亮）
//   46.5  校門口：Kai（K4）背書包到校門，C1、C2 在門口等他；光點一顆一顆亮（從暗 #0a0d1e 淡入）
//   48.64 教室裡同學一拍一個鏡頭：Angela（A5）→ Mandy（M1）→ Luke（L1）＋C2，頭上光點亮起來
//   #13 50.5（副歌第 5 次） → Kai 站在教室門口揮手（黑板：Welcome back, Kai!）→ 同學的臉 → 擊掌（K7 × Luke，跳起來手碰手）｜6 人連線
//   54.21 擊掌特寫（K7 × Mandy）→ 55.45 換角度連續擊掌 → 57.31 C1、C2 特寫 → 58.54 教室全景，光網跟著拍子閃
//   #14 60.3（副歌第 6 次） → 全組在黑板前排一排（C1 比 YA），老師的光點也亮（6＋老師）→ 62.25 鏡頭拉高，教室是一張亮亮的光網
//   64.5–68.5 繼續拉高；天色從白天變成傍晚、夜晚，光網還亮著（可以直接接下一段的夜晚）
// 拍子：原曲 97 BPM（一拍 0.6186 秒；#13 → #14 剛好 16 拍），拍點對在 50.5。
import { THREE, V, C, prog, ease, lerp, clamp, hash, makePost, makeChar, camAt, tree, W, H } from '../engine/world.js';
import { classroom, lightNet, box, glowTex } from './sets.js';

const S0 = 46.5, DUR = 22.0, M = '../../models/';
const BEAT = 60 / 97, B0 = 50.5, bt = n => B0 + n * BEAT;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const frac = x => x - Math.floor(x);
const beatPulse = st => Math.exp(-4 * frac((st - B0) / BEAT));   // 每一拍從 1 掉到 0 / 1 on the beat, decays
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function tex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// 手掌位置（模型自己的座標，角色站在原點、面向 +z）：mode 'top'＝最高的那隻手；'+x'／'-x'＝那一側舉起來的手
// Palm centre in the character's own frame, measured from the mesh vertices.
function palmOf(g, name, mode) {
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); const h = g.pose(name); g.updateWorldMatrix(true, true); const pts = [], v = V(0, 0, 0);
  h.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z); } });
  const sg = mode === '+x' ? 1 : -1, ok = i => mode === 'top' || sg * pts[i] > .24; let top = -1;
  for (let i = 0; i < pts.length; i += 3) if (ok(i) && pts[i + 1] > top) top = pts[i + 1];
  const c = V(0, 0, 0); let n = 0; for (let i = 0; i < pts.length; i += 3) if (ok(i) && pts[i + 1] > top - .11) { c.x += pts[i]; c.y += pts[i + 1]; c.z += pts[i + 2]; n++; }
  return c.multiplyScalar(1 / n);
}
const rotY = (p, a) => V(p.x * Math.cos(a) + p.z * Math.sin(a), p.y, -p.x * Math.sin(a) + p.z * Math.cos(a));

export async function setup({ renderer }) {
  // ════════ G. 校門口（早上）/ the school gate, morning ════════
  const G = new THREE.Scene(); G.background = C('#bfe4ff');
  { const gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), std('#8fc070', { roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; G.add(gr);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 60), std('#e6d9bf')); path.rotation.x = -Math.PI / 2; path.position.set(0, .01, -8); path.receiveShadow = true; G.add(path);
    const brick = std('#d9825e'), cap = std('#f3ead8');
    for (const x of [-2.9, 2.9]) { G.add(box(.6, 2.5, .6, brick, x, 1.25, -4), box(.76, .14, .76, cap, x, 2.57, -4)); G.add(box(9, 1.0, .3, brick, x + Math.sign(x) * 4.8, .5, -4), box(9.1, .1, .4, cap, x + Math.sign(x) * 4.8, 1.05, -4)); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .8), new THREE.MeshStandardMaterial({ roughness: .8, map: tex(920, 160, (c, w, h) => { c.fillStyle = '#2f6fb8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff4d8'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#fff4d8'; c.font = '800 96px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL', w / 2, h / 2 + 6); }) }));
    sign.position.set(0, 3.15, -3.84); G.add(sign); G.add(box(6.4, .9, .3, std('#2a5f9e'), 0, 3.15, -4));
    // 校舍：三層樓、一排排窗戶、中間大門 / the school building
    G.add(box(22, 8.4, 6, std('#f6e3bd'), 0, 4.2, -21), box(22.6, .5, 6.6, std('#c96a50'), 0, 8.65, -21), box(3.2, 3, .4, std('#b98a5e'), 0, 1.5, -17.9));
    const wm = new THREE.MeshStandardMaterial({ color: '#9fd0f0', roughness: .3 });
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { if (j === 0 && (i === 5 || i === 6)) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), wm); m.position.set(-9.35 + i * 1.7, 1.9 + j * 2.6, -17.98); G.add(m); }
    [[-6.5, -9, 6, 2], [6.8, -10, 6.5, 5], [-9.5, -1.5, 5.5, 8], [9.5, -.5, 6, 11], [-13, -12, 7, 13], [13, -13, 7, 17]].forEach(([x, z, hh, s]) => { const t = tree({ h: hh, r: 1.7, crown: s % 2 ? '#6fb055' : '#7fbf5f', seed: s }); t.position.set(x, 0, z); G.add(t); });
    const sun = new THREE.DirectionalLight('#fff3d6', 2.6); sun.position.set(7, 11, 9); sun.target.position.set(0, 0, -4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: .5, far: 50 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; G.add(sun, sun.target);
    G.add(new THREE.HemisphereLight('#eaf5ff', '#b9c79a', 1.5)); }
  const gCam = new THREE.PerspectiveCamera(36, 16 / 9, .05, 300);
  const gK = await makeChar(M, { K4: 'K4.glb' }, { default: 1.45 }); G.add(gK);
  const gC1 = await makeChar(M, { C1: 'C1.glb' }, { default: 1.5 }); G.add(gC1); const gC2 = await makeChar(M, { C2: 'C2.glb' }, { default: 1.45 }); G.add(gC2);
  gK.setPose('K4'); gK.position.set(1.0, 0, -.3); gK.rotation.y = Math.PI - .12;
  gC1.setPose('C1'); gC1.position.set(-1.25, 0, -3.0); gC1.rotation.y = face(-1.25, -3.0, 1.0, -.3); gC2.setPose('C2'); gC2.position.set(.55, 0, -3.5); gC2.rotation.y = face(.55, -3.5, 1.0, -.3);
  const gNet = lightNet(G, { size: .5, width: .008, color: '#ffd24a' });
  gNet.point('k', V(1.0, 1.85, -.3), '#7fc4ff'); gNet.point('c1', V(-1.25, 1.9, -3.0)); gNet.point('c2', V(.55, 1.85, -3.5)); gNet.line('k', 'c1'); gNet.line('k', 'c2'); gNet.line('c1', 'c2');

  // ════════ K. 教室（白天）/ the classroom by day ════════
  const K = new THREE.Scene(); K.background = C('#cfe8ff');
  const cls = classroom(K); const kCam = new THREE.PerspectiveCamera(40, 16 / 9, .05, 300);
  const ceil = cls.group.children[1]; ceil.castShadow = false;   // 天花板不擋太陽，教室才亮 / the ceiling must not shade the room
  const skyM = cls.group.children.find(o => o.isMesh && o.material.type === 'MeshBasicMaterial' && o.geometry.parameters.width === 30);
  { const yard = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), std('#9cc47c', { roughness: 1 })); yard.rotation.x = -Math.PI / 2; yard.position.y = -.06; yard.receiveShadow = true; K.add(yard); }
  // 黑板換成「Welcome back, Kai!」（貼在原黑板前面一點）/ a new board texture just in front of the old one
  { const bd = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.2), new THREE.MeshStandardMaterial({ roughness: .9, map: tex(1360, 480, (c, w, h) => {
      c.fillStyle = '#2f5a44'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(255,255,255,.95)'; c.font = '800 118px "Comic Relief",sans-serif'; c.fillText('Welcome back, Kai!', w / 2, 118);
      const cols = ['#ffe07a', '#ff9aa8', '#9fd8ff', '#b8f0a0', '#ffc48a'];
      for (let i = 0; i < 9; i++) { const x = 110 + i * 142, y = 250 + (i % 2) * 34; c.fillStyle = cols[i % 5]; c.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, r = j % 2 ? 15 : 36; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); }
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (let x = 60; x <= w - 60; x += 20) c.lineTo(x, 196 + Math.sin(x * .05) * 6); c.stroke();
      [[150, 400, '#ff9aa8'], [w - 150, 400, '#ff9aa8'], [w / 2, 400, '#ffe07a']].forEach(([hx, hy, col]) => { const s = 60; c.fillStyle = col; c.beginPath(); c.moveTo(hx, hy + s * .3); c.bezierCurveTo(hx - s * .6, hy - s * .2, hx - s * .4, hy - s * .75, hx, hy - s * .38); c.bezierCurveTo(hx + s * .4, hy - s * .75, hx + s * .6, hy - s * .2, hx, hy + s * .3); c.fill(); });
    }) })); bd.position.set(.3, 1.65, -4.415); K.add(bd); }
  // 教室的門（右牆，開著；外面走廊很亮）/ the open classroom door on the right wall
  const DZ = -3.1, hallM = new THREE.MeshBasicMaterial({ color: '#e4f1ff' }); { const fr = std('#7a5a40'); K.add(box(.06, 2.2, .1, fr, 4.42, 1.1, DZ - .55), box(.06, 2.2, .1, fr, 4.42, 1.1, DZ + .55), box(.06, .1, 1.2, fr, 4.42, 2.2, DZ));
    const hall = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.15), hallM); hall.rotation.y = -Math.PI / 2; hall.position.set(4.435, 1.075, DZ); K.add(hall);
    K.add(box(.05, 2.1, .95, std('#9a7452'), 4.36, 1.05, DZ - 1.08), box(.05, .05, .06, std('#e0c060', { metalness: .6, roughness: .3 }), 4.32, 1.0, DZ - .72)); }
  const fillL = new THREE.PointLight('#fff6e8', 0, 9, 1.6); K.add(fillL);
  const kai = await makeChar(M, { K4: 'K4.glb', K7: 'K7.glb' }, { default: 1.45, K7: 1.68 }); K.add(kai); kai.rotation.order = 'YXZ';
  const ang = await makeChar(M, { A5: 'A5.glb' }, { default: 1.45 }); K.add(ang);
  const man = await makeChar(M, { M1: 'M1.glb' }, { default: 1.45 }); K.add(man);
  const luk = await makeChar(M, { L1: 'L1.glb' }, { default: 1.45 }); K.add(luk);
  const c1 = await makeChar(M, { C1: 'C1.glb' }, { default: 1.5 }); K.add(c1);
  const c2 = await makeChar(M, { C2: 'C2.glb' }, { default: 1.45 }); K.add(c2);
  const tea = await makeChar(M, { T1: 'T1.glb' }, { default: 1.62 }); K.add(tea);
  const put = (g, pose, x, z, ry, y = 0) => { g.setPose(pose); g.position.set(x, y, z); g.rotation.set(0, ry, 0); };
  // 擊掌：量手掌位置，算出同學要站哪裡、跳多高，手才會真的碰到 / high-five: solve where the partner stands and how high they jump so the palms meet
  // 兩種擺法：L＝Kai 和 Luke 並肩面向全班，中間的手高舉相碰（臉都看得到）；M＝Kai 面向全班、Mandy 面向他（特寫，從 Kai 左前方拍）
  // two set-ups: L = Kai and Luke side by side facing the class, inner hands meet up high; M = Mandy faces Kai (close-up)
  const pK = palmOf(kai, 'K7', '-x'), pL = palmOf(luk, 'L1', '+x'), pM = palmOf(man, 'M1', '-x');
  const KP = V(.75, 0, -3.0), EUL = { L: new THREE.Euler(0, -.28, .12, 'YXZ'), M: new THREE.Euler(.1, 0, 0, 'YXZ') }, TH = { L: .3, M: Math.PI };
  const CTS = { L: pK.clone().applyEuler(EUL.L).add(KP), M: pK.clone().applyEuler(EUL.M).add(KP) };   // 接觸點 / the contact points
  const solve = (p, th, ct, back) => { const o = ct.clone().add(back).sub(rotY(p, th)); return { x: o.x, z: o.z, hop: o.y }; };   // 掌心貼掌心，不互穿 / palms touch, no overlap
  const LP = solve(pL, TH.L, CTS.L, V(-.02, 0, 0)), MP = solve(pM, TH.M, CTS.M, V(0, 0, .025));
  const AIR = Math.sqrt(2 * Math.max(LP.hop, MP.hop) / 9.8);   // 跳到最高點要的時間（照重力算，才像跳、不像飄）/ time to the top of the jump, from gravity
  const HF = [[bt(5), 'L'], [bt(7), 'M'], [bt(9), 'L'], [bt(10), 'L'], [bt(14), 'L'], [bt(15), 'L']];
  const hopAt = (st, who) => { let k = 0; for (const [tb, w] of HF) if (w === who) k = Math.max(k, 1 - Math.pow((st - tb) / AIR, 2)); return Math.max(0, k); };
  const partner = st => (st >= bt(6) && st < bt(8)) ? 'M' : 'L';   // 這個鏡頭和 Kai 擊掌的是誰 / who high-fives in this shot
  // 接觸的閃光 / the contact flash
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#fffbe0', transparent: true, depthWrite: false, depthTest: false })); K.add(flash);
  const sparks = []; for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: i % 2 ? '#ffd24a' : '#ffffff', transparent: true, depthWrite: false, depthTest: false })); K.add(s); sparks.push(s); }
  // 光點和線：每個人頭上一顆；線連到中間上方的小光點（像帳篷的頂），再加 Kai 連到每個同學
  // dots over every head; lines run up to a small hub above the group (a tent of light) plus Kai to each friend
  const IDS = ['kai', 'ang', 'man', 'luk', 'c1', 'c2'], net = lightNet(K, { size: .36, width: .004, color: '#ffd24a' });
  IDS.forEach(id => net.point(id, V(0, 0, 0), id === 'kai' ? '#7fc4ff' : '#ffd24a')); net.point('tea', V(0, 0, 0), '#ff9ad0'); net.point('hub', V(0, 0, 0), '#fff2c0'); net.pts.hub.base = .2;
  [...IDS, 'tea'].forEach(id => net.line('hub', id)); IDS.slice(1).forEach(id => net.line('kai', id)); [['c2', 'man'], ['ang', 'luk'], ['luk', 'c1'], ['c1', 'tea']].forEach(([a, b]) => net.line(a, b));
  const dot = (id, x, y, z) => { net.pts[id].p.set(x, y, z); net.pts[id].s.position.set(x, y, z); };
  function pulse(n, st, amt = 1, thick = 1) { const b = beatPulse(st); for (const P of Object.values(n.pts)) if (P.s.visible) P.s.scale.multiplyScalar(1 + .55 * amt * b);
    for (const L of Object.values(n.lines)) if (L.m.visible) { L.m.scale.x = L.m.scale.z = thick * (1 + .8 * amt * b); L.m.material.opacity = .4 + .4 * b; } }
  // 光點出現時間與線的成長（全曲秒）/ when the dots and lines come on (song seconds)
  const ON = { ang: bt(-3) + .1, man: bt(-2) + .1, luk: bt(-1) + .1, c2: bt(-1) + .25, c1: bt(0) + .1, kai: bt(0) + .15, hub: bt(1), tea: bt(17) };
  const GROW = { 'hub-tea': [bt(17) + .2, bt(18)], 'c1-tea': [bt(17) + .4, bt(18) + .3], 'c2-man': [bt(19), bt(20)], 'ang-luk': [bt(19) + .15, bt(20) + .15], 'luk-c1': [bt(19) + .3, bt(20) + .3] };
  IDS.forEach((id, i) => GROW['hub-' + id] = [bt(1) + i * .1, bt(2) + i * .1]); IDS.slice(1).forEach((id, i) => GROW['kai-' + id] = [bt(2) + .3 + i * .12, bt(3) + .3 + i * .12]);

  // ── 三種站位 / three blockings ──
  // W1 歡迎：Kai（K4）站在門口，同學面向他 / welcome: Kai in the doorway, everyone turned to him
  const DOORP = V(3.45, 0, DZ + .05);
  const W1P = { ang: ['A5', 2.0, -2.6], man: ['M1', 1.7, -3.65], luk: ['L1', 1.1, -2.25], c1: ['C1', .55, -3.25], c2: ['C2', .15, -2.5], tea: ['T1', -.7, -3.75] };
  const CH = { ang, man, luk, c1, c2, tea }, TOP = { ang: 1.8, man: 1.8, luk: 1.8, c1: 1.84, c2: 1.8, tea: 1.98, kai: 1.8 };
  function W1() { put(kai, 'K4', DOORP.x, DOORP.z, -Math.PI / 2 + .3); dot('kai', DOORP.x, TOP.kai, DOORP.z); dot('hub', 1.9, 2.7, -2.9);
    for (const [id, [pose, x, z]] of Object.entries(W1P)) { put(CH[id], pose, x, z, face(x, z, DOORP.x, DOORP.z)); dot(id, x, TOP[id], z); } }
  // W2 擊掌：Kai（K7）在黑板前面向全班；這個鏡頭的對手面向他跳起來擊掌，另一個站旁邊看；其他人圍著
  // W2 high-fives: Kai faces the class in front of the board; the partner of the shot jumps to meet his palm, the other one watches from the side
  const W2P = { ang: ['A5', 2.45, -3.5], c1: ['C1', -2.0, -3.4], c2: ['C2', -2.45, -2.6], tea: ['T1', 3.3, -2.7] }, LA = [1.75, -2.8], MA = [-1.1, -3.1];
  function W2(st) { const who = partner(st), CT = CTS[who];
    put(kai, 'K7', KP.x, KP.z, 0); kai.rotation.copy(EUL[who]); dot('kai', KP.x + (who === 'L' ? -.1 : .05), 1.84, KP.z + (who === 'L' ? 0 : .16));
    if (who === 'L') { put(luk, 'L1', LP.x, LP.z, TH.L, LP.hop * hopAt(st, 'L')); put(man, 'M1', MA[0], MA[1], face(MA[0], MA[1], CT.x, CT.z + 1)); }
    else { put(man, 'M1', MP.x, MP.z, TH.M, MP.hop * hopAt(st, 'M')); put(luk, 'L1', LA[0], LA[1], face(LA[0], LA[1], CT.x, CT.z + 1)); }
    dot('luk', luk.position.x, TOP.luk, luk.position.z); dot('man', man.position.x, TOP.man, man.position.z); dot('hub', .35, 2.7, -2.85);
    for (const [id, [pose, x, z]] of Object.entries(W2P)) { put(CH[id], pose, x, z, face(x, z, CT.x, CT.z + 1.2)); dot(id, x, TOP[id], z); }
    // 閃光：碰到的那一刻亮、0.35 秒內散開 / flash at the moment of contact
    let k = -1; for (const [tb] of HF) if (st >= tb - .03 && st < tb + .32) k = (st - tb + .03) / .35;
    if (k >= 0) { flash.visible = true; flash.position.copy(CT); flash.scale.setScalar(.18 + .34 * Math.sin(Math.min(1, k * 2.2) * Math.PI / 2)); flash.material.opacity = 1 - k * k;
      sparks.forEach((s, i) => { const a = i * Math.PI / 4 + .3, r = .1 + .34 * k; s.visible = true; s.position.set(CT.x + Math.cos(a) * r * SPX.x, CT.y + Math.sin(a) * r, CT.z + Math.cos(a) * r * SPX.z); s.scale.setScalar(.13 * (1 - k * .6)); s.material.opacity = 1 - k; }); } }
  const SPX = V(1, 0, 0);   // 火花散開的水平方向（每個鏡頭設成鏡頭的右方）/ the horizontal direction the sparks spread in (camera right)
  // W3 合照：全組在黑板前排一排（跟著拍子小跳），老師站旁邊 / the group line-up in front of the board
  const W3P = [['c2', 'C2', -1.5], ['man', 'M1', -.8], ['kai', 'K4', -.08], ['ang', 'A5', .62], ['luk', 'L1', 1.32], ['c1', 'C1', 2.05]], ALL = { ...CH, kai };
  function W3(st) { W3P.forEach(([id, pose, x], i) => { const b = frac((st - B0) / BEAT - (i % 2) * .5), y = st < 64.6 ? .06 * Math.max(0, 1 - Math.pow((b - .18) / .18, 2)) : 0;
      put(ALL[id], pose, x, -3.3 - Math.abs(x - .3) * .06, (.3 - x) * .1, y); dot(id, x, TOP[id], -3.3); });
    put(tea, 'T1', 2.85, -3.75, -.3); dot('tea', 2.85, TOP.tea, -3.75); dot('hub', .5, 2.85, -3.0); }

  const post = makePost(renderer, K, kCam); const keys = [];
  function day() { K.background = C('#cfe8ff'); skyM.material.color.set('#bfe2ff'); hallM.color.set('#e4f1ff'); cls.sun.intensity = 2.5; cls.sun.color.set('#fff2d8'); cls.hemi.intensity = 1.55; cls.hemi.color.set('#fff8ec'); cls.hemi.groundColor.set('#c8b08e'); }
  const lookFill = (k = 1.2) => { fillL.position.copy(kCam.position).add(V(0, .3, 0)); fillL.intensity = k; };
  const cam = (keysCam, st) => { const look = camAt(kCam, keysCam, st); kCam.updateMatrixWorld(); SPX.setFromMatrixColumn(kCam.matrixWorld, 0); SPX.y = 0; SPX.normalize(); return look; };

  function frame(t, st) {
    keys.length = 0; flash.visible = false; sparks.forEach(s => s.visible = false); ceil.visible = true; day(); fillL.intensity = 0;
    post.set({ sat: 1.08, tint: '#ffffff', vig: .22, fade: st < 47.15 ? 1 - clamp((st - 46.5) / .65) : 0, fadeCol: '#0a0d1e', t: st, aperture: .001, maxblur: .005, bloom: .32, threshold: .9, radius: .5 });

    if (st < bt(-3)) {   // ── 校門口：Kai 回來了 / at the school gate: Kai is back
      post.set({ scene: G, camera: gCam }); gNet.update(st, { k: 46.9, c1: bt(-5), c2: bt(-4) }, { 'k-c1': [bt(-5) + .1, bt(-4)], 'k-c2': [bt(-4) + .1, bt(-3) - .15], 'c1-c2': [bt(-4) + .2, bt(-3) - .1] }); pulse(gNet, st);
      camAt(gCam, [[46.5, [2.5, 1.55, 3.3], [.1, 1.25, -2.6], 38, 'cut'], [bt(-3), [2.2, 1.5, 2.6], [.1, 1.25, -2.6], 36]], st);
      post.set({ focus: gCam.position.distanceTo(V(0, 1.2, -2.2)), aperture: .0008, bloom: .35, threshold: .88 });
    } else if (st < bt(0)) {   // ── 一拍一個同學：光點亮起來 / one friend per beat, their dots light up
      post.set({ scene: K, camera: kCam }); W1(); kai.setPose(null); net.update(st, { ...ON, kai: 999, c1: 999, hub: 999 }, {}); pulse(net, st);
      if (st < bt(-2)) { cam([[bt(-3), [3.25, 1.3, -2.85], [2.0, 1.2, -2.6], 30, 'cut'], [bt(-2), [3.15, 1.3, -2.83], [2.0, 1.2, -2.6], 30]], st); post.set({ focus: 1.25, aperture: .002 }); }
      else if (st < bt(-1)) { cam([[bt(-2), [3.0, 1.3, -3.3], [1.7, 1.2, -3.63], 30, 'cut'], [bt(-1), [2.9, 1.3, -3.32], [1.7, 1.2, -3.63], 30]], st); post.set({ focus: 1.3, aperture: .002 }); }
      else { cam([[bt(-1), [2.7, 1.3, -1.75], [.7, 1.15, -2.36], 32, 'cut'], [bt(0), [2.6, 1.3, -1.78], [.7, 1.15, -2.36], 32]], st); post.set({ focus: 1.9, aperture: .0015 }); }
      lookFill(1.0);
    } else if (st < bt(2)) {   // ── #13a Kai 站在教室門口揮手 / Kai in the doorway, waving
      post.set({ scene: K, camera: kCam }); W1(); net.update(st, ON, GROW); pulse(net, st);
      cam([[bt(0), [.25, 1.52, -.95], [2.5, 1.2, -3.15], 36, 'cut'], [bt(2), [.45, 1.5, -1.15], [2.55, 1.2, -3.15], 34]], st); lookFill(1.2);
      post.set({ focus: kCam.position.distanceTo(DOORP), aperture: .0006 });
    } else if (st < bt(4)) {   // ── #13b 同學的臉（從 Kai 那邊看）/ the friends' faces, seen from Kai's side
      post.set({ scene: K, camera: kCam }); W1(); kai.setPose(null); net.update(st, ON, GROW); pulse(net, st);
      cam([[bt(2), [3.95, 1.5, -2.15], [1.0, 1.2, -2.95], 42, 'cut'], [bt(4), [3.8, 1.5, -2.2], [1.0, 1.2, -2.95], 41]], st); lookFill(1.2);
      post.set({ focus: 2.4, aperture: .0006 });
    } else if (st < bt(16) - .1) {   // ── 擊掌段 / the high-five section
      post.set({ scene: K, camera: kCam });
      const CL = CTS.L, CM = CTS.M;
      if (st < bt(6)) { cam([[bt(4), [.25, 1.9, -.2], [.3, 1.12, -3.0], 42, 'cut'], [bt(6), [.25, 1.9, -.45], [.3, 1.14, -3.0], 41]], st); post.set({ focus: 2.6, aperture: .0006 }); }   // Kai × Luke 並肩擊掌，正面
      else if (st < bt(8)) { cam([[bt(6), [1.8, 1.6, -1.55], [CM.x + .1, 1.42, CM.z], 34, 'cut'], [bt(8), [1.7, 1.6, -1.65], [CM.x + .1, 1.44, CM.z], 34]], st); post.set({ focus: 1.9, aperture: .0012 }); }   // Kai × Mandy 特寫，從 Kai 的左前方看
      else if (st < bt(11)) { cam([[bt(8), [-.3, 1.55, -1.25], [CL.x + .05, 1.3, CL.z], 36, 'cut'], [bt(11), [-.2, 1.55, -1.35], [CL.x + .05, 1.32, CL.z], 35]], st); post.set({ focus: 1.9, aperture: .001 }); }   // Kai × Luke 近一點，連跳兩下
      else if (st < bt(13)) { cam([[bt(11), [-1.2, 1.4, -1.6], [-2.2, 1.3, -3.05], 42, 'cut'], [bt(13), [-1.25, 1.4, -1.65], [-2.2, 1.3, -3.05], 41]], st); post.set({ focus: 1.8, aperture: .0015 }); }   // C1、C2 特寫
      else { cam([[bt(13), [-3.3, 2.5, .9], [.4, 1.15, -2.9], 44, 'cut'], [bt(16), [-3.0, 2.55, .5], [.4, 1.15, -2.9], 43]], st); post.set({ focus: 5.5, aperture: .0004, bloom: .4 }); }   // 教室全景，光網跟著拍子閃
      W2(st); net.update(st, ON, GROW); pulse(net, st, 1, st >= bt(13) ? 2 : .6); lookFill(1.2);
    } else if (st < bt(19)) {   // ── #14a 全組在黑板前（C1 比 YA），老師的光點也亮了 / the whole group; the teacher's dot joins
      post.set({ scene: K, camera: kCam }); W3(st); net.update(st, ON, GROW); pulse(net, st);
      cam([[bt(16) - .1, [.6, 1.95, .35], [.6, 1.1, -3.3], 44, 'cut'], [bt(19), [.6, 1.95, .05], [.6, 1.12, -3.3], 43]], st); lookFill(1.4);
      post.set({ focus: 3.5, aperture: .0004 });
    } else {   // ── #14b → 結尾：鏡頭拉高，教室是一張亮亮的光網；白天 → 夜晚，光網還亮著 / crane up: the room is a glowing net; day turns to night, the net stays lit
      post.set({ scene: K, camera: kCam }); W3(st); ceil.visible = false; net.update(st, ON, GROW); pulse(net, st, 1.3, 1 + 2.5 * prog(st, bt(19), 66));
      const n = ease(prog(st, 65.6, 68.1));
      K.background = C('#cfe8ff').lerp(C('#0c1230'), n); skyM.material.color.copy(C('#bfe2ff').lerp(C('#141c44'), n)); hallM.color.copy(C('#e4f1ff').lerp(C('#3a3a50'), n));
      cls.sun.intensity = lerp(2.5, .25, n); cls.sun.color.copy(C('#fff2d8').lerp(C('#8fa6ff'), n)); cls.hemi.intensity = lerp(1.55, .8, n); cls.hemi.color.copy(C('#fff8ec').lerp(C('#7f92d8'), n)); cls.hemi.groundColor.copy(C('#c8b08e').lerp(C('#34365a'), n));
      cam([[bt(19), [.5, 2.45, .7], [.5, 1.2, -3.3], 44, 'cut'], [64.5, [.5, 5.2, .9], [.5, 1.0, -3.0], 44], [68.5, [.5, 7.6, .4], [.5, .9, -2.9], 44]], st);
      post.set({ focus: kCam.position.distanceTo(V(.5, 1.5, -3.3)), aperture: .0003, bloom: lerp(.4, .75, n), threshold: lerp(.9, .6, n), vig: lerp(.22, .4, n) });
    }
    post.render();
  }
  return { dur: DUR, songStart: S0, frame, keys };
}
