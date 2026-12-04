// egA.js — 彩蛋 E01–E03（北極）：小木屋門口，聖誕老公公揮手，Ken、水鈴揮手道別 → 走到雪地上的冰門 → 門開、紫光、被吸進去 → 彩色隧道。
// Easter egg E01–E03 (North Pole): goodbye at the cabin door, walk to the ice door, pulled in, the colourful tunnel.
import * as THREE from 'three';
import { nightSky, ease, clamp01 } from '../engine/kit.js';
import { buildSnowland, DUSK } from '../engine/snowland.js';
import { iceDoor } from '../engine/icedoor.js';
import { loadProp } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand, bend } from '../engine/rig.js';
import { flyPose } from '../engine/fly.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { makeWalker, openHands } from '../engine/eggwalk.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), seg = (t, a, b) => clamp01((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const ARMS = 0.36, ARMS_S = 0.58, ARMS_N = 0.25;   /* 水鈴有裙子，前臂要張到 0.58 才不貼進裙子；Santa 0.25（12/03 正式檢查量的）/ Shuiling's skirt needs 0.58, Santa 0.25 */   /* 12/03 量到：Q 版手短，待機和走路時手插進自己的大腿或裙子（最多 108 個頂點）→ 兩手一直往外張 0.3 弧度 / hands sank into thighs and skirt */
const armsOut = (ch, a) => { const y = ch.root.rotation.y, f = new THREE.Vector3(Math.sin(y), 0, Math.cos(y)); bend(ch, 'RightArm', f, -a); bend(ch, 'LeftArm', f, a); };
const T = { cut1: 5.0, open0: 6.9, open1: 7.9, suck: 8.6, tun: 10.4, end: 13.0 };

export async function setup({ S }) {
  const { scene, camera } = S; scene.background = new THREE.Color(DUSK.top);
  nightSky(scene, { top: DUSK.top, mid: DUSK.mid, bottom: DUSK.bottom, stars: 120 }); const fog = new THREE.Fog(DUSK.fog, 26, 90); scene.fog = fog;
  const land = await buildSnowland(scene, { x: 0, snowCount: 900, wind: 1.0, pines: [[-10.0, -17.8, 9], [15, -14, 10], [-22, 3, 9], [20.9, -4.5, 9], [-7, -20, 11], [9, -21, 11], [-33.9, -4.1, 10], [24, -8, 10], [-18, 10, 9], [9.6, 16.2, 9]] });
  // 小木屋（第 6 幕的 Tripo 小木屋）＋窗戶暖光 / the cabin with warm window light
  const CAB = v3(2.2, 0, -9.5), cabin = await loadProp('../tripo/glb/cabin.glb', 9.0); cabin.position.copy(CAB); cabin.name = 'cabin'; scene.add(cabin);   /* 門在模型正面（+z）、中間偏左 / the door is on the +z gable, a little left of centre */
  cabin.updateMatrixWorld(true); const front = new THREE.Box3().setFromObject(cabin).max.z;
  for (const dx of [-2.6, 2.4]) { const l = new THREE.PointLight('#ffb35a', 9, 9, 1.6); l.position.set(CAB.x + dx, 2.6, front + 0.8); scene.add(l); }
  // 冰門 / the ice door
  const D = await iceDoor(scene, 4.4); D.g.position.set(-11.0, 0, -0.6); D.beams.visible = false;   /* 12/03 審片：光柱是硬邊方塊、切過松樹 → 這段只留門縫光和門後的光 / the beams cut through the pines */
  // 人物 / the cast
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', 2.2, ['idle', 'walk']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', 2.55, ['idle', 'walk']);
  const santa = await loadActor('Santa', '../tripo/glb/santa_rig.glb', 3.25, ['idle', 'wave']);
  const fk = addFace(ken, 'ken', 2.2), fs = addFace(sl, 'shuiling', 2.55), fn = addFace(santa, 'santa', 3.25); scene.add(ken.root, sl.root, santa.root);
  const kbag = await closedBag(0.32, null, '#e8792a', '#24305e'), sbag = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbag.name = 'kbag-worn'; sbag.name = 'sbag-worn';
  const kWear = wearBag(ken, kbag, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbag, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  const SANTA = v3(CAB.x - 0.9, 0, front + 0.75);
  // E01：揮手道別後轉身走（出畫面）；E02：從冰門右邊走到門前 / E01 wave then walk away; E02 walk up to the door
  const KA = v3(2.6, 0, front + 4.8), SA = v3(3.6, 0, front + 3.2);   /* 側面拍時兩人前後錯開 15 度以上，不互相擋 / staggered so the side shot shows both */   /* Ken 從靠鏡頭的位置出發，兩人的路不交叉 / Ken starts nearer the camera so the paths never cross */   /* 站在聖誕老公公右前方，鏡頭看得到三個人 / to Santa's front-right so all three show */
  const wK1 = makeWalker(ken, [KA, v3(-2.5, 0, front + 7.9), v3(-6.0, 0, front + 9.2)], { t0: 2.6, rate: 1.15, rest: ARMS }), wS1 = makeWalker(sl, [SA, v3(-4.6, 0, front + 6.4), v3(-8.4, 0, front + 7.2)], { t0: 2.75, rate: 1.15, ph: 0.3, rest: ARMS_S, armsOut: 0.08 });   /* Ken 走靠鏡頭那側（12/03：臉被水鈴擋）/ Ken nearer the camera */
  const wK2 = makeWalker(ken, [v3(-5.8, 0, 6.0), v3(-9.3, 0, 3.6)], { t0: T.cut1 - 0.2, rate: 1.1, rest: ARMS }), wS2 = makeWalker(sl, [v3(-7.4, 0, 6.6), v3(-12.6, 0, 3.7)], { t0: T.cut1, rate: 1.1, ph: 0.4, rest: ARMS_S, armsOut: 0.08 });
  // E03 隧道（放在很遠的 x=500）/ the tunnel, far away at x = 500
  const TX = 500, RINGS = 90, PER = 24, GAP = 1.6, RAD = 4.3, LEN = RINGS * GAP, Z0 = -40;
  const tun = new THREE.Group(); tun.position.x = TX; scene.add(tun);
  const rg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshBasicMaterial({ color: 0xffffff }), RINGS * PER); rg.frustumCulled = false; rg.name = 'sky-rings'; tun.add(rg);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(RAD + 1.2, RAD + 1.2, LEN + 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#1a0f3d', side: THREE.BackSide, fog: false })); wall.rotation.x = Math.PI / 2; wall.position.z = Z0 + LEN / 2; wall.name = 'sky-wall'; tun.add(wall);
  const tHemi = new THREE.HemisphereLight('#ffffff', '#b59cff', 1.5), tKey = new THREE.DirectionalLight('#fff3e6', 1.7); tKey.position.set(TX + 1.5, 3, 6); tKey.target.position.set(TX, 0, 0); scene.add(tHemi, tKey, tKey.target);
  const o = new THREE.Object3D(), col = new THREE.Color();
  function tunnel(t, on) { tun.visible = tHemi.visible = tKey.visible = on; if (!on) return; const d = (t - T.tun) * 15;
    for (let r = 0; r < RINGS; r++) { const z = Z0 + (((r * GAP + d) % LEN) + LEN) % LEN; for (let i = 0; i < PER; i++) { const a = i / PER * Math.PI * 2 + r * 0.13; o.position.set(Math.cos(a) * RAD, Math.sin(a) * RAD + 0.3, z); o.rotation.set(0, 0, a); o.updateMatrix(); rg.setMatrixAt(r * PER + i, o.matrix); col.setHSL((r % 7) / 7, 0.9, 0.52).multiplyScalar(1.1); rg.setColorAt(r * PER + i, col); } }
    rg.instanceMatrix.needsUpdate = true; rg.instanceColor.needsUpdate = true; }
  const look = v3(), tw = v3();
  function frame(t) {
    const inTun = t >= T.tun; tunnel(t, inTun); land.group.visible = !inTun; scene.fog = inTun ? null : fog; land.update(t);
    const crack = seg(t, T.open0 - 0.5, T.open0), open = ease.io(seg(t, T.open0, T.open1)), light = seg(t, T.open0, T.open0 + 0.5);
    D.set({ crack: crack * (0.75 + 0.25 * Math.sin(t * 9)), open, light, st: t, since: t - T.open0 });
    // 聖誕老公公在門口揮手 / Santa waving at his door
    santa.root.visible = t < T.cut1; santa.root.position.copy(SANTA); santa.root.rotation.set(0, 0.25, 0);
    santa.play('idle', t); santa.root.updateMatrixWorld(true); armsOut(santa, ARMS_N);
    { const q = santa.root.quaternion, Dn = (x, y, z) => v3(x, y, z).applyQuaternion(q), wv = ease.io(seg(t, 0.2, 0.6)), w = santa.bones.RightArm.getWorldPosition(v3()).add(Dn(-0.8 + Math.sin(t * 7) * 0.08, 0.45, 0.25));
      armIK(santa, 'Right', w, Dn(-1, -0.3, -0.4), wv); orientHand(santa, 'Right', Dn(-0.1, 1, 0.1), Dn(0, 0, 1), wv); }   /* wave 動作的手會碰到大頭（12/03 檢查）→ IK 揮在頭外側 / the wave clip hit the big head */
    santa.lookAt(ken.facePoint(look).lerp(sl.facePoint(tw), 0.5), 0.8, 40, 12, 10);
    fn.set({ eyes: blinkAt(t, 2) ? 'blink' : 'happy', mouth: 'smile' });
    let kv = true, sv = true;
    for (const [ch, f, w1, w2, P0, sd, x0] of [[ken, fk, wK1, wK2, KA, 0, -1.75], [sl, fs, wS1, wS2, SA, 1, 1.75]]) {
      let eyes = 'happy', mouth = 'smile';
      if (t < T.cut1) {   /* 揮手道別（面向聖誕老公公）→ 轉身走 / wave goodbye facing Santa, then walk off */
        if (t < 2.6) { ch.play('idle', t + sd); openHands(ch); ch.root.position.copy(P0); ch.root.rotation.set(0, Math.atan2(SANTA.x - P0.x, SANTA.z - P0.z), 0); ch.root.updateMatrixWorld(true); armsOut(ch, ch === sl ? ARMS_S : ARMS); }
        else w1.pose(t, { idleT: t + sd });
        const wave = ease.io(seg(t, 0.3, 0.7)) * (1 - ease.io(seg(t, 2.4, 2.8))), q = ch.root.quaternion, Dc = (x, y, z) => v3(x, y, z).applyQuaternion(q);
        if (wave > 0) { const fo = ease.io(seg(t, 0.3, 0.42)) * (1 - ease.io(seg(t, 2.4, 2.8))), w = ch.bones.RightArm.getWorldPosition(v3()).add(Dc(-0.5 + Math.sin(t * 8 + sd) * 0.08, 0.06, 0.42)); armIK(ch, 'Right', w, Dc(-1, -0.6, -0.2), wave); orientHand(ch, 'Right', Dc(-0.2, 1, 0.3), Dc(0, 0, 1), wave); for (const n in ch.bones) if (n.startsWith('RightHand') && n !== 'RightHand') ch.bones[n].quaternion.slerp(ch.restLocal[n].q, fo); }   /* 12/03 審片：揮手剛開始手指還彎著 → 手指比手臂先張開 / fingers open before the arm rises */   /* 揮手要張開手（12/03：Ken 揮手是拳頭，老師說握拳不能接受）/ open hand for the wave, not a fist */
        ch.lookAt(t < 2.6 ? santa.facePoint(look) : ch.root.position.clone().add(v3(-3, 1.6, 2)), 0.9, 45, 8, 20); mouth = t < 2.6 ? 'open' : 'smile';
      } else if (t < T.suck + sd * 0.5) {   /* 走到冰門前 → 門開 → 擋光 / up to the door, it opens, shield the eyes */
        const r = w2.pose(t, { idleT: t + sd, endYaw: Math.PI, turn: 0.5 }), q = ch.root.quaternion, Dc = (x, y, z) => v3(x, y, z).applyQuaternion(q);
        const shield = ease.io(seg(t, T.open0 + 0.2, T.open0 + 0.65));
        if (shield > 0) for (const side of ['Left', 'Right']) { const s2 = side === 'Left' ? 1 : -1, sh = ch.bones[side + 'Arm'].getWorldPosition(v3()); armIK(ch, side, sh.add(Dc(s2 * 0.2, 0.04, 0.5)), Dc(s2 * 0.4, -1, -0.1), shield);   /* 手離臉遠一點（12/03 檢查：水鈴手碰到頭）/ hands clear of the face */ orientHand(ch, side, Dc(s2 * 0.25, 1, 0.15), Dc(0, 0, 1), shield); }
        ch.lookAt(v3(-11.0, lerp(2.6, 1.6, seg(t, T.open0, T.open0 + 0.4)), -0.6), 0.8, 30, 8, 20); eyes = t > T.open0 ? 'squint' : 'wide'; mouth = t > T.open0 ? 'open' : 'o';
      } else {   /* 被吸進門裡 / pulled through the door */
        const t0 = T.suck + sd * 0.5, lift = ease.io(seg(t, t0, t0 + 0.7)), go = seg(t, t0 + 0.45, t0 + 1.6), k = go * go, start = (ch === ken ? wK2 : wS2).pose(t0, {}).pos, hipH = ch === ken ? 0.711 : 0.59;
        const hip = v3(lerp(start.x, -11.0, ease.io(Math.min(1, go * 1.6))), lerp(hipH, 1.28, lift), lerp(start.z, -2.8, k)); flyPose(ch, hip, { yaw: Math.PI, pitch: lift * 56, arms: lift * (1 - 0.75 * seg(go, 0.35, 0.6)), legs: lift, ph: t * 7 + sd * 1.5, t, rest: ch === sl ? 0.65 : 0.45 });
        ch.lookAt(hip.clone().add(v3(0, 0.1, -4)), lift, 30, 6, 24); if (hip.z < -0.9) { if (ch === ken) kv = false; else sv = false; } eyes = 'wide'; mouth = 'open';
      }
      if (inTun) { flyPose(ch, v3(TX + x0 * 0.55, 0.2 + Math.sin(t * 3 + sd) * 0.08, -0.3 + sd * 0.4), { pitch: 60, roll: 0, ph: t * 5 + sd, t: 0.2 + (t - T.tun) * 0.1 }); ch.lookAt(v3(TX, 0.6, 6), 0.6, 30, 6, 8);   /* 頭往上抬太多會撞到舉起的上臂（12/03 檢查）/ looking up too far hit the raised upper arm */ eyes = 'happy'; mouth = 'open'; if (ch === ken) kv = true; else sv = true; }
      f.set({ eyes: blinkAt(t, sd) && eyes === 'happy' ? 'blink' : eyes, mouth });
    }
    ken.root.visible = kv; sl.root.visible = sv; kWear.update(kv); sWear.update(sv);
    // 鏡頭 / shots
    let cp, lk, fov = 45;
    if (t < 2.45) { cp = v3(SANTA.x - 1.2, 1.65, front + 2.3);   /* 12/03 審片：2.6 秒 Ken 已經轉身、臉看不到 → 2.45 秒切遠景 / cut before Ken turns away */ lk = v3(SANTA.x + 1.7, 1.45, front + 3.9); fov = 47; }   /* 離 Santa 揮手的手臂遠一點（檢查：鏡頭在 Santa 範圍內）/ clear of Santa's waving arm */   /* 12/03 審片：從背後看不出在揮手道別 → 從聖誕老公公身邊拍兩個小朋友的臉和揮手，接著遠景再看 Santa 揮手 / reverse shot from beside Santa: both kids' faces and waves, then the wide shows Santa waving */
    else if (t < T.cut1) { cp = v3(-5.5, 4.4, 3.6); lk = v3(0.6, 1.3, -1.8); }   /* 12/03 審片第三輪：原本鏡頭和兩人走的方向在同一條線上，Ken 的頭蓋住水鈴半張臉、松樹樹幹落在她頭頂 → 鏡頭移到側前方、抬高到 2.75 m 往下拍：兩張臉分開，頭後面只有雪地，Santa 在門口揮手也看得到 / the camera sat on the kids' walking line, so Ken's head covered half of Shuiling's face and a pine trunk landed on her head; now from the front-side and 2.75 m up, faces apart with only snow behind the heads */
    else if (!inTun) { cp = v3(-4.2, 2.1, 9.4); lk = v3(-10.4, 2.0, 0.4); }
    else { cp = v3(TX + 0.3, 1.25, 4.6); lk = v3(TX, 0.4, 0); fov = 50; }
    camera.position.copy(cp); camera.lookAt(lk); camera.fov = fov; camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  }
  const faces = () => [ken, sl, santa].filter(c => c.root.visible).map(c => c.facePoint(v3()));
  const noThrough = (t) => [['Ken–背包', ken, kbag, 0.02], ['水鈴–背包', sl, sbag, 0.02]];
  return { dur: T.end, frame, faces, noThrough, rigged: () => [ken, sl, santa].filter(c => c.root.visible), cards: {} };
}
