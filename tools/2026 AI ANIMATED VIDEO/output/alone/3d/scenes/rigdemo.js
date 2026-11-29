// rigdemo — 骨架人物動作測試（不是正片）：Luke、Kai、Mandy 站一排，12 秒：
//   0–3 站著呼吸 → 3–6 揮手 → 6–9 原地走路 → 9–12 開心跳。段落之間 0.35 秒交叉淡接。
import { THREE, V, C, prog, ease, clamp, makePost, camAt, lightRig } from '../engine/world.js';
import { loadAnim, loadRigged } from '../engine/rig.js';

const DUR = 12, SEG = [['idle', 0], ['wave', 3], ['walk', 6], ['jump', 9]], XF = .35;
const WAVE_FIX = { RightArm: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -50 * Math.PI / 180, 0)) };   // Q 版頭大：右上臂往外 50 度，手才不擋臉

export async function setup({ renderer }) {
  const T = new THREE.Scene(); T.background = C('#bfe3f5'); T.fog = new THREE.Fog('#bfe3f5', 14, 40);
  const L = lightRig(T); L.hemi.intensity = 1.5; L.key.position.set(4, 7, 6); L.key.target.position.set(0, 0, 0); L.rim.position.set(-4, 5, -6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#8fc27a', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; T.add(floor);
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, .1, 100);
  const who = [['LT', -1.25, .12], ['KT', 0, 0], ['MT', 1.25, -.12]], chars = [];
  for (const [n, x, yaw] of who) {
    const ch = await loadRigged(`../../models/${n}.glb`, 1.45); ch.obj.position.set(x, 0, 0); ch.obj.rotation.y = yaw; T.add(ch.obj);
    for (const [a] of SEG) ch.bake(a, await loadAnim(`../../models/anim/${a}.fbx`), { extra: a === 'wave' ? WAVE_FIX : {} });
    chars.push(ch);
  }
  const post = makePost(renderer, T, cam); const keys = [];
  function frame(t) {
    keys.length = 0;
    let i = 0; SEG.forEach((s, j) => { if (t >= s[1]) i = j; });
    const [a, t0] = SEG[i], k = i > 0 ? clamp((t - t0) / XF) : 1;
    chars.forEach((ch, c) => {
      const lt = t - t0 + c * .15;                                            // 三個人錯開一點，才不會像同一個人複製
      if (k < 1) ch.play(SEG[i - 1][0], t - SEG[i - 1][1] + c * .15, { mix: { name: a, t: lt, w: ease(k) } });
      else ch.play(a, lt);
    });
    const look = camAt(cam, [[0, [0, 1.05, 4.9], [0, .8, 0], 30, 'cut'], [12, [.4, 1.1, 4.7], [0, .8, 0], 30]], t);
    post.set({ scene: T, camera: cam, sat: 1.05, tint: '#ffffff', vig: .25, t, focus: cam.position.distanceTo(look), aperture: .0002, maxblur: .002, bloom: .12, threshold: .9, radius: .4, fade: 0 });
    post.render();
  }
  function overlay(c, t) {
    let i = 0; SEG.forEach((s, j) => { if (t >= s[1]) i = j; });
    c.save(); c.font = '800 54px "Comic Relief",sans-serif'; c.fillStyle = '#23324a'; c.textAlign = 'left';
    c.fillText(['1 idle', '2 wave', '3 walk', '4 jump'][i], 60, 90); c.restore();
  }
  return { dur: DUR, songStart: 0, frame, keys, overlay };
}
