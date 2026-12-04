// 第 6 幕新版（12/01 新分鏡，第 16–18 句）：高松樹下發現馴鹿 → 馴鹿又冷又發抖 → 水鈴拿拐杖糖給牠咬 → 馴鹿走在前面帶路到小木屋
// Scene 6 rebuilt from the 12/01 storyboard (lines 16–18): the reindeer under the pine, cold and shaking, the candy cane, the walk to the little cabin.
//
// 餵食：水鈴單手握住拐杖糖的直桿（和第 5 句同一種握法），手往前伸；馴鹿低頭咬彎鉤那一端。
// 糖用「裁切平面」從上面一點一點變短；馴鹿的嘴每一格用二分法解脖子角度，一直貼在糖的上端。
import * as THREE from 'three';
import { nightSky, iconOf, ease, clamp01, arrow2d, windLines, W, H } from '../engine/kit.js';
import { loadProp } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { solveRodGrip, rodGrip } from '../engine/hold.js';
import { bend } from '../engine/rig.js';
import { propHits } from '../engine/solid.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { buildSnowland, DUSK } from '../engine/snowland.js';
import { loadDeer } from '../engine/deer.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

export async function setup({ S, tl, flat = false }) {   /* flat＝2D 朗讀版（read2d.html）；12/04 起 3D 才有的修正都用它分開 / 2D reading version */
  const { scene, camera, renderer } = S; renderer.localClippingEnabled = true;
  const sky = nightSky(scene, { top: DUSK.top, mid: DUSK.mid, bottom: DUSK.bottom, stars: 120 }); scene.fog = new THREE.Fog(DUSK.fog, 24, 80);
  const land = await buildSnowland(scene, { x: 0, snowCount: 900, wind: 3, pines: [[-9, -7, 8], [-4.5, -9, 9], [-14, -4, 9], [6, -6, 8], [13, -13, 10], [3, -14, 10], [-10, -15, 11], [23, -10, 9], [8.5, -12.5, 9], [-18, -10, 10]] });
  const TREE = v3(2.5, 0, -1.1), hero = await loadProp('../tripo/glb/pinetree.glb', 11.5); hero.position.copy(TREE); hero.name = 'pine-hero'; scene.add(hero);
  const CABIN = v3(17.5, 0, -6.2), cabin = await loadProp('../tripo/glb/cabin.glb', 3.4); cabin.position.copy(CABIN); cabin.rotation.y = -0.75; cabin.name = 'cabin'; scene.add(cabin);
  cabin.traverse(o => { if (o.isMesh) { o.material.emissive = new THREE.Color('#ffffff'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0.25; } });
  const lamp = new THREE.PointLight('#ffb35c', 14, 12, 1.4); lamp.position.set(CABIN.x - 1.6, 1.6, CABIN.z + 1.9); scene.add(lamp);

  const KH = 2.2, SH = 2.55;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', KH, ['idle', 'walk']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', SH, ['idle', 'walk']);
  scene.add(ken.root, sl.root); const kf = addFace(ken, 'ken', KH), sf = addFace(sl, 'shuiling', SH);
  const kbagW = await closedBag(0.32, null, '#e8792a', '#24305e'), sbagW = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbagW.name = 'kbag-worn'; sbagW.name = 'sbag-worn';
  const kWear = wearBag(ken, kbagW, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbagW, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  const deer = await loadDeer(2.3); deer.root.name = 'reindeer'; scene.add(deer.root);
  // 背上的積雪（黏在身體上，跟著發抖）/ snow on its back
  const backSnow = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16 + (i % 3) * 0.04, 0.07, 0.2), new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 1 })); m.position.set(-0.28 + i * 0.1, 0, ((i * 7) % 5 - 2) * 0.035); m.name = 'sky-backsnow'; deer.prop.add(m); return m; });
  { deer.pose({}); deer.root.updateMatrixWorld(true); const rc = new THREE.Raycaster(); let body = null; deer.prop.traverse(o => { if (o.isMesh && !body && o.name !== 'sky-backsnow') body = o; });   /* 往下打射線找背的高度 / ray down to find the back */
    for (const m of backSnow) { const w = m.getWorldPosition(v3()); rc.set(v3(w.x, 5, w.z), v3(0, -1, 0)); const h = rc.intersectObject(body, false)[0]; m.visible = !!h; if (h) m.position.y = deer.prop.worldToLocal(h.point.clone()).y + 0.03; } }
  const cane = await loadProp('../tripo/glb/candycane.glb', 0.9, { center: true }); cane.name = 'candycane'; scene.add(cane);
  const clip = new THREE.Plane(v3(0, -1, 0), 99); cane.traverse(o => { if (o.isMesh) { o.material.clippingPlanes = [clip]; o.material.side = THREE.DoubleSide; o.material.needsUpdate = true; } });
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.15), new THREE.MeshStandardMaterial({ color: '#f6dede', roughness: 0.9 })); cap.name = 'sky-canecap'; scene.add(cap);   /* 咬斷的切面 / the bitten end */
  const CANE_XOFF = cane.userData.size.x * 0.3, CANEG = solveRodGrip(sl, 'Right', cane, { stick: CANE_XOFF, hold: -0.34, hits: propHits });
  const puffs = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 })); m.name = 'sky-puff'; scene.add(m); return m; });

  // ---- 時間 / times ----
  const ARR = 2.9, CUT_B = 2.3, HEADUP = 3.3, CUT_C = 5.2, CUT_D = 9.9, OFFER = 10.6, CUT_E = 11.15, BITE = 11.6, EAT1 = 12.7, CUT_F = 13.25, END = tl.dur;
  const up = v3(0, 1, 0), tA = v3(), tB = v3();
  const KS = v3(-2.75, 0, -0.35), SS = v3(-1.35, 0, 0.25), SLF = v3(-0.1, 0, 0.3), KLF = v3(-2.2, 0, 0.1), DEER0 = v3(1.95, 0, 0.15), DYAW = -Math.PI / 2, YAW = Math.PI / 2;
  const vK = ken.strideSpeed('walk'), vS = sl.strideSpeed('walk'), dK = ken.clips.walk.duration, dS = sl.clips.walk.duration;
  /* 背著背包走路：上臂往外 14 度，往後擺的手才不會插進背包 / arms out a little so the back-swing clears the worn bag */
  const armsOut = (ch, w = 1) => { const f = v3(0, 0, 1).applyAxisAngle(up, ch.root.rotation.y); bend(ch, 'RightArm', f, -0.25 * w); bend(ch, 'LeftArm', f, 0.25 * w); };
  // 走到 end、在 tEnd 停下：位置和動作的相位都只由時間決定 / walk to a point, stopping at tEnd
  const walkTo = (ch, v, dur, from, to, t, tEnd, ph = 0) => { const L = from.distanceTo(to), T0 = tEnd - L / v, k = clamp01((t - T0) / (tEnd - T0)), w = ease.io(seg(t, tEnd - 0.2, tEnd + 0.3)); ch.root.position.lerpVectors(from, to, k); ch.root.rotation.set(0, Math.atan2(to.x - from.x, to.z - from.z), 0); ch.play('walk', ((Math.min(t, tEnd) - T0) + ph + 40 * dur) % dur, { mix: { name: 'idle', t: t + ph, w } }); armsOut(ch, 1 - w); };
  // 小路：馴鹿帶路到小木屋 / the path to the cabin
  const PATH = new THREE.CatmullRomCurve3([v3(1.2, 0, 0.6), v3(4.5, 0, 1.3), v3(8.5, 0, 0.4), v3(12, 0, -1.8), v3(14.4, 0, -3.8)]), PLEN = PATH.getLength(), V_PATH = Math.min(vK, vS) * 0.95;
  const onPath = (d, side = 0) => { const u = clamp01(d / PLEN), p = PATH.getPointAt(u), g = PATH.getTangentAt(u); return [p.add(v3(-g.z, 0, g.x).multiplyScalar(side)), Math.atan2(g.x, g.z)]; };
  // ---- 餵食的解：糖的上端在哪裡 → 馴鹿脖子要低幾度、身體要站哪裡 / solve the neck angle and where the reindeer stands ----
  sl.root.position.copy(SLF); sl.root.rotation.set(0, YAW, 0); sl.play('idle', 0); sl.root.updateMatrixWorld(true);
  /* 12/04 3D：第 18 句前半（9.92–10.93 秒）水鈴拿糖的手太靠近大腿，右前臂插進右大腿（最多 26 個頂點）→ 3D 起手位置往前、往外、高一點；2D 照舊 / 3D: start the hold further from the thigh */
  const HOLD3D = { x0: 0.34, y0: -0.28, z0: 0.28 };
  const wristAt = (k) => sl.bones.RightArm.getWorldPosition(v3()).add(flat ? v3(lerp(0.2, 0.42, k), lerp(-0.32, -0.2, k), 0.2) : v3(lerp(HOLD3D.x0, 0.42, k), lerp(HOLD3D.y0, -0.2, k), lerp(HOLD3D.z0, 0.2, k)));
  const CANE_TOP = cane.userData.size.y / 2, CLIP_END = -0.06;   /* 吃到握著的手上面一點 / eaten down to just above her fist */
  const topLocal = (c) => v3(c > 0.2 ? 0 : CANE_XOFF * (1 - seg(c, 0.05, 0.2)), c, 0);
  const muzzleFor = (deg) => { deer.root.position.set(0, 0, 0); deer.root.rotation.set(0, DYAW, 0); deer.pose({ neck: deg }); deer.root.updateMatrixWorld(true); return deer.muzzle.getWorldPosition(v3()); };
  const solveDeer = (T) => { let lo = -25, hi = 80; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (muzzleFor(m).y > T.y) lo = m; else hi = m; } const n = (lo + hi) / 2, M = muzzleFor(n); return { neck: n, pos: v3(T.x - M.x + 0.02, 0, T.z - M.z) }; };
  let feedGap = 0, inWalk = false;

  function act(t) {
    const bk = blinkAt(t, 1), bs = blinkAt(t, 4); let kE = 'open', kM = 'smile', sE = 'open', sM = 'smile'; inWalk = t >= CUT_F; feedGap = 0;
    hero.rotation.z = -0.012 * Math.sin(t * 2.3) - 0.01; cane.visible = t >= CUT_D && t < CUT_F; clip.constant = 99; cap.visible = false;
    let shake = 0, dPose = { neck: 22 }, dPos = DEER0.clone(), dYaw = DYAW;
    if (t < CUT_C) {   /* 第 16 句：走過來，看到樹下的馴鹿 / line 16 */
      walkTo(ken, vK, dK, v3(KS.x - 5.6, 0, KS.z + 0.5), KS, t, ARR - 0.15, 0); walkTo(sl, vS, dS, v3(SS.x - 5.6, 0, SS.z + 0.6), SS, t, ARR, dS / 2);
      if (t >= ARR) for (const c of [ken, sl]) { c.root.rotation.y = YAW; c.lookAt(v3(DEER0.x, 1.5, DEER0.z), seg(t, ARR, ARR + 0.3), 30); }
      const hu = ease.io(seg(t, HEADUP, HEADUP + 0.5)); dPose = { neck: lerp(38, -4, hu), turn: 0 }; shake = 0.5;
      kE = sE = t > ARR ? 'wide' : 'open'; kM = sM = t > ARR ? 'o' : 'smile';
    } else if (t < CUT_D) {   /* 第 17 句：又冷又發抖 / line 17 */
      for (const [c, P, ph] of [[ken, KS, 0], [sl, SS, 0.7]]) { c.root.position.copy(P); c.root.rotation.set(0, YAW, 0); c.play('idle', t + ph); c.lookAt(v3(DEER0.x, 1.4, DEER0.z), 1, 30); }
      shake = 1; dPose = { neck: 14 + Math.sin(t * 3) * 3, legs: [9, 9, -9, -9] }; kE = sE = 'worried'; kM = sM = 'frown';
    } else if (t < CUT_F) {   /* 第 18 句前半：拿糖給牠咬 / line 18a: the treat */
      ken.root.position.copy(KLF); ken.root.rotation.set(0, YAW, 0); ken.play('idle', t); ken.lookAt(v3(1.0, 1.3, 0.3), 1, 30);
      sl.root.position.copy(SLF); sl.root.rotation.set(0, YAW, 0); sl.play('idle', t + 0.7); sl.root.updateMatrixWorld(true);
      const k = ease.io(seg(t, OFFER, OFFER + 0.5)), wrist = wristAt(k); cane.rotation.set(0, YAW, 0); cane.position.copy(rodGrip(sl, 'Right', CANEG, wrist, 1, YAW)); cane.updateMatrixWorld(true);
      sl.lookAt(t < OFFER ? cane.position.clone().add(v3(0.3, 0.3, 0.6)) : v3(DEER0.x - 0.6, 1.4, 0.3), 0.9, 30);
      const eat = seg(t, BITE, EAT1), c = lerp(CANE_TOP, CLIP_END, eat), T = cane.localToWorld(topLocal(c)); if (t >= BITE) clip.constant = T.y + 0.004; cap.visible = t >= BITE + 0.1; cap.position.copy(T); cap.rotation.y = YAW;
      const near = ease.io(seg(t, OFFER + 0.2, BITE - 0.05)), sol = solveDeer(T); dPos = DEER0.clone().lerp(sol.pos, near); dPose = { neck: lerp(10, sol.neck, near) + (t >= BITE && t < EAT1 ? Math.sin(t * 22) * 1.2 : 0), legs: near < 1 && near > 0 ? [Math.sin(near * 9) * 12, -Math.sin(near * 9) * 12, -Math.sin(near * 9) * 12, Math.sin(near * 9) * 12] : [0, 0, 0, 0] };
      if (t >= EAT1) { const nod = Math.max(0, Math.sin((t - EAT1) * Math.PI * 2 / 0.28)); dPose = { neck: lerp(sol.neck, 6, ease.io(seg(t, EAT1, EAT1 + 0.2))) + nod * 8 }; }
      shake = 1 - seg(t, BITE, BITE + 0.5);
      if (t >= BITE && t < EAT1) { deer.root.position.copy(dPos); deer.root.rotation.set(0, DYAW, 0); deer.pose(dPose); deer.root.updateMatrixWorld(true); feedGap = deer.muzzle.getWorldPosition(tA).distanceTo(T); }
      kE = t < BITE ? 'open' : 'happy'; kM = t < BITE ? 'o' : 'open'; sE = 'happy'; sM = t < OFFER ? 'smile' : 'open';
    } else {   /* 第 18 句後半：馴鹿走在前面帶路，回頭等他們 / line 18b: he leads the way */
      const tt = t - CUT_F, d = 1.4 + V_PATH * tt * 0.95, stop = seg(t, END - 1.0, END - 0.2);
      const [dp, dy] = onPath(d + 2.5); dPos = dp; dYaw = dy; const ph = d / 0.75, lookBack = Math.sin(seg(t, 14.6, 16.0) * Math.PI); const s = Math.sin(ph * Math.PI * 2) * 22;
      dPose = { legs: [s, -s, -s, s], bob: Math.abs(Math.cos(ph * Math.PI * 2)) * 0.03, neck: 2, turn: -70 * lookBack };
      for (const [c, v, dur, side, lag, pp] of [[sl, vS, dS, 0.45, 0, dS / 2], [ken, vK, dK, -0.45, 1.15, 0]]) { const [p, yw] = onPath(d - lag, side); c.root.position.copy(p); c.root.rotation.set(0, yw, 0); c.play('walk', (tt * V_PATH * 0.95 / v + pp) % dur); armsOut(c); c.lookAt(dp.clone().setY(1.5), 0.8, 30); }
      kE = sE = 'happy'; kM = sM = 'open';
    }
    deer.root.position.copy(dPos); deer.root.rotation.set(0, dYaw, 0); deer.pose({ ...dPose, shake: Math.sin(t * 46) * 0.022 * shake }); deer.root.updateMatrixWorld(true);
    const mz = deer.muzzle.getWorldPosition(tA); puffs.forEach((m, i) => { const ts = 5.4 + i * 0.55, age = t - ts; m.visible = t < CUT_D && age >= 0 && age < 1.0; if (!m.visible) return; m.position.set(mz.x - 0.12 - age * 0.5, mz.y - 0.02 + age * 0.22, mz.z + 0.1 + age * 0.25); m.scale.setScalar(0.7 + age * 1.7); m.material.opacity = 0.55 * (1 - age); });
    kf.set({ eyes: kE === 'open' && bk ? 'blink' : kE, mouth: kM }); sf.set({ eyes: sE === 'open' && bs ? 'blink' : sE, mouth: sM });
    kWear.update(true); sWear.update(true); land.update(t);
  }

  // ---- 鏡頭 / camera ----
  const shots = [
    { t: 0, cam: (t) => { const k = ease.io(seg(t, 0, 2.2)); return [v3(-1.5, lerp(7.5, 3.0, k), 15.5), v3(0.8, lerp(8.0, 3.2, k), -1)]; } },      /* 很高的松樹，往下搖 / the tall pine, tilting down */
    { t: CUT_B, cam: (t) => [v3(-0.35, 1.7, 8.4 - (t - CUT_B) * 0.12), v3(-0.3, 1.75, 0)] },                                                       /* 側面排開：兩人、樹下的馴鹿 / side: children, the reindeer under the tree */
    { t: CUT_C, cam: (t) => [v3(0.4 + (t - CUT_C) * 0.05, 1.5, 4.3 - (t - CUT_C) * 0.06), v3(1.75, 1.2, 0.1)] },                                    /* 馴鹿發抖 / shaking */
    { t: CUT_D, cam: (t) => [v3(2.3, 1.7, 3.9 - (t - CUT_D) * 0.15), v3(0.15, 1.3, 0.3)] },                                                                               /* 水鈴拿出拐杖糖 / the candy cane */
    { t: CUT_E, cam: (t) => [v3(0.75, 1.35, 4.5 - (t - CUT_E) * 0.1), v3(0.75, 1.3, 0.3)] },                                                         /* 餵 / feeding */
    { t: CUT_F, cam: (t) => { const k = ease.io(seg(t, CUT_F, END)); return [v3(lerp(1.5, 6.0, k), 2.3, 8.6), v3(lerp(5.5, 11.5, k), 1.3, -1.6)]; } }, /* 帶路到小木屋 / to the cabin */
  ];
  function frame(t) {
    let sh = shots[0]; for (const s of shots) if (t >= s.t) sh = s;
    act(t); const [p, l] = sh.cam(t); camera.position.copy(p); camera.lookAt(l); camera.fov = 36; camera.updateProjectionMatrix(); sky.dome.position.copy(camera.position); scene.updateMatrixWorld(true);
  }
  const cabinMark = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 3.6), new THREE.MeshBasicMaterial({ visible: false })); cabinMark.position.copy(CABIN).setY(1.7); cabinMark.name = 'sky-mark'; scene.add(cabinMark);
  const beatObj = (l) => l === 'a reindeer' ? deer.root : l === 'a little cabin' ? cabinMark : null;
  const faces = () => [ken.facePoint(v3()), sl.facePoint(v3()), deer.face.getWorldPosition(v3())];
  const underMark = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.2), new THREE.MeshBasicMaterial({ visible: false })); underMark.position.set(2.6, 3.6, 0.2); underMark.name = 'sky-mark'; scene.add(underMark);
  const avoidObjs = (t) => t >= CUT_D && t < CUT_F ? [cane] : t >= CUT_B && t < CUT_C ? [underMark] : [];
  const noThrough = (t) => [['Ken–背上的背包', ken, kbagW, 0.02], ['水鈴–背上的背包', sl, sbagW, 0.02], ...(cane.visible ? [['水鈴–拐杖糖', sl, cane, 0.008]] : [])];
  const gaps = (t) => [['Ken 背包離背', kWear.gap, 0.058], ['水鈴 背包離背', sWear.gap, 0.05], ...(t >= BITE + 0.15 && t < EAT1 ? [['馴鹿的嘴離糖', feedGap, 0.03]] : []),
    ...(t >= ARR ? [['馴鹿離 Ken', Math.max(0, 0.9 - deer.root.position.distanceTo(ken.root.position)), 0.01], ['馴鹿離水鈴', Math.max(0, 0.75 - deer.muzzle.getWorldPosition(v3()).setY(0).distanceTo(sl.root.position)), 0.01]] : [])];
  const touch = (t) => cane.visible ? [['水鈴右手碰到拐杖糖', sl, 'Right', cane]] : [];
  const scr = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, q.z]; };
  const word = (g, s, x, y, a, { fs = 76, fill = '#fff', stroke: st = '#1f2a5a', rot = 0 } = {}) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `bold ${fs}px "Comic Relief"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = fs * 0.18; g.strokeStyle = st; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  function heart(g, x, y, s, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = '#ff5a7a'; g.strokeStyle = '#ffffff'; g.lineWidth = 5; const P = [[0, 1], [1, 0], [2, 0], [3, 1], [3, 2], [2, 3], [1, 4], [0, 5], [-1, 4], [-2, 3], [-3, 2], [-3, 1], [-2, 0], [-1, 0]]; g.beginPath(); P.forEach(([u, v], i) => i ? g.lineTo(x + u * s, y + v * s) : g.moveTo(x + u * s, y + v * s)); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  const overlay = (g, t) => {
    windLines(g, t, { a: t >= CUT_C && t < CUT_D ? 0.6 : 0.2, speed: 1100, dir: -1, n: t >= CUT_C && t < CUT_D ? 14 : 6 });
    if (t >= CUT_B && t < CUT_C) { const a = seg(t, 2.5, 2.8) * (1 - seg(t, CUT_C - 0.3, CUT_C)), [x0, y0] = scr(v3(DEER0.x, 4.3, 0.2)), [, y1] = scr(v3(DEER0.x, 2.75, 0.2)); arrow2d(g, x0, y0, x0, y1, { a }); word(g, 'under', x0 + 150, (y0 + y1) / 2 + 20, a, { fs: 72 }); }
    if (t >= CUT_C && t < CUT_D) { const [x, y] = scr(deer.root.position.clone().setY(1.15)), j = Math.sin(t * 40) * 6, a = seg(t, 7.0, 7.3) * (1 - seg(t, CUT_D - 0.3, CUT_D)), a0 = seg(t, 5.8, 6.1) * (1 - seg(t, 6.9, 7.1));
      word(g, 'cold', x + 60, 190, a0, { fs: 110, fill: '#9fd8ff' }); word(g, 'shaking', x + 60 + j, 190, a, { fs: 100, fill: '#ffe36a' });
      g.save(); g.globalAlpha = a * 0.9; g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + s * (330 + i * 30) + j, y, 60 + i * 12, s < 0 ? Math.PI - 0.6 : -0.6, s < 0 ? Math.PI + 0.6 : 0.6); g.stroke(); } g.restore(); }
    if (t >= BITE && t < CUT_F) { const [x, y] = scr(deer.face.getWorldPosition(v3()).add(v3(0, 0.55, 0))); [[-80, 0, 0.25], [0, -60, 0.5], [80, -10, 0.75]].forEach(([dx, dy, d]) => { const k = seg(t, BITE + d, BITE + d + 0.3); heart(g, x + dx, y + dy - 50 * k, 11, k * (1 - seg(t, CUT_F - 0.2, CUT_F))); }); word(g, 'sweet!', W * 0.24, 200, seg(t, 11.75, 12.0) * (1 - seg(t, CUT_F - 0.25, CUT_F)), { fs: 100, fill: '#ff9ab0', stroke: '#7a1230' }); }
    if (t >= CUT_F) { const a = seg(t, 14.3, 14.6) * (1 - seg(t, END - 1.3, END - 1.0)), [x, y, z] = scr(CABIN.clone().setY(3.6)); void a; void x; void y; void z; }
  };
  const deerIcon = iconOf(renderer, (await loadDeer(1.7)).root, { yaw: 1.0, pitch: 0.1, dist: 2.3 });
  return { tune: (o) => Object.assign(HOLD3D, o), dur: tl.dur, frame, faces, beatObj, overlay, avoidObjs, noThrough, gaps, touch, rigged: () => [ken, sl], cards: { 'a reindeer': deerIcon }, debug: () => ({ CANEG, vK, vS, PLEN }) };
}
