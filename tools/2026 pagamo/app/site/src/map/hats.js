// 圖鑑帽子：斗笠、紅頭巾、站長帽。全部用程式做，掛在頭的骨頭上，跟著走路、歡呼、搖頭一起動。
// 大小不是猜的：先取出「頭骨控制的頂點」（含頭髮、護目鏡、耳機），帽子照這些頂點的實際外形包住，所以不會穿過頭，也不會浮在空中。
// 長度單位和地圖相同（角色高約 1.1）；頭的座標系：x 右、y 上（0＝下巴）、z 前，原點在頭的正中央下方。
import * as THREE from "three";
import { merge, paint } from "./util.js";

export const HAT_IDS = ["strawhat", "redscarf", "stationcap"];
const N = 40; // 一圈分幾格
// y＝帽緣高度、z＝前後位置、tilt＝往後仰的角度、R＝斗笠半徑、m＝和頭的距離
// tuck：戴帽子時把太高的造型（圳寶的頭燈、水鈴的水滴髮尖和稻穗尖）收進帽子裡，只改顯示，不改模型檔
const clampTo = (v, y, k) => (v > y ? y + (v - y) * k : v);
const FIT = {
  ken: {
    strawhat: { y: 0.158, z: -0.006, tilt: -0.16, R: 0.215, m: 0.008 }, redscarf: { y: 0.132, z: -0.004, tilt: -0.4, m: 0.005 }, stationcap: { y: 0.152, z: -0.004, tilt: -0.2, m: 0.006, flare: 1.2, h: 0.085 },
    skip: (p) => p[2] > 0.082 && p[1] < 0.178, // 護目鏡留在布巾外面
  },
  zunbo: {
    strawhat: { y: 0.286, z: 0, tilt: 0.01, roll: 0.06, R: 0.4, m: 0.012 }, redscarf: { y: 0.262, z: 0, tilt: -0.22, roll: 0.06, m: 0.009 }, stationcap: { y: 0.3, z: -0.004, tilt: -0.1, roll: 0.06, m: 0.01, flare: 1.13, h: 0.15 },
    skip: (p) => Math.abs(p[0]) > 0.236, // 兩側耳機
    tuck(p) { if (p[1] > 0.335 && p[2] > -0.04 && Math.abs(p[0] + 0.025) < 0.125) { const k = p[1] > 0.365 ? 0.25 : 0.7; p[0] = -0.02 + (p[0] + 0.02) * k; p[2] = 0.04 + (p[2] - 0.04) * k; p[1] = clampTo(p[1], 0.335, 0.04); } },
  },
  shuiling: {
    strawhat: { y: 0.328, z: -0.01, tilt: -0.04, R: 0.32, m: 0.01 }, redscarf: { y: 0.275, z: -0.004, tilt: -0.34, m: 0.007 }, stationcap: { y: 0.318, z: -0.01, tilt: -0.12, m: 0.008, flare: 1.12, h: 0.12 },
    skip: (p) => Math.abs(p[0]) > 0.185, // 兩側稻穗別在布巾外面
    tuck(p) {
      if (Math.abs(p[0]) < 0.07 && p[2] > 0.1 && p[1] > 0.3) { p[2] = clampTo(p[2], 0.1, 0.35); p[1] = clampTo(p[1], 0.3, 0.3); } // 額頭上翹起來的一小撮
      else if (Math.abs(p[0]) > 0.125 && p[1] > 0.25) p[1] = clampTo(p[1], 0.25, 0.4); // 稻穗尖往下收
      else if (p[1] > 0.385) { const t = Math.min(1, (p[1] - 0.385) / 0.06); p[0] *= 1 - 0.75 * t; p[2] *= 1 - 0.6 * t; p[1] = clampTo(p[1], 0.385, 0.1); } // 髮尖收進帽子
    },
  },
};

/** 取出頭的頂點。s＝幾何座標 → 地圖長度的倍率 */
function headOf(c) {
  const heads = []; let mesh = null;
  c.model.traverse((m) => { if (m.isSkinnedMesh && (!mesh || m.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = m; });
  const sk = mesh.skeleton, hi = sk.bones.indexOf(c.head), ids = new Set(sk.bones.map((b, i) => (/Head/.test(b.name) ? i : -1)).filter((i) => i >= 0));
  const toBone = new THREE.Matrix4().multiplyMatrices(sk.boneInverses[hi], mesh.bindMatrix); // 幾何座標 → 頭骨座標
  c.head.updateWorldMatrix(true, false);
  const up = new THREE.Vector3().setFromMatrixColumn(new THREE.Matrix4().multiplyMatrices(c.head.matrixWorld, toBone), 1).length(), g0 = new THREE.Vector3().setFromMatrixScale(c.g.parent?.matrixWorld ?? new THREE.Matrix4()).y, s = up / (g0 || 1);
  const { position: p, skinIndex: a, skinWeight: w } = mesh.geometry.attributes, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < p.count; i++) {
    let t = 0; for (let k = 0; k < 4; k++) if (ids.has(a.getComponent(i, k))) t += w.getComponent(i, k);
    const v = [p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s]; if (t < 0.5) continue; heads.push({ i, v }); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], v[k]); mx[k] = Math.max(mx[k], v[k]); }
  }
  const o = [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2];
  return { mesh, toBone, s, o, pts: heads.map(({ i, v }) => ({ i, v: v.map((x, k) => x - o[k]) })), saved: p.clone() };
}

/** 頭髮有些三角形很大，只看頂點會漏掉中間鼓起來的地方：把大三角形的邊和中心也加進來 */
function fill(ix, at, pts) {
  if (!ix) return; const mid = (...l) => { const m = [0, 1, 2].map((k) => l.reduce((s, p) => s + p[k], 0) / l.length); m.skip = l.some((p) => p.skip); pts.push(m); }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 0.02;
  for (let t = 0; t < ix.count; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => pts[at.get(ix.getX(t + k))]); if (!a || !b || !c || !(far(a, b) || far(b, c) || far(c, a))) continue; mid(a, b, c); for (const [u, v] of [[a, b], [b, c], [c, a]]) { mid(u, v); mid(u, u, v); mid(u, v, v); } }
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const blur = (a, n) => { for (let k = 0; k < n; k++) { const b = a.slice(); for (let i = 0; i < a.length; i++) a[i] = (b[(i + a.length - 1) % a.length] + b[i] * 2 + b[(i + 1) % a.length]) / 4; } return a; };
/** 一圈一圈的點 → 三角形；colors[j]＝第 j 圈到 j+1 圈的顏色 */
function rings(rows, colors, smooth = false) {
  const P = [], C = [], k = new THREE.Color();
  const tri = (a, b, c, col) => { for (const v of [a, b, c]) { P.push(...v); C.push(col.r, col.g, col.b); } };
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const n = (i + 1) % N; k.set(typeof colors[j] === "function" ? colors[j](i) : colors[j]); tri(rows[j][i], rows[j][n], rows[j + 1][n], k); tri(rows[j][i], rows[j + 1][n], rows[j + 1][i], k); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return smooth ? soften(g) : g;
}
/** 同一個位置的頂點共用法線：布面看起來是圓的，不是一片一片 */
function soften(g) {
  const p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = (i) => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) ?? [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); sum.set(k, s); }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i)), l = Math.hypot(...s) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); } return g;
}
const ang = (i) => (i / N) * Math.PI * 2; // 0＝正前方

function straw(f, pts) { // 圓錐斗笠：高度由頭髮決定，保證裝得下
  let h = f.R * 0.56; for (const [x, y, z] of pts) if (y > 0) h = Math.max(h, (y + f.m * 1.6) / (1 - Math.min(0.9, (Math.hypot(x, z) + f.m) / f.R)));
  const prof = [[1, -0.012], [1.005, 0.0], [0.985, 0.012], [0.84, 0.16], [0.68, 0.325], [0.52, 0.49], [0.36, 0.655], [0.2, 0.82], [0.08, 0.95], [0.0, 1]], at = ([r, y], lift = 0) => Array.from({ length: N }, (_, i) => [Math.sin(ang(i)) * r * f.R, (y <= 0.012 ? y * f.R : y * h) + lift, Math.cos(ang(i)) * r * f.R]);
  const weave = (a, b) => (i) => (i % 2 ? a : b);
  const out = rings(prof.map((p) => at(p)), ["#a9762b", "#b98534", weave("#e9c877", "#dfb963"), weave("#d9b15a", "#e3bf6c"), weave("#ecce82", "#e2be69"), weave("#d9b15a", "#e3bf6c"), weave("#ecce82", "#e2be69"), "#c99a45", "#b98534"]);
  const inn = rings([[0.0, 1], [0.36, 0.655], [0.68, 0.325], [1, -0.012]].map((p) => at(p, p[1] > 0.5 ? -0.006 : p[1] > 0.1 ? -0.004 : 0)), ["#a97f3c", "#b88d46", "#c39a50"]);
  const band = new THREE.TorusGeometry(f.R * 0.35, f.R * 0.016, 5, 28).rotateX(Math.PI / 2).translate(0, h * 0.668, 0);
  return merge([out, inn, strip(paint(band, "#b23b2e"))]);
}
const strip = (g) => { for (const n of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(n)) g.deleteAttribute(n); return g.index ? g.toNonIndexed() : g; };

function scarf(f, pts) { // 布巾：一層一層貼著頭包上去（只會比頭大），後面打結，兩條布尾貼著後腦垂下
  const own = pts.filter((p) => !p.skip).map(([x, y, z]) => ({ a: Math.atan2(x, z), r: Math.hypot(x, z), y })).sort((p, q) => q.y - p.y), top = own[0].y + f.m, T = [0, 0.1, 0.24, 0.4, 0.56, 0.7, 0.82, 0.91, 0.97, 1];
  const need = (i, y, w) => { let r = 0; for (const p of own) { if (p.y < y) break; if (p.r > r && Math.abs(wrap(p.a - ang(i))) < w) r = p.r; } return r; };
  const R0 = own.reduce((m, p) => Math.max(m, p.y > -0.01 ? p.r : 0), 0);
  const rad = T.map((t, j) => { const y = (j ? T[j - 1] : -0.06) * top, soft = blur(Array.from({ length: N }, (_, i) => need(i, y, 0.34)), 4); const low = j ? 0.5 * Math.sqrt(1 - T[j] * 0.97) : 0; return soft.map((v, i) => Math.max(v, need(i, y, 0.17), low * R0) + f.m); });
  const at = (j, add = 0, dy = 0) => rad[j].map((r, i) => [Math.sin(ang(i)) * (r + add), T[j] * top + dy, Math.cos(ang(i)) * (r + add)]), q = f.m * 0.8;
  const pole = Array.from({ length: N }, () => [0, top * 1.015, 0]);
  const cloth = rings([at(0, -f.m * 0.8, 0.004), at(0, 0, -f.m * 0.5), at(0, q, 0.002), at(1, q), at(2, q * 0.8), at(2, 0, 0.002), at(3), at(4), at(5), at(6), at(7), at(8), at(9), pole],
    ["#7d1813", "#a3241c", "#d93c30", "#e24a3d", "#a3241c", "#cb362b", "#d0392e", "#d63e33", "#d94236", "#db4539", "#dd483c", "#dd483c", "#dd483c"], true);
  // 結和布尾：放在後腦最外側
  const R = rad[0][N / 2] + q, W = Math.max(0.028, R * 0.2), L = R * 0.95; let back = R; for (const [x, y, z] of pts) if (Math.abs(x) < W * 2.2 && y < 0.02 && y > -L) back = Math.max(back, -z + f.m);
  const knot = paint(new THREE.IcosahedronGeometry(W * 0.6, 1).scale(1.1, 0.9, 0.75).translate(0, W * 0.3, -R - W * 0.2), "#b52a22");
  const ear = (s) => paint(new THREE.IcosahedronGeometry(W * 0.78, 1).scale(1.3, 0.6, 0.42).rotateZ(s * 0.5).translate(s * W * 1.1, W * 0.7, -R - W * 0.14), "#d93c30");
  const tail = (s) => { const g = new THREE.BoxGeometry(W * 1.15, L, W * 0.16, 1, 4, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / L; p.setX(i, p.getX(i) * (0.5 + t * 0.7) + s * W * (0.2 + t * 0.85)); p.setY(i, W * 0.2 - t * L * (s > 0 ? 1 : 0.84)); p.setZ(i, p.getZ(i) - R - W * 0.3 - (back - R) * Math.sin(Math.min(1, t * 1.3) * Math.PI / 2) - t * W * 0.25); } return paint(g, s > 0 ? "#cf382d" : "#c02f26", true); };
  return merge([cloth, ...[knot, ear(1), ear(-1), tail(1), tail(-1)].map(strip)]);
}

function cap(f, pts) { // 大盤帽：帽圈照頭圍做，上面外擴，前面有帽簷和徽章
  const inBand = pts.filter((p) => p[1] > -0.004 && p[1] < f.h * 0.55), need = (i, w) => { let r = 0; for (const [x, , z] of inBand) if (Math.abs(wrap(Math.atan2(x, z) - ang(i))) < w) r = Math.max(r, Math.hypot(x, z)); return r; };
  const soft = blur(Array.from({ length: N }, (_, i) => need(i, 0.6)), 6), r0 = soft.map((v, i) => Math.max(v, need(i, 0.16)) + f.m), big = Math.max(...r0);
  let top = f.h; for (const [x, y, z] of pts) if (y > 0 && Math.hypot(x, z) < big) top = Math.max(top, y + f.m * 1.5);
  const at = (k, y, add = 0) => Array.from({ length: N }, (_, i) => { const r = r0[i] * k + add, u = Math.cos(ang(i)); return [Math.sin(ang(i)) * r, y + (y > top * 0.5 ? u * top * 0.1 * k : 0), Math.cos(ang(i)) * r]; }); // 前面稍微高一點
  const b = top * 0.46, navy = "#27488a", crown = rings([at(1, -0.004, -f.m * 0.6), at(1, -0.004, 0.002), at(1, b * 0.16, 0.002), at(1, b * 0.16, 0), at(1, b * 0.84, 0), at(1, b * 0.84, 0.003), at(1, b, 0.003), at(f.flare, top * 0.8), at(f.flare * 1.01, top * 0.88), at(f.flare * 0.93, top * 0.985), at(0.5, top * 1.05), at(0, top * 1.06)],
    ["#16202b", "#f2b632", "#f2b632", "#c8372d", "#f2b632", "#f2b632", "#1f3a70", "#f2b632", navy, "#2e539c", "#2e539c"]);
  // 帽簷：正前方左右各 66 度，往前伸再往下彎
  const P = [], C = [], k = new THREE.Color(), n = 16, A = 1.15, rAt = (t) => { const x = ((t / (Math.PI * 2)) * N + N) % N, i = Math.floor(x); return r0[i % N] + (r0[(i + 1) % N] - r0[i % N]) * (x - i); };
  const v = (i, o, d) => { const t = -A + (2 * A * i) / n, e = Math.cos((t / A) * (Math.PI / 2)) ** 0.6, r = rAt(t) - 0.002 + o * big * 0.5 * e; return [Math.sin(t) * r, 0.004 - o * big * 0.16 * e - d, Math.cos(t) * r]; };
  const quad = (a, b2, c, d, col) => { k.set(col); for (const p of [a, b2, c, a, c, d]) { P.push(...p); C.push(k.r, k.g, k.b); } };
  for (let i = 0; i < n; i++) { for (const [o0, o1, col] of [[0, 0.5, "#1c2733"], [0.5, 0.9, "#26333f"], [0.9, 1, "#f2b632"]]) quad(v(i, o0, 0), v(i, o1, 0), v(i + 1, o1, 0), v(i + 1, o0, 0), col); quad(v(i, 1, 0), v(i, 1, big * 0.03), v(i + 1, 1, big * 0.03), v(i + 1, 1, 0), "#c48f1a"); quad(v(i, 1, big * 0.03), v(i, 0, big * 0.03), v(i + 1, 0, big * 0.03), v(i + 1, 1, big * 0.03), "#10181f"); }
  const visor = new THREE.BufferGeometry(); visor.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); visor.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); visor.computeVertexNormals();
  const z = r0[0] * (1 + (f.flare - 1) * 0.35), s = big * 0.2, badge = paint(new THREE.CylinderGeometry(s, s, s * 0.5, 12).rotateX(Math.PI / 2).translate(0, b * 0.86, z), "#f7c53b"), dot = paint(new THREE.SphereGeometry(s * 0.52, 8, 6).translate(0, b * 0.86, z + s * 0.22), "#fff3c4");
  return merge([crown, visor, strip(badge), strip(dot)]);
}

const MAKE = { strawhat: straw, redscarf: scarf, stationcap: cap };
/** c＝avatar.js build() 的結果。傳回 set(hatId|null)；第一次戴才計算，之後直接切換 */
export function hatRack(c) {
  if (!c.head) return () => {};
  let H = null, on = null; const made = new Map();
  function make(id) {
    H ??= headOf(c); const A = FIT[c.name], f = A[id], rot = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(f.tilt, 0, f.roll ?? 0)), M = new THREE.Matrix4().makeTranslation(f.x ?? 0, f.y, f.z).multiply(rot), inv = M.clone().invert(), V = new THREE.Vector3();
    const shown = H.pts.map(({ i, v }) => { const p = [...v]; A.tuck?.(p, id); return { i, p }; }), pts = shown.map(({ p }) => { const q = V.set(...p).applyMatrix4(inv).toArray(); q.skip = !!A.skip?.(p); return q; });
    fill(H.mesh.geometry.index, new Map(shown.map(({ i }, n) => [i, n])), pts);
    const mesh = new THREE.Mesh(MAKE[id](f, pts), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x1a1a1a })); mesh.name = `hat:${id}`; mesh.frustumCulled = false;
    // 帽子座標 → 頭的座標 → 幾何座標 → 頭骨座標
    mesh.matrixAutoUpdate = false; mesh.matrix.copy(H.toBone).multiply(new THREE.Matrix4().makeScale(1 / H.s, 1 / H.s, 1 / H.s)).multiply(new THREE.Matrix4().makeTranslation(...H.o)).multiply(M); mesh.visible = false; c.head.add(mesh);
    return { mesh, shown: A.tuck ? shown : null, pts };
  }
  return (id) => {
    if (!HAT_IDS.includes(id)) id = null; if (id === on) return; on = id; for (const h of made.values()) h.mesh.visible = false;
    if (id && !made.has(id)) made.set(id, make(id)); if (!H) return;
    const p = H.mesh.geometry.attributes.position, h = id ? made.get(id) : null;
    if (FIT[c.name].tuck) { for (const { i } of H.pts) p.setXYZ(i, H.saved.getX(i), H.saved.getY(i), H.saved.getZ(i)); if (h) for (const { i, p: v } of h.shown) p.setXYZ(i, (v[0] + H.o[0]) / H.s, (v[1] + H.o[1]) / H.s, (v[2] + H.o[2]) / H.s); p.needsUpdate = true; }
    if (h) h.mesh.visible = true;
  };
}
