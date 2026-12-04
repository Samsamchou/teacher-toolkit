// flat.js — 2D 朗讀版的「扁平上色＋描邊」畫法（規格卡 rdq/RDQ-spec-christmas-2d-readtwice-20261203.md）。
// Flat-colour + ink-outline look for the 2D reading version. Same scenes and models as the 3D film, different renderer:
//   - 材質換成 MeshToonMaterial（3 階色，不打光影漸層）；不投影（地上改用扁平接地影子 flatFootShadows）
//   - 描邊：另外畫一張「法線＋深度」圖，法線轉折和深度斷開的地方畫墨線（平面上的方塊接縫不畫）
//   - 紙張質感：最後乘上一層固定的紙紋
// 只給 2D 版用，3D 版的 kit.makeStage 不動。/ 2D-only: kit.makeStage (3D film) is untouched.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

export const W = 1920, H = 1080;

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

// 墨線：法線差（轉角）＋ 1/深度 的二階差（深度斷開；平面在畫面上 1/z 是線性的，所以平的地面不會冒線）
// ink: normal change (corners) + second difference of 1/depth (depth breaks; 1/z is linear across a plane, so flat ground stays clean)
const INK = {
  uniforms: { tDiffuse: { value: null }, tNormal: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(W, H) }, near: { value: 0.05 }, far: { value: 400 },
    thick: { value: 1.25 }, ink: { value: new THREE.Color('#231c33') }, amt: { value: 0.92 }, nThr: { value: 0.82 }, dThr: { value: 0.012 }, cMul: { value: 3.0 } },
  vertexShader: VS,
  // alpha 分三類：0＝空、≈0.6＝人物（只描外框＋明顯前後分開）、1＝場景（轉角也描）/ alpha classes: empty, character (silhouette + clear depth breaks only), world
  fragmentShader: `uniform sampler2D tDiffuse,tNormal,tDepth;uniform vec2 res;uniform float near,far,thick,amt,nThr,dThr,cMul;uniform vec3 ink;varying vec2 vUv;
    float invz(vec2 uv){float d=texture2D(tDepth,uv).x;float z=d*2.-1.;float lz=2.*near*far/(far+near-z*(far-near));return 1./lz;}
    vec4 N(vec2 uv){return texture2D(tNormal,uv);}
    float cls(float a){return a<.3?0.:(a<.8?1.:2.);}
    void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 px=thick/res;vec4 n0=N(vUv);float c0=cls(n0.a);float i0=invz(vUv);float e=0.;
      vec2 o[4];o[0]=vec2(px.x,0.);o[1]=vec2(-px.x,0.);o[2]=vec2(0.,px.y);o[3]=vec2(0.,-px.y);
      for(int k=0;k<4;k++){vec4 n=N(vUv+o[k]);if(cls(n.a)!=c0){e=1.;continue;}if(c0<1.5)continue;
        float dn=dot(normalize(n0.xyz*2.-1.),normalize(n.xyz*2.-1.));e=max(e,1.-smoothstep(nThr-.06,nThr+.06,dn));}
      if(c0>.5){float th=c0<1.5?dThr*cMul:dThr;float ix=abs(invz(vUv+o[0])+invz(vUv+o[1])-2.*i0)/i0,iy=abs(invz(vUv+o[2])+invz(vUv+o[3])-2.*i0)/i0;e=max(e,smoothstep(th,th*2.5,max(ix,iy)));}
      gl_FragColor=vec4(mix(c.rgb,ink,e*amt),c.a);}`,
};
// 紙紋：固定不動的細顆粒＋纖維（每格一樣，不會閃）/ static paper grain and fibres (same every frame, no flicker)
const PAPER = {
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(W, H) }, amt: { value: 0.055 } },
  vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 res;uniform float amt;varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 p=vUv*res;float g=h(floor(p/1.5))*.5+vn(p/9.)*.35+vn(vec2(p.x/90.,p.y/3.))*.15;
      c.rgb*=1.-amt*(g-.35);gl_FragColor=c;}`,
};

export function makeFlatStage(canvas, { exposure = 1.0, ink = '#231c33', thick = 1.7, paper = 0.055 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = false;   /* 扁平風不投影 / no cast shadows in the flat look */
  renderer.toneMapping = THREE.LinearToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 400);
  const rtN = new THREE.WebGLRenderTarget(W, H, { depthTexture: new THREE.DepthTexture(W, H), samples: 0 });
  rtN.depthTexture.type = THREE.FloatType;
  const normalMat = new THREE.MeshNormalMaterial(), softMat = new THREE.MeshNormalMaterial({ opacity: 0.6, transparent: true, blending: THREE.NoBlending });   /* 人物用 alpha 0.6 標記 / characters tagged with alpha 0.6 */
  const soft = new Set();
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const inkPass = new ShaderPass(INK); inkPass.uniforms.tNormal.value = rtN.texture; inkPass.uniforms.tDepth.value = rtN.depthTexture;
  inkPass.uniforms.ink.value.set(ink); inkPass.uniforms.thick.value = thick; composer.addPass(inkPass);
  composer.addPass(new OutputPass());
  const paperPass = new ShaderPass(PAPER); paperPass.uniforms.amt.value = paper; composer.addPass(paperPass);
  composer.addPass(new SMAAPass(W, H));
  const dummy = { strength: 0, uniforms: { amt: { value: 0 } }, enabled: false };
  function normalPass() {
    const hid = [];
    scene.traverse(o => { if (!o.visible) return; const m = o.material, tr = m && !Array.isArray(m) && m.transparent && (m.opacity ?? 1) < 0.7;
      if (o.isPoints || o.isSprite || o.isLine || o.userData.noInk || tr || (m && m.isShaderMaterial && m.side === THREE.BackSide) || (m && m.visible === false)) { o.visible = false; hid.push(o); } });
    const bg = scene.background, fog = scene.fog, swap = []; scene.background = null; scene.fog = null;
    scene.traverse(o => { if (o.isMesh && o.visible) { swap.push([o, o.material]); o.material = soft.has(o) ? softMat : normalMat; } });
    renderer.setRenderTarget(rtN); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    for (const [o, m] of swap) o.material = m; scene.background = bg; scene.fog = fog; for (const o of hid) o.visible = true;
    inkPass.uniforms.near.value = camera.near; inkPass.uniforms.far.value = camera.far;
  }
  // 人物（骨架角色）只描外框：模型手指、臉上的小方塊轉角不描，畫面才乾淨（老師 12/03：臉和手的黑線要乾淨）
  const setSoft = (roots) => { for (const r of roots) r.traverse(o => { if (o.isMesh) soft.add(o); }); };
  return { renderer, scene, camera, composer, ink: inkPass, paper: paperPass, bloom: dummy, vignette: dummy, gtao: null, setSoft,
    render: () => { normalPass(); composer.render(); } };
}

// 3 階色的漸層圖 / three-step toon ramp
let _ramp; function ramp() { if (_ramp) return _ramp; const d = new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]); _ramp = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); _ramp.minFilter = _ramp.magFilter = THREE.NearestFilter; _ramp.needsUpdate = true; return _ramp; }

// 把場景裡的材質換成扁平色（Standard／Lambert／Phong → Toon）；燈的強度依 light 縮放；不投影
// swap lit materials for 3-step toon ones, scale the lights, switch off cast shadows
export function flattenScene(scene, { light = 1.0 } = {}) {
  const cache = new Map(); let n = 0;
  const conv = (m) => {
    if (!m || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshPhysicalMaterial)) return m;
    if (cache.has(m)) return cache.get(m);
    const t = new THREE.MeshToonMaterial({ color: m.color, map: m.map, gradientMap: ramp(), emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity,
      transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, vertexColors: m.vertexColors, depthWrite: m.depthWrite, alphaMap: m.alphaMap });
    t.name = m.name; t.userData = { ...m.userData, flatFrom: m }; cache.set(m, t); n++; return t;
  };
  scene.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) { o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); o.castShadow = false; }
    if (o.isLight) { o.castShadow = false; if (o.userData.i0 === undefined) o.userData.i0 = o.intensity; o.intensity = o.userData.i0 * light; }
  });
  return n;
}
// 之後才加進場景的東西（例如換場時才建的道具）再跑一次就好；已換過的不會重換 / call again for objects added later

// 扁平接地影子：每隻腳底下一塊實心橢圓（邊緣只有一點點柔），腳抬起來就變淡 / flat contact shadow ellipse under each foot
export function flatFootShadows(scene, chars, groundY, { r = 0.2, alpha = 0.3, color = '#5b6684' } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 24, 32, 32, 31); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 31, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c), blobs = [], U = 1.6, p = new THREE.Vector3();
  for (const ch of chars) for (const side of ['Left', 'Right']) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: alpha, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 1; m.name = 'foot-shadow'; m.userData.noInk = true; m.userData.noCheck = true; scene.add(m); blobs.push({ ch, side, m });
  }
  return { update() { for (const b of blobs) { const bone = b.ch.bones[b.side + 'Foot']; if (!bone || !b.ch.root.visible) { b.m.visible = false; continue; }
    bone.getWorldPosition(p); const lift = Math.max(0, p.y - groundY - 0.09 * U), k = Math.max(0, 1 - lift / (0.25 * U)), s = r * U * (0.8 + 0.2 * k);
    b.m.visible = k > 0.02; b.m.position.set(p.x, groundY + 0.006 * U, p.z); b.m.scale.set(s * 1.25, s * 1.7, 1); b.m.rotation.z = b.ch.root.rotation.y; b.m.material.opacity = alpha * k; } } };
}
