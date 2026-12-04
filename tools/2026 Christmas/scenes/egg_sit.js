// egg_sit.js — 盤腿坐檢查場景：Ken、水鈴（骨架）＋方塊小朋友在群育館坐好；每 1 秒一個鏡頭。
// Cross-legged check: Ken and Shuiling (rigged) plus the voxel kids seated in the hall; one camera per second.
import * as THREE from 'three';
import { buildQunyu, toWorld, U } from '../engine/qunyu.js';
import { buildCrowd } from '../engine/crowd.js';
import { loadActor } from '../engine/cast.js';
import { addFace } from '../engine/face.js';
import { solveCross, crossPose, crossReport } from '../engine/crossleg.js';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export async function setup({ S }) {
  const { scene, camera } = S; scene.background = new THREE.Color('#9ccbf0');
  const hall = buildQunyu(scene); hall.set({ door: 0 });
  const RES = new Set(['5:0:0', '5:0:1']);   /* 5 年級那區第一排留兩個位子給 Ken、水鈴 / two seats for Ken and Shuiling */
  const crowd = buildCrowd(scene, { front: toWorld(0, 0, -7.6), facing: Math.PI, skip: (g, row, c) => RES.has(`${g}:${row}:${c}`) });
  const seatK = crowd.seats.find(s => s.g === 5 && s.row === 0 && s.c === 0).pos, seatS = crowd.seats.find(s => s.g === 5 && s.row === 0 && s.c === 1).pos;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', 2.2, ['idle']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', 2.55, ['idle']);
  const fk = addFace(ken, 'ken', 2.2), fs = addFace(sl, 'shuiling', 2.55); scene.add(ken.root, sl.root);   /* addFace 會暫時把人搬到別的場景，要先做 / addFace borrows the root, so call it first */
  const GK = solveCross(ken), GS = solveCross(sl);   /* 水鈴膝蓋在裙子下、幾乎貼地：手也放膝蓋上（往上放會浮在空中，12/02 試過）/ hands on the knees; raising them made them float */ window.CROSS = { ken: GK.rep, sl: GS.rep };
  const kidOf = (g, row, c) => crowd.kids.find(k => k.g === g && k.row === row && k.c === c);
  const near = kidOf(5, 0, 2), near2 = kidOf(2, 3, 1);
  const VIEWS = [
    ['Ken、水鈴正面低角度', () => [seatK.clone().add(v3(0.7, 1.1, -3.4)), seatK.clone().add(v3(0.7, 0.8, 0))], 40],
    ['Ken、水鈴側面', () => [seatK.clone().add(v3(4.2, 0.9, 0.3)), seatK.clone().add(v3(0.6, 0.6, 0))], 40],
    ['Ken、水鈴 3/4 上方', () => [seatK.clone().add(v3(-2.6, 3.0, -2.6)), seatK.clone().add(v3(0.6, 0.4, 0))], 40],
    ['方塊小朋友正面', () => [near.root.position.clone().add(v3(-0.4, 1.0, -2.6)), near.root.position.clone().add(v3(0, 0.7, 0))], 40],
    ['方塊小朋友側面', () => [near2.root.position.clone().add(v3(3.0, 0.8, 0)), near2.root.position.clone().add(v3(0, 0.6, 0))], 40],
    ['鏡頭 B：舞台上往觀眾', () => [toWorld(1.5, 2.9, -12.2), toWorld(0, 0.4, 0)], 55],
    ['鏡頭 A：後方看台往舞台', () => [toWorld(0, 6.2, 16.2), toWorld(0, 0.8, -8)], 55],
    ['俯視', () => [toWorld(0, 34, -2.5), toWorld(0, 0, -2.6)], 40],
    ['單獨：正面', () => [ISO.clone().add(v3(0.8, 1.0, -3.6)), ISO.clone().add(v3(0.8, 0.6, 0))], 40],
    ['單獨：側面（Ken 左邊）', () => [ISO.clone().add(v3(-3.4, 0.7, 0)), ISO.clone().add(v3(0, 0.5, 0))], 40],
    ['單獨：正上方', () => [ISO.clone().add(v3(0.8, 4.6, -0.3)), ISO.clone().add(v3(0.8, 0, 0))], 40],
    ['單獨：背面', () => [ISO.clone().add(v3(0.8, 1.2, 3.6)), ISO.clone().add(v3(0.8, 0.6, 0))], 40],
  ];
  const ISO = toWorld(7, 0, 11.5);   /* 單獨檢查的位置（館後方空地）/ an empty spot for isolated checks */
  const frame = (t) => {
    const i = Math.min(VIEWS.length - 1, Math.floor(t)), [cp, look] = VIEWS[i][1]();
    hall.group.getObjectByName('hall-ceiling').visible = i !== 7 && i !== 10;
    const iso = i >= 8, pk = iso ? ISO : seatK, ps = iso ? ISO.clone().add(v3(1.6, 0, 0)) : seatS;
    crossPose(ken, GK, { x: pk.x, z: pk.z, yaw: Math.PI }); crossPose(sl, GS, { x: ps.x, z: ps.z, yaw: Math.PI });
    fk.set({ eyes: 'open', mouth: 'smile' }); fs.set({ eyes: 'open', mouth: 'smile' });
    for (const k of crowd.kids) k.set({ t });
    camera.position.copy(cp); camera.lookAt(look); camera.fov = VIEWS[i][2]; camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
    window.REPORT = { ken: crossReport(ken), sl: crossReport(sl) };
  };
  return { dur: VIEWS.length, frame, cards: {}, rigged: [ken, sl] };
}
