// 第 8 幕新版（12/02 分鏡，第 22–24 句）：敲門 → 穿紅外套的大個子 Santa 進門、Ho ho ho → 謝謝孩子們 → 聖誕樹的燈由下往上亮
// Scene 8 (12/02 storyboard, lines 22–24): knock knock, Santa comes in, thank you kids, the Christmas tree lights up.
import * as THREE from 'three';
import { iconOf, ease, clamp01, arrow2d, W, H } from '../engine/kit.js';
import { loadProp } from '../engine/models.js';
import { loadActor } from '../engine/cast.js';
import { addFace, blinkAt } from '../engine/face.js';
import { armIK, orientHand, bend } from '../engine/rig.js';
import { solveSideGrip, sideGrip } from '../engine/hold.js';
import { bodyHits, propHits, handGap } from '../engine/solid.js';
import { closedBag, wearBag } from '../engine/wear.js';
import { buildCabinRoom, ROOM } from '../engine/cabinroom.js';
import { buildHearth, FP } from './s07n.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

export async function setup({ S, tl }) {
  const { scene, camera, renderer } = S; scene.background = new THREE.Color('#0d1226');
  const room = buildCabinRoom(scene), HE = await buildHearth(scene), { hook, log } = HE; HE.frost.visible = false;
  // 第 21 句掛好的襪子 / the stocking hung in line 21
  const sock = await loadProp('../tripo/glb/stocking.glb', 0.7, { center: true }); sock.name = 'stocking'; scene.add(sock); sock.position.set(hook.x - 0.055 * 0.7, hook.y - 0.3 - 0.02, hook.z + sock.userData.size.z / 2 + 0.015);
  // 聖誕樹和上面的燈 / the tree and its lights
  const TH = 3.3, TREE = v3(-3.9, 0, -2.6), tree = await loadProp('../tripo/glb/xmastree.glb', TH); tree.position.copy(TREE); tree.name = 'xmastree'; scene.add(tree); scene.updateMatrixWorld(true);
  let tmesh; tree.traverse(o => { if (o.isMesh) tmesh = o; }); tmesh.material.emissive = new THREE.Color('#ffffff'); tmesh.material.emissiveMap = tmesh.material.map; tmesh.material.emissiveIntensity = 0;
  const bulbs = []; { const rc = new THREE.Raycaster(), cols = ['#ffe36a', '#ff6a5a', '#6ad0ff', '#8dff8a', '#ffb0f0'];
    for (let i = 0; i < 64; i++) { const y = TH * (0.34 + 0.56 * ((i * 0.618) % 1)), a = -0.5 + (i * 2.399) % 3.9, from = v3(TREE.x + Math.cos(a) * 3, y, TREE.z + Math.sin(a) * 3 + 0); rc.set(from, v3(TREE.x - from.x, 0, TREE.z - from.z).normalize()); const h = rc.intersectObject(tmesh, false)[0]; if (!h) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), new THREE.MeshBasicMaterial({ color: '#3a3a3a' })); m.position.copy(h.point); m.name = 'sky-bulb'; scene.add(m); bulbs.push({ m, y: y / TH, c: new THREE.Color(cols[i % 5]).multiplyScalar(2.4), ph: i * 1.7 }); } }
  const OFF = new THREE.Color(0.23, 0.23, 0.23);   /* 不可以用 Vector3 當顏色：Color.copy(Vector3) 會變 NaN，bloom 會擴散成一大塊黑 / never copy a Vector3 into a Color */
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,180,1)'); r.addColorStop(0.35, 'rgba(255,210,90,0.55)'); r.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();   /* 圓形柔光，不是方塊 / a soft round glow */
  const starGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(1.3, 1.1, 0.7), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); starGlow.position.set(TREE.x, TH * 0.945, TREE.z + 0.06); starGlow.name = 'sky-starglow'; scene.add(starGlow);
  const treeLight = new THREE.PointLight('#ffe9b0', 0, 9, 1.3); treeLight.position.set(TREE.x - 0.6, 2.0, TREE.z + 1.4); scene.add(treeLight);

  const KH = 2.2, SH = 2.55, NH = 3.25;
  const ken = await loadActor('Ken', '../tripo/glb/ken_rig.glb', KH, ['idle']), sl = await loadActor('Shuiling', '../tripo/glb/shuiling_rig.glb', SH, ['idle']), santa = await loadActor('Santa', '../tripo/glb/santa_rig.glb', NH, ['idle', 'walk']);
  scene.add(ken.root, sl.root, santa.root); const kf = addFace(ken, 'ken', KH), sf = addFace(sl, 'shuiling', SH), nf = addFace(santa, 'santa', NH);
  const kbagW = await closedBag(0.32, null, '#e8792a', '#24305e'), sbagW = await closedBag(0.34, '#8fe08a', '#5aa65a', '#2f5d3a'); kbagW.name = 'kbag-worn'; sbagW.name = 'sbag-worn';
  const kWear = wearBag(ken, kbagW, { bot: 0.76, top: 1.08, mid: 0.88, strapTop: 1.10, sx: 0.14, color: '#f2c14e' }), sWear = wearBag(sl, sbagW, { bot: 0.78, top: 1.12, mid: 0.90, strapTop: 1.19, sx: 0.14, color: '#2f5d3a' });
  // 找回來的禮物和星星 / the gift and the star they found
  const gift = await loadProp('../tripo/glb/gift.glb', 0.5, { center: true }); gift.name = 'gift'; scene.add(gift); const GIFTG = solveSideGrip(ken, gift, { wrap: false, splay: 45, y: 0.03, z: -0.06 });
  const star = await loadProp('../tripo/glb/star.glb', 0.6, { center: true }); star.name = 'star'; scene.add(star); { const g = star.children[0]; g.scale.z *= 1.5; g.position.z *= 1.5; }
  /* 水鈴拿星星：搜尋握的高度、前後、離胸口多遠，挑 0 穿透又碰得到的 / search the star grip for no penetration with contact */
  let STARG = null, STARF = 0.55, STARY = -0.2; { let best = 1e9; sl.root.position.set(0, 0, 0); sl.root.rotation.set(0, 0, 0);
    for (const y of [0.14, 0.08, 0.02]) for (const z of [0.0, 0.05, 0.1]) { let G; try { G = solveSideGrip(sl, star, { wrap: false, splay: 50, y, z }); } catch (e) { continue; }
      for (const fwd of [0.5, 0.56, 0.62]) for (const hy of [-0.14, -0.2, -0.26]) { let n = 0, gp = 0; for (const it of [0, 1.7, 3.4]) { sl.play('idle', it); star.rotation.set(0, 0, 0); star.position.copy(sl.bones.Spine2.getWorldPosition(v3())).add(v3(0, hy, fwd)); star.updateMatrixWorld(true); sideGrip(sl, star, G, 1); sl.inner.updateWorldMatrix(true, true); n = Math.max(n, propHits(sl, star).n); gp = Math.max(gp, handGap(sl, 'Left', star), handGap(sl, 'Right', star)); }
        const sc = n * 10 + gp * 300 + bodyHits([sl], 3).length * 50; if (sc < best) { best = sc; STARG = G; STARF = fwd; STARY = hy; } } } sl.play('idle', 0); }

  // ---- 時間 / times ----
  const K1 = 0.5, K2 = 1.22, OPEN0 = 2.55, WALK0 = 4.35, ARRIVE = 6.1, HO = [6.5, 7.25, 7.9], CUT_B = 2.5, CUT_C = 6.3, CUT_D = 9.6, CUT_E = 12.5, CUT_F = 16.7, POINT = 17.0, CUT_G = 18.9, LIT0 = 19.0, LIT1 = 21.1, CUT_H = 21.7, END = tl.dur;
  const up = v3(0, 1, 0), tA = v3(), tB = v3(), tC = v3();
  const KP = v3(0.75, 0, 0.35), SP = v3(-0.55, 0, 0.6), NP = v3(2.95, 0, 0.45), KYAW = 1.25, SYAW = 1.2, NYAW = -1.25;
  const vN = santa.strideSpeed('walk'), dN = santa.clips.walk.duration;
  const chest = (ch, fwd, upY, out) => ch.bones.Spine2.getWorldPosition(out).add(tC.set(0, upY, fwd).applyAxisAngle(up, ch.root.rotation.y));
  // Santa 兩手放在肚子前：往前找到手不穿進肚子的最近距離 / hands in front of the belly: the nearest distance with no penetration
  santa.root.position.copy(NP); santa.root.rotation.set(0, NYAW, 0); const belly = (fwd, k = 1, bob = 0) => { for (const [s, sx] of [['Left', 1], ['Right', -1]]) { const p = chest(santa, fwd, -0.42 + bob, tA).add(tB.set(sx * 0.3, 0, 0).applyAxisAngle(up, santa.root.rotation.y)); armIK(santa, s, p, v3(sx * 0.8, -0.6, -0.2).applyAxisAngle(up, santa.root.rotation.y), k); orientHand(santa, s, v3(-sx * 0.7, -0.3, 0.2).applyAxisAngle(up, santa.root.rotation.y), v3(0, 0, -1).applyAxisAngle(up, santa.root.rotation.y), k); } };
  let BELLY = 0.75; for (let f = 0.3; f < 0.8; f += 0.03) { santa.play('idle', 0); belly(f); if (!bodyHits([santa], 3).length) { BELLY = f + 0.01; break; } }

  function act(t) {
    const bk = blinkAt(t, 1), bs = blinkAt(t, 4); let kE = 'open', kM = 'smile', sE = 'open', sM = 'smile', nE = 'open';
    const knock = Math.max(Math.exp(-Math.max(0, t - K1) * 9) * (t >= K1 ? 1 : 0), Math.exp(-Math.max(0, t - K2) * 9) * (t >= K2 ? 1 : 0)), doorK = ease.io(seg(t, OPEN0, OPEN0 + 0.7));
    room.set({ warm: 1, door: doorK + knock * 0.025 * Math.sin(t * 70), t, firePos: v3(FP.x, 0.9, log.z + 0.5) }); HE.fire.update(t, 1);
    // 兩人 / the children
    const lookTree = ease.io(seg(t, POINT + 0.2, POINT + 0.7)), treeYaw = (c) => Math.atan2(TREE.x - c.root.position.x, TREE.z - c.root.position.z);
    const turn = ease.io(seg(t, K1 + 0.15, K1 + 0.6)), hop = Math.sin(seg(t, K1 + 0.05, K1 + 0.4) * Math.PI) * 0.08, have = t >= CUT_E;
    for (const [c, P, yaw, ph] of [[ken, KP, KYAW, 0], [sl, SP, SYAW, 0.7]]) { c.root.position.copy(P); c.root.position.y = hop; c.root.rotation.set(0, 0, 0); c.root.rotation.y = lerp(lerp(-0.5, yaw, turn), treeYaw(c) + (c === ken ? 0.35 : 0.25), lookTree); c.play('idle', t + ph); }
    gift.visible = star.visible = have;
    if (have) { const lift = ease.io(seg(t, CUT_E + 0.3, CUT_E + 0.9)) * 0.1 + Math.max(0, Math.sin((t - CUT_E) * 5)) * 0.03 * seg(t, CUT_E + 0.9, CUT_E + 1.2) * (1 - seg(t, CUT_F - 0.4, CUT_F));
      gift.rotation.set(0, ken.root.rotation.y, 0); gift.position.copy(chest(ken, 0.58, -0.24 + lift, v3())); gift.updateMatrixWorld(true); sideGrip(ken, gift, GIFTG, 1);
      star.rotation.set(0, sl.root.rotation.y, 0); star.position.copy(chest(sl, STARF, STARY + lift, v3())); star.updateMatrixWorld(true); if (STARG) sideGrip(sl, star, STARG, 1); }
    // Santa
    let nPos = v3(6.9, 0, 0.6), nYaw = -Math.PI / 2, walkW = 0, nT = t;
    if (t >= WALK0) { const L = 5.75 - NP.x, T1 = WALK0 + L / vN; const k = clamp01((t - WALK0) / (T1 - WALK0)); nPos = v3(lerp(5.75, NP.x, k), 0, lerp(0.6, NP.z, k)); walkW = 1 - ease.io(seg(t, T1 - 0.2, T1 + 0.3)); nT = Math.min(t, T1) - WALK0; nYaw = lerp(-Math.PI / 2, NYAW, ease.io(seg(t, T1 - 0.4, T1 + 0.2))); }
    else if (t >= OPEN0 - 0.2) nPos = v3(5.75, 0, 0.6);
    santa.root.position.copy(nPos); santa.root.rotation.set(0, nYaw, 0); santa.root.visible = t >= OPEN0 - 0.2;
    santa.play('idle', t, { mix: { name: 'walk', t: ((nT % dN) + dN) % dN, w: walkW } });
    const ho = HO.reduce((a, h) => Math.max(a, t >= h ? Math.sin(seg(t, h, h + 0.5) * Math.PI) : 0), 0), hoOn = ease.io(seg(t, HO[0] - 0.35, HO[0])) * (1 - ease.io(seg(t, 8.7, 9.2)));
    if (hoOn > 0) { santa.root.position.y = ho * 0.07; bend(santa, 'Spine1', v3(1, 0, 0).applyAxisAngle(up, nYaw), -0.12 * ho); belly(BELLY, hoOn, ho * 0.05); }
    const talk = t >= CUT_D && t < CUT_F ? 1 : 0;
    if (talk) { const bow = ease.io(seg(t, CUT_D, CUT_D + 0.6)) * (1 - ease.io(seg(t, 12.0, 12.5))) * 0.22, nod = Math.sin(t * 7.5) * 0.03 * (t < 11.6 || (t > 12.6 && t < 16.2) ? 1 : 0); bend(santa, 'Spine', v3(1, 0, 0).applyAxisAngle(up, nYaw), bow); bend(santa, 'Head', v3(1, 0, 0).applyAxisAngle(up, nYaw), nod);
      const open = ease.io(seg(t, 12.6, 13.2)) * (1 - ease.io(seg(t, CUT_F - 0.5, CUT_F))); if (open > 0) for (const [s, sx] of [['Left', 1], ['Right', -1]]) { const sh = santa.bones[s + 'Arm'].getWorldPosition(tA), d = v3(sx * 0.8, -0.05, 0.6).normalize().applyAxisAngle(up, nYaw); armIK(santa, s, tB.copy(sh).addScaledVector(d, 0.62), v3(0, -1, -0.2), open); orientHand(santa, s, d, v3(0, 0.3, 1).applyAxisAngle(up, nYaw), open); } }   /* 張開雙手 / arms open wide */
    const pt = ease.io(seg(t, POINT, POINT + 0.4)) * (1 - ease.io(seg(t, CUT_H - 0.3, CUT_H + 0.3)));
    if (pt > 0) { const sh = santa.bones.RightArm.getWorldPosition(tA), d = tB.copy(TREE).setY(2.2).sub(sh).normalize(); d.y = Math.min(d.y, 0.2); d.normalize(); armIK(santa, 'Right', tC.copy(sh).addScaledVector(d, 0.66), v3(0, -1, 0), pt); orientHand(santa, 'Right', d, v3(0, -1, 0), pt); }   /* 樹在他的右前方，用右手指 / the tree is to his front right */
    // 看哪裡 / where they look
    const door = v3(5.2, 1.9, 0.6), nFace = santa.facePoint(v3());
    for (const c of [ken, sl]) { if (lookTree > 0) { c.lookAt(v3(TREE.x, 2.3, TREE.z), 1, 35, 6, 20); } else c.lookAt(t < OPEN0 ? door : nFace, turn, 35, 6, 20); }
    if (lookTree > 0) { santa.lookAt(v3(TREE.x, 2.4, TREE.z), lookTree, 40); } else if (t >= ARRIVE - 0.3) santa.lookAt(ken.facePoint(tA).lerp(sl.facePoint(tB), 0.5 + 0.5 * Math.sin(t * 0.9)), seg(t, ARRIVE - 0.3, ARRIVE + 0.2), 35, 14);
    // 樹的燈 / the tree lights
    const lit = seg(t, LIT0, LIT1), level = 0.3 + lit * 0.66; for (const b of bulbs) { const on = lit > 0 && b.y <= level; b.m.material.color.copy(on ? b.c : OFF).multiplyScalar(on ? 0.8 + 0.2 * Math.sin(t * 5 + b.ph) : 1); }
    const starOn = ease.io(seg(t, LIT1 - 0.15, LIT1 + 0.3)); starGlow.material.opacity = starOn * (0.85 + 0.15 * Math.sin(t * 6)); starGlow.scale.setScalar(0.8 + starOn * 0.3); starGlow.quaternion.copy(camera.quaternion); treeLight.intensity = lit * 9 + starOn * 4; tmesh.material.emissiveIntensity = lit * 0.3;
    // 表情 / faces
    if (t < OPEN0) { kE = sE = t > K1 ? 'wide' : 'open'; kM = sM = t > K1 ? 'o' : 'smile'; } else if (t < ARRIVE) { kE = sE = 'wide'; kM = sM = 'open'; } else if (t < CUT_G) { kE = sE = 'happy'; kM = sM = 'open'; } else { kE = sE = t < LIT1 ? 'wide' : 'happy'; kM = sM = 'open'; }
    nE = hoOn > 0.3 || t >= CUT_E ? 'happy' : blinkAt(t, 7) ? 'blink' : 'open';
    kf.set({ eyes: kE === 'open' && bk ? 'blink' : kE, mouth: kM }); sf.set({ eyes: sE === 'open' && bs ? 'blink' : sE, mouth: sM }); nf.set({ eyes: nE });
    kWear.update(true); sWear.update(true);
  }

  // ---- 鏡頭 / camera ----
  const shots = [
    { t: 0, cam: (t) => [v3(-2.6, 1.9, 4.6 - t * 0.1), v3(2.6, 1.6, 0.4)] },                                           /* 敲門：兩人轉頭 / knock knock */
    { t: CUT_B, cam: (t) => [v3(-0.9, 1.7, 5.4 - (t - CUT_B) * 0.08), v3(3.3, 1.75, 0.4)] },                             /* 門打開，大個子進來 / the door opens, the big man comes in */
    { t: CUT_C, cam: (t) => [v3(1.7, 1.95, 6.4 - (t - CUT_C) * 0.1), v3(1.75, 1.75, 0.4)] },                              /* Ho, ho, ho! */
    { t: CUT_D, cam: (t) => [v3(2.1, 2.0, 5.3 - (t - CUT_D) * 0.06), v3(2.25, 1.95, 0.4)] },                               /* 謝謝孩子們（Seedance 說話鏡頭的位置）/ thank you, kids */
    { t: CUT_E, cam: (t) => [v3(1.0, 1.9, 7.0 - (t - CUT_E) * 0.08), v3(1.15, 1.6, 0.3)] },                              /* 大家都能過聖誕節 / everyone can have a merry Christmas */
    { t: CUT_F, cam: (t) => [v3(0.6, 2.1, 8.4), v3(-0.1, 1.75, -0.9)] },                                                   /* Look! */
    { t: CUT_G, cam: (t) => [v3(-1.5 - (t - CUT_G) * 0.08, 1.9, 2.9), v3(-3.8, 1.75, -2.6)] },                              /* 燈由下往上亮 / the lights come on, bottom to top */
    { t: CUT_H, cam: (t) => [v3(-0.1, 2.3, 9.0 - (t - CUT_H) * 0.12), v3(-0.5, 1.7, -1.2)] },                               /* 全景 / everyone together */
  ];
  function frame(t) {
    let sh = shots[0]; for (const s of shots) if (t >= s.t) sh = s;
    act(t); const [p, l] = sh.cam(t); camera.position.copy(p); camera.lookAt(l); camera.fov = 36; camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
  }
  const treeMark = new THREE.Mesh(new THREE.BoxGeometry(2.1, TH, 0.2), new THREE.MeshBasicMaterial({ visible: false })); treeMark.position.copy(TREE).setY(TH / 2); treeMark.name = 'sky-mark'; scene.add(treeMark);
  const beatObj = (l) => l === 'Christmas tree' ? treeMark : null;
  const faces = () => [ken, sl, santa].filter(c => c.root.visible && v3(0, 0, 1).applyAxisAngle(up, c.root.rotation.y).dot(camera.position.clone().sub(c.root.position)) > 0).map(c => c.facePoint(v3()));
  const avoidObjs = (t) => t >= CUT_F ? [treeMark] : [];
  const noThrough = (t) => [['Ken–背上的背包', ken, kbagW, 0.02], ['水鈴–背上的背包', sl, sbagW, 0.02], ...(gift.visible ? [['Ken–禮物', ken, gift, 0.01], ['水鈴–星星', sl, star, 0.01]] : [])];
  const gaps = (t) => [['Ken 背包離背', kWear.gap, 0.058], ['水鈴 背包離背', sWear.gap, 0.05], ...(santa.root.visible ? [['Santa 離 Ken', Math.max(0, 1.5 - santa.root.position.distanceTo(ken.root.position)), 0.01]] : [])];
  const touch = (t) => gift.visible ? [['Ken 右手碰到禮物', ken, 'Right', gift, 0.025], ['Ken 左手碰到禮物', ken, 'Left', gift, 0.025], ['水鈴右手碰到星星', sl, 'Right', star, 0.025], ['水鈴左手碰到星星', sl, 'Left', star, 0.025]] : [];
  const scr = (p) => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, q.z]; };
  const word = (g, s, x, y, a, { fs = 76, fill = '#fff', stroke: st = '#1f2a5a', rot = 0 } = {}) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `bold ${fs}px "Comic Relief"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = fs * 0.18; g.strokeStyle = st; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  const overlay = (g, t) => {
    { const [x, y] = scr(v3(5.0, 2.7, 0.6)); for (const [k0, dx, r] of [[K1, -150, -0.12], [K2, 60, 0.1]]) word(g, 'Knock!', x + dx - 330, y + (k0 === K2 ? 110 : 0), seg(t, k0, k0 + 0.08) * (1 - seg(t, CUT_B - 0.35, CUT_B - 0.1)), { fs: 96 + 30 * Math.exp(-Math.max(0, t - k0) * 8), fill: '#ffe36a', stroke: '#7a2d12', rot: r }); }
    if (t >= ARRIVE - 0.9 && t < CUT_C) { const a = seg(t, ARRIVE - 0.7, ARRIVE - 0.4) * (1 - seg(t, CUT_C - 0.2, CUT_C)), [x0, y0] = scr(santa.root.position.clone().add(v3(0.9, 0.05, 0))), [, y1] = scr(santa.root.position.clone().add(v3(0.9, NH, 0))); arrow2d(g, x0 + 30, (y0 + y1) / 2, x0 + 30, y1, { a }); arrow2d(g, x0 + 30, (y0 + y1) / 2, x0 + 30, y0, { a }); word(g, 'big!', x0 + 140, (y0 + y1) / 2 + 20, a, { fs: 80 }); }
    HO.forEach((h, i) => { const [x, y] = scr(santa.facePoint(v3()).add(v3(0, 1.0, 0))); word(g, 'Ho!', x - 360 + i * 150, Math.max(150, y - 10) + 60 - i * 46, seg(t, h, h + 0.1) * (1 - seg(t, 8.7, 9.1)), { fs: 96 + i * 14, fill: '#ff6a5a', stroke: '#5a0f14', rot: -0.15 + i * 0.12 }); });
    if (t >= CUT_F && t < CUT_G) { const [x, y] = scr(v3(TREE.x, 3.2, TREE.z)); word(g, 'Look!', x + 260, y - 30, seg(t, POINT, POINT + 0.2) * (1 - seg(t, CUT_G - 0.25, CUT_G)), { fs: 110, fill: '#ffe36a', stroke: '#7a2d12' }); }
    if (t >= CUT_H + 0.4) { const a = seg(t, CUT_H + 0.4, CUT_H + 0.9); g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.font = 'bold 120px "Comic Relief"'; g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = '#7a1230'; g.strokeText('Merry Christmas!', W / 2, 190); g.fillStyle = '#ffd23f'; g.fillText('Merry Christmas!', W / 2, 190); g.restore(); }
  };
  const treeIcon = iconOf(renderer, await loadProp('../tripo/glb/xmastree.glb', 1.7), { yaw: 0.2, pitch: 0.05, dist: 2.0 });
  return { dur: tl.dur, frame, faces, beatObj, overlay, avoidObjs, noThrough, gaps, touch, rigged: () => [ken, sl, santa].filter(c => c.root.visible), cards: { 'Christmas tree': treeIcon }, debug: () => ({ BELLY, bulbs: bulbs.length, STARG: !!STARG, vN }) };
}
