// egg_hall.js — 群育館檢查場景：每 1 秒換一個和老師照片同角度的鏡頭（①–⑥＋外面）。
// Hall check scene: one camera per second, each matching one of the teacher's photos.
import * as THREE from 'three';
import { buildQunyu, HALL, toWorld } from '../engine/qunyu.js';

// [名稱, 相機(公尺), 看向(公尺), fov] / [label, camera (m), look-at (m), fov]
export const VIEWS = [
  ['① 正門（外）', [-24.5, 0.9, -10.0], [-13.6, 2.6, -10.0], 50],
  ['② 從舞台旁看全館', [-11.2, 1.6, -9.6], [6, 3.6, 8], 62],
  ['③ 舞台', [-4.5, 1.6, 2.0], [1.5, 3.2, -14], 55],
  ['④ 後方二樓看台', [0.5, 1.6, -3.0], [0.5, 4.2, 17], 62],
  ['⑤ 側牆＋正門（從對面看）', [9.5, 1.6, 4.0], [-13, 3.6, -3.5], 62],
  ['⑥ 舞台旁側牆', [-7.5, 1.6, -9.0], [13, 4.0, 3.0], 62],
  ['⑨ 側面外牆', [-24, 1.2, 10], [-13.5, 3.5, -4], 55],
  ['俯視配置', [0, 60, 6], [0, 0, 0.5], 40],
];

export async function setup({ S }) {
  const { scene, camera } = S; scene.background = new THREE.Color('#9ccbf0');
  const hall = buildQunyu(scene); hall.set({ door: 0.9 });
  const frame = (t) => {
    const v = VIEWS[Math.min(VIEWS.length - 1, Math.floor(t))];
    hall.group.getObjectByName('hall-ceiling').visible = v[0] !== '俯視配置';
    camera.position.copy(toWorld(...v[1])); camera.lookAt(toWorld(...v[2])); camera.fov = v[3]; camera.updateProjectionMatrix();
  };
  return { dur: VIEWS.length, frame, cards: {} };
}
