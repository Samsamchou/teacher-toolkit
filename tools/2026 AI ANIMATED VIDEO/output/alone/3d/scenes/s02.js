// s02 — Chorus 1（全曲 22.8–46.5 s；本地秒 t＝全曲秒 − 22.8）同學傳訊息、畫卡片 → 連線
//   #5  22.8 → Kai（K2）坐在床上睡不著，窗外月亮、牆上時鐘一直走｜24.8 Angela（A2）在家檯燈下拿著她畫的卡片
//   #6  26.8 → Kai 的手機亮了（K3 笑），訊息泡泡：Angela 的卡片；他頭上的光點往窗外射出第一條線
//   #7  28.7（副歌第 1 次） → 線飛出窗外 → 空拍：Kai 家和 Angela 家兩顆光點連起來（2 人）★ alone 大圖卡
//   #8  31.1（副歌第 2 次） → Mandy、Luke 揮手，頭上亮起光點 → 空拍 4 顆光點連線（4 人）
//   #9  33.7 → 分割畫面：左＝白天的教室（10:00 a.m.）、右＝夜晚的房間（10:00 p.m.）
//   #10 36.7 → 空拍拉高：點和點離得很遠，線沒有斷
//   #11 38.56（副歌第 3 次） → 同學站在 Kai 家門外，朝他亮著的窗戶揮手，三條線連進窗裡 → 房間裡的 Kai 看到窗外三顆光點（5 人）
//   #12 41.1（副歌第 4 次） → 月曆五天打勾 → 天亮：Kai（K4）背書包站在門口揮手，同學在門外等他 → 天亮的空拍，學校也亮起來（6）→ 淡出
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, makeChar, camAt, valAt, lightRig, W, H } from '../engine/world.js';
import { kaiRoom, classroom, town, lightNet, box, glowTex, BED, PLACES, DESK } from './sets.js';

const S0 = 22.8, DUR = 23.7, M = '../../models/';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });

export async function setup({ renderer }) {
  // ════════ R. Kai 的臥室 / bedroom ════════
  const R = new THREE.Scene(); R.background = C('#141a33');
  const room = kaiRoom(R); const rL = lightRig(R);
  rL.key.color.set('#9fb6ff'); rL.key.intensity = 1.5; rL.key.position.set(-.5, 4.5, -7); rL.key.target.position.set(1.4, .4, -.8);
  rL.hemi.color.set('#8a9ad0'); rL.hemi.groundColor.set('#3a3040'); rL.hemi.intensity = .75; rL.rim.intensity = 0;
  const rCam = new THREE.PerspectiveCamera(36, 16 / 9, .02, 300);
  const kai = await makeChar(M, { K2: 'K2.glb', K3: 'K3.glb' }, { default: .9 }); R.add(kai);
  const bx = BED.x, KP = V(bx, BED.top - .01, -1.42), HEAD = V(bx, 1.5, -1.42);
  const phoneL = new THREE.PointLight('#bfe0ff', 0, .9, 2); R.add(phoneL);
  const net = lightNet(R, { size: .22, width: .008 });
  net.point('kai', HEAD); net.point('win', V(-.4, 2.3, -9)); net.line('kai', 'win');
  [['wa', -.75], ['wb', -.4], ['wc', -.05]].forEach(([id, x]) => { net.point(id, V(x, 1.35, -2.6), '#ffd27a'); net.line('kai', id); });

  // ════════ A. Angela 的書桌角落 / Angela's desk corner ════════
  const A = new THREE.Scene(); A.background = C('#2a2238');
  { const wl = std('#c9a58a'); A.add(box(6, 3, .1, wl, 0, 1.5, -1.2), box(.1, 3, 6, wl, -2.2, 1.5, 1.2)); const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), std('#8a6a56')); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; A.add(fl);
    const wd = std('#9a7452'); A.add(box(1.3, .05, .6, wd, .95, .72, -.8), box(.05, .72, .55, wd, .35, .36, -.8), box(.05, .72, .55, wd, 1.55, .36, -.8));
    // 桌上的色筆和紙 / pens and paper on the desk
    ['#e0475a', '#f2c230', '#3a7ad8', '#4aa84a'].forEach((c, i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .16, 8), std(c)); p.rotation.set(Math.PI / 2, 0, .4 + i * .35); p.position.set(.75 + i * .07, .76, -.72 + i * .03); A.add(p); });
    A.add(box(.3, .004, .22, std('#fffdf6'), 1.15, .748, -.78));
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(.07, .12, .14, 16, 1, true), std('#ffe9c0', { side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: 1.3 })); sh.position.set(1.42, 1.08, -.95); A.add(sh); A.add(box(.02, .28, .02, std('#444'), 1.42, .88, -.95));
    const lp = new THREE.PointLight('#ffc98a', 2.2, 5, 2); lp.position.set(1.3, 1.05, -.7); lp.castShadow = true; A.add(lp);
    // 牆上的畫（三張小圖畫紙）/ kid drawings on the wall
    [['#ffd9d9', -.9], ['#d9ecff', -.35], ['#e3ffd9', .2]].forEach(([c, x], i) => A.add(box(.36, .28, .01, std(c), x, 1.75 + (i % 2) * .08, -1.14)));
    A.add(new THREE.HemisphereLight('#8a84b8', '#3a2a30', .8)); }
  const ang = await makeChar(M, { A2: 'A2.glb' }, { default: 1.45 }); A.add(ang);
  const aL = { fill: new THREE.PointLight('#ffe8d0', 0, 4, 2) }; A.add(aL.fill);
  const aCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 100);
  const netA = lightNet(A, { size: .24 }); netA.point('ang', V(-.1, 1.83, -.3), '#ffb070');

  // ════════ K. 教室（白天；分割畫面左半）/ classroom for the split screen ════════
  const K = new THREE.Scene(); K.background = C('#cfe8ff');
  const cls = classroom(K); const kCam = new THREE.PerspectiveCamera(34, 16 / 9, .05, 200);
  const kids = await makeChar(M, { A2: 'A2.glb' }, { default: 1.45 }); K.add(kids);
  const kM = await makeChar(M, { M1: 'M1.glb' }, { default: 1.45 }); K.add(kM); const kLu = await makeChar(M, { L1: 'L1.glb' }, { default: 1.45 }); K.add(kLu);
  cls.desks.forEach(d => { if (d.r === 0) d.obj.visible = false; });
  // 教室牆上的鐘 / classroom clock (10:00)
  { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.strokeStyle = '#5a4636'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillStyle = '#5a4636'; g.beginPath(); g.arc(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95, 6, 0, 7); g.fill(); }
    g.lineCap = 'round'; g.lineWidth = 12; const ha = 10 / 12 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(ha) * 55, 128 + Math.sin(ha) * 55); g.stroke();
    g.strokeStyle = '#c8352e'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 43); g.stroke(); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.CircleGeometry(.24, 40), new THREE.MeshStandardMaterial({ map: tx, transparent: true })); m.position.set(-1.9, 2.3, -4.42); K.add(m); }

  // ════════ T. 夜晚小鎮 / the night town ════════
  const T = new THREE.Scene(); T.background = C('#0e1430'); T.fog = new THREE.Fog('#121a3a', 60, 240);
  const tw = town(T); const tCam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 900);
  const big = lightNet(T, { size: 5.5, width: .13 }); const UP = V(0, 6.2, 0);
  for (const [id, p] of Object.entries(PLACES)) big.point(id, p.clone().add(id === 'school' ? V(0, 11, 0) : UP), id === 'kai' ? '#9fd0ff' : '#ffe08a');
  [['kai', 'angela'], ['kai', 'mandy'], ['kai', 'luke'], ['angela', 'luke'], ['angela', 'mandy'], ['kai', 'mate5'], ['mandy', 'mate5'], ['kai', 'school'], ['mandy', 'school'], ['angela', 'school'], ['luke', 'mate5']].forEach(([a, b]) => big.line(a, b));
  // 地面上的同學（共用三個模型，換位置）/ the three classmates on the ground, re-placed per shot
  const gA = await makeChar(M, { A2: 'A2.glb' }, { default: 1.45 }); T.add(gA); const gM = await makeChar(M, { M1: 'M1.glb' }, { default: 1.45 }); T.add(gM); const gL = await makeChar(M, { L1: 'L1.glb' }, { default: 1.45 }); T.add(gL);
  // Kai 家的門、門階；左前窗＝Kai 的房間，固定亮著 / Kai's front door and step; the front-left window is his room, always lit
  const KH = tw.houses.kai, kw = KH.userData.wins[0]; kw.material.color.set('#ffd890'); kw.material.emissive.set('#ffc870'); kw.userData.on = true;
  KH.add(box(1.02, 2.1, .02, std('#2a2030'), 0, 1.05, 2.012));
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2.0), new THREE.MeshBasicMaterial({ color: '#ffdcae' })); hall.position.set(0, 1.0, 2.026); hall.visible = false; KH.add(hall);
  const doorG = new THREE.Group(); doorG.position.set(-.45, 0, 2.045); KH.add(doorG); doorG.add(box(.9, 2.0, .05, std('#5a3d2e'), .45, 1.0, 0), box(.05, .05, .06, std('#e0c060', { metalness: .6, roughness: .3 }), .8, 1.0, .04));
  KH.add(box(1.5, .12, .7, std('#8a8490'), 0, .06, 2.37));
  const k4 = await makeChar(M, { K4: 'K4.glb' }, { default: 1.45 }); T.add(k4);
  const DOOR = V(0, .12, 2.4), WINP = V(-1, 1.76, 2.07);
  const glow = (h, k) => h.userData.wins.forEach(m => { if (m.userData.on) m.material.emissiveIntensity = k; });
  // 把三個同學放到定點、面向 target；頭上的光點跟著 / place the three classmates facing a target, head dots follow
  function placeKids(spots, target, dot = .5) { ['hA', 'hM', 'hL'].forEach(id => heads.pts[id].base = dot); spots.forEach(([g, pose, x, z, id]) => { g.setPose(pose); g.position.set(x, 0, z); g.rotation.y = Math.atan2(target.x - x, target.z - z);
    heads.pts[id].p.set(x, 1.85, z); heads.pts[id].s.position.copy(heads.pts[id].p); }); }
  const setUp = p => { heads.pts.up.p.copy(p); heads.pts.up.s.position.copy(p); };
  const warm = new THREE.PointLight('#ffd9a8', 0, 9, 1.6); T.add(warm); const warm2 = new THREE.PointLight('#cfe0ff', 0, 9, 1.6); T.add(warm2);
  const heads = lightNet(T, { size: .5, width: .015 }); ['hA', 'hM', 'hL'].forEach(id => heads.point(id, V(0, 0, 0)));
  heads.point('up', V(0, 5.5, 0), '#9fd0ff'); ['hA', 'hM', 'hL'].forEach(id => heads.line(id, 'up'));

  const post = makePost(renderer, T, tCam);
  const stash = document.createElement('canvas'); stash.width = 960; stash.height = 1080; const sctx = stash.getContext('2d'); let split = false;
  const fillR = (k, col = '#dfe6ff', d = 4) => { rL.fill.position.copy(rCam.position).add(V(0, .2, 0)); rL.fill.intensity = k; rL.fill.distance = d; rL.fill.color.set(col); };
  const keys = []; let bubble = null;
  const NIGHT = { bg: '#0e1430', fog: '#121a3a' };
  const ON = { kai: 0, angela: 30.3, mandy: 31.7, luke: 32.0, mate5: 40.2, school: 44.9 };
  const GROW = { 'kai-angela': [29.4, 30.3], 'kai-mandy': [32.4, 33.1], 'kai-luke': [32.5, 33.2], 'angela-luke': [32.8, 33.5], 'angela-mandy': [36.9, 37.8],
    'kai-mate5': [40.2, 41.0], 'mandy-mate5': [44.3, 44.9], 'kai-school': [44.4, 45.0], 'mandy-school': [44.6, 45.2], 'angela-school': [44.7, 45.3], 'luke-mate5': [44.9, 45.5] };

  const Z0 = { K2: -1.24, K3: -1.24 };
  // 換姿勢＋把被子披到這個姿勢的腿上 / swap the pose and drape the blanket over that pose's legs
  function lay(n) { kai.setPose(n); if (n) room.drape(n, kai.pose(n), Z0[n]); else room.drape('flat', null, -1.25); }
  function roomBase(st) { post.set({ scene: R, camera: rCam }); room.cal.draw(0); room.lamp.intensity = .9; phoneL.intensity = 0; kai.position.copy(KP); kai.rotation.y = -.12; room.clk.draw(11.5 + (st - 22.8) * .45); }
  function aerial(st, keysCam, dawn = 0) {
    post.set({ scene: T, camera: tCam }); gA.setPose(null); gM.setPose(null); gL.setPose(null); warm.intensity = 0; warm2.intensity = 0;
    heads.update(st, {}, {}); big.update(st, ON, GROW);
    const bg = C(NIGHT.bg).lerp(C('#f2a78a'), dawn * .75), fg = C(NIGHT.fog).lerp(C('#e8a890'), dawn * .7); T.background = bg; T.fog.color.copy(fg);
    tw.hemi.intensity = 1.5 + 1.6 * dawn; tw.moonL.color.set(dawn > .1 ? '#ffd9b0' : '#9fb4ff'); tw.moonL.intensity = 1.8 + 1.2 * dawn;
    const look = camAt(tCam, keysCam, st);
    post.set({ focus: tCam.position.distanceTo(look), aperture: .0002, maxblur: .002, bloom: .95 - .35 * dawn, threshold: .5 + .25 * dawn, radius: .6 });
  }

  function frame(t, st) {
    keys.length = 0; bubble = null; split = false; glow(tw.houses.mandy, 1.4); glow(KH, 1.4); doorG.rotation.y = 0; hall.visible = false; k4.setPose(null); ['hA', 'hM', 'hL'].forEach(id => heads.pts[id].base = .5);
    if (st < 26.8) keys.push('night', 'forever'); else if (st < 28.7) keys.push('together'); else if (st < 31.1) keys.push('alone');
    else if (st >= 33.7 && st < 36.6) keys.push('anywhere', 'whenever'); else if (st >= 36.6 && st < 38.56) keys.push('apart');
    post.set({ sat: 1, tint: '#ffffff', vig: .35, fade: st > 45.6 ? clamp((st - 45.6) / .8) : 0, fadeCol: '#0a0d1e', t: st, aperture: .0015, maxblur: .006, bloom: .6, threshold: .8, radius: .5 });

    if (st < 24.8) {   // ── #5a 睡不著：窗外月亮、時鐘 / awake: the moon outside, the clock running
      roomBase(st); lay('K2'); net.update(st, { kai: 0 }, {}); room.moon.position.set(7.6, 4.9, -30); room.moonDisc.position.set(7.6, 4.9, -29.9);
      camAt(rCam, [[22.8, [-1.5, 1.35, 1.25], [.45, 1.15, -1.6], 40, 'cut'], [24.8, [-1.35, 1.32, 1.05], [.5, 1.15, -1.6], 38]], st);
      fillR(1.5, '#dfe6ff', 7); post.set({ focus: rCam.position.distanceTo(KP), aperture: .0012 });
    } else if (st < 26.8) {   // ── #5b Angela 在家拿著她畫的卡片 / Angela at home with the card she drew
      post.set({ scene: A, camera: aCam }); ang.setPose('A2'); ang.position.set(-.1, 0, -.3); ang.rotation.y = .25;
      netA.update(st, { ang: 25.3 }, {});
      camAt(aCam, [[24.8, [-.55, 1.2, 2.35], [.25, 1.02, -.3], 34, 'cut'], [26.8, [-.5, 1.18, 2.15], [.25, 1.02, -.3], 32]], st);
      aL.fill.position.copy(aCam.position); aL.fill.intensity = 5; aL.fill.distance = 7;
      post.set({ focus: aCam.position.distanceTo(V(-.1, 1.1, -.3)), aperture: .002, bloom: .55, threshold: .82, tint: '#fff4e6' });
    } else if (st < 29.4) {   // ── #6＋#7 前半：手機亮了、笑了；第一條線往窗外飛 / the phone lights up; the first line flies out of the window
      roomBase(st); lay('K3'); phoneL.intensity = .4 * clamp((st - 26.8) / .3); phoneL.position.set(bx - .12, 1.12, -1.25);
      net.update(st, { kai: 0 }, { 'kai-win': [27.9, 29.3] });
      if (st < 28.7) { camAt(rCam, [[26.8, [bx - .8, 1.12, -.1], [bx - .12, 1.0, -1.4], 34, 'cut'], [28.7, [bx - .72, 1.1, -.22], [bx - .12, 1.02, -1.4], 32]], st);
        const p = V(bx - .1, 1.22, -1.28).project(rCam); bubble = { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, k: clamp((st - 27.05) / .35), out: clamp((28.7 - st) / .2) }; fillR(.8, '#e6ebff', 3);
        post.set({ focus: rCam.position.distanceTo(V(bx, 1.0, -1.35)), aperture: .0022 });
      } else { camAt(rCam, [[28.7, [-.5, 1.45, 1.7], [1.15, 1.25, -1.7], 42, 'cut'], [29.4, [-.4, 1.45, 1.5], [1.1, 1.3, -1.7], 41]], st); fillR(1.3, '#dfe6ff', 7);
        post.set({ focus: rCam.position.distanceTo(HEAD), aperture: .001 }); }
    } else if (st < 31.1) {   // ── #7 後半：空拍，兩顆光點連起來（2 人）/ aerial: two dots joined
      aerial(st, [[29.4, [3, 20, 24], [8.5, 11.5, -5], 42, 'cut'], [31.1, [4, 23, 27], [8.5, 11, -5], 42]]);
    } else if (st < 32.4) {   // ── #8a Mandy、Luke 揮手，頭上亮起光點 / Mandy and Luke wave; their dots light up
      post.set({ scene: T, camera: tCam }); big.update(st, ON, GROW); gA.setPose(null);
      const B = PLACES.mandy; gM.setPose('M1'); gM.position.set(B.x - .55, 0, B.z + 3.4); gM.rotation.y = .12; gL.setPose('L1'); gL.position.set(B.x + .6, 0, B.z + 3.5); gL.rotation.y = -.12;
      heads.pts.hM.p.set(B.x - .55, 1.85, B.z + 3.4); heads.pts.hL.p.set(B.x + .6, 1.85, B.z + 3.5); heads.pts.hM.s.position.copy(heads.pts.hM.p); heads.pts.hL.s.position.copy(heads.pts.hL.p);
      heads.update(st, { hM: 31.45, hL: 31.75 }, {});
      glow(tw.houses.mandy, .22);   // 背後的窗調暗，不搶人物 / dim the window behind them
      warm.position.set(B.x, 1.6, B.z + 6.2); warm.intensity = 7; warm2.position.set(B.x - 2.5, 2.5, B.z + 4.5); warm2.intensity = 2.5;
      T.background = C(NIGHT.bg); T.fog.color.set(NIGHT.fog); tw.hemi.intensity = 1.5; tw.moonL.intensity = 1.8; tw.moonL.color.set('#9fb4ff');
      camAt(tCam, [[31.1, [B.x + .45, 1.25, B.z + 7.0], [B.x + .5, 1.2, B.z + 3.4], 34, 'cut'], [32.4, [B.x + .4, 1.25, B.z + 6.7], [B.x + .5, 1.22, B.z + 3.4], 33]], st);
      post.set({ focus: tCam.position.distanceTo(V(B.x, 1.2, B.z + 3.4)), aperture: .0018, maxblur: .006, bloom: .4, threshold: .92 });
    } else if (st < 33.7) {   // ── #8b 空拍：4 顆光點（4 人）/ aerial: four dots
      aerial(st, [[32.4, [0, 34, 40], [0, 5, -1], 42, 'cut'], [33.7, [0, 37, 43], [0, 5, -1], 42]]);
    } else if (st < 36.6) {   // ── #9 分割畫面：左＝白天教室、右＝夜晚房間 / split screen: day classroom | night bedroom
      // 先渲染教室，存下中間 960 px 當左半 / render the classroom first and keep its centre strip
      post.set({ scene: K, camera: kCam, sat: 1.05, tint: '#fff8ee', bloom: .35, threshold: .9 });
      const d = cls.desks.find(d => d.r === 1 && d.c === 1), ch = V(d.x, 0, d.z);
      kids.setPose('A2'); kids.position.set(ch.x - .05, 0, ch.z - .75); kids.rotation.y = Math.PI + .1;
      kM.setPose('M1'); kM.position.set(ch.x - .85, 0, ch.z - .5); kM.rotation.y = Math.PI - .15; kLu.setPose('L1'); kLu.position.set(ch.x + .78, 0, ch.z - .45); kLu.rotation.y = Math.PI + .25;
      camAt(kCam, [[33.7, [ch.x - .1, 1.3, ch.z - 4.3], [ch.x - .05, 1.05, ch.z - .6], 34, 'cut'], [36.6, [ch.x - .1, 1.3, ch.z - 4.0], [ch.x - .05, 1.05, ch.z - .6], 34]], st);
      kCam.clearViewOffset(); kCam.updateProjectionMatrix();
      post.set({ focus: kCam.position.distanceTo(V(ch.x, 1.1, ch.z - .6)), aperture: .0012 }); post.render(); sctx.drawImage(renderer.domElement, 480, 0, 960, 1080, 0, 0, 960, 1080); split = true;
      // 再渲染房間，主角平移到右半中央 / then the bedroom, shifted so Kai sits in the middle of the right half
      roomBase(st); room.clk.draw(10); lay('K3'); phoneL.intensity = .4; phoneL.position.set(bx - .12, 1.12, -1.25); net.update(st, { kai: 0 }, { 'kai-win': [0, .1] });
      camAt(rCam, [[33.7, [bx - 1.0, 1.15, .15], [bx - .05, 1.02, -1.4], 36, 'cut'], [36.6, [bx - .92, 1.13, .0], [bx - .05, 1.03, -1.4], 35]], st);
      rCam.setViewOffset(W, H, -480, 0, W, H); rCam.updateProjectionMatrix(); fillR(.8, '#e6ebff', 3);
      post.set({ sat: 1, tint: '#ffffff', bloom: .6, threshold: .8, focus: rCam.position.distanceTo(V(bx, 1.0, -1.35)), aperture: .0018 });
    } else if (st < 38.56) {  // ── #10 空拍拉高：離得很遠，線沒有斷 / pull up: far apart, the lines hold
      aerial(st, [[36.6, [0, 40, 46], [0, 3, -3], 42, 'cut'], [38.56, [0, 72, 70], [0, 0, -5], 42]]);
    } else if (st < 40.0) {   // ── #11a 同學站在 Kai 家門外，朝他亮著的窗戶揮手；三條線連到窗裡 Kai 的光點 / the classmates wave at Kai's lit window; three lines reach his dot
      post.set({ scene: T, camera: tCam }); big.update(st, {}, {}); glow(KH, .5);
      placeKids([[gA, 'A2', .45, 2.95, 'hA'], [gM, 'M1', .0, 3.75, 'hM'], [gL, 'L1', .8, 4.5, 'hL']], WINP); setUp(WINP);
      heads.update(st, { hA: 0, hM: 0, hL: 0, up: 0 }, { 'hA-up': [38.9, 39.6], 'hM-up': [39.0, 39.7], 'hL-up': [39.1, 39.8] });
      warm.position.set(-.6, 2.2, 3.6); warm.intensity = 9; warm2.position.set(-2.6, 2.0, 4.6); warm2.intensity = 3;
      T.background = C(NIGHT.bg); T.fog.color.set(NIGHT.fog); tw.hemi.intensity = 1.5; tw.moonL.intensity = 1.8; tw.moonL.color.set('#9fb4ff');
      camAt(tCam, [[38.56, [-3.5, 1.4, 3.75], [.41, 1.3, 2.92], 40, 'cut'], [40.0, [-3.35, 1.4, 3.72], [.41, 1.32, 2.92], 39]], st);
      post.set({ focus: tCam.position.distanceTo(V(.3, 1.2, 3.6)), aperture: .0012, maxblur: .005, bloom: .5, threshold: .85 });
    } else if (st < 41.1) {   // ── #11b 房間裡：Kai 看到窗外三顆光點，線連進來（5 人）/ Kai sees three dots at the window
      roomBase(st); lay('K3'); phoneL.intensity = .4; phoneL.position.set(bx - .12, 1.12, -1.25); room.porch.intensity = 3;
      net.update(st, { kai: 0, wa: 0, wb: 0, wc: 0 }, { 'kai-wa': [40.0, 40.6], 'kai-wb': [40.05, 40.7], 'kai-wc': [40.1, 40.8] });
      camAt(rCam, [[40.0, [.2, 1.45, 1.7], [.75, 1.2, -1.8], 42, 'cut'], [41.1, [.3, 1.43, 1.5], [.75, 1.2, -1.8], 41]], st); fillR(1.3, '#e6ebff', 7);
      post.set({ focus: rCam.position.distanceTo(HEAD), aperture: .001 });
    } else if (st < 42.5) {   // ── #12a 月曆：五天一格一格打勾 / the calendar: five days ticked off
      roomBase(st); lay(null); net.update(st, {}, {}); room.cal.draw(clamp((st - 41.2) / 1.1) * 5); room.porch.intensity = 0;
      camAt(rCam, [[41.1, [.55, 1.5, -.75], [.82, 1.5, -1.935], 30, 'cut'], [42.5, [.6, 1.5, -.9], [.82, 1.5, -1.935], 29]], st); fillR(1.6, '#fff4e0', 3);
      post.set({ focus: rCam.position.distanceTo(V(.82, 1.5, -1.935)), aperture: .001, bloom: .35, threshold: .9 });
    } else if (st < 44.3) {   // ── #12b 天亮：Kai 背著書包站在門口揮手，同學在門外等他 / morning: Kai at his door with his school bag, friends waiting
      post.set({ scene: T, camera: tCam }); big.update(st, {}, {}); glow(KH, .25); doorG.rotation.y = -1.75; hall.visible = true;
      const dawn = .6 + .2 * prog(st, 42.5, 44.3), CAM = V(4.6, 1.6, 5.4);
      k4.setPose('K4'); k4.position.copy(DOOR); k4.rotation.y = Math.atan2(CAM.x - .6 - DOOR.x, CAM.z - DOOR.z);
      placeKids([[gA, 'A2', 1.2, 3.9, 'hA'], [gM, 'M1', 2.6, 2.95, 'hM'], [gL, 'L1', 3.4, 3.5, 'hL']], DOOR, .2); setUp(V(DOOR.x, 1.98, DOOR.z));
      heads.update(st, { hA: 0, hM: 0, hL: 0, up: 42.6 }, { 'hA-up': [42.9, 43.5], 'hM-up': [43.0, 43.6], 'hL-up': [43.1, 43.7] });
      T.background = C(NIGHT.bg).lerp(C('#f2a78a'), dawn * .75); T.fog.color.copy(C(NIGHT.fog).lerp(C('#e8a890'), dawn * .7));
      tw.hemi.intensity = 1.5 + 1.6 * dawn; tw.moonL.color.set('#ffd9b0'); tw.moonL.intensity = 1.8 + 1.2 * dawn;
      warm.position.set(3.0, 2.3, 4.6); warm.intensity = 12; warm2.position.set(.6, 2.2, 3.2); warm2.intensity = 4;
      camAt(tCam, [[42.5, [4.6, 1.6, 5.4], [.35, 1.05, 2.6], 33, 'cut'], [44.3, [4.4, 1.58, 5.25], [.3, 1.08, 2.6], 31]], st);
      post.set({ focus: tCam.position.distanceTo(V(DOOR.x, 1.2, DOOR.z)), aperture: .0016, maxblur: .006, bloom: .4, threshold: .9, tint: '#fff2e2' });
    } else {                  // ── #12c 天亮的空拍：學校也亮起來，6 顆光點連成網 / dawn aerial: the school lights up, six dots
      const dawn = lerp(.75, 1, ease(prog(st, 44.3, 45.4)));
      aerial(st, [[44.3, [2, 30, 44], [-2, 6, -8], 44, 'cut'], [46.5, [2, 42, 54], [-2, 5, -9], 44]], dawn);
    }
    post.render();
  }
  // 分割畫面的左半＋分隔線＋時間標籤（畫在字幕底下）/ the left half, divider and time tags, under the subtitles
  function under(c, st) {
    if (!split) return; c.drawImage(stash, 0, 0); c.fillStyle = '#fff4d8'; c.fillRect(956, 0, 8, 1080);
    const tag = (x, txt, bg, fg) => { c.font = '800 46px "Comic Relief",sans-serif'; const w = c.measureText(txt).width + 56; c.fillStyle = bg; c.beginPath(); c.roundRect(x, 742, w, 70, 35); c.fill(); c.fillStyle = fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, x + 28, 779); };
    tag(40, '10:00 a.m.', 'rgba(255,236,170,.95)', '#5a3a1a'); tag(1004, '10:00 p.m.', 'rgba(40,52,110,.92)', '#e6ecff');
  }
  // 訊息泡泡：Angela 畫的卡片（在手機上方彈出）/ the message bubble with Angela's card, popping above the phone
  function overlay(c, t, st) {
    if (!bubble || bubble.k <= 0) return; const k = bubble.k, s = (k < 1 ? .3 + .85 * Math.sin(k * Math.PI / 2) * (1 + .2 * Math.sin(k * Math.PI)) : 1) * (.9 + .1 * bubble.out);
    const bw = 400, bh = 290, x = clamp(bubble.x - 520, 40, 1000), y = clamp(bubble.y - 330, 330, 520);
    c.save(); c.globalAlpha = Math.min(1, k * 2) * bubble.out; c.translate(x + bw / 2, y + bh / 2); c.scale(s, s); c.translate(-bw / 2, -bh / 2);
    c.shadowColor = 'rgba(10,10,30,.5)'; c.shadowBlur = 24; c.shadowOffsetY = 8; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, 0, bw, bh, 34); c.fill();
    c.beginPath(); c.moveTo(bw - 70, bh - 4); c.lineTo(bw - 10, bh + 46); c.lineTo(bw - 130, bh - 4); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#e8743a'; c.font = '800 34px "Comic Relief",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Angela', 30, 38);
    c.fillStyle = '#fff7df'; c.strokeStyle = '#e3d2a8'; c.lineWidth = 3; c.beginPath(); c.roundRect(30, 66, bw - 60, 196, 12); c.fill(); c.stroke();
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(92, 126, 26, 0, 7); c.fill(); c.strokeStyle = '#f2c230'; c.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(92 + Math.cos(a) * 34, 126 + Math.sin(a) * 34); c.lineTo(92 + Math.cos(a) * 46, 126 + Math.sin(a) * 46); c.stroke(); }
    const hx = bw - 96, hy = 132, hs = 62 * (1 + .06 * Math.sin(st * 7)); c.fillStyle = '#e0475a'; c.beginPath(); c.moveTo(hx, hy + hs * .3); c.bezierCurveTo(hx - hs * .6, hy - hs * .2, hx - hs * .4, hy - hs * .75, hx, hy - hs * .38); c.bezierCurveTo(hx + hs * .4, hy - hs * .75, hx + hs * .6, hy - hs * .2, hx, hy + hs * .3); c.fill();
    c.fillStyle = '#3a2a3a'; c.font = '800 40px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.fillText('Get well soon!', bw / 2, 222); c.restore();
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay, under };
}
