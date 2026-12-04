// egg_trees.js — 7 棵主題聖誕樹檢查場景：群育館外紅磚路旁排一列，Ken、水鈴站在路上比大小；每 1 秒一個鏡頭。
// Themed-tree check: seven trees along the brick path outside the hall, Ken and Shuiling for scale; one camera per second.
import * as THREE from 'three';
import { buildQunyu, toWorld, U } from '../engine/qunyu.js';
import { makeThemeTree, TREE_ORDER } from '../engine/themetrees.js';
import { loadActor } from '../engine/cast.js';
import { addFace } from '../engine/face.js';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const TREE_Z = [21, 17.6, 14.2, 10.8, 7.4, 4.0, 0.6], TREE_X = -21.0;   /* 公尺：路外側、從遠到近（最後一棵離正門最近）/ metres, far to near the door */
export async function setup({ S }) {
  const { scene, camera } = S; scene.background = new THREE.Color('#9ccbf0');
  const hall = buildQunyu(scene); hall.set({ door: 0.9 });
  const trees = [];
  for (let k = 0; k < 7; k++) { const tr = await makeThemeTree(TREE_ORDER[k], { h: 4.8, seed: k + 1 }); tr.root.position.copy(toWorld(TREE_X, -0.8, TREE_Z[k])); tr.root.rotation.y = Math.PI / 2 - 0.25;   /* 正面（掛滿的那面）對著路 / the full side faces the path */ scene.add(tr.root); trees.push(tr); }
  window.TREES = trees.map(t => [t.kind, t.count]);
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', 2.2, ['idle']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', 2.55, ['idle']);
  const fk = addFace(ken, 'ken', 2.2), fs = addFace(sl, 'shuiling', 2.55); scene.add(ken.root, sl.root);
  const base = toWorld(-17.5, -0.8, 17.6); ken.root.position.copy(base); sl.root.position.copy(base.clone().add(v3(0, 0, 1.4))); ken.root.rotation.y = sl.root.rotation.y = -Math.PI / 2 - 0.5;
  const tp = (k) => toWorld(TREE_X, -0.8, TREE_Z[k]);
  const VIEWS = [['紅磚路全景', () => [toWorld(-15.5, 1.6, 26), toWorld(-20, 0.6, 6)], 50]];
  for (let k = 0; k < 7; k++) VIEWS.push([TREE_ORDER[k], () => [tp(k).add(v3(7.2, 3.0, 1.6)), tp(k).add(v3(0, 2.4, 0))], 45]);
  const frame = (t) => {
    const i = Math.min(VIEWS.length - 1, Math.floor(t)), [cp, look] = VIEWS[i][1]();
    trees.forEach(tr => tr.set({ light: 1, t })); ken.play('idle', t); sl.play('idle', t); fk.set({}); fs.set({});
    camera.position.copy(cp); camera.lookAt(look); camera.fov = VIEWS[i][2]; camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  };
  return { dur: VIEWS.length, frame, cards: {}, rigged: [ken, sl] };
}
