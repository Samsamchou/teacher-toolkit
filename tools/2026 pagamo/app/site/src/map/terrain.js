// 地形：倒角六角柱（合併成一個網格）、水面、護岸、橋、鐵路、自行車道
import * as THREE from "three";
import { TILES, CROSSINGS, RAIL_PATH, CANAL_PATH, BIKE_PATH } from "@shared/world.js";
import { DIRS, key, hexToWorld, axialToOffset, parseKey } from "@shared/hex.js";
import { COLS, ROWS } from "@shared/rules.js";
import { CORNER, Tris, hash2, noise2, lerp, clamp, smooth, strokeTexture, box, cyl, merge } from "./util.js";

export const RIVER_Y = 0.12, CANAL_Y = 0.3, LAND_Y = 0.5;
const WET = new Set(["river", "canal"]);
const PAL = {
  grass: ["#b4d06c", "#9fc45a"], farm: ["#bdbb6c", "#aeb061"], forest: ["#8bb554", "#79a74c"], hill: ["#9dbf5d", "#86ac50"],
  sakura: ["#c9cf7c", "#b9c873"], bike: ["#b2cb70", "#a2c062"], rail: ["#b9ab87", "#ab9d7a"], landmark: ["#dcc79c", "#d2bb8e"],
  canal: ["#b5a584", "#a99877"], bridge: ["#cdb78d", "#c2aa7e"], river: ["#a3946f", "#978862"],
};

// 每格高度（只影響畫面）
function computeHeight(t) {
  const [c, r] = axialToOffset(t.q, t.r), n = noise2(c * 0.45, r * 0.45, 3), j = hash2(c, r, 5);
  switch (t.type) {
    case "river": return -0.12; case "canal": return 0.08;
    case "grass": return LAND_Y + (n - 0.5) * 0.12 + (j - 0.5) * 0.05;
    case "farm": return LAND_Y - 0.05 + (j - 0.5) * 0.05;
    case "sakura": return LAND_Y + 0.02 + j * 0.06;
    case "forest": case "hill": {
      const up = clamp((c - 17) * 0.55 - r + 4, 0, 9);
      return LAND_Y + 0.1 + up * 0.2 + n * 0.35 * Math.min(1, up) + j * 0.14 + (t.type === "hill" ? 0.14 : 0);
    }
    default: return LAND_Y;
  }
}
const HEIGHTS = new Map(); for (const [k, t] of TILES) HEIGHTS.set(k, computeHeight(t));
/** 角色、旗子、標記站立的高度 */
export const heightAt = (q, r) => HEIGHTS.get(key(q, r)) ?? 0;
/** 標記與腳底高度（平交道與橋面比較高） */
export const standAt = (q, r) => heightAt(q, r) + (CROSSINGS.get(key(q, r)) === "rail" ? 0.14 : CROSSINGS.has(key(q, r)) ? 0.025 : 0);
export const MAX_H = Math.max(...HEIGHTS.values());

// 共用時間：所有動態著色器讀同一個物件，畫面只要改一次
// uFlag：旗子放大倍數，讓座號在畫面上至少約 16px 高（index.js 依距離和畫面高度算）
export const shared = { uTime: { value: 0 }, uYaw: { value: 0 }, uFar: { value: 1 }, uTilt: { value: 0 }, uFlag: { value: 1 } };

const railCenters = RAIL_PATH.map((p) => hexToWorld(p.q, p.r));
/** 把六角路徑磨順成曲線；兩端延伸到地圖邊 */
function curveOf(centers, y, ext = 0.9) {
  const s = centers.map((p, i) => {
    const a = centers[i - 1] ?? p, b = centers[i + 1] ?? p; return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4];
  });
  const n = s.length, u = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const d0 = u(s[1], s[0]), d1 = u(s[n - 2], s[n - 1]);
  s.unshift([s[0][0] + d0[0] * ext, s[0][1] + d0[1] * ext]); s.push([s[n][0] + d1[0] * ext, s[n][1] + d1[1] * ext]);
  return new THREE.CatmullRomCurve3(s.map((p) => new THREE.Vector3(p[0], y, p[1])), false, "centripetal");
}
export const railCurve = curveOf(railCenters, LAND_Y + 0.09);

// 沿曲線的帶子（中心偏移 off、寬 w）
function ribbon(T, curve, off, w, y0, y1, color, steps) {
  const L = [], p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, p); curve.getTangentAt(i / steps, t); const l = Math.hypot(t.x, t.z), nx = -t.z / l, nz = t.x / l;
    const bevel = y1 - y0;
    L.push([[p.x + nx * (off - w / 2 - bevel), y0, p.z + nz * (off - w / 2 - bevel)], [p.x + nx * (off - w / 2), y1, p.z + nz * (off - w / 2)],
      [p.x + nx * (off + w / 2), y1, p.z + nz * (off + w / 2)], [p.x + nx * (off + w / 2 + bevel), y0, p.z + nz * (off + w / 2 + bevel)]]);
  }
  for (let i = 0; i < steps; i++) for (let k = 0; k < 3; k++) T.quad(L[i][k], L[i][k + 1], L[i + 1][k + 1], L[i + 1][k], color);
}

export function buildTerrain(scene) {
  const group = new THREE.Group(); scene.add(group);
  const T = new Tris(), ca = new THREE.Color(), cb = new THREE.Color(), top = new THREE.Color(), rim = new THREE.Color();
  const side = new THREE.Color(), deep = new THREE.Color("#6d5237"), groove = new THREE.Color("#6f5d3c"), c2 = new THREE.Color();
  const R0 = 0.9, R1 = 0.975;
  for (const t of TILES.values()) {
    const [x, z] = hexToWorld(t.q, t.r), [col, row] = axialToOffset(t.q, t.r), h = heightAt(t.q, t.r);
    const edge = col === 0 || row === 0 || col === COLS - 1 || row === ROWS - 1;
    const pal = PAL[t.type]; ca.set(pal[0]); cb.set(pal[1]);
    top.copy(ca).lerp(cb, noise2(col * 0.5, row * 0.5, 9) * 0.6 + hash2(col, row, 7) * 0.4);
    if (t.type === "hill") top.lerp(c2.set("#a9b36a"), smooth(1.4, 2.6, h) * 0.5);
    rim.copy(top).lerp(c2.set("#fff6cf"), 0.22);
    side.copy(top).lerp(deep, t.type === "landmark" || t.type === "bridge" || t.type === "rail" ? 0.35 : 0.55);
    const low = Math.min(h, ...DIRS.map(([a, b]) => HEIGHTS.get(key(t.q + a, t.r + b)) ?? h)), bottom = edge ? -1.35 : low - 0.25;
    for (let i = 0; i < 6; i++) {
      const a = CORNER[i], b = CORNER[(i + 1) % 6];
      const A0 = [x + a[0] * R0, h, z + a[1] * R0], B0 = [x + b[0] * R0, h, z + b[1] * R0];
      const A1 = [x + a[0] * R1, h - 0.055, z + a[1] * R1], B1 = [x + b[0] * R1, h - 0.055, z + b[1] * R1];
      T.tri([x, h, z], B0, A0, top, top, top, [0, 1, 0]);
      T.quad(A0, B0, B1, A1, rim);
      T.quad(A1, B1, [B1[0], bottom, B1[2]], [A1[0], bottom, A1[2]], side, side, deep, deep);
      // 格縫底：避免從縫隙看穿
      if (!WET.has(t.type)) T.quad(A1, B1, [x + b[0], h - 0.16, z + b[1]], [x + a[0], h - 0.16, z + a[1]], groove, groove, groove, groove, [0, 1, 0]);
    }
  }
  const ground = strokeTexture(256, "ground");
  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: ground });
  const tiles = new THREE.Mesh(T.build(0.3), terrainMat); tiles.castShadow = tiles.receiveShadow = true; tiles.name = "tiles"; tiles.renderOrder = 1; /* 最後畫，被樹和房子擋住的地面不必計算 */ group.add(tiles);

  // ── 靜態細節（護岸、橋、鐵路、自行車道、平交道）合併成一個網格 ──
  const S = new Tris(), parts = [], col = (h) => new THREE.Color(h);
  const stone = col("#d8ccb0"), stoneSide = col("#a8997b"), typeAt = (q, r) => TILES.get(key(q, r))?.type;
  const sideOf = [0, 5, 4, 3, 2, 1]; // DIRS[i] 對應的邊：CORNER[k]–CORNER[k+1]
  for (let i = 0; i < 6; i++) { // 用幾何直接求，避免手算錯
    const [dx, dz] = hexToWorld(...DIRS[i]); let best = 0, bd = 1e9;
    for (let k = 0; k < 6; k++) { const mx = (CORNER[k][0] + CORNER[(k + 1) % 6][0]), mz = (CORNER[k][1] + CORNER[(k + 1) % 6][1]); const d = Math.hypot(mx - dx, mz - dz); if (d < bd) { bd = d; best = k; } }
    sideOf[i] = best;
  }
  for (const t of TILES.values()) {
    if (!WET.has(t.type)) continue;
    const [x, z] = hexToWorld(t.q, t.r);
    for (let d = 0; d < 6; d++) {
      const nt = typeAt(t.q + DIRS[d][0], t.r + DIRS[d][1]); if (!nt || WET.has(nt) || nt === "bridge") continue;
      const a = CORNER[sideOf[d]], b = CORNER[(sideOf[d] + 1) % 6], o = 1.0, i = t.type === "canal" ? 0.84 : 0.9;
      const y = t.type === "canal" ? LAND_Y - 0.02 : RIVER_Y + 0.06, y2 = t.type === "canal" ? y : y, dn = -0.1;
      const cTop = t.type === "canal" ? stone : col("#d9c590"), cSide = t.type === "canal" ? stoneSide : col("#bfa873");
      const P = (c, k, yy) => [x + c[0] * k, yy, z + c[1] * k], s0 = sideOf[d];
      // 內緣轉角：隔壁邊若也是水，就沿那條邊退縮，兩格的護岸才會接在一起
      const wetSide = (s) => { const e = sideOf.indexOf((s + 6) % 6), n2 = typeAt(t.q + DIRS[e][0], t.r + DIRS[e][1]); return WET.has(n2) || n2 === "bridge"; };
      const inner = (c, s, far, yy) => { if (!wetSide(s)) return P(c, i, yy); const f = CORNER[(far + 6) % 6], k = 1 - i; return [x + c[0] + (f[0] - c[0]) * k, yy, z + c[1] + (f[1] - c[1]) * k]; };
      const ia = inner(a, s0 - 1, s0 - 1, y2), ib = inner(b, s0 + 1, s0 + 2, y2), da = [ia[0], dn, ia[2]], db = [ib[0], dn, ib[2]];
      S.quad(P(a, o, y), ia, ib, P(b, o, y), cTop, cTop, cTop, cTop, [0, 1, 0]);
      S.quad(ib, ia, da, db, cSide);
    }
  }
  // 鐵路：道碴、枕木、鋼軌
  const len = railCurve.getLength(), steps = Math.round(len / 0.3);
  ribbon(S, railCurve, 0, 0.62, LAND_Y, LAND_Y + 0.07, col("#b7a78d"), steps);
  ribbon(S, railCurve, -0.17, 0.035, LAND_Y + 0.07, LAND_Y + 0.135, col("#6b7077"), steps);
  ribbon(S, railCurve, 0.17, 0.035, LAND_Y + 0.07, LAND_Y + 0.135, col("#6b7077"), steps);
  const p = new THREE.Vector3(), tg = new THREE.Vector3(), n = Math.round(len / 0.21);
  for (let i = 0; i < n; i++) {
    railCurve.getPointAt((i + 0.5) / n, p); railCurve.getTangentAt((i + 0.5) / n, tg);
    parts.push(box(0.56, 0.035, 0.085, 0, 0, 0, hash2(i, 3) > 0.5 ? "#7d5a3c" : "#6e4f35", Math.atan2(tg.x, tg.z)).translate(p.x, LAND_Y + 0.085, p.z));
  }
  // 自行車道：把自行車格依序磨成曲線（中間斷開就分段）
  const bike = []; for (const t of BIKE_PATH) if (!bike.some((b) => b.q === t.q && b.r === t.r)) bike.push(t);
  let run = []; const lay = () => {
    if (run.length > 2) {
      const c = curveOf(run, LAND_Y, 0.45), l = c.getLength(), m = Math.round(l / 0.28); ribbon(S, c, 0, 0.36, LAND_Y - 0.01, LAND_Y + 0.018, col("#cf8062"), m);
      for (let i = 0; i < l / 0.55; i++) { const u = Math.min(0.999, (i * 0.55 + 0.2) / l); c.getPointAt(u, p); c.getTangentAt(u, tg); parts.push(box(0.03, 0.008, 0.26, 0, 0, 0, "#fff3dc", Math.atan2(tg.x, tg.z)).translate(p.x, LAND_Y + 0.022, p.z)); }
    } run = []; };
  bike.forEach((t, i) => { const prev = bike[i - 1]; if (prev && Math.max(Math.abs(prev.q - t.q), Math.abs(prev.r - t.r), Math.abs(prev.q + prev.r - t.q - t.r)) > 1) lay(); run.push(hexToWorld(t.q, t.r)); }); lay();
  // 橋與平交道
  for (const [k, under] of CROSSINGS) {
    const [q, r] = parseKey(k), [x, z] = hexToWorld(q, r), path = under === "rail" ? RAIL_PATH : CANAL_PATH;
    const i = path.findIndex((a) => a.q === q && a.r === r), a = path[i - 1] ?? path[i], b = path[i + 1] ?? path[i];
    const [ax, az] = hexToWorld(a.q, a.r), [bx, bz] = hexToWorld(b.q, b.r), dir = Math.atan2(bx - ax, bz - az); // 水／鐵路方向
    const ux = Math.sin(dir), uz = Math.cos(dir), vx = uz, vz = -ux; // v＝過橋方向
    if (under === "canal") {
      for (const s of [-1, 1]) {
        for (const m of [-0.62, -0.2, 0.2, 0.62]) parts.push(box(0.07, 0.26, 0.07, x + ux * s * 0.66 + vx * m, LAND_Y + 0.12, z + uz * s * 0.66 + vz * m, "#f3e6c8", dir));
        parts.push(box(1.36, 0.05, 0.06, x + ux * s * 0.66, LAND_Y + 0.24, z + uz * s * 0.66, "#c8704f", dir));
      }
      for (let m = -3; m <= 3; m++) parts.push(box(0.17, 0.02, 1.16, x + vx * m * 0.2, LAND_Y + 0.008, z + vz * m * 0.2, m % 2 ? "#b88a5c" : "#c79a69", dir));
    } else {
      // 以軌道曲線上最近的點為準，路面才會貼著鐵軌
      let best = 0, bd = 1e9; for (let i = 0; i <= 800; i++) { railCurve.getPointAt(i / 800, p); const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i / 800; } }
      railCurve.getPointAt(best, p); railCurve.getTangentAt(best, tg); const cx = p.x, cz = p.z, rd = Math.atan2(tg.x, tg.z), tx = Math.sin(rd), tz = Math.cos(rd), sx = tz, sz = -tx;
      parts.push(box(0.26, 0.05, 0.8, cx, LAND_Y + 0.1, cz, "#a39d92", rd));
      for (const s of [-1, 1]) {
        const side = (cx - x) * sx * s + (cz - z) * sz * s, w = 0.82 - 0.22 - side, m = 0.22 + w / 2; // 補到格子邊
        parts.push(box(w, 0.12, 0.8, cx + sx * s * m, LAND_Y + 0.06, cz + sz * s * m, "#a39d92", rd), box(w * 0.8, 0.005, 0.04, cx + sx * s * m, LAND_Y + 0.124, cz + sz * s * m, "#fff6df", rd));
        const px = cx + sx * s * 0.52 + tx * s * 0.52, pz = cz + sz * s * 0.52 + tz * s * 0.52;
        parts.push(cyl(0.025, 0.03, 0.62, px, LAND_Y, pz, "#f4f0e6"));
        for (const e of [-0.75, 0.75]) { const g = new THREE.BoxGeometry(0.34, 0.055, 0.03); g.rotateZ(e); g.translate(px, LAND_Y + 0.6, pz + 0.02); parts.push(paintBox(g, "#e8b21f")); }
        parts.push(box(0.05, 0.05, 0.05, px, LAND_Y + 0.4, pz + 0.03, "#d9412e"));
      }
    }
  }
  const detail = new THREE.Mesh(merge([S.build(), ...parts]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  detail.castShadow = detail.receiveShadow = true; detail.name = "detail"; group.add(detail);
  group.add(buildWater());
  return { group, tiles, detail, ground };
}
const paintBox = (g, c) => { const k = new THREE.Color(c), o = g.toNonIndexed(); o.deleteAttribute("uv"); const n = o.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); o.setAttribute("color", new THREE.BufferAttribute(a, 3)); return o; };

// 水面：河（帶一點土色的濁水溪）＋圳（清澈藍）。頂點帶岸邊值、流向、色調
function buildWater() {
  const P = [], F = [], K = [];
  const isWet = (q, r) => { const t = TILES.get(key(q, r)); return !t || WET.has(t.type) || (t.type === "bridge" && CROSSINGS.get(key(q, r)) === "canal"); };
  const canalIdx = new Map(CANAL_PATH.map((p, i) => [key(p.q, p.r), i]));
  for (const t of TILES.values()) {
    const k = key(t.q, t.r), canal = canalIdx.has(k); if (t.type !== "river" && !canal) continue;
    const [x, z] = hexToWorld(t.q, t.r), y = canal ? CANAL_Y : RIVER_Y; let fx = -1, fz = 0.04;
    if (canal) { const i = canalIdx.get(k), a = CANAL_PATH[Math.max(0, i - 1)], b = CANAL_PATH[Math.min(CANAL_PATH.length - 1, i + 1)], A = hexToWorld(a.q, a.r), B = hexToWorld(b.q, b.r), l = Math.hypot(B[0] - A[0], B[1] - A[1]); fx = (B[0] - A[0]) / l; fz = (B[1] - A[1]) / l; }
    const put = (v, s) => { P.push(v[0], v[1], v[2]); F.push(fx, fz); K.push(canal ? 1 : 0, s); };
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6, a = CORNER[i], b = CORNER[j];
      const [dq, dr] = DIRS.find(([p, s]) => { const [nx, nz] = hexToWorld(p, s); return Math.hypot(nx - a[0] - b[0], nz - a[1] - b[1]) < 0.1; }), e = isWet(t.q + dq, t.r + dr) ? 0 : 1; put([x, y, z], 0); put([x + b[0], y, z + b[1]], e); put([x + a[0], y, z + a[1]], e);
    }
    // 地圖邊緣的水簾
    const [c, r] = axialToOffset(t.q, t.r);
    if (c === 0 || c === COLS - 1 || r === ROWS - 1 || r === 0) for (let i = 0; i < 6; i++) {
      const a = CORNER[i], b = CORNER[(i + 1) % 6], mx = a[0] + b[0], mz = a[1] + b[1];
      if (DIRS.some(([dq, dr]) => { const [nx, nz] = hexToWorld(dq, dr); return Math.hypot(nx - mx, nz - mz) < 0.1 && TILES.has(key(t.q + dq, t.r + dr)); })) continue;
      const A = [x + a[0], y, z + a[1]], B = [x + b[0], y, z + b[1]], C = [B[0], -1.2, B[2]], D = [A[0], -1.2, A[2]];
      for (const [v, s] of [[A, 0.55], [B, 0.55], [C, 0], [A, 0.55], [C, 0], [D, 0]]) put(v, s);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("aFlow", new THREE.Float32BufferAttribute(F, 2));
  g.setAttribute("aKind", new THREE.Float32BufferAttribute(K, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uTex: { value: strokeTexture(256, "water") },
      uDeepR: { value: new THREE.Color("#7fb3a8") }, uLightR: { value: new THREE.Color("#a9d0b8") },
      uDeepC: { value: new THREE.Color("#3f9fc4") }, uLightC: { value: new THREE.Color("#7fd0de") }, uFoam: { value: new THREE.Color("#fbf8e6") },
      fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } },
    fog: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aFlow; attribute vec2 aKind; varying vec2 vP; varying vec2 vF; varying vec2 vK;
      #include <fog_pars_vertex>
      void main(){ vP = position.xz + vec2(0., position.y * .8); vF = aFlow; vK = aKind; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; uniform sampler2D uTex; uniform vec3 uDeepR, uLightR, uDeepC, uLightC, uFoam; varying vec2 vP; varying vec2 vF; varying vec2 vK;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        vec2 f = normalize(vF + 1e-4); float sp = mix(.045, .07, vK.x); vec2 q = vec2(dot(vP, f), dot(vP, vec2(-f.y, f.x)));
        float a = texture2D(uTex, vec2(q.x * .10, q.y * .24) - vec2(uTime * sp, 0.)).r;
        float b = texture2D(uTex, vec2(q.x * .21, q.y * .47) - vec2(uTime * sp * 1.7, uTime * .012)).r;
        float n = a * .6 + b * .4;
        vec3 c = mix(mix(uDeepR, uLightR, smoothstep(.32, .66, n)), mix(uDeepC, uLightC, smoothstep(.32, .66, n)), vK.x);
        c += smoothstep(.60, .70, n) * vec3(.10, .11, .10);
        float s = vK.y + (b - .5) * .22; c = mix(c, uFoam, smoothstep(.84, .95, s) * .5);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.name = "water"; mesh.renderOrder = 1; return mesh;
}
