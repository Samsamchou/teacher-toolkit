// crowd.js — 群育館裡的方塊小朋友（程式做）：盤腿坐、轉頭、拍手、舉手歡呼。
// The voxel schoolkids in the hall (code-built): sit cross-legged, turn heads, clap, cheer.
// 盤腿坐檢查點（12/02 查證）：屁股貼地、兩膝往外打開而且低、小腿在身體前面交叉（一前一後）、腳收向另一腿、手放膝蓋上、背挺直。
// Cross-legged checkpoints: bottom on the floor, knees out and low, shins crossed in front (one ahead of the other), feet tucked in, hands on knees, back straight.
// 小朋友自己的座標：面向 +z、左手在 +x（和 Mixamo 一樣）/ kid space faces +z, its left is +x.
import * as THREE from 'three';
import { pixTex, noisy, px, rng } from './voxel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UPV = V(0, 1, 0);
const matCache = new Map();
const M = (c, k = 0.05, seed = 1) => { const key = c + k + seed; if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ map: pixTex(8, 8, (g) => noisy(g, 8, 8, c, k, seed), 'kid:' + key), roughness: 0.92 })); return matCache.get(key); };
const boxG = new Map(); const BG = (w, h, d) => { const k = `${w},${h},${d}`; if (!boxG.has(k)) boxG.set(k, new THREE.BoxGeometry(w, h, d)); return boxG.get(k); };

// 兩點之間的方塊（四肢）/ a box spanning a→b (a limb)
function limb(w, d, mat) { const m = new THREE.Mesh(BG(w, 1, d), mat); m.castShadow = m.receiveShadow = true; return m; }
function placeLimb(m, a, b) { const dir = b.clone().sub(a), L = dir.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(UPV, dir.normalize()); }
// 兩節手臂 IK（肩→手，手肘往 pole 那邊彎）/ two-bone IK, elbow bends toward the pole
function ik2(sh, hand, l1, l2, pole) { const d = hand.clone().sub(sh), L = Math.min(d.length(), l1 + l2 - 1e-4), n = d.clone().normalize(); const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); const p = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize(); return sh.clone().add(n.multiplyScalar(a)).add(p.multiplyScalar(h)); }

const SKIN = ['#f3cba3', '#eec09a', '#f6d2ae', '#e8b98f'], HAIR = ['#1b1512', '#2a1d16', '#3a2a1e', '#15110f'];
const JACKET = ['#26407a', '#b83a3a', '#2f7a4a', '#6b6f78', '#4f8fcf', '#d86f98', '#e0a92e', '#6d4fa0', '#1f6f78', '#c45a2a'];
function faceTex(skin, mood, seed) {   /* mood: 'smile' | 'open' / 臉：眼睛、腮紅、嘴 */
  return pixTex(16, 16, (g) => { noisy(g, 16, 16, skin, 0.03, seed); px(g, 3, 6, '#1a1414', 2, 3); px(g, 11, 6, '#1a1414', 2, 3); px(g, 3, 6, '#ffffff', 1, 1); px(g, 11, 6, '#ffffff', 1, 1);
    px(g, 2, 10, '#f29a9a', 2, 1); px(g, 12, 10, '#f29a9a', 2, 1);
    if (mood === 'open') { px(g, 6, 11, '#7a1f2a', 4, 3); px(g, 7, 13, '#e2707a', 2, 1); } else { px(g, 6, 12, '#7a2a2a', 4, 1); px(g, 5, 11, '#7a2a2a', 1, 1); px(g, 10, 11, '#7a2a2a', 1, 1); } }, `kidface:${skin}:${mood}:${seed % 4}`);
}

// 一個盤腿坐的小朋友；s＝大小（6 年級 1）/ one cross-legged kid; s = size (grade 6 = 1)
export function makeKid(seed, s = 1, { girl = false } = {}) {
  const r = rng(seed * 7919 + 13), pick = (a) => a[(r() * a.length) | 0];
  const skin = pick(SKIN), hair = pick(HAIR), jacket = pick(JACKET), pants = r() < 0.7 ? '#1f2740' : '#2b2b2f';
  const root = new THREE.Group(); root.name = 'kid'; const body = new THREE.Group(); body.scale.setScalar(s); root.add(body);
  const jM = M(jacket, 0.06, seed % 5), pM = M(pants, 0.05, 3), sM = M(skin, 0.03, 2), hM = M(hair, 0.08, 4), shoeM = M('#f2f2f0', 0.04, 5), trimM = M('#f4f1e8', 0.03, 6);
  // 屁股＋身體（拉鍊白線）/ hips and torso
  const hips = new THREE.Mesh(BG(0.56, 0.22, 0.4), pM); hips.position.set(0, 0.11, 0); body.add(hips);
  const torsoG = new THREE.Group(); torsoG.position.set(0, 0.2, 0); body.add(torsoG);
  const torso = new THREE.Mesh(BG(0.58, 0.56, 0.36), jM); torso.position.set(0, 0.28, 0); torsoG.add(torso);
  const zip = new THREE.Mesh(BG(0.05, 0.5, 0.02), trimM); zip.position.set(0, 0.28, 0.185); torsoG.add(zip);
  // 頭：臉在 +z 面 / head with the face on +z
  const headG = new THREE.Group(); headG.position.set(0, 0.58, 0); torsoG.add(headG);
  const fSmile = faceTex(skin, 'smile', seed), fOpen = faceTex(skin, 'open', seed), faceM = new THREE.MeshStandardMaterial({ map: fSmile, roughness: 0.9 });
  const head = new THREE.Mesh(BG(0.76, 0.72, 0.7), [sM, sM, hM, sM, faceM, hM]); head.position.set(0, 0.38, 0); headG.add(head);
  const cap = new THREE.Mesh(BG(0.8, 0.22, 0.74), hM); cap.position.set(0, 0.68, -0.01); headG.add(cap);
  const back = new THREE.Mesh(BG(0.8, girl ? 0.62 : 0.42, 0.14), hM); back.position.set(0, girl ? 0.4 : 0.5, -0.33); headG.add(back);
  for (const sx of [-1, 1]) { const side = new THREE.Mesh(BG(0.06, girl ? 0.5 : 0.24, 0.6), hM); side.position.set(sx * 0.4, girl ? 0.4 : 0.56, -0.03); headG.add(side); }
  if (girl && r() < 0.6) { const tail = new THREE.Mesh(BG(0.2, 0.34, 0.16), hM); tail.position.set(0, 0.36, -0.44); headG.add(tail); const tie = new THREE.Mesh(BG(0.22, 0.06, 0.18), M(pick(['#e84a6a', '#f2c14a', '#5ab0e6']), 0.02, 7)); tie.position.set(0, 0.5, -0.44); headG.add(tie); }
  else if (!girl) { const fr = new THREE.Mesh(BG(0.78, 0.1, 0.06), hM); fr.position.set(0, 0.69, 0.35); headG.add(fr); }
  // 腿：盤腿（左小腿在前）/ cross-legged legs (left shin in front)
  const L = {}; for (const k of ['thL', 'thR', 'shL', 'shR']) { L[k] = limb(0.21, 0.21, pM); body.add(L[k]); }
  const ftL = new THREE.Mesh(BG(0.2, 0.13, 0.25), shoeM), ftR = new THREE.Mesh(BG(0.2, 0.13, 0.25), shoeM); body.add(ftL, ftR);
  const P = { hipL: V(0.15, 0.13, 0.03), hipR: V(-0.15, 0.13, 0.03), kneeL: V(0.48, 0.12, 0.38), kneeR: V(-0.48, 0.12, 0.38), footL: V(-0.03, 0.105, 0.5), footR: V(0.02, 0.105, 0.26) };
  placeLimb(L.thL, P.hipL, P.kneeL); placeLimb(L.thR, P.hipR, P.kneeR); placeLimb(L.shL, P.kneeL, P.footL); placeLimb(L.shR, P.kneeR, P.footR);
  // 腳：躺在外側邊上、腳掌朝後上（盤腿時腳是側著的）/ feet lie on their outer edges, tucked toward the other leg
  ftL.position.copy(P.footL).add(V(-0.1, -0.03, -0.02)); ftL.rotation.set(0, Math.PI / 2 - 0.25, 0.5); ftR.position.copy(P.footR).add(V(0.1, -0.03, -0.02)); ftR.rotation.set(0, -Math.PI / 2 + 0.25, -0.5);
  // 手臂 / arms
  const A = {}; for (const sx of [1, -1]) { const k = sx > 0 ? 'L' : 'R'; A['u' + k] = limb(0.17, 0.17, jM); A['f' + k] = limb(0.16, 0.16, jM); A['c' + k] = new THREE.Mesh(BG(0.18, 0.06, 0.18), trimM); A['h' + k] = new THREE.Mesh(BG(0.16, 0.17, 0.16), sM); body.add(A['u' + k], A['f' + k], A['c' + k], A['h' + k]); }
  body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const shoulder = (sx) => V(sx * 0.37, 0.2 + 0.5, 0.0), hands = { rest: (sx) => V(sx * 0.47, 0.29, 0.37) };
  // set({ turn 弧度（頭往左＋）, clap 0–1, cheer 0–1, t, mood }) / pose per frame
  function set({ turn = 0, clap = 0, cheer = 0, t = 0, mood = 'smile' } = {}) {
    headG.rotation.y = turn * 0.75; torsoG.rotation.y = turn * 0.25; faceM.map = mood === 'open' ? fOpen : fSmile;
    const ph = Math.abs(Math.sin((t + seed * 0.37) * 9)), torsoQ = torsoG.quaternion;
    for (const sx of [1, -1]) { const k = sx > 0 ? 'L' : 'R', sh = shoulder(sx).sub(V(0, 0.2, 0)).applyQuaternion(torsoQ).add(V(0, 0.2, 0));
      let hand = hands.rest(sx);
      const clapP = V(sx * (0.035 + 0.12 * ph), 0.78, 0.36).applyQuaternion(torsoQ), cheerP = V(sx * 0.7, 1.66, 0.12 + 0.05 * Math.sin(t * 6 + sx)).applyQuaternion(torsoQ);
      hand = hand.lerp(clapP, clap).lerp(cheerP, cheer);
      const pole = V(sx * 1, -0.6 + 0.9 * cheer, -0.4), el = ik2(sh, hand, 0.31, 0.29, pole);
      placeLimb(A['u' + k], sh, el); const wr = hand.clone().sub(el).normalize().multiplyScalar(0.27).add(el); placeLimb(A['f' + k], el, wr);
      A['c' + k].position.copy(wr); A['c' + k].quaternion.copy(A['f' + k].quaternion); A['h' + k].position.copy(hand.clone().sub(el).normalize().multiplyScalar(0.36).add(el)); A['h' + k].quaternion.copy(A['f' + k].quaternion); }
  }
  set({}); return { root, set, s, head: headG };
}

// 全校 3×2 區：前排 1–3 年級、後排 4–6 年級（從觀眾看過去左到右）；每個年級 3 寬 × 4 深。
// The school in a 3×2 grid: grades 1–3 in front, 4–6 behind (left to right as seen by the kids); each grade 3 wide × 4 deep.
// front＝第一排的位置；facing＝面向（弧度，0 面向 +z）；skip(g, row, col) 回傳 true 的位子留給 Ken、水鈴 / reserved seats.
export function buildCrowd(scene, { front = V(0, 0, 0), facing = Math.PI, dx = 1.35, dz = 1.5, aisle = 1.6, gap = 1.7, skip = () => false } = {}) {
  const kids = [], seats = [], fw = V(Math.sin(facing), 0, Math.cos(facing)), left = V(fw.z, 0, -fw.x);   /* 小朋友的左手方向 / the kids' left */
  const blockW = 3 * dx;
  for (let g = 1; g <= 6; g++) {
    const col = (g - 1) % 3, back = g > 3, size = [0.8, 0.84, 0.88, 0.92, 0.96, 1.0][g - 1];
    for (let row = 0; row < 4; row++) for (let c = 0; c < 3; c++) {
      const across = (col - 1) * (blockW + aisle) + (c - 1) * dx, depth = row * dz + (back ? 4 * dz + gap : 0);
      const pos = front.clone().add(left.clone().multiplyScalar(-across)).sub(fw.clone().multiplyScalar(depth));   /* 左到右＝1、2、3：小朋友的左邊在 −across / grade 1 on the kids' left */
      seats.push({ g, row, c, pos });
      if (skip(g, row, c)) continue;
      const seed = g * 100 + row * 10 + c, k = makeKid(seed, size, { girl: (seed * 7) % 3 === 0 });
      k.root.position.copy(pos); k.root.rotation.y = facing; scene.add(k.root); kids.push({ ...k, g, row, c, seed });
    }
  }
  return { kids, seats };
}
