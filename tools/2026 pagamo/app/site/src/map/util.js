// 地圖引擎共用小工具：固定亂數、上色、合併幾何
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const hash2 = (a, b, s = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** 低頻雜訊 0–1 */
export function noise2(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi);
  return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v);
}
export const CORNER = Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 180) * (60 * i + 30); return [Math.cos(a), Math.sin(a)]; });

const tmp = new THREE.Color();
/** 給幾何上頂點色；color 可以是色碼，或 (x,y,z,out) => void */
export function paint(geo, color, flat = false) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  for (const n of Object.keys(g.attributes)) if (n !== "position" && n !== "normal") g.deleteAttribute(n);
  if (flat || !g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  if (typeof color !== "function") tmp.set(color);
  for (let i = 0; i < p.count; i++) {
    if (typeof color === "function") color(p.getX(i), p.getY(i), p.getZ(i), tmp);
    c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}
export const merge = (list) => { const g = mergeGeometries(list, false); list.forEach((x) => x.dispose()); return g; };
export const box = (w, h, d, x, y, z, color, ry = 0) => {
  const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return paint(g, color);
};
/** lod.low＝true 時產生簡化版（遠看或低畫質用），三角形約剩四分之一 */
export const lod = { low: false };
/** 圓潤樹冠／灌木：下深上淺 */
export function blob(r, x, y, z, dark, light, detail = 1, squash = 1) {
  const g = new THREE.IcosahedronGeometry(lod.low && detail ? r * 1.06 : r, lod.low ? 0 : detail); if (lod.low && detail) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r); } // 圓滑法線 g.scale(1, squash, 1);
  const a = new THREE.Color(dark), b = new THREE.Color(light);
  const p = paint(g, (px, py, pz, o) => o.copy(a).lerp(b, smooth(-r * 0.8, r * 0.9, py + px * -0.15 + pz * 0.15)));
  p.translate(x, y, z); return p;
}
export const cyl = (r0, r1, h, x, y, z, color, seg = 6) => {
  const g = new THREE.CylinderGeometry(r0, r1, h, lod.low ? 3 : seg, 1, lod.low); g.translate(x, y + h / 2, z); return paint(g, color);
};

/** 累積三角形的小建構器（非索引） */
export class Tris {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; }
  // a,b,c = [x,y,z]；法線朝外由順序決定（逆時針）
  tri(a, b, c, ca, cb = ca, cc = ca, n = null) {
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
      n = [x / l, y / l, z / l];
    }
    for (const [v, k] of [[a, ca], [b, cb], [c, cc]]) { this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.c.push(k.r, k.g, k.b); }
  }
  quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca, n = null) { this.tri(a, b, c, ca, cb, cc, n); this.tri(a, c, d, ca, cc, cd, n); }
  build(uvScale = 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    if (uvScale) {
      const n = this.p.length / 3, uv = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { uv[i * 2] = (this.p[i * 3] + this.p[i * 3 + 1] * 0.7) * uvScale; uv[i * 2 + 1] = (this.p[i * 3 + 2] + this.p[i * 3 + 1]) * uvScale; }
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    }
    return g;
  }
}

/** 可重複貼的柔和筆觸／水波貼圖（程式產生，不需下載） */
export function strokeTexture(size = 256, kind = "ground") {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  const c = cv.getContext("2d"); c.fillStyle = kind === "water" ? "#7f7f7f" : "#f2f2f2"; c.fillRect(0, 0, size, size);
  const n = kind === "water" ? 90 : 420;
  for (let i = 0; i < n; i++) {
    const x = hash2(i, 1) * size, y = hash2(i, 2) * size, r = kind === "water" ? 14 + hash2(i, 3) * 34 : 2 + hash2(i, 3) * 9;
    const up = hash2(i, 4) > 0.5;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      if (x + ox < -60 || x + ox > size + 60 || y + oy < -60 || y + oy > size + 60) continue;
      if (kind === "water") {
        const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, up ? "rgba(255,255,255,.5)" : "rgba(0,0,0,.42)"); g.addColorStop(1, up ? "rgba(255,255,255,0)" : "rgba(0,0,0,0)");
        c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      } else {
        c.fillStyle = up ? "rgba(255,255,255,.35)" : "rgba(120,120,120,.10)";
        c.beginPath(); c.ellipse(x + ox, y + oy, r, r * 0.45, hash2(i, 5) * 3.14, 0, 6.3); c.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  t.colorSpace = kind === "water" ? THREE.NoColorSpace : THREE.SRGBColorSpace; return t;
}
