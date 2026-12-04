// sack.js — 年輕 Santa 的大紅袋＋6 小袋糖果（寫 1–6 年級）。程式方塊，不花 Tripo。
// Young Santa's big red sack with six candy bags labelled 1–6 (code-built voxels).
// 真實拿法：一隻手抓住收起來的袋口、袋子掛在同側肩膀後面；放下時鬆手，袋口打開，看得到 6 小袋糖果。
// Real carry: one hand grips the gathered neck, the sack hangs behind that shoulder; when it is set down the hand lets go and the mouth opens.
// 袋子自己的座標：底部中心在原點、往 +y 長；neckTop()＝抓的位置（袋口最上面）/ sack space: bottom centre at the origin; neckTop() is the grip point.
import * as THREE from 'three';
import { pixTex, noisy, px, rng } from './voxel.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function makeSack({ h = 1.6 } = {}) {
  const root = new THREE.Group(); root.name = 'sack';
  const red = new THREE.MeshStandardMaterial({ map: pixTex(16, 16, (g) => { noisy(g, 16, 16, '#c3242c', 0.08, 91); for (let y = 2; y < 16; y += 5) for (let x = 0; x < 16; x += 2) px(g, x, y, '#9c1a22'); }, 'sackRed'), roughness: 0.95 });
  const redD = new THREE.MeshStandardMaterial({ map: pixTex(16, 16, (g) => noisy(g, 16, 16, '#9e1a22', 0.08, 92), 'sackRedD'), roughness: 0.95 });
  const gold = new THREE.MeshStandardMaterial({ color: '#e6b437', roughness: 0.5 });
  const B = (w, hh, d, x, y, z, m, name = 'sack-part') => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; b.name = name; return b; };
  // 袋身：一層一層方塊疊成圓圓的袋子 / the body: stacked boxes for a rounded sack
  const body = new THREE.Group(); root.add(body); const W = h * 0.72;
  const rows = [[0.62, 0.06], [0.86, 0.16], [1.0, 0.3], [1.0, 0.46], [0.94, 0.6], [0.8, 0.72]];
  rows.forEach(([k, y], i) => body.add(B(W * k, h * 0.16, W * k * 0.86, 0, h * y, 0, i % 2 ? red : redD)));
  // 收起來的袋口（closed）：細脖子＋金繩 / the gathered neck with a gold rope
  const neck = new THREE.Group(); root.add(neck);
  neck.add(B(W * 0.36, h * 0.12, W * 0.32, 0, h * 0.84, 0, red), B(W * 0.24, h * 0.1, W * 0.22, 0, h * 0.94, 0, redD), B(W * 0.4, h * 0.035, W * 0.36, 0, h * 0.9, 0, gold, 'sack-rope'), B(W * 0.3, h * 0.06, W * 0.28, 0, h * 1.01, 0, red));
  // 打開的袋口（open）：方形袋緣＋露出 6 小袋糖果 / the open mouth: a square rim and the candy bags inside
  const open = new THREE.Group(); root.add(open); const RW = W * 0.82, RY = h * 0.8;
  for (const [w, d, x, z] of [[RW, 0.12, 0, RW * 0.43], [RW, 0.12, 0, -RW * 0.43], [0.12, RW * 0.86, RW * 0.45, 0], [0.12, RW * 0.86, -RW * 0.45, 0]]) open.add(B(w, h * 0.1, d, x, RY, z, red, 'sack-rim'));
  open.add(B(RW * 0.9, 0.04, RW * 0.8, 0, RY - h * 0.02, 0, redD, 'sack-inside'));
  const bags = []; const COL = ['#ff5a6a', '#ffb43a', '#ffe14a', '#5ad06a', '#4ab4ff', '#b47aff'];
  for (let k = 0; k < 6; k++) { const bg = candyBag(k + 1, COL[k], h * 0.34); const col = k % 3, row = (k / 3) | 0; bg.position.set((col - 1) * RW * 0.29, RY - h * 0.12 + (row ? h * 0.1 : 0), (row ? -1 : 1) * RW * 0.17); bg.rotation.y = (col - 1) * -0.25 + (row ? Math.PI : 0) * 0; open.add(bg); bags.push(bg); }
  // gather 1＝收起來（抓著）、0＝打開（放下鬆手）/ gather 1 = closed in the hand, 0 = open on the floor
  function set({ gather = 1, carry = false } = {}) { neck.visible = gather > 0.5 && !carry; open.visible = gather <= 0.5;   /* carry：扛在肩上時袋口由場景畫成跨過肩膀的一段布 / when carried the scene draws the neck over the shoulder */ const up = (1 - gather) * h * 0.08; bags.forEach((b, i) => { b.position.y = RY - h * 0.12 + (i >= 3 ? h * 0.1 : 0) + up; }); }
  set({}); const neckTop = () => V(0, h * 0.96, 0), bodyTop = () => V(0, h * 0.8, 0);
  return { root, set, neckTop, bodyTop, h, W, bags, red };
}
// 一小袋糖果：透明袋子裡有彩色糖果、上面綁緞帶、前面白色牌子寫年級數字 / a clear candy bag with a ribbon and a white number tag
function candyBag(n, ribbon, h) {
  const g = new THREE.Group(); g.name = 'candybag-' + n; const w = h * 0.62, r = rng(n * 31);
  const clear = new THREE.MeshStandardMaterial({ color: '#dff2ff', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.45 });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.72, w * 0.6), clear); bag.position.y = h * 0.36; bag.name = 'candybag-clear'; g.add(bag);
  const candyCols = ['#ff4a5a', '#ffd23a', '#4ad07a', '#4aa8ff', '#ff8ad0', '#ff9a2a'];
  for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, w * 0.18, w * 0.2), new THREE.MeshStandardMaterial({ color: candyCols[(i + n) % 6], roughness: 0.4 })); c.position.set((r() - 0.5) * w * 0.6, h * (0.08 + r() * 0.5), (r() - 0.5) * w * 0.3); c.rotation.set(r(), r(), r()); c.name = 'candy'; g.add(c); }
  const neck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, h * 0.14, w * 0.3), clear); neck.position.y = h * 0.79; g.add(neck);
  const rib = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, h * 0.06, w * 0.36), new THREE.MeshStandardMaterial({ color: ribbon, roughness: 0.5 })); rib.position.y = h * 0.76; g.add(rib);
  for (const s of [-1, 1]) { const loop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.26, h * 0.1, w * 0.1), rib.material); loop.position.set(s * w * 0.2, h * 0.84, 0); loop.rotation.z = s * 0.5; g.add(loop); }
  // 數字牌：Comic Relief（film.html 先載入字型）/ the number tag in Comic Relief
  const tag = pixTex(64, 64, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 64); c.strokeStyle = ribbon; c.lineWidth = 6; c.strokeRect(3, 3, 58, 58); c.fillStyle = '#1f2a5a'; c.font = 'bold 50px "Comic Relief"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 32, 36); }, 'candytag' + n);
  tag.magFilter = THREE.LinearFilter; const tm = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.62, w * 0.62), new THREE.MeshStandardMaterial({ map: tag, roughness: 0.8 })); tm.position.set(0, h * 0.4, w * 0.31); tm.name = 'candytag'; g.add(tm);
  return g;
}
