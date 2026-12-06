// sets4out.js — v4 戶外：校門口（校舍 O06）、海邊、山坡（腳踏車 V09）、越南河邊（小木船 V10）。
// 每個場景都有 setTime(k)：k＝1 白天、.5 夕陽、0 夜晚（天空、太陽、半球光、霧一起變）。
import { THREE, V, C, hash, lerp, tree, skyDome, setSky, hills, mountain, umbrella } from '../engine/world.js';
import { std, box, canvasTex, setEnv, prop, put } from './sets4.js';

const KEY = [   // k：0 夜、.5 夕陽、1 白天
  { top: '#0c1438', mid: '#1b2a5e', bot: '#2c3c72', sun: '#9fb4ff', si: .5, hemi: '#6a7cc8', hg: '#2a2c38', hi: .4, env: .08, fog: '#141c44' },
  { top: '#3e4f94', mid: '#f19a6c', bot: '#ffd49a', sun: '#ffb070', si: 1.7, hemi: '#f0b8a0', hg: '#5a4a44', hi: .75, env: .2, fog: '#e8b08c' },
  { top: '#4f9fe8', mid: '#bfe0ff', bot: '#eaf6ff', sun: '#fff0d2', si: 2.7, hemi: '#eaf6ff', hg: '#a89a76', hi: 1.25, env: .45, fog: '#dcefff' }];
const mixK = (k, f) => { const a = k < .5 ? KEY[0] : KEY[1], b = k < .5 ? KEY[1] : KEY[2], u = k < .5 ? k * 2 : k * 2 - 1; return f(a, b, u); };
function sky4(scene, g, sunDir) {
  const sky = skyDome(); sky.scale.setScalar(.6); sky.userData.noAO = true; g.add(sky);
  const sun = new THREE.DirectionalLight('#fff0d2', 2.7); sun.position.copy(sunDir.clone().normalize().multiplyScalar(30)); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 80 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  const hemi = new THREE.HemisphereLight('#eaf6ff', '#a89a76', 1.25); g.add(sun, sun.target, hemi); const lamps = [];
  const setTime = k => { const c = (p, q, u) => C(p).lerp(C(q), u);
    setSky(sky, mixK(k, (a, b, u) => ({ top: '#' + c(a.top, b.top, u).getHexString(), mid: '#' + c(a.mid, b.mid, u).getHexString(), bot: '#' + c(a.bot, b.bot, u).getHexString(), sunDir, sunCol: k < .25 ? '#dfe8ff' : '#fff1c8', sunSize: k < .25 ? .01 : .016, sunGlow: lerp(.1, .32, Math.min(1, k * 2)) })));
    mixK(k, (a, b, u) => { sun.color.copy(c(a.sun, b.sun, u)); sun.intensity = lerp(a.si, b.si, u); hemi.color.copy(c(a.hemi, b.hemi, u)); hemi.groundColor.copy(c(a.hg, b.hg, u)); hemi.intensity = lerp(a.hi, b.hi, u); scene.environmentIntensity = lerp(a.env, b.env, u); scene.fog = new THREE.Fog(c(a.fog, b.fog, u), 25, 120); });
    lamps.forEach(l => l(k)); };
  return { sky, sun, hemi, setTime, lamps };
}
const ground = (g, col, w = 200) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), std(col, { roughness: .95 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; g.add(m); return m; };

// ═════════ 校門口 ═════════ 校舍在後（z≈−14）；大門柱在 x＝±2.4、z＝−3.2；門口廣場 z＝−2…3
export async function gate4(scene, renderer, { banner = 'Have a great summer!' } = {}) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .4);
  ground(g, '#86b866'); const pl = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), std('#cdbfa6', { roughness: .95 })); pl.rotation.x = -Math.PI / 2; pl.position.set(0, .005, -.5); pl.receiveShadow = true; g.add(pl);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 5), std('#5b6068')); road.rotation.x = -Math.PI / 2; road.position.set(0, .004, 6.5); g.add(road);
  put(g, await prop('O06', 18, 'x'), -5, 0, -17, .12);
  const pil = std('#d9c3a0', { roughness: .85 }), cap = std('#b0543c'); for (const s of [-1, 1]) { g.add(box(.6, 2.3, .6, pil, s * 2.4, 1.15, -3.2), box(.72, .14, .72, cap, s * 2.4, 2.37, -3.2)); for (let i = 0; i < 9; i++) g.add(box(.06, 1.3, .06, std('#3d4a5a', { roughness: .5 }), s * (3.0 + i * .5), .65, -3.2)); g.add(box(4.6, .08, .08, std('#3d4a5a', { roughness: .5 }), s * 5.0, 1.25, -3.2), box(4.6, .08, .08, std('#3d4a5a', { roughness: .5 }), s * 5.0, .25, -3.2)); }
  const bn = canvasTex(1024, 180, (c, w, h, txt = banner) => { c.fillStyle = '#e0475a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff4d8'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#fff8ea'; let fs = 96; c.font = `800 ${fs}px "Comic Relief"`; while (c.measureText(txt).width > w - 110 && fs > 40) { fs -= 4; c.font = `800 ${fs}px "Comic Relief"`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 4); });   /* 字太長就縮小字級，左右各留 55 px（12/03：Have a great summer! 的 H 和 ! 被框切到） */
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(4.2, .74), new THREE.MeshStandardMaterial({ map: bn.tx, roughness: .9, side: THREE.DoubleSide })); ban.position.set(0, 2.05, -3.15); g.add(ban); g.add(box(4.9, .05, .05, std('#3d4a5a'), 0, 2.45, -3.2));
  for (const [x, z, s] of [[-7.5, -7, 1], [11, -9, 2], [-8.5, -2, 3], [9.8, -1.5, 4]]) { const t = tree({ h: 5.2, r: 1.6, crown: '#5fa24a', seed: s }); t.position.set(x, 0, z); g.add(t); }
  const S = sky4(scene, g, V(4, 1.6, -10)); return { g, ban, bn, ...S };
}

// ═════════ 海邊 ═════════ 沙灘 z＞−2；海在 z＜−2
export async function beach4(scene, renderer) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .45); ground(g, '#ecd6a4');
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), new THREE.MeshStandardMaterial({ color: '#3f9fc0', roughness: .15, metalness: .15 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, .02, -62); g.add(sea);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(200, .5), std('#f6fbff')); foam.rotation.x = -Math.PI / 2; foam.position.set(0, .025, -2.1); g.add(foam);
  const u = umbrella({ r: .9, color: '#e8743a', stick: 1.6 }); u.position.set(2.0, 1.6, -.6); g.add(u);
  for (const [x, z, s] of [[-4.8, 1.5, 5], [5.5, 2.5, 6]]) { const t = tree({ h: 4.6, r: 1.3, crown: '#4f9a52', seed: s }); t.position.set(x, 0, z); g.add(t); }
  const S = sky4(scene, g, V(-4, 4, 8)); return { g, sea, ...S };
}

// ═════════ 山坡 ═════════ 草坡、遠山、腳踏車
export async function hill4(scene, renderer) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .45);
  const h = hills({ w: 200, d: 200, amp: 1.2, freq: .06, color: '#7fb36a' }); h.position.y = -groundAt(0, 0); g.add(h);
  for (const [x, z, s] of [[-30, -60, 1], [10, -70, 2], [40, -55, 3]]) { const m = mountain({ h: 22, r: 26, color: '#7a8fb0', snow: '#e8eef8', seed: s }); m.position.set(x, -2, z); g.add(m); }
  const bike = put(g, await prop('V09', 1.55, 'x'), -1.25, 0, -.4, .35);
  for (const [x, z, s] of [[-5, -5, 7], [4.5, -6, 8], [6.5, 1, 9]]) { const t = tree({ h: 4.8, r: 1.4, crown: '#5fa24a', seed: s }); t.position.set(x, groundAt(x, z) - groundAt(0, 0), z); g.add(t); }
  const S = sky4(scene, g, V(5, 4, 8)); return { g, bike, ...S };
}
const groundAt = (x, z) => (Math.sin(x * .06) * Math.cos(z * .06 * .8) + .5 * Math.sin(x * .06 * 2.3 + z * .06 * 1.7)) * 1.2;

// ═════════ 越南河邊 ═════════ 河在 z＜−2.5；小木船、岸邊樹與房子
export async function river4(scene, renderer) {
  const g = new THREE.Group(); scene.add(g); setEnv(renderer, scene, .45); ground(g, '#8fbf6a');
  const rv = new THREE.Mesh(new THREE.PlaneGeometry(200, 14), new THREE.MeshStandardMaterial({ color: '#5aa6b8', roughness: .2, metalness: .1 })); rv.rotation.x = -Math.PI / 2; rv.position.set(0, .015, -9.5); g.add(rv);
  const bank = new THREE.Mesh(new THREE.PlaneGeometry(200, 1.2), std('#b89a6a')); bank.rotation.x = -Math.PI / 2; bank.position.set(0, .01, -2.3); g.add(bank);
  put(g, await prop('V10', 2.6, 'x'), 1.4, .02, -4.2, -.25); put(g, await prop('V10', 2.2, 'x'), -4.5, .02, -7.5, .3);
  const cols = ['#f2c14e', '#e98a6a', '#8fc7a8', '#f4e3b5']; for (let i = 0; i < 6; i++) g.add(box(2.2, 2.6 + hash(i) * 1.4, 2, std(cols[i % 4], { roughness: .9 }), -12 + i * 4.6, 1.5, -18 - hash(i + 2) * 2));
  for (const [x, z, s] of [[-3.5, -1, 11], [4.8, .5, 12], [-8, -1.5, 13]]) { const t = tree({ h: 5, r: 1.5, crown: '#4f9a52', seed: s }); t.position.set(x, 0, z); g.add(t); }
  const lantern = []; for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? '#e0475a' : '#f2c14e', emissive: i % 2 ? '#ff5a4a' : '#ffc84a', emissiveIntensity: 0 })); l.scale.y = 1.25; l.position.set(-2.5 + i * 1.0, 2.6 - .2 * Math.sin(Math.PI * i / 5), -1.2); g.add(l); lantern.push(l); }
  const S = sky4(scene, g, V(-5, 4, 8)); S.lamps.push(k => lantern.forEach(l => l.material.emissiveIntensity = lerp(1.6, 0, k))); return { g, ...S };
}
