import { THREE, V } from '../engine/world.js';
import { kaiRoom4, classroom4, homeSet, street4, makePost4, photoFrame, phone, thermometer } from './sets4.js';
export async function setup({ renderer }) {
  const S = [], add = async (f, views) => { const s = new THREE.Scene(); s.background = new THREE.Color('#101830'); const r = await f(s); views.forEach(v => S.push({ s, r, v })); };
  await add(async s => { const r = await kaiRoom4(s, renderer); r.setTops(.4); const f = await photoFrame(.22); f.position.set(0, .65, -1.6); s.add(f); const p = await phone(); p.position.set(-.28, .61, -1.55); p.rotation.x = -.3; p.screen.draw(1); p.light.intensity = .3; s.add(p); return r; }, [{ p: [0, 1.35, 3.3], l: [0, .95, -1], t: 0 }, { p: [1.2, 1.2, 2], l: [-.3, .9, -1.4], t: 0 }, { p: [0, 1.35, 3.3], l: [0, .95, -1], t: 1 }]);
  await add(s => classroom4(s, renderer), [{ p: [2.8, 1.7, 1.8], l: [-.8, .8, -1.2], t: 1 }, { p: [0, 1.5, -3.4], l: [-.6, .8, 1], t: 1 }]);
  await add(s => homeSet(s, renderer, { wall: '#d9a7a0', curtain: '#ffd9a0' }), [{ p: [0, 1.15, 3.4], l: [0, 1.1, 0], t: 0 }]);
  await add(s => street4(s, renderer), [{ p: [3, 3.2, 12], l: [0, 2.4, 0], t: 0 }, { p: [14, 24, 34], l: [0, 1, 0], t: 0 }, { p: [1.6, 1.7, 6.4], l: [0, 1.5, 0], t: 1 }]);
  const cam = new THREE.PerspectiveCamera(38, 16 / 9, .05, 300), post = makePost4(renderer, S[0].s, cam);
  return { dur: S.length, songStart: 0, keys: [], frame(t) { const x = S[Math.min(S.length - 1, Math.floor(t))]; x.r.setTime && x.r.setTime(x.v.t); cam.position.set(...x.v.p); cam.lookAt(V(...x.v.l)); cam.updateProjectionMatrix(); post.set({ scene: x.s, camera: cam, sat: 1.05, vig: .25, focus: cam.position.distanceTo(V(...x.v.l)), aperture: .0004, maxblur: .003, bloom: .25, threshold: .92, radius: .5, fade: 0, t }); post.render(); } };
}
