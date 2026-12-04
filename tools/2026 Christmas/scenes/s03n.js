// 第 3 幕新版（12/01 新分鏡，第 7–9 句）：繞到校舍後面 → 發現冰門、摸了好冰 → Ken 站在木階梯頂端把星星按進門頂 → 門打開、紫光 → 被吸進門裡
// Scene 3 rebuilt from the 12/01 storyboard (lines 7–9): round to the back of the school, the ice door, the star on top, the purple light.
//
// Q 版手舉不過頭 → 用有輪子的木階梯讓 Ken 站到門頂的高度，兩手捧著星星往前按（不是往上伸手）。
// 冰門在原點、正面朝 +Z；校園整組轉 90 度，校舍背面的牆在左邊（x ≈ −6）。
import * as THREE from 'three';
import { nightSky, iconOf, ease, clamp01, snow, arrow2d, windLines, W, H } from '../engine/kit.js';
import { pixTex, PAINT } from '../engine/voxel.js';
import { loadProp } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand, bend } from '../engine/rig.js';
import { solveSideGrip, sideGrip, solvePress, flatHand } from '../engine/hold.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { iceDoor } from '../engine/icedoor.js';
import { stairs } from '../engine/stairs.js';
import { flyPose } from '../engine/fly.js';
import { buildCampus } from './s01.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

export async function setup({ S, tl, flat = false }) {   /* flat＝2D 朗讀版（read2d.html）；12/04 起 3D 才有的修正都用它分開 / 2D reading version */
  /* 12/04 3D 第 9 句擋光（老師：手不高過肩膀、不擋臉）：兩手在胸口高度往前張開、掌心朝光，手指斜斜朝上；2D 照舊 / 3D: open hands at chest height, palms to the light */
  const SHIELD3D = { y: -0.24, z: -0.38, x: 0.2, fy: 0.4 };
  const { scene, camera, renderer } = S;
  scene.fog = new THREE.Fog('#dfe7f2', 45, 140);
  const sky = nightSky(scene, { top: '#7fb0e6', mid: '#c4dcf3', bottom: '#ffd9b0', stars: 0 });
  const hemi = new THREE.HemisphereLight('#e2ecff', '#9a8f7a', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffd9ae', 2.3); sun.position.set(14, 18, 20); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 1, far: 120 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', 0.6); fill.position.set(-8, 6, 14); scene.add(fill);
  // 校園（轉 90 度：校舍背面朝 +X）/ the campus turned so the back of the school faces +X
  const OX = -20, OZ = -8, camp = new THREE.Group(); buildCampus(camp, { winter: true, trees: false }); camp.rotation.y = -Math.PI / 2; camp.position.set(OX, 0, OZ); scene.add(camp);
  { const tex = pixTex(16, 16, PAINT.snowTop, 'lawn3').clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(120, 160); tex.needsUpdate = true; const m = new THREE.Mesh(new THREE.BoxGeometry(120, 1, 160), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); m.position.set(64.0, -0.505, OZ); m.receiveShadow = true; m.name = 'terrain-lawn'; scene.add(m);
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(62, 1, 60), m.material); m2.position.set(-25, -0.505, OZ - 60); m2.receiveShadow = true; m2.name = 'terrain-lawn'; scene.add(m2); const m3 = m2.clone(); m3.position.z = OZ + 60; scene.add(m3); }
  for (const [x, z, h] of [[5.5, -8, 8], [9.5, -5, 7], [1.5, -13, 9], [-3.2, -10, 7], [13, -10, 9], [15, 2, 8], [8, -15, 10], [20, -5, 9], [18, -16, 10], [-9, 27, 8], [-2, 30, 10], [5, 28, 9], [12, 26, 8], [18, 20, 9]]) { const p = await loadProp('../tripo/glb/pinetree.glb', h); p.position.set(x, 0, z); p.name = 'pine'; scene.add(p); }
  const fall = snow(scene, { count: 900, box: [40, 16, 40], center: [0, 0, 4], speed: 0.9, wind: 0.5, size: 0.06, opacity: 0.9 });

  // ---- 冰門、木階梯 / the ice door and the wooden steps ----
  const DH = 4.4, SLOT_Y = 3.66, SLOT_X = 0.015, D = await iceDoor(scene, DH), HP = SLOT_Y - 0.73;   /* 星形洞的中心（正面圖量的）/ centre of the star-shaped hole */
  /* 洞口邊緣的 z：星形洞旁邊的門面 / the rim of the hole */
  const rimZ = Math.max(...[[-0.5, 3.45], [0.42, 3.45], [-0.36, 3.95], [0.3, 3.95]].map(([x, y]) => D.surf(x, y) ?? -9));
  const st = stairs(HP, { plat: 1.25 }); scene.add(st); const ST_SIDE = v3(5.0, 0, -1.6);

  const KH = 2.2, SH = 2.55;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', KH, ['idle', 'run', 'walk']);
  const sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', SH, ['idle', 'run', 'walk']);
  scene.add(ken.root, sl.root); const kf = addFace(ken, 'ken', KH), sf = addFace(sl, 'shuiling', SH);
  for (const c of [ken, sl]) c.root.rotation.order = 'YXZ';
  const kbagW = await closedBag(0.32, null, '#e8792a', '#24305e'), sbagW = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbagW.name = 'kbag-worn'; sbagW.name = 'sbag-worn';
  const kWear = wearBag(ken, kbagW, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbagW, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  const star = await loadProp('../tripo/glb/star.glb', 0.76, { center: true }); star.name = 'star'; scene.add(star);
  { const g = star.children[0]; g.scale.z *= 1.5; g.position.z *= 1.5; star.traverse(o => { if (o.isMesh) { o.material.emissive = new THREE.Color('#ffffff'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0.15; } }); }
  const starMat = []; star.traverse(o => { if (o.isMesh) starMat.push(o.material); });
  const starT = star.userData.size.z * 1.5;
  const STARG = solveSideGrip(ken, star, { wrap: false, splay: 50, y: 0.14, z: 0.05 });
  const starLamp = new THREE.PointLight('#ffd060', 0, 7, 1.4); starLamp.position.set(0, SLOT_Y, 1.0); scene.add(starLamp);

  // ---- 時間 / times ----
  const ARR = 4.4, TOUCH0 = 4.7, TOUCH = 5.2, PULL = 5.75, STEP_S = 6.9, TURN0 = 8.15, TURN1 = 8.75, LEAN0 = 8.8, PRESS = 9.6, LETGO = 9.75, DOWN = 11.0, WH = 13.35, OPEN0 = 15.5, OPEN1 = 16.4, SUCK = 20.5, END = tl.dur;
  const up = v3(0, 1, 0), tA = v3(), tB = v3(), tC = v3();
  const chest = (ch, fwd, upY, out) => ch.bones.Spine2.getWorldPosition(out).add(tC.set(0, upY, fwd).applyAxisAngle(up, ch.root.rotation.y));

  // 跑步路線：校舍前面 → 繞過近端的轉角 → 背面 / run path round the near corner to the back
  const PA = [[-12.6, 1.0], [-12.6, 8.6], [-3.5, 9.2], [3, 6.5]], PK = [[-4.6, 8.6], [-2.6, 4.9], [-2.6, 3.4]], PS = [[-1.6, 9.4], [2.6, 5.2], [2.6, 3.6]];
  const plen = (P) => P.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
  const along = (P, d) => { d = Math.max(0, d); for (let i = 0; i + 1 < P.length; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], L = Math.hypot(dx, dz); if (d <= L || i + 2 === P.length) { const k = Math.min(1, d / L), yaw = Math.atan2(dx, dz); return [P[i][0] + dx * k, P[i][1] + dz * k, yaw]; } d -= L; } };
  /* 轉彎時方向慢慢轉（看前後 0.45 格的平均方向）/ smooth the heading round the corners */
  const heading = (P, d) => { const a = along(P, d - 0.45), b = along(P, Math.min(plen(P), d + 0.45)); return Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4 ? b[2] : Math.atan2(b[0] - a[0], b[1] - a[1]); };
  const V_RUN = 3.0, rateK = V_RUN / ken.strideSpeed('run'), rateS = V_RUN / sl.strideSpeed('run'), dK = ken.clips.run.duration, dS = sl.clips.run.duration;
  const CUT1 = 3.05, RUN0 = 0.0, LAG = 1.7, D0 = 7.4;
  const ARMS = ['LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
  const runPose = (ch, t, rate, dur, w, ph) => { ch.play('idle', t); const keep = ARMS.map(n => ch.bones[n].quaternion.clone()); ch.play('idle', t, { mix: { name: 'run', t: ((t * rate) + ph) % dur, w } }); ARMS.forEach((n, i) => ch.bones[n].quaternion.slerp(keep[i], 0.6 * w)); ch.inner.updateWorldMatrix(true, true); };
  // 到門前：等速跑，最後 0.6 秒減速停下 / arrive at constant speed, easing over the last 0.6 s
  const stopRun = (P, t, tEnd) => { const L = plen(P), r = tEnd - t; return r <= 0 ? L : r < 0.6 ? L - V_RUN * r * r / 1.2 : L - V_RUN * (r - 0.3); };
  // 腳印：先跑過才出現 / footprints appear once a child has run past
  const prints = []; { const list = []; for (const [P, off, d0] of [[PA, 0.42, 0], [PA, -0.42, -LAG]]) { const L = plen(P); for (let d = 0.2, i = 0; d < L; d += 0.42, i++) { const [x, z] = along(P, d), yw = heading(P, d), s = (i % 2 ? 0.14 : -0.14) + off; list.push([x + Math.cos(yw) * s, z - Math.sin(yw) * s, yw, RUN0 + (d - D0 - d0) / V_RUN]); } }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.012, 0.3), new THREE.MeshStandardMaterial({ color: '#8fa6c6', roughness: 1 }), list.length), o = new THREE.Object3D(); im.name = 'footprint'; im.frustumCulled = false; im.receiveShadow = true; scene.add(im);
    prints.push((t) => { list.forEach(([x, z, yw, tt], i) => { o.position.set(x, 0.004, z); o.rotation.y = yw; o.scale.setScalar(t > tt ? 1 : 0.0001); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }); }

  // ---- 摸門的位置（用頂點解，手掌剛好貼到門板）/ where the palm meets the ice, solved from vertices ----
  const KTX = 0.55, KYAW = -Math.PI / 2 - 0.12; ken.root.rotation.set(0, KYAW, 0); ken.play('idle', 0);   /* Q 版頭太大，正面對著門手伸不到 → 側身站、右手往側面伸直、用指尖碰 / the big head keeps him off the door, so he stands side-on and reaches sideways */
  const leafMeshes = [D.mesh, ...D.leaves.map(l => l.leaf)];
  const PRESSF = v3(-0.1, 0.12, -1), PRESSN = v3(0, 0, -1), PALM = v3(0, -1, 0), POLE = v3(-0.2, -1, 0.1);
  const KZ_TOUCH = (() => { const s = D.surf(0.6, 1.0); return (s ?? 0.2) + 1.07; })(), LEAN = v3(1, 0, 0), LEAN_A = -0.14;   /* 上身稍微往門側彎 / a slight side lean toward the door */
  ken.root.position.set(KTX, 0, KZ_TOUCH); ken.root.updateMatrixWorld(true); bend(ken, 'Spine', LEAN, LEAN_A);
  const shL = ken.bones.RightArm.getWorldPosition(v3()), P_TOUCH = solvePress(ken, 'Right', shL.clone().add(v3(-0.06, -0.02, -0.46)), PRESSF, PRESSN, leafMeshes, POLE, PALM); ken.play('idle', 0);

  // 星星從手裡到凹槽：Ken 站的位置 / where Ken stands on the platform
  const STAR_END = v3(SLOT_X, SLOT_Y, rimZ + starT / 2 - 0.035), KSTAND = v3(SLOT_X, HP, STAR_END.z + 0.53), ST_NEAR = v3(SLOT_X, 0, KSTAND.z - 0.42);

  function act(t) {
    for (const c of [ken, sl]) { c.root.visible = true; c.root.rotation.x = c.root.rotation.z = 0; }
    prints.forEach(f => f(t));
    let kb = true, sb = true;
    const bk = blinkAt(t, 1), bs = blinkAt(t, 4);
    star.visible = t >= STEP_S; let kEyes = 'open', kMouth = 'smile', sEyes = 'open', sMouth = 'smile', kCold = false;
    st.position.copy(t >= STEP_S && t < 13.1 ? ST_NEAR : ST_SIDE);
    if (t < CUT1) {   /* 繞到校舍後面 / running round to the back */
      for (const [ch, off, lag, rate, dur, ph] of [[ken, 0.42, 0, rateK, dK, 0], [sl, -0.42, -LAG, rateS, dS, dS / 2]]) { const d = V_RUN * (t - RUN0) + lag + D0, [x, z] = along(PA, d), yw = heading(PA, d); ch.root.position.set(x + Math.cos(yw) * off, 0, z - Math.sin(yw) * off); ch.root.rotation.y = yw; runPose(ch, t, rate, dur, 1, ph); }
      kEyes = 'happy'; kMouth = 'open'; sEyes = 'happy'; sMouth = 'open';
    } else if (t < TOUCH0) {   /* 跑到門前停住、抬頭看 / they stop and look up at the door */
      for (const [ch, P, rate, dur, ph, e] of [[ken, PK, rateK, dK, 0, ARR - 0.4], [sl, PS, rateS, dS, dS / 2, ARR - 0.2]]) { const d = stopRun(P, t, e), [x, z] = along(P, d), w = 1 - ease.io(seg(t, e - 0.45, e + 0.1)); ch.root.position.set(x, 0, z); ch.root.rotation.y = lerp(heading(P, d), Math.PI * (heading(P, d) < 0 ? -1 : 1), ease.io(seg(t, e - 0.5, e))); runPose(ch, t, rate, dur, w, ph); ch.lookAt(v3(0, 3.2, 0.3), seg(t, e - 0.2, e + 0.2), 30); }
      kEyes = sEyes = 'wide'; kMouth = sMouth = 'o';
    } else if (t < STEP_S) {   /* 摸冰門 → 好冰，手縮回來甩 / he touches it: ice cold, he pulls back and shakes the hand */
      ken.root.position.set(KTX, 0, KZ_TOUCH); ken.root.rotation.y = KYAW; ken.play("idle", (t - TOUCH0) * 0.1); bend(ken, 'Spine', LEAN, LEAN_A * ease.io(seg(t, TOUCH0, TOUCH)) * (1 - ease.io(seg(t, PULL, PULL + 0.3))));
      const go = ease.io(seg(t, TOUCH0, TOUCH)) * (1 - ease.out(seg(t, PULL, PULL + 0.2))), shake = seg(t, PULL + 0.1, PULL + 0.3) * (1 - seg(t, STEP_S - 0.3, STEP_S));
      if (shake > 0) { const sh = ken.bones.RightArm.getWorldPosition(tA); armIK(ken, 'Right', tB.copy(sh).add(v3(-0.34, -0.16 + Math.cos(t * 26) * 0.05, -0.04 + Math.sin(t * 26) * 0.06)), v3(0.1, -1, -0.4), shake); orientHand(ken, 'Right', v3(-1, -0.2 + Math.sin(t * 26) * 0.5, -0.3), v3(0, -1, 0), shake); }
      bend(ken, "Head", LEAN, -LEAN_A * 1.6 * ease.io(seg(t, TOUCH0, TOUCH)) * (1 - ease.io(seg(t, PULL, PULL + 0.3))));   /* 頭保持直立，不歪到門上 / keep the head upright */
      if (go > 0) flatHand(ken, 'Right', P_TOUCH, PRESSF, PALM, POLE, go);
      ken.lookAt(t < PULL ? P_TOUCH : tA.set(KTX - 0.8, 0.9, KZ_TOUCH - 0.1), t < PULL ? 0.6 : 0.35, 22);
      sl.root.position.set(2.1, 0, 2.5); sl.root.rotation.y = -Math.PI * 0.72; sl.play('idle', t + 0.6); sl.lookAt(P_TOUCH, 0.7, 35);
      const brr = t >= TOUCH + 0.1; kEyes = brr ? 'squint' : 'open'; kMouth = brr ? 'chatter' : 'smile'; kCold = brr; sEyes = brr ? 'wide' : 'open'; sMouth = brr ? 'o' : 'smile';
    } else if (t < DOWN) {   /* 第 8 句：站在木階梯頂端，給鏡頭看星星 → 轉向門 → 往前按進凹槽 / on top of the steps: show the star, turn, press it into the slot */
      const turn = ease.io(seg(t, TURN0, TURN1)), lean = ease.io(seg(t, LEAN0, PRESS)), rel = ease.io(seg(t, LETGO, LETGO + 0.35)), back = ease.io(seg(t, LETGO + 0.35, LETGO + 0.8));
      const yaw = lerp(0.9, Math.PI, turn); ken.root.position.copy(KSTAND); ken.root.position.y += Math.sin(turn * Math.PI) * 0.04 + Math.sin(rel * Math.PI) * 0.03; ken.root.position.z += 0.34 * (1 - lean) + 0.3 * rel; ken.root.position.y += Math.abs(Math.sin(lean * Math.PI * 2)) * 0.025;   /* 放手後往後退一小步 / a small step back after letting go */ ken.root.rotation.y = yaw; ken.play("idle", (t - STEP_S) * 0.12);
      /* 站著時離門的距離讓手往前伸直剛好到凹槽；手從胸前往前推 / the arms extend from the chest to the slot */
      const tgt = chest(ken, 0.51, -0.27, v3()).lerp(STAR_END, ease.io(seg(lean, 0.6, 1)));   /* 整個人往前走一小步，星星跟著到洞口 / he steps forward and the star reaches the slot */
      star.rotation.set(0, lerp(yaw, Math.PI, lean), 0); star.position.copy(tgt); star.updateMatrixWorld(true);
      if (rel <= 0) sideGrip(ken, star, STARG, 1, { fit: 1 - ease.io(seg(lean, 0.6, 1)) });
      else if (back < 1) { star.position.y -= 0.3 * back; star.position.z += 0.3 * rel; star.updateMatrixWorld(true); sideGrip(ken, star, STARG, 1 - back, { fit: 0, spread: 0.14 * rel }); }   /* 手先往兩側張開、往後往下收 / the hands open outward, then back and down */
      if (t >= PRESS) { star.position.copy(STAR_END); star.rotation.set(0, Math.PI, 0); }
      ken.lookAt(t < TURN0 ? tA.copy(star.position).setY(HP + 1.75) : tA.copy(STAR_END).setY(HP + 1.95), 0.8, 12);
      sl.root.position.copy(v3(1.75, 0, 2.2)); sl.root.rotation.y = -2.4; sl.play('idle', t + 0.6); sl.lookAt(v3(0, SLOT_Y, 0.8), 0.9, 40);
      kEyes = t < TURN0 ? 'happy' : t < PRESS ? 'open' : 'happy'; kMouth = t < TURN0 ? 'smile' : t < PRESS ? 'flat' : 'open'; sEyes = 'wide'; sMouth = 'o';
    } else if (t < SUCK) {   /* 第 9 句：門前兩人，風→門開→紫光→瞇眼往後退半步 / in front of the door */
      star.position.copy(STAR_END); star.rotation.set(0, Math.PI, 0);
      const stepB = ease.io(seg(t, OPEN0 + 0.35, OPEN0 + 0.85)), shield = ease.io(seg(t, OPEN0 + 0.2, OPEN0 + 0.65)) * (1 - seg(t, SUCK - 0.5, SUCK));
      for (const [ch, x, ph, sx] of [[ken, -1.75, 0, -1], [sl, 1.75, 0.6, 1]]) { ch.root.position.set(x, Math.sin(stepB * Math.PI) * 0.04, 3.4 + (sx > 0 ? 0.1 : 0) + stepB * 0.4); ch.root.rotation.set(-0.1 * shield, Math.PI, 0); ch.play('idle', t + ph);
        if (shield > 0) for (const side of ['Left', 'Right']) { const s2 = side === 'Left' ? -1 : 1, sh = ch.bones[side + 'Arm'].getWorldPosition(tA); /* 面向 −Z：左手在 −x；掌心朝光 / palms out toward the light */
          if (flat) { armIK(ch, side, tB.copy(sh).add(v3(s2 * 0.12, 0.02, -0.38)), v3(s2 * 0.4, -1, 0.1), shield); orientHand(ch, side, v3(s2 * 0.25, 1, -0.15), v3(0, 0, -1), shield); }
          else { armIK(ch, side, tB.copy(sh).add(v3(s2 * SHIELD3D.x, SHIELD3D.y, SHIELD3D.z)), v3(s2 * 0.6, -1, 0.2), shield); orientHand(ch, side, v3(s2 * 0.3, SHIELD3D.fy, -0.6), v3(0, 0.15, -1), shield); } }
        ch.lookAt(tA.set(x * 0.35, lerp(3.0, 1.6, seg(t, OPEN0, OPEN0 + 0.4)), 0), 0.8, 28); }
      const op = t >= OPEN0; kEyes = op ? 'squint' : 'wide'; sEyes = op ? (bs ? 'blink' : 'squint') : 'wide'; kMouth = op ? 'open' : 'o'; sMouth = op ? 'open' : 'o';
    } else {   /* 被吸進門裡：先離地，身體往門前傾，一前一後飛進去 / pulled off the ground and through the door, one after the other */
      star.position.copy(STAR_END); star.rotation.set(0, Math.PI, 0);
      for (const [ch, x, z0, t0, ph] of [[ken, -1.75, 3.8, SUCK, 0], [sl, 1.75, 3.9, SUCK + 0.5, 1.5]]) {
        const lift = ease.io(seg(t, t0, t0 + 0.7)), go = seg(t, t0 + 0.45, t0 + 1.75), k = go * go, hipH = ch === ken ? 0.711 : 0.59;
        const hip = v3(lerp(x, -0.026, ease.io(Math.min(1, go * 1.6))), lerp(hipH, 1.28, lift), lerp(z0, -2.2, k)); flyPose(ch, hip, { yaw: Math.PI, pitch: lift * 56, arms: lift * (1 - 0.75 * seg(go, 0.35, 0.6)), legs: lift, ph: t * 7 + ph, t });
        ch.lookAt(hip.clone().add(v3(0, 0.1, -4)), lift, 30, 6, 24); ch.root.visible = hip.z > -1.5; if (ch === ken) kb = ch.root.visible; else sb = ch.root.visible; }
      kEyes = sEyes = 'wide'; kMouth = sMouth = 'open';
    }
    kf.set({ eyes: bk && kEyes === 'open' ? 'blink' : kEyes, mouth: kMouth, cold: kCold }); sf.set({ eyes: bs && sEyes === 'open' ? 'blink' : sEyes, mouth: sMouth });
    kWear.update(kb); sWear.update(sb);
    const lit = seg(t, PRESS, PRESS + 0.35), flare = seg(t, WH, WH + 0.2) * (1 - seg(t, WH + 0.2, WH + 1.0));
    for (const m of starMat) m.emissiveIntensity = 0.15 + lit * 0.4 + flare * 0.5; starLamp.intensity = lit * 2.0 + flare * 4;
    const crack = seg(t, WH + 0.2, WH + 1.2), open = ease.io(seg(t, OPEN0, OPEN1)), light = seg(t, OPEN0, OPEN0 + 0.5);
    D.set({ crack: crack * (0.75 + 0.25 * Math.sin(t * 9)), open, light, st: t, since: t - OPEN0 });
    /* 開門時天色壓暗一點，紫光才看得出來 / dim the daylight so the purple reads */
    const dim = seg(t, WH + 0.2, OPEN0 + 0.5); hemi.intensity = lerp(1.15, 0.75, dim); sun.intensity = lerp(2.3, 0.75, dim); fill.intensity = lerp(0.6, 0.15, dim);
    fall.update(t);
  }

  // ---- 鏡頭 / camera ----
  const shots = [
    /* 高空：從校舍正面繞到背面，跟著兩人 / high crane from the front of the school round to the back */
    { t: 0, cam: (t) => { const k = ease.io(seg(t, 0.2, 2.9)), a = lerp(-0.75, 0.55, k), r = lerp(25, 20, k); return [v3(-8 + Math.sin(a) * r, lerp(13.5, 12.0, k), 4 + Math.cos(a) * r), v3(lerp(-9.5, -3.2, k), lerp(3.0, 1.2, k), lerp(4, 4.2, k))]; } },
    /* 兩人背影跑到門前、抬頭：門是他們的兩倍高 / from behind: they stop and look up */
    { t: CUT1, cam: (t) => { const k = ease.io(seg(t, 3.4, ARR + 0.2)); return [v3(0.6, 1.5, 11.0 - k * 0.6), v3(0.1, 1.6 + k * 0.45, 0)]; } },
    /* 側面：摸冰門 / side: touching the ice */
    { t: TOUCH0, cam: (t) => [v3(-2.7, 1.5, 2.9 - (t - 4.7) * 0.06), v3(0.6, 1.2, 0.9)] },
    /* 第 8 句：Ken 在階梯頂端給鏡頭看星星 / Ken shows the star */
    { t: STEP_S, cam: (t) => [v3(3.0, HP + 1.15, 4.6 - (t - STEP_S) * 0.1), v3(0.25, HP + 0.85, 0.9)] },
    /* 側面：往前按進門頂的星形凹槽 / side: pressing it into the slot at the top */
    { t: TURN0 + 0.1, cam: (t) => [v3(4.3, HP + 1.25, 2.3 - seg(t, 8.3, 9.6) * 0.2), v3(0.1, HP + 0.95, 0.6)] },
    { t: DOWN, cam: (t) => [v3(0.9 - (t - DOWN) * 0.12, SLOT_Y + 0.5, 4.4 - (t - DOWN) * 0.15), v3(0.15, SLOT_Y - 0.05, 0.3)] },
    { t: 13.1, cam: (t) => [v3(0.4, 1.9, 11.0 - (t - 13.1) * 0.14), v3(0, 2.05, 0)] },                       /* Whoosh! */
    { t: OPEN0 - 0.05, cam: (t) => [v3(0.9, 2.5, 9.6 + (t - OPEN0) * 0.12), v3(0.0, 1.85, 0.2)] },          /* 門打開 / the door opens */
    { t: 17.0, cam: (t) => [v3(0.1 + (t - 17) * 0.08, 1.7, 0.2), v3(0, 1.4, 3.9)] },                       /* 紫光照在兩人臉上 / purple on their faces */
    { t: 18.7, cam: (t) => [v3(-0.8, 2.2, 10.6 - (t - 18.7) * 0.2), v3(0, 1.95, 0.4)] },
    { t: SUCK - 0.1, cam: () => [v3(-1.6, 2.9, 10.4), v3(0.1, 1.7, 0.8)] },
  ];
  function frame(t) {
    let sh = shots[0]; for (const s of shots) if (t >= s.t) sh = s;
    act(t); const [p, l] = sh.cam(t); camera.position.copy(p); camera.lookAt(l); camera.fov = sh.t === 17.0 ? 50 : 36; camera.updateProjectionMatrix(); sky.dome.position.copy(camera.position); scene.updateMatrixWorld(true);
  }
  const lightMark = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.5, 0.1), new THREE.MeshBasicMaterial({ visible: false })); lightMark.position.set(0, 1.65, 0.3); lightMark.name = 'sky-mark'; scene.add(lightMark);
  const beatObj = (l) => l === 'a star' ? star : l === 'purple light' ? lightMark : null;
  const faces = () => [ken, sl].filter(c => c.root.visible && v3(0, 0, 1).applyQuaternion(c.root.quaternion).dot(camera.position.clone().sub(c.root.position)) > 0).map(c => c.facePoint(v3()));   /* 背對鏡頭的不算臉 / faces turned away are not counted */
  const avoidObjs = (t) => t >= STEP_S && t < 13.1 ? [star] : [];
  const noThrough = (t) => [...(t >= STEP_S && t < DOWN ? [['Ken–星星', ken, star, 0.006], ['Ken–門框', ken, D.mesh, 0.01]] : []), ...(t >= TOUCH0 && t < STEP_S ? [['Ken–門框', ken, D.mesh, 0.01]] : []), ['Ken–背上的背包', ken, kbagW, 0.02], ['水鈴–背上的背包', sl, sbagW, 0.02], ...(t >= SUCK ? D.leaves.flatMap(l => [['Ken–門板', ken, l.leaf, 0.01], ['水鈴–門板', sl, l.leaf, 0.01]]) : [])];
  const gaps = () => [...(ken.root.visible ? [['Ken 背包離背', kWear.gap, 0.05]] : []), ...(sl.root.visible ? [['水鈴 背包離背', sWear.gap, 0.05]] : [])];
  const touch = (t) => [...(t >= STEP_S && t < LETGO ? [['Ken 右手碰到星星', ken, 'Right', star], ['Ken 左手碰到星星', ken, 'Left', star]] : []), ...(t >= TOUCH + 0.02 && t < PULL - 0.02 ? [['Ken 右手碰到冰門', ken, 'Right', D.door, 0.03]] : [])];
  const propPairs = (t) => t >= STEP_S && t < 13 ? [['星星–門', star, D.mesh]] : [];
  const contacts = (t) => t >= PRESS && t < 13 ? [['星星–凹槽', star, D.mesh, 0.02]] : [];
  const scr = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const word = (g, s, x, y, a, { fs = 76, fill = '#fff', stroke = '#1f2a5a', rot = 0 } = {}) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `bold ${fs}px "Comic Relief"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = fs * 0.18; g.strokeStyle = stroke; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  const overlay = (g, t) => {
    if (t < CUT1) { const [x, y] = scr(v3(0, DH, 0)); const a = seg(t, 1.9, 2.2) * (1 - seg(t, CUT1 - 0.15, CUT1)); arrow2d(g, x + 24, y - 190, x + 5, y - 30, { a }); word(g, 'behind the school', x - 270, y - 40, a, { fs: 60 }); }
    if (t >= 3.6 && t < TOUCH0 - 0.1) { const a = seg(t, 3.7, 4.0) * (1 - seg(t, 4.45, 4.6)), [x0, y0] = scr(v3(2.0, 0.1, 0.2)), [, y1] = scr(v3(2.0, DH, 0.2)); arrow2d(g, x0, (y0 + y1) / 2, x0, y1, { a }); arrow2d(g, x0, (y0 + y1) / 2, x0, y0, { a }); word(g, 'big!', x0 + 100, y1 + 110, a, { fs: 72 }); }
    if (t >= TOUCH && t < STEP_S) { const [x, y] = scr(P_TOUCH); word(g, 'ice — cold!', x - 260, y - 210, seg(t, TOUCH + 0.05, TOUCH + 0.25) * (1 - seg(t, STEP_S - 0.25, STEP_S)), { fill: '#9fe0ff' }); }
    if (t >= TURN0 + 0.1 && t < DOWN) { const [x, y] = scr(v3(0, SLOT_Y + 0.55, 0.4)); arrow2d(g, x - 40, y - 300, x - 10, y - 90, { a: seg(t, 8.5, 8.8) * (1 - seg(t, 10.5, 10.8)), label: 'top' }); }
    windLines(g, t, { a: seg(t, WH - 0.05, WH + 0.3) * (1 - seg(t, 16.6, 17.0)) * 0.7, speed: 1300, dir: 1 });
    word(g, 'Whoosh!', W * 0.5, 190, seg(t, WH, WH + 0.15) * (1 - seg(t, WH + 1.1, WH + 1.5)), { fs: 120, fill: '#d9a8ff', stroke: '#3b1a78', rot: -0.05 });
    const fl = seg(t, END - 0.7, END - 0.1); if (fl > 0) { g.save(); g.globalAlpha = fl; g.fillStyle = '#7a2ad0'; g.fillRect(0, 0, W, H); g.restore(); }
  };
  const starIcon = iconOf(renderer, await loadProp('../tripo/glb/star.glb', 1.5, { center: true }), { yaw: 0.2, pitch: 0.05, dist: 2.3 });
  return { tune: (o) => Object.assign(SHIELD3D, o), dur: tl.dur, frame, faces, beatObj, overlay, avoidObjs, noThrough, gaps, touch, propPairs, contacts, rigged: () => [ken, sl], cards: { 'a star': starIcon }, debug: () => ({ rimZ, KSTAND: KSTAND.toArray(), HP, SLOT_Y, KZ_TOUCH, P_TOUCH: P_TOUCH.toArray(), STARG, STAR_END: STAR_END.toArray(), starT }) };
}
