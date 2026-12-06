// s08v4 — v4 155.5–163.25：尾奏（沒有歌詞）。接第 32 句月台牽成一排：
//   155.5 九個人牽著手 → 一起把牽著的手舉高、跟著鼓點輕輕跳 → 157.35 快門閃光、定格
//   → 定格畫面變成拍立得（Together again!，呼應第 20 句的暑假合照）→ 159.4 拍立得縮小往上移
//   → 片尾字 You are not alone ／ 你並不孤單（聽力版不放）→ 161.9 慢慢暗下來
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, camAt, W, H } from '../engine/world.js';
import { makePost4, prop, box, std, canvasTex, setEnv } from './sets4.js';
// 12/02 全片檢查後修正：一開始就真的牽住（和第 7 段結尾 chorus clasp 同一個握法）、兩個人同步舉高、袖子不互穿（xPen 掃描）、舉手時笑著不張「喔」嘴
// 12/05 第三輪（老師 12/03）：開頭接第 7 段結尾的 chorus（抱自己放開 → 用新牽法牽住：holdPt＋clasp，左手掌心朝後在前、右手掌心朝前在後、手指朝下包住），
//   舉高時握法不換：兩隻牽著的手一起往前、往上轉半圈（手指朝上、掌心仍然相貼）；表情：Together again 的高點一半的人張嘴笑（舉高到快門，1.44 秒），其他閉嘴微笑
import { loadActor, standAt, face, keepCards, boxPen, bodyDir, bodyPt, headDir, gaze, handTrack, ramp, selfPen, armsOut, breath, palmPos, chorus, holdPt, reach, fingers, word } from '../engine/act4.js';
const S0 = 155.5, DUR = 7.75, FZ = 157.35, BEAT = 60 / 97, B0 = 50.675;
const LISTEN = new URLSearchParams(location.search).get('nosub') === '1';
export async function setup({ renderer }) {
  keepCards([3, 5]);
  const cam = new THREE.PerspectiveCamera(40, 16 / 9, .03, 300), keys = [], T6 = () => window.T6 || {};
  const HUG = { in: .62, chestR: .15, down: .07 };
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

  bag.position.set(-3.42, 0, -.55); bag.rotation.y = .4;   /* 行李箱留在第 32 句的位置（畫面外） */
  const post = makePost4(renderer, PL, cam), D = (A, x, y, z) => () => bodyDir(A, x, y, z);
  /* 最右邊的 N2T 往右多站 12 公分：旁邊的 C2T 身體寬，not 的手會打到他（第 7、8 段同一組站位） */
  const SLOT = PK.map((_, i) => V((i - 4) * .6 + (i === 8 ? .12 : 0) + (i >= 6 ? (T6().ls ?? .04) : 0), 0, -.3 - .02 * (i - 4) ** 2)), N = PK.length;
  // 舉高的牽手點：相鄰兩人中間；h＝高度（舉高 1.14）
  /* C2T（i＝7）身體寬：和他牽手的接觸點往鄰居那邊靠（和第 7 段 cpt() 同一個比例） */ const CF = (a, b) => b === 7 ? .38 : a === 7 ? (T6().cf78 ?? .55) : .5;
  let BOB = 0; const mid = (i, j, h, fz = 0) => SLOT[i].clone().lerp(SLOT[j], i < j ? CF(i, j) : 1 - CF(j, i)).add(V(0, h + BOB, .12 - .06 * clamp((h - .8) / .5) + fz));
  const handBox = (A, sd) => { const Hd = A.B[sd + 'Hand']; Hd.updateWorldMatrix(true, false); const q = Hd.getWorldQuaternion(new THREE.Quaternion()), R = A.ch.handRest[sd], f = R.f.clone().applyQuaternion(q).normalize(), n = R.n.clone().applyQuaternion(q).normalize(); return { name: A.code + sd, c: palmPos(A.ch, sd), X: f.clone().cross(n).normalize(), up: f, nz: n, hw: .022, hh: .026, th: .014 }; };
  const snap = document.createElement('canvas'); snap.width = W; snap.height = H; const sg = snap.getContext('2d');
  const dbg = { L: [], chk: [] };
  /* 第 32 句後半的手勢時間（和第 7 段 T32 同一份）：抱自己放開、牽住在 155.70 前後（偶數位置晚 DL 秒），這段開頭還在放開的路上 */
  const T32 = { know: word(32, 'know'), not: word(32, 'not', 1), alone: T6().a32 ?? word(32, 'alone', 1) - .1, open: T6().o32 ?? 155.70 }, DL = i => i % 2 ? 0 : (T6().dl ?? .06), CLASP = .016;
  const EY32 = [0, 1, 0, 1, 1, 1, 0, 1, 0], OPEN8 = T6().open8 ?? [1, 3, 4, 5, 7];   /* 眼睛：和第 7 段結尾一樣；張嘴笑的人（Together again） */
  const R0 = T6().r0 ?? 155.96, R1 = T6().r1 ?? 156.46, HH = T6().hh ?? 1.14, ARCZ = T6().ha ?? .08, _X = V(1, 0, 0);   /* 舉高：R0 → R1（R1 落在鼓點 156.46） */
  /* 舉高時兩人前臂在手腕附近會疊在一起（掌心前後相貼、兩隻手同一個 x）：舉高時每隻手往自己這邊錯開 LAT（手掌一半相疊、手指包住對方手背，手腕分開）；
     N1T、C1T 那一對（a＝1）舉高點靠近 C1T 的頭：低一點、往 N1T 那邊一點 */
  /* 每個角色抱自己的微調（引擎 hugTarget 的 A.hugP）：和第 7 段 HUGP.plat 同一份（同一個連續鏡頭） */
  const HUGP = { KT: { fR: 0.658, fL: 0.876, gapR: 0.021, gapL: 0.013, zL: 0.8, zR: 0.524, sideL: 0.4, sideR: 0.3, fyR: 0.535, fzR: 0.71, fy: 0.083, fz: 0.5, hh: -.15 }, MT: { fR: 0.5, fL: 0.922, gapR: 0.068, gapL: 0.015, zL: 0.8, zR: 0.829, sideL: 0.133, sideR: 0.297, fyR: 0.488, fzR: 0.946, fy: 0.036, fz: 0.85, hh: -0.166 }, LT: { fR: 0.457, fL: 0.761, gapR: 0.025, gapL: 0.017, zL: 2.061, zR: 0.201, sideL: 0, sideR: 0.322, fyR: 0.598, fzR: 0.631, fy: 0, fz: 0.707, hh: -0.06 }, C1T: { nf: .05, fR: 0.657, fL: 0.758, gapR: 0.051, gapL: 0.01, zL: 1.6, zR: 0.255, sideL: 0.273, sideR: 0.5, fyR: 0.5, fzR: 0.578, fy: 0.082, fz: 0.5, hh: -.15 }, C2T: { nf: .11, cin: .991, cfwd: .16, cdown: -.03, cdz: .15, hunch: .791, cpzL: .647, cpzR: .162 } };
  const LAT = T6().lat ?? .022, PAIR = T6().pair ?? { 1: { h: -.05, x: -.03 }, 2: { lat: .03 }, 4: { lat: .036 } };   /* 12/06：Angela–Mandy 由 .032 改 .036（剛舉到頂、開始輕跳那一格兩人前臂互碰 1.0 公分） */   /* lat＝這一對錯開多少（Kai、C1T 和 Angela、Mandy 這兩對前臂比較粗）；錯開在舉高開始的 0.3 秒內就做完（手臂剛轉上來時最容易交叉） */
  function frame(t, st0) {
    const st = Math.min(st0, FZ); keys.length = 0; dbg.L = []; dbg.chk = [];
    const bob = .018 * Math.max(0, Math.sin((st - B0) / BEAT * Math.PI)) * ramp(st, R1 - .02, R1 + .18); BOB = bob;
    /* 先全部站好，再算相鄰兩人的牽手點（和第 7 段同一個做法、同一份時間） */
    for (const c of PK) { PA[c].hugP = { ...(T6().nohugp || (T6().drop || []).includes(c) ? {} : HUGP[c] || {}), ...((T6().hugp || {})[c] || {}) }; PA[c].hugHead = PA[c].hugP.hh; PA[c].notFwd = PA[c].hugP.nf; }
    PK.forEach((c, i) => standAt(PA[c], SLOT[i].clone().add(V(0, bob, 0)), 0, st + i * .3));
    const HPT = []; for (let i = 0; i + 1 < N; i++) HPT.push(holdPt(PA[PK[i]], PA[PK[i + 1]]));
    const up = ease(clamp((st - R0) / (R1 - R0))), kin = ramp(st, R0 - .1, R0), Rq = new THREE.Quaternion().setFromAxisAngle(_X, -Math.PI * up);
    PK.forEach((c, i) => { const A = PA[c], o = {}; if (window.PLAT1 && c !== window.PLAT1) return;   /* 除錯：調抱姿參數時只擺一個人 */ if (i < N - 1) o.Left = HPT[i]; if (i > 0) o.Right = HPT[i - 1];
      A.err = chorus(A, st - DL(i), T32, { short: c === 'ALTT', openTo: o, clasp: CLASP }) || [0, 0];
      gaze(A, cam.position, .45 * ramp(st, 155.5, 155.9), .6);   /* 第 7 段結尾沒有看鏡頭：慢慢轉過來，不會一格跳 */
      /* 舉高：從 chorus 牽住的位置（holdPt＋clasp）出發，接觸點往上移到 mid(…, HH)；兩隻手的前後位置、手指、掌心一起繞左右軸轉半圈
         （左手：在前掌心朝後、手指朝下 → 在後掌心朝前、手指朝上；右手相反），兩人用同一個接觸點、同一個時間，掌心一直相貼 */
      if (kin > 0) for (const [sd, j] of [['Left', i + 1], ['Right', i - 1]]) { if (j < 0 || j >= N) continue;
        const sx = sd === 'Left' ? 1 : -1, a = Math.min(i, j), pr = (T6().pair || PAIR)[a] || {}, lowC = HPT[a], hiC = mid(i, j, HH + (pr.h || 0), a <= 1 ? (T6().z01 ?? .06) : (T6().hz ?? .14)).add(V(pr.x || 0, 0, 0));
        const sh = A.B[sd + 'Arm'].getWorldPosition(V(0, 0, 0)), n0 = bodyDir(A, 0, 0, sx > 0 ? -1 : 1), f0 = lowC.clone().sub(sh).normalize().add(V(0, -.5, 0)); f0.addScaledVector(n0, -f0.dot(n0)).normalize();
        const p = lowC.clone().lerp(hiC, up).add(V(0, 0, ARCZ * Math.sin(Math.PI * up))).add(bodyDir(A, 0, 0, sx > 0 ? CLASP : -CLASP).applyQuaternion(Rq)).add(V(-sx * (pr.lat ?? LAT) * ease(clamp((st - R0 + .1) / (T6().lr ?? .3))), 0, 0));
        const f = f0.applyQuaternion(Rq), n = n0.applyQuaternion(Rq), pole = bodyDir(A, sx * .35, -.2, -1).lerp(bodyDir(A, sx * (T6().px ?? .55), -1, T6().pz ?? -.2), up);
        fingers(A, sd, [.55, .6, .65, .7], kin); A.err[sd === 'Left' ? 1 : 0] = reach(A, sd, p, f, n, pole, kin) * kin; }
      /* 表情（12/05，老師 3B）：剛牽住＝和第 7 段結尾一樣閉嘴微笑；舉高到快門＝Together again 的高點，OPEN8 這幾個人張嘴笑（R0−.05 → 快門 157.35，1.44 秒），其他人閉嘴微笑 */
      const hi = st >= R0 - .05, big = hi && OPEN8.includes(i); face(A, st, hi || EY32[i] ? 'happy' : 'base', big ? 'happy' : 'base', null, i); dbg.L.push(A);
      if (i > 0) dbg.chk.push([A, handBox(PA[PK[i - 1]], 'Left')], [PA[PK[i - 1]], handBox(A, 'Right')]); });
    camAt(cam, [[155.5, [0, 1.25, 3.55], [0, .88, -.4], 40, 'cut'], [FZ, [0, 1.32, (window.T6 || {}).cz ?? 4.25], [0, .98, -.4], 40]], st);
    if (window.CAMSET) { const [cp, cl, cf] = window.CAMSET; cam.position.set(...cp); cam.fov = cf; cam.updateProjectionMatrix(); cam.lookAt(V(...cl)); }   /* 除錯：固定鏡頭 */
    post.set({ scene: PL, camera: cam, sat: 1.08, tint: '#ffffff', vig: .2, fade: 0, aperture: .0004, maxblur: .003, bloom: .28, threshold: .9, radius: .5, t: st, focus: 4 }); post.render();
    if (st0 >= FZ) sg.drawImage(renderer.domElement, 0, 0, W, H);
    if (window.GAP) trial();
  }
  // ── 檢查：A 的手臂（上臂、前臂；hand＝true 再加手）插進 B 的身體多深（公分）：先用法線找可疑頂點，再用射線奇偶確認真的在 B 裡面 ──
  const _rm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), _rc = new THREE.Raycaster(), _DIRS = [V(.31, .92, .23).normalize(), V(-.77, .12, .63).normalize(), V(.2, -.35, -.91).normalize()];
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
  function trial(L = dbg.L) {
    let w = 0, nm = ''; for (const [A, bx] of dbg.chk) { const d = boxPen(A, bx); if (d > w) { w = d; nm = A.code + '→' + bx.name + ' ' + window.BOXWHO; } }
    const I = (T6().pairs ?? [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]]); for (const [a, b] of I) for (const [x, y] of [[a, b], [b, a]]) { const q = xPen(PA[PK[x]], PA[PK[y]]); if (q[0] > w) { w = q[0]; nm = q[1]; } }
    window.HIT = nm; window.TRIAL = { err: L.map(A => (A.err || []).map(e => Math.round(e * 1000) / 10)), pen: L.map(A => ['Left', 'Right'].map(x => selfPen(A, x))), frame: w, hit: nm };
  }
  // 拍立得：整張定格畫面縮進白框（9 個人都在照片裡），背景換成深藍 → 159.4 整張再縮小往上移
  function under(c, st) {
    if (st < FZ) return; const m = ease(clamp((st - FZ - .05) / .35)), k = ease(clamp((st - 159.4) / .7)), s = lerp(1, .62, k);
    const pw = lerp(W, 1180, m) * s, ph = pw * 9 / 16, cx = W / 2, cy = lerp(lerp(H / 2, 470, m), 330, k), px = cx - pw / 2, py = cy - ph / 2;
    c.save(); c.drawImage(snap, 0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#141a3a'); g.addColorStop(1, '#2a2050'); c.globalAlpha = m; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    const pad = 24 * m * s, bot = 120 * m * s; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 36 * m; c.fillStyle = '#fffdf6'; c.fillRect(px - pad, py - pad, pw + 2 * pad, ph + pad + bot); c.shadowBlur = 0; c.shadowColor = 'transparent';
    c.drawImage(snap, 0, 0, W, H, px, py, pw, ph);
    if (m > 0) { c.globalAlpha = m; c.fillStyle = '#3a2a3a'; c.font = `800 ${Math.round(54 * s)}px "Comic Relief",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Together again!', cx, py + ph + bot * .52); }
    const fl = clamp(1 - (st - FZ) / .32); if (fl > 0) { c.globalAlpha = fl * .9; c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); }
    c.restore();
  }
  // 片尾字（字幕版才有；聽力版不放字）＋最後暗下來（兩版都有）
  function overlay(c, t, st) {
    const k1 = clamp((st - 159.9) / .7), k2 = clamp((st - 160.5) / .7);
    if (!LISTEN && k1 > 0) { c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const s = .86 + .14 * easeOut(k1);
      c.globalAlpha = k1; c.translate(W / 2, 800); c.scale(s, s); c.font = '800 132px "Comic Relief",sans-serif'; c.shadowColor = 'rgba(255,200,90,.85)'; c.shadowBlur = 40; c.lineWidth = 18; c.strokeStyle = 'rgba(16,20,50,.82)'; c.strokeText('You are not alone', 0, 0);
      c.shadowBlur = 0; c.shadowColor = 'transparent'; c.fillStyle = '#fff6da'; c.fillText('You are not alone', 0, 0); c.restore();
      if (k2 > 0) { c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.globalAlpha = k2; c.translate(W / 2, 930 + 14 * (1 - easeOut(k2))); c.font = '700 78px "Microsoft JhengHei","Segoe UI",sans-serif'; c.lineWidth = 14; c.strokeStyle = 'rgba(16,20,50,.82)'; c.strokeText('你並不孤單', 0, 0); c.fillStyle = '#ffe08a'; c.fillText('你並不孤單', 0, 0); c.restore(); } }
    const f = clamp((st - 161.9) / 1.3); if (f > 0) { c.fillStyle = `rgba(5,6,15,${f})`; c.fillRect(0, 0, W, H); }
  }
  return { dur: DUR, songStart: S0, frame, keys, under, overlay };
}
