// eg13.js — 彩蛋試片（分鏡 E13–E16）：全校坐好、舞台旁大樹亮 → 燈暗、雪橇鈴、全校轉頭看正門、倒數 10→1
// → 兩扇玻璃門打開，年輕 Santa 扛著大紅袋進來，放下袋子（袋口打開露出 1–6 年級糖果）→「HO! HO! HO! Merry Christmas and Happy New Year!」
// → 彩帶和雪花、全校歡呼拍手，停在畫面（〈Deck the Halls〉）。
// Easter-egg pilot (E13–E16): the school seated, countdown 10→1, young Santa comes in with the sack, says his line, confetti, hold.
import * as THREE from 'three';
import { ease, clamp01, W, H } from '../engine/kit.js';
import { buildQunyu, toWorld, U, HALL } from '../engine/qunyu.js';
import { buildCrowd } from '../engine/crowd.js';
import { makeThemeTree } from '../engine/themetrees.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand, curlFingers, bend } from '../engine/rig.js';
import { solveCross, crossPose } from '../engine/crossleg.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { solveRodGrip, rodGrip } from '../engine/hold.js';
import { propHits } from '../engine/solid.js';
import { makeSack } from '../engine/sack.js';
import { mouthAt } from '../engine/kit.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), seg = (t, a, b) => clamp01((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const SX = -4.3, CAMY = 5.3, CAMZ = 8.6;   /* Santa 停的位置 x（公尺）、最後全景停的高度和距離 / Santa's stop x; the final wide's end height and z */
// 手套手指伸直：curlFingers 給負的角度（模型的靜止手就是半握）/ straighten the gloved fingers
function openGlove(ch, side, k) { if (k <= 0) return; for (const n in ch.bones) if (n.startsWith(side + 'Hand') && n !== side + 'Hand') ch.bones[n].quaternion.slerp(ch.restLocal[n].q, k);
  curlFingers(ch, side, [-15 * k, -45 * k, -30 * k], ['Index', 'Middle']); curlFingers(ch, side, [-20 * k, -65 * k, -45 * k], ['Ring', 'Pinky']); }
// 帽子毛球往下 drop（頭骨座標）：選頭上方、毛球那一側的頂點 / move the pompom vertices down in head-bone space
function dropPompom(ch, drop) { ch.inner.traverse(o => { if (!o.isSkinnedMesh || o.userData.pomDone) return; o.userData.pomDone = true; const g = o.geometry, pa = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const hi = o.skeleton.bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === 'Head'); if (hi < 0) return; const M = o.skeleton.boneInverses[hi].clone().multiply(o.bindMatrix), Mi = M.clone().invert(), v = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < pa.count; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } if (!/^Head/.test(o.skeleton.bones[bi].name.replace(/^mixamorig:?/, ''))) continue;
    v.fromBufferAttribute(pa, i).applyMatrix4(M); if (v.y > 0.315 && v.z > 0.105) { v.y -= drop; v.applyMatrix4(Mi); pa.setXYZ(i, v.x, v.y, v.z); n++; } }
  pa.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); o.userData.pomMoved = n; }); }
const T = { dim: 8.0, turn: 9.0, count: 9.0, door: 19.0, enter: 19.3, line: 29.9, merry: 33.2, deck: 37.2, end: 69.2 };   /* 12/03：停在畫面延長到 32 秒（老師要 30 秒以上）/ the hold is 32 s */   /* 走到 ARR≈27.5、放下袋子 28.3–29.2，再說台詞 / he arrives ~27.5, sets the sack down, then speaks */

export async function setup({ S, man }) {
  const { scene, camera } = S; scene.background = new THREE.Color('#9ccbf0');
  const hall = buildQunyu(scene);
  // 全校 3×2 區；Ken、水鈴坐 5 年級那區第一排 / the school; Ken and Shuiling in the front row of grade 5
  const RES = new Set(['5:0:0', '5:0:1']), crowd = buildCrowd(scene, { front: toWorld(0, 0, -7.6), facing: Math.PI, skip: (g, row, c) => RES.has(`${g}:${row}:${c}`) });
  const seatK = crowd.seats.find(s => s.g === 5 && s.row === 0 && s.c === 0).pos, seatS = crowd.seats.find(s => s.g === 5 && s.row === 0 && s.c === 1).pos;
  // 舞台右前方的大聖誕樹（7 種裝飾都有）/ the big tree with every kind of ornament
  const big = await makeThemeTree('all', { h: 9.0, n: 140 }); big.root.position.copy(toWorld(10.0, 0, -8.6)); big.root.rotation.y = Math.atan2(-10, 6); scene.add(big.root);
  // 人物 / the cast
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', 2.2, ['idle']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', 2.55, ['idle']);
  const ys = await loadActor('YoungSanta', '../tripo/glb/young_santa_rig.glb', 3.0, ['idle', 'walk', 'wave']);
  dropPompom(ys, 0.033);   /* 12/03 審片：毛球插在一根細白桿上，像天線 / the pompom sat on a thin white stick */
  const fk = addFace(ken, 'ken', 2.2), fs = addFace(sl, 'shuiling', 2.55), fy = addFace(ys, 'ysanta', 3.0); scene.add(ken.root, sl.root, ys.root);
  const kbag = await closedBag(0.32, null, '#e8792a', '#24305e'), sbag = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbag.name = 'kbag-worn'; sbag.name = 'sbag-worn';
  const kWear = wearBag(ken, kbag, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.165, color: '#f2c14e', tilt: 0.08 }),   /* 12/03 第三輪檢查：盤腿坐時右大腿根有 5 個頂點擦進包底；往上抬沒用（量過），包底往後傾 0.06 弧度就 0 個 → 用 0.08 / the right thigh root rubbed into the pack bottom; lifting did not help, tilting the bottom back by 0.06 rad cleared it */ sWear = wearBag(sl, sbag, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.165, color: '#2f5d3a' })   /* 盤腿坐手伸到膝蓋，肩帶放寬一點才不會碰到上臂 / wider straps for the seated pose */;
  /* 12/03 量到：手指往前下插進交叉的小腿（Ken 左手 329 個頂點在腿裡）→ 手往大腿根移、抬高、手指放平往外；量到 0 個頂點在腿裡、離腿 0.25～0.75 公分 / fingers went into the crossed shin; moved back, raised and flattened: 0 verts inside, 0.25–0.75 cm above the leg */
  let GK = solveCross(ken, { hup: 0.23, hback: 0.08, fy: 0.4, fx: 0.4, hin: -0.04 }), GS = solveCross(sl, { hup: 0.17, hback: 0.08, fy: -0.3, fx: 0.4, hin: -0.04 });   /* 用正式檢查搜尋：手、前臂 0 個頂點在腿裡，手離膝蓋 0.5～1 公分，背包離背 Ken 4.8、水鈴 2.4 公分 / searched with the real checker */
  const reseat = (pk, ps) => { if (pk) GK = solveCross(ken, pk); if (ps) GS = solveCross(sl, ps); };   /* 量測用：換一組坐姿參數 / for probes: try other seat parameters */
  // 大紅袋：扛著時袋身在右肩後面，收起來的袋口跨過肩膀到右手 / the sack: body behind the right shoulder, the gathered neck over the shoulder into the right hand
  const sack = makeSack({ h: 1.25 }); scene.add(sack.root); sack.root.name = 'sack';
  // 收起來的袋口＝一根扭起來的布（直桿），Santa 用握桿的方法握住（手指包住、不穿進去，12/02 檢查改）/ the gathered neck is a twisted rod gripped like the match and the candy cane
  const HL = 0.46, handle = new THREE.Group(); handle.name = 'sack-handle'; scene.add(handle);
  { const rod = new THREE.Mesh(new THREE.BoxGeometry(0.085, HL, 0.085), sack.red); rod.castShadow = true; handle.add(rod); const tie = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.13), new THREE.MeshStandardMaterial({ color: '#e6b437', roughness: 0.5 })); tie.position.y = -HL / 2 + 0.03; handle.add(tie); }
  const RG = solveRodGrip(ys, 'Right', handle, { hold: 0.13, hits: propHits }); RG.off.x = -0.14; RG.off.z = 0.06; RG.curl = [5, 20, 10];   /* 12/03 審片：拳頭停在桿子上面、沒握到（量到桿子離掌心 20 公分：手套模型本來就半握，指根前面那塊把桿子推出去）→ 掃描位置＋彎度，選桿子穿過拳心、指尖包到桿子前面、不穿模的那組 / scanned for a real wrap */   /* 0.03、0.08 時拖地小指碰到袋身邊緣（12/03 檢查）→ 0.13 / lower grips let the little finger touch the sack while dragging */   /* 12/03 審片：握在最上端看起來像拳頭停在桿子上 → 握中段偏上，布從拳頭上面露出來 / grip the middle so the cloth pokes out above the fist */   /* 握在袋口桿的上端（握中間會有半截露在拳頭外）/ grip near the top end */
  const strand = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.14), sack.red); m.castShadow = true; m.name = 'sack-neck'; scene.add(m); return m; });
  const placeLimb = (m, a, b) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); };
  // Santa 的路：門外平台 → 門口 → 舞台前（公尺）/ Santa's path in metres
  const P = [toWorld(-14.7, 0, -10.0), toWorld(-11.6, 0, -10.0), toWorld(SX, 0, -10.3)], segL = [P[0].distanceTo(P[1]), P[1].distanceTo(P[2])], L = segL[0] + segL[1];   /* 12/03 審片：停在 −5.0 時舞台布幕的金色邊條剛好在帽子、手的後面（像天線、像拉繩）→ 往中間 0.7 m */
  const L0 = P[0].distanceTo(P[1]) + P[1].distanceTo(toWorld(-5.0, 0, -10.3)), SPD = 1.5 * L / L0;   /* 路變長，走路動作和速度一起放大，到達時間不變、腳不滑 / same arrival time, no foot slide */
  const vY = ys.strideSpeed('walk'), dW = ys.clips.walk.duration, ARR = T.enter + L / (vY * SPD);   /* 走路動作放快 1.5 倍（年輕、有精神），腳不滑 / walk clip 1.5x, feet do not slide */
  const along = (d) => d <= segL[0] ? P[0].clone().lerp(P[1], d / segL[0]) : P[1].clone().lerp(P[2], Math.min(1, (d - segL[0]) / segL[1]));
  const DOOR = toWorld(HALL.x0, 1.4, -10.0);
  // 彩帶＋雪花（天花板落下，只由時間決定）/ confetti and snow falling from the ceiling
  const NC = 700, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.07), new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), NC); conf.name = 'sky-confetti'; conf.frustumCulled = false; scene.add(conf);
  const ccol = ['#ff4a5a', '#ffd23a', '#4ad07a', '#4aa8ff', '#ffffff', '#ff8ad0', '#ffffff'];
  for (let i = 0; i < NC; i++) conf.setColorAt(i, new THREE.Color(ccol[i % ccol.length]));
  const R = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const O = new THREE.Object3D();
  function confetti(t) { const t0 = T.merry; for (let i = 0; i < NC; i++) { const st = t0 + R(i, 1) * 9, age = i % 2 && t > st ? (t - st) % 11 : t - st; if (age < 0) { O.position.set(0, -50, 0); O.scale.setScalar(0.001); } else { const sp = 0.9 + R(i, 2) * 0.6, x = (R(i, 3) - 0.5) * 22, z = -11.5 + (R(i, 4)) * 6.5,   /* 只在舞台前那一帶落，不會飄到鏡頭前變一大片 / only in front of the stage, never right in front of a camera */ y = HALL.h - 0.2 - age * sp;
      O.position.copy(toWorld(x + Math.sin(age * 2 + i) * 0.4, Math.max(0.02, y), z)); O.rotation.set(age * 3 + i, age * 2.3 + i * 0.7, age * 1.7); O.scale.setScalar(y <= 0.02 ? 1 : 1); } O.updateMatrix(); conf.setMatrixAt(i, O.matrix); } conf.instanceMatrix.needsUpdate = true; }
  const m01 = man.E01;
  // 鏡頭 / shots
  const SH = [
    { t0: 3.0, t1: 6.8, cam: (t) => [toWorld(lerp(4.2, 4.8, seg(t, 3.0, 6.8)), 2.2, lerp(-3.4, -4.0, seg(t, 3.0, 6.8))), toWorld(9.6, 3.0, -8.6)], fov: 48 },   /* 12/03 審片：大樹亮起只在遠景看不出來 → 切近景看它由下往上亮 / a closer view of the big tree lighting up */
    { t0: 0.0, t1: 8.3, cam: (t) => [toWorld(0, lerp(6.4, 5.2, seg(t, 0, 8.3)), lerp(16.4, 12.0, seg(t, 0, 8.3))), toWorld(0.8, 1.2, -8.6)], fov: 52 },     // A：後方看台往舞台 / from the back gallery
    { t0: 8.3, t1: 14.0, cam: (t) => [toWorld(1.6, 2.6, -11.9), toWorld(-1.4, 0.5, -3.4)], fov: 50 },                                                // B：舞台上往觀眾 / from the stage
    { t0: 14.0, t1: 20.6, cam: (t) => [toWorld(-7.4, 1.5, -6.2), toWorld(-13, 1.6, -10.2)], fov: 44 },                                              // C：看正門 / the door
    { t0: 20.6, t1: 27.0, cam: (t) => { const p = ys.root.position; return [toWorld(-8.6, 1.35, -5.0), p.clone().add(v3(0, 1.7, 0))]; }, fov: 46 },  // 跟著 Santa 走進來 / follow Santa in
    { t0: 27.0, t1: 37.2, cam: (t) => [toWorld(SX - 0.1, 1.45, lerp(-6.6, -7.2, ease.io(seg(t, 29.6, 37.2)))), toWorld(SX - 0.2, 1.05, -10.3)], fov: 42 },   /* 說台詞時慢慢推近（停格檢查）/ slow push-in during the line */   /* 拉近：Santa 約佔畫面 2/3，袋子在字幕上面 / closer, sack above the subtitle */                                          // 中景：Santa 正面（前排小朋友的頭在下面）/ Santa medium
    { t0: 37.2, t1: 47.2, cam: (t) => [toWorld(lerp(-3.24, -3.55, seg(t, 37.2, 47.2)), lerp(2.6, 2.1, seg(t, 37.2, 47.2)), lerp(-2.0, -4.4, seg(t, 37.2, 47.2))), toWorld(SX + 0.6, 1.05, -10.0)], fov: 50 },   /* 12/03 量到：布幕的金色直條剛好落在 Santa 帽子毛球上（差 4 px，像從帽子長出一條繩子）→ 鏡頭往左移到 Santa 斜前方，直條離毛球 90 px 以上；視線從第一排兩個小朋友中間穿過，腳不被頭擋 / the gold curtain strip landed on the pompom; moved left so it clears by 90+ px and the sightline passes between two front-row kids */
    { t0: 47.2, t1: 57.2, cam: (t) => [toWorld(lerp(-9.2, -9.0, seg(t, 47.2, 57.2)), 3.4, lerp(-8.2, -8.0, seg(t, 47.2, 57.2))), toWorld(lerp(-1.6, 0.8, seg(t, 47.2, 57.2)), 0.3, -7.2)], fov: 58 },   /* 12/03 第二次量：Ken 的頭還擋住水鈴半張臉（視線離 Ken 的頭只有 0.28 公尺）→ 鏡頭再往舞台和中間移、抬高，水鈴的臉 9 個取樣點只剩 1 個被擋，Santa 的腳也沒被袋子擋 / Ken's head still hid half of Shuiling's face; moved toward the stage and up */   /* 12/03 審片：鏡頭和 Ken、水鈴那一排在同一條線上，Ken 的頭蓋住水鈴的臉 → 移到他們前方斜拍 / moved off their row line */   /* 舞台左前方往右看：Santa、袋子、全校、大樹 / from the stage-left corner: Santa, sack, the school, the big tree */
    { t0: 57.2, t1: 69.3, cam: (t) => [toWorld(lerp(-0.9, -1.9, seg(t, 57.2, 69.2)), lerp(6.4, CAMY, seg(t, 57.2, 69.2)), lerp(16.4, CAMZ, seg(t, 57.2, 69.2))), toWorld(-1.6, 1.0, -8.8)], fov: 52 },   /* 12/03 第二次量：推近途中第一排小朋友的頭擋住 Santa 的左腳 → 鏡頭 x 從 −0.9 到 −1.9，視線全程從第一排兩個小朋友中間穿過 / the sightline to his boots now passes between two front-row kids all the way */   /* 12/03 審片：最後推太低，前排小朋友的頭擋住 Santa 的腳 → 停在高一點 / end higher so the kids' heads never hide Santa's boots */   /* 後方看台全景，和開場同一個角度 / the back-gallery wide, like the opening */   /* 從全校後面慢慢推近 / push in over the kids */ // 全景停住 / the wide hold
  ];
  const shotAt = (t) => SH.find(s => t >= s.t0 && t < s.t1) || SH[SH.length - 1];
  let SACK0 = null;   /* 放開袋口那一刻袋子的位置（之後袋子固定在地上，不跟著手抬起來）/ the sack pose at release; afterwards it stays on the floor */
  function frame(t) {
    if (t > ARR + 1.75 && !SACK0) { frame(ARR + 1.75); SACK0 = { p: sack.root.position.clone(), q: sack.root.quaternion.clone(), hp: handle.position.clone(), hq: handle.quaternion.clone() }; }   /* 12/03 量到：放手後手往上抬 0.38，袋子跟著浮起 0.56 格（35 公分）→ 放手後袋子固定 / measured: the sack floated 35 cm after release */
    // 燈：倒數時變暗，門打開時亮回來 / dim for the countdown, back on when the door opens
    const dim = seg(t, T.dim, T.dim + 0.8) * (1 - seg(t, T.door, T.door + 0.4)), door = ease.out(seg(t, T.door, T.door + 0.9));
    hall.set({ dim, door, doorL: door });
    big.set({ light: ease.io(seg(t, 3.2, 6.4)), t });
    // Santa
    let pos, yaw = Math.PI / 2, walkW = 0, wt = 0;
    if (t < T.enter) { pos = P[0].clone(); ys.root.visible = t >= 15.6; }
    else { const d = Math.min(L, (t - T.enter) * vY * SPD); pos = along(d); walkW = 1 - ease.io(seg(t, ARR - 0.25, ARR + 0.2)); wt = Math.min(t, ARR) - T.enter; ys.root.visible = true;
      if (d > segL[0]) { const dir = P[2].clone().sub(P[1]); yaw = Math.atan2(dir.x, dir.z); } }
    yaw = lerp(yaw, 0, ease.io(seg(t, ARR + 0.1, ARR + 0.7)));   /* 到了轉身面向全校 / turn to face the school */
    ys.play('idle', t, { mix: { name: 'walk', t: ((wt * SPD) % dW + dW) % dW, w: walkW } }); ys.root.position.copy(pos); ys.root.rotation.set(0, yaw, 0); ys.root.updateMatrixWorld(true);
    bend(ys, 'LeftArm', v3(Math.sin(yaw), 0, Math.cos(yaw)), 0.3 * Math.min(1, walkW * 3));   /* 12/03 正式檢查：走路擺手時左手、左前臂擦進自己的左大腿（最多 57 個頂點）→ 左手往外張 0.3 / the swinging left arm went into his own thigh */
    const q = ys.root.quaternion, D = (x, y, z) => v3(x, y, z).applyQuaternion(q), sh = ys.bones.RightArm.getWorldPosition(v3());
    // 「HO! HO! HO!」每一聲上身往後仰一下、手跟著抖（12/03 停格檢查：張開手不動 0.96 秒）/ a laugh bounce on each HO
    const laugh = [[0.11, 0.58], [0.91, 1.33], [1.66, 2.21]].reduce((s0, [a0, a1]) => s0 + Math.sin(Math.PI * seg(t - T.line, a0, a1 + 0.12)), 0);
    if (laugh > 0) { bend(ys, 'Spine1', D(1, 0, 0), -0.07 * laugh); bend(ys, 'Spine2', D(1, 0, 0), -0.05 * laugh); }
    // 袋子（12/02 改）：Q 版頭比肩膀寬，扛在肩上袋口一定穿過頭 → 右手在身體右後方拉著袋口、袋子拖在地上；
    // 到了把袋子立在右邊（離身體夠遠，手搆得到袋口），鬆手、袋口打開。袋子最低點每格都貼地（傾斜角用二分法解）。
    // The sack (12/02): the big chibi head overhangs the shoulder, so the sack is dragged behind on the floor by its neck instead;
    // at the stop it is stood up on his right and let go. Each frame the tilt is solved so the lowest point just touches the floor.
    const DOWN0 = ARR + 0.6, DOWN1 = DOWN0 + 1.0, kD = ease.io(seg(t, DOWN0, DOWN1)), OPEN = DOWN1 + 0.15;
    const dragW = sh.clone().add(D(-0.3, -0.7, -0.3)), standW = pos.clone().add(D(-0.95, 0, -0.3))   /* 袋子立在右前方：張開雙手、揮手時手臂不會經過袋子上面 / sack at his front-right so the open arms and the wave clear it */.add(v3(0, sack.h * 0.8 + HL + 0.1, 0));
    const wrist = dragW.clone().lerp(standW, kD).add(v3(0, 0.38, 0).add(D(0.3, 0, 0.25)).multiplyScalar(ease.io(seg(t, OPEN + 0.12, OPEN + 0.45))))   /* 放手後往上、往身體這邊收，前臂不擦過袋口 / lift up and in, clear of the sack top */.add(D(-0.42 * Math.sin(Math.PI * kD), 0, 0)).add(v3(0, 0.15 * Math.sin(Math.PI * kD), 0));   /* 轉袋子時手往上繞，前臂不擦過袋身 / arc up while swinging the sack round */   /* 從身後轉到右前方時往外繞，不掃到右上臂 / swing out round the arm */
    // 給一個傾斜角：握住袋口桿 → 袋口桿的位置 → 袋身接在桿子下面 / for a tilt: grip the rod, then hang the sack below it
    const place = (th) => { const hp = rodGrip(ys, 'Right', RG, wrist, 1, yaw, th); const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(th, yaw, 0, 'YXZ')), ax = v3(0, 1, 0).applyQuaternion(hq);
      handle.position.copy(hp); handle.quaternion.copy(hq); sack.root.position.copy(hp).sub(ax.clone().multiplyScalar(HL / 2 + sack.h * 0.8)); sack.root.quaternion.copy(hq); sack.root.updateMatrixWorld(true); handle.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(sack.root).min.y; };
    let lo = 0, hi = 1.35; for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (place(mid) > 0.004) hi = mid; else lo = mid; }   /* 越斜袋底越高：找剛好貼地的角度 / more tilt lifts the bottom */
    const th = t < OPEN ? hi * (1 - kD) : 0; let miny = place(th);
    for (let i = 0; i < 4 && t <= OPEN && Math.abs(miny) > 0.004; i++) { wrist.y -= miny; miny = place(th); }   /* 修 4 次：拖地時袋角不陷進地板 / iterate so the dragged corner does not sink */   /* 站直時用手的高度把袋底放到地上 / when upright, move the hand so the bottom sits on the floor */
    const OPEN2 = OPEN + 0.45;   /* 12/03 檢查：放手同一格袋口打開，糖果袋冒得比手還高、穿過手臂 → 手先張開往上收，0.45 秒後才打開（接 HO HO HO）/ open the mouth only after the hand has left */
    sack.set({ gather: t > OPEN2 ? 0 : 1, carry: t <= OPEN2 }); handle.visible = t <= OPEN2; strand.forEach(m => m.visible = false);
    if (t > OPEN && SACK0) { sack.root.position.copy(SACK0.p); sack.root.quaternion.copy(SACK0.q); sack.root.updateMatrixWorld(true); handle.position.copy(SACK0.hp); handle.quaternion.copy(SACK0.hq); handle.updateMatrixWorld(true); }
    if (t > OPEN) { const o = ease.io(seg(t, OPEN, OPEN + 0.15)); for (const n in ys.bones) if (n.startsWith('RightHand') && n !== 'RightHand') ys.bones[n].quaternion.slerp(ys.restLocal[n].q, o); }
    const openR = t > OPEN ? ease.io(seg(t, OPEN, OPEN + 0.15)) : 0;   /* 右手放開袋口後張開（垂手時半張）/ the right hand opens on release */   /* 放手：手指先張開 / open the fingers on release */
    // 說台詞：HO HO HO 兩手張開往上；Merry Christmas… 右手揮手 / arms open for the laugh, wave for the rest
    const lt = t - T.line, ho = seg(lt, -0.2, 0.3) * (1 - seg(lt, 2.4, 2.9));
    // 右手：抬起的握位 → HO HO HO 張開 → 直接接揮手（不回到袋子旁邊，前臂才不會掃過袋子）/ right hand: lifted → open → straight into the wave
    if (t > OPEN) {
      const shR = ys.bones.RightArm.getWorldPosition(v3()), A = ys.bones.RightHand.getWorldPosition(v3()), B = shR.clone().add(D(-0.62, 0.48 + 0.06 * laugh, 0.28)), C = shR.clone().add(D(-0.68 + Math.sin(t * 7) * 0.1, 0.55, 0.2));
      const cyc = ((t - T.deck) % 8 + 8) % 8, lw = t > T.deck ? ease.io(seg(cyc, 3.6, 4.2)) * (1 - ease.io(seg(cyc, 7.4, 8.0))) : 0, hang = shR.clone().add(D(0.03, -0.68, 0.42));   /* 12/03 檢查：垂在外側會碰到地上的袋子 → 垂在大腿前面 / rest in front of the thigh, clear of the sack */   /* 袋子在右後方：垂下的手放前面一點，不碰袋子 / the resting hand stays in front of the sack */
      const kB = ease.io(seg(lt, -0.2, 0.3)), kC = ease.io(seg(lt, 2.4, 3.0)), tgt = A.clone().lerp(B, kB).lerp(C, kC).lerp(hang, lw).add(D(0, 0.05, 1.6 * lw * (1 - lw)));   /* 揮手和垂手之間往前繞過袋口 / swing forward round the sack between wave and rest */
      if (kB > 0) { armIK(ys, 'Right', tgt, D(-1, -0.4, -0.5).lerp(D(-0.3, -0.3, -1), lw), 1);   /* 垂手時手肘往後，不往外頂到袋子 / elbow back, not out into the sack, when resting */ orientHand(ys, 'Right', D(-0.35, 1, 0.2).lerp(D(-0.1, 1, 0.1), kC), D(0, 0, 1), kB * (1 - lw)); }   /* HO HO HO 時手心也朝前（張開的手要看得到）/ palm forward for the laugh too */
      const shL = ys.bones.LeftArm.getWorldPosition(v3()), wL = shL.clone().add(D(0.62, 0.48 + 0.06 * laugh, 0.28)); armIK(ys, 'Left', wL, D(1, -0.4, -0.5), ho); if (ho > 0) orientHand(ys, 'Left', D(0.35, 1, 0.2), D(0, 0, 1), ho);
      if (lw > 0) { armIK(ys, 'Left', shL.clone().add(D(0.68 + Math.sin(t * 7) * 0.1, 0.55, 0.2)), D(1, -0.2, -0.4), lw); orientHand(ys, 'Left', D(0.1, 1, 0.1), D(0, 0, 1), lw); }
      openGlove(ys, 'Right', openR * (1 - 0.5 * lw)); openGlove(ys, 'Left', Math.max(ho, lw));   /* 12/03 審片：揮手看起來是拳頭 / waves read as fists */   /* 左手揮（頭的盒子外側）/ the left-hand wave, outside the head box */
    }
    ys.lookAt(t < ARR ? toWorld(0, 0.6, -4) : toWorld(-1.5, 0.6, -4), t < ARR ? 0.3 : 1, 40, 14, 10);
    fy.set({ eyes: 'open', mouth: lt >= 0 && lt <= m01.dur ? mouthAt(m01, lt, 'smile') : 'smile' });
    // Ken、水鈴坐著：轉頭看門 → 看 Santa；HO HO HO 時右手揮手 / seated, heads turn, a wave for the laugh
    const look = t < T.door + 0.5 ? DOOR : ys.facePoint(v3()), turnK = ease.io(seg(t, T.turn, T.turn + 0.8));
    for (const [ch, G, seat, f, wear, sd] of [[ken, GK, seatK, fk, kWear, 0], [sl, GS, seatS, fs, sWear, 1]]) {
      crossPose(ch, G, { x: seat.x, z: seat.z, yaw: Math.PI }); ch.root.updateMatrixWorld(true);
      const cyK = ((t - T.deck - sd * 3) % 10 + 10) % 10, up = Math.max(seg(t, T.line + 0.2, T.line + 0.6) * (1 - seg(t, T.line + 3.0, T.line + 3.4)), t > T.deck ? seg(cyK, 1, 1.4) * (1 - seg(cyK, 3.6, 4.0)) : 0), cq = ch.root.quaternion, Dc = (x, y, z) => v3(x, y, z).applyQuaternion(cq);
      if (up > 0) { const w = ch.bones.RightArm.getWorldPosition(v3()).add(Dc(-0.5 + Math.sin(t * 8 + sd) * 0.08, 0.04, 0.42)); armIK(ch, 'Right', w, Dc(-1, -0.6, -0.2), up); orientHand(ch, 'Right', Dc(-0.2, 1, 0.3), Dc(0, 0, 1), up); }   /* 舉雙手會穿過 Q 版大頭（12/02 檢查）→ 右手肩膀高度往前外揮 / arms-up went through the big head */
      ch.lookAt(look, turnK, 60, 10, 20); wear.update(true);
      f.set({ eyes: blinkAt(t, sd) ? 'blink' : (t > T.door ? 'wide' : 'open'), mouth: t > T.line && t < T.line + 3 ? 'open' : t > T.door ? 'o' : 'smile' });
    }
    // 方塊小朋友：轉頭看門／Santa、HO HO HO 舉手、之後拍手 / the kids: turn, cheer, clap
    const sp = ys.root.position;
    for (const k of crowd.kids) {
      const tgt = t < T.door + 0.5 ? DOOR : sp, rel = tgt.clone().sub(k.root.position), ang = Math.atan2(rel.x, rel.z) - k.root.rotation.y;
      const a = Math.atan2(Math.sin(ang), Math.cos(ang)), turn = Math.max(-1.25, Math.min(1.25, a)) * ease.io(seg(t, T.turn + (k.seed % 7) * 0.05, T.turn + 0.7 + (k.seed % 7) * 0.05));
      const cheer = seg(t, T.line + 0.2, T.line + 0.6) * (1 - seg(t, T.line + 3.0, T.line + 3.4)), clap = seg(t, T.merry + 1.5, T.merry + 1.8);
      k.set({ turn, cheer, clap, t, mood: (t > T.door && t < T.door + 2) || cheer > 0.3 || clap > 0 ? 'open' : 'smile' });
    }
    confetti(t);
    const s = shotAt(t), [cp, lk] = s.cam(t); camera.position.copy(cp); camera.lookAt(lk); camera.fov = s.fov; camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  }
  // 倒數 10→1：畫面中間大數字（Comic Relief），一秒一個 / the countdown numbers
  function overlay(g, t) {
    const k = t - T.count; if (k < 0 || k >= 10) return; const n = 10 - Math.floor(k), f = k % 1, s = 1 + 0.5 * Math.max(0, 1 - f / 0.18), a = Math.min(1, f / 0.06) * (1 - seg(f, 0.82, 1));
    g.save(); g.globalAlpha = a; g.translate(W / 2, H / 2 - 40); g.scale(s, s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 300px "Comic Relief"'; g.lineJoin = 'round';
    g.lineWidth = 26; g.strokeStyle = '#7a1230'; g.strokeText(String(n), 0, 0); g.fillStyle = n <= 3 ? '#ffe36a' : '#ffffff'; g.fillText(String(n), 0, 0); g.restore();
  }
  const faces = () => [ken, sl, ys].filter(c => c.root.visible).map(c => c.facePoint(v3()));
  const noThrough = (t) => [['Santa–袋身', ys, sack.root.children[0], 0.02], ['Santa–收口', ys, sack.root.children[1], 0.02], ['Santa–糖果袋', ys, sack.root.children[2], 0.02],   /* 12/03：袋子分三塊檢查，隱藏的那塊不算（檢查程式會把整包的實心算一次、不管看不看得到）/ check the visible parts only */ ['Santa–袋口', ys, handle, 0.02], ['Ken–背包', ken, kbag, 0.02], ['水鈴–背包', sl, sbag, 0.02]];
  const gaps = (t) => [['Ken 背包離背', kWear.gap, 0.058], ['水鈴 背包離背', sWear.gap, 0.05]];
  return { dur: T.end, frame, overlay, faces, noThrough, gaps, reseat, rigged: () => [ken, sl, ys].filter(c => c.root.visible), cards: {}, debug: () => ({ ARR, vY, L, RG: { off: RG.off.toArray().map(x => +x.toFixed(3)), curl: RG.curl }, hand: ys.bones.RightHand.getWorldPosition(v3()).toArray().map(x => +x.toFixed(3)), handle: handle.position.toArray().map(x => +x.toFixed(3)), wristD: ys.bones.RightHand.getWorldPosition(v3()).distanceTo(handle.position) }) };
}
