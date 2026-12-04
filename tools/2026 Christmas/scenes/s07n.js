// 第 7 幕新版（12/02 分鏡，第 19–21 句）：又暗又冷的小木屋 → Ken 用長火柴點壁爐、房間變暖 → 水鈴站上小木凳把襪子掛到壁爐上
// Scene 7 (12/02 storyboard, lines 19–21): the dark cold cabin, Ken lights the fireplace, Shuiling hangs a stocking above it.
import * as THREE from 'three';
import { iconOf, ease, clamp01, arrow2d, W, H } from '../engine/kit.js';
import { loadProp } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand, bend } from '../engine/rig.js';
import { solveSideGrip, sideGrip, solveRodGrip, rodGrip } from '../engine/hold.js';
import { propHits } from '../engine/solid.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { solveKneel, kneelPose, lowest } from '../engine/kneel.js';
import { buildCabinRoom, makeFire, ROOM } from '../engine/cabinroom.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
export const FP = { x: -1.5, h: 2.0 };
// 壁爐、窗、木凳：第 8 幕也用 / shared with scene 8
export async function buildHearth(scene) {
  const fp = await loadProp('../tripo/glb/fireplace.glb', FP.h); fp.position.set(FP.x, 0, ROOM.z0 + 0.24 * FP.h); fp.name = 'fireplace'; scene.add(fp); let mesh; fp.traverse(o => { if (o.isMesh) mesh = o; }); scene.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), hit = (x, y) => { rc.set(v3(x, y, 2), v3(0, 0, -1)); const h = rc.intersectObject(mesh, false)[0]; return h ? h.point : null; };
  // 右邊的掛鉤：在壁爐檯前緣找最凸出的點 / the right-hand hook: the most protruding point along the mantel front
  let hook = v3(FP.x + 0.8, 1.66, -9); for (let x = FP.x + 0.5; x <= FP.x + 1.05; x += 0.02) for (let y = 1.5; y <= 1.78; y += 0.02) { const p = hit(x, y); if (p && p.z > hook.z) hook = p.clone(); }
  const log = hit(FP.x, 0.6) || v3(FP.x, 0.6, fp.position.z);   /* 木柴正面 / the front of the logs */
  const fire = makeFire(scene); fire.group.position.set(FP.x, 0.5, log.z - 0.12);
  // 窗（程式做）：窗框、玻璃、霜 / the window: frame, glass and frost
  const win = new THREE.Group(); win.position.set(2.7, 2.35, ROOM.z0 + 0.03); win.name = 'window'; scene.add(win); const wood = new THREE.MeshStandardMaterial({ color: '#a9743c', roughness: 0.9 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.56, 0.9) })); win.add(glass);
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ color: '#eef6ff', transparent: true, opacity: 0.8, depthWrite: false })); frost.position.z = 0.01; win.add(frost);
  for (const [w, h, x, y] of [[1.74, 0.14, 0, 0.8], [1.74, 0.14, 0, -0.8], [0.14, 1.74, 0.8, 0], [0.14, 1.74, -0.8, 0], [0.09, 1.5, 0, 0], [1.5, 0.09, 0, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), wood); b.position.set(x, y, 0.04); b.name = 'window'; win.add(b); }
  // 小木凳 / the step stool
  const ST = { x: hook.x, z: fp.position.z + 0.24 * FP.h + 0.36, top: 0.46, w: 0.74, d: 0.62 }, stool = new THREE.Group(); stool.position.set(ST.x, 0, ST.z); stool.name = 'stoolcap'; scene.add(stool);   /* 名字帶 cap：外框檢查略過，改用「腳離凳面」的頂點檢查 / skipped by the box check; the feet are checked by vertices instead */ const dark = new THREE.MeshStandardMaterial({ color: '#7a4f27', roughness: 0.9 });
  const sb = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; b.name = 'stoolcap'; stool.add(b); };
  sb(ST.w, 0.08, ST.d, 0, ST.top - 0.04, 0, wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) sb(0.1, ST.top - 0.08, 0.1, sx * (ST.w / 2 - 0.08), (ST.top - 0.08) / 2, sz * (ST.d / 2 - 0.08), dark);
  return { fp, mesh, hook, log, fire, frost, ST, stool };
}

export async function setup({ S, tl, flat = false }) {   /* flat＝2D 朗讀版（read2d.html）；12/04 起 3D 才有的修正都用它分開 / 2D reading version */
  const { scene, camera, renderer } = S; scene.background = new THREE.Color('#0d1226');
  const room = buildCabinRoom(scene), HE = await buildHearth(scene), { hook, log, ST } = HE;
  const KH = 2.2, SH = 2.55;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', KH, ['idle', 'walk']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', SH, ['idle', 'walk']);
  scene.add(ken.root, sl.root); const kf = addFace(ken, 'ken', KH), sf = addFace(sl, 'shuiling', SH);
  const kbagW = await closedBag(0.32, null, '#e8792a', '#24305e'), sbagW = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbagW.name = 'kbag-worn'; sbagW.name = 'sbag-worn';
  const kWear = wearBag(ken, kbagW, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbagW, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  // 長火柴 / the long match
  const ML = 0.95, match = new THREE.Group(); match.name = 'match'; scene.add(match); match.userData.size = v3(0.07, ML, 0.07);
  { const a = new THREE.Mesh(new THREE.BoxGeometry(0.07, ML - 0.07, 0.07, 3, 40, 3), new THREE.MeshStandardMaterial({ color: '#e2c79a', roughness: 0.9 })); a.position.y = -0.035; const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: '#d62f2f', roughness: 0.8 })); b.position.y = ML / 2 - 0.04; match.add(a, b); }
  const MATCHG = solveRodGrip(ken, 'Right', match, { stick: 0, hold: -0.32, hits: propHits }), spark = makeFire(scene, 4); spark.group.scale.setScalar(0.7);
  const sparkLight = new THREE.PointLight('#ffb060', 0, 6, 1.2); scene.add(sparkLight);   /* 火柴的光照亮 Ken 和木柴 / the match lights Ken and the logs */
  const sock = await loadProp('../tripo/glb/stocking.glb', 0.7, { center: true }); sock.name = 'stocking'; scene.add(sock);
  /* 襪子正面要朝房間：水鈴面向鏡頭時直接拿；面向壁爐時襪子相對她是反過來的，握法另外解一次 / held two ways: facing the camera, and reversed while she faces the fireplace */
  const pivot = new THREE.Group(); { const g = sock.children[0]; sock.add(pivot); pivot.add(g); } const caches = [{}, {}];
  const flip = (f) => { const k = f ? 1 : 0; if (sock.userData.cfg === k) return; if (sock.userData.cfg !== undefined) caches[sock.userData.cfg] = { s: sock.userData._solid, h: sock.userData._hash }; pivot.rotation.y = f ? Math.PI : 0; sock.userData._solid = caches[k].s; sock.userData._hash = caches[k].h; sock.userData.cfg = k; sock.updateMatrixWorld(true); };
  flip(false); const SOCKG = solveSideGrip(sl, sock, { wrap: false, splay: 30, y: 0.02, z: 0 }); flip(true); const SOCKG2 = solveSideGrip(sl, sock, { wrap: false, splay: 30, y: 0.02, z: 0 }); flip(false); const LOOP = v3(0.055 * 0.7, 0.3, 0);   /* 掛環中心相對襪子中心 / the loop centre relative to the stocking centre */
  const SOCK_T = sock.userData.size.z, HANG = v3(hook.x - LOOP.x, hook.y - LOOP.y - 0.02, hook.z + SOCK_T / 2 + 0.015);
  const puffs = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, roughness: 1, emissive: '#8fa8d8', emissiveIntensity: 0.5 })); m.name = 'sky-puff'; scene.add(m); return m; });

  // ---- 時間 / times ----
  const CUT_B = 1.75, CUT_C = 4.4, STRIKE = 5.45, LIT = 5.95, TOSS = 6.3, CUT_D = 6.85, CUT_E = 9.6, CUT_F = 11.0, PUSH0 = 11.3, HUNG = 12.2, LETGO = 12.35, CUT_G = 13.3, END = tl.dur;
  const up = v3(0, 1, 0), tA = v3(), tB = v3(), tC = v3();
  const vK = ken.strideSpeed('walk'), vS = sl.strideSpeed('walk'), dK = ken.clips.walk.duration, dS = sl.clips.walk.duration;
  const armsOut = (ch, w = 1) => { const f = v3(0, 0, 1).applyAxisAngle(up, ch.root.rotation.y); bend(ch, 'RightArm', f, -0.25 * w); bend(ch, 'LeftArm', f, 0.25 * w); };
  const walkTo = (ch, v, dur, from, to, t, tEnd, ph = 0) => { const L = from.distanceTo(to), T0 = tEnd - L / v, k = clamp01((t - T0) / (tEnd - T0)), w = ease.io(seg(t, tEnd - 0.2, tEnd + 0.3)); ch.root.position.lerpVectors(from, to, k); ch.root.rotation.set(0, Math.atan2(to.x - from.x, to.z - from.z), 0); ch.play('walk', ((Math.min(t, tEnd) - T0) + ph + 40 * dur) % dur, { mix: { name: 'idle', t: t + ph, w } }); armsOut(ch, 1 - w); };
  const chest = (ch, fwd, upY, out) => ch.bones.Spine2.getWorldPosition(out).add(tC.set(0, upY, fwd).applyAxisAngle(up, ch.root.rotation.y));
  const cold = (t, k) => {   /* 冷：Ken 搓手、水鈴對手呵氣、兩人發抖（同第 1 句）/ cold: rubbing hands, breathing on hands, shivering */
    const rub = Math.sin(t * 13) * 0.05; chest(ken, 0.52, -0.16, tA);
    armIK(ken, 'Right', tB.copy(tA).add(v3(-(ken.handSize.Right.pMax + 0.004), rub, 0)), v3(-0.6, -1, -0.2), k); armIK(ken, 'Left', tB.copy(tA).add(v3(ken.handSize.Left.pMax + 0.004, -rub, 0)), v3(0.6, -1, -0.2), k);
    orientHand(ken, 'Right', v3(0.55, 0.45, 0.7), v3(1, 0, 0), k); orientHand(ken, 'Left', v3(-0.55, 0.45, 0.7), v3(-1, 0, 0), k);
    sl.facePoint(tA).add(v3(0, -0.86, 0.42)); const br = Math.sin(t * 2.2) * 0.03;
    armIK(sl, 'Right', tB.copy(tA).add(v3(-0.1, br, 0)), v3(-0.5, -1, 0.1), k); armIK(sl, 'Left', tB.copy(tA).add(v3(0.1, br, 0)), v3(0.5, -1, 0.1), k); orientHand(sl, 'Right', v3(0.35, 0.9, 0.1), v3(0.2, 0, -1), k); orientHand(sl, 'Left', v3(-0.35, 0.9, 0.1), v3(-0.2, 0, -1), k);
    const sh = Math.sin(t * 38) * 0.012 * k; ken.bones.Spine2.rotation.z += sh; sl.bones.Spine2.rotation.z -= sh; };
  const warmHands = (ch, k, t, dir) => { for (const [s, sx] of [['Left', 1], ['Right', -1]]) { const sh = ch.bones[s + 'Arm'].getWorldPosition(tA), side = v3(dir.z, 0, -dir.x).multiplyScalar(-sx * 0.16); armIK(ch, s, tB.copy(sh).addScaledVector(dir, 0.36).add(side).add(v3(0, -0.12 + Math.sin(t * 2 + sx) * 0.015, 0)), v3(0, -1, 0).addScaledVector(side, 2), k); orientHand(ch, s, v3(0, 0.75, 0).addScaledVector(dir, 0.5), dir, k); } };   /* 掌心朝火 / palms to the fire */
  // ---- 點火的解：Ken 跪的位置、火柴前傾的角度，讓火柴頭剛好碰到木柴 / solve where Ken kneels so the match tip touches the logs ----
  const KNEEL = solveKneel(ken), KYAW = Math.PI, TIP = v3(0, ML / 2, 0), TARGET = v3(log.x - 0.05, log.y - 0.02, log.z + 0.035);
  const lightPose = (kz, kx, reach, pitch) => { kneelPose(ken, KNEEL, { x: kx, z: kz, ground: 0, yaw: KYAW, lean: 14, head: 10 }); const sh = ken.bones.RightArm.getWorldPosition(v3()), wrist = sh.add(v3(-0.06, lerp(-0.22, -0.26, reach), -lerp(0.16, 0.4, reach))); const p = rodGrip(ken, 'Right', MATCHG, wrist, 1, KYAW, pitch); match.position.copy(p); match.quaternion.setFromEuler(new THREE.Euler(pitch, KYAW, 0, 'YXZ')); match.updateMatrixWorld(true); return match.localToWorld(TIP.clone()); };
  let PITCH = 1.2, KZ = -1.9, KX = FP.x - 0.25; for (let i = 0; i < 4; i++) { let lo = 0.6, hi = 1.75; for (let j = 0; j < 12; j++) { const m = (lo + hi) / 2; if (lightPose(KZ, KX, 1, m).y > TARGET.y) lo = m; else hi = m; } PITCH = (lo + hi) / 2; const tip = lightPose(KZ, KX, 1, PITCH); KZ += TARGET.z - tip.z; KX += TARGET.x - tip.x; }
  let tipGap = 0, onStool = false;

  function act(t) {
    const bk = blinkAt(t, 1), bs = blinkAt(t, 4); let kE = 'open', kM = 'flat', sE = 'open', sM = 'flat', isCold = true; tipGap = 0; onStool = false;
    const fireK = ease.io(seg(t, LIT, LIT + 1.3)), warm = ease.io(seg(t, LIT + 0.3, 8.8)), doorK = ease.io(seg(t, 0.15, 0.9)) * (1 - ease.io(seg(t, 1.9, 2.7)));
    room.set({ warm, door: doorK, t, firePos: v3(FP.x, 0.9, log.z + 0.5) }); HE.fire.update(t, fireK); HE.frost.material.opacity = 0.8 * (1 - ease.io(seg(t, 7.2, 9.4)));
    match.visible = t >= CUT_C && t < CUT_D; spark.group.visible = false; sparkLight.intensity = 0; sock.visible = t >= CUT_E;
    if (t < CUT_B) {   /* 進門 / coming in */
      walkTo(ken, vK, dK, v3(7.4, 0, 0.55), v3(3.1, 0, 0.45), t, 1.45, 0); walkTo(sl, vS, dS, v3(8.3, 0, 0.75), v3(4.35, 0, 0.75), t, 1.6, dS / 2);
      for (const c of [ken, sl]) c.lookAt(v3(-2, 1.6, -1), 0.6, 30); kE = sE = 'wide'; kM = sM = 'o';
    } else if (t < CUT_C) {   /* 又暗又冷 / dark and cold */
      ken.root.position.set(0.2, 0, 0.4); sl.root.position.set(1.65, 0, 0.6); for (const [c, ph] of [[ken, 0], [sl, 0.7]]) { c.root.rotation.set(0, 0, 0); c.play('idle', t + ph); }
      cold(t, 1); const a = Math.sin(t * 1.9); ken.lookAt(ken.facePoint(tA).add(v3(-2.5 * a, 0.2, 3)), 0.8, 30); sl.lookAt(sl.facePoint(tA).add(v3(2.5 * a, 0.2, 3)), 0.8, 30);
      kE = 'squint'; kM = 'chatter'; sE = 'worried'; sM = 'o';
    } else if (t < CUT_D) {   /* 第 20 句：點火 / lighting the fire */
      sparkLight.intensity = 3.2 * (1 - warm); const reach = ease.io(seg(t, STRIKE - 0.75, STRIKE)), toss = ease.io(seg(t, TOSS, TOSS + 0.4)); const tip = lightPose(KZ, KX, reach, lerp(0.9, PITCH, reach));
      if (t >= STRIKE - 0.05 && t < TOSS) tipGap = tip.distanceTo(TARGET);
      spark.group.visible = t < TOSS + 0.25; spark.group.position.copy(match.localToWorld(TIP.clone())).add(v3(0, -0.02, 0)); spark.update(t, 0.5); sparkLight.position.copy(spark.group.position).add(v3(0.3, 0.35, 0.5)); sparkLight.intensity = 3.2 * (1 - warm);
      if (toss > 0) { const from = match.position.clone(), q0 = match.quaternion.clone(); kneelPose(ken, KNEEL, { x: KX, z: KZ, ground: 0, yaw: KYAW, lean: 14, head: 10 }); match.position.lerpVectors(from, v3(FP.x + 0.1, 0.62, log.z - 0.1), toss); match.position.y += Math.sin(toss * Math.PI) * 0.12; match.quaternion.copy(q0); match.visible = toss < 0.98; if (toss > 0.3) warmHands(ken, seg(toss, 0.3, 1), t, v3(0, 0, -1)); }   /* 火柴丟進火裡 / the match goes into the fire */
      ken.lookAt(TARGET, 0.6, 20); sl.root.position.set(FP.x - 1.75, 0, -2.3); sl.root.rotation.set(0, 2.2, 0); sl.play('idle', t + 0.7); cold(t, 0); sl.lookAt(TARGET, 0.9, 35);
      { sl.facePoint(tA).add(v3(0.2, -0.86, -0.3)); for (const [s, sx] of [['Right', -1], ['Left', 1]]) void s, sx; }
      kE = 'open'; kM = t < LIT ? 'flat' : 'o'; sE = t < LIT ? 'worried' : 'wide'; sM = 'o'; isCold = t < LIT + 0.4;
    } else if (t < CUT_E) {   /* 房間變暖：兩人伸手烤火 / warm again: hands to the fire */
      kneelPose(ken, KNEEL, { x: KX, z: KZ + 0.25, ground: 0, yaw: KYAW, lean: 4, head: 0 }); warmHands(ken, 1, t, v3(0, 0, -1)); ken.lookAt(v3(FP.x, 1.0, log.z), 0.5, 20);
      sl.root.position.set(FP.x - 1.75, 0, -2.3); sl.root.rotation.set(0, 2.2, 0); sl.play('idle', t + 0.7); warmHands(sl, 1, t, v3(Math.sin(2.2), 0, Math.cos(2.2))); sl.lookAt(v3(FP.x, 1.0, log.z), 0.8, 30);
      kE = sE = 'happy'; kM = sM = t > 7.6 ? 'open' : 'smile'; isCold = false;
    } else {   /* 第 21 句：掛襪子 / hanging the stocking */
      isCold = false; ken.root.position.set(FP.x - 2.2, 0, -1.9); ken.root.rotation.set(0, 2.0, 0); ken.play('idle', t); ken.lookAt(sock.position, 0.9, 35);
      if (t < CUT_F) { sl.root.position.set(FP.x + 1.6, 0, -1.5); sl.root.rotation.set(0, 0, 0); sl.play('idle', t + 0.7); flip(false); sock.rotation.set(0, 0, Math.sin(t * 3) * 0.04); sock.position.copy(chest(sl, 0.52, -0.06 + 0.05 * ease.io(seg(t, CUT_E, CUT_E + 0.5)), v3())); sock.updateMatrixWorld(true); sideGrip(sl, sock, SOCKG, 1); sl.lookAt(v3(FP.x + 1.6, 1.8, 6), 0.8, 20); sE = 'happy'; sM = 'open'; kE = 'happy'; kM = 'smile'; }
      else if (t < CUT_G) { onStool = true; const push = ease.io(seg(t, PUSH0, HUNG)), rel = ease.io(seg(t, LETGO, LETGO + 0.3)), back = ease.io(seg(t, LETGO + 0.3, LETGO + 0.7));
        sl.root.position.set(ST.x + 0.03, ST.top, HANG.z + 0.5 + 0.12 * (1 - push)); flip(true); sl.root.rotation.set(0, Math.PI, 0); sl.play('idle', (t - CUT_F) * 0.15);
        sock.rotation.set(0, Math.PI, 0); sock.position.copy(chest(sl, 0.52, -0.14, v3())).lerp(HANG, ease.io(seg(push, 0.5, 1))); sock.updateMatrixWorld(true);
        if (rel <= 0) sideGrip(sl, sock, SOCKG2, 1, { fit: 1 - ease.io(seg(push, 0.5, 1)) }); else if (back < 1) { const keep = sock.position.clone(); sock.position.y -= 0.25 * back; sock.position.z += 0.25 * back; sock.updateMatrixWorld(true); sideGrip(sl, sock, SOCKG2, 1 - back, { fit: 0, spread: (flat ? 0.14 : 0.42) * rel });   /* 3D：放手後兩手先往外張開到大腿外面，再放下來（不然手從身體前面落下來會穿過大腿和裙子）/ 3D: hands out past the thighs before they come down */ sock.position.copy(keep); }
        if (t >= HUNG) sock.position.copy(HANG); sl.lookAt(v3(hook.x, hook.y + 0.3, hook.z), 0.5, 14); sE = t < HUNG ? 'open' : 'happy'; sM = t < HUNG ? 'flat' : 'open'; kE = 'open'; kM = 'smile'; }
      else { sl.root.position.set(FP.x + 2.0, 0, -2.3); sl.root.rotation.set(0, -2.3, 0); sl.play('idle', t + 0.7); sl.lookAt(HANG, 0.9, 35); flip(false); const sw = Math.sin((t - CUT_G) * 2.4) * 0.07 * Math.exp(-(t - CUT_G) * 0.6); sock.rotation.set(0, 0, sw); const pv = HANG.clone().add(LOOP); sock.position.copy(pv).add(LOOP.clone().negate().applyAxisAngle(v3(0, 0, 1), sw)); kE = sE = 'happy'; kM = sM = 'open'; }
    }
    sock.updateMatrixWorld(true);
    puffs.forEach((m, i) => { const who = i % 2, ts = 1.9 + ((i / 2) | 0) * 0.5 + who * 0.22, age = t - ts; m.visible = t >= CUT_B && t < CUT_C && age >= 0 && age < 1.0; if (!m.visible) return; const f = (who ? sl : ken).facePoint(tA), side = who ? 1 : -1; m.position.set(f.x + side * (0.5 + age * 0.5), f.y - 0.38 + age * 0.3, f.z + 0.5); m.scale.setScalar(0.7 + age * 1.8); m.material.opacity = 0.55 * (1 - age); });
    kf.set({ eyes: kE === 'open' && bk ? 'blink' : kE, mouth: kM, cold: isCold }); sf.set({ eyes: sE === 'open' && bs ? 'blink' : sE, mouth: sM, cold: isCold });
    kWear.update(true); sWear.update(true);
  }

  // ---- 鏡頭 / camera ----
  const shots = [
    { t: 0, cam: (t) => [v3(-2.6 + t * 0.15, 1.8, 3.4), v3(5, 1.5, 0.6)] },                                         /* 門打開，雪光照進來 / the door opens, snow light comes in */
    { t: CUT_B, cam: (t) => [v3(0.5, 2.0, 8.6 - (t - CUT_B) * 0.12), v3(0.3, 1.6, -1.5)] },                         /* 又暗又冷 / dark and cold */
    { t: CUT_C, cam: (t) => [v3(FP.x + 2.3, 1.25, 0.1 - (t - CUT_C) * 0.08), v3(FP.x - 0.1, 0.75, -2.9)] },         /* 點火 / lighting */
    { t: CUT_D, cam: (t) => [v3(0.2, 1.9, 4.9 - (t - CUT_D) * 0.12), v3(-1.3, 1.25, -2.5)] },                           /* 變暖 / warm again */
    { t: CUT_E, cam: (t) => [v3(FP.x + 2.0, 1.5, 2.2 - (t - CUT_E) * 0.1), v3(FP.x + 1.6, 1.2, -1.5)] },            /* 襪子 / the stocking */
    { t: CUT_F, cam: (t) => [v3(FP.x + 4.6, 2.0, -1.6), v3(FP.x + 0.7, 1.55, -2.95)] },                              /* 掛上去 / hanging it */
    { t: CUT_G, cam: (t) => [v3(FP.x + 0.5, 1.5, -0.4 - (t - CUT_G) * 0.1), v3(FP.x + 0.4, 1.2, -3.3)] },           /* 掛在火的上方 / above the fire */
  ];
  function frame(t) {
    let sh = shots[0]; for (const s of shots) if (t >= s.t) sh = s;
    act(t); const [p, l] = sh.cam(t); camera.position.copy(p); camera.lookAt(l); camera.fov = 36; camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  }
  const beatObj = (l) => l === 'a stocking' ? sock : null;
  const faces = () => [ken, sl].filter(c => v3(0, 0, 1).applyAxisAngle(up, c.root.rotation.y).dot(camera.position.clone().sub(c.root.position)) > 0).map(c => c.facePoint(v3()));
  const avoidObjs = (t) => t >= CUT_E ? [sock] : [];
  const noThrough = (t) => [['Ken–背上的背包', ken, kbagW, 0.02], ['水鈴–背上的背包', sl, sbagW, 0.02], ['Ken–壁爐', ken, HE.fp, 0.01], ['水鈴–壁爐', sl, HE.fp, 0.01], ...(match.visible && t < TOSS ? [['Ken–火柴', ken, match, 0.005]] : []), ...(sock.visible && t < CUT_G ? [['水鈴–襪子', sl, sock, 0.01]] : [])];
  const gaps = (t) => [['Ken 背包離背', kWear.gap, t >= CUT_C && t < CUT_E ? 0.065 : 0.058], ['水鈴 背包離背', sWear.gap, 0.05], ...(t >= STRIKE && t < TOSS ? [['火柴頭離木柴', tipGap, 0.03]] : []), ...(onStool ? [['水鈴 腳離凳面', Math.abs(lowest(sl, /Foot|Toe/) - ST.top), 0.02]] : [])];
  const touch = (t) => [...(match.visible && t < TOSS ? [['Ken 右手碰到火柴', ken, 'Right', match]] : []), ...(sock.visible && t < HUNG + 0.02 ? [['水鈴右手碰到襪子', sl, 'Right', sock, 0.025], ['水鈴左手碰到襪子', sl, 'Left', sock, 0.025]] : [])];
  const propPairs = (t) => sock.visible ? [['襪子–壁爐', sock, HE.fp]] : [];
  const contacts = (t) => t >= HUNG ? [['襪子–掛鉤', sock, HE.fp, 0.03]] : [];
  const scr = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, q.z]; };
  const word = (g, s, x, y, a, { fs = 76, fill = '#fff', stroke: st = '#1f2a5a', rot = 0 } = {}) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `bold ${fs}px "Comic Relief"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = fs * 0.18; g.strokeStyle = st; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  function thermometer(g, x, y, a, level, label, col) { if (a <= 0) return; g.save(); g.globalAlpha = a; const P = 10; g.fillStyle = '#1f2a5a'; g.fillRect(x - P, y - P, P * 5, P * 20); g.fillStyle = '#f4f8ff'; g.fillRect(x, y, P * 3, P * 16); g.fillStyle = level > 0.5 ? '#e23b3b' : '#3b8be2'; const hh = Math.round((2 + level * 11) * P); g.fillRect(x + P, y + P * 15 - hh, P, hh); g.fillRect(x - P * 0.5, y + P * 15, P * 4, P * 3); g.restore(); word(g, label, x + 15, y + P * 23.5, a, { fs: 60, fill: col }); }
  const overlay = (g, t) => {
    word(g, 'dark', W * 0.3, 190, seg(t, 0.75, 1.0) * (1 - seg(t, CUT_B - 0.25, CUT_B)), { fs: 110, fill: '#8f9fd0', stroke: '#0a0e22' });
    thermometer(g, 1700, 150, seg(t, 2.3, 2.6) * (1 - seg(t, CUT_C - 0.3, CUT_C)), 0.05, 'cold!', '#9fd8ff');
    thermometer(g, 1700, 150, seg(t, 7.3, 7.6) * (1 - seg(t, CUT_E - 0.3, CUT_E)), ease.io(seg(t, 7.4, 9.0)), 'warm!', '#ffb347');
    if (t >= CUT_F && t < CUT_G) { const a = seg(t, 12.2, 12.45) * (1 - seg(t, CUT_G - 0.25, CUT_G)), [x, y] = scr(v3(hook.x, hook.y, hook.z)); arrow2d(g, x + 210, y - 230, x + 30, y - 30, { a, label: 'hang' }); }
    if (t >= CUT_G) { const a = seg(t, 13.5, 13.8) * (1 - seg(t, END - 0.5, END - 0.2)), [x0, y0] = scr(v3(FP.x - 0.5, 0.95, log.z + 0.1)), [, y1] = scr(v3(FP.x - 0.5, 1.5, hook.z));   /* 箭頭放在火的左半邊，不和右邊的 a stocking 標籤疊在一起 / left of the fire, clear of the stocking label */ arrow2d(g, x0, y0, x0, y1, { a }); word(g, 'above', x0 - 170, (y0 + y1) / 2 + 25, a, { fs: 84 }); }
  };
  const sockIcon = iconOf(renderer, await loadProp('../tripo/glb/stocking.glb', 1.4, { center: true }), { yaw: 0.25, pitch: 0.05, dist: 2.3 });
  return { dur: tl.dur, frame, faces, beatObj, overlay, avoidObjs, noThrough, gaps, touch, propPairs, contacts, rigged: () => [ken, sl], cards: { 'a stocking': sockIcon }, debug: () => ({ hook: hook.toArray(), log: log.toArray(), KZ, KX, PITCH, HANG: HANG.toArray(), ST }) };
}
