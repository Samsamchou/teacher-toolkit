// 第 4 幕新版（12/01 新分鏡，第 10–12 句）：飛過又長又彩色的隧道 → 牽緊手、越來越冷 → 砰！屁股著地坐在雪裡，旁邊是雪人
// Scene 4 rebuilt from the 12/01 storyboard (lines 10–12): the long colourful tunnel, holding hands tight as it gets cold, landing next to a snowman.
//
// 飛行用跳傘的 arch 姿勢（engine/fly.js）；牽手用頂點解（engine/clasp.js）；落地是坐姿（engine/sit.js），屁股和手剛好碰到雪面。
import * as THREE from 'three';
import { nightSky, iconOf, ease, clamp01, arrow2d, windLines, mouthAt, squareSprite, W, H } from '../engine/kit.js';
import { rng } from '../engine/voxel.js';
import { loadProp, splitByCentroid } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { skinnedWorld } from '../engine/rig.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { flyPose } from '../engine/fly.js';
import { solveClasp, claspArm, handPair } from '../engine/clasp.js';
import { solveSit, sitPose, sitReport } from '../engine/sit.js';
import { buildSnowland, DUSK } from '../engine/snowland.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const LX = 300;

export async function setup({ S, tl, man, flat = false }) {   /* flat＝2D 朗讀版（read2d.html）；12/04 起 3D 才有的修正都用它分開 / 2D reading version */
  const { scene, camera, renderer } = S;
  const sky = nightSky(scene, { top: DUSK.top, mid: DUSK.mid, bottom: DUSK.bottom, stars: 120 });
  // ---------- 隧道 / the tunnel ----------
  const RINGS = 110, PER = 24, GAP = 1.6, RAD = 4.3, LEN = RINGS * GAP, Z0 = -58;
  const rg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshBasicMaterial({ color: 0xffffff }), RINGS * PER); rg.frustumCulled = false; rg.name = 'sky-rings'; scene.add(rg);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(RAD + 1.2, RAD + 1.2, LEN + 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#1a0f3d', side: THREE.BackSide })); wall.rotation.x = Math.PI / 2; wall.position.z = Z0 + LEN / 2; wall.name = 'sky-wall'; scene.add(wall);
  const exit = new THREE.Mesh(new THREE.CircleGeometry(RAD * 0.9, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.4), side: THREE.DoubleSide, fog: false })); exit.position.z = 112; exit.name = 'sky-exit'; scene.add(exit);
  const backEnd = new THREE.Mesh(new THREE.CircleGeometry(RAD + 1.4, 24), new THREE.MeshBasicMaterial({ color: '#c86bff' })); backEnd.position.z = -57; backEnd.name = 'sky-back'; scene.add(backEnd);   /* 後面入口的紫光 / the purple entrance behind them */
  const o = new THREE.Object3D(), col = new THREE.Color(), cCol = new THREE.Color();
  const COLD0 = 7.7, COLD1 = 9.6, SPEED = 13;
  function tunnel(t, on) {
    rg.visible = wall.visible = exit.visible = backEnd.visible = on; if (!on) return;
    const d = t * SPEED, cold = seg(t, COLD0, COLD1); wall.material.color.set('#1a0f3d').lerp(cCol.set('#16406e'), cold);
    for (let r = 0; r < RINGS; r++) { const z = Z0 + (((r * GAP - d) % LEN) + LEN) % LEN;
      for (let i = 0; i < PER; i++) { const a = i / PER * Math.PI * 2 + r * 0.13; o.position.set(Math.cos(a) * RAD, Math.sin(a) * RAD, z); o.rotation.set(0, 0, a); o.updateMatrix(); rg.setMatrixAt(r * PER + i, o.matrix);
        col.setHSL((r % 7) / 7, 0.9, 0.52).multiplyScalar(1.1); cCol.setHSL(0.54 + (r % 3) * 0.03, 0.55, 0.62 + (r % 2) * 0.18); col.lerp(cCol, cold); rg.setColorAt(r * PER + i, col); } }
    rg.instanceMatrix.needsUpdate = true; rg.instanceColor.needsUpdate = true;
  }
  const tHemi = new THREE.HemisphereLight('#ffffff', '#b59cff', 1.5), tKey = new THREE.DirectionalLight('#fff3e6', 1.7); tKey.position.set(1.5, 3, 6); scene.add(tHemi, tKey);
  const tRim = new THREE.DirectionalLight('#ff9cf0', 1.6); tRim.position.set(-3, 4, -6); scene.add(tRim);
  // 迎面飛來的雪花 / snow flying at them
  const flakes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#ffffff', size: 0.13, map: squareSprite(), transparent: true, depthWrite: false, alphaTest: 0.1 })); const FN = 420, fBase = []; { const r = rng(9); for (let i = 0; i < FN; i++) fBase.push([(r() - 0.5) * 7, (r() - 0.5) * 6, r() * 26]); flakes.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(FN * 3), 3)); flakes.frustumCulled = false; flakes.name = 'sky-flakes'; scene.add(flakes); }

  // ---------- 雪地 / the snowy forest ----------
  const land = await buildSnowland(scene, { x: LX });
  const SNOWMAN = v3(LX + 2.75, 0, 0.15), smProp = await loadProp('../tripo/glb/snowman.glb', 2.3); let smMesh = null; smProp.traverse(m => { if (m.isMesh) smMesh = m; });
  const HAT_Y = 0.866, smParts = splitByCentroid(smMesh, (x, y) => y > HAT_Y ? 'hat' : 'body'); smMesh.geometry = smParts.body; smProp.updateMatrixWorld(true);
  const snowman = new THREE.Group(); snowman.name = 'snowman'; snowman.add(smProp); snowman.position.copy(SNOWMAN); snowman.rotation.y = -0.35; land.group.add(snowman);
  const hat = new THREE.Group(), hatM = new THREE.Mesh(smParts.hat, smMesh.material); { const m = smMesh.matrixWorld.clone(), p = v3(0, HAT_Y, 0).applyMatrix4(m); hat.position.copy(p); hatM.matrixAutoUpdate = false; hatM.matrix.makeTranslation(-p.x, -p.y, -p.z).multiply(m); hatM.castShadow = true; hat.add(hatM); snowman.add(hat); }
  // 天上的出口：一圈彩色方塊、中間亮 / the exit in the sky
  const portal = new THREE.Group(); portal.position.set(LX - 0.1, 6.5, 0.6); land.group.add(portal); portal.name = 'sky-portal';
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(i / 20, 0.85, 0.58) })); m.position.set(Math.cos(a) * 2.1, 0, Math.sin(a) * 1.3); m.name = 'sky-portal'; portal.add(m); }
  const pd = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.5, 2.0), side: THREE.DoubleSide, transparent: true, opacity: 0.92 })); pd.rotation.x = Math.PI / 2; pd.scale.set(1.95, 1.15, 1); pd.name = 'sky-portal'; portal.add(pd);
  // 雪塊、雪坑 / snow chunks and the rim of the crater
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 1 });
  const chunks = Array.from({ length: 70 }, (_, i) => { const s = 0.1 + (i % 4) * 0.035, m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), snowMat); m.name = 'snowpath-chunk'; m.castShadow = true; land.group.add(m); return m; });

  // ---------- 角色 / the two children ----------
  const KH = 2.2, SH = 2.55;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', KH, ['idle']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', SH, ['idle']);
  scene.add(ken.root, sl.root); const kf = addFace(ken, 'ken', KH), sf = addFace(sl, 'shuiling', SH);
  for (const c of [ken, sl]) c.root.rotation.order = 'YXZ';
  const kbagW = await closedBag(0.3, null, '#e8792a', '#24305e'), sbagW = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbagW.name = 'kbag-worn'; sbagW.name = 'sbag-worn';
  const kWear = wearBag(ken, kbagW, { bot: 0.775, top: 1.07, mid: 0.89, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbagW, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  const CG = solveClasp(ken, 'Left', sl, 'Right', { tilt: 0.45, back: 0.09 });
  /* 12/04 3D：水鈴坐下時上身往後靠一點（0.25 弧度）、手撐在屁股後面一點（check.py 查腿以後：撐地的右前臂陷進大腿／裙子 45 個頂點，舊版就有；Q 版手短，只往外挪手會搆不到地）。2D 不變。
     3D: Shuiling leans back a little with her hands slightly behind the hips, so the short arms reach the snow without cutting the thigh. */
  const SIT3D = { fallK: 1.6 }, KSIT = solveSit(ken, { knee: 0 }), SSIT = solveSit(sl, { knee: 0, ...(flat ? {} : { out: 0.3, back: 0.1, lean: 0.25 }) });
  // 頭髮上的霜／雪：從頭頂往下打射線找到頭髮表面，黏在頭骨上 / frost and snow on the hair, anchored to the head bone
  function frostOn(ch, n, seed) { const list = [], rc = new THREE.Raycaster(), r = rng(seed); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.play('idle', 0); ch.root.updateMatrixWorld(true); const ms = []; ch.inner.traverse(m => { if (m.isSkinnedMesh) { m.skeleton.update(); m.computeBoundingBox(); m.computeBoundingSphere(); ms.push(m); } });
    for (let i = 0; i < n * 4 && list.length < n; i++) { const x = (r() - 0.5) * 1.15, z = (r() - 0.5) * 1.0; rc.set(v3(x, 6, z), v3(0, -1, 0)); const h = rc.intersectObjects(ms, false)[0]; if (!h || h.point.y < 1.5) continue; const s = 0.06 + r() * 0.07, m = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.6, s), new THREE.MeshStandardMaterial({ color: '#f3f9ff', emissive: '#bfe0ff', emissiveIntensity: 0.25, roughness: 1 })); m.position.copy(h.point); m.name = ch.name + '-frost'; m.userData.noCheck = true; scene.add(m); ch.bones.Head.attach(m); m.userData.s0 = m.scale.x; m.userData.k = r(); list.push(m); } return list; }
  const kFrost = frostOn(ken, 34, 3), sFrost = frostOn(sl, 34, 5);

  // ---------- 時間 / times ----------
  const GRAB0 = 5.35, GRAB = 6.0, OUT = 10.75, BUMP = 11.42, LOOK = 13.55, END = tl.dur;
  const KS = v3(LX - 0.95, 0, 0.7), SS = v3(LX + 0.85, 0, 0.75);
  const mouthOf = (id, t0, t) => { const m = man[id], tt = t - t0; return tt >= 0 && tt < m.dur ? mouthAt(m, tt, 'flat') : null; };
  let landed = false;
  function act(t) {
    landed = t >= OUT; const bk = blinkAt(t, 1), bs = blinkAt(t, 4);
    if (!flat) ken.armsOutK = landed ? 1 + (SIT3D.fallK - 1) * (1 - seg(t, BUMP + 0.4, BUMP + 0.7)) : 1;   /* 3D：掉下來還沒撐地時（腿已經往前伸）手臂多張開一點，前臂才不會陷進大腿；每格都設（單獨抽格和連續渲染一樣）/ every frame */
    tunnel(t, !landed); land.group.visible = landed; tHemi.visible = tKey.visible = tRim.visible = !landed;
    const cold = seg(t, COLD0 + 0.3, COLD1 + 0.3);
    flakes.visible = !landed && t > COLD0; if (flakes.visible) { const P = flakes.geometry.attributes.position; fBase.forEach(([x, y, z], i) => P.setXYZ(i, x, y, 18 - ((z + t * SPEED * 0.9) % 26))); P.needsUpdate = true; flakes.material.opacity = cold; }
    for (const [L, snowOn] of [[kFrost, 1], [sFrost, 1]]) for (const m of L) { const k = landed ? (t >= BUMP ? 1 : 0.9) : clamp01((cold - m.userData.k * 0.6) / 0.4); m.visible = k > 0.02; m.scale.setScalar(m.userData.s0 * Math.max(0.01, k)); }
    if (!landed) {
      const near = ease.io(seg(t, GRAB0 - 0.4, GRAB)), hx = lerp(1.25, 0.74, near), bob = Math.sin(t * 2.1) * 0.06, shiver = Math.sin(t * 40) * 0.012 * cold;
      /* 一開始兩人各自張開手飛；牽手之後一起上下 / apart at first, bobbing together once joined */
      const pitch = 52; const kb2 = bob + Math.sin(t * 1.7) * 0.08 * (1 - near), sb2 = bob - Math.sin(t * 1.5 + 1) * 0.08 * (1 - near);
      flyPose(ken, v3(-hx + shiver, -0.15 + kb2, -0.3), { pitch, roll: 0, ph: t * 5, t: 0.2 + t * 0.1 }); flyPose(sl, v3(hx + shiver, -0.15 + sb2 + lerp(0, 0.0, near), -0.3 + lerp(0.15, 0, near)), { pitch, roll: lerp(-4, 0, near), ph: t * 5 + 1.6, t: t * 0.4 + 0.8 });
      const g = ease.io(seg(t, GRAB0, GRAB - 0.15)), curl = ease.io(seg(t, GRAB - 0.2, GRAB + 0.1));
      if (g > 0) { const a = ken.bones.LeftArm.getWorldPosition(v3()), b = sl.bones.RightArm.getWorldPosition(v3()), C = a.add(b).multiplyScalar(0.5).add(v3(0, -0.1, 0.06)); claspArm(ken, 'Left', C, CG.a, g, curl); claspArm(sl, 'Right', C, CG.b, g, curl); }
      ken.lookAt(v3(ken.root.position.x * 0.6 - 0.2, 1.2, 9), 1, 20, 6, 25); sl.lookAt(v3(sl.root.position.x * 0.6 + 0.2, 1.2, 9), 1, 20, 6, 30);
      const m11 = mouthOf('L11', 5.6, t), freezing = t >= COLD0 + 0.6;
      kf.set({ eyes: freezing ? 'squint' : bk ? 'blink' : t < GRAB0 ? 'happy' : 'wide', mouth: freezing ? 'chatter' : t < GRAB0 ? 'open' : 'o', cold: freezing });
      sf.set({ eyes: freezing ? 'worried' : bs ? 'blink' : t < GRAB0 ? 'happy' : 'wide', mouth: m11 || (freezing ? 'chatter' : t < GRAB0 ? 'open' : 'o'), cold: freezing });
      scene.fog = null;
    } else {
      /* 掉下來（加速）→ 屁股著地 → 小小彈一下 → 坐穩 / accelerating fall, bottom first, a small bounce, then settled */
      const k = seg(t, OUT, BUMP), dt = t - BUMP, bounce = dt < 0 ? 0 : dt < 0.34 ? Math.sin(dt / 0.34 * Math.PI) * 0.16 : dt < 0.5 ? Math.sin((dt - 0.34) / 0.16 * Math.PI) * 0.03 : 0;
      const lift = dt < 0 ? 5.2 * (1 - k * k) : bounce, prop = ease.io(seg(t, BUMP + 0.4, BUMP + 0.7)), look = ease.io(seg(t, LOOK, LOOK + 0.5));
      for (const [ch, G, P, yaw, ph] of [[ken, KSIT, KS, 0.1, 0], [sl, SSIT, SS, -0.1, 0.4]]) { sitPose(ch, G, { x: P.x, z: P.z, yaw, lift, prop, knee: dt < 0 ? 0.12 * Math.sin(t * 20 + ph) : 0 });
        if (dt >= 0.5 && dt < 2.0) ch.lookAt(ch.facePoint(v3()).add(v3(Math.sin((t + ph) * 5) * 1.0, -0.25, 1.5)), 0.35, 20);
        if (look > 0) ch.lookAt(v3(SNOWMAN.x, 1.5 + Math.sin(t * 4.2 + ph * 3) * 0.3, SNOWMAN.z + 0.3 + Math.sin(t * 2.6 + ph) * 0.35), look, ch === ken ? 30 : 38, 10); }
      if (dt < 0.6) { for (const [ch, side, sx] of [[ken, 'Left', 1], [ken, 'Right', -1], [sl, 'Left', 1], [sl, 'Right', -1]]) void 0; }
      kf.set({ eyes: dt < 0 ? 'wide' : dt < 1.6 ? 'squint' : t < LOOK + 0.3 ? (bk ? 'blink' : 'open') : t < LOOK + 1.3 ? 'wide' : 'happy', mouth: dt < 0 ? 'open' : dt < 1.6 ? 'frown' : t < LOOK ? 'flat' : t < LOOK + 1.3 ? 'o' : 'open', cold: true });
      sf.set({ eyes: dt < 0 ? 'wide' : dt < 1.6 ? 'squint' : t < LOOK + 0.3 ? (bs ? 'blink' : 'open') : t < LOOK + 1.3 ? 'wide' : 'happy', mouth: dt < 0 ? 'open' : dt < 1.6 ? 'frown' : t < LOOK ? 'flat' : t < LOOK + 1.3 ? 'o' : 'open', cold: true });
      const kick = dt < 0 ? 0 : Math.exp(-dt * 2.6) * Math.sin(dt * 17); snowman.rotation.z = kick * 0.05; hat.rotation.z = (dt < 0 ? 0 : ease.out(seg(dt, 0, 0.18)) * 0.2) + kick * 0.16; hat.position.y = hat.userData.y0 + (dt < 0 ? 0 : Math.sin(seg(dt, 0, 0.3) * Math.PI) * 0.16);
      portal.scale.setScalar(Math.max(0.001, 1 - ease.io(seg(t, BUMP + 0.5, BUMP + 1.3)))); portal.visible = t < BUMP + 1.3;
      chunks.forEach((m, i) => { const who = i % 2 ? KS : SS, a = i * 2.399, sp = (who === SS && Math.cos(a) > 0.2) ? 0.5 : 0.9 + (i % 6) * 0.32, vy = 2.2 + (i % 5) * 0.5, r0 = 0.45; m.visible = dt >= 0; if (!m.visible) return;
        const tf = 2 * vy / 9.8, tt = Math.min(dt, tf), r = r0 + sp * tt; m.position.set(who.x + Math.cos(a) * r, 0.05 + Math.max(0, vy * tt - 4.9 * tt * tt), who.z + Math.sin(a) * r * 0.8); m.rotation.set(tt * 6, tt * 5 + i, 0); });   /* 落下後留在雪地上，變成坑邊的雪塊 / they stay where they fall */
      land.update(t); scene.fog = landFog;
    }
    kWear.update(true); sWear.update(true);
  }
  const landFog = new THREE.Fog(DUSK.fog, 22, 80); hat.userData.y0 = hat.position.y;

  // ---- 鏡頭 / camera ----
  const shots = [
    { t: 0, cam: (t) => [v3(2.7 - t * 0.1, 1.5, 4.1), v3(0.0, -0.1, -0.2)] },                              /* 側面：身體打橫飛 / side: bodies level, flying */
    { t: 1.45, cam: (t) => [v3(0.5, 1.3, -5.2 - (t - 1.45) * 0.2), v3(0.1, 0.1, 20)] },                       /* 背後：隧道很長 / behind: the tunnel is long */
    { t: 3.0, cam: (t) => [v3(-0.5 + (t - 3) * 0.3, 0.25, 5.6), v3(0, 0.3, 0)] },                            /* 正面：彩色 / front: colourful */
    { t: GRAB0 - 0.15, cam: (t) => [v3(0.15, 0.2, 4.4 - (t - 5.2) * 0.25), v3(0, 0.3, 0)] },                   /* Hold on tight */
    { t: 6.35, hand: true, cam: () => { const m = ken.bones.LeftHand.getWorldPosition(v3()).add(sl.bones.RightHand.getWorldPosition(v3())).multiplyScalar(0.5); return [m.clone().add(v3(0.0, 0.45, 1.75)), m]; } },
    { t: COLD0, cam: (t) => [v3(0.25 - (t - 7.7) * 0.06, 0.25, 4.5 - (t - 7.7) * 0.08), v3(0, 0.35, 0)] },       /* getting cold */
    { t: OUT, cam: (t) => [v3(LX + 0.7, 2.6, 12.6), v3(LX + 0.6, 3.4, 0)] },                                    /* 從天上掉下來 / falling from the sky */
    { t: BUMP - 0.2, cam: () => [v3(LX + 0.8, 1.9, 8.8), v3(LX + 0.7, 1.45, 0)] },                                /* 落地 / the bump */
    { t: BUMP + 0.85, cam: (t) => [v3(LX - 0.3, 1.35, 5.4 - (t - 12.3) * 0.12), v3(LX - 0.05, 0.75, 0.6)] },   /* 坐在雪裡 / sitting in the snow */
    { t: LOOK, cam: (t) => { const k = ease.io(seg(t, LOOK, LOOK + 0.9)); return [v3(LX + lerp(0.2, 0.9, k), 1.6, lerp(6.0, 7.2, k) - (t - LOOK) * 0.16), v3(LX + lerp(0.1, 0.95, k), lerp(1.0, 1.3, k), 0.3)]; } },   /* 轉頭：旁邊是雪人 / next to a snowman */
    { t: 16.2, cam: (t) => [v3(SNOWMAN.x - 0.5 + (t - 16.2) * 0.1, 1.55, 5.2), v3(SNOWMAN.x + 0.1, 1.3, 0)] },
  ];
  function frame(t) {
    let sh = shots[0]; for (const s of shots) if (t >= s.t) sh = s;
    act(t); const [p, l] = sh.cam(t); if (t >= BUMP && t < BUMP + 0.6) { const a = Math.exp(-(t - BUMP) * 7) * 0.16; p.y += Math.sin((t - BUMP) * 60) * a; l.y += Math.sin((t - BUMP) * 60) * a; }
    camera.position.copy(p); camera.lookAt(l); camera.fov = sh.hand ? 34 : t >= OUT ? 36 : 40; camera.updateProjectionMatrix(); sky.dome.position.copy(camera.position); scene.updateMatrixWorld(true);
  }
  const tunnelMark = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.6, 0.5), new THREE.MeshBasicMaterial({ visible: false })); tunnelMark.position.set(0, 0.3, -6); tunnelMark.name = 'sky-mark'; scene.add(tunnelMark);
  const smMark = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.35, 0.2), new THREE.MeshBasicMaterial({ visible: false })); smMark.position.copy(SNOWMAN).setY(1.17); smMark.name = 'sky-mark'; scene.add(smMark);
  const beatObj = (l) => l === 'a snowman' ? smMark : l === 'tunnel' ? tunnelMark : null;
  const faces = () => [ken, sl].filter(c => v3(0, 0, 1).applyQuaternion(c.bones.Head.getWorldQuaternion(new THREE.Quaternion())).lengthSq() > 0 && v3(0, 0, 1).applyAxisAngle(v3(0, 1, 0), c.root.rotation.y).dot(camera.position.clone().sub(c.root.position)) > 0).map(c => c.facePoint(v3()));
  const avoidObjs = (t) => t >= LOOK ? [snowman] : [];
  const noThrough = () => [['Ken–背上的背包', ken, kbagW, 0.02], ['水鈴–背上的背包', sl, sbagW, 0.02]];
  const gaps = (t) => [['Ken 背包離背', kWear.gap, 0.058], ['水鈴 背包離背', sWear.gap, 0.05],
    ...(t >= BUMP + 0.8 ? [['Ken 屁股離雪面', Math.max(0, Math.min(sitReport(ken).hips, sitReport(ken).thigh)), 0.02], ['水鈴 屁股離雪面', Math.max(0, Math.min(sitReport(sl).hips, sitReport(sl).thigh)), 0.02], ['Ken 手離雪面', Math.max(0, sitReport(ken).hand), 0.02], ['水鈴 手離雪面', Math.max(0, sitReport(sl).hand), 0.02]] : []),
    ...(t >= GRAB + 0.15 && t < OUT ? (() => { const r = handPair(ken, 'Left', sl, 'Right'); return [['兩手互穿（頂點數÷100）', r.n / 100, 0.04], ['兩手距離', r.gap, 0.02]]; })() : [])];
  const scr = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const word = (g, s, x, y, a, { fs = 76, fill = '#fff', stroke = '#1f2a5a', rot = 0 } = {}) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `bold ${fs}px "Comic Relief"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = fs * 0.18; g.strokeStyle = stroke; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  function thermometer(g, x, y, a, level) { if (a <= 0) return; g.save(); g.globalAlpha = a; const P = 10; g.fillStyle = '#1f2a5a'; g.fillRect(x - P, y - P, P * 5, P * 20); g.fillStyle = '#f4f8ff'; g.fillRect(x, y, P * 3, P * 16); g.fillStyle = level > 0.5 ? '#e23b3b' : '#3b8be2'; const hh = Math.round((2 + level * 11) * P); g.fillRect(x + P, y + P * 15 - hh, P, hh); g.fillRect(x - P * 0.5, y + P * 15, P * 4, P * 3); g.restore(); word(g, 'cold!', x + 15, y + P * 23, a * (1 - level * 0.9), { fs: 56, fill: '#9fd8ff' }); }
  const overlay = (g, t) => {
    if (!landed) windLines(g, t, { a: 0.3, speed: t < 1.45 ? 2200 : 900, dir: -1, n: t < 1.45 ? 16 : 6 });
    if (t >= 1.45 && t < 3.0) { const [x0, y0] = scr(v3(1.4, -1.6, 3)), [x1, y1] = scr(v3(0.1, -0.05, 70)); arrow2d(g, x0, y0, x1, y1, { a: seg(t, 1.5, 1.75) * (1 - seg(t, 2.8, 3.0)), label: null }); word(g, 'long', (x0 + x1) / 2 + 110, (y0 + y1) / 2 + 20, seg(t, 1.5, 1.75) * (1 - seg(t, 2.8, 3.0)), { fs: 80 }); }
    { const a = seg(t, 3.2, 3.5) * (1 - seg(t, 5.0, 5.2)); if (a > 0) { const s = 'colorful tunnel', hues = [...s].map((_, i) => `hsl(${(i * 24 + t * 120) % 360},95%,66%)`); g.save(); g.globalAlpha = a; g.font = 'bold 96px "Comic Relief"'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#1f1440'; g.textAlign = 'left'; let x = W / 2 - g.measureText(s).width / 2; g.strokeText(s, x, 170); [...s].forEach((c, i) => { g.fillStyle = hues[i]; g.fillText(c, x, 170); x += g.measureText(c).width; }); g.restore(); } }
    if (t >= 6.35 && t < COLD0) { const m = ken.bones.LeftHand.getWorldPosition(v3()).add(sl.bones.RightHand.getWorldPosition(v3())).multiplyScalar(0.5), [x, y] = scr(m), a = seg(t, 6.45, 6.7) * (1 - seg(t, COLD0 - 0.25, COLD0)), j = Math.sin(t * 9) * 10; arrow2d(g, x - 430 - j, y - 60, x - 230 - j, y - 40, { a }); arrow2d(g, x + 430 + j, y - 60, x + 230 + j, y - 40, { a }); word(g, 'tight!', x, y - 250, a, { fs: 90, fill: '#ffd24a' }); }
    if (t >= COLD0 && t < OUT) thermometer(g, 1700, 150, seg(t, COLD0 + 0.1, COLD0 + 0.4) * (1 - seg(t, OUT - 0.25, OUT)), 1 - ease.io(seg(t, COLD0 + 0.3, COLD1 + 0.2)));
    if (t >= BUMP && t < BUMP + 1.5) { const k = seg(t, BUMP, BUMP + 0.12), [x, y] = scr(v3(LX - 0.1, 2.9, 0.6)); word(g, 'Bump!', t < BUMP + 0.85 ? x : W / 2, t < BUMP + 0.85 ? y : 190, k * (1 - seg(t, BUMP + 1.2, BUMP + 1.5)), { fs: 110 + 40 * (1 - k), fill: '#ffd24a', stroke: '#7a2d12', rot: -0.06 }); }
    if (t >= LOOK + 0.6 && t < 16.2) { const a = seg(t, 14.2, 14.5) * (1 - seg(t, 15.9, 16.2)), [x0, y0] = scr(v3(SS.x + 0.1, 2.62, 0.5)), [x1] = scr(v3(SNOWMAN.x, 2.6, 0.2)); arrow2d(g, x0, y0, x1 - 10, y0, { a, label: 'next to' }); }
    const fl = Math.max(1 - seg(t, 0, 0.5), 0); if (fl > 0) { g.save(); g.globalAlpha = fl; g.fillStyle = '#7a2ad0'; g.fillRect(0, 0, W, H); g.restore(); }
  };
  const smIcon = iconOf(renderer, await loadProp('../tripo/glb/snowman.glb', 1.8), { yaw: 0.3, pitch: 0.08, dist: 1.6 });
  return { dur: tl.dur, frame, faces, beatObj, overlay, avoidObjs, noThrough, gaps, rigged: () => [ken, sl], cards: { 'a snowman': smIcon }, debug: () => ({ CG: { d: CG.d, curl: CG.curl, n: CG.n, gap: CG.gap } }) };
}
