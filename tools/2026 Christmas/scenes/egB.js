// egB.js — 彩蛋 E04–E12（二水國小校園）：兩人從冰門飛出來落在紅磚路 → 沿路走過 7 棵主題聖誕樹（走近時一棵一棵亮起、用靠樹那一側的左手指）→ 走到群育館正門的石階前。
// Easter egg E04–E12 (campus): out of the ice door, past the seven themed trees as they light up, to the hall's front steps.
import * as THREE from 'three';
import { ease, clamp01 } from '../engine/kit.js';
import { buildQunyu, toWorld, U } from '../engine/qunyu.js';
import { makeThemeTree, TREE_ORDER } from '../engine/themetrees.js';
import { iceDoor } from '../engine/icedoor.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand } from '../engine/rig.js';
import { flyPose } from '../engine/fly.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { makeWalker } from '../engine/eggwalk.js';
import { pixTex, noisy, px } from '../engine/voxel.js';
import { pine } from '../engine/props.js';
import { farTiles, contactShadow, footShadows } from '../engine/campusfix.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), seg = (t, a, b) => clamp01((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
export const TREE_Z = [21, 17.6, 14.2, 10.8, 7.4, 4.0, 0.6], TREE_X = -21.0, GY = -0.8;   /* 公尺 / metres */
const T = { land: 2.4, walk0: 3.6 };
const STAR_YAW = 0, PT_UP = 0.1, PT_FWD = 0.3, HEADMAX = 35, CU = { x: -19.5, y: 0.7, z: -4.4, lx: -19.4, ly: 1.6, lz: 0.6, fov: 50 };   /* 樹亮近景的鏡頭（相對那棵樹，公尺）/ the tree close-up camera, relative to the tree */

export async function setup({ S }) {
  const { scene, camera } = S; scene.background = new THREE.Color('#9ccbf0');
  const hall = buildQunyu(scene); hall.set({});
  // 路的另一邊：二水國小米白色三層教學大樓（遠景）＋一排松樹，地上薄雪 / across the path: the school's cream three-storey block and a row of pines
  { const fl = pixTex(32, 32, (g) => { noisy(g, 32, 32, '#e9e1cf', 0.03, 7); for (let c = 0; c < 4; c++) { px(g, c * 8 + 1, 6, '#3d5368', 6, 9); px(g, c * 8 + 1, 6, '#f6f3ea', 6, 1); px(g, c * 8 + 4, 6, '#f6f3ea', 1, 9); } px(g, 0, 18, '#cfc5ae', 32, 2); px(g, 0, 20, '#8b5a3c', 32, 1); }, 'egbBlock').clone();
    fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(14, 3); fl.needsUpdate = true;
    const bm = new THREE.MeshStandardMaterial({ map: fl, roughness: 0.95 }), roof = new THREE.MeshStandardMaterial({ color: '#b8bcc4', roughness: 1 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(8 * U, 11 * U, 56 * U), bm); b.position.copy(toWorld(-40, GY + 5.5, 8)); b.name = 'campus-block'; b.receiveShadow = true; scene.add(b);
    const r = new THREE.Mesh(new THREE.BoxGeometry(8.6 * U, 0.6 * U, 56.6 * U), roof); r.position.copy(toWorld(-40, GY + 11.3, 8)); scene.add(r);
    for (let i = 0; i < 9; i++) pine(scene, Math.round(-34 * U + (i % 2) * 3), Math.round((34 - i * 6.2) * U), { h: 9 + (i % 3), y0: Math.round(GY * U), seed: i + 3 }); }
  const trees = [];
  for (let k = 0; k < 7; k++) { const tr = await makeThemeTree(TREE_ORDER[k], { h: 4.8 }); tr.root.position.copy(toWorld(TREE_X, GY, TREE_Z[k])); tr.root.rotation.y = Math.PI / 2 - 0.25; scene.add(tr.root); trees.push(tr); }
  // 冰門立在紅磚路起點，正面朝 −z（路的方向）/ the ice door at the start of the path, facing down the path
  const D = await iceDoor(scene, 4.4); D.g.position.copy(toWorld(-18.1, GY, 28.5)); D.g.rotation.y = Math.PI;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', 2.2, ['idle', 'walk']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', 2.55, ['idle', 'walk']);
  const fk = addFace(ken, 'ken', 2.2), fs = addFace(sl, 'shuiling', 2.55); scene.add(ken.root, sl.root);
  const kbag = await closedBag(0.32, null, '#e8792a', '#24305e'), sbag = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbag.name = 'kbag-worn'; sbag.name = 'sbag-worn';
  const kWear = wearBag(ken, kbag, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbag, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  // 走的路（Ken 靠建築、水鈴靠樹）：紅磚路 → 正門石階前 / the path: Ken on the building side, Shuiling on the tree side
  const KL = toWorld(-17.2, GY, 25.6), SLd = toWorld(-19.0, GY, 25.9);   /* 12/03 審片：間隔 1.3 m 時兩人擺手會碰在一起 → 1.8 m / hands touched at 1.3 m apart */
  const kPts = [KL, toWorld(-17.2, GY, -3.0)], sPts = [SLd, toWorld(-19.0, GY, -3.0)];
  const kPts2 = [toWorld(-17.6, GY, -5.6), toWorld(-17.6, GY, -10.6), toWorld(-17.1, GY, -10.7)], sPts2 = [toWorld(-18.8, GY, -3.8), toWorld(-18.4, GY, -9.2), toWorld(-17.1, GY, -9.3)];   /* 12/03 檢查：鏡頭在左後方，兩人並排走會互擋 → 水鈴落後 1.8 m、Ken 站前面那格 / staggered so neither hides the other from the rear-left camera */   /* 剪接後：正門前 / after the cut: up to the steps */
  const want = (25.6 - 0.0) * U / 40.0;   /* 前 40 秒走到第 7 棵樹過後一點 / about 40 s to pass the seventh tree */
  const ARMS = 0.36, ARMS_S = 0.58;   /* 水鈴有裙子，要張到 0.58（走路時 0.66）/ Shuiling's skirt needs more */   /* 12/03 量到：走路擺手插進自己的大腿或裙子 → 兩手一直往外張 / the swing went into the thigh and skirt */
  const wK = makeWalker(ken, kPts, { t0: T.walk0, rate: want / ken.strideSpeed('walk'), rest: ARMS }), wS = makeWalker(sl, sPts, { t0: T.walk0 + 0.15, rate: want / sl.strideSpeed('walk'), ph: 0.4, rest: ARMS_S, armsOut: 0.08 });
  // 每棵樹亮的時間＝水鈴走到樹前 1.2 公尺 / each tree lights when Shuiling is 1.2 m short of it
  const LIGHT = TREE_Z.map(z => { let lo = T.walk0, hi = wS.T1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; wS.pose(m, {}); if (sl.root.position.z / U > z + 1.2) lo = m; else hi = m; } return +lo.toFixed(2); });
  const CUT = LIGHT[6] + 3.6, wK2 = makeWalker(ken, kPts2, { t0: CUT, rate: 1.4, rest: ARMS }), wS2 = makeWalker(sl, sPts2, { t0: CUT + 0.1, rate: 1.4, ph: 0.4, rest: ARMS_S, armsOut: 0.08 }), END = Math.max(wK2.T1, wS2.T1) + 1.0;
  farTiles(scene); contactShadow(scene);   /* 12/03 審片：遠處地面波紋、水鈴的影子離腳 8 公分像浮空 / far-ground moire; the shadow sat 8 cm off the soles */
  const look = v3();
  function frame(t) {
    // 冰門：一開始開著、兩人飛出來，之後關上 / the door is open as they fly out, then closes
    const open = 1 - ease.io(seg(t, T.land + 0.3, T.land + 1.3)), light = 1 - seg(t, T.land + 0.2, T.land + 1.0);
    D.set({ crack: 0, open, light, st: t, since: -1 });
    { const gone = ease.io(seg(t, T.walk0 + 0.6, T.walk0 + 1.8)); D.g.scale.setScalar(Math.max(1e-3, 1 - gone)); D.g.visible = gone < 1; }   /* 12/03 審片：冰門一直立在路的起點，低角度鏡頭裡疊在水鈴頭旁 → 兩人出來後魔法門縮小消失 / the door kept lining up beside Shuiling's head in the low shots, so it shrinks away once they are out */
    trees.forEach((tr, k) => tr.set({ light: ease.io(seg(t, LIGHT[k], LIGHT[k] + 1.3)), t }));
    let kv = true, sv = true;
    for (const [ch, f, W, P0, sd] of [[ken, fk, wK, KL, 0], [sl, fs, wS, SLd, 1]]) {
      let eyes = 'happy', mouth = 'smile';
      if (t < T.land + sd * 0.3) {   /* 從門裡飛出來、落地 / flying out of the door and landing */
        const t0 = sd * 0.5, go = seg(t, t0, T.land + sd * 0.3),   /* 水鈴晚一點出門，Ken 先離開門口才不會擋到她的臉 / Shuiling leaves once Ken has cleared the doorway */ k = ease.out(go), hipH = ch === ken ? 0.711 : 0.59, door = toWorld(-18.1, GY, 28.5 + sd * 0.65);   /* 水鈴從門裡面晚一點出來，兩人不在同一點重疊（左右錯開會擦到門框，12/03 檢查）/ Shuiling starts inside the portal so they never overlap; side offsets hit the frame */
        const hip = v3(lerp(door.x, P0.x, k), lerp(door.y + 1.4, P0.y + hipH, ease.io(go)), lerp(door.z - 0.3, P0.z, k));
        flyPose(ch, hip, { yaw: Math.PI, pitch: (1 - ease.io(seg(go, 0.6, 1))) * 50, arms: (sd ? ease.io(seg(go, 0.18, 0.32)) : 1) * (1 - seg(go, 0.5, 1)),   /* 水鈴穿過門的時候手先收著（張開會擦到門框）/ arms in while passing the frame */ legs: 1 - seg(go, 0.7, 1), ph: t * 6 + sd, t, rest: sd ? 0.65 : 0.45 }); eyes = 'wide'; mouth = 'open';
      } else {
        (t < CUT ? W : (ch === ken ? wK2 : wS2)).pose(t, { idleT: t + sd, endYaw: Math.PI / 2 }); const q = ch.root.quaternion, Dc = (x, y, z) => v3(x, y, z).applyQuaternion(q);
        // 最近亮起的那棵樹：轉頭看；水鈴用左手指（樹在左邊）/ look at the newest lit tree; Shuiling points with her left hand (the tree side)
        let kk = -1; for (let i = 0; i < 7; i++) if (t >= LIGHT[i] && t < LIGHT[i] + 3.2) kk = i;
        if (kk >= 0) { const tp = toWorld(TREE_X, GY + 2.2, TREE_Z[kk]), pt = ease.io(seg(t, LIGHT[kk] + 0.2, LIGHT[kk] + 0.6)) * (1 - ease.io(seg(t, LIGHT[kk] + 2.4, LIGHT[kk] + 2.9)));
          ch.lookAt(tp, ease.io(seg(t, LIGHT[kk], LIGHT[kk] + 0.4)) * (1 - seg(t, LIGHT[kk] + 1.8, LIGHT[kk] + 2.3)), HEADMAX, 8, 10);   /* 切回跟拍前頭先轉回來（跟拍鏡頭在建築那側）/ heads back before the tracking shot */   /* 12/03 審片：轉 70 度時身體朝鏡頭、頭轉到側面，臉看不到、像脖子扭過去 → 最多 35 度，用眼睛和手指去看樹 / 70° turned the faces away */   /* 往上看最多 10 度：低角度近景才看得到臉 / look up at most 10° so the low close-ups still show faces */ eyes = 'wide'; mouth = 'open';
          const who = sl;   /* 只有水鈴指：她在 Ken 和樹之間，Ken 指會經過她的頭（12/03 審片）/ only Shuiling points: Ken's arm would cross her head */
          if (ch === who && pt > 0) { const sh = ch.bones.LeftArm.getWorldPosition(v3()), dir = tp.clone().sub(sh).normalize(); dir.y = Math.min(dir.y, PT_UP); dir.add(Dc(0, 0, PT_FWD)).normalize();   /* 12/03 正式檢查：頭只轉 35 度後，往樹頂舉的手臂擦進自己的大頭 → 手臂最多抬到肩膀高一點、再往前一點，手指還是指向樹 / the raised arm went into her own big head once the head turned less; keep it near shoulder height and a little forward */
            const w = sh.clone().add(dir.multiplyScalar(0.62)).add(v3(0, 0.05, 0)); armIK(ch, 'Left', w, Dc(1, -0.5, -0.4), pt); orientHand(ch, 'Left', tp.clone().sub(w).normalize(), Dc(0, -1, 0), pt); }
        } else ch.lookAt(ch.root.position.clone().add(Dc(0, 1.6, 4)), 0.3, 30, 8, 12);
      }
      f.set({ eyes: blinkAt(t, sd) && eyes === 'happy' ? 'blink' : eyes, mouth });
    }
    kWear.update(kv); sWear.update(sv);
    // 鏡頭：門 → 沿路跟拍（建築那側）＋每棵樹亮的時候切樹的仰角近景 → 正門 / door → tracking along the path + a low close-up of each tree as it lights → the entrance
    let cp, lk, fov = 46;
    const kz = ken.root.position.z / U, kk2 = LIGHT.findIndex(L => t >= L + 0.15 && t < L + 2.0);
    trees.forEach((tr, k) => { tr.root.visible = !(kk2 >= 0 && k === kk2 + 1); });   /* 12/03 審片：近景時下一棵樹就在鏡頭右邊 1.5 公尺，枝葉和吊飾變成一大塊擋住右上角 → 近景那 1.85 秒先不畫下一棵樹（它本來就在畫面外）/ the next tree sat 1.5 m beside the lens and filled the top-right corner, so it is not drawn during the close-up */
    if (t < T.walk0) { cp = toWorld(-15.2, GY + 1.3, 19.5); lk = toWorld(-18.0, GY + 1.6, 26.5); }
    else if (kk2 >= 0) { const z = TREE_Z[kk2]; cp = toWorld(CU.x, GY + CU.y, z + CU.z);   /* 12/03 審片：鏡頭在建築那側，兩人轉頭看樹 = 背對鏡頭 → 鏡頭移到兩人前方偏樹那側 / in front of the kids, toward the tree side */   /* 12/03 檢查：近景最後 0.25 秒 Ken 的頭擋到水鈴的臉 → 鏡頭往前移，兩人角度拉開 / moved so Ken's head never covers Shuiling's face */ lk = toWorld(CU.lx, GY + CU.ly, z + CU.lz); fov = CU.fov; }   /* 從建築那側低角度看樹，兩人在前景指著樹 / low from the building side, the kids pointing in front */
    else if (t < CUT) { cp = toWorld(-18.0, GY + 3.2, kz - 6.5); lk = toWorld(-18.1, GY + 1.0, kz + 0.5); fov = 50; }   /* 12/03 審片第三輪：鏡頭在建築那側、1.45 m 高時，Ken 的頭頂剛好在地平線上，遠處每棵樹的樹幹底部都落在他頭頂（像樹長在頭上）→ 改從兩人正前方、3.2 m 高往下拍：兩人的視線延長線不會碰到那排樹，頭後面只有紅磚地 / at 1.45 m on the building side Ken's hair sat on the horizon, so every distant trunk base landed on his head; now from straight ahead and 3.2 m up, only brick ground is behind the heads */   /* 兩人在畫面中間、樹在後面 / both kids framed with the trees behind */
    else { const kp = ease.io(seg(t, CUT, CUT + 9)); cp = toWorld(lerp(-23.5, -21.6, kp), GY + lerp(1.6, 1.4, kp), lerp(-15.5, -14.0, kp)); lk = toWorld(-15.5, GY + 1.2, -9.4); }   /* 慢慢推近（停格檢查：最後鏡頭不動 0.83 秒）/ slow push-in so the last shot never freezes */
    for (const tr of trees) { const top = (tr.top ||= tr.root.getObjectByName('tree-topstar')); if (top) top.rotation.y = Math.atan2(cp.x - tr.root.position.x, cp.z - tr.root.position.z) - tr.root.rotation.y + STAR_YAW; }   /* 12/03 審片：新的近景從樹的側面拍，扁的星星只看到側邊（像一根黃柱子）→ 樹頂星星永遠正面朝鏡頭 / the flat top star was edge-on in the new close-up; it now always faces the camera */
    camera.position.copy(cp); camera.lookAt(lk); camera.fov = fov; camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  }
  const faces = () => [ken, sl].map(c => c.facePoint(v3()));
  const noThrough = (t) => [['Ken–背包', ken, kbag, 0.02], ['水鈴–背包', sl, sbag, 0.02]];
  const FS = footShadows(scene, [ken, sl], GY * U);   /* 12/03 審片：腳下的地是亮的，看起來像浮空 → 每隻腳下加接地陰影 / contact shadows under the feet */
  return { dur: END, frame: (t) => { frame(t); FS.update(); }, faces, noThrough, rigged: () => [ken, sl], cards: {}, debug: () => ({ LIGHT, END, CUT, T1K: wK.T1, T1S: wS.T1, vK: ken.strideSpeed('walk'), want }) };
}
