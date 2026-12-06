// s04v4 — v4 68.5–94.5：第 15–18 句＋間奏 2。Mandy 跟媽媽回越南外婆家。每句：準備 → 動作 → 停住 → 反應。
//   第 15 句：床邊打瞌睡（頭點三下）→ 身體慢慢往側邊倒到枕頭上 → 手垂下
//   第 16 句：嚇一跳彈坐起來、眼睛睜大 → 左右看（牆上越南 1:00、台灣 2:00 兩個鐘）→ 抱枕頭嘆氣
//   第 17 句：手放胸口 → 比一根手指 → 全畫面回憶：操場跳繩 → 回到房間伸手想抓、畫面淡掉
//   第 18 句：雙手按胸口縮起來 → 外婆走來彎腰摸頭 → 抬頭 → 捧著牛奶喝、笑
//   間奏 2：白天的市場，三個人走出來、揮手 → 自拍傳給同學 → 第 5 天回到教室，提著伴手禮竹籃
import { THREE, V, C, prog, ease, lerp, clamp, camAt } from '../engine/world.js';
import { classroom4, makePost4, prop, phone } from './sets4.js';
import { vnRoom4, market4, schoolyard4 } from './sets4vn.js';
import { loadActor, measureSit, sitAt, standAt, face, word, keepCards, holdFrame, boxPen, worldTurn, bodyDir, bodyPt, headDir, gaze, handTrack, ramp, selfPen, restOnThigh, reach, fingers, breath, armsOut, palmPos, waveOut } from '../engine/act4.js';
const S0 = 68.5, DUR = 26, BEAT = 60 / 97, B0 = 50.5, SNAP = B0 + 62 * BEAT, CLS = B0 + 66 * BEAT;   // 88.85 自拍、91.33 回教室（都在拍點上）
const frac = x => x - Math.floor(x);
export async function setup({ renderer }) {
  keepCards([]);
  // ── 外婆家房間 ──
  const R = new THREE.Scene(); R.background = C('#0c1230'); const room = await vnRoom4(R, renderer);
  const mp = await loadActor(R, 'MPT', ['idle', 'sit']), gm = await loadActor(R, 'GT', ['idle', 'walk']); measureSit(mp); room.setTops(mp.sit.h);
  const { BED, ST } = room, EDGE = V(BED.x - .12, 0, BED.z + BED.dep / 2);
  const pw = await prop('R02', .24, 'z'), pil = new THREE.Group(); pw.rotation.x = -Math.PI / 2; pw.position.set(0, 0, pw.dim.y / 2);   /* 轉正後中心對齊群組原點（原本往下偏半個枕頭高，枕頭下半截插進大腿） */ pil.add(pw); R.add(pil); pw.traverse(o => o.isMesh && o.material.color.set('#f6e9ef'));
  Object.assign(pil, { hw: pw.dim.x / 2, hh: pw.dim.z / 2, th: pw.dim.y });
  const mug = await prop('P06', .095), mugG = new THREE.Group(); mug.position.y = -.0475; mugG.add(mug); R.add(mugG);
  /* 杯把朝哪邊：杯子頂點的平均位置偏向杯把那一側；杯身半徑＝不含杯把的那個方向的一半 */
  const MUG = (() => { let sx = 0, sz = 0, n = 0; const v = V(0, 0, 0); mug.updateWorldMatrix(true, true); mug.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); sx += v.x; sz += v.z; n++; } }); sx /= n; sz /= n; const hx = Math.abs(sx) > Math.abs(sz);
    return { h: hx ? V(Math.sign(sx), 0, 0) : V(0, 0, Math.sign(sz)), r: Math.min(mug.dim.x, mug.dim.z) / 2, hh: mug.dim.y / 2 }; })();
  // ── 回憶：操場跳繩 ──
  const J = new THREE.Scene(); await schoolyard4(J, renderer);
  const jm = await loadActor(J, 'MT', ['idle', 'jump']), jk = await loadActor(J, 'KT', ['idle', 'jump']), ja = await loadActor(J, 'AT', ['idle', 'jump']), jl = await loadActor(J, 'LT', ['idle']), jc = await loadActor(J, 'C1T', ['idle']), j2 = await loadActor(J, 'C2T', ['idle', 'cheer']);
  /* 跳繩握把：P05 模型是「兩支握把並排」，套在一隻手上會像兩個圈卡在指節（12/02 老師）→ 改用程式做一支：紅色握柄（半徑 1.2 公分、長 10 公分）＋上下黃色端蓋；原點在中心、長軸沿 y */
  const hdl = [0, 1].map(() => { const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#e0475a', roughness: .5 }), yel = new THREE.MeshStandardMaterial({ color: '#f4c430', roughness: .45 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .1, 16), red); g.add(body);
    for (const y of [-.055, .055]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .014, 16), yel); cap.position.y = y; g.add(cap); } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); J.add(g); return g; });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#e0475a', roughness: .6 }); let rope = new THREE.Mesh(new THREE.BufferGeometry(), ropeMat); rope.castShadow = true; rope.frustumCulled = false; J.add(rope);
  // ── 市場 ──
  const M = new THREE.Scene(); await market4(M, renderer);
  const mm = await loadActor(M, 'MT', ['idle', 'walk', 'wave']), mg = await loadActor(M, 'GT', ['idle', 'walk']), mo = await loadActor(M, 'MOT', ['idle', 'walk']);
  const hat = await prop('V06', .44, 'x'); M.add(hat); const bk = await prop('P12', .3, 'x'), bag = new THREE.Group(); bag.add(bk); M.add(bag); const ph = await phone(.15); M.add(ph);
  // ── 教室（第 5 天）──
  const K = new THREE.Scene(); K.background = C('#cfe8ff'); const cls = await classroom4(K, renderer, { board: 'Welcome back, Mandy!' }); cls.setTime(1);
  const km = await loadActor(K, 'MT', ['idle', 'walk']), KIDS = []; for (const c of ['KT', 'AT', 'LT', 'C1T', 'C2T']) KIDS.push(await loadActor(K, c, ['idle', 'wave', 'cheer'])); const kt = await loadActor(K, 'TT', ['idle', 'wave']);
  const bk2 = await prop('P12', .3, 'x'), bag2 = new THREE.Group(); bag2.add(bk2); K.add(bag2);

  const cam = new THREE.PerspectiveCamera(36, 16 / 9, .03, 300), post = makePost4(renderer, R, cam), keys = [];
  const D = (A, x, y, z) => () => bodyDir(A, x, y, z), eyeOf = A => A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, .12, .08));
  const headTop = (A, up = .01) => { const { box, hp } = A.head; return A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, box.max.y - hp.y + up, (box.min.z + box.max.z) / 2 - hp.z)); };
  const T15 = { un: word(15, 'unconscious'), mind: word(15, 'mind') }, T16 = { wide: word(16, 'wide'), awake: word(16, 'awake') }, T17 = { feel: word(17, 'feel'), one: word(17, 'one'), time: word(17, 'time') }, T18 = { pain: word(18, 'pain'), away: word(18, 'away') };
  const SING = [68.74, 72.5, 75.5, 82.5], ONE = [.03, .8, .9, .95], SOFT = [.14, .18, .22, .26];
  const MEM0 = 77.7, MEM1 = 80.3;
  // 籃子掛在掌心下：提把頂端在掌心
  const hang = (A, side, g, b) => { const p = palmPos(A.ch, side); g.position.copy(p).add(V(0, -b.dim.y + .02, 0)); g.rotation.set(0, A.ch.obj.rotation.y, 0); g.visible = true; };
  // 側倒：上半身繞身體前後軸往 +x（她的左邊）倒；k＝0–1
  // 左手：大腿 → 床面，路徑中間抬高 8 公分（不從大腿裡穿過去）
  const thighPt = (A, side) => { const a = A.B[side + 'UpLeg'].getWorldPosition(V(0, 0, 0)), b = A.B[side + 'Leg'].getWorldPosition(V(0, 0, 0)); return a.lerp(b, .6).addScaledVector(bodyDir(A, 0, 1, 0), .11); };
  /* s＝0–1：側倒時手掌在床面上往外、往前滑（12/02 老師：手沒滑到床面、指尖按進身體）。BED1 在臀部旁、BED2 在胸口前面的床面上 */
  /* 身體前面某一點垂直投影到床面上（不超出床的前緣）：側倒後手放的位置跟著身體算，手才搆得到 */
  const onBed = p => V(p.x, BED.top + (T().by ?? .05), Math.min(p.z, EDGE.z - .05));   /* 12/05：掌心點離床面 5 公分（原 4.2）：下面那隻手改成手肘往頭那邊平貼床面後，前臂陷進床面 0.5 公分 */
  /* 右手（上面那隻）：大腿 → 放在自己右邊腰側、髖部上面（12/05 老師 12/03 第 4 點：倒向枕頭時手臂穿過自己的辮子）。
     原本伸到胸口前面的床面：上身側倒後肩膀比床面高 30 公分，手要碰到床，手臂只能從肩膀直直往下、貼著胸口前面經過——辮子就貼在胸口上，手臂一定穿過辮子（前臂也埋進胸口 4–6 公分）。
     改成側躺時上面那隻手常見的放法：手臂順著身體側面、手掌輕放在腰側／髖部上（掌心離身體約 1 公分）；移過去的路線往身體外側、前面拱起，不從肚子前面掃過。 */
  /* 坐著時右手放在大腿上：和 restOnThigh 一樣，但手放在大腿偏外側、靠膝蓋一點（12/05：點頭、轉身看鐘時胸口和右邊辮子會壓到放在大腿內側的前臂）；回傳 [掌心點, 手指方向, 掌心方向, 手肘方向] */
  const restRP = A => { const P = T(), a = A.B.RightUpLeg.getWorldPosition(V(0, 0, 0)), b = A.B.RightLeg.getWorldPosition(V(0, 0, 0)), d = b.clone().sub(a).normalize(), up = bodyDir(A, 0, 1, 0); up.addScaledVector(d, -up.dot(d)).normalize();
    return [a.lerp(b, P.ra ?? .7).addScaledVector(up, P.rlf ?? .11).add(bodyDir(A, -(P.ro ?? .06), 0, 0)), d.clone().add(bodyDir(A, P.rd ?? .2, 0, 0)).normalize(), up.clone().negate(), bodyDir(A, -1, -.6, -.5).normalize()]; };
  const restR = A => { const [p, f, n, pole] = restRP(A); fingers(A, 'Right', [.16, .2, .24, .28]); return reach(A, 'Right', p, f, n, pole); };
  const rightBed = (A, k) => { const P = T(), hp = A.B.RightUpLeg.getWorldPosition(V(0, 0, 0)), kn = A.B.RightLeg.getWorldPosition(V(0, 0, 0)), d = kn.clone().sub(hp).normalize(), [p0, f0, n0, q0] = restRP(A), p1 = hp.clone().add(V(...(P.rh || [-.03, .21, .13]))); fingers(A, 'Right', SOFT);
    return reach(A, 'Right', p0.lerp(p1, k).addScaledVector(bodyDir(A, -(P.rax ?? 1), 0, P.raz ?? 0).normalize(), (P.rl ?? .12) * Math.sin(Math.PI * Math.pow(k, P.rk ?? .6))), f0.lerp(d.clone().add(V(0, -(P.rfd ?? .4), 0)).normalize(), k).normalize(), n0.lerp(V(...(P.rhn || [.5, -1, 0])).normalize(), k).normalize(), q0.lerp(V(...(P.rhp || [0, 1, .3])).normalize(), k).normalize()); };   /* 移過去時手往身體外側拱起（前段拱得快），不從肚子前面掃過 */
  const toBed = (A, k, p0, s = 0) => { const B1 = V(EDGE.x + (T().b1x ?? .3), BED.top + (T().by ?? .05), EDGE.z - .12), B2 = onBed(bodyPt(A, 0, T().b2y ?? .14, T().b2f ?? .3)), bed = B1.lerp(B2, s), p = p0.clone().lerp(bed, k).add(V(0, .08 * Math.sin(Math.PI * k), 0)).addScaledVector(bodyDir(A, 1, 0, .4).normalize(), (T().ll ?? .1) * Math.sin(Math.PI * k));   /* 12/05：移動時往身體左外側拱起 10 公分（坐起來收回大腿時前臂原本掃過肚子和左邊辮子） */ fingers(A, 'Left', SOFT); return reach(A, 'Left', p, V(.2 * k + .35 * s, -.3 * (1 - k), 1).normalize(), V(0, -1, 0), V(...(T().lp || [1, 0, -.3])).lerp(V(.5, .3, -1), 1 - s).normalize()); };   /* 12/05：下面那隻手的手肘往頭那邊、平貼床面（原本手肘朝上，上臂穿過左邊辮子） */
  /* ── 12/02 全片檢查後修正 ── 穿透檢查用的盒子（boxPen 量角色的頂點插進盒子多深）：床面、枕頭、杯子、手機、握把、繩子、別人的頭、手掌 */
  /* 12/05 第三輪：這一段的定案參數（window.T4 只給掃描調參數用，會蓋掉這裡的值） */
  const T0 = {
    /* 回憶跳繩：甩繩兩人（LT、C1T）空著的手外張、握把那隻手離身體遠一點、手肘朝外；紅衣男生歡呼的手往外；跳的三人站開、手舉寬一點（手不碰自己的頭、不碰旁邊的人） */
    ho: [[.06], [.25, .1]], hx: [.09, .2], hpx: [.3, 1.1], j2a: .3, vx: [1.65, 1.5, 1.75], jx: .82,
    /* 第 17 句右手放胸口：手放在兩條辮子上面（掌心離肩線 17.5 公分）、手肘往前，前臂不壓進辮子和肚子；先抬到大腿前上方 → 胸口正前方 16 公分 → 貼上 */
    fp: [-1, -.5, 1.5], fa: .3, fz: .175, fx: -.2, fy: .5, fld: .35,
    /* 12/06 第四輪：右手抬到胸口的路上，手伸太前面時手臂幾乎打直、上臂往前擺進右邊辮子 4 公分（76.0–76.25 秒）→ 先到身體右前方近一點的位置、手肘往外後方（fpm），再從胸口上方 9 公分、前面 5 公分往下貼上（fdy／ff） */
    fl: [-.24, -.02, .15], ff: .05, fdy: -.09, fpm: [-1.8, -.2, -.2],
    /* 12/06 第四輪：捧杯子喝牛奶時手肘往外、往後一點（上臂往前抬時擺進辮子 2.9 公分 → 2.1，剩下的是袖子貼著辮子） */
    mpl: [1.4, -.6, -.6],
    /* 伸手想抓那一段左手放大腿的高度；第 18 句雙手按胸口：右手疊在左手外面 4 公分、手指放平、手肘朝外前方，切到這個鏡頭時已經按好 */
    tl: .12, cz: .145, cdz: .04, cpl: [1, -.3, .8], ccr: [.05, .06, .07, .08], ct0: 81.4, ct1: 81.45, cf: 0,
    /* 外婆：站遠一點、少轉一點（手臂伸向 Mandy 頭頂時不擦過自己的頭）；站著垂手外張；走路的手臂（站姿垂手＋外張＋照腳步擺）；摸頭的手（先到自己胸前 → 頭頂上方 10 公分 → 平放；拇指翹起、指尖放平；摸完往外側繞到肩膀）；牛奶杯起點離胸口遠一點 */
    gx: .54, gz: .28, gyw: -.15, gi: [.1], gwk: [1, .2, .2], gc0: [-.14, -.05, .16], gau: .1, gp: [-1, -.4, 0], gu: .018, gth2: -.8, gc2: [0, .06, .12, .18], ga: .35, gay: .12, m0z: .19,   /* 12/06 第四輪：ga .25 → .35、gay .08 → .12：摸完頭往肩膀移時手先往外、往上繞（83.92 秒食指尖刷進頭髮 1.1 公分；抬太高 84.12 拇指會碰到抬起來的頭） */
    /* 市場：遠景三人站開 1.25 倍；走路的手臂 [混站姿, 外張, 擺幅]（Mandy、外婆、媽媽）；站著垂手外張；媽媽提籃子的手往外；Mandy 舉手機前左手先到外側前方 */
    mxs: 1.25, mwk: [[1, .28, .25], [1, .2, .2], [1, .15, .2]], mi: [[.22], [.14], [.05]], bgx: 1.25, sp0: [.22, -.2, .22], st0: .45,
    /* 教室：Mandy 走路／站著的手臂；同學垂手外張（C1T、C2T 肚子大，多張一點）；C1T 往左 4 公分、C2T 往右 14 公分（C1T 的手不碰 C2T 的手臂）；歡呼的手往外（C1T 多一點，手不碰頭） */
    kwk: [1, .25, .25], ki: [.22], ko: [[.06], [.06], [.06], [.2], [.12]], kdx: [0, 0, 0, -.04, .14], co: [0, .22, 0, .38, 0],
  };
  const T = () => window.T4 ? { ...T0, ...window.T4 } : T0, chk = [], ALL = [mp, gm, jm, jk, ja, jl, jc, j2, mm, mg, mo, km, ...KIDS, kt];
  const aabb = (o, name, top = null) => { o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(o, true), c = b.getCenter(V(0, 0, 0)), z = b.getSize(V(0, 0, 0)); if (top !== null) { c.y = top - .03; z.y = .06; } return { name, c, X: V(1, 0, 0), up: V(0, 1, 0), nz: V(0, 0, 1), hw: z.x / 2, hh: z.y / 2, th: z.z }; };
  const headBox = A => { const { box, hp } = A.head; return { name: A.code + '頭', c: A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, (box.min.y + box.max.y) / 2 - hp.y, (box.min.z + box.max.z) / 2 - hp.z)), X: headDir(A, 1, 0, 0), up: headDir(A, 0, 1, 0), nz: headDir(A, 0, 0, 1), hw: (box.max.x - box.min.x) * .36, hh: (box.max.y - box.min.y) * .36, th: (box.max.z - box.min.z) * .72 }; };
  /* 只量某些骨頭的頂點（床面：坐著時大腿下緣本來就壓在座面上，所以只量手、手臂、頭） */
  const penOf = (A, b, re) => { let w = 0, who = ''; const p = V(0, 0, 0); A.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), g = o.geometry, nm = o.skeleton.bones.map(x => x.name.replace(/^mixamorig:?/, ''));
    for (let i = 0; i < g.attributes.position.count; i++) { const bn = nm[g.attributes.skinIndex.getComponent(i, 0)]; if (!re.test(bn)) continue; o.getVertexPosition(i, p); p.applyMatrix4(M).sub(b.c); const d = Math.min(b.hw - Math.abs(p.dot(b.X)), b.hh - Math.abs(p.dot(b.up)), b.th / 2 - Math.abs(p.dot(b.nz))); if (d > w) { w = d; who = bn; } } }); window.BOXWHO = who; return Math.round(w * 1000) / 10; };
  const bedSlab = () => ({ name: '床面', c: V(BED.x, BED.top + .012 - .03, BED.z), X: V(1, 0, 0), up: V(0, 1, 0), nz: V(0, 0, 1), hw: .95, hh: .03, th: BED.dep, only: /Hand|Arm|Head|Neck|Spine2/ });   /* 竹蓆上緣＝床面＋1.2 公分 */
  const handF = (A, sd) => { const q = A.B[sd + 'Hand'].getWorldQuaternion(new THREE.Quaternion()), R = A.ch.handRest[sd]; return [R.f.clone().applyQuaternion(q).normalize(), R.n.clone().applyQuaternion(q).normalize()]; };
  const handBox = (A, sd) => { A.B[sd + 'Hand'].updateWorldMatrix(true, false); const [f, n] = handF(A, sd); return { name: A.code + sd + '手', c: palmPos(A.ch, sd).addScaledVector(n, -.011), X: f.clone().cross(n).normalize(), up: f, nz: n, hw: .022, hh: .026, th: .014 }; };   /* 掌心表面往手裡 0.4–1.8 公分 */
  const segBox = (a, b, r, name) => { const up = b.clone().sub(a), L = up.length(); up.normalize(); const X = Math.abs(up.y) < .9 ? V(0, 1, 0).cross(up).normalize() : V(1, 0, 0).cross(up).normalize(); return { name, c: a.clone().lerp(b, .5), X, up, nz: X.clone().cross(up).normalize(), hw: r, hh: L / 2, th: 2 * r }; };
  /* 嘴唇的位置（頭的頂點裡，下巴往上 fy、正中間最前面的點） */
  const mouthPt = (A, fy = .3) => { const { P, box, hp, h } = A.head, y = box.min.y + h * fy; let z = -9; for (const p of P) if (Math.abs(p.x) < .018 && Math.abs(p.y - y) < .012) z = Math.max(z, p.z); return A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, y - hp.y, z - hp.z)); };
  /* 抱枕頭（12/02 老師：枕頭穿過大腿、只用指尖捏）：枕頭直立、底邊放在大腿上面、背面貼著肚子；兩隻前臂在枕頭前面交叉抱住（左手到右下、右手到左上），手指包住枕頭側邊 */
  const hugPil = (A, sq) => { const P = T(), up = bodyDir(A, 0, 1, -(P.lean ?? .2)).normalize(), fw = bodyDir(A, 0, 0, 1); fw.addScaledVector(up, -fw.dot(up)).normalize(); const X = up.clone().cross(fw).normalize();
    const ps = P.ps ?? .95, hw = pil.hw * ps, hh = pil.hh * ps, th = pil.th * ps; pil.scale.setScalar(ps); const lap = ['Left', 'Right'].map(sd => A.B[sd + 'UpLeg'].getWorldPosition(V(0, 0, 0)).lerp(A.B[sd + 'Leg'].getWorldPosition(V(0, 0, 0)), P.la ?? .35)).reduce((a, b) => a.add(b).multiplyScalar(.5)), c = bodyPt(A, 0, 0, P.pz ?? .21).addScaledVector(fw, -.012 * sq); c.y = lap.y + (P.ly ?? .075) + hh;   /* 底邊放在大腿上面（大腿骨往上 ly），前後位置＝胸口往前 pz */ pil.visible = true; pil.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.clone().negate(), up, fw.clone().negate()));   /* 白色那面朝外 */ pil.position.copy(c);
    const err = ['Left', 'Right'].map((sd, i) => { const x = i ? -1 : 1, h = c.clone().addScaledVector(X, -x * hw * (P.phx ?? .5)   /* 12/06：原本叫 hx，和第 17 句新加的 hx（陣列）撞名 → 算出 NaN、手臂和身體不見；改名 phx */).addScaledVector(up, i ? (P.hu ?? .07) : -(P.hl ?? .045)).addScaledVector(fw, th / 2 + (P.hz ?? .012));
      fingers(A, sd, [.32, .38, .44, .5].map(q => q + .12 * sq)); return reach(A, sd, h, X.clone().multiplyScalar(-x).addScaledVector(up, i ? .12 : -.05).normalize(), fw.clone().negate(), bodyDir(A, x * .85, -1, P.pole ?? .1), 1); });
    return { c, X, up, nz: fw, hw, hh, th, err }; };
  /* 12/05 第三輪：垂手／走路時前臂貼進腰、大腿 → 上臂往外張 a、前臂再往外 f、上臂繞身體直軸往外轉 y（走路擺手時前臂不掃過肚子）；舉手的動作（歡呼）用 up */
  const spread = (A, a = 0, f = 0, y = 0, wL = 1, wR = 1) => { const z = bodyDir(A, 0, 0, 1), u = bodyDir(A, 0, 1, 0); if (a) { worldTurn(A.B.LeftArm, z, a * wL); worldTurn(A.B.RightArm, z, -a * wR); } if (y) { worldTurn(A.B.LeftArm, u, y * wL); worldTurn(A.B.RightArm, u, -y * wR); } if (f) { worldTurn(A.B.LeftForeArm, z, f * wL); worldTurn(A.B.RightForeArm, z, -f * wR); } };   /* wL／wR＝那隻手是不是垂著（舉起來揮手的手不套用） */
  /* 12/05 第三輪 走路的手臂：走路動作的手臂貼著身體前後擺，外套下襬、腰比肩膀寬的角色前臂會擺進腰和大腿 5–8 公分，只往外張要張到像企鵝才閃得開。
     改成：手臂用站姿的垂手姿勢（k＝混多少）＋往外張 out，再照腳步自己前後擺 sw 弧度（左腳在前時左手往後、右手往前；擺動面和身體側面平行，不會掃進腰和大腿） */
  const ARMB = ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'];
  const walkAt = (A, p, yaw, tw, ti, [k = 1, out = 0, sw = .2, fo = 0] = []) => { A.ch.play('idle', ti); const I = ARMB.map(n => A.B[n].quaternion.clone()); standAt(A, p, yaw, tw, 'walk'); if (k <= 0) return; ARMB.forEach((n, j) => A.B[n].quaternion.slerp(I[j], k)); A.B.LeftShoulder.updateWorldMatrix(false, true); A.B.RightShoulder.updateWorldMatrix(false, true); spread(A, .12 * k + out, fo);
    const wp = n => A.B[n].getWorldPosition(V(0, 0, 0)), leg = wp('LeftUpLeg').distanceTo(wp('LeftFoot')), s = clamp((wp('LeftFoot').sub(wp('RightFoot')).dot(V(Math.sin(yaw), 0, Math.cos(yaw))) / (leg * .5) + 1) / 2) * 2 - 1, x = bodyDir(A, 1, 0, 0); worldTurn(A.B.LeftArm, x, sw * s * k); worldTurn(A.B.RightArm, x, -sw * s * k); };
  const upOut = (A, a) => { if (!a) return; const z = bodyDir(A, 0, 0, 1); worldTurn(A.B.RightArm, z, a); worldTurn(A.B.LeftArm, z, -a); };
  const tip = (A, k) => { const z = bodyDir(A, 0, 0, 1); for (const [b, a] of [['Spine', .42], ['Spine1', .5], ['Spine2', .45], ['Neck', .12]]) worldTurn(A.B[b], z, -a * k); };

  /* 繩子從握把上端出來，先沿握把方向再伸一小段（aA、aB），才往下甩，不從手指前面穿過（12/02 老師） */
  const ropePts = [];
  function setRope(RA, RB, ph, aA, aB) { const pts = [RA.clone()], A0 = RA.clone().addScaledVector(aA, T().re ?? .07), B0 = RB.clone().addScaledVector(aB, T().re ?? .07), Ry = T().rr ?? 1.15;   /* 繩圈半徑比手高大：甩到上面時越過大家的頭，甩到下面時平貼地面（原本會從頭穿過去） */
    for (let i = 0; i <= 24; i++) { const u = i / 24, s = Ry * Math.pow(Math.sin(Math.PI * u), .6), q = A0.clone().lerp(B0, u).add(V(0, -Math.cos(ph) * s, -Math.sin(ph) * s)); q.y = Math.max(q.y, .016); pts.push(q); } pts.push(RB.clone());
    ropePts.length = 0; ropePts.push(...pts); rope.geometry.dispose(); rope.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 52, .016, 6); }

  function frame(t, st) {
    keys.length = 0; if (st >= 68.6 && st < 72.3) keys.push('mind'); else if (st >= 72.4 && st < 75.4) keys.push('wide awake'); else if (st >= 75.4 && st < 81.7) keys.push('feel'); else if (st >= 82.3 && st < 85.2) keys.push('pain away');   /* 12/03：pain 和 away 只隔 0.18 秒，跳字只留最新的字時 pain 一閃就被換掉 → 合成一個片語，從 pain 起跳、停 1.5 秒 */
    let sc = R, opt = {}, act = null, dbg = null; chk.length = 0; const LL = []; for (const a of ALL) a.err = null;
    mp.ch.obj.visible = gm.ch.obj.visible = false; pil.visible = false; mugG.visible = false; bag.visible = false; bag2.visible = false; ph.visible = false; room.setLamp(1); room.pil.visible = true;
    if (st < 72.3) {   // #15 打瞌睡 → 倒向枕頭 → 手垂下
      act = mp; sitAt(mp, EDGE, 0, st, { rest: false });
      /* 頭點三下：第 15 句第一個字開頭一下、中間一下、第三下落在 mind（12/02 mind 改 69.90；原本寫死 68.75 起、到 mind 才硬切） */
      const NP = (T15.mind - T15.un) / 2, nx = (st - T15.un) / NP, nf = nx - Math.floor(nx), nod = nx > 0 && nx < 3 && nf < .78 ? Math.sin(nf / .78 * Math.PI) : 0, fall = ramp(st, 70.25, 71.7);
      worldTurn(mp.B.Head, bodyDir(mp, 1, 0, 0), .32 * nod); worldTurn(mp.B.Spine1, bodyDir(mp, 1, 0, 0), .06 + .05 * nod); tip(mp, fall); worldTurn(mp.B.Head, bodyDir(mp, 0, 0, 1), -.25 * fall);
      /* 下面那隻手（左手）：從大腿滑到床面，側倒時再沿床面往外、往前滑到臉前面；上面那隻手（右手）一直放鬆地平放在大腿上（12/02 老師：原本右手淡出回到原動作，手肘抬起、指尖按進腰側） */
      const kL = ramp(st, 70.1, 70.5), kR = ramp(st, T().r0 ?? 70.1, T().r1 ?? 71.4);   /* 12/05：倒下前就開始移（原本 70.75 起，上身側倒時前臂壓進胸口） */ worldTurn(mp.B.Spine2, bodyDir(mp, 0, 1, 0), (T().roll ?? .45) * fall);   /* 倒下時胸口微微朝床轉，上面那隻手才搆得到床 */
      mp.err = [kR <= 0 ? restR(mp) : rightBed(mp, kR)];   /* 上面那隻手（右手）從大腿移到自己右邊腰側（12/05：原本伸到胸前的床面，手臂穿過辮子） */
      if (kL <= 0) restOnThigh(mp, 'Left', 1, .6, .1); else { mp.err.push(toBed(mp, kL, thighPt(mp, 'Left'), ramp(st, 70.5, 71.55))); if (kL < .3) restOnThigh(mp, 'Left', 1 - kL / .3, .6, .1); }   /* 12/06 第四輪：左手離開大腿的第一小段先混著放好的姿勢（70.12 秒那一格前臂碰肚子 1.3） */
      chk.push([mp, bedSlab()], [mp, aabb(room.pil, '枕頭')]);
      face(mp, st, nod > .45 || st > 70.4 ? 'blink' : 'sad', 'calm', null, 3);   /* 12/05 表情：打瞌睡用平靜的嘴（原本閉嘴微笑） */ camAt(cam, [[68.5, [EDGE.x - .55, .95, EDGE.z + 1.55], [EDGE.x + .2, .62, EDGE.z - .2], 34, 'cut'], [72.3, [EDGE.x - .35, .9, EDGE.z + 1.4], [EDGE.x + .3, .55, EDGE.z - .2], 33]], st);
      opt = { focus: cam.position.distanceTo(eyeOf(mp)) };
    } else if (st < 74.6) {   // #16 彈坐起來、睜大眼 → 左右看兩個鐘
      act = mp; sitAt(mp, EDGE, 0, st); const up = 1 - ramp(st, T16.wide - .18, T16.wide + .06), jolt = ramp(st, T16.wide - .25, T16.wide - .1, T16.wide - .05, T16.wide + .1), side = -ramp(st, 73.95, 74.15, 74.25, 74.45) + ramp(st, 74.3, 74.5);
      tip(mp, up); worldTurn(mp.B.Head, bodyDir(mp, 0, 0, 1), -.25 * up); worldTurn(mp.B.Spine2, bodyDir(mp, 0, 1, 0), (T().roll ?? .45) * up); const kL = 1 - ramp(st, T16.wide + .02, T16.wide + .35); if (kL <= 0) restOnThigh(mp, 'Left', 1, .6, .1); else { mp.err = [toBed(mp, kL, thighPt(mp, 'Left'), up)]; if (kL < .3) restOnThigh(mp, 'Left', 1 - kL / .3, .6, .1); }   /* 12/05 第三輪：左手回到大腿的最後一小段先混進放好的姿勢（73.91 秒那一格前臂碰肚子 1.4） */ (mp.err = mp.err || []).push(up > 0 ? rightBed(mp, up) : restR(mp));   /* 坐起來後右手放回大腿 */  chk.push([mp, bedSlab()], [mp, aabb(room.pil, '枕頭')]); worldTurn(mp.B.Spine1, bodyDir(mp, 1, 0, 0), -.08 * jolt); worldTurn(mp.B.Spine2, V(0, 1, 0), side * .3);
      gaze(mp, eyeOf(mp).add(V(side * 1.5, .55 * (1 - up), 1.2)), 1 - up); face(mp, st, st < T16.wide - .2 ? 'blink' : st > T16.awake + .35 ? 'sad' : 'base', st < T16.wide - .1 ? 'calm' : st < T16.awake + .3 ? 'singO' : 'sad', null, 3);   /* 看兩個鐘：想家，嘴角往下（12/02 老師：原本像偷笑） */
      camAt(cam, [[72.3, [EDGE.x + .35, .98, EDGE.z + 2.55], [EDGE.x + .3, .93, EDGE.z - .8], 40, 'cut'], [74.6, [EDGE.x + .35, .97, EDGE.z + 2.35], [EDGE.x + .3, .93, EDGE.z - .8], 39]], st); opt = { focus: cam.position.distanceTo(eyeOf(mp)) };
    } else if (st < 75.45) {   // #16 抱枕頭、嘆氣
      act = mp; sitAt(mp, EDGE, 0, st, { rest: false }); room.pil.visible = false; const sigh = ramp(st, 74.75, 75.2); worldTurn(mp.B.Spine1, bodyDir(mp, 1, 0, 0), .1 + .1 * sigh); worldTurn(mp.B.Head, bodyDir(mp, 1, 0, 0), .08 * sigh);
      dbg = hugPil(mp, sigh); mp.err = dbg.err; chk.push([mp, bedSlab()]); face(mp, st, 'sad', 'sad', null, 3); camAt(cam, [[74.6, [EDGE.x - .45, 1.0, EDGE.z + 1.45], [EDGE.x + .05, .74, EDGE.z], 34, 'cut'], [75.45, [EDGE.x - .4, .98, EDGE.z + 1.35], [EDGE.x + .05, .74, EDGE.z], 33]], st); opt = { focus: cam.position.distanceTo(eyeOf(mp)) };
    } else if (st < MEM0) {   // #17 手放胸口（feel）→ 比一根手指（one）
      act = mp; sitAt(mp, EDGE, 0, st); const U = mp.arm; gaze(mp, eyeOf(mp).add(V(-.3, .5, 2)), ramp(st, 76.6, 77.1), .6);
      const fk = (dz, dy = 0, pm = null) => ({ p: () => bodyPt(mp, U * (T().fx ?? .12), -U * (T().fy ?? .55) - dy, (T().fz ?? .135) + dz), f: D(mp, .9, .35, -(T().fa ?? 0)), n: D(mp, -(T().fa ?? 0), 0, -1), pole: D(mp, ...(pm || T().fp || [-.8, -1, .1])), curl: SOFT });   /* 12/05 第三輪：右手先抬到胸口正前方再貼上去（原本從大腿直線移到胸口，前臂穿過肚子 4.2 公分） */
      mp.err = [handTrack(mp, 'Right', st, [{ t: T17.feel - .42, p: () => bodyPt(mp, ...(T().fl || [-U * .7, -U * 1.35, .3])), f: D(mp, .5, .5, .7), n: D(mp, .3, -.5, -.8), pole: D(mp, ...(T().fpm || T().fp || [-.8, -1, .1])), curl: SOFT }, { t: T17.feel - (T().ft ?? .2), ...fk(T().ff ?? .1, T().fdy ?? 0, T().fpm) }, { t: T17.feel, ...fk(0) }], T().fld ?? .3),
        handTrack(mp, 'Left', st, [{ t: T17.one - .1, p: () => bodyPt(mp, U * (T().ox ?? 1.55), U * (T().oy ?? .45), U * (T().oz ?? 1.3)), f: D(mp, -.1, 1, .15), n: D(mp, T().onx ?? -.15, T().on ?? .5, T().onz ?? 1), pole: D(mp, .9, -1, -.2), curl: ONE }, { t: T17.one + .45, p: () => bodyPt(mp, U * (T().ox ?? 1.55), U * ((T().oy ?? .45) + .07), U * ((T().oz ?? 1.3) + .03)), f: D(mp, -.1, 1, .15), n: D(mp, -.15, T().on ?? .5, 1), pole: D(mp, .9, -1, -.2), curl: ONE }], .45)];
      chk.push([mp, bedSlab()]);   /* 比一根手指：手往前上方舉、手肘不要折到底（12/02 老師：袖子在手肘破掉）；手放低、離頭遠一點（12/03：手貼近頭時在頭的陰影裡，整隻手變深色、像戴手套） */
      face(mp, st, 'sad', 'sad', SING, 3);   /* 第 17 句想念：字和字中間難過的嘴（原本閉嘴微笑） */ camAt(cam, [[75.45, [EDGE.x - .1, .98, EDGE.z + 1.35], [EDGE.x + .12, .78, EDGE.z], 34, 'cut'], [MEM0, [EDGE.x - .08, .96, EDGE.z + 1.15], [EDGE.x + .12, .8, EDGE.z], 33]], st); opt = { focus: cam.position.distanceTo(eyeOf(mp)) };
    } else if (st < MEM1) {   // 回憶：操場跳繩（全畫面）
      sc = J; const ph2 = 2 * Math.PI * (st - B0) / (3 * BEAT), ends = [], axs = [], JD = jk.ch.clips.jump.duration;
      /* 拿繩的人：握把直立握在拳頭裡（握把軸＝橫過掌心的方向），握把中心在掌心前、被彎起的手指包住；繩子從握把上端出來（12/02 老師：繩子穿過手指、握把像套在指節上） */
      [[jl, -1.55, .6, 'Left', 1, 0], [jc, 1.55, -.6, 'Right', -1, 1]].forEach(([A, x, ry, side, s, i]) => { standAt(A, V(x, 0, 0), ry, st + x, 'idle'); spread(A, ...((T().ho || [[0], [0]])[i]));
        const sh = A.B[side + 'Arm'].getWorldPosition(V(0, 0, 0)), f = V(Math.sin(ry), 0, Math.cos(ry)), hc = sh.add(V((T().hx || [.06, .06])[i] * s, -(T().hy ?? .25), 0)).addScaledVector(f, T().hf ?? .12), w = hc.add(V(0, -Math.cos(ph2) * .07, -Math.sin(ph2) * .07));
        fingers(A, side, T().gc ?? [1.0, 1.05, 1.1, 1.1]); const ta = -(T().ta ?? .6); A.err = [reach(A, side, w, V(s * .2, -.2, 1).normalize(), V(s * Math.cos(ta), Math.sin(ta), 0), V(s * (T().hpx || [.3, .3])[i], -1, (T().hpz || [-.4, -.4])[i]))];   /* 掌心朝內偏下：握把上端斜向跳繩的人，繩子順著握把往中間出去，不從拳頭前面垂下（12/03） */ const p = palmPos(A.ch, side), [hf, hn] = handF(A, side), ax = hf.clone().cross(hn).normalize(); if (ax.y < 0) ax.negate();
        const gc = p.addScaledVector(hn, T().gn ?? .015).addScaledVector(hf, T().gf ?? .02); hdl[i].position.copy(gc); hdl[i].quaternion.setFromUnitVectors(V(0, 1, 0), ax); ends.push(gc.clone().addScaledVector(ax, .062)); axs.push(ax); face(A, st, 'happy', i ? 'calm' : 'base', null, i);   /* 甩繩的兩人：閉嘴微笑／平靜（12/05 表情規則） */
        if (window.GAP) { chk.push([A, { name: '握把', c: gc.clone(), X: hf.clone(), up: ax.clone(), nz: hf.clone().cross(ax).normalize(), hw: .012, hh: .05, th: .024 }]); LL.push(A); } });
      /* 跳的三個人：拉開一點、雙手張開往兩側上方舉（開心的 V 字），手不放在頭上、不碰旁邊的人（12/02 老師：手壓到別人的臉、像抱頭） */
      [[jm, 0, 0, 0], [ja, -(T().jx ?? .72), .02, .05], [jk, T().jx ?? .72, -.02, .1]].forEach(([A, x, ry, off], i) => { standAt(A, V(x, 0, i ? -.05 : .05), ry, 0, 'jump', {}); A.ch.play('jump', .87 + frac((st - B0) / (3 * BEAT)) * JD + off); const U = A.arm, bob = .04 * Math.sin(ph2 * 2 + i);
        A.err = ['Left', 'Right'].map(sd => { const sx = sd === 'Left' ? 1 : -1; fingers(A, sd, [.06, .08, .1, .12]); return reach(A, sd, bodyPt(A, sx * U * (T().vx || [1.5, 1.5, 1.5])[i], U * (T().vy ?? 1.25) + bob, U * (T().vz ?? .55)), bodyDir(A, sx * .5, .85, .1), bodyDir(A, sx * .1, .05, 1), bodyDir(A, sx, -.7, -.3)); });
        { const h0 = 78.3 + i * .25; face(A, st, 'happy', st >= h0 && st < h0 + 1.3 ? 'happy' : 'base', null, i + 4); }   /* 回憶裡一起跳繩（在一起的高點）：張嘴笑每人 1.3 秒、錯開，其他時間閉嘴微笑 */ LL.push(A); });
      standAt(j2, V(T().j2x ?? .4, 0, -1.6), 0, st, 'cheer'); upOut(j2, T().j2a ?? 0);   /* 紅衣男生站在 Mandy 和 Kai 中間的後面，臉不被舉起的手擋住（12/03） */ face(j2, st, 'happy', st >= 78.0 && st < 79.3 ? 'happy' : 'base', null, 9); setRope(ends[0], ends[1], ph2, axs[0], axs[1]);
      if (window.GAP) { const J3 = [jm, ja, jk]; for (const a of J3) for (const b of J3) if (a !== b) chk.push([a, headBox(b)]); for (let k = 0; k + 1 < ropePts.length; k++) { const bx = segBox(ropePts[k], ropePts[k + 1], .016, '繩子' + k); if (k < 5) chk.push([jl, bx]); else if (k > ropePts.length - 7) chk.push([jc, bx]); else for (const a of J3) chk.push([a, bx]); } }
      camAt(cam, [[MEM0, [0, 1.25, 4.6], [0, .85, 0], 36, 'cut'], [MEM1, [0, 1.2, 3.9], [0, .85, 0], 36]], st);
      opt = { sat: 1.1, tint: '#fff4e2', vig: .45, bloom: .3, threshold: .92, focus: 4, fade: clamp((st - (MEM1 - .35)) / .35) * .95 + (1 - clamp((st - MEM0) / .3)) * .9, fadeCol: '#fff8ec' };
    } else if (st < 81.75) {   // 回到房間：伸手想抓 → 手慢慢放下
      act = mp; sitAt(mp, EDGE, 0, st, { rest: false }); restOnThigh(mp, 'Left', 1, .6, T().tl ?? .105); restR(mp); const U = mp.arm; worldTurn(mp.B.Spine1, bodyDir(mp, 1, 0, 0), .16 * ramp(st, 80.3, 80.7, 81.0, 81.6)); gaze(mp, cam.position, .8);
      /* 回到房間：淡出結束後右手往前上方伸出去（手指張開）→ 抓一下（握起來，什麼都沒抓到）→ 慢慢放下（12/02 老師：看不到伸手想抓） */
      const RP = () => bodyPt(mp, -U * (T().rx ?? 1.25), U * (T().ry ?? 1.0), U * (T().rz ?? 1.45)), rk = { f: D(mp, -.2, .45, 1), n: D(mp, .05, -.35, 1), pole: D(mp, -.8, -1, -.1) };
      mp.err = [handTrack(mp, 'Right', st, [{ t: 80.9, hold: .12, p: RP, ...rk, curl: [.04, .05, .06, .08] }, { t: 81.3, p: () => RP().add(bodyDir(mp, 0, -.02, -.03)), ...rk, curl: [.62, .68, .72, .76] }], .6, 81.35, .4)]; chk.push([mp, bedSlab()]);
      face(mp, st, 'sad', 'sad', null, 3); camAt(cam, [[MEM1, [EDGE.x + .05, .92, EDGE.z + 1.55], [EDGE.x + .05, .78, EDGE.z], 33, 'cut'], [81.75, [EDGE.x + .05, .92, EDGE.z + 1.75], [EDGE.x + .05, .76, EDGE.z], 34]], st);
      opt = { focus: cam.position.distanceTo(eyeOf(mp)), fade: (1 - clamp((st - MEM1) / .45)) * .9, fadeCol: '#fff8ec' };
    } else if (st < 84.3) {   // #18 雙手按胸口縮起 → 外婆走來、彎腰摸頭 → 抬頭
      act = mp; sitAt(mp, EDGE, 0, st, { rest: false }); const U = mp.arm, curl = 1 - ramp(st, 83.6, 84.1), look = ramp(st, 83.65, 84.0);
      worldTurn(mp.B.Spine1, bodyDir(mp, 1, 0, 0), .2 * curl); worldTurn(mp.B.Head, bodyDir(mp, 1, 0, 0), .14 * curl);
      mp.err = ['Left', 'Right'].map((sd, i) => { const x = i ? -1 : 1; const cp = dz => () => bodyPt(mp, x * U * (T().cx ?? .27), -U * .45 - i * (T().cdy ?? .03), (T().cz ?? .13) + i * (T().cdz ?? 0) + dz), ck = { f: D(mp, -x * .9, .3, 0), n: D(mp, 0, 0, -1), pole: D(mp, ...(T().cpl ? [x * T().cpl[0], T().cpl[1], T().cpl[2]] : [x * .8, -1, .1])), curl: i ? T().ccr || SOFT : SOFT };
        return handTrack(mp, sd, st, [{ t: T().ct0 ?? 81.72, p: cp(T().cf ?? .1), ...ck }, { t: T().ct1 ?? 81.95, p: cp(0), ...ck }], .3); });   /* 12/05 第三輪：切到這個鏡頭時雙手已經在胸口正前方 10 公分，再貼上去（原本從大腿直線移過來，前臂穿過肚子、兩手互穿） */
      const gx = EDGE.x + (T().gx ?? .46), gz = EDGE.z + (T().gz ?? .22), walk = st < 82.95, gp = V(lerp(EDGE.x + 2.4, gx, ease(prog(st, 81.75, 82.95))), 0, gz); if (walk) walkAt(gm, gp, -Math.PI / 2 + .3, st - 81.75, st, T().gwk || [1, 0, .2]); else standAt(gm, gp, lerp(-Math.PI / 2 + .3, -Math.PI / 2 + (T().gyw ?? -.35), ease(prog(st, 82.95, 83.2))), st - 81.75, 'idle'); if (!walk) spread(gm, ...(T().gi || [0]));
      if (!walk) { const bend = ramp(st, 83.0, 83.35); worldTurn(gm.B.Spine1, bodyDir(gm, 1, 0, 0), (T().gb1 ?? .22) * bend); worldTurn(gm.B.Spine, bodyDir(gm, 1, 0, 0), (T().gb2 ?? .1) * bend); armsOut(gm, .1 * bend);   /* 彎腰時左手往外一點，不插進大腿 */ gaze(gm, eyeOf(mp), bend * (T().gg ?? 1)); }
      if (st >= 82.6) {
        const stroke = .025 * Math.sin((st - T18.pain) * 9) * ramp(st, T18.pain, T18.pain + .15);
        /* 摸頭：整個手掌貼在頭頂偏後（不是只有指尖），手指順著頭形往後下方彎，前後輕撫（12/02 老師：只有指尖碰、像戳） */
        const pat = () => headTop(mp, T().gu ?? .006).add(headDir(mp, stroke, -(T().gd ?? .012), -(T().gb ?? .03)));
        const pk = { f: () => headDir(mp, -.35, -(T().gf ?? .25), -1).normalize(), n: () => headDir(mp, T().gnx ?? 0, -1, T().gnz ?? .3).normalize(), pole: D(gm, ...(T().gp || [-.6, -1, .2])), curl: T().gc2 ?? [.14, .16, .18, .2] };
        /* 12/05 第三輪：抬手路線（原本從身側直線伸向頭頂，前臂穿過 Mandy 的頭 8.9 公分、手掃過她的肩膀）→ 先抬到自己胸前 → 到 Mandy 頭頂上方 → 手掌平放下去 */
        const toGm = () => { const d = gm.B.RightArm.getWorldPosition(V(0, 0, 0)).sub(mp.B.Head.getWorldPosition(V(0, 0, 0))); d.y = 0; return d.normalize(); }, above = () => pat().add(V(0, T().gau ?? .14, 0)).addScaledVector(toGm(), T().gat ?? .08);
        gm.err = [handTrack(gm, 'Right', st, [{ t: T().ga0 ?? 83.0, p: () => bodyPt(gm, ...(T().gc0 || [-.14, -.1, .24])), f: D(gm, .1, .1, 1), n: D(gm, 0, -1, .2), pole: D(gm, -1, -.5, -.1), curl: SOFT }, { t: T18.pain - (T().gt0 ?? .16), p: above, ...pk }, { t: T18.pain, p: pat, ...pk }, { t: 83.8, p: pat, ...pk }, (T().ge ?? 0) ? { t: 84.2, p: () => pat().add(V(0, T().geu ?? .08, 0)).addScaledVector(toGm(), T().get ?? .1), ...pk } : { t: 84.2, p: () => bodyPt(mp, .11, T().sh ?? .06, -.01), f: () => bodyDir(mp, -.15, -.35, -1).normalize(), n: () => bodyDir(mp, 0, -1, .15).normalize(), pole: D(gm, ...(T().gp || [-.6, -1, .2])), curl: [.22, .26, .3, .34], arc: () => bodyDir(mp, T().ga ?? .17, T().gay ?? .05, .02) }], T().gl ?? .3)];
        { const kp = ramp(st, T18.pain - .2, T18.pain - .02, T().gk0 ?? 84.15, T().gk1 ?? 84.3), [hf, hn] = handF(gm, 'Right'); if (kp > 0) { if (T().gth) worldTurn(gm.B.RightHandThumb1, hf, T().gth * kp); if (T().gth2) worldTurn(gm.B.RightHandThumb1, hf.clone().cross(hn).normalize(), T().gth2 * kp); } }   /* 拇指往上翹一點、離開頭髮（手掌貼在圓的頭頂上時拇指會陷進頭裡） */   /* 摸完頭，手順著頭側往外繞、滑到 Mandy 的肩膀上停住（12/03 老師：抬手時前臂穿過外婆自己的額頭） */   /* 再收回自己胸前（不從頭裡穿過去） */   /* Mandy 抬頭時外婆的手先往上抬離頭頂，再放下（不從頭裡穿過去） */
        if (st > T18.pain) chk.push([mp, handBox(gm, 'Right')], [gm, headBox(mp)]); LL.push(gm); }
      face(gm, st, 'happy', 'base', null, 7); face(mp, st, look > .5 ? 'happy' : 'sad', look > .5 ? 'base' : 'sad', SING, 3);
      camAt(cam, [[81.75, [EDGE.x - .55, 1.05, EDGE.z + 1.9], [EDGE.x + .35, .8, EDGE.z], 36, 'cut'], [84.3, [EDGE.x - .45, 1.02, EDGE.z + 1.7], [EDGE.x + .35, .82, EDGE.z], 35]], st); opt = { focus: cam.position.distanceTo(eyeOf(mp)) };
    } else if (st < 85.2) {   // #18 捧著牛奶喝 → 笑
      act = mp; sitAt(mp, EDGE, 0, st, { rest: false }); room.setLamp(1); const sip = ramp(st, 84.45, 84.75, 84.95, 85.15), U = mp.arm;
      /* 喝牛奶（12/02 老師：杯緣插進嘴唇和臉）：杯子用身體座標擺（不用骨頭的轉向），喝的時候杯口往臉那邊傾，杯緣靠臉那一點停在下嘴唇前面 6 公釐；杯把朝外 */
      const Xb = bodyDir(mp, 1, 0, 0), Yb = bodyDir(mp, 0, 1, 0), Zb = bodyDir(mp, 0, 0, 1), th = (T().tilt ?? .6) * sip, up = Yb.clone().multiplyScalar(Math.cos(th)).addScaledVector(Zb, -Math.sin(th)), toF = Yb.clone().multiplyScalar(Math.sin(th)).addScaledVector(Zb, Math.cos(th)).negate();
      const c0 = eyeOf(mp).add(bodyDir(mp, 0, -.2, T().m0z ?? .15)), c1 = mouthPt(mp, T().my ?? .3).addScaledVector(Zb, T().mz ?? .006).addScaledVector(up, -MUG.hh).addScaledVector(toF, -MUG.r), c = c0.lerp(c1, sip), X = Xb;
      { const away = toF.clone().negate(), M = new THREE.Matrix4(); if (MUG.h.x) { const xc = away.clone().multiplyScalar(MUG.h.x); M.makeBasis(xc, up, xc.clone().cross(up)); } else { const zc = away.clone().multiplyScalar(MUG.h.z); M.makeBasis(up.clone().cross(zc), up, zc); } mugG.visible = true; mugG.position.copy(c); mugG.quaternion.setFromRotationMatrix(M); }
      mp.err = ['Left', 'Right'].map((sd, i) => { const x = i ? -1 : 1; fingers(mp, sd, [.5, .55, .6, .65]); return reach(mp, sd, c.clone().addScaledVector(X, x * (MUG.r + (T().mh ?? .02))).addScaledVector(up, -.008), toF.clone().negate().addScaledVector(up, .35).normalize(), X.clone().multiplyScalar(-x), bodyDir(mp, x * (T().mpl || [.7, -1, -.3])[0], ...(T().mpl || [.7, -1, -.3]).slice(1))); });
      gaze(mp, c.clone().add(bodyDir(mp, 0, 0, .3)), 1 - sip); { const q = mugG.quaternion, up2 = V(0, 1, 0).applyQuaternion(q), X2 = V(1, 0, 0).applyQuaternion(q), nz = X2.clone().cross(up2).normalize(); dbg = { c: mugG.position.clone(), X: X2, up: up2, nz, hw: MUG.h.x ? MUG.r : MUG.r, hh: MUG.hh, th: 2 * MUG.r }; } face(mp, st, 'happy', st > 84.35 && sip > 0 ? 'base' : 'happy', null, 3);   /* 喝的時候閉嘴 */
      standAt(gm, V(EDGE.x + (T().gx ?? .46), 0, EDGE.z + (T().gz ?? .22)), -Math.PI / 2 + (T().gyw ?? -.35), st, 'idle'); spread(gm, ...(T().gi || [0])); face(gm, st, 'happy', 'base', null, 7);   /* 外婆看 Mandy 喝牛奶：閉嘴微笑 */
      camAt(cam, [[84.3, [EDGE.x - .25, .95, EDGE.z + 1.05], [EDGE.x + .05, .82, EDGE.z], 33, 'cut'], [85.2, [EDGE.x - .2, .93, EDGE.z + .95], [EDGE.x + .05, .82, EDGE.z], 32]], st); opt = { focus: cam.position.distanceTo(eyeOf(mp)) };
    } else if (st < CLS) {   // 間奏：市場 → 揮手 → 自拍
      sc = M; const stop = 87.2, k = ease(prog(st, 85.2, stop)), snap = st >= SNAP - .55;
      [[mm, 0, 0], [mg, -.55, .25], [mo, .58, .3]].forEach(([A, x, dz], i) => { const walk = st < stop, p = V(snap ? x : x * (T().mxs ?? 1.25), 0, lerp(-3.4, .6, k) - dz); let wv = 0;   /* 12/05 第三輪：遠景走路、站著時三人站開一點（手臂往外張後不互碰）；切到自拍近景才靠在一起 */ if (walk) walkAt(A, p, 0, st - 85.2 + i * .2, st - 85.2 + i * .2, (T().mwk || [[1, 0, .2], [1, 0, .2], [1, 0, .2]])[i]); else standAt(A, p, 0, st - 85.2 + i * .2, 'idle'); if (A === mm && st >= stop && st < SNAP - .55) { const w = ramp(st, stop + .1, stop + .4, SNAP - .9, SNAP - .6); mm.ch.play('idle', st, { mix: { name: 'wave', t: st - stop, w } }); spread(mm, .12, 0, 0, 1, 1 - w); waveOut(mm, w, T().mwv ?? 0); wv = w; } if (!walk) { const q = (T().mi || [[0], [0], [0]])[i]; spread(A, q[0], q[1] || 0, q[2] || 0, 1, A === mm ? 1 - wv : 1); } face(A, st, walk ? 'base' : 'happy', A === mm ? (st >= SNAP - .3 && st < SNAP + 1.1 ? 'happy' : 'base') : walk ? 'calm' : 'base', null, i + 2); });   /* 12/05 表情：走路時外婆、媽媽平靜、Mandy 閉嘴微笑；自拍那一下 Mandy 張嘴笑 1.4 秒 */
      hat.position.copy(headTop(mg, -.02)).add(headDir(mg, 0, -hat.dim.y * .56, 0)); hat.quaternion.copy(mg.B.Head.getWorldQuaternion(new THREE.Quaternion()));
      mo.err = [handTrack(mo, 'Left', st, [{ t: 85.2, p: () => bodyPt(mo, mo.arm * (T().bgx ?? 1.05), -mo.arm * 1.55, mo.arm * (T().bgz ?? .15)), f: D(mo, 0, -1, .05), n: D(mo, -1, 0, 0), pole: D(mo, .8, .2, -1), curl: [.72, .78, .82, .86] }], .1)]; hang(mo, 'Left', bag, bk);
      if (snap) {   // Mandy 舉手機自拍，外婆和媽媽靠過來
        const lean = ramp(st, SNAP - .55, SNAP - .2); worldTurn(mg.B.Spine, bodyDir(mg, 0, 0, 1), -.12 * lean); worldTurn(mo.B.Spine, bodyDir(mo, 0, 0, 1), .14 * lean); worldTurn(mo.B.Spine1, bodyDir(mo, 1, 0, 0), .04 * lean); const U = mm.arm;
        /* 自拍（12/02 老師：螢幕朝外）：左手把手機伸到左側、臉的高度（小孩手短，舉在臉前會像講電話），螢幕朝三個人的臉（掌心托住手機背面、手指貼在背面）；三個人都看手機 */
        const pp = () => bodyPt(mm, T().sx ?? .06, T().sy ?? -.02, T().sz ?? .3), grp = () => eyeOf(mm).add(eyeOf(mg)).add(eyeOf(mo)).multiplyScalar(1 / 3), nn = () => grp().sub(pp()).normalize(), ff = () => { const n = nn(), u = V(0, 1, 0); return u.addScaledVector(n, -u.dot(n)).normalize(); };
        mm.err = [handTrack(mm, 'Left', st, [{ t: SNAP - (T().st0 ?? .4), p: () => bodyPt(mm, ...(T().sp0 || [.2, -.2, .16])), f: D(mm, .2, .3, 1), n: D(mm, -.6, .3, -.5), pole: D(mm, 1, -.6, -.2), curl: [.06, .07, .08, .1] }, { t: SNAP - .2, p: pp, f: ff, n: nn, pole: D(mm, .8, -1, -.1), curl: [.06, .07, .08, .1] }], T().sl ?? .15)];   /* 12/05 第三輪：舉手機前左手先往外側前方離開外套，再舉到臉旁（原本從身側直接舉，前臂穿過外套 2.7 公分） */
        act = mm; { const [hf, hn] = handF(mm, 'Left'), Y = hf.clone(), Z = hn.clone(); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); ph.visible = true; ph.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z)); ph.position.copy(palmPos(mm.ch, 'Left')).addScaledVector(Z, (T().pt ?? .0045) + .008).addScaledVector(Y, T().pf ?? .012); }
        const lk = ramp(st, SNAP - .45, SNAP - .2); for (const A of [mm, mg, mo]) gaze(A, ph.position, lk, .8); if (window.GAP) chk.push([mm, { name: '手機', c: ph.position.clone(), X: V(1, 0, 0).applyQuaternion(ph.quaternion), up: V(0, 1, 0).applyQuaternion(ph.quaternion), nz: V(0, 0, 1).applyQuaternion(ph.quaternion), hw: ph.hw, hh: .075, th: .009 }], [mm, headBox(mo)], [mm, headBox(mg)], [mo, handBox(mm, 'Left')]);
      }
      camAt(cam, [[85.2, [.4, 1.2, 4.6], [0, 1.0, -1], 36, 'cut'], [SNAP - .55, [.2, 1.15, 3.6], [0, 1.05, 0], 34], [SNAP - .55, [-.55, 1.22, 2.75], [.08, 1.2, .45], 36, 'cut'], [CLS, [-.5, 1.2, 2.55], [.08, 1.2, .45], 35]], st);
      opt = { sat: 1.1, vig: .18, focus: cam.position.distanceTo(V(0, 1.1, .6)), aperture: .0003, flash: st >= SNAP && st < SNAP + .25 ? 1 - (st - SNAP) / .25 : 0 };
    } else {   // 第 5 天：提著竹籃回教室，同學圍過來
      sc = K; const k = ease(prog(st, CLS, CLS + 1.5)), p = V(lerp(3.0, T().kx ?? 1.25, k), 0, lerp(-1.0, T().kz ?? -1.08, k));   /* 停在兩排桌子中間的走道（12/02 老師：竹籃被椅背擋住、紅衣男生的臉被擋住） */ if (st < CLS + 1.5) walkAt(km, p, -Math.PI / 2 + .25, st - CLS, st - CLS, T().kwk || [1, 0, .2]); else standAt(km, p, lerp(-Math.PI / 2 + .25, -.2, ease(prog(st, CLS + 1.5, CLS + 1.9))), st - CLS, 'idle'); if (st >= CLS + 1.5) spread(km, ...(T().ki || [0])); face(km, st, 'happy', st >= CLS + 1.6 && st < CLS + 3.0 ? 'happy' : 'base', null, 1);   /* 回到教室（重逢）：同學圍過來時張嘴笑 1.4 秒，其他時間閉嘴微笑 */
      km.err = [handTrack(km, 'Right', st, [{ t: CLS, p: () => bodyPt(km, -km.arm * (T().bx2 ?? 1.4), -km.arm * 1.45, km.arm * (T().bz2 ?? .5)), f: D(km, 0, -1, .05), n: D(km, 1, 0, 0), pole: D(km, -.8, .2, -1), curl: [.95, 1, 1.05, 1.1] }], .1)]; hang(km, 'Right', bag2, bk2);
      KIDS.forEach((A, i) => { const x = -1.6 + i * .62 + (T().kdx || [0, 0, 0, 0, 0])[i], q = V(x, 0, -2.4 + .12 * Math.abs(i - 2)), turn = ramp(st, CLS + .2 + i * .1, CLS + .7 + i * .1), yaw = lerp(0, Math.atan2(p.x - x, p.z - q.z) * .8, turn); standAt(A, q, yaw, st + i, 'idle');
        const w = ramp(st, CLS + .8 + i * .12, CLS + 1.2 + i * .12); if (w > 0) { A.ch.play('idle', st + i, { mix: { name: i % 2 ? 'cheer' : 'wave', t: st - CLS - .8 - i * .12, w } }); if (!(i % 2)) waveOut(A, w, (T().wo || [1.1, 0, 1.1, 0, 1.1])[i]);   /* 揮手的手離開臉（12/03 老師：手掌貼在自己臉上） */ if (i % 2) upOut(A, (T().co || [0, .22, 0, .22, 0])[i] * w); } { const q = (T().ko || [[.06], [.06], [.06], [.06], [.06]])[i], hw = 1 - w; spread(A, (w > 0 ? .12 : 0) + q[0], q[1] || 0, q[2] || 0, i % 2 ? hw : 1, hw); }   /* 垂著的手往外張（重播動作後 standAt 的外張會不見，補回 .12） */ { const h0 = CLS + .9 + i * .12; face(A, st, turn > .5 ? 'happy' : 'base', i !== 2 && st >= h0 && st < h0 + 1.3 ? 'happy' : turn > .5 ? 'base' : 'calm', null, i + 2); } });   /* 同學：看到 Mandy 前平靜，揮手歡迎時張嘴笑 1.3 秒（中間那位只閉嘴笑） */
      if (window.GAP) LL.push(km, ...KIDS.filter((_, i) => !(i % 2)));
      standAt(kt, V(-2.6, 0, -3.3), .6, st, 'idle'); face(kt, st, 'happy', 'base', null, 8);   /* 老師閉嘴微笑 */
      camAt(cam, [[CLS, [.6, 1.45, 1.9], [-.2, 1.0, -2.6], 40, 'cut'], [94.5, [.4, 1.42, 1.5], [-.2, 1.0, -2.6], 38]], st); opt = { sat: 1.06, vig: .18, focus: 3.5, aperture: .0002 };
    }
    if (window.GAP) { if (act && !LL.includes(act)) LL.unshift(act); if (act && dbg) chk.push([act, { name: '道具', ...dbg }]); let w = 0, nm = ''; for (const [a, bx] of chk) { const d = bx.only ? penOf(a, bx, bx.only) : boxPen(a, bx); if (d > w) { w = d; nm = a.code + '→' + bx.name + ' ' + window.BOXWHO; } }
      window.TRIAL = { err: LL.map(a => (a.err || []).map(e => Math.round(e * 1000) / 10)), pen: LL.map(a => ['Left', 'Right'].map(x => selfPen(a, x))), frame: chk.length ? w : '', hit: nm, dbg: LL.map(a => [a.code, ...(a.err || []).map(e => Math.round(e * 1000) / 10)]) }; }
    if (window.CAMSET) { const [cp, cl, cf] = window.CAMSET; cam.position.set(...cp); cam.fov = cf; cam.updateProjectionMatrix(); cam.lookAt(V(...cl)); opt.focus = cam.position.distanceTo(V(...cl)); }   /* 除錯：固定鏡頭近看（正式畫面不會設） */
    if (window.LIMBVIS) { for (const S of [R, J, M, K]) S.visible = S === sc; cam.updateMatrixWorld(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));   /* 除錯（手臂互穿掃描）：只量這一格畫面裡、鏡頭看得到的人（正式畫面不會設） */
      window.LIMBWHO = ALL.filter(a => { let o = a.ch.obj; while (o.parent) o = o.parent; return o === sc && a.ch.obj.visible && fr.intersectsSphere(new THREE.Sphere(a.B.Spine1.getWorldPosition(V(0, 0, 0)), .3)); }).map(a => a.code); }
    const fl = opt.flash || 0; delete opt.flash;
    post.set({ scene: sc, camera: cam, sat: 1.04, tint: '#ffffff', vig: .28, fade: 0, t: st, aperture: .0009, maxblur: .005, bloom: .3, threshold: .9, radius: .5, ...opt, ...(fl > 0 ? { fade: fl * .85, fadeCol: '#ffffff' } : {}) }); post.render();
    window._flash = fl;
  }
  // 自拍後：照片傳給同學、同學回訊息（英文 Comic Relief）
  function bubble(c, x, y, w, h, a, who, col, lines) { if (a <= 0) return; c.save(); c.globalAlpha = a; c.translate(x, y); const s = .85 + .15 * ease(a); c.scale(s, s);
    c.fillStyle = 'rgba(255,250,240,.96)'; c.shadowColor = 'rgba(30,20,10,.3)'; c.shadowBlur = 18; c.beginPath(); c.roundRect(0, 0, w, h, 28); c.fill(); c.shadowBlur = 0;
    c.fillStyle = col; c.font = '800 30px "Comic Relief",sans-serif'; c.textBaseline = 'middle'; c.fillText(who, 26, 36); c.fillStyle = '#3a2a3a'; c.font = '800 42px "Comic Relief",sans-serif'; lines.forEach((l, i) => c.fillText(l, 26, 88 + i * 50)); c.restore(); }
  function overlay(c, t, st) {
    if (st >= SNAP + .4 && st < CLS) { bubble(c, T().bx ?? 700, T().by ?? 26, 520, 140, clamp((st - SNAP - .4) / .3), 'Mandy', '#d9a21a', ['Hello from Vietnam!']); bubble(c, 1560, 110, 300, 140, clamp((st - SNAP - 1.1) / .3), 'Kai', '#3a7ad8', ['Wow!']); bubble(c, 1440, 290, 440, 140, clamp((st - SNAP - 1.5) / .3), 'Angela', '#e8743a', ['See you soon!']); }
    if (st >= 85.35 && st < SNAP - .6) { const a = clamp((st - 85.35) / .4) * clamp((SNAP - .6 - st) / .3); c.save(); c.globalAlpha = a; c.font = '800 60px "Comic Relief",sans-serif'; const w = c.measureText('Vietnam').width + 70; c.fillStyle = 'rgba(255,244,216,.94)'; c.beginPath(); c.roundRect(960 - w / 2, 70, w, 96, 48); c.fill(); c.fillStyle = '#c8452e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Vietnam', 960, 120); c.restore(); }
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay, pop: st => st >= 72.3 && st < 74.6 ? [1500, 360] : [470, 110] };   // 第 16 句遠景：跳字放右邊空牆，不蓋兩個鐘
}
