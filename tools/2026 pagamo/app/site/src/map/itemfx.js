// 道具在地圖上的樣子：圳水護盾（水泡泡＋盾牌圖示）、水鈴的祝福（自己全部的地一圈水光）、火車票目標、選地模式的亮格、開閘的水流。
// 全部用「一次畫很多個」的方式：沒有道具時 0 次繪製，全部都有時也只多 3 次（水流播放時再加 2 次）。
import * as THREE from "three";
import { TILES, ownable } from "@shared/world.js";
import { key, parseKey, hexToWorld } from "@shared/hex.js";
import { CORNER, hash2 } from "./util.js";
import { standAt, shared } from "./terrain.js";

const MAX = [...TILES.values()].filter((t) => ownable(t.q, t.r)).length + 8, MAX_BUBBLE = 240, MAX_ICON = 280, CS = "\n#include <colorspace_fragment>\n}";
const KIND = { bless: 0, pick: 1, ticket: 2 }, ICON = { shield: 0, drop: 1, ticket: 2 };

// 圖示：盾牌、水滴、車票（程式畫的，不用下載圖片）
function iconAtlas() {
  const S = 96, cv = document.createElement("canvas"); cv.width = S * 3; cv.height = S; const c = cv.getContext("2d");
  const disc = (i, bg) => { c.save(); c.translate(i * S + S / 2, S / 2); c.beginPath(); c.arc(0, 0, 43, 0, 7); c.fillStyle = "#ffffff"; c.fill(); c.beginPath(); c.arc(0, 0, 37, 0, 7); c.fillStyle = bg; c.fill(); };
  disc(0, "#1c7fa8"); c.beginPath(); c.moveTo(0, -25); c.quadraticCurveTo(12, -17, 23, -17); c.quadraticCurveTo(24, 14, 0, 27); c.quadraticCurveTo(-24, 14, -23, -17); c.quadraticCurveTo(-12, -17, 0, -25); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 5; c.strokeStyle = "#1c7fa8"; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-2, 9); c.lineTo(12, -8); c.stroke(); c.restore();
  disc(1, "#2aa6b8"); c.beginPath(); c.moveTo(0, -28); c.bezierCurveTo(26, 4, 20, 25, 0, 25); c.bezierCurveTo(-20, 25, -26, 4, 0, -28); c.fillStyle = "#fff"; c.fill(); c.beginPath(); c.arc(-4, 7, 8, 1.6, 3.4); c.lineWidth = 5; c.strokeStyle = "#2aa6b8"; c.stroke(); c.restore();
  disc(2, "#e0563f"); c.rotate(-0.3); c.fillStyle = "#fff6dc"; c.beginPath(); c.roundRect(-27, -16, 54, 32, 6); c.fill(); c.fillStyle = "#e0563f"; for (const x of [-27, 27]) { c.beginPath(); c.arc(x, 0, 6, 0, 7); c.fill(); } c.fillStyle = "#2f8f6b"; c.fillRect(-13, -6, 26, 10); c.fillStyle = "#12363b"; for (const x of [-7, 7]) { c.beginPath(); c.arc(x, 7, 4, 0, 7); c.fill(); } c.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function createItemFx(scene, now = Date.now) {
  const root = new THREE.Group(); scene.add(root);
  const inst = (geo, max, attrs) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const n of ["position", "normal", "uv"]) if (geo.attributes[n]) g.setAttribute(n, geo.attributes[n]); const out = { g }; for (const [n, k] of Object.entries(attrs)) { out[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); g.setAttribute(n, out[n]); } g.instanceCount = 0; return out; };
  const add = (o, mat, order) => { o.mesh = new THREE.Mesh(o.g, mat); o.mesh.frustumCulled = false; o.mesh.renderOrder = order; o.mesh.visible = false; root.add(o.mesh); return o; };
  // 1. 六角亮圈
  const hex = new THREE.BufferGeometry(), P = [0, 0, 0], I = []; for (const [x, z] of CORNER) P.push(x * 0.95, 0, z * 0.95); for (let i = 0; i < 6; i++) I.push(0, 1 + ((i + 1) % 6), 1 + i); hex.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); hex.setIndex(I);
  const rings = add(inst(hex, MAX, { aOff: 3, aKind: 1 }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uTime: shared.uTime },
    vertexShader: "attribute vec3 aOff; attribute float aKind; varying float vK, vE; varying vec2 vP; void main(){ vK = aKind; vE = gl_VertexID == 0 ? 0. : 1.; vP = position.xz + aOff.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + aOff, 1.); }",
    fragmentShader: `uniform float uTime; varying float vK, vE; varying vec2 vP; void main(){ float w = fwidth(vE) + .002, rim = smoothstep(.86 - w, .86 + w, vE), p = .5 + .5 * sin(uTime * 3.4);
      vec3 c; float a;
      if (vK < .5) { float s = .5 + .5 * sin(vP.x * 2.2 + vP.y * 1.3 - uTime * 2.2); rim = smoothstep(.70 - w, .70 + w, vE) * smoothstep(.93 + w, .93 - w, vE); c = mix(vec3(.16, .62, .80), vec3(.86, 1., 1.), s); a = rim * (.62 + .38 * s); }
      else if (vK < 1.5) { c = mix(vec3(1., .72, .08), vec3(1., .93, .45), p); a = mix(.34 + .22 * p, .98, rim); }
      else { rim = smoothstep(.80 - w, .80 + w, vE); c = vec3(.80, .17, .09); a = mix(.20 + .12 * p, .96, rim); }
      gl_FragColor = vec4(c, a);` + CS }), 3);
  // 2. 水泡泡
  const dome = new THREE.SphereGeometry(0.93, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const bubbles = add(inst(dome, MAX_BUBBLE, { aOff: 3 }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: shared.uTime },
    vertexShader: `attribute vec3 aOff; uniform float uTime; varying vec3 vN, vV; varying float vY; void main(){ vec3 p = position; p.y *= 1.12; float b = 1. + sin(uTime * 2. + aOff.x * 1.7 + aOff.z) * .015; vec4 mv = modelViewMatrix * vec4(p * b + aOff, 1.); vN = normalMatrix * normal; vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; varying vec3 vN, vV; varying float vY; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float band = smoothstep(.06, 0., abs(fract(vY * 1.6 - uTime * .22) - .5) - .02) * .16; float a = .08 + pow(f, 2.2) * .62 + band + smoothstep(.12, 0., vY) * .35; gl_FragColor = vec4(mix(vec3(.20, .62, .86), vec3(.92, 1., 1.), pow(f, 1.6)), min(a, .85));` + CS }), 5);
  // 3. 圖示：永遠面向鏡頭，拉遠時放大
  const icons = add(inst(new THREE.PlaneGeometry(0.52, 0.52), MAX_ICON, { aOff: 3, aIcon: 1 }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uTex: { value: iconAtlas() }, uFar: shared.uFlag, uTime: shared.uTime },
    vertexShader: "attribute vec3 aOff; attribute float aIcon; uniform float uFar, uTime; varying vec2 vUv; void main(){ vUv = vec2((uv.x + aIcon) / 3., uv.y); vec3 o = aOff; o.y += aIcon > 1.5 ? abs(sin(uTime * 3.)) * .16 : 0.; vec4 mv = modelViewMatrix * vec4(o, 1.); mv.xy += position.xy * (1. + (uFar - 1.) * .75) * (aIcon > .5 ? 1.25 : 1.); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform sampler2D uTex; varying vec2 vUv; void main(){ gl_FragColor = texture2D(uTex, vUv); if (gl_FragColor.a < .05) discard;" + CS }), 6);
  // 4. 開閘：一條水流沿著地面，加上跳起來的水珠
  const DROPS = 44, drops = add(inst(new THREE.IcosahedronGeometry(0.1, 1), DROPS, { aSeed: 4 }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() } },
    vertexShader: "attribute vec4 aSeed; uniform float uT; uniform vec3 uA, uB; varying float vA; varying vec3 vN; void main(){ float t = uT * 1.15 - aSeed.x * 1.3; vA = step(0., t) * smoothstep(1.25, .95, t); float k = clamp(t, 0., 1.); vec3 d = uB - uA, s = normalize(vec3(-d.z, 0., d.x)); vec3 c = mix(uA, uB, k) + s * (aSeed.y - .5) * (.5 + k * .5); c.y += sin(k * 3.1416) * (.35 + aSeed.z * .8) + .08; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * (.5 + aSeed.w) * vA + c, 1.); }",
    fragmentShader: "varying float vA; varying vec3 vN; void main(){ if (vA < .02) discard; gl_FragColor = vec4(mix(vec3(.12, .55, .85), vec3(.88, .98, 1.), smoothstep(-.2, .9, vN.y)), .92 * vA);" + CS }), 7);
  for (let i = 0; i < DROPS; i++) drops.aSeed.setXYZW(i, hash2(i, 1), hash2(i, 2), hash2(i, 3), hash2(i, 4)); drops.g.instanceCount = DROPS;
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.62, 12, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float uT; varying vec2 v; void main(){ float y = abs(v.y - .5) * 2., edge = smoothstep(1., .55, y + sin(v.x * 16. - uT * 14.) * .12), head = smoothstep(v.x - .05, v.x + .1, uT * 1.5), end = smoothstep(2.4, 1.7, uT); float w = smoothstep(.35, .75, sin(v.x * 22. - uT * 17. + y * 3.) * .5 + .5); gl_FragColor = vec4(mix(vec3(.10, .50, .78), vec3(.85, .97, 1.), w * .75), edge * head * end * .92);" + CS })); stream.visible = false; stream.frustumCulled = false; stream.renderOrder = 6; root.add(stream);

  let tiles = new Map(), players = new Map(), homes = () => null, pass = null, pick = null, nextEnd = Infinity, ft = 9, seen = 0; const counts = { shields: 0, blessed: 0, pick: 0 };
  const at = (q, r, up) => { const [x, z] = hexToWorld(q, r); return [x, standAt(q, r) + up, z]; };
  function rebuild() {
    const t0 = now(); let n = 0, b = 0, c = 0; nextEnd = Infinity; const until = (v) => { if (!(v > t0)) return false; nextEnd = Math.min(nextEnd, v); return true; };
    const blessed = new Set(); for (const [uid, p] of players) if (until(p.blessUntil)) blessed.add(uid);
    const ring = (q, r, k) => { if (n < MAX) { rings.aOff.setXYZ(n, ...at(q, r, 0.05 + k * 0.006)); rings.aKind.setX(n++, k); } }, icon = (q, r, up, k, dx = 0) => { if (c < MAX_ICON) { const [x, y, z] = at(q, r, up); icons.aOff.setXYZ(c, x + dx, y, z); icons.aIcon.setX(c++, k); } };
    for (const [k, t] of tiles) {
      if (!t?.owner) continue; const bl = blessed.has(t.owner), sh = until(t.shieldUntil); if (!bl && !sh) continue; const [q, r] = parseKey(k);
      if (bl) ring(q, r, KIND.bless); if (sh && b < MAX_BUBBLE) { bubbles.aOff.setXYZ(b++, ...at(q, r, 0)); icon(q, r, 1.02, ICON.shield, -0.42); }
    }
    for (const uid of blessed) { const h = homes(uid); if (h) icon(h[0], h[1], 2.75, ICON.drop, 0.4); }
    if (pass && until(pass.until)) { ring(pass.q, pass.r, KIND.ticket); icon(pass.q, pass.r, 1.5, ICON.ticket); }
    if (pick) for (const [q, r] of pick) ring(q, r, KIND.pick);
    for (const [o, m] of [[rings, n], [bubbles, b], [icons, c]]) { o.g.instanceCount = m; o.mesh.visible = m > 0; for (const a of ["aOff", "aKind", "aIcon"]) if (o[a]) o[a].needsUpdate = true; }
    counts.shields = b; counts.blessed = blessed.size; counts.pick = pick?.length ?? 0; seen = t0;
  }
  return {
    /** 小遊戲進行中：整層先收起來 */ setHidden(v) { root.visible = !v; },
    counts, get flowing() { return ft < 2.4; }, get picking() { return !!pick; },
    setTiles(m) { tiles = m ?? new Map(); rebuild(); }, setPlayers(m) { players = m ?? new Map(); rebuild(); }, setHomes(f) { homes = f; },
    setPass(p) { if (p === pass || (p && pass && p.q === pass.q && p.r === pass.r && p.until === pass.until)) return; pass = p ?? null; rebuild(); },
    /** 選地模式：可以選的格子 [[q,r],…]；null＝結束 */
    setPick(list) { pick = list?.length ? list : null; rebuild(); },
    flow(a, b) {
      const A = at(a.q, a.r, 0.12), B = at(b.q, b.r, 0.12), u = drops.mesh.material.uniforms; u.uA.value.set(...A); u.uB.value.set(...B);
      const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(); stream.position.set(...A); stream.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()); stream.scale.set(L, 1, 1); ft = 0; drops.mesh.visible = stream.visible = true;
    },
    stop() { ft = 9; drops.mesh.visible = stream.visible = false; },
    /** 傳回 true＝有東西到期，畫面要重畫 */
    update(dt) {
      if (ft < 2.4) { ft += dt; drops.mesh.material.uniforms.uT.value = ft; stream.material.uniforms.uT.value = ft; if (ft >= 2.4) drops.mesh.visible = stream.visible = false; }
      if (nextEnd < Infinity && now() > nextEnd + 200) { rebuild(); return true; } return false;
    },
  };
}
