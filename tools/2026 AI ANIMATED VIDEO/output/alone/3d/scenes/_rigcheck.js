// _rigcheck — 工具測試（不是正片）：loadCast、playSad、posedProxy＋被子。Kai 睡衣躺床（lie）蓋被，2 秒。
import { THREE, V, C, makePost, camAt, lightRig } from '../engine/world.js';
import { kaiRoom, BED } from './sets.js';
import { loadCast, posedProxy, skinnedWorld } from '../engine/rig.js';
export async function setup({ renderer }) {
  const R = new THREE.Scene(); R.background = C('#141a33');
  const room = kaiRoom(R); const L = lightRig(R); L.hemi.intensity = 1.2; L.key.position.set(-.5, 4.5, -2); L.key.target.position.set(1.9, .4, -.8);
  const cam = new THREE.PerspectiveCamera(36, 16 / 9, .02, 300);
  const kai = await loadCast(R, 'KPT', ['lie']);
  // lie：量 Hips 高度和身體方向，讓人平躺在床上、頭朝床頭（−z）
  kai.obj.position.set(0, 0, 0); kai.obj.rotation.set(0, 0, 0); kai.play('lie', 0);
  const hip = kai.bones.Hips.getWorldPosition(V(0, 0, 0)), head = kai.bones.Head.getWorldPosition(V(0, 0, 0));
  const dir = head.clone().sub(hip); dir.y = 0; const ry = Math.atan2(dir.x, dir.z);   // 頭現在朝哪個水平方向
  let lo = 1e9; kai.inner.traverse(o => { if (!o.isSkinnedMesh) return; const v = V(0, 0, 0); for (let i = 0; i < o.geometry.attributes.position.count; i += 7) { skinnedWorld(o, i, v); lo = Math.min(lo, v.y); } });
  window.RIGCHECK = { hipY: hip.y, lowest: lo, headDir: [dir.x, dir.z], ry };
  const post = makePost(renderer, R, cam);
  function frame(t) {
    kai.obj.rotation.set(0, Math.PI - ry, 0); kai.obj.position.set(0, 0, 0); kai.play('lie', t);
    // 轉好方向後再把骨盆放到床中央、背貼床面
    const h = kai.bones.Hips.getWorldPosition(V(0, 0, 0)); kai.obj.position.set(BED.x - h.x, BED.top + .02 - lo, -.95 - h.z); kai.play('lie', t);
    kai.face.set(kai.blinkAt(t, 1) ? 'blink' : 'sad', 'sad');
    const px = posedProxy(kai); px.geometry.computeBoundingBox(); const bb = px.geometry.boundingBox;
    window.RIGCHECK2 = { min: bb.min.toArray(), max: bb.max.toArray(), objY: kai.obj.position.y, hips: kai.bones.Hips.getWorldPosition(V(0, 0, 0)).toArray(), head: kai.bones.Head.getWorldPosition(V(0, 0, 0)).toArray() };
    room.drape('KPT-lie', px, -1.0);
    camAt(cam, [[0, [.4, 1.9, .9], [BED.x, .55, -1.1], 40, 'cut']], t);
    post.set({ scene: R, camera: cam, sat: 1, tint: '#ffffff', vig: .3, t, focus: 2.2, aperture: .0005, maxblur: .002, bloom: .2, threshold: .9, radius: .4, fade: 0 });
    post.render();
  }
  return { dur: 2, songStart: 0, frame, keys: [] };
}
