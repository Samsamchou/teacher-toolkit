// 第 5 幕新版（12/01 新分鏡，第 13–15 句）：風很大摀耳朵 → 雪很深（剖面）→ 聖誕物品散落各處 → Ken 跪著撥雪、挖出綁紅緞帶的禮物
// Scene 5 rebuilt from the 12/01 storyboard (lines 13–15): loud wind, deep snow (cross-section), things lost everywhere, Ken digs up the gift.
import * as THREE from 'three';
import { nightSky, iconOf, ease, clamp01, snow, arrow2d, windLines, W, H } from '../engine/kit.js';
import { loadProp } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand, bend } from '../engine/rig.js';
import { solveSideGrip, sideGrip } from '../engine/hold.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { buildSnowland, DUSK } from '../engine/snowland.js';
import { deepSnow } from '../engine/deepsnow.js';
import { solveKneel, kneelPose, wadeStep, wadePose, coverEars, lowest } from '../engine/kneel.js';
import { stocking } from '../engine/props.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const DEEP = 0.34;

export async function setup({ S, tl, flat = false }) {   /* flat＝2D 朗讀版（read2d.html）；12/04 起 3D 才有的修正都用它分開 / 2D reading version */
  /* 12/04 第 13 句摀耳朵（老師新規則：手不高過肩膀、不碰頭）。3D 版老師 12/04 選 a（預設）：a＝不摀耳朵，靠瞇眼＋程式疊 loud! 字（畫面上本來就有）；
     b＝手靠近耳朵但不碰到（out 公尺）；cover＝舊版摀住。網址 &ears=a|b|cover 可以切換看。2D 照舊摀住。/ line 13 in 3D: teacher chose a (no ear covering) on 12/04 */
  const EARS3D = flat ? 'cover' : (new URLSearchParams(location.search).get('ears') || 'a'), EARS_OUT = 0.06;
  const { scene, camera, renderer } = S;
  const sky = nightSky(scene, { top: DUSK.top, mid: DUSK.mid, bottom: DUSK.bottom, stars: 120 }); scene.fog = new THREE.Fog(DUSK.fog, 18, 70);
  const land = await buildSnowland(scene, { x: 0, snowCount: 700, wind: 5, pines: [[-9, -6, 9], [-4.5, -8.5, 10], [1.5, -7.5, 9], [6.5, -6.5, 9.5], [11, -9, 10], [-13, -10, 10], [-1.5, -13, 11], [5, -13.5, 11], [15, -5, 9], [-16, -4, 9]] });
  const pines = []; land.group.traverse(o => { if (o.name === 'pine') pines.push(o); });
  const storm = snow(scene, { count: 1500, box: [20, 8, 12], center: [0, 1, 2], wind: 9, speed: 1.6, size: 0.055, opacity: 0.9 });
  const deep = deepSnow(scene, { depth: DEEP });

  const KH = 2.2, SH = 2.55;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', KH, ['idle']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', SH, ['idle']);
  scene.add(ken.root, sl.root); const kf = addFace(ken, 'ken', KH), sf = addFace(sl, 'shuiling', SH);
  for (const c of [ken, sl]) c.root.rotation.order = 'YXZ';
  const kbagW = await closedBag(0.32, null, '#e8792a', '#24305e'), sbagW = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbagW.name = 'kbag-worn'; sbagW.name = 'sbag-worn';
  const kWear = wearBag(ken, kbagW, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbagW, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });

  // ---- 散落的聖誕物品（和第 3 句同一批模型，半埋在雪裡）/ the same Christmas things as line 3, half buried ----
  const things = [];
  { const mk = { gift: () => loadProp('../tripo/glb/gift.glb', 0.72), star: () => loadProp('../tripo/glb/star.glb', 0.62, { center: true }), cane: () => loadProp('../tripo/glb/candycane.glb', 0.85), sock: async () => { const g = new THREE.Group(), s = stocking(); s.scale.setScalar(1.25); s.position.y = 0.5; g.add(s); return g; } };
    for (const [k, x, z, yaw, rx, rz, y] of [['gift', -3.4, 1.6, 0.5, 0.12, 0.1, -0.22], ['star', -1.5, -1.6, 0.2, -0.5, 0.15, 0.1], ['cane', -3.6, 3.3, 0.3, 0.1, -0.3, -0.12], ['sock', 3.2, -1.5, -0.2, 0.0, 0.22, -0.18], ['gift', 4.6, 2.0, 1.2, -0.1, -0.16, -0.24], ['star', 3.4, 3.4, 0.6, -0.6, -0.2, 0.08], ['sock', -4.8, -1.2, 0.3, 0.0, -0.25, -0.2], ['cane', -2.2, 3.9, 0.9, 0.2, 0.35, -0.1], ['cane', 5.8, -1.6, -0.5, 0, 0.3, -0.14], ['gift', -5.6, -3.2, 0.2, 0.08, 0.12, -0.2], ['star', -6.2, 3.0, 0.2, -0.5, 0.2, 0.1]]) {
      const o = await mk[k](); o.position.set(x, DEEP + y, z); o.rotation.set(rx, yaw, rz); o.name = 'lost-' + k; scene.add(o); things.push({ o, p: v3(x, DEEP + 0.28, z), k }); } }
  // ---- 要挖的雪堆和裡面的禮物 / the mound and the gift inside ----
  const GH = 0.5, prize = await loadProp('../tripo/glb/gift.glb', GH, { center: true }); prize.name = 'gift'; scene.add(prize); const GW = prize.userData.size.x, GD = prize.userData.size.z;
  const SUNK = 0.2, GZ = 0.52, GIFT = v3(0, DEEP - SUNK + GH / 2, GZ), HOLE = { x0: -0.255, x1: 0.255, z0: GZ - 0.255, z1: GZ + 0.255 },   /* 禮物下半 20 公分埋在深雪裡，上面蓋三層雪塊 / the lower 20 cm of the gift sits in the deep snow under three layers of snow cubes */ PRZG = solveSideGrip(ken, prize, { wrap: false, splay: 45, y: 0.03, z: -0.06 })   /* engine/probe.py 搜尋：0 穿透 / found by search: no penetration */;
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f3f7ff', roughness: 1 }), CS = 0.17, cubes = [];
  { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, DEEP - SUNK - 0.005, 0.5), new THREE.MeshStandardMaterial({ color: '#dfe8f7', roughness: 1 })); b.position.set(0, (DEEP - SUNK - 0.005) / 2, GZ); b.name = 'deepslab-under'; scene.add(b); }   /* 禮物底下的雪 / the snow under the gift */
  for (let iy = 0; iy < 3; iy++) for (let ix = -3; ix <= 3; ix++) for (let iz = -2; iz <= 2; iz++) { const r = 3.4 - iy * 0.9; if (Math.hypot(ix, iz * 1.15) > r) continue; const x = ix * CS, z = iz * CS, y = iy * CS + CS / 2;
    if (Math.abs(x) < GW / 2 + CS / 2 - 0.01 && Math.abs(z) < GD / 2 + CS / 2 - 0.01 && iy < 2) continue;   /* 禮物佔的位置不放雪塊 / no cube inside the gift */
    const m = new THREE.Mesh(new THREE.BoxGeometry(CS * 0.98, CS * 0.98, CS * 0.98), snowMat); m.name = 'snowpath-cube'; m.castShadow = true; m.receiveShadow = true; scene.add(m); const side = ix === 0 ? (iz % 2 ? 1 : -1) : Math.sign(ix), n = cubes.filter(c => c.side === side).length;
    cubes.push({ m, home: v3(GIFT.x + x, DEEP + y, GIFT.z + z), side, stroke: iy === 2 ? 0 : iy === 1 ? 1 : Math.min(4, 2 + (Math.abs(ix) > 2 ? 2 : 1) - (Math.abs(iz) > 1 ? 1 : 0)), n, j: ((ix * 7 + iz * 13 + iy * 5) % 10 + 10) % 10 / 10 }); }
  for (const s of [-1, 1]) { const L = cubes.filter(c => c.side === s).sort((a, b) => a.stroke - b.stroke); L.forEach((c, i) => { const layer = i < 20 ? 0 : i < 30 ? 1 : 2, k = layer === 0 ? i : layer === 1 ? i - 20 : i - 30, cols = [5, 4, 3][layer]; c.pile = v3(GIFT.x + s * (0.92 + (k % cols) * CS + layer * 0.08), DEEP + layer * CS + CS / 2, GIFT.z - 0.3 + Math.floor(k / cols) * CS + layer * 0.07); }); }

  // ---- 時間 / times ----
  const STOP = 2.75, DEEP0 = 3.0, STEPUP = 4.4, L14 = 6.6, SCAN = 10.2, DIG = 11.5, SL_ = 0.46, DIGN = 5, GRAB = DIG + SL_ * DIGN + 0.05, LIFT0 = GRAB + 0.6, LIFT1 = LIFT0 + 0.8, END = tl.dur;
  const YAW = -1.1, dirW = v3(Math.sin(YAW), 0, Math.cos(YAW)), stepK = wadeStep(ken), stepS = wadeStep(sl), V_W = 0.75;
  const K0 = v3(0.1, 0, 0.5), S0 = v3(1.5, 0, 0.15);   /* 停下來的位置 / where they stop */
  const KNEEL = solveKneel(ken), KP = v3(0, 0, 0.0);
  const up = v3(0, 1, 0), tA = v3(), tB = v3();
  const pit = { x0: -1.7, x1: 2.9, z0: -0.12, z1: 9 };

  // 雪裡留下的腳洞 / holes left in the snow
  const holes = []; { const list = []; for (const [P, st, n] of [[K0, stepK, 9], [S0, stepS, 10]]) for (let i = 0; i < n; i++) { const d = i * st + 0.1, s = i % 2 ? 0.13 : -0.13; list.push([P.x - dirW.x * d + Math.cos(YAW) * s, P.z - dirW.z * d - Math.sin(YAW) * s, STOP - d / V_W]); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.012, 0.3), new THREE.MeshStandardMaterial({ color: '#93a9cf', roughness: 1 }), list.length), o = new THREE.Object3D(); im.name = 'footprint'; im.frustumCulled = false; scene.add(im);
    holes.push((t, on) => { list.forEach(([x, z, tt], i) => { o.position.set(x, DEEP + 0.004, z); o.rotation.y = YAW; o.scale.setScalar(on && t > tt + 0.1 ? 1 : 0.0001); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }); }

  const stroke = (t) => { const s = (t - DIG) / SL_; if (s < 0 || s >= DIGN) return null; return { i: Math.floor(s), u: s - Math.floor(s) }; };
  let kneeling = false;
  function act(t) {
    const bk = blinkAt(t, 1), bs = blinkAt(t, 4); let kE = 'open', kM = 'flat', sE = 'open', sM = 'flat', cold = true;
    ken.root.rotation.set(0, 0, 0); sl.root.rotation.set(0, 0, 0); kneeling = t >= SCAN + 1.1;
    const sway = Math.sin(t * 2.4); pines.forEach((p, i) => { p.rotation.z = -(0.06 + 0.035 * Math.sin(t * 2.2 + i)); });
    holes.forEach(f => f(t, t < L14 - 0.3));
    const pitOn = t >= DEEP0 && t < L14 - 0.3; deep.cut(pitOn ? pit : t >= L14 - 0.3 ? HOLE : null, pitOn ? ease.io(seg(t, DEEP0, DEEP0 + 0.5)) : 1);
    for (const th of things) th.o.visible = t >= L14 - 0.3;   /* 第 13 句是走到這裡之前，還沒看到東西 / line 13 happens before they reach this spot */
    if (!kneeling) {   /* 第 13、14 句：逆風走、摀耳朵 → 停下、雪的剖面 → 找東西 */
      const d = (P) => V_W * Math.max(0, STOP - t), moving = 1 - ease.io(seg(t, STOP - 0.25, STOP + 0.1));
      for (const [ch, P, st, ph] of [[ken, K0, stepK, 0], [sl, S0, stepS, 0.35]]) {
        ch.root.position.copy(P).addScaledVector(dirW, -d(P)); ch.root.rotation.y = YAW; ch.root.updateMatrixWorld(true);
        /* 停下後 Ken 用力把一隻腳拔出來給大家看 / after stopping Ken pulls one leg right out */
        const up1 = ch === ken ? Math.sin(seg(t, STEPUP, STEPUP + 1.3) * Math.PI) : 0;
        if (moving > 0.01) wadePose(ch, -V_W * Math.max(0, STOP - t) / st + ph, { amt: moving, t: t + ph, lean: 12 });
        else if (up1 > 0.01) { wadePose(ch, 1.5, { amt: up1, t: t + ph, lean: 0 }); }
        else ch.play('idle', t + ph);
        const ears = ease.io(seg(t, 0.55, 0.95)) * (1 - ease.io(seg(t, 2.35, 2.75))); if (EARS3D === 'cover') coverEars(ch, ears); else if (EARS3D === 'b') coverEars(ch, ears, { out: EARS_OUT });
        if (t < STOP) ch.lookAt(ch.facePoint(tA).add(tB.copy(dirW).multiplyScalar(4)).add(v3(0, -0.2, 1.2)), 0.8, 25);
        else if (t < L14 - 0.3) ch.lookAt(ch.facePoint(tA).add(v3(-0.4, -1.5, 2)), 0.8, 35, 9);
        else { ch.root.position.copy(ch === ken ? v3(-1.25, 0, 0.1) : v3(1.35, 0, 0.0)); ch.root.rotation.y = 0; ch.play('idle', t + ph);
          const a = Math.sin((t - SCAN) * 3.4 + (ch === ken ? 0 : 2.2)) * 1.0, spot = ease.io(seg(t, SCAN + 0.55, SCAN + 0.8)); ch.lookAt(ch.facePoint(tA).add(v3(Math.sin(a) * 4, -0.4, 3)).lerp(tB.set(GIFT.x, DEEP + 0.3, GIFT.z), spot), 1, 38, 12);
          const g = seg(t, SCAN, SCAN + 0.3) * (1 - seg(t, SCAN + 0.55, SCAN + 0.8)); for (const [s, sx] of [['Left', 1], ['Right', -1]]) { const sh = ch.bones[s + 'Arm'].getWorldPosition(v3()); armIK(ch, s, sh.add(v3(sx * 0.34, -0.12, 0.2)), v3(sx * 0.2, -1, -0.3), g); orientHand(ch, s, v3(sx * 0.9, 0.2, 0.4), v3(0, 1, 0.2), g); } } }   /* 兩手一攤：東西在哪？/ arms out: where are they? */
      if (t < STOP) { kE = sE = 'squint'; kM = sM = 'chatter'; } else if (t < L14 - 0.3) { kE = t < STEPUP ? 'wide' : 'worried'; kM = 'o'; sE = 'wide'; sM = 'o'; } else { kE = sE = 'worried'; kM = sM = 'frown'; }
    } else {   /* 第 15 句：跪著、兩手像划水一樣把雪往兩邊撥 → 禮物露出來 → 抱起來 / kneel, paddle the snow aside, lift the gift */
      const lift = ease.io(seg(t, LIFT0, LIFT1)), st = stroke(t) || (t >= DIG && t < LIFT0 ? { i: DIGN - 1, u: 0 } : null),   /* 撥完後手停在禮物兩側，再去拿 / after the last stroke the hands rest beside the gift */ lean = lerp(lerp(22, 36, ease.io(seg(t, DIG + SL_ * 2 - 0.15, DIG + SL_ * 2 + 0.15))) + 7 * ease.io(seg(t, GRAB - 0.1, GRAB + 0.25)), 0, ease.io(seg(t, LIFT0, LIFT0 + 0.45)))   /* 撥上層時身體直一點，手才不會撞到下巴 / more upright for the top layer so the forearms clear the chin */ , bob = st ? Math.sin(st.u * Math.PI) * 5 : 0;
      kneelPose(ken, KNEEL, { x: KP.x, z: KP.z, ground: DEEP - 0.12, yaw: 0, lean: lean + bob * 0.6, head: (lean + bob * 0.6) * 0.9 });
      if (st || t < DIG) { const u = st ? st.u : 0, out = ease.io(seg(u, 0.18, 0.62)), back = ease.io(seg(u, 0.62, 1)), lv = st ? st.i : 0, topL = lv < 2, xa = topL ? 0.16 : 0.37, xb = topL ? 0.5 : 0.66, x = lerp(xa, xb, out) * (1 - back) + xa * back, yy = DEEP + (topL ? 0.5 : 0.2) + Math.sin(back * Math.PI) * (topL ? 0.04 : 0.12);   /* 上層：手在禮物上方掃；下層：手在禮物兩側，不經過禮物 / top layer over the gift, lower layer beside it */
        for (const [s, sx] of [['Left', 1], ['Right', -1]]) { armIK(ken, s, tA.set(KP.x + sx * x, yy, GIFT.z - 0.1 + 0.05 * out), v3(sx * 0.9, -0.5, -0.5), 1); orientHand(ken, s, v3(sx * 0.15, -0.55, 0.8), v3(sx, 0, 0.1), 1); } }   /* 掌心朝外，把雪往身體兩側推 / palms outward, pushing the snow sideways */
      // 禮物 / the gift
      const hold = ken.bones.Spine2.getWorldPosition(v3()).add(v3(0, -0.24, 0.58)), from = GIFT.clone(); prize.rotation.set(0, 0, 0);
      prize.position.copy(from); if (lift > 0) { const upK = ease.io(seg(lift, 0, 0.55)), inK = ease.io(seg(lift, 0.4, 1)); prize.position.set(from.x, lerp(from.y, hold.y, upK), lerp(from.z, hold.z, inK));   /* 先直直往上拿出洞，再收到胸前 / straight up out of the hole, then in to the chest */ prize.position.y += 0.02 * Math.sin(Math.max(0, t - LIFT1) * 4) * seg(t, LIFT1, LIFT1 + 0.5); } prize.updateMatrixWorld(true);
      const g = ease.io(seg(t, GRAB, LIFT0 - 0.25)); if (g > 0) sideGrip(ken, prize, PRZG, g, { fit: Math.max(lift, seg(t, LIFT0 - 0.1, LIFT0)), spread: 0.16 * (1 - ease.io(seg(t, LIFT0 - 0.28, LIFT0 - 0.08))) });
      ken.lookAt(t < LIFT0 ? prize.position.clone().add(v3(0, 0.4, 0.6)) : v3(0.3, 1.8, 6), t < LIFT0 ? 0.3 : ease.io(seg(t, LIFT1, LIFT1 + 0.3)) * 0.8, 20);
      // 水鈴站在旁邊看、拍手 / Shuiling watches
      sl.root.position.set(1.45, 0, -0.1); sl.root.rotation.y = -0.8; sl.play('idle', t + 0.6); sl.lookAt(t < LIFT0 ? GIFT : prize.position, 0.9, 35);
      const hop = t >= LIFT1 && t < LIFT1 + 1.4 ? Math.abs(Math.sin((t - LIFT1) * 7)) * 0.1 : 0; sl.root.position.y += hop;
      const digging = t < LIFT0; kE = digging ? (bk ? 'blink' : 'open') : t < LIFT1 ? 'wide' : 'happy'; kM = digging ? 'flat' : 'open'; sE = t < GRAB - 0.6 ? 'open' : t < LIFT1 ? 'wide' : 'happy'; sM = t < GRAB - 0.6 ? 'flat' : 'open'; cold = false;
    }
    const found = t >= L14 - 0.3; prize.visible = found; if (found && !kneeling) { prize.position.copy(GIFT); prize.rotation.set(0, 0, 0); } for (const c of cubes) { c.m.visible = found; if (!found) continue; const t0 = DIG + c.stroke * SL_ + 0.1 + c.j * 0.12, k = seg(t, t0, t0 + 0.42); c.m.position.lerpVectors(c.home, c.pile, ease.out(k)); c.m.position.y += Math.sin(k * Math.PI) * 0.42; c.m.rotation.set(k * 3 * c.side, k * 2, k * 3); if (k >= 1) c.m.rotation.set(0, c.j * 1.2, 0); if (k <= 0) c.m.rotation.set(0, 0, 0); }
    kf.set({ eyes: kE === 'open' && bk ? 'blink' : kE, mouth: kM, cold }); sf.set({ eyes: sE === 'open' && bs ? 'blink' : sE, mouth: sM, cold });
    kWear.update(true); sWear.update(true); land.update(t); storm.update(t); storm.points.visible = true;
  }

  // ---- 鏡頭 / camera ----
  const shots = [
    { t: 0, cam: (t) => { const c = v3(0.6, 0, 0.3).addScaledVector(dirW, -V_W * Math.max(0, STOP - t) * 0.85); return [v3(c.x - 0.5, 1.75, c.z + 4.7), v3(c.x - 0.05, 1.3, c.z)]; } },
    { t: STOP + 0.1, cam: (t) => [v3(0.3, 1.2, 6.2 - (t - 2.8) * 0.16), v3(0.55, 0.85, 0.2)] },                         /* 剖面：雪到膝蓋 / cross-section */
    { t: L14 - 0.3, cam: (t) => { const k = ease.io(seg(t, 6.3, 8.4)); return [v3(lerp(-4.2, 3.0, k), 6.0, 10.2), v3(lerp(-3.0, 2.2, k), 0.2, 0.6)]; } },   /* 高處橫移 / high pan */
    { t: 8.35, cam: (t) => [v3(0.2 + (t - 8.35) * 0.18, 9.2, 10.4), v3(0.0 + (t - 8.35) * 0.1, 0, 0.8)] },              /* 俯視：到處都是 / everywhere */
    { t: SCAN, cam: (t) => [v3(0.15, 1.9, 5.6 - (t - SCAN) * 0.15), v3(0.1, 1.45, 0.5)] },                               /* 找不到 / where? */
    { t: SCAN + 1.1, cam: (t) => [v3(0.9 - (t - 11.3) * 0.1, 2.1, 4.4), v3(0.25, 0.95, 0.3)] },                          /* 撥雪 / digging */
    { t: GRAB - 0.1, cam: (t) => [v3(0.5, 1.5, 4.3 - (t - GRAB) * 0.12), v3(0.2, 1.1, 0.4)] },                           /* 抱起來 / lifting */
    { t: 15.3, cam: (t) => { const p = prize.position; return [v3(p.x + 0.5 - (t - 15.3) * 0.1, p.y + 0.45, p.z + 2.0), v3(p.x + 0.1, p.y + 0.12, p.z)]; } },
  ];
  function frame(t) {
    let sh = shots[0]; for (const s of shots) if (t >= s.t) sh = s;
    act(t); const [p, l] = sh.cam(t); camera.position.copy(p); camera.lookAt(l); camera.fov = 36; camera.updateProjectionMatrix(); sky.dome.position.copy(camera.position); scene.updateMatrixWorld(true);
  }
  const ribMark = new THREE.Mesh(new THREE.BoxGeometry(GW * 1.0, GH * 0.42, GD), new THREE.MeshBasicMaterial({ visible: false })); ribMark.position.set(0, GH * 0.29, 0); ribMark.name = 'sky-mark'; prize.add(ribMark); ribMark.userData.noCheck = true;
  const beatObj = (l) => l === 'a gift' ? prize : l === 'a red ribbon' ? ribMark : null;
  const faces = () => [ken, sl].map(c => c.facePoint(v3())), avoidObjs = (t) => t >= GRAB ? [prize] : [];
  const noThrough = (t) => [['Ken–背上的背包', ken, kbagW, 0.02], ['水鈴–背上的背包', sl, sbagW, 0.02], ...(kneeling ? [['Ken–禮物', ken, prize, 0.01]] : [])];
  const gaps = (t) => [['Ken 背包離背', kWear.gap, kneeling ? 0.065 : 0.058], ['水鈴 背包離背', sWear.gap, 0.05], ...(kneeling ? [['Ken 膝蓋離雪面', Math.max(0, lowest(ken, /^(Left|Right)(Leg|UpLeg)$/) - DEEP), 0.02], ['Ken 手在雪面下', Math.max(0, DEEP - 0.03 - Math.min(lowest(ken, /^LeftHand/), lowest(ken, /^RightHand/))), 0.03]] : [])];
  const touch = (t) => t >= LIFT0 - 0.02 ? [['Ken 右手碰到禮物', ken, 'Right', prize, 0.025], ['Ken 左手碰到禮物', ken, 'Left', prize, 0.025]] : [];
  const scr = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, q.z]; };
  const word = (g, s, x, y, a, { fs = 76, fill = '#fff', stroke: st = '#1f2a5a', rot = 0 } = {}) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `bold ${fs}px "Comic Relief"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = fs * 0.18; g.strokeStyle = st; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  function waves(g, x, y, a, t) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const r = 118 + i * 30 + ((t * 70) % 30); g.beginPath(); g.arc(x, y, r, -0.7, 0.7); g.stroke(); g.beginPath(); g.arc(x, y, r, Math.PI - 0.7, Math.PI + 0.7); g.stroke(); } g.restore(); }
  const overlay = (g, t) => {
    windLines(g, t, { a: t < STOP ? 0.8 : 0.4, speed: 1700, dir: 1, n: t < STOP ? 20 : 10 });
    { const a = seg(t, 0.7, 1.0) * (1 - seg(t, 2.4, 2.7)); for (const c of [ken, sl]) { const [x, y] = scr(c.facePoint(v3())); waves(g, x, y, a * 0.9, t); } const j = Math.sin(t * 34) * 5; word(g, 'loud!', W / 2 - 30 + j, 170, a, { fs: 120, fill: '#ffe36a' }); }
    if (t >= DEEP0 && t < L14 - 0.3) { const a = seg(t, 3.5, 3.8) * (1 - seg(t, L14 - 0.6, L14 - 0.3)); const [x0, y0] = scr(v3(pit.x0, DEEP, pit.z0 + 0.01)), [x1, y1] = scr(v3(pit.x1, DEEP, pit.z0 + 0.01)); g.save(); g.globalAlpha = a; g.setLineDash([22, 16]); g.lineWidth = 7; g.strokeStyle = '#ff5a4a'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
      const px = -0.95, [ax, ay] = scr(v3(px, DEEP, 0.1)), [, by] = scr(v3(px, 0, 0.1)); arrow2d(g, ax, (ay + by) / 2, ax, by - 6, { a, color: '#ffd24a' }); arrow2d(g, ax, (ay + by) / 2, ax, ay + 6, { a, color: '#ffd24a' }); word(g, 'deep', ax - 130, (ay + by) / 2 + 22, a, { fs: 80, fill: '#ffd24a' }); }
    if (t >= 8.35 && t < SCAN) { const a0 = seg(t, 8.4, 8.7) * (1 - seg(t, SCAN - 0.25, SCAN)); word(g, 'everywhere!', W / 2, 150, a0, { fs: 96, fill: '#ffe36a' }); things.forEach((th, i) => { const a = seg(t, 8.45 + i * 0.07, 8.65 + i * 0.07) * (1 - seg(t, SCAN - 0.25, SCAN)); if (a <= 0) return; const [x, y, z] = scr(th.p); if (z > 1) return; g.save(); g.globalAlpha = a; g.strokeStyle = '#ffd24a'; g.lineWidth = 7; g.shadowColor = '#ffc23a'; g.shadowBlur = 16; g.beginPath(); g.arc(x, y, 62 + 6 * Math.sin(t * 6 + i), 0, Math.PI * 2); g.stroke(); g.restore(); }); }
    { const a = seg(t, SCAN + 0.55, SCAN + 0.75) * (1 - seg(t, DIG + 0.3, DIG + 0.6)); if (a > 0) { const [x, y] = scr(v3(GIFT.x, DEEP + 0.5, GIFT.z)); g.save(); g.globalAlpha = a; g.translate(x, y - 30); g.rotate(t * 2); g.fillStyle = '#ffe36a'; g.strokeStyle = '#7a2d12'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -46); g.lineTo(11, -11); g.lineTo(0, 0); g.lineTo(-11, -11); g.closePath(); g.fill(); g.stroke(); } g.restore(); } }   /* 雪堆上閃一下：這裡有東西 / a glint on the mound */
    if (t >= SCAN && t < SCAN + 1.1) { const a = seg(t, SCAN + 0.1, SCAN + 0.35) * (1 - seg(t, SCAN + 0.55, SCAN + 0.75)); for (const c of [ken, sl]) { const [x, y] = scr(c.facePoint(v3()).add(v3(c === ken ? -0.8 : 0.95, 0.5, 0))); word(g, '?', x, y, a, { fs: 120, fill: '#ffe36a', rot: Math.sin(t * 6) * 0.15 }); } }
  };
  const giftIcon = iconOf(renderer, await loadProp('../tripo/glb/gift.glb', 1.4), { yaw: 0.4, pitch: 0.2, dist: 1.8 });
  return { dur: tl.dur, frame, faces, beatObj, overlay, avoidObjs, noThrough, gaps, touch, rigged: () => [ken, sl], cards: { 'a gift': giftIcon }, debug: () => ({ PRZG, cubes: cubes.length, stepK, stepS, KNEEL, GW, GD }) };
}
