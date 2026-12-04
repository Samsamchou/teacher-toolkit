// hold.js — 骨架角色拿東西的「真實拿法」：手真的碰到道具、但不穿過去。都在 ch.play() 之後呼叫。
// Real-world holds for rigged characters: the hand truly touches the prop without passing through it. Call after ch.play().
//   const G = solveSideGrip(ch, obj, opts)     開場算一次：兩手握左右邊緣時，手腕相對道具要放哪裡
//   sideGrip(ch, obj, G, g)                    每格：把兩手擺上去（g＝0–1 到位程度），道具跟著手的實際位置微調
//   const R = solveRodGrip(ch, side, obj, opts)／rodGrip(ch, side, obj, R, wrist, g, yaw)   單手握直桿
//
// 12/01 的教訓：原本用估計的「手掌半厚」決定距離，俯視一看手和地圖之間有約 5 公分空隙；外框接觸檢查卻說間隙 0。
// 現在用真正的頂點算：手和道具都切成小格，逐格比「手的最裡面」和「道具的最外面」，推到最近的那一格剛好碰到。
// Contact is solved from real vertices: hand and prop are binned into cells and the hand is pushed in until the closest cell just touches.
import * as THREE from 'three';
import { armIK, orientHand, curlFingers, splayThumb, skinnedWorld } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const FING = ['Index', 'Middle', 'Ring', 'Pinky'], CELL = 0.018, CLEAR = 0.003;
const bname = (o, i) => { const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight; let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } return o.skeleton.bones[bi].name.replace(/^mixamorig:?/, ''); };
function handVerts(ch, side) {   /* 這一格手的頂點（世界座標）和所屬骨頭 / the posed hand's vertices and their bones */
  ch.inner.updateWorldMatrix(true, true); const out = []; ch._hv ||= {};
  const list = (ch._hv[side] ||= (() => { const L = []; ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i++) { const b = bname(o, i); if (b.startsWith(side + 'Hand')) L.push([o, i, b]); } }); return L; })());
  for (const [o, i, b] of list) { const p = V(); skinnedWorld(o, i, p); out.push({ p, b }); } return out;
}
function propVerts(obj) {   /* 道具頂點（相對道具中心、道具自己的軸，含縮放）/ prop vertices in the prop's own axes */
  obj.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().compose(obj.getWorldPosition(V()), obj.getWorldQuaternion(new THREE.Quaternion()), V(1, 1, 1)).invert(), out = [];
  obj.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || (o.material && o.material.visible === false)) return; const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), pa = o.geometry.attributes.position, idx = o.geometry.index ? o.geometry.index.array : null, cnt = idx ? idx.length : pa.count;
    for (let i = 0; i + 2 < cnt; i += 3) { const t = [0, 1, 2].map(j => V().fromBufferAttribute(pa, idx ? idx[i + j] : i + j).applyMatrix4(m)); out.push(...t, t[0].clone().add(t[1]).add(t[2]).multiplyScalar(1 / 3)); } });
  return out;
}
// 手指回到靜止姿勢（待機動作會動手指，不歸零的話每格手形都不一樣）/ reset the fingers so the hand shape is identical every frame
function restFingers(ch, side, g) { for (const n in ch.bones) if (n.startsWith(side + 'Hand') && n !== side + 'Hand') ch.bones[n].quaternion.slerp(ch.restLocal[n].q, g); }
function poseSide(ch, side, wrist, ex, ez, g, o) {
  const sx = side === 'Right' ? -1 : 1;
  armIK(ch, side, wrist, o.up ? ex.clone().multiplyScalar(sx * 1.3).add(V(0, -0.6, 0)).addScaledVector(ez, -0.4) : V(sx * 0.35, -1, -0.2), g); orientHand(ch, side, o.up ? ez.clone().multiplyScalar(0.35).add(V(0, 1, 0)) : ez, ex.clone().multiplyScalar(-sx), g); restFingers(ch, side, g); splayThumb(ch, side, o.splay * g); if (o.wrap) curlFingers(ch, side, [0, o.curl * g, 0]);
}

// wrap：薄的東西（信、地圖）四指繞到正面、拇指在背面；false＝厚的東西兩掌夾住兩側。y＝握在中心上下多少
export function solveSideGrip(ch, obj, { wrap = true, curl = 78, splay = 45, y = -0.03, up = false, z = 0 } = {}) {   /* up＝手指朝上（要把東西往前按進洞裡時，指尖才不會先撞到）；z＝手往後挪多少 / fingers up for pushing a prop forward into a slot */
  const o = { wrap, curl, splay, y, up }, keepQ = obj.quaternion.clone(), keepP = obj.position.clone(), rootQ = ch.root.rotation.y; ch.root.rotation.y = 0;
  obj.quaternion.identity(); const PV = propVerts(obj), ex = V(1, 0, 0), ez = V(0, 0, 1); let T = 0; for (const p of PV) T = Math.max(T, Math.abs(p.z));
  const res = { opts: o };
  for (const side of ['Right', 'Left']) { const sx = side === 'Right' ? -1 : 1;
    ch.play('idle', 0); const w0 = ch.bones[side + 'Arm'].getWorldPosition(V()).add(V(sx * 0.02, -0.2, 0.34)); poseSide(ch, side, w0, ex, ez, 1, o);
    const wr = ch.bones[side + 'Hand'].getWorldPosition(V()), hv = handVerts(ch, side).map(h => ({ r: h.p.clone().sub(wr), b: h.b })), mean = (k) => hv.reduce((a, h) => a + h.r[k], 0) / hv.length, oy = y - mean('y');
    /* 道具外緣圖：每個 (y,z) 小格最外面的 x（往外的一側）/ the prop's outermost x per (y,z) cell */
    const M = new Map(), key = (a, b) => a * 4096 + b; for (const p of PV) { const a = Math.floor(p.y / CELL) + 2048, b = Math.floor(p.z / CELL) + 2048; for (let da = (wrap ? -1 : 0); da <= (wrap ? 1 : 0); da++) for (let db = 0; db <= 0; db++) { const k = key(a + da, b + db), v = M.get(k), q = p.x * sx; if (v === undefined || q > v) M.set(k, q); } }
    const solve = (oz) => { let need = -1e9, n = 0; for (const h of hv) { const a = Math.floor((oy + h.r.y) / CELL) + 2048, b = Math.floor((oz + h.r.z) / CELL) + 2048, P = M.get(key(a, b)); if (P === undefined) continue; n++; need = Math.max(need, P - h.r.x * sx); } return { need: need + CLEAR, n }; };   /* 手腕在外側的距離（sx 方向）*/
    let best = null; const z0 = -mean('z');
    const list = wrap ? Array.from({ length: 90 }, (_, i) => z0 - 0.2 + i * 0.0045) : [z0 + z];
    const reachZ = Math.max(...hv.map(h => h.r.z));
    for (const oz of list) { if (wrap && -oz < reachZ * 0.45) continue; /* 薄片要在手掌前半，不可以靠到手腕（前臂會插進去）/ keep the sheet in the front half of the hand */ const s = solve(oz); if (s.n < 8) continue; let front = 0, fg = 1e9, edge = -1e9; for (const p of PV) if (Math.abs(p.y - y) < 0.06) edge = Math.max(edge, p.x * sx);
      for (const h of hv) { const x = s.need + h.r.x * sx, z = oz + h.r.z; if (z > T + 0.002 && x < edge - 0.012) { front++; fg = Math.min(fg, z - T); } }
      const score = wrap ? Math.min(front, 260) - 3000 * Math.max(0, fg - 0.012) - 300 * Math.max(0, s.need - edge) : s.n; if (!best || score > best.score) best = { score, oz, need: s.need, front, fg }; }
    if (!best) throw new Error('solveSideGrip: no contact for ' + side); res[side] = { off: V(sx * best.need, oy, best.oz), front: best.front, gapFront: best.fg };
  }
  obj.quaternion.copy(keepQ); obj.position.copy(keepP); ch.root.rotation.y = rootQ; ch.play('idle', 0); return res;
}
// fit＝1：手到位後，道具跟著兩手實際位置的平均誤差移動（手搆不到時道具跟手走，不會離手）
// spread＝放手時兩手往外張開多少（四指繞在正面，不先張開的話東西往前移會穿過手指）/ how far the hands have opened outward on release
export function sideGrip(ch, obj, G, g, { fit = 1, spread = 0 } = {}) {
  if (g <= 0) return; const q = obj.quaternion, ex = V(1, 0, 0).applyQuaternion(q), ez = V(0, 0, 1).applyQuaternion(q), err = V();
  for (const side of ['Right', 'Left']) { const w = G[side].off.clone().add(V(side === 'Right' ? -spread : spread, 0, 0)).applyQuaternion(q).add(obj.position); poseSide(ch, side, w, ex, ez, g, G.opts); err.add(ch.bones[side + 'Hand'].getWorldPosition(V()).sub(w)); }
  const k = Math.max(0, Math.min(1, (g - 0.5) / 0.5)) * fit; if (k > 0) { obj.position.addScaledVector(err, 0.5 * k); obj.updateMatrixWorld(true); }
}

// 單手握直桿（拐杖糖）：掌心朝前、四指朝外、拇指朝上，桿子貼著掌心，四指往前彎包住（彎到快碰到桿子為止）。
// stick＝桿子中心在道具座標的 x；hold＝握的高度（道具座標 y）
export function solveRodGrip(ch, side, obj, { stick = 0, hold = -0.3, splay = 30, hits, palmOnly = false } = {}) {
  const sx = side === 'Right' ? -1 : 1, keepQ = obj.quaternion.clone(), keepP = obj.position.clone(), rootR = ch.root.rotation.y; ch.root.rotation.y = 0; obj.quaternion.identity();
  const f = V(sx, 0, 0), n = V(0, 0, 1), PV = propVerts(obj), w = ch.bones[side + 'Arm'].getWorldPosition(V()).add(V(sx * 0.3, -0.1, 0.36));
  const pose = (c) => { ch.play('idle', 0); armIK(ch, side, w, V(sx * 0.35, -1, -0.2), 1); orientHand(ch, side, f, n, 1); restFingers(ch, side, 1); splayThumb(ch, side, splay); curlFingers(ch, side, c); };
  pose([0, 0, 0]); const wr = ch.bones[side + 'Hand'].getWorldPosition(V()), hv = handVerts(ch, side).map(h => ({ r: h.p.clone().sub(wr), b: h.b }));
  const k1 = FING.reduce((a, m) => a + ch.bones[side + 'Hand' + m + '1'].getWorldPosition(V()).sub(wr).x, 0) / 4, my = FING.reduce((a, m) => a + ch.bones[side + 'Hand' + m + '1'].getWorldPosition(V()).sub(wr).y, 0) / 4;
  /* 桿子中心在手的 x：指根再往手腕一點；y：握點對齊指根中心 / the stick sits just behind the knuckles */
  const cx = k1 * 0.8 - stick, cy = my - hold, M = new Map(), key = (a, b) => a * 4096 + b;
  for (const p of PV) { const a = Math.floor((p.x + cx) / CELL) + 2048, b = Math.floor((p.y + cy) / CELL) + 2048; for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) { const k = key(a + da, b + db), v = M.get(k); if (v === undefined || p.z < v) M.set(k, p.z); } }
  let dz = -1e9, lim = ''; for (const h of hv) { if ((palmOnly ? /Thumb/ : /Thumb[23]$/).test(h.b)) continue; const P = M.get(key(Math.floor(h.r.x / CELL) + 2048, Math.floor(h.r.y / CELL) + 2048)); if (P !== undefined && h.r.z - P > dz) { dz = h.r.z - P; lim = h.b; } }   /* palmOnly：整隻拇指都不算（手套拇指根很厚，會把桿子推到掌心前 12 公分，12/03 彩蛋）/ ignore the whole thumb */
  const off = V(cx, cy, dz + CLEAR); let curl = [0, 0, 0];
  for (let a = 84; a >= 0; a -= 6) { pose([a * 0.25, a, a * 0.5]); obj.position.copy(ch.bones[side + 'Hand'].getWorldPosition(V())).add(off); obj.updateMatrixWorld(true); if (hits(ch, obj).n < 4) { curl = [a * 0.25, a, a * 0.5]; break; } }
  obj.quaternion.copy(keepQ); obj.position.copy(keepP); ch.root.rotation.y = rootR; ch.play('idle', 0); return { off, curl, splay, lim };
}
// yaw＝道具和手一起轉的角度；回傳道具應該在的位置（手腕實際位置＋固定偏移）
export function rodGrip(ch, side, R, wrist, g, yaw = 0, pitch = 0) {   /* pitch＝桿子往前傾的弧度（拿火柴往前伸）/ lean the rod forward */
  const sx = side === 'Right' ? -1 : 1, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); armIK(ch, side, wrist, V(sx * 0.35, -1, -0.2).applyAxisAngle(V(0, 1, 0), yaw), g); orientHand(ch, side, V(sx, 0, 0).applyQuaternion(q), V(0, 0, 1).applyQuaternion(q), g); restFingers(ch, side, g); splayThumb(ch, side, R.splay * g); curlFingers(ch, side, R.curl.map(a => a * g));
  return ch.bones[side + 'Hand'].getWorldPosition(V()).add(R.off.clone().applyQuaternion(q));
}

// 手掌平貼牆面（摸門）：f＝手指方向、n＝掌心方向（世界座標，朝牆）、at＝手腕大概的位置；往 n 方向推到最近的頂點剛好碰到 targets。回傳手腕要到的位置。
// Flat palm on a surface: push the wrist along n until the closest hand vertex just touches one of the target meshes.
export function solvePress(ch, side, at, f, n, targets, pole, palm = n) {   /* palm 另外給＝用指尖碰 / pass palm separately for a fingertip touch */
  const w = at.clone(); armIK(ch, side, w, pole, 1); orientHand(ch, side, f, palm, 1); restFingers(ch, side, 1); const rc = new THREE.Raycaster(); let best = 1e9; rc.far = 3; const d = n.clone().normalize();
  for (const m of targets) m.updateWorldMatrix(true, false);
  const hv = handVerts(ch, side); for (let i = 0; i < hv.length; i += 3) { rc.set(hv[i].p.clone().addScaledVector(d, -0.6), d); const h = rc.intersectObjects(targets, false)[0]; if (h) best = Math.min(best, h.distance - 0.6); }
  if (best > 1e8) throw new Error('solvePress: no surface'); return ch.bones[side + 'Hand'].getWorldPosition(V()).addScaledVector(d, best - CLEAR);
}
export function flatHand(ch, side, w, f, n, pole, g = 1) { armIK(ch, side, w, pole, g); orientHand(ch, side, f, n, g); restFingers(ch, side, g); }
