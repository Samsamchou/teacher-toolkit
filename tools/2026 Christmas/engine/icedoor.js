// icedoor.js — Tripo 冰門：兩片門板拆出來、可以往外打開；門縫紫光、門後的光、光束、冰屑。
// The Tripo ice door with two leaves that swing outward, purple light through the gap and behind, rays and ice shards.
//   const D = await iceDoor(scene, 4.4); D.set({ crack, open, light, st });
import * as THREE from 'three';
import { loadProp, splitByCentroid } from './models.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export async function iceDoor(scene, H) {
  const g = new THREE.Group(); scene.add(g);
  const door = await loadProp('../tripo/glb/icedoor.glb', H); door.name = 'icedoor'; g.add(door);
  let mesh = null; door.traverse(o => { if (o.isMesh) mesh = o; });
  mesh.material.emissive = new THREE.Color('#ffffff'); mesh.material.emissiveMap = mesh.material.map; mesh.material.emissiveIntensity = 0.16;
  /* 模型座標（高度 1）裡兩片門板的範圍 / the two leaves in model space (height 1) */
  const parts = splitByCentroid(mesh, (x, y, z) => (x > -0.232 && x < 0.22 && y > 0.08 && y < 0.665 && z > -0.08 && z < 0.068) ? (x < -0.006 ? 'L' : 'R') : 'frame');
  mesh.geometry = parts.frame; mesh.name = 'icedoor-frame'; door.updateMatrixWorld(true);
  const toDoor = new THREE.Matrix4().copy(door.matrixWorld).invert().multiply(mesh.matrixWorld), mat = mesh.material.clone(); mat.side = THREE.DoubleSide;
  const leaves = [-1, 1].map(s => {
    const hx = (s < 0 ? -0.232 : 0.22) * H, hinge = new THREE.Group(); hinge.position.set(hx, 0, 0); door.add(hinge);
    const leaf = new THREE.Mesh(parts[s < 0 ? 'L' : 'R'], mat); leaf.castShadow = true; leaf.receiveShadow = true; leaf.matrixAutoUpdate = false; leaf.matrix.makeTranslation(-hx, 0, 0).multiply(toDoor); leaf.name = 'icedoor-leaf'; hinge.add(leaf);
    return { hinge, leaf, s };
  });
  // 兩片門中間的紫色光縫 / the purple slit between the leaves
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56 * H, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 0.35, 2.6), transparent: true, opacity: 0 })); slit.position.set(-0.006 * H, 0.37 * H, 0.075 * H); slit.name = 'sky-slit'; g.add(slit);
  // 門後的光 / the light behind
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.455 * H, 0.59 * H), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform float t,k;void main(){vec2 p=(vUv-vec2(.5,.5))*vec2(1.,1.3);float r=length(p),a=atan(p.y,p.x);
      float rays=pow(.5+.5*sin(a*11.+t*1.6),4.)*smoothstep(.8,.05,r),core=smoothstep(.6,.0,r);
      vec3 c=mix(vec3(.42,.06,.95),vec3(1.15,.45,1.75),core)+vec3(.35,.1,.6)*rays+vec3(1.1,.95,1.)*pow(core,5.);
      c*=.88+.12*floor(2.*fract(r*9.-t*1.8));gl_FragColor=vec4(c,k);}` }));
  glow.position.set(-0.006 * H, 0.372 * H, -0.085 * H); glow.name = 'sky-doorglow'; glow.renderOrder = 2; g.add(glow);
  const beams = new THREE.Group(); beams.position.set(0, 0.36 * H, 0); g.add(beams);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.55, 8, 4, 1, true).translate(0, -4, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.12, 1.35), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); b.name = 'sky-beam'; b.userData.a = (i - 4) * 0.2; b.userData.e = ((i * 5) % 3 - 1) * 0.16; beams.add(b); }
  const lamp = new THREE.PointLight('#a648ff', 0, 18, 1.2); lamp.position.set(0, 0.36 * H, 1.6); g.add(lamp);
  const spot = new THREE.SpotLight('#8f35ff', 0, 26, 0.75, 0.5, 0.9); spot.position.set(0, 0.45 * H, -0.2); spot.target.position.set(0, 0.6, 5); g.add(spot, spot.target);
  const shards = Array.from({ length: 46 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), new THREE.MeshStandardMaterial({ color: '#cdeeff', emissive: '#7fc4ff', emissiveIntensity: 0.6, transparent: true })); m.name = 'sky-shard'; g.add(m); return m; });
  // since＝門打開後幾秒（冰屑用）/ seconds since opening, for the shards
  function set({ crack = 0, open = 0, light = 0, st = 0, since = -1 }) {
    for (const l of leaves) l.hinge.rotation.y = l.s * open * 1.75;
    slit.material.opacity = crack * (1 - Math.min(1, open * 3)); slit.visible = slit.material.opacity > 0.01;
    glow.material.uniforms.t.value = st; glow.material.uniforms.k.value = Math.max(light, crack * 0.6); glow.visible = crack > 0 || light > 0;
    for (const b of beams.children) { b.material.opacity = light * (0.035 + 0.015 * Math.sin(st * 2 + b.userData.a * 9)); b.rotation.set(b.userData.e, b.userData.a * 1.6 + Math.sin(st * 0.7 + b.userData.a * 5) * 0.05, 0); b.visible = light > 0.01; }
    lamp.intensity = crack * 5 + light * 12; spot.intensity = light * 32;
    shards.forEach((m, i) => { const lt = since - (i % 5) * 0.04; m.visible = lt > 0 && lt < 1.6; if (!m.visible) return; const a = i * 2.39, sp = 0.6 + (i % 7) * 0.28; m.position.set(Math.cos(a) * 0.9 + Math.cos(a) * sp * lt, Math.max(0.06, 0.37 * H + Math.sin(a) * 1.1 + Math.sin(a) * sp * lt - 4.9 * lt * lt * 0.6), 0.5 + sp * lt * 1.2); m.rotation.set(lt * 4, lt * 3, 0); m.material.opacity = 1 - Math.max(0, lt - 1) / 0.6; });
  }
  set({});
  // 從正面往門射線，回傳那一點表面的 z / z of the door surface at (x, y), from the front
  const rc = new THREE.Raycaster(); const surf = (x, y) => { g.updateMatrixWorld(true); rc.set(V(x, y, 6).add(g.position), V(0, 0, -1)); const h = rc.intersectObjects([mesh, ...leaves.map(l => l.leaf)], false)[0]; return h ? h.point.z : null; };
  return { g, door, mesh, leaves, glow, lamp, set, surf, H, beams };
}
