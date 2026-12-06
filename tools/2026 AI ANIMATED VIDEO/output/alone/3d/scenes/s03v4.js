// s03v4 — v4 46.5–68.5：Kai 康復回教室。第 13 句：6 人排成弧形做固定手勢 → 張開手牽成一排；間奏：牽著手跟拍子搖、其他同學和老師走進來；
//   第 14 句：全班 12 人一起做手勢 → 牽成一大排 → 歡呼；最後天色變晚，接下一段的夜晚。
import { THREE, V, C, prog, ease, lerp, clamp, camAt } from '../engine/world.js';
import { classroom4, makePost4, prop } from './sets4.js';
import { loadActor, standAt, face, chorusT, keepCards, worldTurn, bodyDir, bodyPt, headDir, gaze, ramp, selfPen, chorus, breath, armsOut, boxPen, palmPos, fingers, reach, holdPt } from '../engine/act4.js';
const S0 = 46.5, DUR = 22, BEAT = 60 / 97, B0 = 50.675;
export async function setup({ renderer }) {
  keepCards([3, 5]);
  const K = new THREE.Scene(); K.background = C('#cfe8ff'); const cls = await classroom4(K, renderer, { board: 'Welcome back, Kai!' });
  const ORDER = ['B1T', 'B2T', 'C2T', 'MT', 'AT', 'KT', 'LT', 'C1T', 'B3T', 'B4T', 'B5T', 'TT'], A = {};
  for (const c of ORDER) A[c] = await loadActor(K, c, c === 'KT' ? ['idle', 'walk', 'wave', 'cheer'] : ['idle', 'walk', 'cheer']);
  A.C2T.hug = window.TUNE || { in: .62, chestR: .15, down: .07 };   // C2T 手臂短又粗：雙手並排按在胸口
  /* 12/05 第二輪（新引擎）：抱好不動那幾格每個角色的殘留，用掃描挑的 hugP／hugHead（右手離左上臂遠一點、頭抬高一點；C2T 雙手往前、分開一點） */
  /* 12/06 第四輪重掃：右手扣在左上臂靠手肘一點（fR 大＝前臂低，不經過下巴）、頭抬高一點；C2T 雙手分開並排按胸口（cin＞1＝兩手各在自己那一側，不交疊）、手肘往前 */
  Object.assign(A.KT, { hugP: { gapR: .065, fR: .7 }, hugHead: -.3 }); Object.assign(A.MT, { hugP: { gapR: .1, fR: .58, sideR: .15 }, hugHead: -.15 }); Object.assign(A.C1T, { hugP: { gapR: .07, fR: .7 }, hugHead: -.3 }); Object.assign(A.AT, { hugP: { gapR: .05, fR: .85 }, hugHead: -.26 });
  A.LT.hugP = { gapR: .055, sideR: 0 }; A.C2T.notFwd = .05; A.C1T.notFwd = .05;   /* 肚子圓：第二個手勢（搖手）的位置往前 5 公分，前臂不進胸口 */ A.C2T.hugP = { cfwd: .3, cin: 1.6, cpzR: .5, cpzL: .7 };
  const OFF = [-.09, -.09, -.09, 0, 0, 0, 0, .06, .09, .09, .09, .09], slot = i => { const x = (i - 5.5) * .62 + (T3().off?.[i] ?? OFF[i]); return V(x, 0, -3.35 + .035 * x * x); }, yawOf = i => -(i - 5.5) * .62 * .16, CORE = [2, 3, 4, 5, 6, 7], SIDE = [0, 1, 8, 9, 10, 11];
  const bag = await prop('P04', .36); K.add(bag);
  const cam = new THREE.PerspectiveCamera(40, 16 / 9, .03, 300), post = makePost4(renderer, K, cam), keys = [], eyeOf = a => a.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(a, 0, .12, .08));
  const C13 = chorusT(13, 54.25), C14 = chorusT(14, 64.1), SING = [50.5, 60.3];
  // 相鄰兩人牽手的位置：兩人中間、腰的高度；左邊那個人的手在下、右邊的在上
  /* 12/02：改用 chorus 的 clasp（真的牽住）：左右兩人給同一個接觸點，chorus 會讓兩隻手各退 clasp 公尺、掌心相對 */
  /* 接觸點高度跟著兩人中比較矮的肩膀（原本固定 0.8 公尺：小孩手搆不到、和老師中間留空隙） */
  const SH = {}; for (const c of ORDER) { A[c].ch.play('idle', 0); A[c].ch.obj.updateWorldMatrix(true, true); SH[c] = A[c].B.LeftArm.getWorldPosition(V(0, 0, 0)).y; }
  const HF = {};   /* 個別兩人的牽手接觸點：fwd＝往前幾公尺（引擎預設 .06）、bend＝手臂伸直的比例（小＝接觸點高） */
  const CLASP = .016, CL = { MT: .03, AT: .03 }, clasp = code => T3().cl?.[code] ?? CL[code] ?? CLASP;
  /* 12/05 第三輪（老師 12/03 第 5 點）：相鄰兩人錯開一點時間：排在偶數位置（第 2、4、6…位）的人 know／not／alone 晚 0.06 秒；張手牽住的時間不變（牽著的兩隻手同時擺） */
  const LAG = .06, lag = (T, list, i) => list.indexOf(i) % 2 ? { ...T, know: T.know + LAG, not: T.not + LAG, alone: T.alone + LAG } : T;
  /* 12/06：C2T 以左再往左 3 公分（共 9 公分）：張手牽 MT 時兩人前臂互碰 1.8 公分；B3T 以右再往右 3 公分（共 9 公分）：第 14 句 B3T 舉手 know 時打到 C1T 前臂。12/05 站距：C2T（第 3 位）以左的人往左 6 公分、C1T（第 8 位）以右的人往右 6 公分：C2T 和 MT、LT 和 C1T 做 know 手勢、垂手時手臂會碰到（牽手接觸點用 holdPt 跟著移，HOLDWARN 仍是空的） */
  const AO = { C1T: [.34, .3, .15, .15], KT: .3, MT: [.28, .28, .15, .15], C2T: .2, LT: .16, AT: .16 }, AO14 = { C1T: [.3, .3, .15, .15], AT: .12 }, WO = { KT: .3, B3T: .3, B2T: .26, B5T: .2, TT: .26, B1T: .16 }, T3 = () => window.T3 || {};   /* 12/05 掃描挑的：手臂粗、肚子圓的人垂手時多張開一點（再多相鄰兩人的手會碰到） */
  /* 歡呼開始的時間：第 14 句放開牽著的手之後，手先垂回身體兩側再舉起來（12/05：一放手馬上舉，相鄰兩人剛分開的前臂互穿 2–3.6 公分） */
  /* 12/06：C1T、AT 垂手多張開一點只到第 13 句放手為止（60.3–60.8 慢慢收回）：第 14 句 B3T 舉手比 know、KT 搖手 not 時會打到張太開的鄰居前臂 */
  const aoOf = (code, st) => { const v = T3().ao?.[code] ?? AO[code] ?? .12, w = AO14[code]; if (w == null) return v; const k = ramp(st, 60.3, 60.8), L = x => Array.isArray(x) ? x : [x, x, 0, 0], a = L(v), b = L(w); return a.map((x, j) => lerp(x, b[j], k)); };
  const spread = (a, v) => { const [l, r, fl = 0, fr = 0] = Array.isArray(v) ? v : [v, v], z = bodyDir(a, 0, 0, 1), x = bodyDir(a, 1, 0, 0); worldTurn(a.B.LeftArm, z, l); worldTurn(a.B.RightArm, z, -r); if (fl) worldTurn(a.B.LeftArm, x, -fl); if (fr) worldTurn(a.B.RightArm, x, -fr); };   /* 垂手時手臂往外張（左、右可以不同）＋往前擺一點（弧度） */
  /* 12/05 第三輪：第一個手勢（指頭）舉手的路徑。引擎從垂手直接轉到指頭的姿勢，手會往旁邊甩出去、打到隔壁同學垂著的手臂（2–4 公分）→ 引擎接手前先把右手帶到自己胸前（手肘朝下），手從身體前面舉上去 */
  const KNP = { B3T: [-.7, -.45, 1.25] };   /* 舉手前先到的位置（手臂長的倍數：右、上、前）；個別角色可以不同 */
  const preKnow = (a, st, tk) => { const w = ease(prog(st, tk - .56, tk - (T3().kw ?? .3))); if (w <= 0 || st > tk - .1) return; const U = a.arm, k = T3().kp?.[a.code] ?? KNP[a.code] ?? [-.9, -.45, 1.1]; fingers(a, 'Right', [.12, .16, .2, .24], w); reach(a, 'Right', bodyPt(a, U * k[0], U * k[1], U * k[2]), bodyDir(a, .4, .7, .5), bodyDir(a, .55, -.45, -.1), bodyDir(a, -.4, -1, -.3), w); };
  const FO = { C1T: .15 };   /* 第 13 句排在最右邊的人，沒牽人的那隻手張開時上臂再往外一點（肚子圓，前臂貼到腰） */
  const CHP = { hx: { _: .05, C2T: .02, MT: .03, C1T: .03 }, mz: { _: .16, C2T: .22, MT: .2, C1T: .2 }, mx: { _: .03, C2T: 0, MT: 0, C1T: 0 } };   /* 放手歡呼的路徑：先往自己這一側收幾公尺（hx；肚子圓的人收少一點，不然手進大腿）、中途往前多少（mz） */
  /* 12/06 第四輪：抱住自己那段每個角色的補正（引擎 chorus 之後才做）。HX＝頭再往後抬多少（弧度；引擎的 hugHead 要到 alone 才抬滿，右前臂在那之前就經過下巴）；
     HC＝右手扣住上臂時四指彎多少（彎太多指尖插進上臂） */
  const HX = { KT: .1, C1T: .08, AT: .12, MT: .08 }, NX = { MT: .12 }, HC = { LT: [.28, .32, .36, .4] };   /* NX＝脖子往後仰多少（弧度；右前臂碰到脖子時用） */
  const hugT = T => { const sw = Math.min(.24, (T.alone - T.not) * .8), tH = Math.max(T.alone, T.not + sw * .4 + .35); return [tH, Math.max(T.open, tH + .6)]; };
  const hugFix = (a, st, T) => { const [tH, op] = hugT(T), hx = T3().hx?.[a.code] ?? HX[a.code], hc = T3().hc?.[a.code] ?? HC[a.code], nx = T3().nx?.[a.code] ?? NX[a.code];
    if (hx || nx) { const w = ramp(st, tH - .5, tH - .25, op - .3, op + .1); if (w > 0 && nx) worldTurn(a.B.Neck, bodyDir(a, 1, 0, 0), -nx * w); if (w > 0 && hx) worldTurn(a.B.Head, bodyDir(a, 1, 0, 0), -hx * w); }
    if (hc) { const w = ramp(st, tH - .3, tH - .16, op - (T3().hc0 ?? .62), op - (T3().hc1 ?? .5)); if (w > 0) fingers(a, 'Right', hc, w); } };
  /* EO＝搖手（not）時手肘往外張多少（弧度；[右, 左]）：C2T 肚子圓，右前臂掃到胸口、左手停在肚子前面時手掌貼進肚子（notFwd 只把手往前，前臂靠手肘那段還是碰到）；KT 負值＝右手往外搖時手肘收一點（第 14 句打到 AT 的左前臂） */
  const EO = { C2T: [.15, .12], KT: [-.09, 0, -.04, .06] };   /* 第 3、4 個數字＝右手肘收回的時間（not 之後幾秒開始、幾秒收完；預設 .15、.3） */
  const notFix = (a, st, T) => { const eo = T3().eo?.[a.code] ?? EO[a.code]; if (!eo) return; const [tH] = hugT(T), sw = Math.min(.24, (T.alone - T.not) * .8), t0 = T.not - sw * .6, z = bodyDir(a, 0, 0, 1);
    const wR = ramp(st, T.not - .4, T.not - .2, T.not + (eo[2] ?? .15), T.not + (eo[3] ?? .3)), wL = ramp(st, t0 - .45, t0 - .2, tH - .66, tH - .4); if (wR > 0) worldTurn(a.B.RightArm, z, -eo[0] * wR); if (wL > 0) worldTurn(a.B.LeftArm, z, eo[1] * wL); };
  const CH0 = i => (T3().c0 ?? 64.55) + (T3().cd ?? 0) * (i % 2);   /* 垂手、走路時手臂往外張多少（弧度，預設 .12／.1）；window.T3 只給掃描調參數用 */
  /* 表情（老師 12/03 選 3B）：張嘴大笑只在「在一起」的高點、每人每次 ≤1.5 秒——同學看到 Kai 回來、第 13 句張手牽成一排、第 14 句全班牽成一大排＋歡呼；
     其他時間閉嘴微笑（base 嘴，可配 happy 眼睛）、走路和看人走進來用平靜的嘴（calm）；三人一組錯開，同一畫面不全部同一個表情；老師只閉嘴微笑 */
  const expr = (code, i, st, core, anim) => { const g = i % 3, tch = code === 'TT', peak = (t0, d = 1.3) => st >= t0 && st < t0 + d;
    if (anim === 'walk') return ['base', 'calm'];
    if (st < 50.5) { if (code === 'KT') return st > 49.3 ? ['happy', 'base'] : ['base', 'calm'];   /* Kai 走進來：平靜；揮手：害羞的閉嘴笑 */
      if (st < 47.8 + i * .08) return ['base', 'calm']; return g !== 1 && peak(48.0 + g * .2) ? ['happy', 'happy'] : ['happy', 'base']; }   /* 同學看到 Kai：重逢的高點張嘴笑 1.3 秒 */
    if (st < 54.2) return ['base', 'base'];   /* 第 13 句：嘴型照歌詞，字和字中間閉嘴微笑 */
    if (st < 60.3) { if (!core) return [i % 2 ? 'happy' : 'base', g === 2 ? 'calm' : 'base'];   /* 走進來站好的同學和老師：閉嘴微笑／平靜 */
      return code !== 'AT' && peak(54.25 + g * .15) ? ['happy', 'happy'] : [i % 2 ? 'happy' : 'base', 'base']; }   /* 牽成一排：張嘴笑 1.3 秒，之後牽著手搖、閉嘴微笑 */
    if (st < 64.0) return ['base', 'base'];   /* 第 14 句 */
    if (!tch && i % 4 !== 3 && peak(64.1 + g * .15, 1.4)) return ['happy', 'happy'];   /* 全班牽成一大排＋歡呼：張嘴笑 1.4 秒（每 4 人有 1 人只閉嘴笑） */
    return [i % 2 && !tch ? 'happy' : 'base', g === 2 && st > 66 ? 'calm' : 'base']; };
  /* Kai 走進來的路線（12/02 老師：原本直線穿過站在原位的 LT、C1T）：從右後方沿著同學背後（z＝−4.05，離同學背約 45 公分，12/03 再拉開：原本看起來臉貼在 LT 頭上）走 → 在 AT 和 LT 中間的空隙往前站進自己的位置。三次貝茲曲線，用弧長等速 */
  const KP = [V(2.75, 0, -4.05), V(.75, 0, -4.05), V(-.31, 0, -4.07), slot(5)], bez = u => { const a = 1 - u; return KP[0].clone().multiplyScalar(a * a * a).addScaledVector(KP[1], 3 * a * a * u).addScaledVector(KP[2], 3 * a * u * u).addScaledVector(KP[3], u * u * u); };
  const KTAB = [0]; for (let j = 1; j <= 80; j++) KTAB.push(KTAB[j - 1] + bez(j / 80).distanceTo(bez((j - 1) / 80))); const KLEN = KTAB[80];
  const kaiAt = k => { const d = k * KLEN; let j = 1; while (j < 80 && KTAB[j] < d) j++; const u = (j - 1 + (d - KTAB[j - 1]) / Math.max(1e-6, KTAB[j] - KTAB[j - 1])) / 80, a = bez(Math.max(0, u - .01)), b = bez(Math.min(1, u + .01)); return [bez(u), Math.atan2(b.x - a.x, b.z - a.z)]; };
  const KYAW = kaiAt(1)[1], KW0 = 46.65;
  /* 穿透檢查用的盒子：別人的軀幹、頭、手掌（boxPen 量「角色的頂點」插進盒子多深） */
  const torsoBox = A => ({ name: A.code + '身體', c: bodyPt(A, 0, -.17, 0), X: bodyDir(A, 1, 0, 0), up: bodyDir(A, 0, 1, 0), nz: bodyDir(A, 0, 0, 1), hw: .13, hh: .17, th: .16 });
  const headBox = A => { const { box, hp } = A.head; return { name: A.code + '頭', c: A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, (box.min.y + box.max.y) / 2 - hp.y, (box.min.z + box.max.z) / 2 - hp.z)), X: headDir(A, 1, 0, 0), up: headDir(A, 0, 1, 0), nz: headDir(A, 0, 0, 1), hw: (box.max.x - box.min.x) * .36, hh: (box.max.y - box.min.y) * .36, th: (box.max.z - box.min.z) * .72 }; };
  const handBox = (A, sd) => { const Hd = A.B[sd + 'Hand']; Hd.updateWorldMatrix(true, false); const q = Hd.getWorldQuaternion(new THREE.Quaternion()), R = A.ch.handRest[sd], f = R.f.clone().applyQuaternion(q).normalize(), n = R.n.clone().applyQuaternion(q).normalize(); return { name: A.code + sd + '手', c: palmPos(A.ch, sd).addScaledVector(n, -.011), X: f.clone().cross(n).normalize(), up: f, nz: n, hw: .022, hh: .026, th: .014 }; };   /* 盒子放在掌心表面往手裡 0.4–1.8 公分（只量插進手裡，碰到掌心不算） */
  const chk = [];
  /* 書包背帶（12/03 老師：正面看不到背帶，書包像浮在背後）：每格量軀幹外形（Spine／Shoulder／Hips 骨頭的頂點在身體座標 x＝±8.8 公分的切片），沿表面外 0.9 公分畫兩條扁平背帶：背後 → 過肩 → 胸前 → 往外繞到腋下 */
  const strapMat = new THREE.MeshStandardMaterial({ color: '#22314f', roughness: .75, side: THREE.DoubleSide }), straps = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), strapMat); m.castShadow = true; m.frustumCulled = false; m.visible = false; K.add(m); return m; });
  const _v = V(0, 0, 0), _M = new THREE.Matrix4();
  function putBag(a) { const X = bodyDir(a, 1, 0, 0), Y = bodyDir(a, 0, 1, 0), Z = bodyDir(a, 0, 0, 1); bag.visible = true; bag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.clone().negate(), Y, Z.clone().negate()));   /* 模型背帶在 +z 那面 → 轉 180 度，背帶貼背、口袋朝外（12/02 老師：背反了） */
    bag.position.copy(a.B.Spine1.getWorldPosition(V(0, 0, 0))).addScaledVector(Z, -.215).addScaledVector(Y, -.2);   /* 位置維持 12/02 老師確認過的 */
    const cs = bodyPt(a, 0, -.12, 0), XS = [window.SX ?? .088, -(window.SX ?? .088)], R = XS.map(() => new Float32Array(72));
    a.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; _M.copy(o.bindMatrixInverse).invert(); const g = o.geometry, nm = o.skeleton.bones.map(x => x.name.replace(/^mixamorig:?/, ''));
      for (let i = 0; i < g.attributes.position.count; i++) { if (!/Spine|Shoulder|Hips/.test(nm[g.attributes.skinIndex.getComponent(i, 0)])) continue; o.getVertexPosition(i, _v); _v.applyMatrix4(_M);
        const dx = _v.x - cs.x, dy = _v.y - cs.y, dz = _v.z - cs.z, x = dx * X.x + dy * X.y + dz * X.z, y = dx * Y.x + dy * Y.y + dz * Y.z, z = dx * Z.x + dy * Z.y + dz * Z.z;
        XS.forEach((xs, k) => { if (Math.abs(x - xs) > .016) return; const b = Math.min(71, Math.floor((Math.atan2(z, y) + Math.PI) / (2 * Math.PI) * 72)), r = Math.hypot(y, z); if (r > R[k][b]) R[k][b] = r; }); } });
    XS.forEach((xs, k) => { const P = [], N = [];   /* 扁平背帶：寬 3.2 公分、厚 0.8 公分 */
      for (let d = -75; d <= (window.SE ?? 120); d += 7.5) { const b = Math.min(71, Math.floor((d * Math.PI / 180 + Math.PI) / (2 * Math.PI) * 72)); const r = R[k][b]; if (!r) continue; const ph = d * Math.PI / 180, n = Y.clone().multiplyScalar(Math.cos(ph)).addScaledVector(Z, Math.sin(ph)); P.push(cs.clone().addScaledVector(X, xs).addScaledVector(n, r + .009)); N.push(n); }
      if (P.length < 3) return;   /* 背帶下端只畫到胸前（不往外折，折角在正面看會變成一片翹起來的布） */
      const pos = [], idx = []; P.forEach((p, i) => { const n = N[i]; for (const [a1, a2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = p.clone().addScaledVector(X, a1 * .016).addScaledVector(n, a2 * .004); pos.push(q.x, q.y, q.z); } if (i) for (let j = 0; j < 4; j++) { const a0 = (i - 1) * 4 + j, b0 = (i - 1) * 4 + (j + 1) % 4, a3 = i * 4 + j, b3 = i * 4 + (j + 1) % 4; idx.push(a0, b0, b3, a0, b3, a3); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = straps[k]; m.geometry.dispose(); m.geometry = g; m.visible = true; }); }
  function frame(t, st) {
    keys.length = 0; chk.length = 0; straps.forEach(m => m.visible = false); if ((st >= 50.5 && st < 54.6) || (st >= 60.3 && st < 64.6)) keys.push('know', 'alone'); bag.visible = false;
    const night = ramp(st, 65.6, 68.3); cls.setTime(1 - .82 * night); const sway = Math.sin((st - B0) / BEAT * Math.PI) * ramp(st, 54.6, 55.4, 59.6, 60.2), pulse = Math.exp(-4 * (((st - B0) / BEAT) % 1 + 1) % 1);
    /* 12/05 第三輪：先把全部人站好（位置、原動作、看 Kai、搖擺），再算牽手接觸點，最後才做手勢、歡呼、表情（接觸點要用鄰居這一格的肩膀，不能用上一格的） */
    ORDER.forEach((code, i) => {
      const a = A[code], p = slot(i), core = CORE.includes(i); let yaw = yawOf(i), anim = 'idle', tt = st + i * .7, vis = true;
      if (code === 'KT') {   /* Kai：從右後方沿同學背後走進來 → 從空隙往前站到自己的位置 → 轉向大家 → 害羞揮手 */
        if (st < 49.3) { const [q, y] = kaiAt(ease(prog(st, KW0, 49.3)) * .12 + prog(st, KW0, 49.3) * .88); p.copy(q); yaw = y; anim = st > KW0 ? 'walk' : 'idle'; tt = (st - KW0) * 1.1; } else yaw = lerp(KYAW, yaw, ease(prog(st, 49.3, 49.75)));
        if (st >= 49.3 && st < 50.75) { anim = 'wave'; tt = st - 49.3; }
      } else if (!core) {   // 其他同學和老師：間奏時從兩邊走進來
        const from = i < 5 ? -5.3 : 5.3, t0 = 55.2 + (i < 5 ? 1 - i : i - 8) * .35, t1 = t0 + 2.6; if (st < t0) vis = false; else if (st < t1) { p.x = lerp(from, p.x, prog(st, t0, t1)); p.z = lerp(-2.75, p.z, prog(st, t0, t1)); yaw = (i < 5 ? 1 : -1) * (Math.PI / 2 - .3); anim = 'walk'; tt = st - t0 + i * .3; } else yaw = lerp((i < 5 ? 1 : -1) * (Math.PI / 2 - .3), yaw, ease(prog(st, t1, t1 + .4)));
      }
      const cheer = ramp(st, CH0(i), CH0(i) + .35); a.anim = anim; a.ch.obj.visible = vis; if (!vis) return; a.ch.obj.position.copy(p); a.ch.obj.rotation.y = yaw;
      if (cheer > 0 && anim === 'idle') { a.ch.play('idle', tt); const CL = ['LeftShoulder', 'RightShoulder'].map(n => a.B[n].quaternion.clone()); a.ch.play('idle', tt, { mix: { name: 'cheer', t: st - CH0(i) + i * .13, w: cheer } }); ['LeftShoulder', 'RightShoulder'].forEach((n, j) => { a.B[n].quaternion.copy(CL[j]); a.B[n].updateWorldMatrix(false, true); }); } else a.ch.play(anim, tt);   /* 歡呼時鎖骨維持站姿（cheer 動作會聳肩，短袖腋下就破洞） */ if (anim === 'idle' && cheer < .01) spread(a, aoOf(code, st)); if (anim === 'walk') spread(a, T3().wo?.[code] ?? WO[code] ?? .1);   /* 12/05：垂手、走路時前臂／手指插進腰側和大腿（掃描 2–5 公分）→ 手臂往外張一點 */ breath(a, tt); a.idleP = { Left: palmPos(a.ch, 'Left'), Right: palmPos(a.ch, 'Right') };   /* 垂手的位置：放開牽著的手時手回到這裡 */
      const kai = A.KT, look = core && code !== 'KT' && st < 50.4 ? ramp(st, 47.2 + i * .08, 47.8 + i * .08) : 0; if (look > 0) { worldTurn(a.B.Spine2, V(0, 1, 0), Math.sign(kai.ch.obj.position.x - p.x) * .25 * look); gaze(a, eyeOf(kai), look, .8); }
      if (anim === 'idle') worldTurn(a.B.Spine, V(0, 0, 1), .045 * sway);
    });
    /* 牽手接觸點：相鄰兩人用同一點（holdPt＝兩人相鄰肩膀中點往下、手臂垂下幾乎伸直、大腿高度、往前 6 公分）；第 13 句是中間 6 人、第 14 句是全班 12 人 */
    const ROW = st < 60.6 ? CORE : ORDER.map((_, j) => j), HP = {}; for (let k = 0; k + 1 < ROW.length; k++) { const a = A[ORDER[ROW[k]]], b = A[ORDER[ROW[k + 1]]]; if (st >= 50.5 && a.ch.obj.visible && b.ch.obj.visible && a.anim === 'idle' && b.anim === 'idle') HP[ROW[k]] = holdPt(a, b, { fwd: .06, bend: .93, ...(T3().hf?.[a.code + '-' + b.code] ?? HF[a.code + '-' + b.code]) }); }
    const held = (list, i) => { const k = list.indexOf(i), o = {}; if (k < list.length - 1 && HP[i]) o.Left = HP[i]; if (k > 0 && HP[list[k - 1]]) o.Right = HP[list[k - 1]]; return o; };
    /* 12/05：放開牽著的手（第 13 句結束）：兩隻手各自從牽手的位置往自己這一側拱起、回到垂手的位置，再交還原動作（原本 chorus 的淡出讓放手和回原動作混在一起，相鄰兩人剛分開的前臂互穿 2–5 公分） */
    const release = (a, i, list, st, t0, d = .4) => ['Left', 'Right'].forEach(sd => { const hp = held(list, i)[sd]; if (!hp || st < t0 || st > t0 + d + .2) return; const sx = sd === 'Left' ? 1 : -1, s = ease(prog(st, t0, t0 + d)), w = 1 - ramp(st, t0 + d, t0 + d + .2), p0 = hp.clone().add(bodyDir(a, 0, 0, sx > 0 ? clasp(a.code) : -clasp(a.code))), sh = a.B[sd + 'Arm'].getWorldPosition(V(0, 0, 0));
      const p = p0.lerp(a.idleP[sd], s).addScaledVector(bodyDir(a, sx * (T3().rx ?? 0), T3().ry ?? 0, sx > 0 ? (T3().rzl ?? 1) : (T3().rzr ?? -1)).normalize(), (T3().ra ?? .05) * Math.sin(Math.PI * s)), f = p.clone().sub(sh).normalize().add(V(0, -.5, 0)).normalize(), n = bodyDir(a, 0, 0, -sx).lerp(bodyDir(a, -sx, 0, 0), s).normalize();
      fingers(a, sd, [.3, .35, .4, .45], w); reach(a, sd, p, f, n, bodyDir(a, sx * .35, -.2, -1), w); });
    ORDER.forEach((code, i) => {
      const a = A[code], core = CORE.includes(i), anim = a.anim, cheer = ramp(st, CH0(i), CH0(i) + .35); a.err = null; if (!a.ch.obj.visible) return;
      if (core && st >= 50.9 && st < 60.2) { preKnow(a, st, lag(C13, CORE, i).know); a.err = chorus(a, st, lag(C13, CORE, i), { end: 59.75, openTo: held(CORE, i), clasp: clasp(code) }); hugFix(a, st, lag(C13, CORE, i)); notFix(a, st, lag(C13, CORE, i)); const fo = T3().fo?.[code] ?? FO[code]; if (fo && !held(CORE, i).Left) worldTurn(a.B.LeftArm, bodyDir(a, 0, 0, 1), fo * ramp(st, 54.2, 54.6, 59.75, 60.1)); } if (core) release(a, i, CORE, st, T3().r13 ?? 59.75);
      if (st >= 60.9 && st < 65.2 && anim === 'idle') { preKnow(a, st, lag(C14, ROW, i).know); a.err = chorus(a, st, lag(C14, ROW, i), { end: Math.max(64.5, CH0(i)), openTo: held(ROW, i), clasp: clasp(code) }); hugFix(a, st, lag(C14, ROW, i)); notFix(a, st, lag(C14, ROW, i)); }
      if (code === 'KT' && st < 54.4) putBag(a);   /* 書包在手勢之後才放（抱住自己時上半身前彎，書包要跟著） */
      /* 歡呼：雙手張開舉在臉的兩側前方（手肘朝下、上臂只往前抬一點：短袖的腋下在手臂舉高時會破洞）、左右輪流上下擺（12/03 老師：Mixamo cheer 的拳頭和隔壁的拳頭互穿、拳頭碰到自己的頭、袖子破洞；手要張開不握拳） */
      if (cheer > 0 && anim === 'idle') { const tv = (k, d) => { const v = T3()[k] ?? CHP[k]; return v == null ? d : typeof v === 'object' ? (v[code] ?? v._ ?? d) : v; }, U = a.arm, CH = window.CH3 || (code === 'C2T' ? { x: 1.45, px: .6 } : {}),   /* C2T 手臂短、肚子圓：手舉得更開，前臂不碰胸口 */ ph = (st - CH0(i)) * 2 * Math.PI * 1.6 + i * .9; a.err = ['Left', 'Right'].map((sd, j) => { const sx = sd === 'Left' ? 1 : -1, pump = .5 + .5 * Math.sin(ph + j * Math.PI), hq = prog(st, CH0(i), CH0(i) + (T3().hd ?? .5)); fingers(a, sd, [.05, .06, .07, .08], cheer);
        const tgt = bodyPt(a, sx * U * (CH.x ?? 1.2), U * ((CH.y ?? .25) + (CH.p ?? .3) * pump), U * (CH.z ?? 1.3)), hp = hq < 1 && st >= 60.9 ? held(ROW, i)[sd] : null;
        if (hp) { const q = ease(hq), qa = ease(clamp(hq / (T3().hs ?? .35))), b0 = (1 - q) * (1 - q), b1 = 2 * q * (1 - q), b2 = q * q, mix = (u, v, w) => u.clone().multiplyScalar(b0).addScaledVector(v, b1).addScaledVector(w, b2);
          const p0 = hp.clone().add(bodyDir(a, 0, 0, sx > 0 ? clasp(code) : -clasp(code))), p1 = p0.clone().add(bodyDir(a, -sx * tv('hx', .07), 0, 0)), pm = p1.clone().add(bodyDir(a, -sx * tv('mx', .03), tv('my', .08), tv('mz', .14))), sh = a.B[sd + 'Arm'].getWorldPosition(V(0, 0, 0));
          const f0 = hp.clone().sub(sh).normalize().add(V(0, -.5, 0)).normalize(), n0 = bodyDir(a, 0, 0, sx > 0 ? -1 : 1), p = mix(p0.clone().lerp(p1, qa), pm, tgt);
          fingers(a, sd, [.55, .6, .65, .7].map((c, k) => lerp(c, .05 + k * .01, ease(clamp(hq / .5)))), 1);
          return reach(a, sd, p, mix(f0, bodyDir(a, 0, 0, 1), bodyDir(a, sx * .3, 1, .15)).normalize(), mix(n0, bodyDir(a, -sx, 0, 0), bodyDir(a, sx * .1, .1, 1)).normalize(), mix(bodyDir(a, sx * .35, -.2, -1), bodyDir(a, sx * .2, -1, -.6), bodyDir(a, sx * (CH.px ?? .4), -1, -.2)), 1); }   /* 12/05 第三輪：牽著的手先鬆開、往自己這一側收（手指還朝下），再從前面舉到臉旁：手指朝下 → 朝前 → 朝上（原本第一格手就翻成手指朝上，手指插進旁邊同學的前臂 3–5 公分） */
        return reach(a, sd, tgt, bodyDir(a, sx * .3, 1, .15), bodyDir(a, sx * .1, .1, 1), bodyDir(a, sx * (CH.px ?? .4), -1, -.2), cheer) * cheer; }); }
      const [ey, mo] = expr(code, i, st, core, anim); face(a, st, ey, mo, SING, i); if (code === 'KT' && st > 47.6 && st < 49.6 && a.ch.face) a.ch.face.set(ey, mo);   /* Kai 走進來那兩秒不眨眼（12/03：剛好眨眼兩格） */
    });
    const kx = A.KT.ch.obj.position.x;
    if (window.GAP) {   /* 走位：Kai 和同學的身體、頭不可互穿；牽手：相鄰兩人的手掌不可互穿 */
      if (st < 50.9) for (const c of ['AT', 'LT', 'C1T', 'B3T']) { chk.push([A.KT, torsoBox(A[c])], [A.KT, headBox(A[c])], [A[c], torsoBox(A.KT)], [A[c], headBox(A.KT)]); }
      if (bag.visible) { const k = A.KT; chk.push([k, { name: '書包', c: bag.position.clone().addScaledVector(bodyDir(k, 0, 0, 1), -bag.dim.z * .25), X: bodyDir(k, 1, 0, 0), up: bodyDir(k, 0, 1, 0), nz: bodyDir(k, 0, 0, 1), hw: bag.dim.x / 2, hh: bag.dim.y / 2, th: bag.dim.z / 2 }]); }   /* 只量書包外側那半（模型外框含貼背的背帶環） */
      if (st > 64.7) for (let k = 0; k + 1 < ORDER.length; k++) { const a = A[ORDER[k]], b = A[ORDER[k + 1]]; chk.push([a, handBox(b, 'Right')], [b, handBox(a, 'Left')], [a, headBox(b)], [b, headBox(a)]); }
      const row = st >= 54.0 && st < 59.9 ? CORE : st >= 64.0 && st < 64.6 ? ORDER.map((_, j) => j) : []; for (let k = 0; k + 1 < row.length; k++) { const a = A[ORDER[row[k]]], b = A[ORDER[row[k + 1]]]; chk.push([a, handBox(b, 'Right')], [b, handBox(a, 'Left')]); } }
    camAt(cam, [[46.5, [-.9, 1.3, -.7], [1.1, .95, -3.2], 40, 'cut'], [50.5, [-.5, 1.3, -.5], [.5, .95, -3.2], 40], [50.5, [-.62, 1.22, .75], [-.62, .86, -3.3], 40, 'cut'], [54.5, [-.62, 1.2, .55], [-.62, .86, -3.3], 40], [60.3, [0, 1.75, 2.5], [0, .85, -3.2], 46], [64.5, [0, 1.8, 2.7], [0, .85, -3.2], 46], [68.5, [0, 2.9, 4.2], [0, .8, -3.2], 46]], st);
    if (window.LIMBVIS) { cam.updateMatrixWorld(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); window.LIMBWHO = ORDER.filter(c => A[c].ch.obj.visible && fr.intersectsSphere(new THREE.Sphere(A[c].B.Spine1.getWorldPosition(V(0, 0, 0)), .3))); }   /* 除錯：手臂穿透掃描只量鏡頭裡看得到的人 */
    if (window.CAMON) { const a = A[window.CAMON], h = a.B.Spine2.getWorldPosition(V(0, 0, 0)), d = window.CAMD || [.5, .25, 1.5]; cam.position.set(h.x + d[0], h.y + d[1], h.z + d[2]); cam.lookAt(h); cam.fov = 30; cam.updateProjectionMatrix(); }
    if (window.GAP) { const L = ORDER.map(c => A[c]).filter(a => a.err && a.ch.obj.visible); let w = 0, nm = ''; for (const [a, bx] of chk) { const d = boxPen(a, bx); if (d > w) { w = d; nm = a.code + '→' + bx.name + ' ' + window.BOXWHO; } }
      window.TRIAL = { err: L.map(a => a.err.map(e => Math.round(e * 1000) / 10)), pen: L.map(a => ['Left', 'Right'].map(x => selfPen(a, x))), frame: chk.length ? w : '', hit: nm, dbg: L.map(a => [a.code, ...a.err.map(e => Math.round(e * 1000) / 10), ...(a.dbg || []).map(e => Math.round(e * 1000) / 10)]) }; }
    post.set({ scene: K, camera: cam, sat: 1.06, tint: '#ffffff', vig: .18, fade: clamp((st - 68.0) / .5) * .85 + (1 - clamp((st - 46.5) / .4)) * .6, fadeCol: '#0c1230', t: st, focus: 4, aperture: .0002, maxblur: .002, bloom: .25 + .1 * pulse * ramp(st, 54.6, 55, 64.4, 64.6), threshold: .9, radius: .5 }); post.render();
  }
  return { dur: DUR, songStart: S0, frame, keys };
}
