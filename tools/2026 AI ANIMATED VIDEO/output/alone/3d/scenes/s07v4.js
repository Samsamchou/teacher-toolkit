// s07v4 — v4 136.0–155.5：第 29–32 句。Angela 搬家 → 視訊 → 月台重逢。每句：準備 → 動作 → 停住 → 反應。
//   第 29 句：白天的街上，搬家貨車和轎車開走；Kai 追著車跑、慢下來 → 搖手、抱住自己 → 車窗裡 Angela 手掌貼著玻璃回頭看 → Kai 還抱著自己 → 張開手、大揮手
//   第 30 句：新家（紙箱、捲起的地毯）：Angela 坐在紙箱上縮著抱住自己、掉眼淚（搖頭、抱緊）→ 矮桌上的平板亮了（Kai 來電）→ 抬頭 → 對著螢幕做手勢 → 張手笑
//   第 31 句：視訊畫面：一格（Angela）→ 兩格（＋Kai）→ 九格（全班＋老師）：每人先抱住自己 → 同時張開手 → 大揮手
//   第 32 句：火車站月台：Angela 帶著行李箱東張西望、搖手、抱住自己 → 抬頭看見朋友 → 從朋友那排的後面跑過去、站進中間 → 全員做手勢 → 張手牽成一排
// 12/02 全片檢查後修正：抱自己改成雙手真的貼在對側上臂、前臂一前一後不互穿；車窗畫玻璃、手指併攏貼平往下滑；眼淚半透明沿臉頰；第 32 句時間重排
// 12/05 第三輪（老師 12/03）：場景自己的抱姿（hugPose／hugW／HPC／ARC）拿掉，全部改用引擎 chorus 內建的抱自己（hugTarget：先停在正前方再貼上、放開先往前抬，至少 0.35 秒）；
//   要抱久一點的地方用 hugChorus（chorus 時間在「抱好」時停住）；月台牽手改 holdPt＋chorus clasp（真實並排牽法，牽著的手跟拍子輕擺），拿掉 grip()；
//   整排偶數位置晚 0.06 秒；表情：張嘴笑只留給第 8 段 Together again，這裡平常閉嘴微笑／平靜，難過照舊
import { THREE, V, C, prog, ease, lerp, clamp, camAt, W, H } from '../engine/world.js';
import { street4, homeSet, makePost4, makePanels, prop, box, std, canvasTex, setEnv, put } from './sets4.js';
import { loadActor, measureSit, sitAt, standAt, face, word, keepCards, boxPen, worldTurn, bodyDir, bodyPt, headDir, gaze, handTrack, ramp, selfPen, reach, fingers, chorus, armsOut, breath, palmPos, restOnThigh, waveOut, chest, mouthAt, holdPt } from '../engine/act4.js';
const S0 = 136.0, DUR = 19.5, UP = V(0, 1, 0);
const CW0 = 138.9, RUN0 = 153.5, RUN1 = 154.22, RH = 277;   /* RH：九格每一列的高度 */   /* 車窗鏡頭開始；第 32 句 Angela 開始跑、跑到 */
export async function setup({ renderer }) {
  keepCards([3, 5]);
  const cam = new THREE.PerspectiveCamera(38, 16 / 9, .03, 300), keys = [], panels = makePanels(renderer), T6 = () => window.T6 || {};
  const HUG = { in: .62, chestR: .15, down: .07 };
  // ── 街上（第 29 句）──
  const ST = new THREE.Scene(); const street = await street4(ST, renderer), kai = await loadActor(ST, 'KT', ['idle', 'run', 'wave']);
  const car = await prop('O07', 4.1, 'z'), truck = await prop('O08', 5.6, 'z'); ST.add(car, truck); const SW = .06, LANE = 5.7;   /* 人行道高度、車道 z */
  // ── 車窗（第 29 句中段）：車門板＋窗框＋玻璃，Angela 坐在裡面 ──
  const CW = new THREE.Scene(); CW.background = C('#2a2f3a'); setEnv(renderer, CW, .5); const ang = await loadActor(CW, 'ALTT', ['idle', 'sit']); measureSit(ang);
  const WX = .46, Y0 = .58, Y1 = 1.12, CWB = [];
  /* 車門：和街上那台車同色（淡銀藍、金屬漆），上亮下暗的漸層＋腰線圓條＋車門縫，看得出是同一台車的側面，不是牆上的窗框（12/03 第二輪） */
  const bodyTx = canvasTex(64, 256, c => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#e6edf6'); g.addColorStop(.45, '#c7d2e0'); g.addColorStop(.62, '#aab8ca'); g.addColorStop(1, '#7f8ea3'); c.fillStyle = g; c.fillRect(0, 0, 64, 256); });
  { const body = new THREE.MeshStandardMaterial({ color: '#b9c6d8', map: bodyTx.tx, roughness: .3, metalness: .45 }), wx = WX, y0 = Y0, y1 = Y1, trim = std('#1f2530', { roughness: .5 });
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 3, 20), body); belt.rotation.z = Math.PI / 2; belt.position.set(0, y0 - .04, .062); CW.add(belt);
    const seam = std('#4a5566', { roughness: .6 }); for (const sx of [1.0, -1.08]) CW.add(box(.01, y0 - .08, .066, seam, sx, (y0 - .08) / 2 + .02, .031), box(.01, .5, .066, seam, sx, y1 + .25, .031));
    CW.add(box(3, .015, .066, seam, 0, .14, .031));
    CW.add(box(3, y0, .06, body, 0, y0 / 2, .03), box(3, .5, .06, body, 0, y1 + .25, .03), box(1.5 - wx, y1 - y0, .06, body, -(1.5 + wx) / 2, (y0 + y1) / 2, .03), box(1.5 - wx, y1 - y0, .06, body, (1.5 + wx) / 2, (y0 + y1) / 2, .03));
    CW.add(box(2 * wx + .06, .03, .08, trim, 0, y0, .03), box(2 * wx + .06, .03, .08, trim, 0, y1, .03), box(.03, y1 - y0, .08, trim, -wx, (y0 + y1) / 2, .03), box(.03, y1 - y0, .08, trim, wx, (y0 + y1) / 2, .03), box(.16, .03, .05, std('#d8dde6', { roughness: .3, metalness: .6 }), .62, y0 - .12, .07));
    /* 玻璃：淡淡的藍＋兩條斜的反光，最後才畫（renderOrder 大、不寫深度），頭髮透明片才不會排錯 */
    const gl = canvasTex(256, 160, c => { c.clearRect(0, 0, 256, 160); c.fillStyle = 'rgba(205,230,255,.10)'; c.fillRect(0, 0, 256, 160); c.save(); c.translate(128, 80); c.rotate(-.55);
      const st = (x, w, a) => { const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - w, -200, 2 * w, 400); };
      st(-95, 16, .34); st(-62, 6, .26); st(88, 10, .2); c.restore(); });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2 * wx, y1 - y0), new THREE.MeshBasicMaterial({ map: gl.tx, transparent: true, depthWrite: false, toneMapped: false }));
    glass.position.set(0, (y0 + y1) / 2, .012); glass.renderOrder = 20; glass.userData.noAO = true; CW.add(glass);
    CW.add(box(1.2, ang.sit.h, .5, std('#3a3f4c'), 0, ang.sit.h / 2, -.42), box(1.2, .7, .12, std('#3a3f4c'), -.0, ang.sit.h + .35, -.78), box(3, 2, .05, std('#20242d'), 0, 1, -1.0));
    CW.add(new THREE.HemisphereLight('#dfeaff', '#55585f', 1.3)); const sun = new THREE.DirectionalLight('#fff0d2', 2.2); sun.position.set(1.5, 3, 4); CW.add(sun);
    const bx = (name, cx, cy, cz, w, h, d) => ({ name, c: V(cx, cy, cz), X: V(1, 0, 0), up: V(0, 1, 0), nz: V(0, 0, 1), hw: w / 2, hh: h / 2, th: d });
    CWB.push(bx('door', 0, y0 / 2, .03, 3, y0, .06), bx('sill', 0, y0, .03, 2 * wx + .06, .03, .08), bx('postL', -wx, (y0 + y1) / 2, .03, .03, y1 - y0, .08), bx('postR', wx, (y0 + y1) / 2, .03, .03, y1 - y0, .08)); }
  /* 手貼玻璃的霧印＋往下滑留下的淡淡痕跡：一看就知道手是壓在玻璃上（不是在揮手） */
  const fogT = canvasTex(128, 128, c => { c.clearRect(0, 0, 128, 128); const g = c.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(235,245,255,.55)'); g.addColorStop(.55, 'rgba(235,245,255,.3)'); g.addColorStop(1, 'rgba(235,245,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const trT = canvasTex(32, 128, c => { c.clearRect(0, 0, 32, 128); const g = c.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, 'rgba(235,245,255,0)'); g.addColorStop(.5, 'rgba(235,245,255,.22)'); g.addColorStop(1, 'rgba(235,245,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 128); });
  const fogM = (tx) => new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false });
  const fog = new THREE.Mesh(new THREE.PlaneGeometry(.12, .15), fogM(fogT.tx)), trail = new THREE.Mesh(new THREE.PlaneGeometry(.075, 1), fogM(trT.tx)); fog.renderOrder = trail.renderOrder = 21; fog.userData.noAO = trail.userData.noAO = true; CW.add(fog, trail);   /* noAO：不進 AO 的深度圖，不然會印出方框 */
  const GLASS = { name: 'glass', c: V(0, .85, .022), X: V(1, 0, 0), up: V(0, 1, 0), nz: V(0, 0, 1), hw: .46, hh: .27, th: .02 };
  // ── 新家（第 30 句）──
  const HM = new THREE.Scene(); HM.background = C('#101833'); const home = await homeSet(HM, renderer, { wall: '#bcd0c4', curtain: '#f6e2b8' }), an2 = await loadActor(HM, 'ALTT', ['idle', 'sit']); measureSit(an2);
  const seatBox = await prop('P10', an2.sit.h); put(HM, seatBox, -.1, 0, .05, .12); put(HM, await prop('R17', 1.25), 1.45, 0, -.55, -.3); put(HM, await prop('R20', 1.3, 'x'), -1.35, 0, .55, .5); put(HM, await prop('R19', 1.5), 1.95, 0, .35); const tbl = put(HM, await prop('R18', .3), -.1, 0, 1.0);
  const pad = await prop('P09', .26); pad.position.set(-.1, .3, 1.02); pad.rotation.set(-.3, Math.PI, 0, 'YXZ'); HM.add(pad);
  const scr = canvasTex(480, 640, (c, w, h, k = 0) => { c.fillStyle = '#0c1018'; c.fillRect(0, 0, w, h); if (k <= 0) return; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe2ff'); g.addColorStop(1, '#eaf5ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3a7ad8'; c.beginPath(); c.roundRect(110, 400, 260, 260, 60); c.fill(); c.fillStyle = '#f2c9a8'; c.beginPath(); c.arc(240, 300, 120, 0, 7); c.fill(); c.fillStyle = '#2a1a14'; c.beginPath(); c.arc(240, 262, 124, Math.PI, 0); c.fill(); c.fillStyle = '#3a2a2a'; for (const e of [-44, 44]) { c.beginPath(); c.arc(240 + e, 312, 13, 0, 7); c.fill(); } c.strokeStyle = '#a0463a'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.arc(240, 340, 42, .25, Math.PI - .25); c.stroke();
    c.fillStyle = '#2f9a4a'; c.beginPath(); c.arc(240, 90, 54, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '800 54px "Comic Relief"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Kai', 240, 92); });
  const scrM = new THREE.Mesh(new THREE.PlaneGeometry(pad.dim.x * .86, pad.dim.y * .86), new THREE.MeshBasicMaterial({ map: scr.tx, toneMapped: false })); scrM.position.set(0, pad.dim.y / 2, pad.dim.z / 2 + .002); pad.add(scrM); const padL = new THREE.PointLight('#cfe6ff', 0, 2, 2); padL.position.set(-.1, .5, .8); HM.add(padL);
  let scrNow = -1; const setScr = k => { if (k !== scrNow) { scr.draw(k); scrNow = k; } };
  // ── 視訊格（第 31 句）：九個人各站在自己顏色的牆前 ──
  const VG = new THREE.Scene(); VG.background = C('#12151f'); setEnv(renderer, VG, .45); VG.add(new THREE.HemisphereLight('#f4f6ff', '#6a6660', 1.25)); { const d = new THREE.DirectionalLight('#fff2dc', 1.6); d.position.set(1.5, 3, 4); VG.add(d); }
  const GRID = [['ALTT', '#bcd0c4', 'Angela'], ['KT', '#7f93bd', 'Kai'], ['MT', '#f0d9a0', 'Mandy'], ['LT', '#dfeaf6', 'Luke'], ['TT', '#f4ead6', 'Teacher'], ['C1T', '#d9c4ec', ''], ['C2T', '#f2c0b4', ''], ['B1T', '#cfe6c8', ''], ['B2T', '#f6e2b8', '']], GA = [];
  for (const [i, [c, col]] of GRID.entries()) { const A = await loadActor(VG, c, ['idle', 'wave']); if (c === 'C2T') A.hug = HUG; GA.push(A); }
  const gWall = box(5, 3.2, .1, std('#ffffff', { roughness: .95 }), 0, 1.6, -1.1); VG.add(gWall, box(5, .1, 4, std('#c9a27a'), 0, -.05, .5));
  // ── 月台（第 32 句）──
  const PL = new THREE.Scene(); PL.background = C('#bfe0ff'); setEnv(renderer, PL, .45); PL.fog = new THREE.Fog('#dcefff', 18, 70);
  { PL.add(new THREE.HemisphereLight('#eaf6ff', '#a89a76', 1.2)); const sun = new THREE.DirectionalLight('#fff0d2', 2.4); sun.position.set(-5, 9, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -4, near: .5, far: 40 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; PL.add(sun, sun.target);
    const fl = box(40, .4, 13, std('#cfc6b6', { roughness: .95 }), 0, -.2, 4); PL.add(fl, box(40, .012, .22, std('#f2c230'), 0, .006, -1.9), box(40, .3, .3, std('#9a9288'), 0, -.15, -2.5), box(60, .1, 3, std('#6a6258'), 0, -.75, -4));
    for (let i = -3; i <= 3; i++) PL.add(box(.22, 3.2, .22, std('#5a7a8a', { roughness: .6 }), i * 4.2 + 2.1, 1.6, 7.6)); PL.add(box(40, .16, 12, std('#e8eef2', { roughness: .8 }), 0, 3.28, 3.2), box(40, 3.3, .12, std('#f1e9d8', { roughness: .95 }), 0, 1.65, 9.2));
    const sign = canvasTex(640, 200, c => { c.fillStyle = '#2f5a8a'; c.fillRect(0, 0, 640, 200); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(10, 10, 620, 180); c.fillStyle = '#fff'; c.font = '800 110px "Comic Relief"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STATION', 320, 104); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .6), new THREE.MeshStandardMaterial({ map: sign.tx, roughness: .8 })); sg.position.set(2.6, 2.5, -2.55); sg.rotation.y = 0; PL.add(box(.08, .9, .08, std('#5a7a8a'), 1.8, 2.85, -2.57), box(.08, .9, .08, std('#5a7a8a'), 3.4, 2.85, -2.57)); PL.add(sg);
    // 火車：停在月台邊（z＝−3.6），奶油色車身＋藍腰帶＋車窗＋車門
    const tr = new THREE.Group(), bodyM = std('#f4ead6', { roughness: .5 }), band = std('#3f78c8', { roughness: .5 }), win = new THREE.MeshStandardMaterial({ color: '#27384f', roughness: .15, metalness: .3 });
    for (let k = -1; k <= 1; k++) { const x0 = k * 12.3; tr.add(box(12, 2.9, 2.6, bodyM, x0, 1.85, 0), box(12.02, .45, 2.62, band, x0, 1.25, 0), box(12, .25, 2.4, std('#c8ccd2'), x0, 3.4, 0), box(11.6, .5, 2.2, std('#3a3f48'), x0, .2, 0)); for (let j = -4; j <= 4; j++) { if (Math.abs(j) === 2) tr.add(box(.95, 2.0, .04, std('#dfe6ee', { roughness: .4 }), x0 + j * 1.25, 1.55, 1.31)); else tr.add(box(.9, .75, .04, win, x0 + j * 1.25, 2.1, 1.31)); } }
    tr.position.set(0, -.55, -3.9); PL.add(tr); }
  const PK = ['B1T', 'N1T', 'C1T', 'KT', 'ALTT', 'MT', 'LT', 'C2T', 'N2T'], PA = {}; for (const c of PK) { PA[c] = await loadActor(PL, c, ['idle', 'run']); } PA.C2T.hug = HUG; const bag = await prop('P11', .62); PL.add(bag);

  const post = makePost4(renderer, ST, cam), D = (A, x, y, z) => () => bodyDir(A, x, y, z), eyeOf = A => A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, .12, .08));
  const base = { sat: 1.05, tint: '#ffffff', vig: .2, fade: 0, aperture: .0004, maxblur: .003, bloom: .28, threshold: .9, radius: .5 };
  const draw = (scene, st, o = {}) => { if (window.NODRAW) return;   /* 除錯：掃描時不畫（只擺姿勢） */ if (window.CAMSET) { const [cp, cl, cf] = window.CAMSET; cam.position.set(...cp); cam.fov = cf; cam.updateProjectionMatrix(); cam.lookAt(V(...cl)); }   /* 除錯：固定鏡頭 */ post.set({ ...base, scene, camera: cam, t: st, ...o }); post.render(); };
  const setCam = (p, l, fov) => { cam.clearViewOffset(); cam.fov = fov; cam.position.set(...p); cam.updateProjectionMatrix(); cam.lookAt(V(...l)); };
  const W29 = [word(29, 'not', 0), word(29, 'alone', 0), word(29, 'not', 1), word(29, 'alone', 1)], W30 = { n0: word(30, 'not', 0), a0: word(30, 'alone', 0), know: word(30, 'know'), not: word(30, 'not', 1), a1: word(30, 'alone', 1) }, W31 = [word(31, 'not', 0), word(31, 'alone', 0), word(31, 'alone', 1)], W32 = { n0: word(32, 'not', 0), a0: word(32, 'alone', 0), know: word(32, 'know'), not: word(32, 'not', 1), a1: word(32, 'alone', 1) };
  const SING = [136.14, 141.26, 145.86, 150.9], dbg = { L: [], chk: [], ex: [] };
  /* 第 32 句後半全員的手勢時間：alone 的抱提早 0.1 秒到位（not 之後最快 0.35 秒），兩隻手都抱著時剛好唱 alone；放開、牽住接到第 8 段開頭（155.70＋錯開），第 8 段用同一份 */
  const T32 = { know: W32.know, not: W32.not, alone: T6().a32 ?? W32.a1 - .1, open: T6().o32 ?? 155.70 }, T32a2 = W32.not - .12 + .06, EY32 = [0, 1, 0, 1, 1, 1, 0, 1, 0];
  /* Luke 以右的人往右多站 4 公分（12/05：know／not 手勢時 Luke 和 Mandy 的前臂會碰到）；最右邊的 N2T 往右多站 12 公分：旁邊的 C2T 身體寬，not 的手會打到他（第 7、8 段同一組站位） */
  const SLOT = PK.map((_, i) => V((i - 4) * .6 + (i === 8 ? .12 : 0) + (i >= 6 ? (T6().ls ?? .04) : 0), 0, -.3 - .02 * (i - 4) ** 2));
  /* 12/05 牽手（老師 12/03：真實並排牽法）：接觸點用引擎的 holdPt（兩肩中點往下、手臂幾乎伸直、兩人中間大腿高度），chorus clasp＝左手掌心朝後在前、右手掌心朝前在後、手指朝下包住。
     接觸點要等九個人都站好才算（每格先全部 standAt 再算），兩人用同一點；Angela 跑到之前不算（不然 HOLDWARN 會記到她還在遠處的時候） */
  const HPT = [], held = i => { const o = {}; if (i < PK.length - 1 && HPT[i]) o.Left = HPT[i]; if (i > 0 && HPT[i - 1]) o.Right = HPT[i - 1]; return o; };
  /* 整排錯開（老師 12/03）：偶數位置的人 chorus 晚 0.06 秒，相鄰兩人的手不會同一格一起動；第 8 段開頭接同一份 */
  const DL = i => i % 2 ? 0 : (T6().dl ?? .06), CLASP = .016;
  /* 抱住自己久一點（chorus 內建抱姿）：chorus 照「抱好 0.72 秒後放開」排，中間在兩手都抱好的那一刻把 chorus 時間停住 hold 秒；
     進、出的路徑（先停在正前方再貼上、放開先往前抬再張開）都是 chorus 的。T.open＝真正放開的時間 */
  /* 每個角色抱自己的微調（引擎 hugTarget 的 A.hugP；12/05 用 scan_limbs 掃出來的）；T6().hugp 可以每格覆蓋（調參數用） */
  /* 分四個地方（街上 Kai、新家 Angela、九格視訊、月台）：站姿、坐姿、前後動作不同，同一個角色在不同地方用不同一組 */
  /* 12/06 第四輪：用 15:04 版引擎逐格（1/24 秒）重掃後重新搜：grid 的 MT、C1T，plat 的 MT、C1T（第 8 段同一份）；其他角色沿用（重掃 0） */
  const HUGP = { street: { KT: { fR: 0.658, fL: 0.876, gapR: 0.021, gapL: 0.013, zL: 0.8, zR: 0.524, sideL: 0.4, sideR: 0.3, fyR: 0.535, fzR: 0.71, fy: 0.083, fz: 0.5, hh: -0.06 } }, home: {},
    grid: { KT: { fR: 0.658, fL: 0.876, gapR: 0.021, gapL: 0.013, zL: 0.8, zR: 0.524, sideL: 0.4, sideR: 0.3, fyR: 0.535, fzR: 0.71, fy: 0.083, fz: 0.5, hh: -0.06 }, MT: { fR: 0.679, fL: 0.79, gapR: 0.073, gapL: 0.01, zL: 3.223, zR: 0.299, sideL: 0.461, sideR: 0.072, fyR: 0.567, fzR: 0.499, fy: 0.444, fz: 0.15, hh: -0.102 }, LT: { fR: 0.457, fL: 0.761, gapR: 0.025, gapL: 0.017, zL: 2.061, zR: 0.201, sideL: 0, sideR: 0.322, fyR: 0.598, fzR: 0.631, fy: 0, fz: 0.707, hh: -0.06 }, C1T: { nf: .05, fR: 0.682, fL: 0.762, gapR: 0.051, gapL: 0.017, zL: 1.614, zR: -0.411, sideL: 0.277, sideR: 0.5, fyR: 0.735, fzR: 0.76, fy: 0.082, fz: 0.167, hh: -0.058 }, C2T: { nf: .11, cin: .991, cfwd: .16, cdown: -.03, cdz: .15, hunch: .791, cpzL: .647, cpzR: .162 }, B2T: { fR: 0.6, fL: 0.75, gapR: 0.025, gapL: 0.016, zL: 2.232, zR: 0.7, sideL: 0.1, sideR: 0.3, fyR: 0.5, fzR: 0.7, fy: 0.2, fz: 0.5, hh: -0.06 } },
    plat: { KT: { fR: 0.658, fL: 0.876, gapR: 0.021, gapL: 0.013, zL: 0.8, zR: 0.524, sideL: 0.4, sideR: 0.3, fyR: 0.535, fzR: 0.71, fy: 0.083, fz: 0.5, hh: -.15 }, MT: { fR: 0.5, fL: 0.922, gapR: 0.068, gapL: 0.015, zL: 0.8, zR: 0.829, sideL: 0.133, sideR: 0.297, fyR: 0.488, fzR: 0.946, fy: 0.036, fz: 0.85, hh: -0.166 }, LT: { fR: 0.457, fL: 0.761, gapR: 0.025, gapL: 0.017, zL: 2.061, zR: 0.201, sideL: 0, sideR: 0.322, fyR: 0.598, fzR: 0.631, fy: 0, fz: 0.707, hh: -0.06 }, C1T: { nf: .05, fR: 0.657, fL: 0.758, gapR: 0.051, gapL: 0.01, zL: 1.6, zR: 0.255, sideL: 0.273, sideR: 0.5, fyR: 0.5, fzR: 0.578, fy: 0.082, fz: 0.5, hh: -.15 }, C2T: { nf: .11, cin: .991, cfwd: .16, cdown: -.03, cdz: .15, hunch: .791, cpzL: .647, cpzR: .162 } } }, HUGA = () => [['street', [kai]], ['home', [an2]], ['grid', GA], ['plat', Object.values(PA)]];
  const tHugOf = T => { const sw = Math.min(.24, (T.alone - T.not) * .8); return Math.max(T.alone, T.not + sw * .4 + .35); };
  function hugChorus(A, st, T, o = {}) {
    const tH = tHugOf(T), hold = Math.max(0, T.open - (tH + .9)), tF = tH + .2,   /* 12/05 下午引擎：右手 tH−.16 貼上、左前臂 tH 蓋上、T.open−.5 起打開 → 停在 tH＋.2（兩手都抱好），停住後還剩 .7 秒放開 */
      tw = st < tF ? st : st < tF + hold ? tF : st - hold;
    const end = o.end == null ? 1e9 : o.end > tF + hold ? o.end - hold : Math.min(o.end, tF);
    return chorus(A, tw, { ...T, open: T.open - hold }, { ...o, end });
  }
  /* 揮手、站著時左手前臂會陷進腰、大腿的人（Mandy、C1T 的待機動作手比較貼身）：左手再往外張一點 */
  const LOUT = { MT: .14, C1T: .26 };   /* C1T 12/05 下午再加：揮手、待機時前臂還會碰到腰 */
  const waveMix = (A, st, t0, w, tt = st) => { if (w > 0) { A.ch.play('idle', tt, { mix: { name: 'wave', t: st - t0, w } }); armsOut(A, A.code === 'C2T' || A.code === 'C1T' ? .24 : .15); if (LOUT[A.code]) worldTurn(A.B.LeftArm, bodyDir(A, 0, 0, 1), LOUT[A.code] * w); waveOut(A, w, T6().wo ?? .6); } };
  /* 第 32 句 Angela 跑的路線：從朋友那排的後面繞（離每個人的站位都 ≥ .55 m），最後從 Kai 和 Mandy 中間往前站進去 */
  const AP0 = V(-4.3, 0, -.35), RUNP = new THREE.CatmullRomCurve3([AP0.clone(), V(-3.55, 0, -1.12), V(-2.0, 0, -1.3), V(-.8, 0, -1.28), V(-.18, 0, -.95), V(0, 0, -.3)]);

  // ── 手指併攏（貼玻璃）：食指、無名指、小指轉向和中指平行 ──
  function closeFingers(A, sd, amt = 1) {
    const Hd = A.B[sd + 'Hand']; Hd.updateWorldMatrix(true, true); const n = A.ch.handRest[sd].n.clone().applyQuaternion(Hd.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const dir = fn => { const a = A.B[sd + 'Hand' + fn + '1'], b = A.B[sd + 'Hand' + fn + '2']; a.updateWorldMatrix(true, true); const d = b.getWorldPosition(V(0, 0, 0)).sub(a.getWorldPosition(V(0, 0, 0))); return d.addScaledVector(n, -d.dot(n)).normalize(); };
    const m = dir('Middle');
    /* 大拇指：打開、平貼在掌面旁邊（和中指夾約 42 度），不要折到掌心前面 */
    { const t1 = A.B[sd + 'HandThumb1'], t2 = A.B[sd + 'HandThumb2']; if (t1 && t2) { for (const k of ['HandThumb1', 'HandThumb2', 'HandThumb3']) { const b = A.B[sd + k]; if (b && A.ch.restLocal[sd + k]) b.quaternion.slerp(A.ch.restLocal[sd + k].q, amt); } t1.updateWorldMatrix(true, true);
      const tdir = t2.getWorldPosition(V(0, 0, 0)).sub(t1.getWorldPosition(V(0, 0, 0))).normalize(), lat = tdir.clone().addScaledVector(n, -tdir.dot(n)).addScaledVector(m, -tdir.dot(m)); if (lat.lengthSq() > 1e-8) { lat.normalize(); const tg = m.clone().multiplyScalar(Math.cos(.73)).addScaledVector(lat, Math.sin(.73)), q = new THREE.Quaternion().setFromUnitVectors(tdir, tg); const ax = V(q.x, q.y, q.z); if (ax.lengthSq() > 1e-10) worldTurn(t1, ax.normalize(), 2 * Math.acos(clamp(q.w, -1, 1)) * amt); } } }
    for (const fn of ['Index', 'Ring', 'Pinky']) { const b = A.B[sd + 'Hand' + fn + '1']; if (!b) continue; const d = dir(fn), ax = d.clone().cross(m); if (ax.lengthSq() < 1e-8) continue; worldTurn(b, ax.normalize(), Math.acos(clamp(d.dot(m), -1, 1)) * amt); }
  }
  // ── 眼淚：半透明細長的淚痕沿著臉頰往下（跟著頭轉）＋一顆往下滑的淚珠 ──
  function makeTears(A) {
    const g = new THREE.Group(), hp = A.head.hp, P = A.head.P, out = []; g.userData.noAO = true;
    const surf = (x, y) => { let z = -9; for (const p of P) if (Math.abs(p.x - hp.x - x) < .007 && Math.abs(p.y - hp.y - y) < .007) z = Math.max(z, p.z - hp.z); return z < -1 ? .13 : z; };
    const mat = new THREE.MeshPhysicalMaterial({ color: '#e6f4ff', transparent: true, opacity: .2, roughness: .02, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, specularIntensity: 1, emissive: '#cfeaff', emissiveIntensity: .05, depthWrite: false });
    const dm = mat.clone(); dm.opacity = .42;
    for (const s of [1, -1]) { const pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8, x = s * (.047 + .012 * u), y = .078 - .062 * u; pts.push(V(x, y, surf(x, y) + .0025)); }
      const cv = new THREE.CatmullRomCurve3(pts), tube = new THREE.Mesh(new THREE.TubeGeometry(cv, 24, .0015, 6, false), mat), drop = new THREE.Mesh(new THREE.SphereGeometry(.0042, 12, 8), dm);
      drop.scale.set(.85, 1.7, .7); tube.renderOrder = drop.renderOrder = 15; g.add(tube, drop); out.push({ cv, tube, drop }); }
    return { g, set(scene, st, t0, on = 1) { g.visible = on > 0; if (!on) return; scene.add(g); g.position.copy(A.B.Head.getWorldPosition(V(0, 0, 0))); g.quaternion.copy(A.B.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(A.q0.Head));
      out.forEach(({ cv, tube, drop }, i) => { const r = clamp((st - t0 - i * .25) / 1.1); tube.geometry.setDrawRange(0, Math.floor(r * 24) * 36); const u = (((st - t0) / 1.7 + i * .45) % 1 + 1) % 1;
        drop.position.copy(cv.getPoint(u)); drop.material.opacity = .42 * Math.min(1, u * 5) * (1 - u ** 3) * Math.min(1, r * 3); drop.quaternion.setFromUnitVectors(V(0, 1, 0), cv.getTangent(u).negate()); }); } };
  }
  const tearA = makeTears(an2);
  // ── 更難過的臉（車窗、新家抱自己）：原本的 sad 貼片只有眼睛和嘴，眉毛還是底圖的平眉 → 從模型畫好的 sad 整張臉圖（characters/faces/ALTT-sad.png，
  //    face_patches.py 對齊結果 縮放 1.0、位移 0,0）切出「眉毛」那一塊（框 .20,.32,.64,.47、邊緣羽化、調色 +2.8/+3.7/+4.8），疊在眼睛、嘴巴貼片上面。
  //    不是程式畫的眉毛，是模型畫的八字眉；直接畫在角色的臉部貼圖 canvas 上（每格整張重畫，眨眼、唱歌的嘴照常換）──
  const LDI = u => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = u; });
  const FDIR = '../../characters/faces/', FP = {}; for (const k of ['sad-eyes', 'blink-eyes', 'sad-mouth', 'singA-mouth', 'singO-mouth']) FP[k] = await LDI(`${FDIR}patch/ALTT-${k}.png`);
  const BROW = await (async () => { const im = await LDI(FDIR + 'ALTT-sad.png'); if (!im) return null; const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, N, N);
    const f = Math.round(.035 * N), [x0, y0, x1, y1] = [.20, .32, .64, .47].map(v => Math.round(v * N)), mk = document.createElement('canvas'); mk.width = mk.height = N; const mg = mk.getContext('2d', { willReadFrequently: true }); mg.filter = `blur(${f * .55}px)`; mg.fillStyle = '#fff'; mg.fillRect(x0 + f, y0 + f, x1 - x0 - 2 * f, y1 - y0 - 2 * f);
    const a = g.getImageData(0, 0, N, N), m = mg.getImageData(0, 0, N, N), off = [2.8, 3.7, 4.8]; for (let i = 0; i < a.data.length; i += 4) { for (let k = 0; k < 3; k++) a.data[i + k] = Math.min(255, a.data[i + k] + off[k]); a.data[i + 3] = m.data[i + 3]; }
    g.putImageData(a, 0, 0); const o = document.createElement('canvas'); o.width = o.height = 512; o.getContext('2d').drawImage(c, 0, 0, 512, 512); return o; })();
  { an2.ch.obj.visible = true; HM.add(an2.ch.obj); renderer.compile(HM, cam); an2.ch.obj.visible = false; }   /* 先編譯一次，臉部貼圖的 uniform 才拿得到（第一格就生效） */
  let faceTx = null; const faceTex = A => faceTx || (A.ch.inner.traverse(o => { if (!faceTx && o.isSkinnedMesh) { const u = renderer.properties.get(o.material).uniforms; if (u && u.uFace) faceTx = u.uFace.value; } }), faceTx);
  function sadFace(A, st, lines, seed) {   /* face() 之後呼叫：整張臉部貼圖重畫成「sad 眼（或眨眼）＋sad 嘴（或唱歌的嘴）＋八字眉」 */
    const t = faceTex(A); if (!t || !BROW || !FP['sad-eyes']) return; const c = t.image.getContext('2d'), m = lines ? mouthAt(SONG.cues, st, lines) : 'base', mo = FP[(m === 'base' ? 'sad' : m) + '-mouth'] || FP['sad-mouth'];
    A.ch.face.set('x', 'x');   /* 先讓 face.set 的快取失效（它會清掉畫布），下一次換回一般表情一定會重畫 */
    c.clearRect(0, 0, 512, 512); c.drawImage(FP[A.ch.blinkAt(st, seed) ? 'blink-eyes' : 'sad-eyes'], 0, 0, 512, 512); c.drawImage(mo, 0, 0, 512, 512); c.drawImage(BROW, 0, 0, 512, 512); t.needsUpdate = true;
  }
  // ── 檢查：前臂（含手）插進自己身體／頭／另一隻手臂多深（selfPen 只量手掌，抱自己時前臂互穿要另外量）──
  const _rm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), _rc = new THREE.Raycaster(), _DIRS = [V(.31, .92, .23).normalize(), V(-.77, .12, .63).normalize(), V(.2, -.35, -.91).normalize()];
  function armPen(A, side) {
    const v = V(0, 0, 0); let worst = 0, where = '';
    A.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry, N = g.attributes.position.count, key = 'ap' + side;
      if (!o.userData[key]) { const names = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')), SI = g.attributes.skinIndex, SWt = g.attributes.skinWeight, dom = new Array(N);
        for (let i = 0; i < N; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SWt.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } dom[i] = names[bi]; }
        const own = n => n.startsWith(side + 'Hand') || n.startsWith(side + 'ForeArm') || n === side + 'Arm' || n === side + 'Shoulder', ix = [];
        for (let t = 0; t < g.index.count; t += 3) { const a = g.index.getX(t), b = g.index.getX(t + 1), c = g.index.getX(t + 2); if (!own(dom[a]) && !own(dom[b]) && !own(dom[c])) ix.push(a, b, c); }
        o.userData[key] = { dom, ix, test: dom.map((n, i) => (n.startsWith(side + 'Hand') || n.startsWith(side + 'ForeArm')) ? i : -1).filter(i => i >= 0) }; }
      const Cc = o.userData[key], M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { o.getVertexPosition(i, v); v.applyMatrix4(M); pos.set([v.x, v.y, v.z], i * 3); }
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setIndex(Cc.ix); tg.computeVertexNormals(); const nr = tg.attributes.normal.array, cell = .03, grid = new Map(), gk = (x, y, z) => x + ',' + y + ',' + z, seen = new Set(Cc.ix);
      for (const i of seen) { const k = gk(Math.floor(pos[i * 3] / cell), Math.floor(pos[i * 3 + 1] / cell), Math.floor(pos[i * 3 + 2] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
      const cand = []; for (const h of Cc.test) { const x = pos[h * 3], y = pos[h * 3 + 1], z = pos[h * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); let d = 1e9, b = -1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const q of grid.get(gk(cx + i, cy + j, cz + k)) || []) { const e = (pos[q * 3] - x) ** 2 + (pos[q * 3 + 1] - y) ** 2 + (pos[q * 3 + 2] - z) ** 2; if (e < d) { d = e; b = q; } }
        if (b < 0) continue; const dep = -((x - pos[b * 3]) * nr[b * 3] + (y - pos[b * 3 + 1]) * nr[b * 3 + 1] + (z - pos[b * 3 + 2]) * nr[b * 3 + 2]); if (dep > .006) cand.push([Math.min(dep, Math.sqrt(d)), x, y, z, Cc.dom[h] + '→' + Cc.dom[b]]); }
      cand.sort((p, q) => q[0] - p[0]); const mesh = new THREE.Mesh(tg, _rm); mesh.updateMatrixWorld(true); tg.computeBoundingSphere(); for (const c of cand.slice(0, 40)) { if (c[0] <= worst) break; let odd = 0; for (const d of _DIRS) { _rc.set(V(c[1], c[2], c[3]), d); _rc.far = 4; if (_rc.intersectObject(mesh, false).length % 2) odd++; } if (odd >= 2) { worst = c[0]; where = c[4]; } } tg.dispose(); });
    return [Math.round(worst * 1000) / 10, where];
  }
  // ── 檢查：人和人（身體中心水平距離 < .42 m 算互穿）＋相鄰兩人的手臂頂點插進對方身體多深（xPen，頂點＋射線確認）──
  const posed = A => { const out = []; const v = V(0, 0, 0); A.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry, N = g.attributes.position.count;
      if (!o.userData.dom8) { const names = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')), SI = g.attributes.skinIndex, SWt = g.attributes.skinWeight, dom = new Array(N); for (let i = 0; i < N; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SWt.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } dom[i] = names[bi]; } o.userData.dom8 = dom; }
      const M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { o.getVertexPosition(i, v); v.applyMatrix4(M); pos.set([v.x, v.y, v.z], i * 3); } out.push({ g, pos, dom: o.userData.dom8 }); }); return out; };
  function xPen(A, B, hand = false) {
    const PA_ = posed(A), PB = posed(B); let worst = 0, where = ''; const isArm = n => /^(Left|Right)(Arm|ForeArm)$/.test(n) || (hand && /^(Left|Right)Hand/.test(n));
    for (const b of PB) { const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); tg.setIndex(b.g.index); tg.computeVertexNormals(); const nr = tg.attributes.normal.array, pos = b.pos, cell = .03, grid = new Map(), gk = (x, y, z) => x + ',' + y + ',' + z;
      for (let i = 0; i < pos.length / 3; i++) { const k = gk(Math.floor(pos[i * 3] / cell), Math.floor(pos[i * 3 + 1] / cell), Math.floor(pos[i * 3 + 2] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
      const cand = []; for (const a of PA_) for (let h = 0; h < a.dom.length; h++) { if (!isArm(a.dom[h])) continue; const x = a.pos[h * 3], y = a.pos[h * 3 + 1], z = a.pos[h * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); let d = 1e9, q0 = -1;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const q of grid.get(gk(cx + i, cy + j, cz + k)) || []) { const e = (pos[q * 3] - x) ** 2 + (pos[q * 3 + 1] - y) ** 2 + (pos[q * 3 + 2] - z) ** 2; if (e < d) { d = e; q0 = q; } }
        if (q0 < 0) continue; const dep = -((x - pos[q0 * 3]) * nr[q0 * 3] + (y - pos[q0 * 3 + 1]) * nr[q0 * 3 + 1] + (z - pos[q0 * 3 + 2]) * nr[q0 * 3 + 2]); if (dep > .004) cand.push([Math.min(dep, Math.sqrt(d)), x, y, z, a.dom[h] + '→' + b.dom[q0]]); }
      cand.sort((p, q) => q[0] - p[0]); const mesh = new THREE.Mesh(tg, _rm); mesh.updateMatrixWorld(true); tg.computeBoundingSphere();
      for (const c of cand.slice(0, 40)) { if (c[0] <= worst) break; let odd = 0; for (const d of _DIRS) { _rc.set(V(c[1], c[2], c[3]), d); _rc.far = 4; if (_rc.intersectObject(mesh, false).length % 2) odd++; } if (odd >= 2) { worst = c[0]; where = A.code + '.' + c[4] + '@' + B.code; } } tg.dispose(); }
    return [Math.round(worst * 1000) / 10, where];
  }
  function crowd(L) {   /* 回傳 [最深公分, 誰] */
    let w = 0, who = ''; const hp = L.map(A => A.B.Hips.getWorldPosition(V(0, 0, 0)).setY(0));
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const dd = hp[i].distanceTo(hp[j]), d = (.42 - dd) * 100; if (d > w) { w = d; who = L[i].code + '↔' + L[j].code + ' body'; }
      if (dd > .9) continue; for (const [x, y] of [[i, j], [j, i]]) { const q = xPen(L[x], L[y], true); if (q[0] > w) { w = q[0]; who = q[1]; } } }
    return [Math.round(w * 10) / 10, who];
  }

  function frame(t, st) {
    for (const [g, L] of HUGA()) for (const A of L) { A.hugP = { ...(T6().nohugp || (T6().drop || []).includes(A.code) ? {} : HUGP[g][A.code] || {}), ...((T6().hugp || {})[A.code] || {}) }; A.hugHead = A.hugP.hh; A.notFwd = A.hugP.nf; }   /* nf＝not 搖手往前幾公尺（引擎 A.notFwd，肚子大的人） */   /* hh＝抱住時頭往後抬多少（引擎 A.hugHead，沒寫＝引擎預設） */
    keys.length = 0; panels.off(); dbg.L = []; dbg.chk = []; dbg.ex = []; dbg.crowd = null; car.visible = truck.visible = false; tearA.g.visible = false;
    [kai, ang, an2, ...GA, ...Object.values(PA)].forEach(a => a.ch.obj.visible = false);
    if (st >= 136.14) keys.push(...((st >= 141.26 && st < 145.6) || st >= 150.9 ? ['know', 'alone'] : ['alone']));
    if (st < 141.26 && !(st >= CW0 && st < 140.3)) {   // ── #29 街上：追車 → 搖手、抱住自己；（中段切車窗）；切回來還抱著 → alone 之後張手、大揮手 ──
      street.setTime(1); const k = prog(st, 136.0, 137.75), kx = -2.5 + 6.0 * (1 - (1 - k) ** 2), KP = V(kx, SW, 3.0), run = k < 1, cx = 1.0 + 5.2 * (st - 136.0) + .5 * (st - 136.0) ** 2;
      car.visible = truck.visible = true; car.position.set(cx, .02, LANE); car.rotation.y = Math.PI / 2 * (window.CARFLIP ? -1 : 1); truck.position.set(cx + 8.5, .02, LANE); truck.rotation.y = car.rotation.y;
      standAt(kai, KP, Math.PI / 2 + .12 * (1 - k), run ? (st - 136.0) * (1.15 - .35 * k) : st, run ? 'run' : 'idle'); if (run) armsOut(kai, .16);
      const pant = ramp(st, 137.7, 137.95, 138.2, 138.5); worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), .16 * pant);
      waveMix(kai, st, 141.0, ramp(st, 141.02, 141.2));
      /* 第一次 not／alone（137.82／138.16）抱住、一直抱到車窗鏡頭；切回來（140.3）還抱著、not 搖頭、alone（140.66）抱緊，之後才放開、張手（12/05：整段用 chorus 內建抱姿，hugChorus 停住時間） */
      const T = { know: W29[0] - .4, not: W29[0], alone: W29[1], open: T6().ko ?? 141.05 };
      if (!run) { kai.err = hugChorus(kai, st, T, { short: true, end: 141.1, openTo: { Left: bodyPt(kai, kai.arm * 1.5, kai.arm * .3, kai.arm * .8), Right: bodyPt(kai, -kai.arm * 1.5, kai.arm * .3, kai.arm * .8) } });
        worldTurn(kai.B.Head, bodyDir(kai, 0, 1, 0), .15 * Math.sin((st - W29[2]) * 14) * ramp(st, W29[2] - .02, W29[2] + .08, W29[3] - .12, W29[3] + .02));   /* 第二次 not：還抱著，搖頭 */
        worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), .07 * ramp(st, W29[3] - .16, W29[3], W29[3] + .04, W29[3] + .24)); }
      /* 表情：追車、抱自己＝難過；張手送別＝閉嘴微笑（不是「在一起」的高點，不張嘴笑） */
      gaze(kai, V(cx, 1.2, LANE), .85, .8); face(kai, st, st > 140.95 ? 'base' : 'sad', st > 140.95 ? 'base' : 'sad', SING, 1); dbg.L = [kai];
      if (st < 137.25) camAt(cam, [[136.0, [-5.6, 1.5, 6.3], [1.5, 1.0, 4.4], 40, 'cut'], [137.25, [-3.6, 1.45, 6.4], [3.5, 1.0, 4.4], 40]], st);
      else if (st < CW0) camAt(cam, [[137.25, [5.2, 1.2, 3.9], [3.3, 1.05, 3.0], 38, 'cut'], [CW0, [5.0, 1.2, 3.85], [3.5, 1.05, 3.0], 36]], st);
      else camAt(cam, [[140.3, [5.3, 1.22, 4.0], [3.4, 1.05, 3.0], 36, 'cut'], [141.26, [5.45, 1.25, 4.15], [3.4, 1.08, 3.0], 38]], st);   /* 切回來從前面看：抱著、再張手揮手（車子往鏡頭後面開走） */
      draw(ST, st, { focus: cam.position.distanceTo(eyeOf(kai)), sat: 1.08 }); if (window.GAP) trial(); return;
    }
    if (st < 141.26) {   // ── #29 車窗：Angela 轉身、手掌併攏貼平在玻璃上、慢慢往下滑，回頭看 ──
      const ang = an2; CW.add(ang.ch.obj);    /* 同一個模型載兩次時表情貼片只有後載的那個會換 → 車裡和新家共用同一個 Angela，換場景時搬過去 */
      sitAt(ang, V(-.02, 0, -(T6().az ?? .3)), Math.PI / 2, st, { rest: false, back: .16 }); restOnThigh(ang, 'Left', 1, .5, .12);
      worldTurn(ang.B.Spine2, UP, -.95); worldTurn(ang.B.Spine1, UP, -.4); const bump = .006 * Math.sin(st * 9) + .004 * Math.sin(st * 23);
      const slide = ease(prog(st, CW0, 140.3)), gp = V(-.36 + (T6().gx ?? 0), .845 - .075 * slide + bump * .3, T6().gz ?? -.004);
      ang.err = [reach(ang, 'Right', gp, V(-.12, 1, 0).normalize(), V(0, 0, 1), V(.3, -1, -.3), 1)]; { const y0 = .845, pc = palmPos(ang.ch, 'Right'); fog.position.set(pc.x, pc.y + .02, .0125); trail.position.set(pc.x, (y0 + .02 + pc.y + .02) / 2, .0124); trail.scale.y = Math.max(.001, y0 - pc.y); } fingers(ang, 'Right', [.0, .0, .01, .02]); closeFingers(ang, 'Right', T6().cf ?? .92);
      gaze(ang, V(-.6, .7, 1.4), 1, 1.1); worldTurn(ang.B.Head, bodyDir(ang, 1, 0, 0), .08 + .03 * slide); worldTurn(ang.B.Head, bodyDir(ang, 0, 0, 1), .1); face(ang, st, 'sad', 'sad', null, 2); sadFace(ang, st, null, 2);   /* 低頭、歪頭，眼淚沿臉頰往下 */
      tearA.set(CW, st, CW0 - .9); dbg.L = [ang]; dbg.chk.push([ang, GLASS], ...CWB.map(b => [ang, b]));
      camAt(cam, [[CW0, [-.52, .92, 1.18], [-.08, .86, 0], 36, 'cut'], [140.3, [-.62, .92, 1.35], [-.08, .86, 0], 36]], st); cam.position.y += bump * 2;
      draw(CW, st, { focus: cam.position.distanceTo(eyeOf(ang)), sat: .98, vig: .3 }); if (window.GAP) trial(); return;
    }
    if (st < 145.86) {   // ── #30 新家：縮著抱住自己、掉眼淚（not 搖頭、alone 抱緊）→ 平板亮（Kai 來電）→ 抬頭 → 對螢幕做手勢 → 張手笑 ──
      HM.add(an2.ch.obj); home.out.set(.25); const A = an2, U = A.arm, on = st >= 143.2; setScr(on ? 1 : 0); padL.intensity = on ? (T6().pl ?? .42) : 0;   /* 平板的光：太亮的話手經過會變成發光的白色 */
      sitAt(A, V(-.1, 0, .05 + seatBox.dim.z / 2 - .03), 0, st, { rest: false, back: .12 }); const low = 1 - ramp(st, 143.2, 143.5); worldTurn(A.B.Spine1, bodyDir(A, 1, 0, 0), .16 * low); worldTurn(A.B.Head, bodyDir(A, 1, 0, 0), (T6().hd ?? .08) * low);
      /* 前半 not（142.80）搖頭、alone（143.12）抱緊；一直抱到切平板特寫（143.2）才放手（放手在特寫裡，看不到她）。T2 的 know 在特寫裡：把 143.2–143.43 的時間拉長對到 know 的準備
         12/05：抱姿全部用 chorus 內建的；T2 的抱提早 0.1 秒（144.96）到位，alone 唱的時候兩隻手都抱著，再照 chorus 的路徑放開（先往前抬再張開） */
      const T1 = { know: 140.2, not: 140.6, alone: 140.9, open: 143.62 }, T2 = { know: W30.know, not: W30.not, alone: T6().a30 ?? W30.a1 - .1, open: T6().o30 ?? 145.66 };
      A.err = hugChorus(A, st, T1, { short: true, end: 143.7 });
      worldTurn(A.B.Head, bodyDir(A, 0, 1, 0), .15 * Math.sin((st - W30.n0) * 14) * ramp(st, W30.n0 - .1, W30.n0 + .02, W30.a0 - .06, W30.a0 + .04)); worldTurn(A.B.Spine1, bodyDir(A, 1, 0, 0), .06 * ramp(st, W30.a0 - .06, W30.a0 + .08, 143.2, 143.35));
      if (st > 143.2) { const tw = st < W30.know ? lerp(W30.know - .54, W30.know, (st - 143.2) / (W30.know - 143.2)) : st; A.err = chorus(A, tw, T2, { openTo: { Left: bodyPt(A, U * 1.3, U * .1, U * 1.2), Right: bodyPt(A, -U * 1.3, U * .1, U * 1.2) } }); }
      if (st > 143.2) restOnThigh(A, 'Left', ramp(st, 143.2, 143.5, W30.a1 - (T6().ro ?? .44), W30.a1 - (T6().ro ?? .44) + .2), .5, .14);   /* 坐著時待命的左手放大腿上（站姿的「腰前待命」會插進腿） */
      tearA.set(HM, st, 140.6, st < 143.2 ? 1 : 0);
      const hb = ramp(st, T2.alone - .3, T2.alone, T2.open - .3, T2.open); gaze(A, pad.position.clone().add(V(0, .12, 0)), on ? .8 * (1 - .65 * hb) : 0, .8);   /* 抱住時少低頭看平板（頭會撞到右前臂） */ face(A, st, st > 145.5 ? 'happy' : st > 143.35 ? 'base' : 'sad', st > 143.35 ? 'base' : 'sad', SING, 2);   /* 12/05：看到 Kai 來電、張手＝閉嘴微笑（張嘴笑只留給在一起的高點） */ if (st <= 143.35) sadFace(A, st, SING, 2); dbg.L = [A];
      if (st >= 143.2 && st < 143.75) setCam([-.1, .66, .56], [-.1, .43, 1.02], 34);
      else camAt(cam, [[141.26, T6().c1 ?? [-.24, .73, 2.0], T6().l1 ?? [-.1, .68, .25], 34, 'cut'], [143.2, T6().c2 ?? [-.22, .73, 1.92], T6().l2 ?? [-.1, .69, .25], 33], [143.75, [1.0, .95, 2.05], [-.1, .78, .2], 34, 'cut'], [145.86, [.9, .95, 1.95], [-.1, .8, .2], 33]], st);   /* 抱自己那段：鏡頭放低、幾乎正面（低頭 3/4 側臉時難過的嘴會像微笑），看得到往下彎的嘴角和眼淚 */
      draw(HM, st, { focus: cam.position.distanceTo(eyeOf(A)), bloom: .34 }); if (window.GAP) trial(); return;
    }
    if (st < 150.9) {   // ── #31 視訊：一格 → 兩格 → 九格；抱住自己 → 張開手 → 大揮手 ──
      panels.begin(); const n = st < 146.6 ? 1 : st < 147.3 ? 2 : 9, T = { know: W31[0] - .4, not: W31[0], alone: W31[1], open: 149.1 };
      for (let i = 0; i < n; i++) { const A = GA[i], x = 0; if (window.GRID1 != null && window.GRID1 !== i) continue;   /* 除錯：只畫第 GRID1 格、整個畫面 */ GA.forEach(g => g.ch.obj.visible = false); gWall.material.color.set(GRID[i][1]); standAt(A, V(x, 0, 0), 0, st + i * .37);
        waveMix(A, st, 149.6 + (i % 3) * .05, ramp(st, 149.6, 149.85), st + i * .37);   /* 先放揮手，chorus 放手時才會接到揮手（不會跳回待機姿勢） */
        A.err = hugChorus(A, st, T, { short: true, end: 149.55 }); if (A.code === 'C1T') armsOut(A, (T6().c1o ?? .2) * ramp(st, T6().c1a ?? 148.95, T6().c1b ?? 149.2));   /* C1T 放開接揮手時前臂會碰到肚子：右手離開左上臂之後（148.95 起）手臂再往外張（12/06：太早張開右前臂反而擦到肚子） */   /* 12/05：chorus 內建抱姿，抱好停住到 149.1 才一起放開 */
        if (A.code === 'MT') armsOut(A, (T6().mto ?? .15) * ramp(st, 149.3, 149.5, 149.59, 149.6));   /* 12/06：Mandy 張手後（chorus 149.55 結束、149.6 才接揮手）手回到待機姿勢那幾格右前臂會碰腰：先往外張，149.6 起由揮手的 armsOut 接手 */
        /* 表情（12/05）：視訊接通＝閉嘴微笑；抱自己＝平靜；張手揮手時只有 Angela、Kai、Mandy 張嘴笑（149.1–150.55，1.45 秒），其他人閉嘴微笑、老師平常臉 */
        const hug = st > 147.6 && st < 149.1, big = st > 149.1 && st < 150.55 && i <= 2, ey = hug ? 'base' : i === 4 || i === 7 ? 'base' : 'happy';
        face(A, st, ey, big ? 'happy' : hug ? 'calm' : 'base', SING, i); gaze(A, V(x, 1.15, 4), .6); dbg.L.push(A);
        if (n === 1 || window.GRID1 != null) { setCam([x, 1.14, 1.55], [x, 1.1, 0], 36); draw(VG, st, { focus: 2.2, bloom: 0 }); panels.grab(0, 0, W, H, 0, 0); }
        else if (n === 2) { setCam([x, 1.14, 2.5], [x, 1.02, 0], 38); draw(VG, st, { focus: 2.5, bloom: 0 }); panels.grab(i * 964, 0, 956, H, 482, 0); }
        else { const mx = i === 2 ? (T6().mx ?? .2) : 0; setCam([x + mx, 1.14, T6().gz ?? 4.3], [x + mx, T6().gly ?? 1.12, 0], 38); draw(VG, st, { focus: T6().gz ?? 4.3, bloom: 0 }); panels.grab((i % 3) * 642 + 2, Math.floor(i / 3) * RH + 2, 636, RH - 4, 642, T6().gsy ?? 404); }   /* 九格只用上面 3×277 px，最下面一條是視訊通話的按鈕列（字幕框蓋在按鈕列上，不會擋到任何人的手勢）；Mandy 那格鏡頭往右移，右上角留給跳字 */ }
      if (n === 2) panels.line(960, 0, 960, H); if (n === 9) { panels.line(641, 0, 641, 3 * RH); panels.line(1283, 0, 1283, 3 * RH); panels.line(0, RH, W, RH); panels.line(0, 2 * RH, W, 2 * RH); panels.line(0, 3 * RH, W, 3 * RH); }
      if (window.LIMBALL) GA.slice(0, n).forEach(g => g.ch.obj.visible = true);   /* 除錯：scan_limbs 每格量全部格子裡的人（各格分開畫，平常只剩最後一個是顯示的；量的時候 near 要給負數，不量人和人） */
      if (window.GAP) trial(dbg.L.slice(0, 9)); return;
    }
    {   // ── #32 月台：Angela 東張西望 → not 搖手、alone 抱住自己 → 抬頭看見朋友（朋友已經在中間排好）→ 從那排後面跑過去、站進中間 → 全員 know／not／alone → 牽成一排 ──
      const A = PA.ALTT, alone = st < RUN0, kA = ease(prog(st, RUN0, RUN1)), T = T32;
      /* 12/05：先讓九個人全部站好，再算相鄰兩人的牽手點（兩人用同一點，不會一人用到上一格的肩膀） */
      PK.forEach((c, i) => { const P = PA[c]; let p = SLOT[i].clone(), y = 0, anim = 'idle', tt = st + i * .3;
        if (c === 'ALTT') { p = RUNP.getPointAt(kA); if (kA > 0 && kA < 1) { anim = 'run'; const tg = RUNP.getTangentAt(kA); y = lerp(Math.atan2(tg.x, tg.z), 0, ramp(kA, .8, 1)); tt = (st - RUN0) * 1.1; } else if (kA <= 0) y = .25; }
        standAt(P, p, y, tt, anim); if (anim === 'run') armsOut(P, .16); else if (LOUT[c]) armsOut(P, LOUT[c] * .6); P.err = null; });
      HPT.length = 0; if (st > RUN1) for (let i = 0; i + 1 < PK.length; i++) HPT.push(holdPt(PA[PK[i]], PA[PK[i + 1]]));
      PK.forEach((c, i) => { const P = PA[c]; if (window.PLAT1 && c !== window.PLAT1) return;   /* 除錯：調抱姿參數時只擺一個人 */
        if (c === 'ALTT') {
          /* 一個人：not 搖手 → alone 抱住自己（chorus 內建抱姿）→ 抬頭看見朋友時還抱著 → 開始跑才放開（放開在遠景裡，照 chorus 的路徑先往前抬再張開，再接跑步的手） */
          if (st < T32a2) { const Ta = { know: W32.n0 - .4, not: W32.n0, alone: W32.a0, open: T6().ao ?? 153.9 }; worldTurn(P.B.Head, UP, .5 * Math.sin((st - 150.9) * 5.2) * ramp(st, 150.9, 151.1, 152.0, 152.35)); const U = P.arm; P.err = chorus(P, st, Ta, { short: true, end: Ta.open + .05, openTo: { Left: bodyPt(P, U * 1.05, -U * 1.6, U * .5), Right: bodyPt(P, -U * 1.05, -U * 1.6, U * .5) } });   /* 放開後手放到身體兩側（不往旁邊張開：她要跑進 Kai 和 Mandy 中間） */
            worldTurn(P.B.RightArm, bodyDir(P, 1, 0, 0), (T6().ml ?? .16) * ramp(st, W32.n0 - .2, W32.n0 - .02, W32.a0 - .1, W32.a0 + .03)); P.B.RightArm.updateWorldMatrix(false, true);   /* not 的手放低一點：從搖手到抱自己時手不會經過嘴巴（像打哈欠） */
            gaze(P, V(-.5, 1.15, -.4), .75 * ramp(st, 153.28, 153.45), .7); }   /* 抬頭看見朋友：還抱著，頭轉太多會撞到右前臂 */
          /* 跑到之前手先不動：chorus 的 not 準備（154.30 前 .4 秒）壓縮到 RUN1−.17 之後；她站偶數位置，之後晚 DL 秒（和其他偶數位置一樣） */
          const tA = W32.not - .12, tB = RUN1 - .17; if (st > tB) { const tw = st < T32a2 ? lerp(tA - .4, tA, (st - tB) / (T32a2 - tB)) : st - DL(i); P.err = chorus(P, tw, T, { short: true, openTo: held(i), clasp: CLASP }); } }
        else if (st > (T6().fs ?? RUN0 - .1)) P.err = chorus(P, st - DL(i), T, { openTo: held(i), clasp: CLASP });   /* 全員 alone 都用 chorus 內建抱姿（C2T 用 A.hug 雙手按胸口），張手時牽住兩邊的人 */   /* 12/06：Angela 一個人的鏡頭（RUN0 前）朋友都在畫面外，chorus 從切鏡前 0.1 秒才開始算（每格姿勢只看時間，切過去後的畫面完全一樣；畫面外 know 手勢互碰不再算進檢查） */
        if (c === 'C2T' && st > (T6().fs ?? RUN0 - .1)) { worldTurn(P.B.LeftArm, bodyDir(P, 0, 0, 1), (T6().c2o ?? .15) * ramp(st, 154.0, 154.2, 154.45, 154.65)); P.B.LeftArm.updateWorldMatrix(false, true); }   /* 12/06：C2T 肚子大，抱之前左手先停在肚子前面那幾格拇指會碰肚子：左上臂往外張一點 */
        if (c !== 'ALTT') gaze(P, A.B.Head.getWorldPosition(V(0, 0, 0)), .35 * ramp(st, RUN0, RUN0 + .15, RUN1 - .05, RUN1 + .3), .6);   /* 看著 Angela 跑過來（淡入淡出，不會一格跳回來） */
        /* 表情（12/05，老師 3B）：Angela 一個人＝難過，看到朋友後閉嘴微笑；朋友看她跑過來＝一半平靜一半閉嘴微笑，之後閉嘴微笑（眼睛一半開心）。張嘴笑留給第 8 段 Together again */
        if (c === 'ALTT') face(P, st, st > 153.32 ? 'happy' : 'sad', st > 153.32 ? 'base' : 'sad', SING, i);
        else { const watch = st < RUN1 + .3; face(P, st, !watch && EY32[i] ? 'happy' : 'base', watch && i % 2 === 0 ? 'calm' : 'base', SING, i); }
        dbg.L.push(P); });
      bag.visible = true; bag.position.set(AP0.x - .42, 0, AP0.z - .05); bag.rotation.y = .4;
      if (alone) camAt(cam, [[150.9, [-3.25, 1.2, 1.95], [-4.35, .98, -.35], 36, 'cut'], [RUN0, [-3.1, 1.2, 1.8], [-4.3, 1.0, -.35], 34]], st);   /* 只拍 Angela 一個人：朋友的站位都在畫面右邊外面 */
      else camAt(cam, [[RUN0, [-1.05, 1.45, 5.5], [-1.05, .9, -.4], 40, 'cut'], [154.4, [0, 1.3, 4.0], [0, .88, -.4], 40], [155.5, [0, 1.25, 3.55], [0, .88, -.4], 40]], st);
      if (window.GAP) dbg.crowd = crowd(alone ? [A, ...Object.values(PA).filter(q => q !== A)] : dbg.L);
      draw(PL, st, { focus: alone ? cam.position.distanceTo(eyeOf(A)) : 4.8, sat: 1.08 }); if (window.GAP) trial(alone ? [A] : dbg.L.slice(2, 7)); return;
    }
  }
  function trial(L = dbg.L) {
    const pen = L.map(A => ['Left', 'Right'].map(x => { const a = selfPen(A, x), b = armPen(A, x); return b[0] > a[0] ? [b[0], A.code + ' arm ' + b[1]] : [a[0], A.code + ' ' + a[1]]; }));
    let w = 0, nm = ''; for (const [A, bx] of dbg.chk) { const d = boxPen(A, bx); if (d > w) { w = d; nm = A.code + '→' + bx.name + ' ' + window.BOXWHO; } }
    if (dbg.crowd && dbg.crowd[0] > w) { w = dbg.crowd[0]; nm = dbg.crowd[1]; }
    window.HIT = nm; window.TRIAL = { err: L.map(A => (A.err || []).map(e => Math.round(e * 1000) / 10)), pen, frame: w, hit: nm };
  }
  function callBar(c, st) {   /* 九格時最下面的視訊通話按鈕列（麥克風、鏡頭、紅色掛斷，沒有字）：畫在 under 層，字幕蓋在上面；放右邊，不和字幕框重疊 */
    if (st < 147.3 || st >= 150.9) return; c.save();
      const by = 3 * RH + (H - 3 * RH) / 2, bt = (bx, col, draw) => { c.fillStyle = col; c.beginPath(); c.arc(bx, by, 46, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; draw(bx); };
      bt(W - 380, '#3a4160', bx => { c.beginPath(); c.roundRect(bx - 11, by - 26, 22, 34, 11); c.fill(); c.beginPath(); c.arc(bx, by - 2, 20, .15, Math.PI - .15); c.stroke(); c.beginPath(); c.moveTo(bx, by + 18); c.lineTo(bx, by + 28); c.stroke(); });
      bt(W - 260, '#3a4160', bx => { c.beginPath(); c.roundRect(bx - 26, by - 16, 36, 32, 7); c.fill(); c.beginPath(); c.moveTo(bx + 12, by - 3); c.lineTo(bx + 28, by - 14); c.lineTo(bx + 28, by + 14); c.lineTo(bx + 12, by + 3); c.fill(); });
      bt(W - 140, '#e0453a', bx => { c.save(); c.translate(bx, by + 4); c.rotate(Math.PI * .75); c.beginPath(); c.roundRect(-8, -26, 16, 52, 8); c.fill(); c.fillRect(-8, -26, 24, 14); c.fillRect(-8, 12, 24, 14); c.restore(); }); c.restore(); }
  // 視訊畫面的名字條
  function overlay(c, t, st) {
    if (st < 145.86 || st >= 150.9) return; const n = st < 146.6 ? 1 : st < 147.3 ? 2 : 9; c.save(); c.font = '800 34px "Comic Relief",sans-serif'; c.textBaseline = 'middle';
    for (let i = 0; i < n; i++) { const nm = GRID[i][2]; if (!nm) continue; const [x, y] = n === 1 ? [40, 60] : n === 2 ? [i * 964 + 30, 60] : [(i % 3) * 642 + 18, Math.floor(i / 3) * RH + 34], w = c.measureText(nm).width + 60;
      c.fillStyle = 'rgba(16,20,36,.62)'; c.beginPath(); c.roundRect(x, y - 24, w, 48, 24); c.fill(); c.fillStyle = '#5fe07a'; c.beginPath(); c.arc(x + 22, y, 8, 0, 7); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(nm, x + 40, y + 2); }
    c.restore();
  }
  /* 跳字：九格時放在 Mandy 那格的右上角空牆（Mandy 站偏左；不壓臉、手勢、不跨分割線） */
  return { dur: DUR, songStart: S0, frame, keys, overlay, under: (c, st) => { panels.under(c); if (panels.on) callBar(c, st); }, pop: st => st >= 145.86 && st < 150.9 ? (T6().pop ?? [1782, 108]) : [470, 110] };
}
