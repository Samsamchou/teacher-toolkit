// 占領與攻擊特效：彩紙、光圈、光柱、震動、血量條。全部預先建好，播放時不配置記憶體
import * as THREE from "three";
import { hexToWorld } from "@shared/hex.js";
import { standAt } from "./terrain.js";
import { CORNER, hash2 } from "./util.js";

const N = 70, CS = "\n#include <colorspace_fragment>\n}";
function burstMesh() {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute("position", q.attributes.position);
  const v = new Float32Array(N * 4), c = new Float32Array(N * 3), k = new THREE.Color(), pal = ["#ffd23f", "#ff7aa2", "#7fd8ff", "#ffffff", "#9be564"];
  for (let i = 0; i < N; i++) { const a = hash2(i, 1) * 6.283, s = 0.5 + hash2(i, 2) * 1.7; v.set([Math.cos(a) * s, 2.4 + hash2(i, 3) * 2.8, Math.sin(a) * s, hash2(i, 4) * 6.28], i * 4); k.set(pal[i % 5]); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute("aVel", new THREE.InstancedBufferAttribute(v, 4)); g.setAttribute("aCol", new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uMix: { value: new THREE.Color() }, uAmt: { value: 1 }, uMixK: { value: 0.5 }, uFloor: { value: 0.03 }, uSize: { value: 1 } },
    vertexShader: `attribute vec4 aVel; attribute vec3 aCol; uniform float uT, uAmt, uMixK, uFloor, uSize; uniform vec3 uMix; varying vec3 vC; varying float vA;
      void main(){ float t = uT; vec3 c = vec3(aVel.x * t, max(aVel.y * t - 4.6 * t * t, uFloor), aVel.z * t) * uAmt; vec4 mv = modelViewMatrix * vec4(c, 1.); float r = aVel.w + t * (5. + aVel.x * 3.); float sz = mix(.10, .17, fract(aVel.w * 3.7)) * uSize;
        vec2 p = position.xy * sz * vec2(1., abs(cos(r * 1.7)) * .8 + .2); mv.xy += vec2(p.x * cos(r) - p.y * sin(r), p.x * sin(r) + p.y * cos(r)); gl_Position = projectionMatrix * mv; vC = mix(aCol, uMix, step(1. - uMixK, fract(aVel.w * 5.3))); vA = smoothstep(1.35, .95, t) * smoothstep(0., .05, t); }`,
    fragmentShader: "varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(vC, vA);" + CS });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; return mesh;
}
export function createEffects(scene) {
  const ringGeo = new THREE.RingGeometry(0.82, 1, 6, 1, Math.PI / 6).rotateX(-Math.PI / 2), beamGeo = new THREE.CylinderGeometry(0.86, 0.86, 2.6, 6, 1, true).translate(0, 1.3, 0);
  const pool = Array.from({ length: 5 }, () => {
    const g = new THREE.Group(); g.visible = false; scene.add(g); const burst = burstMesh();
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); ring.renderOrder = 5;
    const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uA: { value: 0 } },
      vertexShader: "varying float v; void main(){ v = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform vec3 uC; uniform float uA; varying float v; void main(){ gl_FragColor = vec4(uC + .15, uA * (1. - v) * (1. - v));" + CS })); beam.renderOrder = 5;
    g.add(burst, ring, beam); return { g, burst, ring, beam, t: 9, hit: false, wait: 0 };
  });
  // 攻擊：發光的六角柱震動＋血量條
  const slab = new THREE.ExtrudeGeometry(new THREE.Shape(CORNER.map(([x, z]) => new THREE.Vector2(x * 0.99, z * 0.99))), { depth: 0.4, bevelEnabled: false }).rotateX(Math.PI / 2);
  const shake = new THREE.Mesh(slab, new THREE.MeshBasicMaterial({ color: "#ff8a3c", transparent: true, opacity: 0 })); shake.visible = false; shake.renderOrder = 5; scene.add(shake);
  const hp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.26), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uR: { value: 1 }, uA: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){ v = uv; vec4 mv = modelViewMatrix * vec4(0., 0., 0., 1.); mv.xy += position.xy; gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform float uR, uA; varying vec2 v; float rb(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
      void main(){ vec2 p = (v - .5) * vec2(1.5, .26); float o = rb(p, vec2(.74, .12), .12), i = rb(p, vec2(.70, .08), .08), w = fwidth(p.y);
        vec3 full = mix(vec3(.85, .06, .05), mix(vec3(1., .55, .04), vec3(.11, .58, .12), smoothstep(.5, .8, uR)), smoothstep(.2, .5, uR));
        vec3 c = mix(vec3(.04, .025, .012), mix(vec3(.20, .15, .10), full + step(0., p.y) * .08, step((p.x + .70) / 1.4, uR)), smoothstep(w, -w, i)); gl_FragColor = vec4(c, smoothstep(w, -w, o) * uA);` + CS })); hp.visible = false; hp.renderOrder = 9; hp.frustumCulled = false; scene.add(hp);
  // 佔領時插下去的旗子：從天上掉下來、彈兩下、飄 3 秒後收起來（只有一支，重複使用）
  const flag = new THREE.Group(), cloth = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 1.5, 0, 0.72, 1.27, 0, 0, 1.04, 0], 3)), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const poleMat = new THREE.MeshBasicMaterial({ color: "#fff6dc" }), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 1.56, 6).translate(0, 0.78, 0), poleMat), knob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 1).translate(0, 1.6, 0), new THREE.MeshBasicMaterial({ color: "#ffc83a" }));
  flag.add(pole, cloth, knob); flag.visible = false; flag.renderOrder = 6; scene.add(flag);
  let next = 0, ht = 9, hx = 0, hz = 0, r0 = 1, r1 = 1, ft = 9, fy = 0; const FLAG_S = 3.3;
  // opt：wait＝幾秒後才放、dx/dz＝偏移、up＝離地高度（空中的煙火）
  const start = (q, r, color, hit, { wait = 0, dx = 0, dz = 0, up = 0, size = 1, amt = null } = {}) => {
    const e = pool[next], [x, z] = hexToWorld(q, r); next = (next + 1) % pool.length; e.g.position.set(x + dx, standAt(q, r) + 0.06 + up, z + dz); e.g.visible = wait <= 0; e.wait = wait; e.t = 0; e.hit = hit;
    const u = e.burst.material.uniforms; u.uT.value = 0; u.uMix.value.set(color); u.uMixK.value = hit ? 1 : 0.45; u.uAmt.value = amt ?? (hit ? 0.5 : up ? 0.8 : 1); u.uSize.value = size; u.uFloor.value = up ? -9 : 0.03; e.ring.material.color.set(color); e.beam.material.uniforms.uC.value.set(color); e.beam.visible = !hit && !up; e.ring.visible = !up;
  };
  const fx = {
    camShake: 0, active: false, flag,
    stop() { for (const e of pool) { e.g.visible = false; e.wait = 0; } flag.visible = false; ft = 9; ht = 9; shake.visible = hp.visible = false; },
    capture(q, r, color, wait = 0) { start(q, r, color, false, { wait }); fx.active = true; },
    /** 小小的一團彩紙（小遊戲打到怪獸）：opt＝{ dx, dz, up, wait, size＝紙片大小倍率, amt＝散開範圍 }，位置相對於格子中心 */
    pop(q, r, color, opt = {}) { start(q, r, color, true, opt); fx.active = true; },
    /** 佔領成功的完整慶祝：地面彩紙＋插旗＋空中兩發煙火；simple＝慢電腦只放一發 */
    celebrate(q, r, color, simple) {
      start(q, r, color, false);
      if (!simple) { start(q, r, color, false, { wait: 0.55, dx: -0.9, dz: -0.5, up: 1.7 }); start(q, r, color, false, { wait: 1.05, dx: 1.0, dz: 0.2, up: 2.1 }); start(q, r, color, false, { wait: 1.6, dx: 0.1, dz: -0.9, up: 1.5 }); }
      const [x, z] = hexToWorld(q, r); fy = standAt(q, r) + 0.02; flag.position.set(x + 0.46, fy + 3, z - 0.3); flag.scale.setScalar(1); flag.rotation.z = 0; cloth.material.color.set(color); flag.visible = true; ft = 0; fx.active = true;
    },
    hit(q, r, ratio) {
      start(q, r, "#ffb04a", true); const [x, z] = hexToWorld(q, r), y = standAt(q, r) + 0.05; hx = x; hz = z; shake.position.set(x, y, z); shake.visible = true; hp.position.set(x, y + 2.0, z); hp.visible = true;
      r1 = Math.min(1, Math.max(0, Number.isFinite(ratio) ? ratio : 1)); r0 = Math.min(1, r1 + 0.25); ht = 0; fx.camShake = 0.1; fx.active = true;
    },
    update(dt) {
      let on = false;
      for (const e of pool) {
        if (e.wait > 0) { e.wait -= dt; on = true; if (e.wait <= 0) e.g.visible = true; continue; }
        if (!e.g.visible) continue; e.t += dt; const t = e.t; if (t > 1.4) { e.g.visible = false; continue; } on = true; e.burst.material.uniforms.uT.value = t;
        const k = Math.min(1, t / 0.75), o = 1 - (1 - k) ** 3; e.ring.scale.setScalar(1 + o * (e.hit ? 0.5 : 1.9)); e.ring.material.opacity = (1 - k) * 0.95; e.beam.scale.set(1, 0.3 + o, 1); e.beam.material.uniforms.uA.value = Math.max(0, 1 - t / 0.95) * 0.85;
      }
      if (ht < 2.4) {
        ht += dt; on = true; const s = Math.max(0, 1 - ht / 0.5), k = Math.min(1, Math.max(0, (ht - 0.15) / 0.45)); shake.position.x = hx + Math.sin(ht * 62) * 0.075 * s; shake.position.z = hz + Math.cos(ht * 51) * 0.05 * s; shake.material.opacity = 0.75 * s; shake.visible = s > 0;
        hp.material.uniforms.uR.value = r0 + (r1 - r0) * k; hp.material.uniforms.uA.value = Math.min(1, ht / 0.12) * Math.min(1, Math.max(0, (2.4 - ht) / 0.35)); hp.visible = ht < 2.4;
      }
      if (ft < FLAG_S) {
        ft += dt; on = true; const d = Math.min(1, ft / 0.38), b = ft < 0.38 ? 0 : Math.abs(Math.sin((ft - 0.38) * 11)) * 0.22 * Math.max(0, 1 - (ft - 0.38) / 0.6); // 掉下來 → 彈兩下
        flag.position.y = fy + 3 * (1 - d * d) + b; flag.rotation.z = Math.sin(ft * 9) * 0.07 * Math.max(0, 1 - ft / 1.6); cloth.scale.x = 1 + Math.sin(ft * 7) * 0.07;
        flag.scale.setScalar(ft > FLAG_S - 0.3 ? Math.max(0.001, (FLAG_S - ft) / 0.3) : 1); if (ft >= FLAG_S) flag.visible = false;
      }
      fx.camShake = Math.max(0, fx.camShake - dt * 0.24); fx.active = on;
    },
  };
  return fx;
}
