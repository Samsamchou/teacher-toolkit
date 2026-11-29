// s06 — 間奏 3（電音）＋Post-Chorus 2 前半（全曲 116.5–136.0 s；本地秒 t＝全曲秒 − 116.5）情境 4：Luke 轉學
//   116.5 道別：Luke（L1）站在教室門口揮手
//   118.5 同學（K5、A3、M1、C1、C2）和老師（T1）揮手回應，頭上的光點連成一片
//   120.4 全班簽名的大卡片特寫（Good luck, Luke!／Kai、Angela、Mandy＋愛心，一個一個寫上去）
//   #27 122.2（副歌第 11 次） → 教室裡 Luke 的空位：桌上立著卡片和「Luke」名牌，Angela（A1）回頭看；一條線從空位穿出窗外
//   126.4 白天空拍：線從舊學校（一群光點）越過小鎮，拉到另一所學校
//   129.5 新學校的教室（牆和黑板都不一樣）：Luke（L2）一個人坐著，線從窗外連進來
//   #28 132.1（副歌第 12 次） → 近看 Luke 打開鉛筆盒，彩色小紙條飄出來，他的光點變亮
//   134.3 新同學（C1、C2、M1 換衣服顏色的分身）過來打招呼，三顆新光點連上 Luke（14＋1＋3＝18）
// 光點和線跟著拍子閃：97 BPM，一拍 0.6186 秒（librosa 量的，116.55 是拍點）。
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, loadModel, camAt } from '../engine/world.js';
import { classroom, town, lightNet, box, PLACES, DESK } from './sets.js';

const S0 = 116.5, DUR = 19.5, M = '../../models/';
const BEAT0 = 116.55, BEAT = .6186;
const DBG = new URLSearchParams(location.search).get('dbg');
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const FONT = (w, px) => `${w} ${px}px "Comic Relief",sans-serif`;
function ctex(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return { cv, g, tx }; }
function heart(g, x, y, s, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s * .3); g.bezierCurveTo(x - s * .6, y - s * .2, x - s * .4, y - s * .75, x, y - s * .38); g.bezierCurveTo(x + s * .4, y - s * .75, x + s * .6, y - s * .2, x, y + s * .3); g.fill(); }

// 全班簽名的卡片：k＝寫到哪裡（0–1）/ the card signed by the class; k = how much has been written
const SIGN = [['Kai', 250, 330, '#2f6fd8', -.07, 104], ['Angela', 700, 315, '#e8743a', .05, 100], ['Mandy', 330, 505, '#c98a08', .04, 104], ['We will miss you!', 512, 640, '#7a4ab8', -.02, 62]];
function drawCard(g, w, h, k) {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h);
  const cols = ['#e0475a', '#f2c230', '#3a7ad8', '#4aa84a', '#9a6ad8']; for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % 5]; g.fillRect(24 + i * 38, 18, 24, 12); g.fillRect(24 + i * 38, h - 30, 24, 12); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a8a4a'; g.font = FONT(800, 100); g.fillText('Good luck, Luke!', w / 2, 140);
  g.strokeStyle = '#f2c230'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(170, 205); g.quadraticCurveTo(512, 235, 854, 205); g.stroke();
  const n = SIGN.length + 2, kk = k * n;
  SIGN.forEach(([txt, x, y, col, rot, px], i) => { const j = i < 3 ? i : 5, f = clamp(kk - j); if (f <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.font = FONT(800, px); const tw = g.measureText(txt).width;
    g.beginPath(); g.rect(-tw / 2 - 6, -px, (tw + 12) * f, px * 2); g.clip(); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); });
  const pop = j => { const f = clamp(kk - j); return f <= 0 ? 0 : (f < 1 ? Math.sin(f * Math.PI / 2) * (1 + .25 * Math.sin(f * Math.PI)) : 1); };
  const h1 = pop(3), h2 = pop(4); if (h1 > 0) heart(g, 800, 500, 120 * h1, '#e0475a'); if (h2 > 0) { heart(g, 120, 600, 70 * h2, '#f08aa0'); heart(g, 930, 300, 56 * h2, '#f2a030'); }
}
// 把模型貼圖裡某個色相範圍換成別的顏色（只動衣服，不動皮膚和頭髮）/ re-hue clothes in a model's texture, leaving skin and hair alone
// yKeep：這個高度以上的三角形（頭）在貼圖上先畫成遮罩，不換色，嘴巴、舌頭才不會變色 / triangles above yKeep (the head) are masked in UV space so lips and tongue keep their colour
function recolor(holder, rules, yKeep = 9) {
  holder.updateWorldMatrix(true, true);
  for (const mat of holder.userData.mats) { if (!mat.map || !mat.map.image) continue; const img = mat.map.image, s = Math.min(1, 2048 / img.width), w = Math.round(img.width * s), h = Math.round(img.height * s);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); const id = g.getImageData(0, 0, w, h), d = id.data;
    const mk = document.createElement('canvas'); mk.width = w; mk.height = h; const mg = mk.getContext('2d', { willReadFrequently: true }); mg.fillStyle = '#fff'; mg.strokeStyle = '#fff'; mg.lineWidth = 3; const v = V(0, 0, 0);
    holder.traverse(o => { if (!o.isMesh || o.material !== mat) return; const pa = o.geometry.attributes.position, uv = o.geometry.attributes.uv, ix = o.geometry.index, n = ix ? ix.count : pa.count; const ys = new Float32Array(pa.count), xs = new Float32Array(pa.count), zs = new Float32Array(pa.count);
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); ys[i] = v.y; xs[i] = v.x; zs[i] = v.z; }
      for (let i = 0; i < n; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; if (Math.min(ys[a], ys[b], ys[c]) < yKeep || Math.abs(xs[a]) > .13 || zs[a] < 0) continue;
        mg.beginPath(); mg.moveTo(uv.getX(a) * w, uv.getY(a) * h); mg.lineTo(uv.getX(b) * w, uv.getY(b) * h); mg.lineTo(uv.getX(c) * w, uv.getY(c) * h); mg.closePath(); mg.fill(); mg.stroke(); } });
    const md = mg.getImageData(0, 0, w, h).data;
    for (let i = 0; i < d.length; i += 4) { if (md[i] > 60) continue; const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dl = mx - mn; if (dl < .04) continue;
      let hh = mx === r ? ((gg - b) / dl) % 6 : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4; hh = (hh * 60 + 360) % 360; const sat = dl / mx;
      for (const [test, nh, sk = 1, vk = 1] of rules) { if (!test(hh, sat, mx)) continue; const S2 = clamp(sat * sk), V2 = clamp(mx * vk), c = V2 * S2, x = c * (1 - Math.abs((nh / 60) % 2 - 1)), m = V2 - c, q = Math.floor(nh / 60) % 6;
        const [R, G, B] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][q]; d[i] = (R + m) * 255; d[i + 1] = (G + m) * 255; d[i + 2] = (B + m) * 255; break; } }
    g.putImageData(id, 0, 0); const tx = mat.map.clone(); tx.source = new THREE.Source(cv); tx.needsUpdate = true; mat.map = tx; }
}
const setBoard = (grp, tx) => grp.traverse(o => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 3.4 && o.material.map) { o.material = new THREE.MeshStandardMaterial({ map: tx, roughness: .9 }); } });
const BAGS = ['#e0475a', '#3a7ad8', '#f2c230', '#4aa84a', '#9a6ad8'];
function bags(d, i, o = 0) { for (let j = 0; j < 2; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .27), std(BAGS[(i + j + o) % 5], { roughness: .8 })); b.position.set(.12, DESK.top + .03 + j * .031, -.02); b.rotation.y = .2 * j; b.castShadow = true; d.obj.add(b); } }

export async function setup({ renderer }) {
  // ════════ K. 原本的教室（白天）/ the home classroom ════════
  const K = new THREE.Scene(); K.background = C('#cfe8ff');
  const cls = classroom(K); const kCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 200);
  { const b = ctex(1024, 360), g = b.g; g.fillStyle = '#2f5a44'; g.fillRect(0, 0, 1024, 360); g.fillStyle = 'rgba(255,255,255,.92)'; g.font = FONT(700, 84); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Goodbye, Luke!', 512, 140);
    heart(g, 360, 265, 60, 'rgba(255,170,180,.9)'); heart(g, 512, 265, 60, 'rgba(255,240,170,.9)'); heart(g, 664, 265, 60, 'rgba(170,220,255,.9)'); b.tx.needsUpdate = true; setBoard(cls.group, b.tx); }
  // 門（右牆，靠黑板那一頭）/ the door on the right wall, near the board
  { const fr = std('#8a6a4e'); K.add(box(.04, 2.1, 1.0, std('#a9bccb'), 4.425, 1.05, -3.0), box(.1, 2.2, .08, fr, 4.41, 1.1, -3.54), box(.1, 2.2, .08, fr, 4.41, 1.1, -2.46), box(.1, .1, 1.16, fr, 4.41, 2.15, -3.0));
    K.add(box(.9, 2.05, .05, std('#b88a5a'), 3.93, 1.025, -3.56), box(.05, .05, .07, std('#e0c060', { metalness: .6, roughness: .3 }), 3.58, 1.0, -3.52)); }
  const seat = cls.desks.find(d => d.r === 1 && d.c === 2), empty = cls.desks.find(d => d.r === 1 && d.c === 1);
  cls.desks.forEach((d, i) => { if (d !== seat && d !== empty) bags(d, i); });
  const row0 = cls.desks.filter(d => d.r === 0);
  const luke = await loadModel(M + 'L1.glb', 1.45); K.add(luke);
  const LP = V(3.75, 0, -2.95);
  const GROUP = [['K5', 1.45, 1.5, -3.72], ['A3', 1.45, 1.5, -3.08], ['M1', 1.45, 1.5, -2.44], ['C2', 1.45, .75, -3.42], ['T1', 1.62, .65, -2.76], ['C1', 1.5, 1.45, -1.78]];
  const mates = []; for (const [n, h, x, z] of GROUP) { const m = await loadModel(M + n + '.glb', h); m.position.set(x, 0, z); m.rotation.y = Math.atan2(LP.x - x, LP.z - .1 - z); K.add(m); mates.push(m); }
  const ang = await loadModel(M + 'A1.glb', 1.24); K.add(ang);
  const ch = V(seat.x, 0, seat.z + DESK.d / 2 + .3); ang.position.set(ch.x, 0, ch.z - .075); ang.rotation.y = Math.PI;
  // 卡片：平放的大卡（簽名特寫）＋立在桌上的卡和名牌 / the card flat for signing, then standing on the desk with the name tag
  const card = ctex(1024, 720); const cardMat = new THREE.MeshStandardMaterial({ map: card.tx, roughness: .9, side: THREE.DoubleSide });
  const E = V(empty.x, DESK.top + .016, empty.z);
  const flat = new THREE.Group(); K.add(flat);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .352), cardMat); m.rotation.set(-Math.PI / 2, 0, Math.PI); m.position.set(E.x, E.y + .003, E.z); m.receiveShadow = true; flat.add(m);
    ['#e0475a', '#3a7ad8', '#4aa84a'].forEach((c, i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .14, 10), std(c, { roughness: .5 })); p.rotation.set(Math.PI / 2, 0, .5 + i * .5); p.position.set(E.x - .275 - (i % 2) * .012, E.y + .01, E.z - .1 + i * .085); p.castShadow = true; flat.add(p); }); }
  const tent = new THREE.Group(); K.add(tent);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.33, .232), cardMat); m.position.set(E.x + .11, E.y + .112, E.z - .02); m.rotation.set(-.3, Math.PI, 0); m.castShadow = true; tent.add(m);
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(.33, .232), std('#fffaf0', { side: THREE.DoubleSide })); bk.position.set(E.x + .11, E.y + .112, E.z + .05); bk.rotation.set(.3, Math.PI, 0); tent.add(bk);
    const t = ctex(256, 128), g = t.g; g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#4aa84a'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); g.fillStyle = '#2a3a5a'; g.font = FONT(800, 78); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Luke', 128, 68); t.tx.needsUpdate = true;
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.2, .1), new THREE.MeshStandardMaterial({ map: t.tx, roughness: .9, side: THREE.DoubleSide })); tag.position.set(E.x - .19, E.y + .05, E.z - .09); tag.rotation.set(-.25, Math.PI, 0); tent.add(tag); }
  const FAR = V(-30, 6, 8.8);   // 線穿過左牆窗戶（柱子之間）往遠方 / the line leaves through the left windows, between the pillars
  const kNet = lightNet(K, { size: .3, width: .009 });
  kNet.point('luke', V(LP.x, 1.85, LP.z)); GROUP.forEach(([n, h, x, z]) => { kNet.point(n, V(x, h + .4, z), n === 'K5' ? '#9fd0ff' : '#ffe08a'); kNet.line('luke', n); });
  [['K5', 'A3'], ['A3', 'M1'], ['C2', 'T1'], ['T1', 'C1'], ['K5', 'C2'], ['M1', 'C1']].forEach(([a, b]) => kNet.line(a, b));
  kNet.point('seat', V(E.x, 1.22, E.z + .5)); kNet.point('far', FAR); kNet.line('seat', 'far', .012); kNet.point('ang', V(ch.x, 1.6, ch.z), '#ffb070'); kNet.line('ang', 'seat');

  // ════════ T. 白天的小鎮（空拍）/ the town by day ════════
  const T = new THREE.Scene(); T.background = C('#9fd2ff'); T.fog = new THREE.Fog('#b9defc', 90, 330);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(42, 16 / 9, .1, 900);
  const NS = V(40, 0, 28);   // 新學校 / the other school
  { const seen = new Set(); tw.group.children.forEach(o => { if (o.isPoints) { o.visible = false; return; }
      if (o.userData.wins && o !== tw.houses.school && Math.abs(o.position.x - NS.x) < 14.5 && o.position.z - NS.z > -8 && o.position.z - NS.z < 17) { o.visible = false; return; }
      o.traverse(m => { if (!m.isMesh || seen.has(m.material)) return; seen.add(m.material); if (m.material.map) { m.material.emissiveIntensity = 0; m.material.color.set('#9fc4e8'); m.material.map = null; m.material.emissiveMap = null; m.material.needsUpdate = true; } else if (m.material.isMeshStandardMaterial) { const hk = Math.round(o.position.x * 3 + o.position.z * 7); if (o.userData.wins && m.geometry.type === 'ConeGeometry') m.material.color.set(['#c8553d', '#a8483a', '#d87a4a', '#8a5a7a'][Math.abs(hk) % 4]); else if (o.userData.wins) m.material.color.set(['#f3e3c8', '#e8d0b8', '#d9e6ee', '#f0d9d0', '#e6ecd4'][Math.abs(hk) % 5]); else m.material.color.multiplyScalar(1.7); } }); });
    tw.group.children[0].material.color.set('#5c9450'); tw.hemi.color.set('#e8f4ff'); tw.hemi.groundColor.set('#8a9a7a'); tw.hemi.intensity = 1.5; tw.moonL.color.set('#fff2d8'); tw.moonL.intensity = 1.9;
    const s = new THREE.Group(); s.position.copy(NS); T.add(s); s.add(box(16, 5.5, 6, std('#f1ead8'), 0, 2.75, 0), box(16.6, .5, 6.6, std('#3a7ad8'), 0, 5.75, 0), box(4, 7.5, 2, std('#e9dfc6'), 0, 3.75, 3.6), box(4.6, .5, 2.6, std('#3a7ad8'), 0, 7.75, 3.6), box(1.6, 2.4, .1, std('#7a5a44'), 0, 1.2, 4.62));
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { if (i > 3 && i < 6) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.1), std('#7fb2e0')); m.position.set(-6.6 + i * 1.47, 1.6 + j * 2.3, 3.02); s.add(m); }
    s.add(box(22, .05, 9, std('#d8c9a0'), 0, .03, 9)); }
  const big = lightNet(T, { size: 5.5, width: .16 }); const OLD = PLACES.school.clone().add(V(0, 11, 0)), NEW = NS.clone().add(V(0, 11, 0));
  big.point('old', OLD); big.point('new', NEW); big.line('old', 'new');
  const NC = 13; for (let i = 0; i < NC; i++) { const a = i / NC * Math.PI * 2 + hash(i) * .3, r = 4.5 + hash(i + 20) * 4; big.point('o' + i, OLD.clone().add(V(Math.cos(a) * r, -3 + hash(i + 40) * 5, Math.sin(a) * r * .8)), i === 0 ? '#9fd0ff' : '#ffe08a'); big.pts['o' + i].base = 2.3; big.line('o' + i, 'old', .05); }

  // ════════ N. 新學校的教室（牆、地板、桌椅、白板都換掉）/ the new school's classroom: other walls, floor, desks and a whiteboard ════════
  const N = new THREE.Scene(); N.background = C('#cfe8ff');
  const cl2 = classroom(N); const nCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 200);
  { const map = { f1e6cf: '#bfe3dc', c9a77a: '#93a6ba', b88a5a: '#f0e8d6', '8a6a4e': '#c0c6cc', '7a8a9a': '#3f7fc8' }; const seen = new Set();
    cl2.group.traverse(o => { if (!o.isMesh || seen.has(o.material) || !o.material.color) return; seen.add(o.material); const k = o.material.color.getHexString(); if (map[k]) o.material.color.set(map[k]); });
    const b = ctex(1024, 360), g = b.g; g.fillStyle = '#fbfdff'; g.fillRect(0, 0, 1024, 360); g.strokeStyle = '#9aa6b2'; g.lineWidth = 16; g.strokeRect(8, 8, 1008, 344);
    g.fillStyle = '#2f6fd8'; g.font = FONT(800, 96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Welcome!', 512, 135); g.fillStyle = '#e8743a'; g.font = FONT(700, 54); g.fillText('New friend today', 512, 255); b.tx.needsUpdate = true; setBoard(cl2.group, b.tx);
    // 牆上的彩色海報、布告欄 / posters and a pin board
    [['#f2c230', -2.6, 1.9], ['#e0475a', -2.05, 1.55], ['#4aa84a', -2.6, 1.3], ['#9a6ad8', 2.6, 1.8], ['#3a7ad8', 3.2, 1.5]].forEach(([c, x, y]) => N.add(box(.45, .5, .02, std(c), x, y, -4.42)));
    N.add(box(2.2, 1.1, .03, std('#c98a5a'), 4.42, 1.7, -.5).rotateY(0)); N.children[N.children.length - 1].scale.set(.02 / 2.2, 1, 2.2 / .03);
    for (let i = 0; i < 6; i++) N.add(box(.02, .34, .3, std(['#fff', '#ffe9a8', '#d9ecff', '#ffd9d9', '#e3ffd9', '#fff'][i]), 4.39, 1.5 + (i % 2) * .42, -1.3 + Math.floor(i / 2) * .8)); }
  cl2.group.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.material.color.set('#8fbfe6'); });   // 窗外的天空調暗一點，不搶光點 / a calmer sky behind the dots
  const nd = cl2.desks.find(d => d.r === 1 && d.c === 1);
  cl2.desks.forEach((d, i) => { if (d.r === 0 || (d.r === 2 && d.c === 1)) d.obj.visible = false; else if (d !== nd) bags(d, i, 2); });
  // Luke 坐姿（L2）：量模型屁股底的高度，椅面就做在那裡，腳掌踩地 / seat L2: measure the underside of his bottom and build the seat exactly there
  const l2 = await loadModel(M + 'L2.glb', 1.12);
  l2.updateWorldMatrix(true, true); const bb = new THREE.Box3().setFromObject(l2, true), dep = bb.max.z - bb.min.z; let sy = 9, zs = 0, zn = 0;
  { const v = V(0, 0, 0); l2.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); if (v.z < bb.min.z + dep * .3 && v.y < sy) sy = v.y; } });
    l2.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); if (v.y < sy + .05 && v.z < bb.min.z + dep * .45) { zs += v.z; zn++; } } }); }
  const zc = zn ? zs / zn : bb.min.z + .15;
  if (DBG) console.warn('L2 seat y', sy.toFixed(3), 'zc', zc.toFixed(3), 'bb', bb.min.toArray().map(x => x.toFixed(2)), bb.max.toArray().map(x => x.toFixed(2)));
  const G = new THREE.Group(); G.rotation.y = Math.PI; N.add(G); G.add(l2);
  nd.obj.userData.chair.visible = false;
  { const wd = std('#f0e8d6'), mt = std('#3f7fc8', { metalness: .4, roughness: .5 }), st = sy - .004, zf = Math.min(zc + .2, bb.max.z - .2), zb = bb.min.z - .035, zm = (zf + zb) / 2, dd = zf - zb;
    G.add(box(.38, .03, dd, wd, 0, st - .015, zm), box(.38, .34, .025, wd, 0, st + .22, zb - .012)); for (const [x, z] of [[-.17, zb + .02], [.17, zb + .02], [-.17, zf - .03], [.17, zf - .03]]) G.add(box(.022, st - .03, .022, mt, x, (st - .03) / 2, z)); }
  const GZ = nd.z + DESK.d / 2 + .37 + zc; G.position.set(nd.x, 0, GZ);
  const LK = V(nd.x, 0, GZ - zc), CASE = V(nd.x, sy + .2, GZ - (bb.max.z - .2));   // Luke 的位置、鉛筆盒大約的位置 / where Luke sits and roughly where the pencil case is
  // 新同學：C1、C2、M1 的分身，衣服換顏色 / the new classmates: C1, C2 and M1 again with re-coloured clothes
  const NEWM = [['C1', 1.5, -.78, .42, [[(h, s, v) => h > 235 && h < 325 && s > .1 && v > .3, 172, 1.5, .92]]],
    ['C2', 1.45, .8, .5, [[(h, s, v) => (h < 14 || h > 342) && s > .5 && v > .3, 214, .9, 1.0], [(h, s, v) => h > 195 && h < 265 && s > .25, 150, .8, 1.5]], 1.13],
    ['M1', 1.45, -.3, .95, [[(h, s, v) => h > 37 && h < 66 && s > .42 && v > .45, 205, .8, .98]], 1.1]];
  const newm = []; for (const [n, h, dx, dz, rules, yk] of NEWM) { const m = await loadModel(M + n + '.glb', h); recolor(m, rules, yk); m.userData.home = V(LK.x + dx, 0, LK.z + dz); m.userData.h = h; N.add(m); newm.push(m); }
  // 小紙條 / the little notes
  const NOTES = [['Miss you!', '#ffe27a'], ['Kai', '#bfe3ff'], ['Good luck!', '#ffc4d0'], ['Angela', '#ffd9a8'], ['Mandy', '#d6f5c0'], ['Best friends', '#e6d4ff']];
  const notes = NOTES.map(([txt, bg], i) => { const t = ctex(256, 200), g = t.g; g.fillStyle = bg; g.fillRect(0, 0, 256, 200); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, 256, 26); g.fillStyle = '#3a2a3a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ws = txt.split(' '); g.font = FONT(800, ws.length > 1 ? 54 : 62); if (ws.length > 1) { g.fillText(ws[0], 128, 86); g.fillText(ws[1], 128, 146); } else { g.fillText(txt, 128, 100); heart(g, 128, 170, 44, '#e0475a'); } t.tx.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.115, .09), new THREE.MeshStandardMaterial({ map: t.tx, roughness: .9, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: t.tx, emissiveIntensity: .25 })); m.castShadow = true; N.add(m); return m; });
  const nNet = lightNet(N, { size: .3, width: .009 });
  nNet.point('far', FAR.clone().add(V(0, 0, GZ - zc - (E.z + .5)))); nNet.point('luke', V(LK.x, 1.5, LK.z), '#a8f0b0'); nNet.line('far', 'luke', .012);
  newm.forEach((m, i) => { nNet.point('n' + i, m.userData.home.clone().setY(m.userData.h + .4), '#ffe08a'); nNet.line('n' + i, 'luke'); });

  const post = makePost(renderer, K, kCam);
  const keys = [];
  const setBase = (net, id, b) => { net.pts[id].base = b; };
  const thick = (net, k) => { for (const L of Object.values(net.lines)) if (L.m.visible) { L.m.scale.x = k; L.m.scale.z = k; } };

  function frame(t, st) {
    keys.length = 0;
    const ph = (((st - BEAT0) / BEAT) % 1 + 1) % 1, beat = Math.exp(-ph * 5), B = 1 + .4 * beat;   // 拍子：一拍一下，很快衰減 / one hit per beat, fast decay
    post.set({ sat: 1.08, tint: '#f6fbff', vig: .25, fade: 0, t: st, aperture: .0015, maxblur: .006, bloom: .4 + .22 * beat, threshold: .86, radius: .5 });

    if (st < 126.4) {   // ═════ 原本的教室 / the home classroom
      post.set({ scene: K, camera: kCam });
      const goodbye = st < 120.4, sign = st >= 120.4 && st < 122.2, desk = st >= 122.2;
      luke.visible = st < 118.5; mates.forEach(m => m.visible = st >= 118.5 && st < 120.4); ang.visible = desk; flat.visible = sign; tent.visible = desk; row0.forEach(d => d.obj.visible = goodbye && d.c < 2);
      drawCard(card.g, 1024, 720, sign ? prog(st, 120.5, 121.95) : 1); card.tx.needsUpdate = true;
      for (const id in kNet.pts) setBase(kNet, id, .3 * B);
      if (st < 118.5) {   // ── Luke 在門口揮手 / Luke waves at the door
        luke.position.copy(LP); luke.rotation.y = -Math.PI / 2 + .25;
        const on = { luke: 116.6 }, gr = {}; GROUP.forEach(([n], i) => gr['luke-' + n] = [116.9 + i * .08, 117.7 + i * .08]); kNet.update(st, on, gr); thick(kNet, B);
        camAt(kCam, [[116.5, [1.5, 1.36, -2.15], [3.72, 1.2, -2.95], 38, 'cut'], [118.5, [1.72, 1.34, -2.25], [3.72, 1.22, -2.95], 35]], st);
        post.set({ focus: kCam.position.distanceTo(V(LP.x, 1.2, LP.z)), aperture: .0016 });
      } else if (st < 120.4) {   // ── 同學和老師揮手 / the class and the teacher wave back
        const on = {}, gr = {}; GROUP.forEach(([n], i) => on[n] = 118.55 + i * .1); [['K5', 'A3'], ['A3', 'M1'], ['C2', 'T1'], ['T1', 'C1'], ['K5', 'C2'], ['M1', 'C1']].forEach(([a, b], i) => gr[a + '-' + b] = [118.9 + i * .1, 119.4 + i * .1]);
        kNet.update(st, on, gr); thick(kNet, B);
        camAt(kCam, [[118.5, [3.6, 1.42, -2.95], [1.05, 1.1, -2.72], 46, 'cut'], [120.4, [3.42, 1.4, -2.93], [1.05, 1.12, -2.72], 44]], st);
        post.set({ focus: kCam.position.distanceTo(V(1.3, 1.2, -2.9)), aperture: .0008 });
      } else if (st < 122.2) {   // ── 卡片特寫：名字一個一個寫上去 / the card close up, names written one by one
        kNet.update(st, {}, {});
        camAt(kCam, [[120.4, [E.x - .03, E.y + .98, E.z - .34], [E.x, E.y, E.z + .012], 32, 'cut'], [122.2, [E.x - .02, E.y + .9, E.z - .3], [E.x, E.y, E.z + .012], 32]], st);
        post.set({ focus: kCam.position.distanceTo(E), aperture: .0006, bloom: .2 + .08 * beat, threshold: .95 });
      } else {   // ── #27 空位：卡片和名牌；線穿出窗外 / the empty seat with the card and name tag; the line leaves through the window
        setBase(kNet, 'seat', .34 * B); setBase(kNet, 'ang', .26 * B); setBase(kNet, 'far', .01);
        kNet.update(st, { seat: 122.5, ang: 124.3, far: 0 }, { 'seat-far': [123.3, 125.3], 'ang-seat': [124.5, 125.1] }); thick(kNet, B);
        camAt(kCam, [[122.2, [E.x + .22, 1.0, E.z - 1.0], [E.x + .02, .56, E.z], 34, 'cut'], [123.5, [E.x + .24, 1.02, E.z - 1.08], [E.x + .02, .56, E.z], 34], [126.4, [E.x + .75, 1.4, E.z - 2.6], [E.x + .3, .72, E.z + .15], 38]], st);
        post.set({ focus: kCam.position.distanceTo(E), aperture: .0014 });
      }
    } else if (st < 129.5) {   // ═════ 白天空拍：線拉到另一所學校 / day aerial: the line reaches the other school
      post.set({ scene: T, camera: tCam });
      const on = { old: 0, new: 128.9 }, gr = { 'old-new': [126.7, 128.9] }; for (let i = 0; i < NC; i++) { on['o' + i] = 0; gr['o' + i + '-old'] = [0, .1]; big.pts['o' + i].base = 2.3 * B; }
      big.pts.old.base = 5 * B; big.pts.new.base = 6 * B; big.update(st, on, gr); thick(big, B);
      const look = camAt(tCam, [[126.4, [OLD.x + 14, 40, OLD.z + 44], [OLD.x + 4, 8, OLD.z + 2], 44, 'cut'], [129.5, [NEW.x - 6, 30, NEW.z + 44], [NEW.x - 3, 7, NEW.z], 42]], st);
      post.set({ focus: tCam.position.distanceTo(look), aperture: .0002, maxblur: .002, bloom: .55 + .3 * beat, threshold: .8, radius: .6, sat: 1.15 });
    } else {   // ═════ 新學校的教室 / the new classroom
      post.set({ scene: N, camera: nCam });
      const greet = st >= 134.3;
      newm.forEach((m, i) => { m.visible = greet; const h = m.userData.home, k = easeOut(prog(st, 134.3 + i * .12, 134.75 + i * .12)), hop = Math.sin(clamp(k) * Math.PI) * .05;   // 短短一小步＋小跳，不長距離平移 / one short step with a little hop
        m.position.set(h.x + Math.sign(h.x - LK.x) * .14 * (1 - k), hop, h.z + .1 * (1 - k)); m.rotation.y = Math.atan2(LK.x + (h.x - LK.x) * .35 - h.x, LK.z - 1.6 - h.z); });
      const on = { far: 0, luke: 131.5 }, gr = { 'far-luke': [130.3, 131.6] }; newm.forEach((m, i) => { on['n' + i] = 134.75 + i * .12; gr['n' + i + '-luke'] = [134.95 + i * .12, 135.4 + i * .12]; setBase(nNet, 'n' + i, .28 * B); });
      { const y = st < 132.1 ? 1.5 : st < 134.3 ? 1.31 : 1.72; nNet.pts.luke.p.y = y; nNet.pts.luke.s.position.y = y; }
      setBase(nNet, 'far', .01); setBase(nNet, 'luke', lerp(.16, .36, ease(prog(st, 132.6, 133.3))) * B); nNet.update(st, on, gr); thick(nNet, B);
      if (st < 132.1) {   // ── Luke 一個人坐在新教室 / Luke alone in the new room
        camAt(nCam, [[129.5, [LK.x + 2.3, 1.95, LK.z - 3.7], [LK.x + .15, .85, LK.z - .1], 40, 'cut'], [132.1, [LK.x + 1.9, 1.8, LK.z - 3.2], [LK.x + .1, .85, LK.z - .1], 38]], st);
        post.set({ focus: nCam.position.distanceTo(V(LK.x, .9, LK.z)), aperture: .0012, sat: .95 });
      } else if (st < 134.3) {   // ── #28 打開鉛筆盒，小紙條飄出來 / the pencil case and the notes
        camAt(nCam, [[132.1, [LK.x + 1.32, 1.12, LK.z - 1.22], [LK.x + .08, .86, LK.z - .14], 42, 'cut'], [134.3, [LK.x + 1.24, 1.1, LK.z - 1.15], [LK.x + .08, .87, LK.z - .14], 42]], st);
        post.set({ focus: nCam.position.distanceTo(V(LK.x, .9, LK.z - .1)), aperture: .0018 });
      } else {   // ── 新同學過來打招呼 / the new classmates come over
        camAt(nCam, [[134.3, [LK.x + 1.3, 1.5, LK.z - 3.4], [LK.x - .05, 1.0, LK.z + .2], 36, 'cut'], [136.0, [LK.x + 1.2, 1.48, LK.z - 3.15], [LK.x - .05, 1.02, LK.z + .2], 35]], st);
        post.set({ focus: nCam.position.distanceTo(V(LK.x, 1.0, LK.z)), aperture: .0008 });
      }
      // 小紙條從鉛筆盒飄出來，停在他兩旁（不擋臉）；左右用鏡頭的右方向算 / notes rise from the pencil case and settle at both sides (camera-right axis), never over his face
      { const R = V(1, 0, 0).applyQuaternion(nCam.quaternion); R.y = 0; R.normalize();
        notes.forEach((m, i) => { const t0 = 132.45 + i * .2, k = prog(st, t0, t0 + 1.25), e = easeOut(k), side = i % 2 ? 1 : -1, row = Math.floor(i / 2); m.visible = st >= 132.1 && k > 0;
          const bob = .012 * Math.sin(st * 2.4 + i * 1.7) * e, sp = side * (.02 + (.24 + row * .1) * e);
          m.position.set(CASE.x + R.x * sp, CASE.y + .03 + (.12 + row * .17 + (i % 2) * .06) * e + bob + .08 * Math.sin(k * Math.PI), CASE.z + R.z * sp + .06 * e);
          m.quaternion.copy(nCam.quaternion); m.rotateZ(side * (.22 - .1 * row) + .06 * Math.sin(st * 2 + i)); m.scale.setScalar(.35 + .65 * e); }); }
      if (DBG === 'seat') { nCam.position.set(LK.x + .98, .55, LK.z - .1); nCam.fov = 62; nCam.updateProjectionMatrix(); nCam.lookAt(LK.x, .5, LK.z - .1); post.set({ aperture: 0 }); }
      if (DBG === 'face') { const m = newm[Math.floor(st * 2) % 3] || newm[0]; newm.forEach(x => x.visible = true); nCam.position.set(m.position.x + .2, 1.2, m.position.z - 1.6); nCam.fov = 40; nCam.updateProjectionMatrix(); nCam.lookAt(m.position.x, .85, m.position.z); post.set({ aperture: 0 }); }
    }
    post.render();
  }
  return { dur: DUR, songStart: S0, frame, keys };
}
