// face.js — 骨架角色的像素表情：一片貼在臉前面的小平面（跟著頭骨動），整塊畫成膚色＋像素眼睛、腮紅、嘴巴。
// Pixel expressions for rigged characters: a small plane just in front of the face (parented to the head bone),
// painted with the skin colour plus pixel eyes, cheeks and mouth. Positions were measured with facecap.py.
//   const f = addFace(ch, 'ken'); f.set({ eyes: 'wide', mouth: 'open' });
// eyes: open | blink | wide | happy | worried | squint      mouth: smile | open | o | frown | flat | chatter | talk
import * as THREE from 'three';
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
// cap＝facecap.py 印出的畫面世界範圍（拍的時候角色高度是 H）；rect＝臉在那張 1920×1080 圖上的像素範圍；u＝一個單位幾像素
// 位置都用「單位」：eyes [x, y, w, h]、cheeks [x, y, w, h]、mouth [中心 x, y, 寬]
export const FACES = {
  ken: { H: 2.2, cap: { x0: -1.2832687, x1: 1.2803569, y0: 0.9168474, y1: 2.3588868 }, z: 0.345, rect: [715, 600, 1205, 920], u: 24.5,
    skin: [235, 192, 149], eye: [37, 24, 16], cheek: [235, 146, 142], lip: [147, 32, 39], eyes: [[2, 1.9, 4.1, 5.5], [14, 1.9, 4.1, 5.5]], cheeks: [[0.1, 7.4, 4, 2], [16, 7.4, 4, 2]], mouth: [10, 9.1, 6.5] },
  shuiling: { H: 2.55, cap: { x0: -1.4150493, x1: 1.4185906, y0: 1.0495714, y1: 2.6434938 }, z: 0.322, rect: [745, 737, 1170, 965], u: 14.2,
    skin: [238, 197, 167], eye: [28, 27, 25], cheek: [246, 144, 166], lip: [189, 65, 65], eyes: [[4.2, 0.1, 4.1, 8.6], [21.6, 0.1, 4.1, 8.6]], cheeks: [[0, 9.2, 5.8, 3.1], [24.1, 9.2, 5.8, 3.1]], mouth: [14.9, 9.7, 6.8] },
};
export function addFace(ch, key, height) {
  const F = FACES[key], k = (height ?? F.H) / F.H, PX = 8;
  const wx = (px) => (F.cap.x0 + px / 1920 * (F.cap.x1 - F.cap.x0)) * k, wy = (py) => (F.cap.y1 - py / 1080 * (F.cap.y1 - F.cap.y0)) * k;
  const cols = (F.rect[2] - F.rect[0]) / F.u, rows = (F.rect[3] - F.rect[1]) / F.u;
  const cv = document.createElement('canvas'); cv.width = Math.round(cols * PX); cv.height = Math.round(rows * PX); const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(wx(F.rect[2]) - wx(F.rect[0]), wy(F.rect[1]) - wy(F.rect[3])), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 }));
  plane.receiveShadow = true; plane.name = ch.name + '-face'; plane.userData.noCheck = true;
  // 在靜止姿勢、世界座標裡擺好，再掛到頭骨上（attach 會保留世界位置）/ place it in the rest pose, then attach to the head bone
  for (const b in ch.bones) { ch.bones[b].quaternion.copy(ch.restLocal[b].q); ch.bones[b].position.copy(ch.restLocal[b].p); }
  const keepParent = ch.root.parent, keepPos = ch.root.position.clone(), keepRot = ch.root.rotation.clone();
  const tmp = new THREE.Scene(); tmp.add(ch.root); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); tmp.add(plane);
  plane.position.set((wx(F.rect[0]) + wx(F.rect[2])) / 2, (wy(F.rect[1]) + wy(F.rect[3])) / 2, F.z * k);
  tmp.updateMatrixWorld(true); ch.bones.Head.attach(plane);
  tmp.remove(ch.root); ch.root.position.copy(keepPos); ch.root.rotation.copy(keepRot); if (keepParent) keepParent.add(ch.root);
  const R = (c, x, y, w, h) => { g.fillStyle = css(c); g.fillRect(Math.round(x * PX), Math.round(y * PX), Math.round(w * PX), Math.round(h * PX)); };
  const WHITE = [250, 250, 250];
  function eye([x, y, w, h], kind, side) {   // side: -1 畫面左、+1 畫面右
    const E = F.eye, S = F.skin;
    if (kind === 'blink') return R(E, x, y + h * 0.52, w, Math.max(0.9, h * 0.14));
    if (kind === 'happy') { R(E, x, y + h * 0.42, w * 0.3, h * 0.3); R(E, x + w * 0.15, y + h * 0.22, w * 0.7, h * 0.22); return R(E, x + w * 0.7, y + h * 0.42, w * 0.3, h * 0.3); }
    if (kind === 'squint') { const a = side < 0 ? 0 : w * 0.6, b = side < 0 ? w * 0.35 : 0.05 * w; R(E, x + a, y + h * 0.22, w * 0.4, h * 0.17); R(E, x + b, y + h * 0.42, w * 0.6, h * 0.17); return R(E, x + a, y + h * 0.62, w * 0.4, h * 0.17); }
    if (kind === 'wide') { const y0 = Math.max(0, y - 0.7), hh = h + (y - y0) + 0.5; R(WHITE, x - 0.5, y0, w + 1, hh); R(E, x + w * 0.2, y0 + hh * 0.22, w * 0.6, hh * 0.56); return R(WHITE, x + w * 0.5, y0 + hh * 0.26, w * 0.24, hh * 0.18); }
    R(E, x, y, w, h); R(WHITE, x + w * 0.5, y, w * 0.5, h * 0.33);   // open
    if (kind === 'worried') { const ox = side < 0 ? x : x + w * 0.5; R(S, ox, y, w * 0.5, h * 0.2); R(S, side < 0 ? x : x + w * 0.75, y + h * 0.2, w * 0.25, h * 0.14); }
  }
  function mouth([cx, y, w], kind) {
    const L = F.lip, t = Math.max(0.9, w * 0.14), dark = [90, 20, 26];
    if (kind === 'open') { R(dark, cx - w * 0.32, y - t * 0.6, w * 0.64, t * 3.2); R([232, 110, 120], cx - w * 0.2, y + t * 1.5, w * 0.4, t * 1.1); return R(WHITE, cx - w * 0.24, y - t * 0.6, w * 0.48, t * 0.6); }
    if (kind === 'o') return R(dark, cx - t * 1.1, y - t * 0.3, t * 2.2, t * 2.4);
    if (kind === 'talk') { R(dark, cx - w * 0.26, y, w * 0.52, t * 1.9); return R([232, 110, 120], cx - w * 0.16, y + t * 1.1, w * 0.32, t * 0.8); }
    if (kind === 'frown') { R(L, cx - w / 2 + t, y, w - 2 * t, t); R(L, cx - w / 2, y + t, t, t); return R(L, cx + w / 2 - t, y + t, t, t); }
    if (kind === 'flat') return R(L, cx - w * 0.35, y + t * 0.5, w * 0.7, t);
    if (kind === 'chatter') { R(dark, cx - w * 0.42, y - t * 0.4, w * 0.84, t * 2.6); R(WHITE, cx - w * 0.36, y - t * 0.1, w * 0.72, t * 2.0); for (let i = 1; i < 4; i++) R(dark, cx - w * 0.36 + i * w * 0.18 - 0.15, y - t * 0.1, 0.3, t * 2.0); return R(dark, cx - w * 0.36, y + t * 0.8, w * 0.72, 0.3); }
    R(L, cx - w / 2 + t, y + t, w - 2 * t, t); R(L, cx - w / 2, y, t, t); R(L, cx + w / 2 - t, y, t, t);   // smile
  }
  let cur = '';
  const api = { plane, set({ eyes = 'open', mouth: m = 'smile', cold = false } = {}) {
    const kk = eyes + '|' + m + '|' + cold; if (kk === cur) return; cur = kk;
    R(F.skin, 0, 0, cols + 1, rows + 1);
    for (const c of F.cheeks) R(cold ? [205, 150, 190] : F.cheek, ...c);
    eye(F.eyes[0], eyes, -1); eye(F.eyes[1], eyes, 1); mouth(F.mouth, m); tex.needsUpdate = true; } };
  api.set({}); ch.face2 = api; return api;
}
// 眨眼：每 3–5 秒一次、閉 0.13 秒（只由時間和編號決定）/ deterministic blink
export const blinkAt = (t, seed = 0) => { const T = 3.1 + (seed * 0.37) % 1.7, ph = ((t + seed * 1.3) % T + T) % T; return ph < 0.13; };
