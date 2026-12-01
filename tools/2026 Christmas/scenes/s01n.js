// 第 1 幕新版（12/01 新分鏡，第 1–2 句）：下雪的二水國小清晨 → 兩人冷得搓手呵氣 → 天上飄下一封信 → Ken 接住 → 蠟封特寫
// Scene 1 rebuilt from the 12/01 storyboard (lines 1–2): snowy school at dawn, the children shiver,
// a letter drifts down, Ken catches it, close-up of the wax seal. Rigged Tripo characters (engine/cast.js).
// 第 3 句：鏡頭推進信裡 → 北極的回憶：Santa 喊救命、大風雪從左邊吹來、聖誕物品一個一個被吹走 → 回到兩人擔心的表情。
import * as THREE from 'three';
import { nightSky, iconOf, ease, clamp01, snow, arrow2d, windLines, W, H } from '../engine/kit.js';
import { stocking } from '../engine/props.js';
import { loadProp } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand } from '../engine/rig.js';
import { solveSideGrip, sideGrip } from '../engine/hold.js';
import { buildCampus } from './s01.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

export async function setup({ S, tl }) {
  const { scene, camera, renderer } = S;
  scene.fog = new THREE.Fog('#dfe7f2', 40, 130);
  const sky = nightSky(scene, { top: '#7fb0e6', mid: '#c4dcf3', bottom: '#ffd9b0', stars: 0 });
  scene.add(new THREE.HemisphereLight('#e2ecff', '#9a8f7a', 1.15));
  const sun = new THREE.DirectionalLight('#ffd2a0', 2.3); sun.position.set(-22, 15, 24); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 1, far: 120 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', 0.6); fill.position.set(10, 6, 14); scene.add(fill);
  const signMesh = buildCampus(scene, { winter: true });
  // 清晨的太陽：剛從遠山後面露出來 / the morning sun just above the far hills
  const sunDisc = new THREE.Mesh(new THREE.BoxGeometry(11, 11, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.9), fog: false })); sunDisc.position.set(-46, 27, -118); sunDisc.name = 'sky-sun'; scene.add(sunDisc);
  const fall = snow(scene, { count: 900, box: [44, 18, 44], center: [0, 0, 0], speed: 0.9, wind: 0.5, size: 0.06, opacity: 0.9 });

  const KH = 2.2, SH = 2.55;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', KH, ['idle', 'walk']);
  const sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', SH, ['idle', 'walk']);
  scene.add(ken.root, sl.root);
  const kf = addFace(ken, 'ken', KH), sf = addFace(sl, 'shuiling', SH);
  const env = await loadProp('../tripo/glb/letter.glb', 0.52, { center: true }); env.name = 'letter'; scene.add(env);
  /* 模型的信有 0.2 格厚，像一塊磚；壓薄成信封的厚度，手指才繞得過邊緣 / the model is brick-thick; thin it so fingers can wrap the edge */
  { const g = env.children[0]; g.scale.z *= 0.32; g.position.z *= 0.32; }
  const ENV_W = env.userData.size.x, ENV_T = env.userData.size.z * 0.32;
  const sealMark = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.03), new THREE.MeshBasicMaterial({ visible: false })); sealMark.position.set(0, -0.02, 0.03); env.add(sealMark);

  // 呼氣白煙、金色亮點 / breath puffs and the golden sparkle trail
  const puffs = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 })); m.name = 'sky-puff'; scene.add(m); return m; });
  const spk = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: '#ffd76a', emissive: '#ffc23a', emissiveIntensity: 3, transparent: true })); m.name = 'sky-spark'; scene.add(m); return m; });

  // ---- 時間 / times ----
  const STOP = 9.0, POINT = 9.8, REACH0 = 12.2, CATCH = 13.0, HOLD = 13.8, BEAT_L = 15.6, BEAT_S = 17.0, REACT = 18.6;
  const KX = -0.62, SX = 0.72, Z_END = 1.6;
  const vK = ken.strideSpeed('walk'), vS = sl.strideSpeed('walk'), v = Math.min(vK, vS) * 0.92, durK = ken.clips.walk.duration, durS = sl.clips.walk.duration;
  const walkZ = (t) => Z_END - v * Math.max(0, STOP - t);
  const phase = (t, vv, d) => (Math.min(t, STOP) * v / vv) % d;   /* 走慢一點就把動作放慢同樣比例，腳才不會滑 / slow the clip by the same ratio */

  const up = v3(0, 1, 0), tmpA = v3(), tmpB = v3(), tmpC = v3();
  const chest = (ch, fwd, upY, out) => ch.bones.Spine2.getWorldPosition(out).add(tmpC.set(0, upY, fwd));   /* 兩人都朝 +Z / both face +Z */
  // 信的路徑：從右上方飄到 Ken 舉高的右手 / the letter drifts from the upper right to Ken's raised right hand
  ken.root.position.set(KX, 0, Z_END); ken.play('idle', 0);
  const shoulderR = ken.bones.RightArm.getWorldPosition(v3()), armLen = ken.bones.RightArm.getWorldPosition(v3()).distanceTo(ken.bones.RightForeArm.getWorldPosition(v3())) + ken.bones.RightForeArm.getWorldPosition(v3()).distanceTo(ken.bones.RightHand.getWorldPosition(v3()));
  const P_CATCH = shoulderR.clone().add(v3(0.1, -0.62, 0.78).normalize().multiplyScalar(armLen * 0.94));   /* Q 版手臂短，舉不過頭 → 往前伸、掌心朝上接 / short chibi arms: reach forward, palm up */
  const L0 = v3(6.5, 7.6, 3.2), L1 = v3(1.2, 6.0, 3.6), L2 = v3(-2.6, 1.9, 2.9);   /* 從右上飄來、越過兩人頭頂，再從 Ken 的外側低低滑進手裡，不經過臉 / over their heads, then in low from Ken's outer side, never across a face */
  const bez = (k, end) => { const a = L0.clone().lerp(L1, k), b = L1.clone().lerp(L2, k), c = L2.clone().lerp(end, k); return a.lerp(b, k).lerp(b.clone().lerp(c, k), k); };
  const DRIFT0 = 10.6, HOLD_TILT = -0.2;
  const ENVG = solveSideGrip(ken, env, { wrap: true, y: -0.02 });
  const letterAt = (t) => bez(ease.io(seg(t, DRIFT0, CATCH)), P_CATCH.clone().add(v3(0.02, 0.23, 0.16)));

  function act(t) {
    const z = walkZ(t), walking = t < STOP, toIdle = ease.io(seg(t, STOP - 0.15, STOP + 0.45));
    ken.root.position.set(KX, 0, z); sl.root.position.set(SX, 0, z + 0.15);
    ken.root.rotation.y = lerp(0, 0.16, seg(t, REACT, REACT + 0.4)); sl.root.rotation.y = lerp(0, -0.32, seg(t, CATCH, HOLD)) - lerp(0, 0.1, seg(t, REACT, REACT + 0.4));
    ken.play('walk', phase(t, vK, durK), { mix: { name: 'idle', t, w: toIdle } }); sl.play('walk', phase(t, vS, durS) + durS / 2, { mix: { name: 'idle', t: t + 0.7, w: toIdle } });

    // ---- 冷：Ken 兩手在胸前搓、水鈴把手舉到嘴邊呵氣 / cold: Ken rubs his hands, Shuiling breathes on hers ----
    const cold = 1 - seg(t, POINT - 0.5, POINT - 0.1);
    if (cold > 0) {
      const rub = Math.sin(t * 13) * 0.05;
      chest(ken, 0.52, -0.16, tmpA); /* 兩掌相貼：手腕各離中線一個「手腕到掌面」的距離，兩隻手才不會互相穿進去 / palms just touching, never inside each other */
      armIK(ken, 'Right', tmpB.copy(tmpA).add(v3(-(ken.handSize.Right.pMax + 0.004), rub, 0)), v3(-0.6, -1, -0.2), cold); armIK(ken, 'Left', tmpB.copy(tmpA).add(v3(ken.handSize.Left.pMax + 0.004, -rub, 0)), v3(0.6, -1, -0.2), cold);
      orientHand(ken, 'Right', v3(0.55, 0.45, 0.7), v3(1, 0, 0), cold); orientHand(ken, 'Left', v3(-0.55, 0.45, 0.7), v3(-1, 0, 0), cold);
      sl.facePoint(tmpA).add(v3(0, -0.86, 0.42)); const br = Math.sin(t * 2.2) * 0.03;
      armIK(sl, 'Right', tmpB.copy(tmpA).add(v3(-0.1, br, 0)), v3(-0.5, -1, 0.1), cold); armIK(sl, 'Left', tmpB.copy(tmpA).add(v3(0.1, br, 0)), v3(0.5, -1, 0.1), cold);
      orientHand(sl, 'Right', v3(0.35, 0.9, 0.1), v3(0.2, 0, -1), cold); orientHand(sl, 'Left', v3(-0.35, 0.9, 0.1), v3(-0.2, 0, -1), cold);
      const sh = Math.sin(t * 38) * 0.012 * cold; ken.bones.Spine2.rotation.z += sh; sl.bones.Spine2.rotation.z -= sh;   /* 發抖 / shiver */
    }
    // ---- 信飄下來：水鈴指、兩人抬頭、Ken 伸手接 / the letter comes down: she points, both look up, Ken reaches ----
    const L = t < CATCH ? letterAt(Math.max(t, DRIFT0)) : null;
    if (t >= POINT && t < CATCH + 0.3) {
      const k = ease.out(seg(t, POINT, POINT + 0.45)) * (1 - seg(t, CATCH, CATCH + 0.3)), tgt = L || P_CATCH;
      const sh2 = sl.bones.LeftArm.getWorldPosition(tmpA), dir = tmpB.subVectors(tgt, sh2).normalize(); /* Q 版的頭又寬又大、肩膀在頭底下：手臂往上抬會直接穿過頭 → 只能往外、往前指，稍微往上 / the big head sits right over the shoulder: point outward and forward, only slightly up */ dir.set(0.72, 0.22, 0.66).normalize();
      armIK(sl, 'Left', tmpC.copy(sh2).addScaledVector(dir, 0.95), v3(0.3, -1, 0), k); orientHand(sl, 'Left', dir, v3(0, -1, 0), k);
    }
    const reach = ease.io(seg(t, REACH0, CATCH)), bring = ease.io(seg(t, CATCH + 0.1, HOLD));
    const holdC = chest(ken, 0.5, -0.2, v3());
    env.visible = t >= DRIFT0;
    env.scale.x = 1;
    if (t < CATCH) { env.position.copy(L || L0); env.rotation.set(Math.sin(t * 5) * 0.5, t * 2.6, Math.cos(t * 4) * 0.35); }
    if (t >= REACH0) {
      // 接：右手伸到胸前、掌心朝上，信落在掌心上面 / catch: right hand out, palm up, the letter lands on top of it
      armIK(ken, 'Right', P_CATCH, v3(-0.35, -1, -0.2), reach); orientHand(ken, 'Right', v3(0.1, 0.15, 1), v3(0, 1, 0), reach);
      if (t >= CATCH) {
        const rp = ken.palm('Right', v3()), lift = Math.sin(Math.min(1, bring / 0.8) * Math.PI) * 0.3;   /* 換手時信先往前離開手（不往上，上面是下巴），手到位後才回來 / move the letter forward while the hands change grip, never up into the chin */
        env.position.copy(rp.add(v3(0.02, 0.18, 0.12))).lerp(holdC, bring); env.position.z += lift;
        env.rotation.set(lerp(-1.45, HOLD_TILT, bring), lerp(Math.sin(CATCH * 2.6), ken.root.rotation.y, ease.out(seg(t, CATCH, CATCH + 0.4))), lerp(0.3, 0, bring));   /* 信跟著 Ken 的身體轉 / the letter turns with Ken's body */
      }
    }
    env.updateMatrixWorld(true);
    // ---- 握信（查過真實拿法：兩手握左右邊緣，掌心貼著邊、四指繞到信的正面、拇指留在背面這一側，沒有一根手指穿過信）----
    // The grip (real-world reference): each hand holds a side edge, palm against the edge, four fingers wrap to the front,
    // the thumb stays on the back side; nothing passes through the paper.
    if (t >= CATCH) {
      const g = ease.io(seg(bring, 0.25, 0.8)), curl = seg(bring, 0.84, 1);
      if (g > 0) { env.updateMatrixWorld(true); sideGrip(ken, env, ENVG, g, { spread: 0.1 * (1 - curl) }); }   /* 手先張開靠近、再合上；接觸用真正的頂點算（engine/hold.js）/ hands approach open, then close; contact from real vertices */
    }
    // 頭看哪裡 / where the heads look
    if (t >= POINT - 0.2 && t < CATCH + 0.2) { const k = seg(t, POINT - 0.2, POINT + 0.3) * (1 - seg(t, CATCH - 0.1, CATCH + 0.2)), tgt = L || P_CATCH; ken.lookAt(tgt, k, 50); sl.lookAt(tgt, k * 0.8, 50); }
    if (t >= CATCH + 0.1 && t < REACT) { const k = seg(t, CATCH + 0.1, CATCH + 0.6) * (1 - seg(t, REACT - 0.3, REACT)); ken.lookAt(env.position, k, 38); sl.lookAt(env.position, k, 42); }
    if (t >= NP_END) { const k = seg(t, NP_END + 0.5, NP_END + 0.9); ken.lookAt(sl.facePoint(tmpA), k, 40); sl.lookAt(ken.facePoint(tmpB), k, 40); }
    else if (t >= REACT) { const k = ease.io(seg(t, REACT, REACT + 0.4)) * (1 - seg(t, REACT + 1.0, REACT + 1.4)); ken.lookAt(sl.facePoint(tmpA), k, 40); sl.lookAt(ken.facePoint(tmpB), k, 40); }

    // ---- 表情 / expressions ----
    const bk = blinkAt(t, 1), bs = blinkAt(t, 4);
    if (t >= NP_END) { kf.set({ eyes: 'worried', mouth: 'frown' }); sf.set({ eyes: bs ? 'blink' : 'worried', mouth: 'o' }); }
    else if (t < POINT - 0.3) { kf.set({ eyes: 'squint', mouth: 'chatter', cold: true }); sf.set({ eyes: bs ? 'blink' : 'worried', mouth: 'o', cold: true }); }
    else if (t < CATCH) { kf.set({ eyes: 'wide', mouth: 'o', cold: true }); sf.set({ eyes: 'wide', mouth: 'open', cold: true }); }
    else if (t < BEAT_L) { kf.set({ eyes: bk ? 'blink' : 'open', mouth: 'talk' }); sf.set({ eyes: bs ? 'blink' : 'open', mouth: 'o' }); }
    else if (t < REACT) { kf.set({ eyes: 'wide', mouth: 'o' }); sf.set({ eyes: 'wide', mouth: 'o' }); }
    else { kf.set({ eyes: 'happy', mouth: 'open' }); sf.set({ eyes: 'wide', mouth: 'open' }); }

    // ---- 呼氣白煙：往旁邊飄，不經過臉 / breath drifts sideways, never across the face ----
    puffs.forEach((m, i) => {
      const who = i % 2, n = (i / 2) | 0, ts = 3.3 + n * 0.62 + who * 0.3, age = t - ts; m.visible = age >= 0 && age < 1.1 && ts < POINT - 0.6; if (!m.visible) return;
      const ch = who ? sl : ken, f = ch.facePoint(tmpA), side = who ? 1 : -1;
      m.position.set(f.x + side * (0.5 + age * 0.55), f.y - 0.38 + age * 0.3, f.z + 0.5 + age * 0.15 - v * age * 0); m.scale.setScalar(0.7 + age * 1.8); m.material.opacity = 0.55 * (1 - age / 1.1);
    });
    // 金色亮點跟在信後面 / sparkles trail the letter
    spk.forEach((m, i) => { const age = (i / spk.length) * 0.8, tt = t - age; m.visible = tt >= DRIFT0 && tt < CATCH + 0.25; if (!m.visible) return; m.position.copy(letterAt(tt)).add(v3(Math.sin(i * 7.1) * 0.16, -age * 0.5, Math.cos(i * 3.3) * 0.16)); m.material.opacity = 1 - age / 0.8; m.scale.setScalar(1.1 - age); });
    fall.update(t);
  }


  // ================= 第 3 句：信裡的回憶（北極）/ line 3: the memory inside the letter (North Pole) =================
  const T3 = 20.6, NX = 300, NP_END = T3 + 7.2, SH3 = 2.9;
  const np = new THREE.Group(); np.position.set(NX, 0, 0); scene.add(np);
  const npGround = new THREE.Mesh(new THREE.BoxGeometry(120, 1, 120), new THREE.MeshStandardMaterial({ color: '#eef3fa', roughness: 1 })); npGround.position.y = -0.5; npGround.receiveShadow = true; npGround.name = 'terrain-np'; np.add(npGround);
  for (const [x, z, h] of [[-7.5, -6, 7], [6.5, -7.5, 8], [-3, -11, 9], [10.5, -3.5, 6.5], [-12, -2.5, 7.5]]) { const t = await loadProp('../tripo/glb/pinetree.glb', h); t.position.set(x, 0, z); t.name = 'np-pine'; np.add(t); }
  // 雪橇（程式方塊）：木板＋兩條滑軌 / a simple block sled: a plank on two runners
  const sled = new THREE.Group(); sled.position.set(1.9, 0, 0.3); sled.name = 'sled'; np.add(sled);
  { const wood = new THREE.MeshStandardMaterial({ color: '#8a5a33', roughness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: '#5d3a1f', roughness: 0.9 });
    const add = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; sled.add(b); };
    add(2.6, 0.16, 1.4, 0, 0.42, 0, wood); for (const z of [-0.58, 0.58]) { add(3.0, 0.12, 0.14, 0.1, 0.06, z, dark); add(0.12, 0.3, 0.12, -0.9, 0.24, z, dark); add(0.12, 0.3, 0.12, 0.9, 0.24, z, dark); } }
  const SLED_TOP = 0.5;
  // 聖誕物品：禮物、襪子、星星、拐杖糖（和之後第 14、15 句同一批模型）/ the Christmas things (same models reused later)
  const things = [];
  { const gift = await loadProp('../tripo/glb/gift.glb', 0.95), star = await loadProp('../tripo/glb/star.glb', 0.75, { center: true }), cane = await loadProp('../tripo/glb/candycane.glb', 0.95, { center: true });
    const sock = new THREE.Group(), sk = stocking(); sk.scale.setScalar(1.5); sk.position.y = 0.55; sock.add(sk);
    const put = (obj, x, y, z, t0) => { obj.name = 'np-thing'; scene.add(obj); things.push({ obj, home: v3(NX + 1.9 + x, y, 0.3 + z), t0 }); };
    put(gift, -0.72, SLED_TOP, 0.05, 2.65); put(sock, 0.02, SLED_TOP + 0.62, 0.3, 3.32); put(star, 0.52, SLED_TOP + 0.4, -0.3, 4.6); put(cane, 1.12, SLED_TOP + 0.5, 0.35, 3.99); }
  const santa3 = await loadActor('Santa', '../tripo/glb/santa_rig.glb', SH3, ['idle', 'sad']); scene.add(santa3.root);
  const nf = addFace(santa3, 'santa', SH3);
  santa3.root.position.set(NX - 1.7, 0, 0.2); santa3.root.rotation.y = 0.3; santa3.play('idle', 0);
  const sArm = santa3.bones.RightArm.getWorldPosition(v3()).distanceTo(santa3.bones.RightForeArm.getWorldPosition(v3())) + santa3.bones.RightForeArm.getWorldPosition(v3()).distanceTo(santa3.bones.RightHand.getWorldPosition(v3()));
  // 大風雪：橫著飛的雪＋一團一團的白色雪塊從左邊壓過來 / the storm: sideways snow plus white cloud blocks sweeping in from the left
  const storm = snow(scene, { count: 2600, box: [44, 16, 30], center: [NX, 0, 2], speed: 2.6, wind: 17, size: 0.1, opacity: 0.95 });
  const clouds = Array.from({ length: 16 }, (_, i) => { const sz = 1.6 + (i * 37 % 10) * 0.16, m = new THREE.Mesh(new THREE.BoxGeometry(sz, sz * 0.8, sz), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false, roughness: 1 })); m.name = 'sky-cloud'; scene.add(m); return m; });
  const stormMark = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5, 3), new THREE.MeshBasicMaterial({ visible: false })); stormMark.name = 'sky-stormmark'; scene.add(stormMark);
  const CAM3 = v3(NX + 3.2, 2.2, 7.0), NEAR3 = v3(NX + 2.3, 2.35, 3.4), OUT3 = v3(NX + 14, 10, -1);   /* 飛過鏡頭前之後往右上遠處去（越飛越小），不朝鏡頭衝過來把畫面蓋住 / after passing the camera they fly up and away, never straight into the lens */
  const stormX = (tau) => NX - 20 + Math.max(0, tau - 1.0) * 11;
  let inNP = false;
  function northPole(t) {
    const tau = t - T3; inNP = t >= T3 && t < NP_END;
    np.visible = santa3.root.visible = storm.points.visible = inNP; ken.root.visible = sl.root.visible = !inNP;
    for (const th of things) th.obj.visible = inNP; for (const c of clouds) c.visible = false;
    if (!inNP) return;
    // ---- Santa ----
    const sadW = 0.55 * seg(tau, 5.5, 6.1); santa3.root.position.set(NX - 1.7, 0, 0.2); santa3.root.rotation.y = 0.3;
    santa3.play('idle', tau, { mix: { name: 'sad', t: tau, w: sadW } });
    const panic = 1 - seg(tau, 2.45, 2.85);
    if (panic > 0) for (const [side, sx] of [['Right', -1], ['Left', 1]]) {   /* Help!：兩手舉在胸前兩側、掌心朝前，上下急揮（手肘朝下，不靠近頭）/ both hands out in front, palms forward, shaking */
      const sh = santa3.bones[side + 'Arm'].getWorldPosition(tmpA), tgt = tmpB.copy(sh).add(v3(sx * 0.3, 0.02 + Math.sin(tau * 15 + (sx > 0 ? 1.4 : 0)) * 0.1, 0.62).multiplyScalar(sArm));
      armIK(santa3, side, tgt, v3(sx * 0.35, -1, -0.2), panic); orientHand(santa3, side, v3(sx * 0.15, 1, 0.25), v3(0, -0.1, 1), panic); }
    const reach = ease.io(seg(tau, 2.6, 3.0)) * (1 - seg(tau, 5.2, 5.6));
    if (reach > 0) { const sh = santa3.bones.LeftArm.getWorldPosition(tmpA), dir = tmpB.set(0.74, 0.24, 0.62).normalize();   /* 伸手想抓：往外往前、稍微往上（抬高會穿過頭）/ reaching out and forward, only slightly up */
      armIK(santa3, 'Left', tmpC.copy(sh).addScaledVector(dir, sArm * 0.96), v3(0.3, -1, -0.2), reach); orientHand(santa3, 'Left', dir, v3(0, -1, 0), reach); }
    // ---- 物品一個一個被吹走，飛過鏡頭前時放慢 / the things blow away one by one, slowing as they pass the camera ----
    let flying = null;
    for (const th of things) { const k = seg(tau, th.t0, th.t0 + 1.15), o = th.obj;
      if (k <= 0) { o.position.copy(th.home); o.rotation.set(0, th === things[2] ? 0.3 : 0, 0); const tremble = seg(tau, 1.6, th.t0); o.position.x += Math.sin(tau * 31 + th.t0) * 0.02 * tremble; continue; }
      const kk = k < 0.4 ? ease.out(k / 0.4) * 0.5 : k < 0.62 ? 0.5 + (k - 0.4) / 0.22 * 0.06 : 0.56 + ease.io((k - 0.62) / 0.38) * 0.44;
      if (kk < 0.5) { o.position.lerpVectors(th.home, NEAR3, kk * 2); o.position.y += Math.sin(kk * 2 * Math.PI) * 0.5; } else o.position.lerpVectors(NEAR3, OUT3, (kk - 0.5) * 2);
      o.rotation.set((tau - th.t0) * 2.2, (tau - th.t0) * 3.1, (tau - th.t0) * 1.3); o.visible = k < 1; if (k < 1) flying = o; }
    // ---- 看哪裡、表情 / look and expression ----
    if (tau >= 1.0 && tau < 2.7) santa3.lookAt(tmpA.set(stormX(tau) + 4, 3.2, 2), seg(tau, 1.0, 1.4) * (1 - seg(tau, 2.4, 2.7)), 45);
    else if (tau >= 2.7 && tau < 5.5 && flying) santa3.lookAt(flying.position, seg(tau, 2.7, 3.0), 45);
    else if (tau >= 5.6) santa3.lookAt(tmpA.set(NX + 1.9, 0.6, 0.3), seg(tau, 5.6, 6.2), 40);
    nf.set({ eyes: tau < 2.7 ? 'wide' : tau < 5.5 ? 'worried' : blinkAt(tau, 7) ? 'blink' : 'worried' });
    // ---- 風雪 / the storm ----
    const st = seg(tau, 1.0, 2.2); storm.points.visible = tau >= 0.95; storm.update(t);
    clouds.forEach((m, i) => { m.visible = tau >= 1.0 && tau < 6.4; if (!m.visible) return; const x = stormX(tau) - (i % 5) * 2.6 + Math.sin(i * 2.1) * 1.2; m.position.set(x, 1.2 + (i * 53 % 7) * 0.85, -4 + (i * 29 % 9) * 1.3); m.rotation.y = tau * 0.6 + i; m.material.opacity = 0.42 * (1 - seg(tau, 5.6, 6.4)); });
    stormMark.position.set(Math.min(stormX(tau), NX - 4.5), 3.2, 0);
    scene.fog.color.set('#eef3fa'); scene.fog.near = lerp(26, 6, st); scene.fog.far = lerp(110, 44, st);
  }

  // ---- 鏡頭 / camera ----
  const shots = [
    /* 遠景：下雪的校園、日出，鏡頭慢慢降下來 / wide: snowy campus at sunrise, camera descends */
    { t: 0, cam: (t) => { const k = ease.io(seg(t, 0, 3.4)); return [v3(9, 15, 30).lerp(v3(5.5, 7.5, 21), k), v3(-4, 6.5, -10).lerp(v3(-3, 5.5, -10), k)]; } },
    /* 第 1 句 cold：兩人正面中景，鏡頭跟著倒退 / the two walking toward camera, tracking back */
    { t: 3.4, cam: (t) => { const z = walkZ(t); return [v3(0.35, 1.75, z + 4.3), v3(0.05, 1.5, z)]; } },
    /* Ershui School：校名牌（上面有雪）/ the school sign with snow on it */
    { t: 5.7, cam: (t) => { const k = ease.io(seg(t, 5.7, 8.3)); return [v3(2.2, 6.4, 4.5).lerp(v3(1.1, 9.0, -2.6), k), v3(0.5, 9.2, -9)]; } },
    /* 停下來、水鈴往天上指 / they stop, Shuiling points at the sky */
    { t: 8.3, cam: (t) => [v3(-0.9 + (t - 8.3) * 0.05, 1.5, Z_END + 5.2), v3(0.25, 1.75, Z_END)] },
    /* 第 2 句：低角度仰拍，信從右上飄下來 / low angle, the letter drifts down from the upper right */
    { t: 10.8, cam: (t) => { const k = ease.io(seg(t, 11.4, 13.1)); return [v3(2.2 - k * 1.5, 1.7, Z_END + 8.2 - k * 3.0), v3(1.2 - k * 1.0, 1.95 - k * 0.5, Z_END + 1)]; } },
    /* Ken 把信拿到胸前，兩人低頭看 / Ken brings the letter to his chest, both look down */
    { t: 13.2, cam: (t) => [v3(0.3 - (t - 13.2) * 0.03, 1.7, Z_END + 4.5 - (t - 13.2) * 0.14), v3(0.05, 1.5, Z_END)] },
    /* a letter：信封特寫 / close-up of the envelope */
    { t: BEAT_L, cam: (t) => { const c = env.position; return [v3(c.x + 0.55, c.y + 0.3, c.z + 2.1 - seg(t, BEAT_L, BEAT_S) * 0.25), v3(c.x + 0.42, c.y + 0.16, c.z)]; } },
    /* Santa：蠟封大特寫 / extreme close-up of the wax seal */
    { t: BEAT_S, cam: (t) => { const c = env.position; return [v3(c.x + 0.12, c.y + 0.1, c.z + 0.95 - seg(t, BEAT_S, REACT) * 0.12), v3(c.x, c.y - 0.01, c.z)]; } },
    /* 兩人睜大眼睛互看 / wide-eyed, they look at each other */
    { t: REACT, cam: (t) => [v3(0.3, 1.8, Z_END + 3.5 - (t - REACT) * 0.1), v3(0.05, 1.6, Z_END)] },
    /* 鏡頭推進信裡 / push into the letter */
    { t: 19.9, cam: (t) => { const c = env.position, k = ease.io(seg(t, 19.9, T3)); return [v3(c.x + 0.3, c.y + 0.25, c.z + 2.0).lerp(v3(c.x, c.y + 0.02, c.z + 0.55), k), v3(c.x, c.y + 0.1 - k * 0.1, c.z)]; } },
    /* Help!：Santa 和雪橇上的聖誕物品 / Santa beside the sled of Christmas things */
    { t: T3, np: true, cam: (t) => [v3(NX + 0.5 - (t - T3) * 0.1, 2.4, 9.0), v3(NX + 0.1, 1.8, 0)] },
    /* a big snowstorm：風雪從左邊壓過來 / the storm rolls in from the left */
    { t: T3 + 1.0, np: true, cam: (t) => [v3(NX + 4.2, 1.7, 9.5 - (t - T3 - 1.0) * 0.2), v3(NX - 3.2, 2.9, -1)] },
    /* blew … away：物品一個一個飛過鏡頭 / the things fly past the camera one by one */
    { t: T3 + 2.6, np: true, cam: () => [CAM3.clone(), v3(NX + 1.6, 2.2, 0.5)] },
    /* 空的雪橇，Santa 垂頭 / the empty sled, Santa hangs his head */
    { t: T3 + 5.5, np: true, cam: (t) => [v3(NX + 0.3, 2.3, 7.8 - (t - T3 - 5.5) * 0.15), v3(NX - 0.2, 1.7, 0)] },
    /* 回到兩人：擔心 / back to the children, worried */
    { t: NP_END, cam: (t) => [v3(0.3, 1.9, Z_END + 4.3 - (t - NP_END) * 0.12), v3(0.05, 1.72, Z_END)] },
  ];
  function frame(t) {
    let sh = shots[0]; for (const s of shots) if (t >= s.t) sh = s;
    scene.fog.color.set('#dfe7f2'); scene.fog.near = 40; scene.fog.far = 130;
    act(t); northPole(t);
    const ox = inNP ? NX : 0; sun.position.set(ox - 22, 15, 24); sun.target.position.set(ox, 0, 0);
    const [p, l] = sh.cam(t); camera.position.copy(p); camera.lookAt(l); camera.fov = 36; camera.updateProjectionMatrix();
    sky.dome.position.copy(camera.position); scene.updateMatrixWorld(true);
  }
  const beatObj = (label) => label === 'Ershui School' ? signMesh : label === 'a letter' ? env : label === 'Santa' ? sealMark : label === 'a big snowstorm' ? stormMark : null;
  const faces = () => inNP ? [santa3.facePoint(v3())] : [ken.facePoint(v3()), sl.facePoint(v3())];
  const avoidObjs = (t) => t >= DRIFT0 && t < REACT ? [env] : [];
  // 接觸檢查：信拿在胸前時，兩手都要碰到信 / contact check: both hands touch the letter while it is held
  const noThrough = (t) => t >= CATCH - 0.05 && !inNP ? [['Ken–信', ken, env, 0.006]] : [];
  const gaps = (t) => { if (!inNP) return []; const B = things.filter(th => th.obj.visible).map(th => new THREE.Box3().setFromObject(th.obj)), out = []; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (B[i].intersectsBox(B[j])) { const x = B[i].clone().intersect(B[j]).getSize(v3()); out.push([`飛走的東西 ${i + 1}–${j + 1} 重疊`, Math.min(x.x, x.y, x.z), 0.05]); } return out; };
  const debug = () => ({ ENVG, ENV_W, ENV_T });
  const touch = (t) => !inNP && t >= HOLD + 0.1 ? [['Ken 右手碰到信', ken, 'Right', env], ['Ken 左手碰到信', ken, 'Left', env]] : [];
  const contacts = (t) => inNP ? [] : t >= HOLD + 0.1 ? [['Ken 右手–信', ken.proxy('RightHand'), env, 0.03], ['Ken 左手–信', ken.proxy('LeftHand'), env, 0.03]] : t >= CATCH && t < CATCH + 0.1 ? [['Ken 右手–信（接住）', ken.proxy('RightHand'), env, 0.05]] : [];
  function thermometer(g, x, y, a) {
    if (a <= 0) return; g.save(); g.globalAlpha = a; const P = 10;
    g.fillStyle = '#1f2a5a'; g.fillRect(x - P, y - P, P * 5, P * 20); g.fillStyle = '#f4f8ff'; g.fillRect(x, y, P * 3, P * 16);
    g.fillStyle = '#3b8be2'; g.fillRect(x + P, y + P * 11, P, P * 4); g.fillRect(x - P * 0.5, y + P * 15, P * 4, P * 3);
    g.font = 'bold 50px "Comic Relief"'; g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#1f2a5a'; g.strokeText('cold!', x - 30, y + P * 22.5); g.fillStyle = '#9fd8ff'; g.fillText('cold!', x - 30, y + P * 22.5);
    g.restore();
  }
  const scr = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const overlay = (g, t) => {
    thermometer(g, 1660, 150, seg(t, 3.6, 3.9) * (1 - seg(t, 5.4, 5.7)));
    const tau = t - T3;
    if (inNP) {
      windLines(g, t, { a: seg(tau, 1.0, 1.5) * 0.8 * (1 - seg(tau, 5.7, 6.5)), speed: 1100, dir: 1 });
      /* 箭頭：聖誕物品在這裡 → 被吹走了 / arrows: the Christmas things are here, then away they go */
      const [px, py] = scr(v3(NX + 1.9, 1.5, 0.3));
      arrow2d(g, px + 60, py - 330, px + 20, py - 120, { a: seg(tau, 0.25, 0.5) * (1 - seg(tau, 0.85, 1.0)), label: 'Christmas things' });
      arrow2d(g, W * 0.46, H * 0.4, W * 0.86, H * 0.16, { a: seg(tau, 4.3, 4.6) * (1 - seg(tau, 5.3, 5.5)), label: 'away!', color: '#7fe0ff' });
      /* 信紙邊框：表示這是信裡寫的事 / a letter-paper border marks this as what the letter says */
      g.save(); g.lineJoin = 'round'; g.strokeStyle = '#fbf4e2'; g.lineWidth = 44; g.strokeRect(22, 22, W - 44, H - 44); g.strokeStyle = '#c4282c'; g.lineWidth = 6; g.strokeRect(46, 46, W - 92, H - 92); g.restore();
    }
    const fl = Math.max(Math.sin(seg(t, T3 - 0.3, T3 + 0.35) * Math.PI), Math.sin(seg(t, NP_END - 0.3, NP_END + 0.3) * Math.PI));
    if (fl > 0.01) { g.save(); g.globalAlpha = fl; g.fillStyle = '#fffbe6'; g.fillRect(0, 0, W, H); g.restore(); }
  };
  const santa = await loadActor('Santa', '../tripo/glb/santa_rig.glb', 1.9, ['idle']); santa.play('idle', 0.4);   /* 單字卡圖示用新的 Santa 模型 / the word card uses the new Santa model */
  const santaIcon = iconOf(renderer, santa.root, { yaw: 0.35, pitch: 0.1, dist: 1.45 });
  return {
    dur: tl.dur, frame, faces, beatObj, overlay, avoidObjs, contacts, noThrough, gaps, touch, debug, rigged: () => inNP ? [santa3] : [ken, sl],
    cards: { Santa: santaIcon },
    title: (g, t) => {
      const a = clamp01(seg(t, 0.2, 0.8)) * (1 - seg(t, 2.6, 3.2)); if (a <= 0) return;
      g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 112px "Comic Relief"'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#1f2a5a'; g.strokeText('Ken and Shuiling', W / 2, 330); g.strokeText('Save Christmas', W / 2, 460);
      g.fillStyle = '#ffffff'; g.fillText('Ken and Shuiling', W / 2, 330); g.fillStyle = '#ffd23f'; g.fillText('Save Christmas', W / 2, 460);
      g.restore();
    },
  };
}
