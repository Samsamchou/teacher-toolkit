// egC.js — 彩蛋 E13 前段（約 6.5 秒）：群育館裡全校已經坐好，Ken、水鈴從正門（舞台旁的玻璃門）走進來，沿舞台前面往座位走；前排幾個小朋友轉頭看他們。之後剪接到 eg13（兩人已經坐好）。
// Easter egg E13 opening: the school is seated; Ken and Shuiling come in through the main door and walk along the front toward their seats. Cuts to eg13.
import * as THREE from 'three';
import { ease, clamp01 } from '../engine/kit.js';
import { buildQunyu, toWorld, U, HALL } from '../engine/qunyu.js';
import { buildCrowd } from '../engine/crowd.js';
import { makeThemeTree } from '../engine/themetrees.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { makeWalker } from '../engine/eggwalk.js';
import { farTiles, contactShadow, footShadows } from '../engine/campusfix.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), seg = (t, a, b) => clamp01((t - a) / (b - a));
export async function setup({ S }) {
  const { scene, camera } = S; scene.background = new THREE.Color('#9ccbf0');
  const hall = buildQunyu(scene); hall.set({ door: 1, doorL: 1 }); farTiles(scene); contactShadow(scene);
  const RES = new Set(['5:0:0', '5:0:1']), crowd = buildCrowd(scene, { front: toWorld(0, 0, -7.6), facing: Math.PI, skip: (g, row, c) => RES.has(`${g}:${row}:${c}`) });
  const big = await makeThemeTree('all', { h: 9.0, n: 140 }); big.root.position.copy(toWorld(10.0, 0, -8.6)); big.root.rotation.y = Math.atan2(-10, 6); scene.add(big.root); big.set({ light: 0 });
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', 2.2, ['idle', 'walk']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', 2.55, ['idle', 'walk']);
  const fk = addFace(ken, 'ken', 2.2), fs = addFace(sl, 'shuiling', 2.55); scene.add(ken.root, sl.root);
  const kbag = await closedBag(0.32, null, '#e8792a', '#24305e'), sbag = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbag.name = 'kbag-worn'; sbag.name = 'sbag-worn';
  const kWear = wearBag(ken, kbag, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbag, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  // 從門外平台走進門，沿舞台前往右走（Ken 在前、水鈴跟在後面）/ in through the door and along the front of the stage
  const wK = makeWalker(ken, [toWorld(-13.2, 0, -9.9), toWorld(-11.6, 0, -9.9), toWorld(-4.6, 0, -9.6)], { t0: 0.0, rate: 1.35, rest: 0.36 });   /* 12/03：手一直往外張，不插進大腿（和校園那段一樣）/ arms out of the thighs, as in egB */
  const wS = makeWalker(sl, [toWorld(-14.4, 0, -10.2), toWorld(-11.6, 0, -10.3), toWorld(-4.6, 0, -10.2)], { t0: 0.0, rate: 1.35, ph: 0.4, rest: 0.58, armsOut: 0.08 });
  const END = 6.5;
  function frame(t) {
    for (const [ch, f, W, sd] of [[ken, fk, wK, 0], [sl, fs, wS, 1]]) { W.pose(t, { idleT: t + sd }); ch.lookAt(ch.root.position.clone().add(v3(1.5, 1.4, 3.2)), 0.5, 40, 8, 12); f.set({ eyes: blinkAt(t, sd) ? 'blink' : 'happy', mouth: 'smile' }); }
    kWear.update(true); sWear.update(true);
    // 前排靠走道的小朋友轉頭看他們進來 / front-row kids near the walkway turn to look
    const mid = ken.root.position.clone().lerp(sl.root.position, 0.5);
    for (const k of crowd.kids) { const rel = mid.clone().sub(k.root.position), dist = rel.length() / U; let turn = 0;
      if (dist < 7.5 && k.row <= 1 && k.g <= 3) { const a = Math.atan2(rel.x, rel.z) - k.root.rotation.y; turn = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(a), Math.cos(a)))) * ease.io(seg(t, 1.2 + (k.seed % 5) * 0.15, 1.9 + (k.seed % 5) * 0.15)); }
      k.set({ turn, t, mood: 'smile' }); }
    const k = ease.io(seg(t, 0, END)), cp = toWorld(-1.6 - 3.2 * k, 2.8 - 0.6 * k, -0.4 - 3.0 * k), lk = mid.clone().add(v3(0, 1.1, 0)).lerp(toWorld(-6.0, 0.9, -8.4), 0.35); camera.position.copy(cp); camera.lookAt(lk); camera.fov = 44;   /* 12/03：兩人太小像停格 → 鏡頭從全校後面往前推、跟著兩人 / they were too small (read as a freeze): push in and follow */   /* 前景是坐好的全校，遠處兩人從正門進來 / the seated school in front, the two coming in at the far door */ camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  }
  const faces = () => [ken, sl].map(c => c.facePoint(v3()));
  const noThrough = (t) => [['Ken–背包', ken, kbag, 0.02], ['水鈴–背包', sl, sbag, 0.02]];
  const FS = footShadows(scene, [ken, sl], 0);   /* 12/03 審片：腳下的地是亮的，看起來像浮空 → 每隻腳下加接地陰影 / contact shadows under the feet */
  return { dur: END, frame: (t) => { frame(t); FS.update(); }, faces, noThrough, rigged: () => [ken, sl], cards: {} };
}
