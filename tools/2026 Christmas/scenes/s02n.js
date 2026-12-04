// 第 2 幕新版（12/01 新分鏡，第 4–6 句）：教室裡裝背包 → 背上背包 → 跑出教室
// Scene 2 rebuilt from the 12/01 storyboard (lines 4–6): packing in the classroom, backpacks on, out of the door.
//
// 場面安排（因為 Q 版手臂只有約 0.5 格、頭高 1.3 格）：
// - 兩個背包並排放在兩人中間的墊子上（幾乎貼地，包口比手低一截；放在 0.25 格高的矮凳上時，手和背包的提把一直互相擦到）。背包不放正前方：Q 版角色胸口到下巴只有一點點空間，東西拿在胸前時背包會把它擋住。
// - 東西是「已經拿在手上」開始演（拿起來的過程用換鏡頭帶過），每一句只演那一個動詞：正面拿給鏡頭看 → 轉身到包口上方 → 放手落進去 → 近看包裡。
// - 拿法（踩坑規則 §23）：地圖＝兩手握左右邊、四指繞到正面；外套＝兩掌夾住兩側；拐杖糖＝單手握直桿、拇指朝上。
import * as THREE from 'three';
import { iconOf, ease, clamp01, arrow2d, mouthAt, W, H } from '../engine/kit.js';
import { loadProp, openBag } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand, curlFingers, splayThumb, palmPos, skinnedWorld } from '../engine/rig.js';
import { solveSideGrip, sideGrip, solveRodGrip, rodGrip } from '../engine/hold.js';
import { propHits } from '../engine/solid.js';
import { handPair } from '../engine/clasp.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { desk } from '../engine/props.js';
import { buildRoom } from './s02.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

export async function setup({ S, tl, man, flat = false }) {
  // 12/04 第 6 句 Ken 說話：嘴型跟配音（manifest 的音量包絡），沒有配音（2D 第二次播放）就用原本的表情 / Ken's line 6 mouth follows the voice envelope
  // 12/04 第 6 句 Ken 照配音動嘴：只在 2D 朗讀版（flat）；3D 版維持固定張開（老師採納建議 ③）/ 2D only; 3D keeps the fixed open mouth
  const c06 = tl.cues.find(c => c.id === 'L06'), mouth06 = (t) => { const m = flat && man && man.L06; if (!m || !c06) return null; const tt = t - c06.start; return tt >= 0 && tt < m.dur ? mouthAt(m, tt, 'flat') : null; };
  const { scene, camera, renderer } = S;
  scene.background = new THREE.Color('#dfe7ee');
  scene.add(new THREE.HemisphereLight('#fff6ea', '#a08a70', 1.75));
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.4); sun.position.set(-14, 9, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun);
  const fill = new THREE.DirectionalLight('#e6efff', 1.25); fill.position.set(4, 6, 9); scene.add(fill);
  buildRoom(scene);
  [[-1.3, -2.7], [1.5, -2.7], [-4.3, -2.7], [4.3, -2.7], [-4.6, 0.4]].forEach(([x, z]) => { const d = desk(); d.position.set(x, 0, z); scene.add(d); });

  const KH = 2.2, SH = 2.55, KX = -1.5, SX = 1.5, Z0 = -0.35, STEP = 0.22, LIFT = 0.06, BT = 0.06, BS = 1.15, BAG_H = 0.6 * 1.15, BAG_Z = 0.0, KBX = -0.41, SBX = 0.41;   /* 兩個背包靠在一起放中間，離兩人的手遠一點 / bags together in the middle, clear of the children's hands */
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', KH, ['idle', 'run']);
  const sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', SH, ['idle', 'run']);
  scene.add(ken.root, sl.root); const kf = addFace(ken, 'ken', KH), sf = addFace(sl, 'shuiling', SH);
  ken.root.position.set(KX, 0, Z0); sl.root.position.set(SX, 0, Z0); ken.play('idle', 0); sl.play('idle', 0);

  // 矮凳和背包 / low benches and the backpacks
  const wood = new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 0.9 });
  for (const x of [0]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.75, BT, 0.9), wood); b.position.set(x, BT / 2, BAG_Z); b.castShadow = true; b.receiveShadow = true; b.name = 'bench'; scene.add(b); }
  const mkBag = (tint, lid, trim) => openBag(BS, tint, lid, trim);
  const kbag = await mkBag(null, '#e8792a', '#24305e'), sbag = await mkBag('#8fe08a', '#5aa65a', '#2f5d3a'); kbag.position.set(KBX, BT, BAG_Z); sbag.position.set(SBX, BT, BAG_Z); kbag.name = 'kbag'; sbag.name = 'sbag'; scene.add(kbag, sbag);
  // 背在背上的背包（engine/wear.js：每格貼著背部皮膚，背帶沿著胸口和身側）/ worn bags, fitted to the skinned back every frame
  const kbagW = await closedBag(0.32, null, '#e8792a', '#24305e'), sbagW = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbagW.name = 'kbag-worn'; sbagW.name = 'sbag-worn';
  const kWear = wearBag(ken, kbagW, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbagW, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  /* 12/04 Ken 胸前的兩段背帶（wear.js 每條背帶 8 段，第 2 段＝胸口下半那段直的）：第 6 句拍背帶用 / Ken's lower chest strap segments, for the line-6 pats */
  const kStraps = scene.children.filter(o => o.name === 'strap' && o.material.color.getHexString() === 'f2c14e'), KCHEST = { Right: kStraps[1], Left: kStraps[9] };

  // 道具 / props
  const map = await loadProp('../tripo/glb/map.glb', 0.4, { center: true }); { const g = map.children[0]; g.scale.z *= 0.16; g.position.z *= 0.16; } map.name = 'map'; scene.add(map);
  const MAP_W = map.userData.size.x, MAP_T = map.userData.size.z * 0.16;
  const coat = await loadProp('../tripo/glb/coat.glb', 0.56, { center: true }); coat.name = 'coat'; scene.add(coat); const COAT_W = coat.userData.size.x;
  const cane = await loadProp('../tripo/glb/candycane.glb', 0.9, { center: true }); cane.name = 'candycane'; scene.add(cane);
  const MAPG = solveSideGrip(ken, map, { wrap: true, y: -0.02 }), COATG = solveSideGrip(ken, coat, { wrap: false, splay: 20, y: 0.0 });
  const CANE_XOFF = cane.userData.size.x * 0.3, CANE_R = cane.userData.size.x * 0.18;   /* 直桿在模型的右半邊（彎鉤朝左）/ the straight stick is on the model's right, the hook to the left */
  const CANEG = solveRodGrip(sl, 'Right', cane, { stick: CANE_XOFF, hold: -0.34, hits: propHits });
  /* 3D：東西離手以後手指馬上張開（不然地圖、外套已經進包了，兩手還半握在空中，看起來像拳頭）；只動手指 / 3D: open the fingers as soon as the item has left the hands */
  const sideFingers = (ch, G, gF) => { for (const side of ['Right', 'Left']) { for (const n in ch.bones) if (n.startsWith(side + 'Hand') && n !== side + 'Hand') ch.bones[n].quaternion.copy(ch.restLocal[n].q); ch.bones[side + 'Hand'].updateWorldMatrix(false, true); splayThumb(ch, side, G.opts.splay * gF); if (G.opts.wrap) curlFingers(ch, side, [0, G.opts.curl * gF, 0]); } };
  const caneFingers = (gF) => { for (const n in sl.bones) if (n.startsWith('RightHand') && n !== 'RightHand') sl.bones[n].quaternion.copy(sl.restLocal[n].q); sl.bones.RightHand.updateWorldMatrix(false, true); splayThumb(sl, 'Right', CANEG.splay * gF); curlFingers(sl, 'Right', CANEG.curl.map(a => a * gF)); };   /* 只彎手指（手臂不動）/ fingers only */

  // ---- 時間 / times ----
  const M_SIDE = 2.2, M_OVER = 2.3, M_DROP = 2.8, M_IN = 3.3, CUT1 = 3.6, C0 = 4.7, C_HUG0 = 4.9, C_HUG1 = 6.2, C_SIDE = 6.4, C_OVER = 6.9, C_IN = 7.5, CUT2 = 7.7, SL0 = 8.8, N_SIDE = 10.9, N_OVER = 11.4, N_DROP = 11.5, N_IN = 12.0, CUT3 = 12.3, WEAR = 13.5, PUMP0 = 14.0, PUMP1 = 15.6, PT0 = 15.7, RUN_S = 16.5, RUN_K = 16.7;
  const up = v3(0, 1, 0), tA = v3(), tB = v3(), tC = v3();
  const MAPZ = BAG_Z + 0.205, MAP_REST = v3(KBX, BT + BAG_H - 0.05, MAPZ), COAT_REST = v3(KBX, BT + BAG_H + 0.02, BAG_Z + 0.1), CANE_REST = v3(SBX, BT + 0.5, BAG_Z + 0.115),   /* 地圖在前、外套在後：外套從後面進來才不會穿過地圖 / map in front, coat behind it */ YK = 0.95, YS = -0.95;
  const arc = (from, to, k, h, out) => out.lerpVectors(from, to, k).add(tC.set(0, Math.sin(k * Math.PI) * h, 0));
  const chest = (ch, fwd, upY, out) => ch.bones.Spine2.getWorldPosition(out).add(tC.set(0, upY, fwd).applyAxisAngle(up, ch.root.rotation.y));
  const bagTop = (x) => v3(x, BT + BAG_H, BAG_Z);
  // 跑出教室的路線（走門洞正中間 z＝2）/ run paths through the middle of the doorway
  /* 12/04 3D：水鈴放完拐杖糖退回時多退 0.16（張開的手垂在身側會碰到旁邊的背包，下一鏡就是近看包口）；跑步從退後的位置出發。2D 不變。
     3D only: Shuiling steps back 0.12 further after the cane so her open hand clears the bag beside her; the run starts from there. */
  const MAP3D = { split: 0.55, lift: 0.4 }, SBACK = flat ? 0 : 0.16, CANE3D = { d0: 0.22, back: 0.08, down: 0.04, out: 0.16, bk1: 0.2, dn0: 0.08, split: 0.6, lift: 0.55, wx0: -0.2, wx1: -0.1, wy0: -0.17, wy1: -0.17, wz0: 0.44, wz1: 0.45 };   /* wz1：轉向背包時手多往前 6 公分，前臂才不會擦到糖桿 / reach 6 cm further so the forearm clears the stick */   /* 3D 拿糖與放糖（12/04 老師：手不高過肩膀）：wy＝手腕比肩膀低 17 公分（手背最高點和肩膀齊平，不再舉高）；wx0、wx1、wz1＝手在身體斜前方，手指才不會戳到旁邊的背包；
     放手＝手指在原地張開 → 手往後 8 公分、往外 16 公分斜斜離開糖桿（往下或直直往後會讓前臂撞進大腿或頭）→ 手臂回身側；糖在 d0 之後先往上抬到包口上方、平移過去，再直直落下。 / 3D cane hold and release */
  const pathS = [[SX + SBACK, Z0], [2.6, -0.2], [6.0, 2.0], [10.0, 2.0]], pathK = [[KX, Z0], [-0.9, -1.1], [1.9, -1.1], [3.2, -0.2], [6.0, 2.0], [10.0, 2.0]];
  const along = (P, d) => { for (let i = 0; i + 1 < P.length; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], L = Math.hypot(dx, dz); if (d <= L || i + 2 === P.length) { const k = Math.min(1, d / L); return [P[i][0] + dx * k, P[i][1] + dz * k, Math.atan2(dx, dz)]; } d -= L; } };
  const RS = 1.45, vK = ken.strideSpeed('run') * RS, vS = sl.strideSpeed('run') * RS, durK = ken.clips.run.duration, durS = sl.clips.run.duration;
  const runner = (ch, P, t0, v, dur, t) => { const tt = Math.max(0, t - t0), d = v * (tt < 0.5 ? tt * tt : tt - 0.25), [x, z, yaw] = along(P, d), k = ease.io(seg(t, t0, t0 + 0.35));
    ch.root.position.set(x, 0, z); ch.root.rotation.y = lerp(0, yaw, k); ch.play('idle', t); const keep = ARMS.map(n => ch.bones[n].quaternion.clone());
    ch.play('idle', t, { mix: { name: 'run', t: (tt * RS) % dur, w: k } }); ARMS.forEach((n, i) => ch.bones[n].quaternion.slerp(keep[i], 0.6 * k)); ch.inner.updateWorldMatrix(true, true); };
  const ARMS = ['LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
  const fist = (ch, side, k) => curlFingers(ch, side, [70 * k, 80 * k, 40 * k]);
  // ---- 12/04 第 6 句 3D 版（老師：不要握拳；只在 film.html，2D 朗讀版 flat 走原本的程式、畫面不變）----
  // ready＝兩手張開、掌心朝胸口，平拍胸前的背帶兩下（README〈第 6 句〉姿勢檢查點；Q 版手指短，握住背帶會像拳頭，所以用拍的）；
  // Let's go＝靠門那側（左手）往前往外指，手在肩膀高度、手掌張開、四指併攏、掌心朝下；兩人的腳都不離開地面（下一鏡才跑）。
  // 手的位置每格用頂點算：手掌先擺到背帶前，再沿著胸口法線推到最近的頂點剛好碰到背帶（留 2 毫米），不靠估計的手掌厚度（§23.18）。
  // Line 6 in 3D only: two flat-handed pats on the chest straps, then an open-handed point toward the door; feet stay on the floor.
  const PAT = { a: 0.95, dy: -0.085, dx: -0.04, clear: 0.002, out: 0.075 };   /* 12/04 程式搜尋：指尖低於肩膀 2.7 公分、離下巴 8.8 公分、兩手相隔 1.9 公分、0 穿透 */   /* a＝手指從「朝上」往內轉幾弧度；dy、dx＝掌心相對背帶中心（往上、往內）；out＝兩拍之間手離開多遠 */
  const PATS = [14.62, 15.02], PAT_IN = 14.05, PAT_OFF = 15.3;
  const hvIdx = (ch, side) => ((ch._hvi ||= {})[side] ||= (() => { const L = []; ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, nb = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, ''));
    for (let i = 0; i < o.geometry.attributes.position.count; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } if (nb[bi].startsWith(side + 'Hand')) L.push([o, i]); } }); return L; })());
  const _inv = new THREE.Matrix4(), _hv = v3();
  /* 手離背帶多遠（沿胸口法線，公尺）：手掌在背帶上方的頂點量到背帶正面，其他頂點量到皮膚（背帶貼在皮膚外 1.2 公分、厚 2.2 公分）/ hand-to-strap distance along the chest normal */
  const strapGap = (ch, side, seg) => { seg.updateMatrixWorld(true); _inv.copy(seg.matrixWorld).invert(); const hx = 0.5, hy = 0.0275 + 0.004; let m = 1e9;
    for (const [o, i] of hvIdx(ch, side)) { skinnedWorld(o, i, _hv).applyMatrix4(_inv); const on = Math.abs(_hv.x) <= hx && Math.abs(_hv.y) <= hy; m = Math.min(m, on ? _hv.z - 0.011 : _hv.z + 0.012); } return m; };
  const awayK = (t) => { if (t >= PATS[1]) return 0; let k = 1; for (const p of PATS) k = Math.min(k, ease.io(clamp01(Math.abs(t - p) / 0.17))); return k; };
  function patChest(ch, t) {
    const g = ease.io(seg(t, PAT_IN, PAT_IN + 0.4)) * (1 - ease.io(seg(t, PAT_OFF, PAT_OFF + 0.32))); if (g <= 0) return 0;
    kWear.update(true);   /* 背帶照這一格的身體先擺好 / fit the straps to this frame's body first */
    const yaw = ch.root.rotation.y, L = v3(Math.cos(yaw), 0, -Math.sin(yaw)), lift = PAT.out * awayK(t), sol = [];
    for (const [side, sx] of [['Right', -1], ['Left', 1]]) {   /* 先解兩隻手的目標（兩條手臂互不影響），最後一起擺 / solve both targets first, pose once */
      const s = KCHEST[side]; s.updateMatrixWorld(true); const X = v3(1, 0, 0).applyQuaternion(s.quaternion), Z = v3(0, 0, 1).applyQuaternion(s.quaternion); if (X.y > 0) X.negate();
      const upD = X.clone().negate(), inw = L.clone().multiplyScalar(-sx); inw.addScaledVector(Z, -inw.dot(Z)).normalize();
      const f = upD.clone().multiplyScalar(Math.cos(PAT.a)).addScaledVector(inw, Math.sin(PAT.a)).normalize(), n = Z.clone().negate();
      const C = s.position.clone().addScaledVector(upD, PAT.dy).addScaledVector(inw, PAT.dx), pole = v3(sx * 0.6, -1, -0.15).applyAxisAngle(up, yaw);   /* 手肘往外往下 / elbows out and down */
      const w = C.clone().addScaledVector(Z, 0.1).addScaledVector(f, -0.1);
      for (let it = 0; it < 3; it++) {   /* 掌心對到背帶中心 → 沿法線推到剛好碰到 / align the palm centre, then push in until it just touches */
        armIK(ch, side, w, pole, 1); orientHand(ch, side, f, n, 1); const d = C.clone().sub(palmPos(ch, side, v3())); d.addScaledVector(Z, -d.dot(Z)); w.add(d);
        armIK(ch, side, w, pole, 1); orientHand(ch, side, f, n, 1); w.addScaledVector(Z, -(strapGap(ch, side, s) - PAT.clear)); }
      sol.push([side, w.addScaledVector(Z, lift), pole, f, n]);
    }
    ch.play('idle', t); for (const [side, w, pole, f, n] of sol) { armIK(ch, side, w, pole, g); orientHand(ch, side, f, n, g); }
    return g;
  }

  function act(t) {
    // ================= Ken =================
    if (t < RUN_K) { ken.root.position.set(KX, 0, Z0); ken.root.rotation.y = 0; ken.play('idle', t); } else runner(ken, pathK, RUN_K, vK, durK, t);
    /* 轉向背包時跨一小步靠近（腳離地一下），放完退回 / a small step toward the bag while turning, and back afterwards */
    const stepTo = (ch, x0, sx, k) => { ch.root.position.x = x0 + sx * STEP * k; ch.root.position.y = Math.sin(k * Math.PI) * 0.05; };
    map.visible = t < CUT2 + 0.01 || (t >= CUT2 && t < SL0); coat.visible = t >= C0 && t < SL0;
    if (t < CUT1) {   /* 第 4 句前半：地圖——正面拿給鏡頭看 → 轉向背包 → 放手落進去 / the map: show it, turn to the bag, let it drop in */
      const turn = ease.io(seg(t, M_SIDE, M_OVER + 0.25)), drop = ease.io(seg(t, M_DROP, M_IN)), g = 1 - seg(t, M_IN - 0.05, CUT1 - 0.02);   /* 東西先離手，手才放開 / the item leaves first, then the hands open */
      /* 退回：先退一步離開背包，再轉回正面 / going back: step away from the bag first, then turn */
      ken.root.rotation.y = YK * turn * (1 - ease.io(seg(t, M_IN + 0.1, CUT1))); stepTo(ken, KX, 1, turn * (1 - ease.io(seg(t, M_IN - 0.05, M_IN + 0.13)))); ken.play('idle', t);
      const hold = chest(ken, 0.52, -0.1 + LIFT * turn, v3());
      map.rotation.set(-0.2 * (1 - turn), ken.root.rotation.y, 0); map.scale.setScalar(1);
      const spr = 0.1 * ease.io(seg(t, M_DROP - 0.14, M_DROP + 0.02)), mr = map.rotation.clone();
      map.position.copy(hold); map.updateMatrixWorld(true); sideGrip(ken, map, MAPG, 1);
      if (spr > 0) {   /* 放手：兩手先往外張開，地圖再從握著的位置落進包裡（每一格都重新算）/ hands open outward, then the map drops; recomputed every frame */
        const from = map.position.clone(); ken.play('idle', t); map.position.copy(hold); map.rotation.copy(mr); map.updateMatrixWorld(true);
        if (g > 0) { sideGrip(ken, map, MAPG, g, { fit: 0, spread: spr }); const gF = flat ? 1 : 1 - seg(t, M_DROP + 0.02, M_DROP + 0.16); if (gF < g) sideFingers(ken, MAPG, gF); } if (flat) { arc(from, MAP_REST, drop, 0.42, map.position); map.rotation.y = YK * (1 - drop); }
        else { const k1 = Math.min(1, drop / MAP3D.split), k2 = Math.max(0, (drop - MAP3D.split) / (1 - MAP3D.split)), P1 = tB.set(MAP_REST.x, Math.max(from.y, MAP_REST.y + MAP3D.lift), MAP_REST.z);   /* 3D：斜著拋會擦到包口（88 個頂點）→ 先平移到包口正上方、轉正，再直直落下 / 3D: over the opening, then straight down */
          if (k2 <= 0) map.position.lerpVectors(from, P1, k1).add(tC.set(0, Math.sin(k1 * Math.PI) * 0.06, 0)); else map.position.lerpVectors(P1, MAP_REST, k2 * k2); map.rotation.y = YK * (1 - k1); }
        map.updateMatrixWorld(true); }
      ken.lookAt(map.position, 0.8, 35);
      kf.set({ eyes: blinkAt(t, 1) ? 'blink' : turn > 0.2 ? 'open' : 'happy', mouth: drop > 0 ? 'o' : 'smile' });
    } else if (t < C0) { map.position.copy(MAP_REST); map.rotation.set(0, 0, 0); map.scale.setScalar(1); kf.set({ eyes: 'open', mouth: 'smile' }); }
    else if (t < SL0) {   /* 第 4 句後半：外套——抱一下（暖）→ 轉向背包 → 放手塞進去 / the coat: a warm hug, turn, let it drop in */
      map.position.copy(MAP_REST); map.rotation.set(0, 0, 0); map.scale.setScalar(1);
      const hug = ease.io(seg(t, C_HUG0, C_HUG0 + 0.4)) * (1 - ease.io(seg(t, C_HUG1, C_HUG1 + 0.3))), turn = ease.io(seg(t, C_SIDE, C_OVER)), stuff = ease.io(seg(t, C_OVER + 0.05, C_IN)), g = 1 - seg(t, C_IN - 0.05, CUT2 - 0.02);
      ken.root.rotation.y = YK * turn * (1 - ease.io(seg(t, C_IN + 0.06, CUT2))); stepTo(ken, KX, 1, turn * (1 - ease.io(seg(t, C_IN - 0.08, C_IN + 0.08)))); ken.play('idle', t);
      const hold = chest(ken, 0.5, -0.2 + hug * 0.05 + (LIFT + 0.06) * turn, v3());
      coat.rotation.set(-0.1 * (1 - turn), ken.root.rotation.y, Math.sin(t * 5) * 0.05 * hug); 
      const spr = 0.09 * ease.io(seg(t, C_OVER - 0.1, C_OVER + 0.07)), cr = coat.rotation.clone(); coat.scale.setScalar(1);
      coat.position.copy(hold); coat.updateMatrixWorld(true); sideGrip(ken, coat, COATG, 1);
      if (spr > 0) { const from = coat.position.clone(); ken.play('idle', t); coat.position.copy(hold); coat.rotation.copy(cr); coat.updateMatrixWorld(true);
        if (g > 0) { sideGrip(ken, coat, COATG, g, { fit: 0, spread: spr }); const gF = flat ? 1 : 1 - seg(t, C_OVER + 0.07, C_OVER + 0.21); if (gF < g) sideFingers(ken, COATG, gF); } arc(from, COAT_REST, stuff, 0.55, coat.position); coat.rotation.y = YK * (1 - stuff); coat.scale.setScalar(lerp(1, 0.7, ease.io(seg(stuff, 0.2, 0.7)))); coat.updateMatrixWorld(true); }
      ken.lookAt(coat.position, 0.7, 32);
      kf.set({ eyes: hug > 0.3 ? 'happy' : blinkAt(t, 1) ? 'blink' : 'open', mouth: hug > 0.3 ? 'open' : stuff > 0 ? 'o' : 'smile' });
    } else if (t < RUN_K) {
      const pumpE = seg(t, PUMP0, PUMP0 + 0.25) * (1 - seg(t, PUMP1, PUMP1 + 0.3)), pump = flat ? pumpE : 0;   /* 3D：不握拳上下、不跳（腳不離地），改拍背帶 / 3D: no fist pump or hop, pat the straps instead */
      if (!flat) patChest(ken, t);
      if (pump > 0) { const b = Math.abs(Math.sin((t - PUMP0) * 6.5)) * 0.07; ken.root.position.y = b * 0.6;   /* ready：兩手握拳在胸前上下 / fists pumping at the chest */
        for (const [side, sx] of [['Right', -1], ['Left', 1]]) { chest(ken, 0.4, -0.12 + b, tA).add(tB.set(sx * 0.3, 0, 0)); armIK(ken, side, tA, v3(sx * 0.35, -1, -0.2), pump); orientHand(ken, side, v3(0, 0.6, 0.8), v3(-sx, 0, 0), pump); fist(ken, side, pump); } }
      const pt = ease.io(seg(t, PT0, PT0 + 0.35)) * (1 - seg(t, RUN_K - 0.15, RUN_K + 0.1));
      if (pt > 0) { const sh = ken.bones.LeftArm.getWorldPosition(tA), dir = tB.set(0.8, flat ? 0.14 : 0.0, 0.58).normalize(), aL = 0.5;   /* Let's go：往門的方向指（往外往前，不抬高；3D 手在肩膀高度）/ pointing toward the door */
        armIK(ken, 'Left', tC.copy(sh).addScaledVector(dir, aL), v3(0.3, -1, -0.2), pt); orientHand(ken, 'Left', dir, v3(0, -1, 0), pt); ken.lookAt(tA.set(7, 1.6, 2), pt * 0.8, 26); }
      kf.set({ eyes: blinkAt(t, 1) ? 'blink' : pumpE > 0.4 ? 'happy' : 'open', mouth: mouth06(t) || (t >= PUMP0 - 0.1 ? 'open' : 'smile') });
    } else kf.set({ eyes: 'happy', mouth: 'open' });

    // ================= 水鈴 / Shuiling =================
    const sBack = SBACK * ease.io(seg(t, N_IN, CUT3));
    if (t < RUN_S) { sl.root.position.set(SX + sBack, 0, Z0); sl.root.rotation.y = 0; sl.play('idle', t + 0.8); } else runner(sl, pathS, RUN_S, vS, durS, t);
    cane.visible = t < WEAR;
    if (t < CUT3) {   /* 第 5 句：拐杖糖——握在身體右側給鏡頭看 → 轉向背包 → 放手落進去，彎鉤露在外面 / the candy cane */
      const turn = ease.io(seg(t, N_SIDE - 0.4, N_OVER)), drop = ease.io(seg(t, N_DROP + (flat ? 0.12 : CANE3D.d0), N_IN)), g = 1 - seg(t, N_DROP, N_DROP + 0.14);   /* 手先張開離開，糖才往下落（彎鉤不會從拳頭裡穿過）/ the hand opens and leaves first, then the cane drops */
      /* 3D（手是張開的靜止手形）：① 手指在原地打開（0.08 秒）→ ② 手掌往後退開 8 公分（離開糖桿）→ ③ 手臂才回到身側；糖在 ② 之後才落。
         手指一邊伸直一邊被手臂拖走會掃過糖桿（大拇指 78 個頂點）。2D 照舊一起放。
         3D: open the fingers in place, back the palm off the stick, then let the arm go; the cane falls after the hand is clear. */
      const gF = flat ? g : 1 - seg(t, N_DROP, N_DROP + 0.08), bk = flat ? 0 : ease.io(seg(t, N_DROP + 0.08, N_DROP + CANE3D.bk1)), dn = flat ? 0 : ease.io(seg(t, N_DROP + CANE3D.dn0, N_DROP + 0.23)), gA = flat ? g : 1 - seg(t, N_DROP + 0.23, N_DROP + 0.37);
      const near = turn * (1 - ease.io(seg(t, N_IN, CUT3))); sl.root.rotation.y = YS * near; stepTo(sl, SX + sBack, -1, near); sl.play('idle', t + 0.8);
      const shR = sl.bones.RightArm.getWorldPosition(v3()), wrist = shR.add(tA.set(lerp(flat ? -0.36 : CANE3D.wx0, flat ? -0.1 : CANE3D.wx1, turn), lerp(flat ? -0.04 : CANE3D.wy0, flat ? 0.11 : CANE3D.wy1, ease.io(seg(t, N_SIDE - 0.85, N_SIDE - 0.45)))   /* 先把糖舉高，再轉向背包（手才不會低低地掃過背包）/ lift first, then turn, so the hand never sweeps low across the bag */, lerp(flat ? 0.36 : CANE3D.wz0, flat ? 0.44 : CANE3D.wz1, turn)).applyAxisAngle(up, sl.root.rotation.y));
      const yaw = sl.root.rotation.y, from = rodGrip(sl, 'Right', CANEG, wrist, 1, yaw).clone(); cane.rotation.set(0, yaw, 0); cane.position.copy(from);
      if (drop > 0 || gF < 1) { sl.play('idle', t + 0.8); if (gA > 0) { rodGrip(sl, 'Right', CANEG, bk > 0 ? wrist.clone().add(tC.set(-CANE3D.out * dn, -CANE3D.down * dn, -CANE3D.back * bk).applyAxisAngle(up, yaw)) : wrist, gA, yaw); if (gF < gA) caneFingers(gF); } if (flat) { arc(from, CANE_REST, drop, 0.35, cane.position); cane.rotation.y = YS * (1 - drop); }
        else { const k1 = Math.min(1, drop / CANE3D.split), k2 = Math.max(0, (drop - CANE3D.split) / (1 - CANE3D.split)), P1 = tB.set(CANE_REST.x, Math.max(from.y, CANE_REST.y + CANE3D.lift), CANE_REST.z);   /* 斜著拋進去會擦到包口：先平移到包口正上方、轉正，再直直落下 / straight down through the opening */
          const ku = ease.io(seg(k1, 0, 0.45)), ko = ease.io(seg(k1, 0.35, 1));   /* 先往上抬到包口上方的高度，再平移過去（糖底才不會擦到包口邊）/ up first, then across */
          if (k2 <= 0) cane.position.set(lerp(from.x, P1.x, ko), lerp(from.y, P1.y, ku), lerp(from.z, P1.z, ko)); else cane.position.lerpVectors(P1, CANE_REST, k2 * k2); cane.rotation.y = YS * (1 - ko); } }
      cane.updateMatrixWorld(true);
      sl.lookAt(cane.position.clone().add(v3(0, 0.15, 0)), t >= SL0 ? 0.75 : 0.3, 35);
      sf.set({ eyes: blinkAt(t, 4) ? 'blink' : t >= SL0 && turn < 0.2 ? 'happy' : 'open', mouth: t >= SL0 ? (drop > 0 ? 'o' : 'open') : 'smile' });
    } else if (t < RUN_S) {
      cane.position.copy(CANE_REST); cane.rotation.set(0, 0, 0);
      const pumpE = seg(t, PUMP0 + 0.1, PUMP0 + 0.35) * (1 - seg(t, PUMP1, PUMP1 + 0.3)), pump = flat ? pumpE : 0;   /* 3D：水鈴兩手張開放在裙子旁、只點頭 / 3D: open hands by the skirt, just a nod */
      if (!flat) { const nod = Math.sin(seg(t, 14.95, 15.5) * Math.PI); if (nod > 0) sl.lookAt(sl.facePoint(v3()).add(v3(-0.3, -0.9, 1.2)), nod, 20, 6); }
      if (pump > 0) { const b = Math.abs(Math.sin((t - PUMP0 - 0.1) * 6.5)) * 0.07; sl.root.position.y = b * 0.6;
        for (const [side, sx] of [['Right', -1], ['Left', 1]]) { chest(sl, 0.42, -0.2 + b, tA).add(tB.set(sx * 0.32, 0, 0)); armIK(sl, side, tA, v3(sx * 0.35, -1, -0.2), pump); orientHand(sl, side, v3(0, 0.6, 0.8), v3(-sx, 0, 0), pump); fist(sl, side, pump); } }
      if (t >= PT0 + 0.2) sl.lookAt(tA.set(7, 1.6, 2), seg(t, PT0 + 0.2, PT0 + 0.5) * 0.8, 40);
      sf.set({ eyes: blinkAt(t, 4) ? 'blink' : pumpE > 0.4 ? 'happy' : 'open', mouth: t >= PUMP0 ? 'open' : 'smile' });
    } else sf.set({ eyes: 'happy', mouth: 'open' });

    // 背包：13.5 秒起背在背上（裝好到背上的過程用換鏡頭帶過）/ from 13.5 s the bags are worn; putting them on is covered by the cut
    const worn = t >= WEAR; kbag.visible = sbag.visible = !worn; kWear.update(worn); sWear.update(worn);
    if (worn) { map.visible = coat.visible = cane.visible = false; }
    if (t >= CUT2 && t < SL0) { coat.position.copy(COAT_REST); coat.rotation.set(0, 0, 0); coat.scale.setScalar(0.7); }
    if (t >= SL0 && !worn) { map.visible = coat.visible = true; map.position.copy(MAP_REST); map.rotation.set(0, 0, 0); map.scale.setScalar(1); coat.position.copy(COAT_REST); coat.rotation.set(0, 0, 0); coat.scale.setScalar(0.7); }
  }

  // ---- 鏡頭 / camera ----
  const med = (sx) => (t) => [v3(sx * 0.95, 2.3, 4.3), v3(sx * 0.92, 1.02, -0.1)];                            /* 人和他旁邊的背包 / the child and the bag beside them */
  const peek = (x) => (t) => [v3(x + 0.35, 2.2, 1.9), v3(x, BT + BAG_H - 0.12, BAG_Z)];                        /* 近看包口 / a close look into the bag */
  const shots = [
    { t: 0, cam: (t) => [v3(0.1, 2.8, 6.4 - t * 0.5), v3(0, 1.1, -0.2)] },
    { t: 0.9, cam: med(-1) }, { t: CUT1, cam: peek(KBX) }, { t: C0, cam: med(-1) }, { t: CUT2, cam: peek(KBX) },
    { t: SL0, cam: med(1) }, { t: CUT3, cam: peek(SBX) },
    { t: WEAR, cam: (t) => [v3(0.1, 2.3, 5.4 - (t - WEAR) * 0.05), v3(0, 1.25, -0.3)] },
    /* 從斜後方跟著跑向門口：背上的背包和門都在畫面裡 / three-quarter from behind: worn bags and the door both in frame */
{ t: RUN_S - 0.1, cam: (t) => { const k = ease.io(seg(t, RUN_S + 0.2, 20.0)); return [v3(-1.2 + k * 1.6, 2.4, 6.6 - k * 1.4), v3(1.6 + k * 3.2, 1.0, 0.1 + k * 1.2)]; } },
  ];
  function frame(t) {
    let sh = shots[0]; for (const s of shots) if (t >= s.t) sh = s;
    act(t);
    const [p, l] = sh.cam(t); camera.position.copy(p); camera.lookAt(l); camera.fov = 36; camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  }
  const beatObj = (label) => label === 'a map' ? map : label === 'a warm coat' ? coat : label === 'a candy cane' ? cane : label === 'backpack' ? sbag : null;
  const faces = () => [ken.facePoint(v3()), sl.facePoint(v3())];
  const avoidObjs = (t) => t < CUT2 ? [map, coat].filter(o => o.visible) : t < WEAR ? [cane] : [];
  const slHold = (t) => t < CUT3 ? [['水鈴–拐杖糖', sl, cane, 0.008], ['水鈴–背包', sl, sbag, 0.01]] : [];
  /* 12/04：放完以後到背上背包之前（近看包口那一鏡）手也不能在包裡；Ken 也一起查 / until the bags are worn, hands stay out of the bags too */
  const bagsTill = (t) => t >= CUT3 && t < WEAR ? [['水鈴–背包', sl, sbag, 0.01], ['Ken–背包', ken, kbag, 0.01], ['水鈴–拐杖糖', sl, cane, 0.008]] : [];
  const noThrough = (t) => [...(t < SL0 ? slHold(t) : []), ...noThroughMain(t), ...bagsTill(t)];
  const noThroughMain = (t) => t < CUT1 ? [['Ken–地圖', ken, map, 0.006], ['Ken–背包', ken, kbag, 0.01]] : t >= C0 && t < CUT2 ? [['Ken–外套', ken, coat, 0.012], ['Ken–背包', ken, kbag, 0.01]] : t >= SL0 && t < CUT3 ? [['水鈴–拐杖糖', sl, cane, 0.008], ['水鈴–背包', sl, sbag, 0.01]] : t >= WEAR ? [['Ken–背上的背包', ken, kbagW, 0.02], ['水鈴–背上的背包', sl, sbagW, 0.02]] : [];
  /* 背包貼背：wear.js 每格回報最鬆的角離包多遠（格）/ how far the loosest corner of the back is from the bag */
  const gaps = (t) => t >= WEAR ? [['Ken 背包離背', kWear.gap, 0.05], ['水鈴 背包離背', sWear.gap, 0.05]] : [];
  /* 12/04 第 6 句 3D：拍的那一刻手掌貼到背帶（≤1.2 公分）、任何時候都不穿進背帶或皮膚（≤4 毫米）、兩手不互穿 / line-6 pats: contact, no penetration, hands apart */
  const patGaps = (t) => { if (flat || t < PAT_IN + 0.4 || t > PAT_OFF) return [];   /* 手在胸前的時候才量（手垂下時用 bodyHits 查）/ only while the hands are at the chest */ const out = [], hit = PATS.some(p => Math.abs(t - p) < 0.03) || (t >= PATS[1] && t <= PAT_OFF);
    for (const side of ['Right', 'Left']) { const g = strapGap(ken, side, KCHEST[side]), nm = side === 'Right' ? '右手' : '左手'; if (hit) out.push([`Ken ${nm}拍到背帶`, Math.max(0, g), 0.012]); out.push([`Ken ${nm}穿進背帶或胸口（公尺）`, Math.max(0, -g), 0.004]); }
    const r = handPair(ken, 'Left', ken, 'Right'); out.push(['Ken 兩手互穿（頂點數÷100）', r.n / 100, 0.04]); return out; };
  const gaps2 = (t) => [...gaps(t), ...patGaps(t)];
  const touch = (t) => [...(t < M_DROP - 0.15 ? [['Ken 右手碰到地圖', ken, 'Right', map], ['Ken 左手碰到地圖', ken, 'Left', map]] : []), ...(t >= C0 && t < C_OVER - 0.12 ? [['Ken 右手碰到外套', ken, 'Right', coat], ['Ken 左手碰到外套', ken, 'Left', coat]] : []), ...(t < N_DROP ? [['水鈴右手碰到拐杖糖', sl, 'Right', cane]] : [])];
  const propPairs = (t) => t < WEAR ? [['地圖–背包', map, kbag], ['外套–背包', coat, kbag], ['地圖–外套', map, coat], ['拐杖糖–背包', cane, sbag]].filter(([, A]) => A.visible) : [];
  const scr = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const overlay = (g, t) => {
    const inArrow = (x, a) => { if (a <= 0) return; const [px, py] = scr(bagTop(x)); arrow2d(g, px + 210, py - 250, px + 40, py - 40, { a, label: 'in' }); };
    inArrow(KBX, seg(t, M_DROP - 0.15, M_DROP + 0.05) * (1 - seg(t, CUT1 - 0.15, CUT1)));
    inArrow(KBX, seg(t, C_OVER - 0.15, C_OVER + 0.05) * (1 - seg(t, CUT2 - 0.15, CUT2)));
    inArrow(SBX, seg(t, N_DROP - 0.15, N_DROP + 0.05) * (1 - seg(t, CUT3 - 0.15, CUT3)));
    const a = seg(t, C_HUG0 + 0.2, C_HUG0 + 0.5) * (1 - seg(t, C_HUG1, C_HUG1 + 0.3));   /* warm：外套旁邊的暖色小字 / a warm-coloured tag by the coat */
    if (a > 0) { const [px, py] = scr(coat.position); g.save(); g.globalAlpha = a; g.font = 'bold 54px "Comic Relief"'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#7a2d12'; g.fillStyle = '#ffb347'; g.textAlign = 'left';
      for (let i = 0; i < 3; i++) { const x = px - 300 + i * 34, y = py - 150 - i * 6 + Math.sin(t * 5 + i) * 6; g.fillRect(x, y, 10, 44); } g.strokeText('warm!', px - 320, py - 40); g.fillText('warm!', px - 320, py - 40); g.restore(); }
  };
  const caneIcon = iconOf(renderer, (await loadProp('../tripo/glb/candycane.glb', 1.4, { center: true })), { yaw: 0.2, pitch: 0.1, dist: 2.6 });
  return { dur: tl.dur, frame, faces, beatObj, overlay, avoidObjs, noThrough, gaps: gaps2, rigged: () => [ken, sl], cards: { 'a candy cane': caneIcon }, debug: () => ({ MAPG, COATG, CANEG }), tune: (o) => o.cane ? Object.assign(CANE3D, o.cane) : o.map ? Object.assign(MAP3D, o.map) : Object.assign(PAT, o), patInfo: (t) => ({ R: strapGap(ken, 'Right', KCHEST.Right), L: strapGap(ken, 'Left', KCHEST.Left), pair: handPair(ken, 'Left', ken, 'Right') }), touch, propPairs };
}
