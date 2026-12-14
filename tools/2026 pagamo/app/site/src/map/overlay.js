// 領地顯示：格子半透明色＋亮邊、領地外框、旗子座號、等級寶石、滑鼠標示、選取
import * as THREE from "three";
import { TILES, ownable } from "@shared/world.js";
import { DIRS, key, parseKey, hexToWorld, distance } from "@shared/hex.js";
import { CORNER, box, cyl, merge, paint } from "./util.js";
import { standAt, shared } from "./terrain.js";
import { seatColor, seatTextColor } from "./colors.js";

const MAX = [...TILES.values()].filter((t) => ownable(t.q, t.r)).length, MAX_EDGE = 2400, MAX_GEM = 1400;

// 六角片：aEdge 0＝中心、1＝邊
function capMesh(max) {
  const P = [0, 0, 0], E = [0], I = [];
  for (const r of [0.72, 0.97]) for (const [x, z] of CORNER) { P.push(x * r, r > 0.9 ? -0.045 : 0, z * r); E.push(r); }
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; I.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 7 + j, 1 + i, 7 + j, 7 + i); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aEdge", new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I);
  const mk = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute(n, a); return a; };
  const off = mk("aOff"), col = mk("aCol"), sty = mk("aSty"); g.instanceCount = 0; // aSty＝中心不透明度、邊不透明度、閃動幅度
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uTime: shared.uTime, uFar: shared.uFar, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } },
    vertexShader: `attribute float aEdge; attribute vec3 aOff, aCol, aSty; varying float vE; varying vec3 vC; varying vec3 vS;
      #include <fog_pars_vertex>
      void main(){ vE = aEdge; vC = aCol; vS = aSty; vec4 mvPosition = modelViewMatrix * vec4(position + aOff, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime, uFar; varying float vE; varying vec3 vC; varying vec3 vS;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ float w = fwidth(vE) + .002; float rim = smoothstep(.80 - w, .80 + w, vE); float soft = smoothstep(.35, .8, vE) * .14 * step(.001, vS.x);
        float pulse = 1. - vS.z * (.5 + .5 * sin(uTime * 3.2)); gl_FragColor = vec4(mix(vC, vC + .10, rim), mix(mix(vS.x, max(vS.x, .66 * step(.001, vS.x)), clamp(uFar - 1., 0., 1.)) + soft, vS.y, rim) * pulse);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; return { mesh, g, off, col, sty };
}
// 座號圖集：10 欄 3 列
function seatAtlas() {
  const W = 128, H = 80, cv = document.createElement("canvas"); cv.width = W * 10; cv.height = H * 3; const c = cv.getContext("2d");
  const draw = () => {
    c.textAlign = "center"; c.textBaseline = "middle";
    for (let s = 1; s <= 30; s++) {
      const x = ((s - 1) % 10) * W, y = Math.floor((s - 1) / 10) * H, n = String(s);
      c.fillStyle = seatColor(s); c.fillRect(x, y, W, H); c.strokeStyle = "rgba(255,255,255,.92)"; c.lineWidth = 7; c.strokeRect(x + 5, y + 5, W - 10, H - 10); c.fillStyle = seatTextColor(s);
      c.font = `700 48px "Comic Relief","Microsoft JhengHei",sans-serif`; const w = c.measureText(n).width; c.fillText(n, x + W / 2 - 17, y + H / 2 + 3); c.font = `700 32px "Microsoft JhengHei",sans-serif`; c.fillText("號", x + W / 2 + w / 2 + 2, y + H / 2 + 3);
    }
  };
  draw(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { tex: t, redraw() { draw(); t.needsUpdate = true; } };
}

export function createOverlay(scene) {
  const root = new THREE.Group(); scene.add(root);
  const caps = capMesh(MAX), hints = capMesh(MAX); hints.mesh.renderOrder = 1; root.add(hints.mesh, caps.mesh);
  // 領地外框：每段是一條小立體邊
  const edgeGeo = new THREE.BoxGeometry(0.9, 0.075, 0.08).translate(0, 0.01, 0);
  const edges = new THREE.InstancedMesh(edgeGeo, new THREE.MeshLambertMaterial({ emissive: 0x2a2a2a }), MAX_EDGE); edges.count = 0; edges.frustumCulled = false; edges.setColorAt(0, new THREE.Color()); root.add(edges);
  const sideMid = DIRS.map(([q, r]) => { const [x, z] = hexToWorld(q, r), k = 0.81 / Math.sqrt(3); return { x: x * k, z: z * k, ry: Math.atan2(x, z) }; });
  // 旗子（永遠面向鏡頭的水平方向，座號才看得清楚）
  const atlas = seatAtlas(), cloth = new THREE.PlaneGeometry(0.66, 0.415, 6, 1).translate(0.35, 0, 0), fg = new THREE.InstancedBufferGeometry();
  fg.index = cloth.index; fg.setAttribute("position", cloth.attributes.position); fg.setAttribute("uv", cloth.attributes.uv);
  const fOff = new THREE.InstancedBufferAttribute(new Float32Array(30 * 4), 4), fSeat = new THREE.InstancedBufferAttribute(new Float32Array(30), 1); fg.setAttribute("aOff", fOff); fg.setAttribute("aSeat", fSeat); fg.instanceCount = 0;
  const flags = new THREE.Mesh(fg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: shared.uTime, uYaw: shared.uYaw, uFar: shared.uFlag, uTilt: shared.uTilt, uTex: { value: atlas.tex } },
    vertexShader: `attribute vec4 aOff; attribute float aSeat; uniform float uTime, uYaw, uFar, uTilt; varying vec2 vUv; varying float vL;
      void main(){ vec3 p = position; float k = p.x / .68; float w = sin(uTime * 3.2 - p.x * 7. + aOff.x) * .05 * k; p.z += w; p.y += w * .25; vL = 1. + cos(uTime * 3.2 - p.x * 7. + aOff.x) * .10 * k;
        p *= aOff.w * uFar; p.yz = vec2(p.y * cos(uTilt) + p.z * sin(uTilt), p.z * cos(uTilt) - p.y * sin(uTilt)); float c = cos(uYaw), s = sin(uYaw); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
        float i = aSeat - 1.; vUv = vec2((mod(i, 10.) + uv.x) / 10., (2. - floor(i / 10.) + uv.y) / 3.); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + aOff.xyz + vec3(0., 1.26 * aOff.w * (uFar - 1.), 0.), 1.); }`,
    fragmentShader: `uniform sampler2D uTex; varying vec2 vUv; varying float vL; void main(){ gl_FragColor = vec4(texture2D(uTex, vUv).rgb * vL, 1.);
      #include <colorspace_fragment>
      }` }));
  flags.frustumCulled = false; root.add(flags); let hush = false, selWas = false;
  const poles = new THREE.InstancedMesh(merge([cyl(0.022, 0.026, 1.5, 0, 0, 0, "#fff3d6"), paint(new THREE.IcosahedronGeometry(0.055, 1).translate(0, 1.53, 0), "#f2b632"), cyl(0.12, 0.15, 0.06, 0, 0, 0, "#d6c39a", 8)]), new THREE.MeshLambertMaterial({ vertexColors: true }), 30); poles.count = 0; poles.frustumCulled = false; root.add(poles);
  poles.material.onBeforeCompile = (s) => { s.uniforms.uFar = shared.uFlag; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uFar;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed *= uFar;"); }; // 拉遠時旗子放大，座號仍看得見
  // 每塊地上的座號小牌（放大時才顯示）：色盲的同學不用靠顏色也知道是誰的地
  const tg = new THREE.InstancedBufferGeometry(), plate = new THREE.PlaneGeometry(0.6, 0.375);
  tg.index = plate.index; tg.setAttribute("position", plate.attributes.position); tg.setAttribute("uv", plate.attributes.uv);
  const tOff = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3), tSeat = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
  tg.setAttribute("aOff", tOff); tg.setAttribute("aSeat", tSeat); tg.instanceCount = 0;
  const tags = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uYaw: shared.uYaw, uTilt: shared.uTilt, uTex: { value: atlas.tex }, uA: { value: 0 } },
    vertexShader: `attribute vec3 aOff; attribute float aSeat; uniform float uYaw, uTilt; varying vec2 vUv;
      void main(){ vec3 p = position; p.yz = vec2(p.y * cos(uTilt) + p.z * sin(uTilt), p.z * cos(uTilt) - p.y * sin(uTilt)); float c = cos(uYaw), s = sin(uYaw); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
        float i = aSeat - 1.; vUv = vec2((mod(i, 10.) + uv.x) / 10., (2. - floor(i / 10.) + uv.y) / 3.); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + aOff, 1.); }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uA; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(uTex, vUv).rgb, uA);
      #include <colorspace_fragment>
      }` }));
  tags.frustumCulled = false; tags.renderOrder = 4; tags.visible = false; root.add(tags);
  // 等級寶石（Lv2–5 → 1–4 顆）
  const gems = new THREE.InstancedMesh(paint(new THREE.OctahedronGeometry(0.085, 0).scale(1, 1.25, 1), (x, y, z, o) => o.set(y > 0 ? "#ffe680" : "#f3a81c"), true), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x5a3a00 }), MAX_GEM); gems.count = 0; gems.frustumCulled = false; root.add(gems);
  // 滑鼠移入、選取
  const ringMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
  const ringGeo = (a, b) => (a ? new THREE.RingGeometry(a, b, 6, 1, Math.PI / 6) : new THREE.CircleGeometry(b, 6, Math.PI / 6)).rotateX(-Math.PI / 2);
  const hover = new THREE.Group(); hover.add(new THREE.Mesh(ringGeo(0.82, 0.97), ringMat("#ffffff", 0.95)), new THREE.Mesh(ringGeo(0, 0.82), ringMat("#ffffff", 0.25))); hover.visible = false;
  const select = new THREE.Group(), sRing = new THREE.Mesh(ringGeo(0.8, 0.99), ringMat("#ffc928", 1)), sOut = new THREE.Mesh(ringGeo(1.03, 1.1), ringMat("#ffffff", 0.95));
  const arrow = new THREE.Mesh(merge([paint(new THREE.ConeGeometry(0.17, 0.3, 4).rotateX(Math.PI), "#ffc21f", true), box(0.1, 0.18, 0.1, 0, 0.22, 0, "#ffb300")]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x664400 }));
  const sGhost = new THREE.Mesh(sRing.geometry, ringMat("#ffc928", 0.4)); sGhost.material.depthTest = false; // 被樹擋住時仍看得到
  select.add(sRing, sOut, sGhost, arrow); select.visible = false; for (const g of [hover, select]) g.traverse((o) => { if (o.isMesh && o !== arrow) o.renderOrder = 3; }); root.add(hover, select);

  let tiles = new Map(), players = new Map(), me = null, showHints = true, selAt = 0; const frontier = new Set(), homes = new Map();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), SC = new THREE.Vector3(), C = new THREE.Color(), WHITE = new THREE.Color("#fffbe0");
  const seatOf = (t) => t.seat ?? players.get(t.owner)?.seat;
  const put = (m, i, q, r, color, a, b, c) => { const [x, z] = hexToWorld(q, r); m.off.setXYZ(i, x, standAt(q, r) + 0.03, z); m.col.setXYZ(i, color.r, color.g, color.b); m.sty.setXYZ(i, a, b, c); };
  const flush = (m, n) => { m.g.instanceCount = n; m.mesh.visible = n > 0; m.off.needsUpdate = m.col.needsUpdate = m.sty.needsUpdate = true; };

  function rebuild() {
    let n = 0, e = 0, g = 0, h = 0, f = 0, tn = 0; frontier.clear(); homes.clear(); const owned = new Map();
    for (const [k, t] of tiles) {
      if (!t?.owner) continue; const [q, r] = parseKey(k); if (!ownable(q, r) || n >= MAX) continue;
      const mine = t.owner === me, color = seatColor(seatOf(t)); C.set(color); put(caps, n++, q, r, C, mine ? 0.5 : 0.36, mine ? 0.98 : 0.85, 0);
      if (!owned.has(t.owner)) owned.set(t.owner, []); owned.get(t.owner).push([q, r]);
      const [x, z] = hexToWorld(q, r), y = standAt(q, r), lv = Math.min(5, t.level ?? 1);
      if (seatOf(t)) { tOff.setXYZ(tn, x, y + 0.42, z + 0.05); tSeat.setX(tn++, seatOf(t)); }
      for (let d = 0; d < 6; d++) {
        const nq = q + DIRS[d][0], nr = r + DIRS[d][1], nt = tiles.get(key(nq, nr));
        if (mine && ownable(nq, nr) && nt?.owner !== me) frontier.add(key(nq, nr));
        if (nt?.owner === t.owner || e >= MAX_EDGE) continue; const s = sideMid[d];
        edges.setMatrixAt(e, M.compose(V.set(x + s.x, y, z + s.z), Q.setFromAxisAngle(UP, s.ry), ONE)); edges.setColorAt(e++, mine ? C.set(color).lerp(WHITE, 0.15) : C.set(color));
      }
      for (let i = 1; i < lv && g < MAX_GEM; i++) gems.setMatrixAt(g++, M.compose(V.set(x + (i - lv / 2) * 0.24, y + 0.14, z + 0.6), Q0, ONE));
    }
    tg.instanceCount = tn; tOff.needsUpdate = tSeat.needsUpdate = true; tags.visible = tn > 0 && tags.material.uniforms.uA.value > 0;
    flush(caps, n); edges.count = e; edges.visible = e > 0; edges.instanceMatrix.needsUpdate = edges.instanceColor.needsUpdate = true; gems.count = g; gems.visible = g > 0; gems.instanceMatrix.needsUpdate = true;
    if (showHints) for (const k of frontier) if (!tiles.get(k)?.owner) { const [q, r] = parseKey(k); put(hints, h++, q, r, WHITE, 0, 0.62, 0.55); } flush(hints, h);
    // 旗子：優先插在 home；home 被占走就插到最近的自有格
    for (const [uid, p] of players) {
      const own = owned.get(uid); if (!own || !p.home || !p.seat || f >= 30) continue; let best = own[0], bd = 1e9;
      for (const o of own) { const d = distance(o, [p.home.q, p.home.r]); if (d < bd) { bd = d; best = o; } }
      const [x, z] = hexToWorld(...best), y = standAt(...best), s = uid === me ? 1.3 : 1, px = x - 0.45, pz = z - 0.26; homes.set(uid, best);
      poles.setMatrixAt(f, M.compose(V.set(px, y, pz), Q0, SC.setScalar(s))); fOff.setXYZW(f, px, y + 1.26 * s, pz, s); fSeat.setX(f++, p.seat);
    }
    fg.instanceCount = f; flags.visible = poles.visible = !hush && f > 0; poles.count = f; fOff.needsUpdate = fSeat.needsUpdate = poles.instanceMatrix.needsUpdate = true;
  }
  const move = (g, q, r) => { const [x, z] = hexToWorld(q, r); g.position.set(x, standAt(q, r) + 0.045, z); g.visible = true; };
  return {
    setMe(u) { me = u; rebuild(); }, setTiles(m) { tiles = m ?? new Map(); rebuild(); }, setPlayers(m) { players = m ?? new Map(); rebuild(); }, setHints(v) { showHints = v; rebuild(); },
    redrawText: () => atlas.redraw(), home: (uid) => homes.get(uid) ?? null,
    hover(q, r, ok = true) { if (q === null) { hover.visible = false; return; } move(hover, q, r); hover.children[0].material.color.set(ok ? "#ffffff" : "#8a8378"); hover.children[1].visible = ok; },
    select(q, r) { if (hush) { selWas = !(q === null || q === undefined); if (selWas) move(select, q, r); select.visible = false; return; } if (q === null || q === undefined) { select.visible = false; return; } move(select, q, r); selAt = 0; },
    info(q, r) { const k = key(q, r), t = tiles.get(k); return { owner: t?.owner ?? null, seat: t?.owner ? seatOf(t) ?? null : null, level: t?.owner ? t.level ?? 1 : 0, mine: !!me && t?.owner === me, adjacent: frontier.has(k) }; },
    colorAt(q, r) { const t = tiles.get(key(q, r)); return t?.owner ? seatColor(seatOf(t)) : "#fff3c4"; },
    /** 小遊戲進行中：座號旗先收起來 */ hideFlags(v) { if (!!v === hush) return; hush = !!v; if (hush) { selWas = select.visible; select.visible = hover.visible = false; } else select.visible = selWas; flags.visible = poles.visible = !hush && fg.instanceCount > 0; },
    /** 鏡頭距離：近的時候淡入每塊地的座號牌 */
    setDistance(d) {
      const a = Math.min(1, Math.max(0, (30 - d) / 4)), m = tags.material.uniforms.uA;
      if (Math.abs(m.value - a) < 0.01) return false; m.value = a; tags.visible = a > 0 && tg.instanceCount > 0; return true;
    },
    /** 旗子在世界座標的位置（給標籤避開用）：[x, 旗面中心 y, z, 寬] */
    flagSpots() {
      const out = [], k = shared.uFlag.value;
      for (let i = 0; i < fg.instanceCount; i++) { const s = fOff.getW(i) * k; out.push([fOff.getX(i) + 0.35 * s, fOff.getY(i) + 1.26 * fOff.getW(i) * (k - 1), fOff.getZ(i), 0.7 * s, 0.44 * s]); }
      return out;
    },
    update(dt, time, animate) {
      if (!select.visible) return; selAt += dt; const pop = 1 + Math.max(0, 0.35 - selAt) * 0.9, s = animate ? 1 + Math.sin(time * 4) * 0.018 : 1;
      sRing.scale.setScalar(pop * s); sOut.scale.setScalar(pop); arrow.position.y = 1.48 + (animate ? Math.abs(Math.sin(time * 3.2)) * 0.18 : 0); arrow.rotation.y = time * 1.6;
    },
  };
}
