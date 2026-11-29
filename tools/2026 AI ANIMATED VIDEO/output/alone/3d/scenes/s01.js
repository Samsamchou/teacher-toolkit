// s01 — 前奏＋Verse 1（全曲 0–22.8 s；本地秒 t＝全曲秒）情境 1：Kai 重感冒在家
//   前奏 0–4.0      夜空往下飛進小鎮，只有 Kai 的窗戶亮著；片名 Alone
//   #1  4.0 → Kai（K1）躺在床上發呆，額頭退熱貼；牆上月曆圈了 5 天
//   #2  9.9 → 教室（白天）：Angela（A1）坐著回頭看 Kai 的空位
//   #3 12.7 → 從上往下看 Kai，頭上光點繞圈（頭昏）→ 床頭體溫計升到 38.5
//   #4 20.5 → Kai（K2）坐起來把全班合照抱在胸前；照片裡亮起一顆光點，他頭上也亮起自己的光點
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, makeChar, loadModel, camAt, valAt, lightRig } from '../engine/world.js';
import { kaiRoom, classroom, town, lightNet, alignModel, glowTex, BED, PLACES, DESK } from './sets.js';

const S0 = 0, DUR = 22.8, M = '../../models/';
// K1 躺姿：網格主軸（src 量的）頭朝 (−.712,.618,−.332)、身體正面朝 (.618,.777,.12) / K1 mesh axes
// 被子上緣的 z（每個姿勢）/ where the blanket's top edge sits for each pose
export const Z0 = { K1: -.93, K2: -1.24, K3: -1.24 };
export const K1_AXES = { head: [-.712, .618, -.332], front: [.618, .777, .12] };

export async function setup({ renderer }) {
  // ════════ T. 夜晚小鎮 / night town ════════
  const T = new THREE.Scene(); T.background = C('#0e1430'); T.fog = new THREE.Fog('#121a3a', 40, 190);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 800);
  // ════════ R. Kai 的臥室 / Kai's bedroom ════════
  const R = new THREE.Scene(); R.background = C('#141a33');
  const room = kaiRoom(R); const rL = lightRig(R);
  rL.key.color.set('#9fb6ff'); rL.key.intensity = 1.5; rL.key.position.set(-.5, 4.5, -7); rL.key.target.position.set(1.4, .4, -.8);
  rL.hemi.color.set('#8a9ad0'); rL.hemi.groundColor.set('#3a3040'); rL.hemi.intensity = .75; rL.rim.intensity = 0;
  const rCam = new THREE.PerspectiveCamera(36, 16 / 9, .02, 300);
  const kai = await makeChar(M, { K2: 'K2.glb' }, { default: .9 }); R.add(kai);
  const k1 = await loadModel(M + 'K1.glb', 1.18, { axis: 'xz' }); alignModel(k1, K1_AXES.head, K1_AXES.front, [0, 0, -1], [0, 1, 0], 1.42); R.add(k1);
  const net = lightNet(R, { size: .22, width: .008 });
  net.point('kai', V(BED.x, 1.5, -1.42)); net.point('photo', V(BED.x - .02, .9, -1.31), '#ffb070');
  // 頭昏的小光點（繞圈）/ dizzy motes circling above his head
  const dizzy = []; for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#cfe0ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.09); R.add(s); dizzy.push(s); }
  // ════════ K. 教室（白天）/ classroom by day ════════
  const K = new THREE.Scene(); K.background = C('#cfe8ff');
  const cls = classroom(K); const kCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 200);
  const ang = await makeChar(M, { A1: 'A1.glb' }, { default: 1.24 }); K.add(ang);
  const seat = cls.desks.find(d => d.r === 1 && d.c === 1), empty = cls.desks.find(d => d.r === 1 && d.c === 0);
  // 其他桌上放書包，教室才像有人 / school bags on other desks
  cls.desks.forEach((d, i) => { if (d === seat || d === empty) return; if (d.r === 0 && d.c < 2) { d.obj.visible = false; return; }   // 鏡頭前的兩張桌子拿掉 / remove the two desks in front of the lens
    for (let j = 0; j < 2; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .27), new THREE.MeshStandardMaterial({ color: ['#e0475a', '#3a7ad8', '#f2c230', '#4aa84a', '#9a6ad8'][(i + j) % 5], roughness: .8 }));
      b.position.set(d.x + .12, DESK.top + .03 + j * .031, d.z - .02); b.rotation.y = .2 * j; b.castShadow = true; K.add(b); } });
  // Kai 的空位：桌上立著名牌 / Kai's empty desk has a name card
  { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#3a7ad8'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118);
    g.fillStyle = '#2a3a5a'; g.font = '800 84px "Comic Relief",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Kai', 128, 68); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.26, .13), new THREE.MeshStandardMaterial({ map: tx, roughness: .9, side: THREE.DoubleSide })); tag.position.set(empty.x, DESK.top + .085, empty.z - .05); tag.rotation.set(-.25, Math.PI, 0); K.add(tag); }

  const post = makePost(renderer, T, tCam);
  const fill = (L, cam, k, col = '#dfe6ff', d = 4) => { L.fill.position.copy(cam.position).add(V(0, .2, 0)); L.fill.intensity = k; L.fill.distance = d; L.fill.color.set(col); };
  const keys = [];

  function frame(t, st) {
    keys.length = 0; if (st >= 4 && st < 9.9) keys.push('lost'); else if (st >= 9.9 && st < 12.7) keys.push('know'); else if (st >= 12.7 && st < 20.5) keys.push('mind'); else if (st >= 20.5) keys.push('let go');
    post.set({ sat: 1, tint: '#ffffff', vig: .35, fade: 0, t: st, aperture: .0015, maxblur: .006, bloom: .6, threshold: .8, radius: .5 });

    // ───── 前奏：夜空往下飛進小鎮 / intro: descend into the town
    if (st < 4.0) {
      post.set({ scene: T, camera: tCam });
      const k = ease(prog(st, 0, 4.0));
      camAt(tCam, [[0, [10, 70, 60], [0, 0, 0], 40, 'cut'], [4.0, [3.5, 6, 11], [0, 2.2, 0], 36]], st);
      // 一開始整個鎮都暗，只有 Kai 家亮 / only Kai's windows glow
      post.set({ focus: tCam.position.distanceTo(PLACES.kai), aperture: .0004, maxblur: .003, bloom: .9, threshold: .55, fade: 1 - clamp(st / .8) });
      post.render(); return;
    }
    // ───── #2 教室：Angela 回頭看空位 / classroom: Angela looks at the empty seat
    if (st >= 9.9 && st < 12.7) {
      post.set({ scene: K, camera: kCam }); ang.setPose('A1');
      const ch = V(seat.x, 0, seat.z + DESK.d / 2 + .3); ang.position.set(ch.x, 0, ch.z - .075); ang.rotation.y = Math.PI;
      const face = V(ch.x, 1.08, ch.z);
      // 從黑板方向看回來：Angela 在左、Kai 的空位在右 / from the blackboard side: Angela left, the empty desk right
      camAt(kCam, [[9.9, [ch.x - .2, 1.45, ch.z - 2.75], [ch.x - .62, .82, ch.z - .1], 34, 'cut'], [12.7, [ch.x - .3, 1.42, ch.z - 2.55], [ch.x - .62, .82, ch.z - .1], 33]], st);
      post.set({ focus: kCam.position.distanceTo(face), aperture: .002, maxblur: .007, bloom: .35, threshold: .9, sat: 1.05, tint: '#fff8ee' });
      post.render(); return;
    }
    // ───── 臥室 / bedroom
    post.set({ scene: R, camera: rCam });
    room.cal.draw(0); const bx = BED.x; room.lamp.intensity = .9;
    k1.visible = false; kai.setPose(null); dizzy.forEach(s => s.visible = false);
    net.update(st, st >= 20.5 ? { photo: 20.9, kai: 21.6 } : {}, {});
    if (st < 20.5) { k1.visible = true; k1.position.set(bx, BED.top - .01, -1.03); room.drape('K1', k1, Z0.K1); }
    if (st < 9.9) {   // #1 床上發呆：從床尾高處慢慢推近 / high angle from the foot of the bed, slow push
      camAt(rCam, [[4.0, [.35, 2.05, 1.05], [bx - .05, .55, -1.05], 40, 'cut'], [9.9, [.75, 1.85, .45], [bx, .6, -1.25], 36]], st);
      fill(rL, rCam, 1.1, '#dfe6ff', 5);
      post.set({ focus: rCam.position.distanceTo(V(bx, .65, -1.5)), aperture: .0018 });
    } else if (st < 16.4) {   // #3a 從上往下：頭上光點繞圈 / top-down, motes circle his head
      const head = V(bx, .72, -1.6);
      dizzy.forEach((s, i) => { s.visible = true; const a = st * 1.6 + i * Math.PI * 2 / dizzy.length, r = .2 + .03 * Math.sin(st * 3 + i);
        s.position.set(head.x + Math.cos(a) * r, head.y + .08 + .03 * Math.sin(st * 4 + i), head.z + Math.sin(a) * r); s.material.opacity = .55 + .35 * Math.sin(st * 5 + i); });
      camAt(rCam, [[12.7, [bx - .45, 2.15, -.35], [bx, .55, -1.35], 34, 'cut'], [16.4, [bx - .3, 1.95, -.65], [bx, .55, -1.45], 30]], st);
      fill(rL, rCam, 1.0, '#dfe6ff', 4);
      post.set({ focus: rCam.position.distanceTo(head), aperture: .0016 });
    } else if (st < 20.5) {   // #3b 床頭體溫計 38.5 / the thermometer climbs to 38.5
      const v = lerp(37.0, 38.5, easeOut(prog(st, 16.8, 18.6))); room.tScreen.draw(v);
      const th = room.thermo.position.clone();
      camAt(rCam, [[16.4, [th.x - .42, th.y + .3, th.z + .42], th.toArray(), 30, 'cut'], [20.5, [th.x - .34, th.y + .25, th.z + .34], th.toArray(), 28]], st);
      fill(rL, rCam, .25, '#fff0dc', 2); room.lamp.intensity = .35;
      post.set({ focus: rCam.position.distanceTo(th), aperture: .006, maxblur: .012, bloom: .25, threshold: .95 });
    } else {   // #4 坐起來抱著照片；照片裡亮起一顆光點，他頭上也亮起 / sits up hugging the photo; dots light up
      kai.setPose('K2'); kai.position.set(bx, BED.top - .01, -1.42); kai.rotation.y = -.12; room.drape('K2', kai.pose('K2'), Z0.K2);
      camAt(rCam, [[20.5, [bx - .85, 1.05, .0], [bx, .98, -1.4], 36, 'cut'], [22.8, [bx - .75, 1.03, -.15], [bx, 1.0, -1.4], 34]], st);
      fill(rL, rCam, 1.2, '#e6ebff', 3);
      post.set({ focus: rCam.position.distanceTo(V(bx, .95, -1.35)), aperture: .0024 });
    }
    post.render();
  }
  // 片名 / title card over the intro
  function overlay(c, t, st) {
    if (st > 4.2) return; const a = clamp((st - .6) / .7) * (1 - clamp((st - 3.4) / .6));
    if (a <= 0) return; c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = 'rgba(255,214,120,.9)'; c.shadowBlur = 40; c.fillStyle = '#fff4d8'; c.font = '800 150px "Comic Relief",sans-serif'; c.fillText('Alone', 960, 420);
    c.shadowBlur = 0; c.font = '400 46px "Comic Relief",sans-serif'; c.fillStyle = 'rgba(255,244,216,.85)'; c.fillText((SONG.cues[9] || [])[2] || '', 960, 540)   /* 副標＝第 10 句歌詞，從 song-data.js（不入庫）讀 */; c.restore();
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay };
}
