// 樹、花旗木、作物、小房子、岩石、草叢、芒草、雲、小火車：全部用 InstancedMesh
import * as THREE from "three";
import { TILES, LANDMARKS } from "@shared/world.js";
import { hexToWorld, axialToOffset, key, neighbors } from "@shared/hex.js";
import { CORNER, hash2, noise2, blob, cyl, box, paint, merge, Tris, lod } from "./util.js";
import { heightAt, shared, railCurve, RIVER_Y, LAND_Y } from "./terrain.js";

// 受風的材質：越高擺越多
function windMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.uTime;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float wp = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5; transformed.x += sin(uTime * 1.3 + wp) * .035 * position.y * position.y; transformed.z += cos(uTime * 1.1 + wp) * .02 * position.y * position.y;
      #endif`);
  };
  return m;
}

const geos = {
  round: () => merge([cyl(0.05, 0.075, 0.4, 0, 0, 0, "#8a6242"), blob(0.3, 0, 0.62, 0, "#4d8038", "#93c158"), blob(0.21, 0.2, 0.5, 0.06, "#4d8038", "#8bbb52"), blob(0.2, -0.17, 0.52, 0.1, "#4a7c36", "#86b64e")]),
  tall: () => merge([cyl(0.045, 0.07, 0.4, 0, 0, 0, "#7d5a3e"), blob(0.27, 0, 0.5, 0, "#3f7340", "#6fa857", 1, 1), blob(0.21, 0, 0.8, 0, "#437a43", "#83b863", 1, 1.1)]),
  sakura: () => merge([cyl(0.05, 0.08, 0.42, 0, 0, 0, "#7a5548"), blob(0.3, 0, 0.66, 0, "#e58fb0", "#ffd9e6"), blob(0.23, 0.23, 0.55, 0.05, "#e084a8", "#ffcfe0"), blob(0.22, -0.21, 0.57, 0.08, "#e58fb0", "#ffe3ec"), blob(0.17, 0.02, 0.56, 0.24, "#ea9aba", "#ffe9f0")]),
  guava: () => merge([cyl(0.03, 0.045, 0.2, 0, 0, 0, "#9a7150"), blob(0.23, 0, 0.36, 0, "#5b8e3c", "#9cc95f", 1, 0.85),
    ...[[0.15, 0.26, 0.16], [-0.14, 0.27, 0.17], [0.02, 0.34, 0.24], [0.21, 0.36, 0.06], [-0.2, 0.38, 0.06]].map(([x, y, z]) => blob(0.05, x, y, z, "#c4dc7a", "#f0f7b8", 0))]),
  pomelo: () => merge([cyl(0.045, 0.06, 0.28, 0, 0, 0, "#8a6242"), blob(0.29, 0, 0.5, 0, "#3f7a35", "#79b04c", 1, 0.92),
    ...[[0.17, 0.36, 0.2], [-0.17, 0.4, 0.2], [0.02, 0.52, 0.28], [0.26, 0.5, 0.06], [-0.26, 0.52, 0.05]].map(([x, y, z]) => blob(0.07, x, y, z, "#e0bd3a", "#fbe98a", 0, 1.2))]),
  eggplant: () => merge([blob(0.125, 0, 0.17, 0, "#4f8a44", "#96c765", 1, 0.8),
    ...[[0.12, 0.1, 0.07], [-0.11, 0.1, 0.08], [0.01, 0.09, 0.14]].map(([x, y, z]) => paint(new THREE.OctahedronGeometry(0.05, 0).scale(1, 1.9, 1).translate(x, y, z), "#8a48bf"))]),
  furrow: () => { const T = new Tris(), a = new THREE.Color("#a3885a"), b = new THREE.Color("#c9b278"); // 一格四壟
    for (const [z, l] of [[-0.48, 0.56], [-0.16, 0.74], [0.16, 0.74], [0.48, 0.56]]) {
      const w = 0.11, h = 0.05; T.quad([-l, 0, z + w], [l, 0, z + w], [l * 0.97, h, z + 0.04], [-l * 0.97, h, z + 0.04], a, a, b, b); T.quad([-l * 0.97, h, z + 0.04], [l * 0.97, h, z + 0.04], [l * 0.97, h, z - 0.04], [-l * 0.97, h, z - 0.04], b); T.quad([l, 0, z - w], [-l, 0, z - w], [-l * 0.97, h, z - 0.04], [l * 0.97, h, z - 0.04], a, a, b, b);
    } return T.build(); },
  rock: () => paint(new THREE.IcosahedronGeometry(0.16, 0).scale(1.2, 0.75, 1), (x, y, z, o) => o.set(y > 0.02 ? "#c5bba6" : "#9c917c"), true),
  tuft: () => { const T = new Tris(), a = new THREE.Color("#7d9f45"), b = new THREE.Color("#c3dc7d"); for (let i = 0; i < 5; i++) { const t = i * 1.26, r = 0.045, x = Math.cos(t) * r, z = Math.sin(t) * r; T.tri([x - 0.014, 0, z], [x + 0.014, 0, z], [x * 2.3, 0.11 + (i % 2) * 0.04, z * 2.3], a, a, b, [0, 1, 0]); } return T.build(); },
  flower: () => merge([cyl(0.006, 0.006, 0.09, 0, 0, 0, "#7da04c", 3), paint(new THREE.IcosahedronGeometry(0.028, 0).translate(0, 0.1, 0), "#ffffff", true)]),
  reed: () => { const T = new Tris(), a = new THREE.Color("#93a055"), b = new THREE.Color("#c9c98a"), w = new THREE.Color("#fff6e6"), v = new THREE.Color("#e8d5bd"); // 溪邊芒草
    for (let i = 0; i < 7; i++) { const t = i * 0.9, x = Math.cos(t) * 0.07, z = Math.sin(t) * 0.07, h = 0.3 + (i % 3) * 0.06; T.tri([x - 0.012, 0, z], [x + 0.012, 0, z], [x * 2.6, h, z * 2.6], a, a, b, [0, 1, 0]); if (i % 2 === 0) T.tri([x * 2.2 - 0.03, h * 0.86, z * 2.2], [x * 2.2 + 0.03, h * 0.86, z * 2.2], [x * 3.4, h + 0.2, z * 3.4], v, v, w, [0, 1, 0]); } return T.build(); },
  cloud: () => merge([[1, 0, 0, 0], [0.74, 1.05, -0.08, 0.2], [0.66, -0.98, -0.1, 0.12], [0.6, 0.35, 0.02, 0.75], [0.52, -0.5, -0.04, 0.72], [0.4, 1.7, -0.12, 0.2]].map(([r, x, y, z], i) => blob(r, x, y, z, "#dfeef3", "#ffffff", i ? 1 : 2, 0.42))),
};
function house(wall, roof, dark) {
  const w = 0.5, d = 0.4, h = 0.3, T = new Tris(), R = new THREE.Color(roof), D = new THREE.Color(dark), W = new THREE.Color(wall);
  const x = w / 2 + 0.05, z = d / 2 + 0.06, y = h - 0.03, t = h + 0.2;
  T.quad([-x, y, z], [x, y, z], [x, t, 0], [-x, t, 0], D, D, R, R); T.quad([x, y, -z], [-x, y, -z], [-x, t, 0], [x, t, 0], D, D, R, R);
  T.quad([-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z], D);
  for (const s of [-1, 1]) { const A = [s * w / 2, h - 0.02, d / 2], B = [s * w / 2, h - 0.02, -d / 2], C = [s * w / 2, t - 0.03, 0]; s > 0 ? T.tri(A, B, C, W) : T.tri(B, A, C, W); }
  return merge([T.build(), box(w, h, d, 0, h / 2, 0, wall), box(0.1, 0.19, 0.02, -0.1, 0.095, d / 2 + 0.005, "#8a5a3c"), box(0.12, 0.1, 0.02, 0.11, 0.17, d / 2 + 0.005, "#7fb3c8"), box(0.02, 0.1, 0.14, w / 2 + 0.005, 0.17, 0, "#7fb3c8"), box(0.02, 0.1, 0.14, -w / 2 - 0.005, 0.17, 0, "#7fb3c8")]);
}
geos.houseRed = () => house("#fbf0dc", "#d9684a", "#a94a34"); geos.houseBlue = () => house("#f4efe6", "#5f8fb0", "#45708e"); geos.houseGrey = () => house("#f6e3c4", "#8c8f96", "#6b6e76");

export function buildProps(scene) {
  const group = new THREE.Group(); scene.add(group);
  const list = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
  const add = (k, x, y, z, s = 1, ry = 0, tint = 1, sy = s) => { (list[k] ??= []).push([x, y, z, s, ry, tint, sy]); };
  const busy = new Set(); for (const l of LANDMARKS) { busy.add(key(l.q, l.r)); for (const n of neighbors(l.q, l.r)) busy.add(key(...n)); }
  // 頂點方向：0=東南 1=南 2=西南 3=西北 4=北 5=東北；主角站中央，所以高的東西優先放北側
  const at = (x, z, c, k) => [x + CORNER[c][0] * k, z + CORNER[c][1] * k];
  for (const t of TILES.values()) {
    const [x, z] = hexToWorld(t.q, t.r), [c, r] = axialToOffset(t.q, t.r), h = heightAt(t.q, t.r), H = (s) => hash2(c, r, s);
    const tint = (s) => 0.9 + H(s) * 0.2;
    const tree = (k, corner, rad, sc, s) => { const [a, b] = at(x, z, corner, rad); add(k, a + (H(s) - 0.5) * 0.08, h - 0.01, b + (H(s + 1) - 0.5) * 0.08, sc * (0.9 + H(s + 2) * 0.22), H(s + 3) * 6.3, tint(s + 4)); };
    if (t.type === "forest") { tree(H(1) > 0.5 ? "round" : "tall", 4, 0.56, 1.0, 10); tree(H(2) > 0.45 ? "tall" : "round", 3, 0.58, 0.92, 20); if (H(3) > 0.25) tree("round", 5, 0.58, 0.88, 30); }
    else if (t.type === "hill") { if (H(1) > 0.35) tree(H(2) > 0.4 ? "tall" : "round", 4, 0.56, 0.95, 10); if (H(3) > 0.55) tree("tall", H(4) > 0.5 ? 3 : 5, 0.58, 0.8, 20); if (H(5) > 0.7) { const [a, b] = at(x, z, H(6) > 0.5 ? 2 : 0, 0.58); add("rock", a, h + 0.04, b, 0.8 + H(7) * 0.6, H(8) * 6, tint(9)); } }
    else if (t.type === "sakura") { tree("sakura", 4, 0.52, 1.08, 10); tree("sakura", H(2) > 0.5 ? 3 : 5, 0.56, 0.92, 20); for (let i = 0; i < 4; i++) add("flower", x + (H(50 + i) - 0.5) * 1.1, h, z + (H(60 + i) - 0.3) * 0.8, 0.9, 0, 2); }
    else if (t.type === "farm") {
      const crop = noise2(c * 0.32, r * 0.32, 21), dir = Math.floor(noise2(c * 0.3, r * 0.3, 8) * 3) * (Math.PI / 3);
      const kind = crop < 0.44 ? "guava" : crop < 0.57 ? "eggplant" : "pomelo";
      add("furrow", x, h, z, 1, dir, tint(3));
      if (kind === "eggplant") for (const [a, b] of [[-0.38, -0.48], [0, -0.48], [0.38, -0.48], [-0.58, -0.16], [0.58, -0.16], [-0.38, 0.48], [0.38, 0.48]]) add("eggplant", x + a * Math.cos(dir) + b * Math.sin(dir), h + 0.02, z - a * Math.sin(dir) + b * Math.cos(dir), 0.88 + H(a * 9 + b) * 0.25, H(a + b * 7) * 6, 1);
      else { tree(kind, 4, 0.58, 0.88, 10); tree(kind, 3, 0.6, 0.82, 20); tree(kind, 5, 0.6, 0.82, 30); }
    } else if (t.type === "grass") {
      const town = c >= 5 && c <= 18 && r >= 5 && r <= 19, p = H(1);
      if (town && p < 0.42) { const k = H(2) < 0.45 ? "houseRed" : H(2) < 0.72 ? "houseBlue" : "houseGrey"; add(k, x, h - 0.01, z - 0.5, 0.95 + H(3) * 0.12, (H(4) - 0.5) * 0.5, 1, 0.95 + H(5) * 0.3); if (H(6) > 0.55) tree("round", H(7) > 0.5 ? 3 : 5, 0.66, 0.55, 10); }
      else if (p < 0.62) tree("round", 3 + Math.floor(H(2) * 3), 0.58, 0.86, 10);
      else if (p < 0.68) { const [a, b] = at(x, z, 2, 0.6); add("rock", a, h + 0.02, b, 0.7, H(3) * 6, 1); }
      for (let i = 0; i < 3; i++) add("tuft", x + (H(70 + i) - 0.5) * 1.2, h, z + (H(80 + i) - 0.5) * 1.1, 0.9 + H(i) * 0.5, H(90 + i) * 6);
      if (H(8) > 0.55) for (let i = 0; i < 3; i++) add("flower", x + 0.35 + (H(50 + i) - 0.5) * 0.4, h, z + 0.3 + (H(60 + i) - 0.5) * 0.4, 1, 0, H(9) > 0.6 ? 3 : H(9) > 0.3 ? 4 : 5);
    } else if (t.type === "river") {
      if (neighbors(t.q, t.r).some((n) => TILES.has(key(...n)) && !["river", "canal"].includes(TILES.get(key(...n)).type))) {
        if (H(1) > 0.35) { add("reed", x + (H(2) - 0.5), RIVER_Y - 0.02, z - 0.62 + H(3) * 0.1, 1 + H(4) * 0.3, H(5) * 6); add("reed", x + (H(6) - 0.5) * 1.2, RIVER_Y - 0.02, z - 0.5, 0.9, H(7) * 6); }
      } else if (H(1) > 0.83) { add("rock", x, RIVER_Y, z, 1.3, H(2) * 6, 1.1, 0.5); add("rock", x + 0.35, RIVER_Y, z + 0.15, 0.8, H(3) * 6, 1.1, 0.5); if (H(4) > 0.5) add("reed", x - 0.2, RIVER_Y, z - 0.15, 1.1, 1); }
    } else if (t.type === "bike" && H(1) > 0.7) tree("round", 4, 0.66, 0.6, 10);
  }
  for (let i = 0; i < 46; i++) { // 雲海襯在沙盤四周
    const a = (i / 46) * Math.PI * 2, k = 1.12 + hash2(i, 1) * 0.5; add("cloud", 27.3 + Math.cos(a) * 34 * k, -7 - hash2(i, 3) * 3, 20 + Math.sin(a) * 28 * k, 2 + hash2(i, 4) * 2.6, (hash2(i, 5) - 0.5) * 0.9);
  }
  const wind = windMaterial(), solid = new THREE.MeshLambertMaterial({ vertexColors: true }), small = new Set(["tuft", "flower", "reed"]);
  const sway = new Set(["round", "tall", "sakura", "guava", "pomelo", "tuft", "flower", "reed"]);
  const tintCol = new THREE.Color(), SPECIAL = { 2: "#ffb7cf", 3: "#ffe27a", 4: "#ffffff", 5: "#f7a6b8" }, details = [];
  // 依地圖分四塊，鏡頭拉近時看不到的那幾塊整塊不畫；樹和作物另有簡化版給遠景
  const swaps = [], LOD = new Set(["round", "tall", "sakura", "guava", "pomelo", "eggplant"]), cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  for (const [k, all] of Object.entries(list)) {
    const hi = geos[k](); let lo = null; if (LOD.has(k)) { lod.low = true; lo = geos[k](); lod.low = false; }
    const parts = k === "cloud" || all.length < 12 ? [all] : [[], [], [], []]; if (parts.length > 1) for (const a of all) parts[(a[0] > 27.5 ? 1 : 0) + (a[2] > 18.5 ? 2 : 0)].push(a);
    for (const arr of parts) {
      if (!arr.length) continue; const m = new THREE.InstancedMesh(hi, k === "cloud" ? cloudMat : sway.has(k) ? wind : solid, arr.length); m.name = k;
      arr.forEach(([x, y, z, s, ry, tint, sy], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, ry), S.set(s, sy, s))); m.setColorAt(i, SPECIAL[tint] ? tintCol.set(SPECIAL[tint]) : tintCol.setScalar(Math.min(1.12, tint))); });
      m.castShadow = !small.has(k) && k !== "cloud" && k !== "furrow"; m.receiveShadow = k !== "cloud"; m.computeBoundingSphere(); group.add(m); if (small.has(k)) details.push(m); if (lo) swaps.push([m, hi, lo]);
    }
  }
  let simple = false; const setSimple = (v) => { if (v === simple) return; simple = v; for (const [m, hi, lo] of swaps) m.geometry = v ? lo : hi; };
  /** 暫時收起某個範圍裡的樹和作物（小遊戲把鏡頭拉很近時才不會被擋住）：hit(x, z)＝要不要收；傳回「放回去」的函式 */
  function clear(hit) {
    const saved = [], m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const m of group.children) { if (!m.isInstancedMesh || m.name === "cloud" || m.name === "furrow") continue; let any = false;
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, m4); if (!hit(m4.elements[12], m4.elements[14])) continue; saved.push([m, i, m4.clone()]); zero.elements[12] = m4.elements[12]; zero.elements[13] = -50; zero.elements[14] = m4.elements[14]; m.setMatrixAt(i, zero); any = true; }
      if (any) m.instanceMatrix.needsUpdate = true; }
    return () => { for (const [m, i, old] of saved) { m.setMatrixAt(i, old); m.instanceMatrix.needsUpdate = true; } saved.length = 0; };
  }
  return { group, details, setSimple, clear, train: buildTrain(group) };
}

// 集集線小火車（原創造型，兩節，沿曲線慢慢開）
function buildTrain(group) {
  const car = (front) => merge([box(0.4, 0.34, 1.0, 0, 0.31, 0, "#f7e7c3"), box(0.415, 0.1, 1.01, 0, 0.2, 0, "#3f8f86"), box(0.35, 0.05, 0.94, 0, 0.5, 0, "#e8785a"),
    ...[-0.32, -0.08, 0.16].map((z) => box(0.42, 0.11, 0.17, 0, 0.35, z, "#4f7f9a")), box(0.3, 0.12, 0.02, 0, 0.36, front ? 0.5 : -0.5, "#4f7f9a"),
    ...(front ? [box(0.06, 0.05, 0.02, 0.13, 0.22, 0.505, "#fff3a8"), box(0.06, 0.05, 0.02, -0.13, 0.22, 0.505, "#fff3a8")] : []),
    ...[-0.3, 0.3].map((z) => box(0.36, 0.1, 0.24, 0, 0.09, z, "#4a4a50"))]);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), cars = [car(true), car(false)].map((g) => { const m = new THREE.Mesh(g, mat); m.visible = false; group.add(m); return m; });
  const len = railCurve.getLength(), p = new THREE.Vector3(), t = new THREE.Vector3(); let s = len * 0.18, wait = 0;
  const place = () => cars.forEach((m, i) => { const u = (s - i * 1.08) / len; m.visible = u > 0.015 && u < 0.985; if (!m.visible) return; railCurve.getPointAt(u, p); railCurve.getTangentAt(u, t); m.position.set(p.x, LAND_Y + 0.13, p.z); m.rotation.y = Math.atan2(t.x, t.z); });
  place();
  return { update(dt) { if (wait > 0) { wait -= dt; return; } s += dt * 1.5; if (s > len + 2) { s = 0; wait = 12; } place(); } };
}
