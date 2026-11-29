// facedemo — 表情測試（不是正片）：Luke、Kai、Mandy 半身，12 秒：
//   0–3 站著、平常表情、會眨眼 → 3–6 揮手＋大笑 → 6–9 難過 → 9–12 唱歌嘴型（ah／oo／閉 輪流）。
import { THREE, C, clamp, ease, makePost, camAt, lightRig } from '../engine/world.js';
import { loadAnim, loadRigged } from '../engine/rig.js';

const DUR = 12, SEG = [['idle', 0], ['wave', 3], ['idle', 6], ['idle', 9]], XF = .35, LABEL = ['1 blink', '2 happy', '3 sad', '4 singing'];
const WAVE_FIX = { RightArm: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -50 * Math.PI / 180, 0)) };
const SING = ['singA', 'singA', 'base', 'singO', 'singA', 'base', 'singO', 'base'];   // 每 0.155 秒換一格（97 BPM 的十六分音符）

export async function setup({ renderer }) {
  const T = new THREE.Scene(); T.background = C('#bfe3f5');
  const L = lightRig(T); L.hemi.intensity = 1.6; L.key.position.set(3, 6, 6); L.key.target.position.set(0, 1, 0); L.rim.position.set(-4, 5, -6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#8fc27a', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; T.add(floor);
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, .1, 100);
  const who = [['LT', -.78, .15], ['KT', 0, 0], ['MT', .78, -.15]], chars = [];
  for (const [n, x, yaw] of who) {
    const ch = await loadRigged(`../../models/${n}.glb`, 1.45); ch.obj.position.set(x, 0, 0); ch.obj.rotation.y = yaw; T.add(ch.obj);
    for (const a of ['idle', 'wave']) ch.bake(a, await loadAnim(`../../models/anim/${a}.fbx`), { extra: a === 'wave' ? WAVE_FIX : {} });
    await ch.loadFace('../../characters/faces', n); chars.push(ch);
  }
  const post = makePost(renderer, T, cam); const keys = [];
  function frame(t) {
    keys.length = 0;
    let i = 0; SEG.forEach((s, j) => { if (t >= s[1]) i = j; });
    const [a, t0] = SEG[i], k = i > 0 ? clamp((t - t0) / XF) : 1;
    chars.forEach((ch, c) => {
      const lt = t + c * .4;
      if (k < 1 && SEG[i - 1][0] !== a) ch.play(SEG[i - 1][0], lt, { mix: { name: a, t: a === 'wave' ? t - t0 : lt, w: ease(k) } });
      else ch.play(a, a === 'wave' ? t - t0 + c * .1 : lt);
      const blink = ch.blinkAt(t, c + 1);
      if (i === 0) ch.face.set(blink ? 'blink' : 'base', 'base');
      else if (i === 1) ch.face.set('happy', 'happy');
      else if (i === 2) ch.face.set(blink ? 'blink' : 'sad', 'sad');
      else ch.face.set(blink ? 'blink' : 'base', SING[Math.floor((t - 9) / .155 + c * 3) % SING.length]);
    });
    camAt(cam, [[0, [0, 1.12, 3.3], [0, 1.02, 0], 30, 'cut'], [12, [.15, 1.14, 3.1], [0, 1.02, 0], 30]], t);
    post.set({ scene: T, camera: cam, sat: 1.05, tint: '#ffffff', vig: .2, t, focus: 3.2, aperture: .0002, maxblur: .002, bloom: .1, threshold: .92, radius: .4, fade: 0 });
    post.render();
  }
  function overlay(c, t) {
    let i = 0; SEG.forEach((s, j) => { if (t >= s[1]) i = j; });
    c.save(); c.font = '800 54px "Comic Relief",sans-serif'; c.fillStyle = '#23324a'; c.textAlign = 'left'; c.fillText(LABEL[i], 60, 90); c.restore();
  }
  return { dur: DUR, songStart: 0, frame, keys, overlay };
}
