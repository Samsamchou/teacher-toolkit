// s05v4 — v4 94.5–116.5：副歌 2（第 19–26 句）。暑假：大家在不同地方，還是連在一起。每句：準備 → 動作 → 停住 → 反應。
//   第 19 句：結業式傍晚的校門口，Kai 指夕陽（night）→ 搖手（not）→ 退著走、大揮手 → 轉身走，回頭再看一眼
//   第 20 句：Kai 招手叫大家 → 同學跑進來排一排、手牽手（真的牽住）→ 老師側面拿相機拍照 → 閃光（together）→ 變成一張拍立得
//   第 21 句：夜裡 Kai 坐在家門前看星星（先看到他看的星空）→ 站起來（有起身動作）做固定手勢 → 張手，窗戶的燈一盞一盞亮起來
//   第 22 句：三格：C1 在海邊、C2 在家、Mandy 在外婆家，各自轉過來做手勢 → 張手，家人從後面走進來站在旁邊
//   第 23 句：四格（海邊 Luke、山坡 Kai＋腳踏車、家裡 Angela、越南河邊 Mandy）：張開雙臂（Anywhere）→ 點手腕（whenever），四格一起由白天變夜晚
//   第 24 句：同四格：雙手合著 → 拉開（Apart）→ 靠中間的手往畫面中央伸（together），掌心靠近
//   第 25 句：左 Angela 拿筆在桌邊寫明信片（字隨筆出現）、右 Kai 坐在床邊讀明信片、貼在胸口、放到腿上 → 兩人做手勢 → 張手
//   第 26 句：開學日早上校門口：Kai 從校門裡跑出來、煞停 → 全班 11 人圍成大半圓做手勢 → 張手牽成一圈
// 12/03 全片檢查修正（C 組）：牽手改成真的牽住（clasp）、老師拍照改側面、明信片與筆、起身／放手的過渡（blendTo）、窗燈、星空、家人站位、腳踏車、斗笠、半圓站位
import { THREE, V, C, prog, ease, lerp, clamp, camAt, W, H, hash } from '../engine/world.js';
import { kaiRoom4, homeSet, street4, makePost4, makePanels, prop, box, std, canvasTex } from './sets4.js';
import { vnRoom4 } from './sets4vn.js';
import { gate4, beach4, hill4, river4 } from './sets4out.js';
import { loadActor, measureSit, sitAt, standAt as standAt0, face, word, chorusT, keepCards, boxPen, worldTurn, bodyDir, bodyPt, headDir, gaze, handTrack, ramp, selfPen, reach, fingers, chorus, palmPos, armsOut, restOnThigh, holdPt, BEAT_ALONE, chest } from '../engine/act4.js';
const S0 = 94.5, DUR = 22, UP = V(0, 1, 0);
export async function setup({ renderer }) {
  keepCards([3, 5]);
  /* 12/05：站姿時有些人的前臂會插進自己的腰、大腿（C1、Mandy 手臂粗、身體寬）→ 站著（idle）時這幾個人的手臂再往外張一點 */
  const XO = A => ((window.T5 || {}).xo || {})[A.code] ?? A.xo ?? { C1T: .2, MT: .16, C2T: .1 }[A.code] ?? 0, standAt = (A, p, yaw = 0, t = 0, anim = 'idle', o = {}) => { standAt0(A, p, yaw, t, anim, o); if (anim === 'idle' && XO(A)) armsOut(A, XO(A)); };
  const cam = new THREE.PerspectiveCamera(36, 16 / 9, .03, 300), keys = [], panels = makePanels(renderer), T5 = () => window.T5 || {};
  /* 刪掉貼圖是藍色的三角面（三個頂點有兩個是藍色就刪）；幾何先複製一份，不影響別的地方 */
  const stripBlue = g => { let cut = 0; g.traverse(o => { if (!o.isMesh || !o.material.map || !o.material.map.image) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const px = cx.getImageData(0, 0, cv.width, cv.height).data; o.geometry = o.geometry.clone(); const geo = o.geometry, uv = geo.attributes.uv, fy = o.material.map.flipY;
    const blue = i => { const u = ((uv.getX(i) % 1) + 1) % 1, v = ((uv.getY(i) % 1) + 1) % 1, x = Math.min(cv.width - 1, Math.floor(u * cv.width)), y = Math.min(cv.height - 1, Math.floor((fy ? 1 - v : v) * cv.height)), k = (y * cv.width + x) * 4; return px[k + 2] > px[k] + 35 && px[k + 2] > px[k + 1] + 8 ? 1 : 0; };
    const idx = geo.index ? Array.from(geo.index.array) : [...Array(geo.attributes.position.count).keys()], keep = []; for (let t = 0; t < idx.length; t += 3) { if (blue(idx[t]) + blue(idx[t + 1]) + blue(idx[t + 2]) >= 2) { cut++; continue; } keep.push(idx[t], idx[t + 1], idx[t + 2]); } geo.setIndex(keep); }); return cut; };
  const KIDS = ['B1T', 'B2T', 'MT', 'C1T', 'AT', 'KT', 'LT', 'C2T', 'B3T', 'B4T', 'B5T'];
  // ── 校門口（第 19、20、26 句）──
  const G = new THREE.Scene(); const gate = await gate4(G, renderer), GA = {};
  for (const c of KIDS) GA[c] = await loadActor(G, c, c === 'KT' ? ['idle', 'walk', 'wave', 'run'] : ['idle', 'wave', 'run', 'cheer']);
  GA.C2T.hug = { in: .62, chestR: .15, down: .07 }; GA.LT.hugP = { fR: .5 }; GA.AT.hugP = { zL: 2.4, fR: .7 }; GA.AT.hugHead = -.16; GA.C2T.hugP = { cin: 1.15, cdz: .08 }; GA.MT.hugP = { zR: -.2, zL: 1.6 };   /* 12/06：Mandy 兩手肘往下一點（右前臂不壓進左肩） */ GA.B2T.hugP = { gapR: .04 }; GA.KT.hugP = { fR: .85, sideR: .55 }; GA.KT.hugHead = -.3; /* 12/06：Kai 抱自己右前臂離頭 */   /* 12/06：B2 右手離左上臂遠一點（左前臂打開時不掃過右手食指） */ GA.C1T.notFwd = GA.C2T.notFwd = .05;   /* not 搖手往前 5 公分，前臂不擦過肚子 */   /* 12/05 新引擎下抱好時的殘留：Luke 右手放到左上臂中間一點、Angela 左手肘方向調整（掃描挑的） */ const gT = await loadActor(G, 'TT', ['idle']);
  const bag = await prop('P04', .36); G.add(bag); const cam7 = await prop('P07', .16, 'x'), polar = new THREE.Group(); cam7.position.y = -cam7.dim.y / 2; polar.add(cam7); G.add(polar); const gift = await prop('P12', .3, 'x'); G.add(gift);
  // ── Kai 家門前（第 21 句）──
  const ST = new THREE.Scene(); const street = await street4(ST, renderer), kS = await loadActor(ST, 'KT', ['idle', 'sit']); measureSit(kS);
  const hero = street.win.find(w => w.h.x === 0 && w.h.n === 'O02'), front = new THREE.Box3().setFromObject(hero.h.o, true).max.z, BX = -.62, bench = box(.9, kS.sit.h, .36, std('#8a5a36', { roughness: .8 }), BX, kS.sit.h / 2, front + .55); ST.add(bench);
  const wins = street.win.slice().sort((a, b) => Math.abs(a.h.x) - Math.abs(b.h.x));
  // 窗戶亮燈：房子模型的窗是貼圖，只靠點光源看不出亮 → 在玻璃前面貼一片暖色柔光（加法混色），一盞一盞亮
  const glowTex = canvasTex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 76); g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(.65, 'rgba(255,190,110,.8)'); g.addColorStop(1, 'rgba(255,160,80,.25)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const GLOW = T5().glow || [[.82, 1.62, 2.0, 1.0, -.69], [-1.24, 1.64, .5, .64, -.66], [-11.36, 7.0, 1.9, 1.25, -15.1], [-11.7, 4.8, 2.0, 1.3, -15.1], [-12.18, 2.0, 1.6, 1.25, -15.1]];   /* 家裡的大窗、門上的玻璃、左邊那棟的三扇窗 */
  const glows = GLOW.map(([x, y, w, h, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glowTex.tx, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.position.set(x, y, z); ST.add(m); return m; });
  // 星空：Kai 抬頭看的那片天（加亮的星星，原本 2 px 的星星在畫面上看不出來）
  const starTex = canvasTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.22, 'rgba(255,248,220,.95)'); g.addColorStop(.5, 'rgba(255,240,200,.25)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const starPts = (n, seed, size) => { const p = []; for (let i = 0; i < n; i++) { const az = (hash(i + seed) - .5) * 2.4 - .35, el = .45 + 1.0 * hash(i * 3 + seed + 1); p.push(Math.sin(az) * Math.cos(el) * 110, Math.sin(el) * 110, Math.cos(az) * Math.cos(el) * 110); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: starTex.tx, color: '#fff6dc', size, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); ST.add(m); return m; };
  const starsS = starPts(150, 11, 7), starsB = starPts(22, 77, 18);
  // ── 海邊（第 22 句 C1＋弟弟；第 23–24 句 Luke）──
  const BE = new THREE.Scene(); const beach = await beach4(BE, renderer), bC1 = await loadActor(BE, 'C1T', ['idle', 'walk']), bB1 = await loadActor(BE, 'B1T', ['idle', 'walk']), bL = await loadActor(BE, 'LT', ['idle']);
  // ── C2 的家（第 22 句）──
  const HC = new THREE.Scene(); HC.background = C('#101833'); const hC = await homeSet(HC, renderer, { wall: '#c9b4e0', curtain: '#f2d2ff' }), hC2 = await loadActor(HC, 'C2T', ['idle']), hB3 = await loadActor(HC, 'B3T', ['idle', 'walk']); hC2.hug = { in: .62, chestR: .15, down: .07 }; hC2.hugP = { cin: 1.15, cdz: .07 };   /* 12/06：雙手按胸口時兩手各在自己那一側、左手再往前 2 公分（小指不壓進另一隻前臂） */
  // ── 外婆家（第 22 句 Mandy＋外婆）──
  const VR = new THREE.Scene(); VR.background = C('#0c1230'); const vr = await vnRoom4(VR, renderer), vM = await loadActor(VR, 'MPT', ['idle']), vG = await loadActor(VR, 'GT', ['idle', 'walk']);
  /* 12/06：穿睡衣的 Mandy（MPT）頭大、手臂短：交叉抱自己時上面那隻前臂一直壓進脖子（試過 zL／zR／fR／hugHead 都不到 0）→ 改用引擎的「雙手按胸口」（A.hug），兩手各在自己那一側、抱在辮子下面；not 搖手往前 10 公分（不擦過胸口） */
  vM.hug = { in: .62, chestR: .15, down: .07 }; vM.hugP = { cin: 1.3, cfwd: .22, cdown: .05, cdz: .07, hunch: .4 }; vM.notFwd = .1;
  bC1.notFwd = hC2.notFwd = .05;
  // ── 山坡（Kai）、Angela 的家、越南河邊（Mandy）──
  const HI = new THREE.Scene(); const hill = await hill4(HI, renderer), hK = await loadActor(HI, 'KT', ['idle']);
  { /* 腳踏車搬到 Kai 右後方（畫面右邊、比較遠）：四格的裁切看得到整台車 */ const bp = T5().bike || [1.25, -3.9, .3], ry = new THREE.Raycaster(V(bp[0], 20, bp[1]), V(0, -1, 0)); hill.bike.visible = false; hill.g.updateMatrixWorld(true); const hgt = ry.intersectObject(hill.g, true).filter(h => h.object.visible)[0]; hill.bike.visible = true; hill.bike.position.set(bp[0], hgt ? hgt.point.y : 0, bp[1]); hill.bike.rotation.y = bp[2]; }
  const HA = new THREE.Scene(); HA.background = C('#101833'); const hA = await homeSet(HA, renderer, { wall: '#e0b3a6', curtain: '#ffd2a0' }), aA = await loadActor(HA, 'AT', ['idle']); aA.hugP = { zL: 1.4, gapR: .035, sideL: .5, fR: .92 }; aA.hugHead = -.2;   /* 12/06：Angela 抱自己（第 25 句）右手抓左上臂靠手肘、頭稍抬：前臂不碰頭、放開時不擦過胸口 */
  const desk = await prop('R05', .7); const AP = V(-.35, 0, .15), toA = V(.71, 0, -.71); desk.position.copy(AP).addScaledVector(toA, -(T5().dk ?? .58));   /* 桌子離 Angela 遠一點：肚子不貼進桌緣 */ desk.rotation.y = 2.36; HA.add(desk); const dTop = desk.dim.y;
  /* 12/05：抱自己全部交給 chorus 內建的 hugTarget（原本這裡的 hugArc／hugFr／freezeHug 自訂調整拿掉，不然會蓋掉引擎的修正） */
  /* 12/06：C1 交叉抱自己時右前臂一直碰到頭、放開時擦過胸口（試過十幾組 hugP／hugHead 都不到 0）→ 改用引擎的「雙手按胸口」（A.hug，和 C2 一樣），兩手各在自己那一側 */
  for (const A of [bC1, GA.C1T]) { A.hug = { in: .62, chestR: .15, down: .07 }; A.hugP = { cin: 1.15, cfwd: .2, cdown: .05, cdz: .06, hunch: .4 }; A.openArcR = .1; }   /* openArcR：放開時右手往前多繞 10 公分（前臂不擦過肚子） */
  const RV = new THREE.Scene(); const river = await river4(RV, renderer), rM = await loadActor(RV, 'MT', ['idle']); rM.xo = .24;   /* 12/05：河邊這格的 Mandy 放下手時手臂張開一點（前臂不貼進肚子） */ const hat = await prop('V06', .4, 'x'); RV.add(hat); const hatCut = stripBlue(hat);   /* 斗笠模型帽簷下面有一條藍色帶子，會從額頭露出來 → 依貼圖顏色把藍色的三角面刪掉 */
  // ── Kai 房間（第 25 句）：Kai 坐在床邊（床面調到他的坐高），讀完把明信片放在腿上，兩手空出來做手勢 ──
  const KR = new THREE.Scene(); KR.background = C('#0c1230'); const room = await kaiRoom4(KR, renderer), kP = await loadActor(KR, 'KT', ['idle', 'sit']); room.g.children.forEach(o => { if (o.isGroup && Math.abs(o.position.x + 1.1) < .01 && Math.abs(o.position.y - .78) < .01) { o.scale.y *= (2.688 - .92) / (2.688 - .78); o.position.y = .92; } });   /* 窗簾下擺提高到 .92，不穿進檯燈燈罩（同 s01） */ measureSit(kP); room.setTops(kP.sit.h); kP.hugP = { fR: .85 }; kP.hugHead = -.16; kP.notFwd = .04;   /* 12/06：坐著抱自己，右手抓左上臂靠手肘、頭稍抬（前臂不碰頭）；not 搖手往前 4 公分（不擦過胸口） */
  const KSEAT = V(T5().kx ?? .36, 0, room.BED.z + room.BED.dep / 2);
  // 明信片：Kai 那張寫好的；Angela 那張的字隨筆一個一個出現（k＝寫到哪，0–1）
  const CW = 320, CH = 224, L1 = { y: 92, f: '800 44px "Comic Relief"', s: 'Miss you!', cx: 160 }, L2 = { y: 150, f: '700 32px "Comic Relief"', s: '- Angela', cx: 175 };
  const cardDraw = (c, w, h, k = 1) => { c.fillStyle = '#fffdf4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8743a'; c.lineWidth = 10; c.strokeRect(6, 6, w - 12, h - 12); c.textAlign = 'center';
    for (const [L, col, a, b] of [[L1, '#e8743a', 0, .6], [L2, '#3a2a3a', .6, .95]]) { const f = clamp((k - a) / (b - a)); if (f <= 0) continue; c.font = L.f; const tw = c.measureText(L.s).width; c.save(); c.beginPath(); c.rect(L.cx - tw / 2 - 4, 0, (tw + 8) * f, h); c.clip(); c.fillStyle = col; c.fillText(L.s, L.cx, L.y); c.restore(); }
    if (k >= .97) { c.fillStyle = '#e0475a'; c.font = '40px serif'; c.fillText('♥', 70, 190); } };
  const cardTexK = canvasTex(CW, CH, cardDraw), cardTexA = canvasTex(CW, CH, cardDraw);
  const mkCard = (s, tx) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(.2, .14, .005), new THREE.MeshStandardMaterial({ map: tx.tx, roughness: .8 })); g.add(m); Object.assign(g, { hw: .1, hh: .07, th: .005 }); s.add(g); return g; }, cardK = mkCard(KR, cardTexK), cardA = mkCard(HA, cardTexA);
  const TW = (() => { const c = document.createElement('canvas').getContext('2d'); return [L1, L2].map(L => { c.font = L.f; return c.measureText(L.s).width; }); })();
  let lastWk = -1;
  // Angela 的筆：原點在筆尖，筆身沿 +y（14 公分、半徑 4.5 公釐）
  const pen = new THREE.Group(); { const tipM = new THREE.Mesh(new THREE.ConeGeometry(.0045, .014, 14), std('#2b2f3a', { roughness: .5 })); tipM.rotation.x = Math.PI; tipM.position.y = .007; const body = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .126, 14), std('#3a6fd8', { roughness: .45 })); body.position.y = .014 + .063; const capM = new THREE.Mesh(new THREE.CylinderGeometry(.0048, .0048, .03, 14), std('#e0475a', { roughness: .45 })); capM.position.y = .125; pen.add(tipM, body, capM); pen.traverse(o => { if (o.isMesh) o.castShadow = true; }); HA.add(pen); }
  const setPen = (tip, ax) => { pen.visible = true; pen.position.copy(tip); pen.quaternion.setFromUnitVectors(UP, ax.clone().normalize()); pen.updateMatrixWorld(true); };

  const post = makePost4(renderer, G, cam), D = (A, x, y, z) => () => bodyDir(A, x, y, z), eyeOf = A => A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, .12, .08));
  const headTop = (A, up = .01) => { const { box, hp } = A.head; return A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, box.max.y - hp.y + up, (box.min.z + box.max.z) / 2 - hp.z)); };
  const base = { sat: 1.04, tint: '#ffffff', vig: .24, fade: 0, aperture: .0006, maxblur: .004, bloom: .3, threshold: .9, radius: .5 };
  const draw = (scene, st, o = {}) => { if (window.CAMSET) { const [cp, cl, cf] = window.CAMSET; cam.position.set(...cp); cam.fov = cf; cam.updateProjectionMatrix(); cam.lookAt(V(...cl)); }   /* 除錯：固定鏡頭 */ post.set({ ...base, scene, camera: cam, t: st, ...o }); post.render(); };
  const setCam = (p, l, fov) => { cam.clearViewOffset(); cam.fov = fov; cam.position.set(...p); cam.updateProjectionMatrix(); cam.lookAt(V(...l)); };
  const W19 = { night: word(19, 'night'), not: word(19, 'not') }, W20 = word(20, 'together'), W23 = { any: word(23, 'anywhere'), when: word(23, 'whenever') }, W24 = { ap: word(24, 'apart'), tog: word(24, 'together') };
  /* 12/05：張手時間往後挪（引擎的抱自己進、出各要約 0.35 秒；第 22 句原本 105.05 太早，放開的關鍵格順序會顛倒）。第 21、22、25 句卡在下一個鏡頭前，盡量接近 0.35 秒 */
  const C21 = chorusT(21, T5().o21 ?? 102.82), C22 = chorusT(22, T5().o22 ?? 105.3), C25 = chorusT(25, T5().o25 ?? 112.8), C26 = chorusT(26, T5().o26 ?? 115.86), SING = [94.8, 98.55, 100.45, 102.9, 105.4, 108.2, 110.38, 112.9];
  const SNAP = W20, sunDir = V(4, 1.6, -10).normalize(), ptDir = sunDir.clone().add(V(0, .55, 0)).normalize();
  let bannerNow = ''; const banner = t => { if (t !== bannerNow) { gate.bn.draw(t); bannerNow = t; } };
  function putBag(a) { const X = bodyDir(a, 1, 0, 0), Y = bodyDir(a, 0, 1, 0), Z = bodyDir(a, 0, 0, 1); bag.visible = true; bag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.clone().negate(), Y, Z.clone().negate()));   /* 模型背帶在 +z 那面 → 轉 180 度，背帶貼背、口袋朝外（12/02 老師：背反了） */ bag.position.copy(a.B.Spine1.getWorldPosition(V(0, 0, 0))).addScaledVector(Z, -.215).addScaledVector(Y, -.2); bag.updateMatrixWorld(true); }
  // ── 過渡：記下目前的骨頭姿勢 → 換成新姿勢 → 用 w 從舊姿勢混到新姿勢（only＝只混某些骨頭）──
  const snap = A => Object.entries(A.B).map(([n, b]) => [n, b.quaternion.clone(), b.position.clone()]);
  const armOf = sd => n => n.startsWith(sd + 'Shoulder') || n.startsWith(sd + 'Arm') || n.startsWith(sd + 'ForeArm') || n.startsWith(sd + 'Hand');
  const blendTo = (A, s, w, only = null) => { w = clamp(w); if (w >= 1) return; for (const [n, q, p] of s) { if (only && !only(n)) continue; const b = A.B[n]; b.quaternion.copy(q.clone().slerp(b.quaternion, w)); b.position.copy(p.clone().lerp(b.position, w)); } A.ch.obj.updateMatrixWorld(true); };
  // ── 穿透檢查用的盒子（boxPen 用 c／X／up／nz／hw／hh／th）──
  const axes = o => { o.updateMatrixWorld(true); const m = o.matrixWorld; return { X: V(1, 0, 0).transformDirection(m), up: V(0, 1, 0).transformDirection(m), nz: V(0, 0, 1).transformDirection(m) }; };
  const obox = (o, name, s = 1) => { const d = o.dim; return { name, ...axes(o), c: o.localToWorld(V(0, d.y / 2, 0)), hw: d.x / 2 * s, hh: d.y / 2 * s, th: d.z * s }; };
  const cbox = (g, name) => ({ name, ...axes(g), c: g.getWorldPosition(V(0, 0, 0)), hw: g.hw, hh: g.hh, th: g.th });
  const deskTop = () => { const d = desk.dim; return { name: 'desk', ...axes(desk), c: desk.localToWorld(V(0, d.y - .015, 0)), hw: d.x / 2, hh: .015, th: d.z }; };
  const penBox = () => ({ name: 'pen', ...axes(pen), c: pen.localToWorld(V(0, .07, 0)), hw: .0045, hh: .07, th: .009 });
  const handBox = (A, sd) => { const Hd = A.B[sd + 'Hand']; Hd.updateWorldMatrix(true, false); const q = Hd.getWorldQuaternion(new THREE.Quaternion()), R = A.ch.handRest[sd], f = R.f.clone().applyQuaternion(q).normalize(), n = R.n.clone().applyQuaternion(q).normalize(); return { name: A.code + sd, c: palmPos(A.ch, sd), X: f.clone().cross(n).normalize(), up: f, nz: n, hw: .022, hh: .026, th: .014 }; };
  /* 牽手（12/05，老師 12/03 選 1A：真實並排牽法）：接觸點用引擎的 holdPt（兩人中間、手臂垂下幾乎伸直、大腿高度）；
     握法和 chorus 的 clasp 一樣：左手掌心朝後在前、右手掌心朝前在後，手指朝下包住對方手背；sw＝前後擺（兩人用同一個值，牽著的手一起擺） */
  const CL = .016;
  const grip = (A, sd, pt, t0, sw = () => 0, cl = CL) => { const sx = sd === 'Left' ? 1 : -1; return { t: t0, p: () => pt.clone().add(bodyDir(A, 0, 0, sx * cl)).addScaledVector(bodyDir(A, 0, 0, 1), sw()), f: () => { const sh = A.B[sd + 'Arm'].getWorldPosition(V(0, 0, 0)), f = pt.clone().sub(sh).normalize().add(V(0, -.5, 0)), n = bodyDir(A, 0, 0, -sx); return f.addScaledVector(n, -f.dot(n)).normalize(); }, n: D(A, 0, 0, -sx), pole: D(A, sx * .35, -.2, -1), curl: [.55, .6, .65, .7] }; };
  /* 12/06：相鄰兩人等兩個都停好才一起伸手（gmax），手掌在兩人中間前後先錯開 4 公分再貼上（拇指不掃過對方的前臂） */
  /* 12/05 伸手去牽（到位時間不變，在 t0＋0.12 秒牽好）：① 手先離開大腿往外 7 公分（手掌還朝著大腿、不轉）→ ② 到牽手點前方 5 公分、手掌在空中轉好方向、手指放鬆 → ③ 往後貼上、手指包住。
     不從大腿旁邊直接轉手掌（指尖會掃進大腿）；handTrack 的 lead 要 0.2 秒，開始時間＝t0−0.32＝跑到位的那一刻 */
  const gripIn = (A, sd, pt, t0, sw) => { const sx = sd === 'Left' ? 1 : -1, g = grip(A, sd, pt, t0 + (T5().gin ?? .12), sw, T5().cl20 ?? .022)   /* 12/05：整排牽手兩手前後多錯開一點，拇指不壓進對方手腕 */;
    return [{ t: t0 - .12, p: () => palmPos(A.ch, sd).add(bodyDir(A, sx * (T5().gox ?? .07), .02, .03)), f: D(A, 0, -1, .1), n: D(A, -sx, 0, 0), pole: D(A, sx * .3, 0, -1), curl: [.12, .15, .18, .2] },
      { ...g, t: t0, p: () => pt.clone().add(bodyDir(A, 0, 0, sx * (T5().cla ?? .04))).addScaledVector(bodyDir(A, 0, 0, 1), (T5().gsx ? sx : 1) * (T5().gfw ?? .05)), curl: [.1, .12, .15, .18] }, g]; };
  const swingAt = (st, t0) => .03 * Math.sin(2 * Math.PI * (st - t0) / (2 * BEAT_ALONE));
  /* 每人身體半寬＝肩關節到中線＋上臂粗；第 20 句一排、第 26 句半圓都用「兩人半寬＋間隙」排站距（胖的孩子旁邊站開一點，垂手剛好牽到、前臂不碰） */
  const BW = {}; KIDS.forEach((c, i) => { const A = GA[c]; standAt(A, V(i * 3, 0, -20), 0, 0, 'idle'); BW[c] = A.B.LeftArm.getWorldPosition(V(0, 0, 0)).distanceTo(A.B.RightArm.getWorldPosition(V(0, 0, 0))) / 2 + Math.max(A.armR.Left, A.armR.Right); A.ch.obj.visible = false; });
  /* 12/05：間隙 0.2 公尺；C1、Mandy、Angela、Kai 旁邊再多一點（胖一點、前臂粗，牽著時兩人前臂不碰；Kai 旁邊兩人跑到位轉身時不打到 Kai） */ /* 第 20 句排一排的位置 P；H[i]＝第 i、i+1 人牽手的點（大家站好、面向鏡頭時算一次，跑進來時不跟著跑動的人亂跳）；Kai 在中間 x＝0 */
  let R20 = null, R20k = null;
  const row20 = () => { const g = T5().g20 ?? .2, gx = T5().g20x || { 2: .06, 3: .06, 4: .04, 5: .04 }, k = JSON.stringify([g, gx]), e = i => gx[i] || 0; if (R20k === k) return R20; const X = [0]; for (let i = 4; i >= 0; i--) X.unshift(X[0] - BW[KIDS[i]] - BW[KIDS[i + 1]] - g - e(i)); for (let i = 5; i < KIDS.length - 1; i++) X.push(X[i] + BW[KIDS[i]] + BW[KIDS[i + 1]] + g + e(i));
    const P = KIDS.map((_, i) => V(X[i], 0, -.6 - .02 * Math.abs(i - 5) ** 2)); KIDS.forEach((c, i) => standAt(GA[c], P[i], 0, 0, 'idle')); const H = KIDS.slice(1).map((c, i) => holdPt(GA[KIDS[i]], GA[c])); KIDS.forEach(c => GA[c].ch.obj.visible = false); R20k = k; return R20 = { P, H }; };
  row20();   /* 載入時先排好一次：第一格（例如第 19 句）看 Kai 的眼神不會看向量身寬時放的遠處 */
  // 第 23 句：張開雙臂 → 點手腕（同第 9 句）
  const qv = (k, A, d) => { const v = T5()[k]; return v == null ? d : typeof v === 'number' ? v : v[A.code] ?? d; };   /* 調整用：數字＝每個人，物件＝只改某幾個人 */
  const wide = (A, x) => { const U = A.arm; return [{ t: W23.any - .02, p: () => bodyPt(A, x * U * qv('wx', A, { MT: .45, LT: .55 }[A.code] ?? .4), -U * .6, U * qv('wz', A, A.code === 'MT' ? 1.8 : 1.15)),   /* 12/05：手離身體遠一點，前臂不插進肚子（Mandy） */ f: D(A, -x * .35, .7, .4), n: D(A, -x * .2, 0, -1), pole: D(A, x * .8, -1, 0) }, { t: W23.any + .55, hold: .95, p: () => bodyPt(A, x * U * 2.75, U * .06, U * .4), f: D(A, x, .12, .25), n: D(A, 0, .25, 1), pole: D(A, x * .2, -1, -.3), arc: () => bodyDir(A, 0, 0, .06) }]; };
  const goWide = (A, st, seed) => { const U = A.arm, kL = wide(A, 1), kR = wide(A, -1); gaze(A, eyeOf(A).add(bodyDir(A, Math.sin((st - W23.any - .04) * 2.4) * 1.1 * ramp(st, W23.any + .14, W23.any + .54, W23.when - .68, W23.when - .38), .2 - .7 * ramp(st, W23.when - .38, W23.when + .02), 2)), 1, .7);
    kL.push({ t: W23.when - .03, p: () => bodyPt(A, U * .35, -U * .78, U * 1.18), f: D(A, -.95, .1, .15), n: D(A, 0, -1, .05), pole: D(A, 1, -.6, 0) }); const wr = () => A.B.LeftHand.getWorldPosition(V(0, 0, 0)).add(bodyDir(A, 0, (T5().tapy ?? .04) + (A.code === 'KT' ? T5().tapk ?? .02 : 0), 0))   /* Kai 的手指比較粗：點高一點，無名指不陷進左手 */, tap = Math.abs(Math.sin((st - W23.when) * 7)) * .025 * ramp(st, W23.when + .05, W23.when + .1);
    kR.push({ t: W23.when, hold: (T5().tlift ?? 108.0) - W23.when, p: () => wr().add(bodyDir(A, 0, tap, 0)), f: D(A, .75, -.6, -.1), n: D(A, .3, -.6, -.6), pole: D(A, -1, -.2, .2), curl: [.05, .7, .8, .85], anchor: 'tip', arc: () => bodyDir(A, 0, .06, .05) }); kR.push({ t: (T5().tlift ?? 108.0) + .15, p: () => wr().add(bodyDir(A, -.05, .06, .05)), f: D(A, .75, -.6, -.1), n: D(A, .3, -.6, -.6), pole: D(A, -1, -.2, .2), curl: [.05, .3, .35, .4], anchor: 'tip' });   /* 12/05：點完手腕先把手指抬離左手 6 公分，再換合手（手指不穿過左手） */ A.err = [handTrack(A, 'Left', st, kL, .3), handTrack(A, 'Right', st, kR, .3)]; face(A, st, seed % 2 ? 'happy' : 'base', 'base', SING, seed); };   /* 表情 3B：四個人分開在各地 → 閉嘴微笑（兩人眼睛笑），不張嘴大笑 */
  // 第 24 句：合手 → 拉開 → 靠中間的手往畫面中央伸（dir＝+1 往角色的左邊＝畫面右邊）
  const goApart = (A, st, dir, seed) => { const U = A.arm, near = dir > 0 ? 'Left' : 'Right', oth = dir > 0 ? 'Right' : 'Left', pr = x => ({ p: () => bodyPt(A, x * qv('px', A, .036), -U * .35, U * qv('pz', A, A.code === 'MT' ? 1.7 : 1.3)),   /* 12/06：合手時兩掌中心各離中線 3.6 公分、合之前先在相距 20 公分對好（手指少擦到另一隻手） */ /* 12/05：合手的位置往前一點，前臂不貼進肚子；合手前兩手先在相距 16 公分的地方對好，再合上（點手腕的手指不穿過另一隻手） */ f: D(A, 0, .95, .3), n: D(A, -x, 0, 0), pole: D(A, x, -.8, 0), curl: [.05, .07, .1, .12] }), ap = x => ({ p: () => bodyPt(A, x * U * 1.5, -U * .2, U * .85), f: D(A, x * .25, .95, .2), n: D(A, -x, 0, .2), pole: D(A, x * .6, -1, -.2) });
    A.err = [handTrack(A, near, st, [{ t: W24.ap - .32, ...pr(dir), p: () => bodyPt(A, dir * qv('pw', A, .1), -U * .35, U * qv('pz', A, A.code === 'MT' ? 1.7 : 1.3)) }, { t: W24.ap - .2, hold: .1, ...pr(dir) }, { t: W24.ap + .32, hold: .15, ...ap(dir) }, { t: W24.tog, p: () => bodyPt(A, dir * U * 1.95, -U * .45, U * 1.0), f: D(A, dir * .9, .2, .3), n: D(A, dir, 0, .15), pole: D(A, dir * .2, -1, -.1), curl: [.05, .07, .09, .12] }], .2), handTrack(A, oth, st, [{ t: W24.ap - .32, ...pr(-dir), p: () => bodyPt(A, -dir * qv('pw', A, .1), -U * .35, U * qv('pz', A, A.code === 'MT' ? 1.7 : 1.3)) }, { t: W24.ap - .2, hold: .1, ...pr(-dir) }, { t: W24.ap + .32, hold: .35, ...ap(-dir) }], .2, W24.tog - .2, .5)];
    gaze(A, eyeOf(A).add(bodyDir(A, dir * 1.2, -.3, 2)), ramp(st, 109.0, 109.5), .6); face(A, st, st > 109.5 ? 'happy' : 'sad', st > 109.5 ? 'base' : 'sad', SING, seed); };   /* 拉開時難過；往中央伸手時閉嘴微笑（人還是分開的，不是「在一起」的高點） */
  // 四格：每格的人站的位置、鏡頭距離、裁切（ax、ay＝從原畫面哪裡開始裁）、日夜
  /* Mandy 那格鏡頭拉遠一點、人放在格子中間偏右：斗笠頂不被切、點手腕不被字幕框蓋住 */
  const QUAD = [{ s: BE, set: beach, A: bL, P: V(.3, 0, .2), cx: 0, cy: 0, dir: 1, d: 2.75, ax: 310, ay: 190 }, { s: HI, set: hill, A: hK, P: V(0, 0, 0), cx: 1, cy: 0, dir: -1, d: 2.75, ax: 654, ay: 190 }, { s: HA, set: null, A: aA, P: V(.25, 0, .1), cx: 0, cy: 1, dir: 1, d: 2.75, ax: 310, ay: 300 }, { s: RV, set: river, A: rM, P: V(-.2, 0, .4), cx: 1, cy: 1, dir: -1, d: T5().rvd ?? 3.5, ax: T5().rvax ?? 560, ay: T5().rvay ?? 200, look: .9 }];
  const dbg = { L: [], chk: [] };
  // 第 25 句：Kai 腿上的高度（只量大腿、屁股的頂點，明信片放在上面不會陷進去）
  const lapTop = (A, c, X, Z, hw, hh) => { let top = -9; const p = V(0, 0, 0), q = V(0, 0, 0); A.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), g = o.geometry, nm = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')); for (let i = 0; i < g.attributes.position.count; i++) { if (!/UpLeg|Hips/.test(nm[g.attributes.skinIndex.getComponent(i, 0)])) continue; o.getVertexPosition(i, p); p.applyMatrix4(M); q.copy(p).sub(c); if (Math.abs(q.dot(X)) < hw + .01 && Math.abs(q.dot(Z)) < hh + .01) top = Math.max(top, p.y); } }); return top; };
  // 明信片的手：兩手捏住左右兩邊（手指在邊外、不壓在卡片正面），e＝往這隻手那一邊；out＝卡片朝外（離開身體）那面
  const gripCard = (A, b, sides, k = 1) => sides.map(sd => { const x = sd === 'Left' ? 1 : -1, e = b.X.clone().multiplyScalar(x * (Math.sign(b.X.dot(bodyDir(A, 1, 0, 0))) || 1)), out = b.nz.clone().multiplyScalar(Math.sign(b.nz.dot(bodyDir(A, 0, .4, 1))) || 1); fingers(A, sd, [.36, .38, .4, .42].map(c => c - (b.flat || 0)), k); const q = b.lapK || 0, side = b.c.clone().addScaledVector(e, b.hw + .026).addScaledVector(out, .014), corner = b.c.clone().addScaledVector(e, b.hw * .62).addScaledVector(b.up, -b.hh * .55).addScaledVector(out, .022), n = e.clone().negate().multiplyScalar(1 - q).addScaledVector(out, -q).normalize();   /* 放到腿上時改成手掌從上面壓住卡片靠身體的兩個角（手肘不用往外翻，搆得到） */
    return reach(A, sd, side.lerp(corner, q), b.up.clone().multiplyScalar(.6 + .3 * q).addScaledVector(out, .6 * (1 - q)).addScaledVector(e, -.2).normalize(), n, bodyDir(A, x * (T5().cpx ?? 1.6), -1, T5().cpz ?? .5), k); });   /* 12/06：手肘往外、往前；卡片從胸口往前、稍微往上繞再放到靠膝蓋的地方（放到腿上時前臂不貼進肚子、大腿） */
  const putCard = (g, c, X, up) => { const nz = X.clone().cross(up).normalize(); g.visible = true; g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, up, nz)); g.position.copy(c); g.updateMatrixWorld(true); return { name: 'cardK', c, X, up, nz, hw: g.hw, hh: g.hh, th: g.th }; };

  function frame(t, st) {
    keys.length = 0; panels.off(); dbg.L = []; dbg.chk = []; bag.visible = gift.visible = polar.visible = cardK.visible = cardA.visible = pen.visible = false; for (const s of [G, ST, BE, HC, VR, HI, HA, RV, KR]) s.traverse(o => { if (o.isObject3D && o.userData.actor) o.visible = false; });
    [...Object.values(GA), gT, kS, bC1, bB1, bL, hC2, hB3, vM, vG, hK, aA, rM, kP].forEach(a => a.ch.obj.visible = false);
    if (st < 98.55) keys.push('night', 'forever'); else if (st < 100.45) keys.push('together'); else if (st < 105.4) keys.push('know', 'alone'); else if (st < 108.2) keys.push('Anywhere', 'whenever'); else if (st < 110.38) keys.push('Apart', 'together'); else keys.push('know', 'alone');
    if (st < 98.55) {   // #19 校門口傍晚
      gate.setTime(.5 - .12 * ramp(st, 96, 98.5)); banner('Have a great summer!'); const kai = GA.KT, U = kai.arm;
      /* C2 往右後方挪：從鏡頭看站在 Mandy 和 Luke 中間的縫，臉不被 Angela 的頭和馬尾擋住；B3 補到 Angela 和 Mandy 中間 */
      const FR = [['AT', 1.0, .05], ['MT', 1.56, -.27], ['LT', 2.1, .12], ['C1T', 2.62, -.35], ['C2T', ...(T5().c2 || [0, -1.15])], ['B3T', ...(T5().b3 || [.72, -1.1])]];   /* 12/05：C2 再往左 25 公分（B3 的右手原本整段插在 C2 的大腿裡）；C1、Mandy 手臂張開一點，揮手時另一隻前臂不貼進大腿 */ /* 12/03：B3、C2 移到 Angela 左後方（不被馬尾、Mandy 擋）；右邊兩人往內收，C1 不被畫面邊切到 */
      FR.forEach(([c, x, z], i) => { const A = GA[c]; standAt(A, V(x, 0, z), -1.05 + .1 * i, st + i * .4); const w = ramp(st, 96.9 + i * .06, 97.25 + i * .06); if (w > 0) A.ch.play('idle', st + i * .4, { mix: { name: 'wave', t: st - 96.9 - i * .11, w } }); armsOut(A, (T5().ao19 || { C2T: .24, C1T: .32, MT: .36 })[c] ?? .15); gaze(A, eyeOf(kai), .7); face(A, st, w > .3 && i % 2 === 0 ? 'happy' : 'base', w > .3 || i % 3 === 1 ? 'base' : 'calm', null, i + 2); dbg.L.push(A); });   /* 表情 3B：看著 Kai 時平靜、揮手道別時閉嘴微笑（不張嘴大笑），每個人不完全一樣 */
      let kp = V(-.55, 0, .1), yaw = .95 + .95 * ramp(st, 95.45, 95.85, 96.42, 96.72), anim = 'idle', tt = st;
      if (st > 97.25) { kp.x -= .45 * (st - 97.25) * (st < 97.95 ? 1 : 0) + .45 * .7 * (st >= 97.95 ? 1 : 0); anim = 'walk'; tt = -(st - 97.25) * .8; }
      if (st > 97.95) { yaw = lerp(.95, -1.85, ease(prog(st, 97.95, 98.2))); kp.x -= .6 * Math.max(0, st - 98.1); tt = st - 97.95; }
      standAt(kai, kp, yaw, tt, anim); if (st > 97.3 && st < 97.95) kai.ch.play('walk', tt, { mix: { name: 'wave', t: st - 97.3, w: ramp(st, 97.3, 97.45, 97.8, 97.95) } }); armsOut(kai, .2); putBag(kai);
      /* 12/05：指夕陽的手往右外側偏一點，轉頭看夕陽時頭不撞進舉起的前臂；手舉到半空才收起手指（不在大腿旁邊握，指尖不插進大腿） */ /* 第 19 句 not：搖手在臉的側前方（不擋嘴）；放手對回新的字：搖完（not＋0.36）才放，0.3 秒退完，接上退著走的大揮手 */
      if (st < 97.7) { const nt = W19.not, sw = .3; kai.err = [handTrack(kai, 'Right', st, [{ t: W19.night - .1, p: () => kai.B.RightArm.getWorldPosition(V(0, 0, 0)).addScaledVector(ptDir.clone().add(bodyDir(kai, -(T5().pto ?? .7), 0, 0)).normalize(), U * 3.1), f: () => ptDir.clone(), n: () => V(0, -1, 0), pole: () => V(0, -1, -.4), curl: [.02, .2, .25, .3] }, { t: W19.night, hold: .22, p: () => kai.B.RightArm.getWorldPosition(V(0, 0, 0)).addScaledVector(ptDir.clone().add(bodyDir(kai, -(T5().pto ?? .7), 0, 0)).normalize(), U * 3.1), f: () => ptDir.clone(), n: () => V(0, -1, 0), pole: () => V(0, -1, -.4), curl: [.02, .8, .9, .95] }, { t: nt - sw * .5, p: () => bodyPt(kai, -U * 1.15, -U * .25, U * 1.12), f: D(kai, -.25, 1, .1), n: D(kai, 0, 0, 1), pole: D(kai, -.7, -1, 0), arc: () => bodyDir(kai, -.12, 0, .22) }, { t: nt + sw * .4, p: () => bodyPt(kai, -U * .6, -U * .3, U * 1.25), f: D(kai, .28, 1, .1), n: D(kai, 0, 0, 1), pole: D(kai, -.6, -1, 0) }, { t: nt + sw * 1.2, p: () => bodyPt(kai, -U * 1.0, -U * .25, U * 1.12), f: D(kai, -.2, 1, .1), n: D(kai, 0, 0, 1), pole: D(kai, -.7, -1, 0) }], .5, nt + sw * 1.2, .3)]; }
      const sunLook = ramp(st, 95.55, 95.9, 96.45, 96.75); gaze(kai, sunLook > .01 ? kai.B.Head.getWorldPosition(V(0, 0, 0)).addScaledVector(sunDir, 5) : eyeOf(GA.AT), sunLook > .01 ? sunLook : .8, .9);
      if (st > 98.15) { worldTurn(kai.B.Spine2, V(0, 1, 0), 1.0 * ramp(st, 98.15, 98.35)); worldTurn(kai.B.Head, V(0, 1, 0), .7 * ramp(st, 98.2, 98.4)); }
      worldTurn(kai.B.Head, V(0, 1, 0), .2 * Math.sin((st - W19.not) * 12) * ramp(st, W19.not - .25, W19.not - .05, W19.not + .35, W19.not + .55)); face(kai, st, st > 96.7 && st < 98.0 ? 'happy' : 'base', st > 96.7 && st < 98.0 ? 'base' : 'calm', SING, 1); dbg.L.unshift(kai);   /* 看夕陽、走開時平靜；揮手道別時閉嘴微笑 */
      camAt(cam, [[94.5, [.35, 1.22, 4.4], [.7, 1.05, -.4], 38, 'cut'], [98.55, [.0, 1.2, 4.0], [.45, 1.05, -.4], 37]], st); draw(G, st, { focus: 4, bloom: .18, threshold: .95 }); if (window.GAP) trial(); return;
    }
    if (st < 100.45) {   // #20 招手 → 跑進來排一排、牽手 → 老師側面拍照 → 閃光 → 拍立得
      gate.setTime(.42); banner('Have a great summer!'); const { P, H } = row20(), photo = st >= SNAP, act = [], tH = [];
      KIDS.forEach((c, i) => { const A = GA[c], d5 = Math.abs(i - 5), from = V((i < 5 ? -1 : 1) * (3.2 + (T5().fx20 ?? .45) * d5), 0, .5 + (T5().fz20 ?? .3) * (i % 3)), ta = 99.2 + .035 * d5, k = c === 'KT' ? 1 : ease(prog(st, 98.6 + .035 * d5, ta)), run = k < 1, ry = Math.atan2(P[i].x - from.x, P[i].z - from.z); A.err = []; tH[i] = c === 'KT' ? T5().tk20 ?? 99.6 : ta + .32; const ao = (T5().ao20 || { C1T: .4, MT: .34, C2T: .28 })[c] ?? .16;   /* Kai 等左右兩人停好、轉正才伸手（不打到還在轉身的人）；胖一點的孩子跑步時手臂張開一點，前臂不擦過肚子 */
        if (run) { standAt(A, from.clone().lerp(P[i], k), ry, st + i * .3, 'run'); armsOut(A, ao); }
        else if (c !== 'KT' && st < ta + .3) { standAt(A, P[i], ry, ta + i * .3, 'run'); armsOut(A, ao); const s0 = snap(A); standAt(A, P[i], lerp(ry, 0, ease(prog(st, ta, ta + .3))), st + i * .3, 'idle'); blendTo(A, s0, ease(prog(st, ta, ta + .25))); }   /* 跑到位：0.3 秒慢慢停下、轉正（不一格跳） */
        else standAt(A, P[i], 0, st + i * .3, 'idle');
        face(A, st, 'happy', st > tH[i] + .25 && i % 3 !== 2 ? 'happy' : 'base', null, i);   /* 表情 3B：跑過來時閉嘴微笑；牽成一排（在一起的高點）才張嘴笑，不到 1 秒；每三人有一個維持閉嘴微笑 */
        if (c === 'KT') { const U = A.arm, bk = Math.sin((st - 98.6) * 11) * ramp(st, 98.6, 98.7, 98.95, 99.1); A.err = [handTrack(A, 'Right', st, [{ t: 98.7, p: () => bodyPt(A, -U * .9, U * .25, U * 1.0).add(bodyDir(A, 0, .03 * bk, -.04 * bk)), f: D(A, -.1, .8 - .5 * bk, .5), n: D(A, 0, 1, .2), pole: D(A, -.8, -1, 0), curl: [.2 + .4 * Math.max(0, bk), .25 + .4 * Math.max(0, bk), .3 + .4 * Math.max(0, bk), .35 + .4 * Math.max(0, bk)] }], .25, 99.1, .3)]; }
        act[i] = !run; dbg.L.push(A); });
      /* 牽手：到位後各自在 tH 伸手到 H；兩人都到了才開始一起前後擺（同一個擺動值，握著的手不會分開） */
      KIDS.forEach((c, i) => { if (!act[i]) return; const A = GA[c];
        for (const [sd, j] of [['Left', i + 1], ['Right', i - 1]]) { if (j < 0 || j >= KIDS.length) continue; const t1 = Math.max(tH[i], tH[j]) + .3; A.err.push(handTrack(A, sd, st, gripIn(A, sd, H[Math.min(i, j)], T5().gmax === 0 ? tH[i] : Math.max(tH[i], tH[j]), () => swingAt(st, 99.45) * ramp(st, t1, t1 + .5)), .2)); } });
      if (st > 99.5) for (let i = 0; i < KIDS.length - 1; i++) if (act[i] && act[i + 1]) dbg.chk.push([GA[KIDS[i]], handBox(GA[KIDS[i + 1]], 'Right')], [GA[KIDS[i + 1]], handBox(GA[KIDS[i]], 'Left')]);
      if (!photo) { /* 老師站在隊伍右前方、側面對著鏡頭：看得到她雙手拿著相機貼在眼前，不擋孩子 */ const TP = V(...(T5().tp || [2.8, 0, 1.0])), aim = V(...(T5().aim || [.2, 0, -.7])); standAt(gT, TP, Math.atan2(aim.x - TP.x, aim.z - TP.z), st, 'idle'); const c = eyeOf(gT).add(bodyDir(gT, 0, -.02, cam7.dim.z / 2 + (T5().camd ?? .1))), X = bodyDir(gT, 1, 0, 0); polar.visible = true; polar.position.copy(c); polar.quaternion.copy(gT.B.Spine2.getWorldQuaternion(new THREE.Quaternion())); polar.updateMatrixWorld(true);   /* 鏡頭朝孩子（不轉 180 度） */
        for (const [sd, x] of [['Left', 1], ['Right', -1]]) { fingers(gT, sd, [.4, .45, .5, .55]); reach(gT, sd, c.clone().addScaledVector(X, x * .1), bodyDir(gT, 0, 1, .2).normalize(), X.clone().multiplyScalar(-x), bodyDir(gT, x * .8, -1, -.2)); } face(gT, st, 'base', 'base', null, 9);   /* 老師專心拍照：閉嘴微笑 */ dbg.chk.push([gT, obox(cam7, 'camera')]);
        camAt(cam, T5().c20 || [[98.55, [-.4, 1.55, 5.0], [.6, .95, -.4], 44, 'cut'], [SNAP, [-.3, 1.54, 4.8], [.6, .95, -.4], 43]], st); }
      else camAt(cam, [[SNAP, [0, 1.25, 4.6], [0, .85, -.6], 40, 'cut'], [100.45, [0, 1.25, 4.6], [0, .85, -.6], 40]], st);
      const fl = photo ? clamp(1 - (st - SNAP) / .3) : 0; draw(G, st, { focus: 4.5, ...(fl > 0 ? { fade: fl * .9, fadeCol: '#ffffff' } : {}) }); if (window.GAP) trial(dbg.L.slice(3, 8)); return;
    }
    if (st < 102.9) {   // #21 夜裡門前：看星星 → 站起來做手勢 → 張手，窗戶的燈一盞一盞亮
      street.setTime(0); const edge = V(BX, 0, front + .55 + .18), standP = V(BX, 0, edge.z + .14), rise = ease(prog(st, 100.85, 101.42)), pov = st < 100.72;   /* 12/03：起身拉長到 0.57 秒 */
      const rest21 = k => { restOnThigh(kS, 'Left', k, T5().rkL ?? .75, T5().lift ?? .11); restOnThigh(kS, 'Right', k, T5().rkR ?? .8, T5().lift ?? .11); };   /* 手放大腿上：抬高 1 公分，拇指不陷進大腿；12/05 手放靠膝蓋一點，舉手時前臂不擦過肚子 */
      sitAt(kS, edge, 0, st, { rest: false }); rest21(1); const sitPos = kS.ch.obj.position.clone();
      if (rise > 0) { const s0 = snap(kS); standAt(kS, standP, 0, st, 'idle'); blendTo(kS, s0, rise); kS.ch.obj.position.copy(sitPos.lerp(standP, rise)); kS.ch.obj.updateMatrixWorld(true); worldTurn(kS.B.Spine, bodyDir(kS, 1, 0, 0), .42 * Math.sin(Math.PI * rise)); const kr = 1 - ease(prog(rise, .55, .95)); if (kr > 0) rest21(kr); }   /* 起身：身體先往前傾、手撐著大腿站起來，快站直才放開 */   /* 起身：身體先往前傾、再站直 */
      { const s1 = snap(kS); kS.err = chorus(kS, st, C21, {}); blendTo(kS, s1, ramp(st, 101.1, 101.4)); }
      gaze(kS, eyeOf(kS).add(V(-.4, 2.2 * (1 - ramp(st, 100.9, 101.25)) + .25 * ramp(st, 102.6, 102.85), 1.6)), 1, .8); face(kS, st, st > 102.5 ? 'happy' : 'base', st > 102.5 ? 'base' : 'calm', SING, 1);   /* 一個人看星星：平靜；窗燈亮起來才閉嘴微笑 */
      if (pov) kS.ch.obj.visible = false;   /* 先給 Kai 眼中的星空（主觀鏡頭），再切回他 */
      starsB.material.opacity = .75 + .25 * Math.sin(st * 9); starsS.material.opacity = .9;
      wins.forEach((w, i) => { const k = ramp(st, 102.35 + i * .07, 102.5 + i * .07); w.L.intensity = 3 * k; w.h.o.traverse(o => { if (o.isMesh) o.material.emissiveIntensity = .05 * k; }); });
      glows.forEach((m, i) => { m.material.opacity = (i < 2 ? .75 : .6) * ramp(st, 102.3 + i * .1, 102.46 + i * .1); });
      hero.L.intensity = 3; const eye = V(BX - .05, 1.02, edge.z - .05);
      camAt(cam, [[100.45, eye.toArray(), eye.clone().add(V(-.9, 3.0, 2.2)).toArray(), 52, 'cut'], [100.72, eye.toArray(), eye.clone().add(V(-1.0, 2.75, 2.4)).toArray(), 50], [100.72, [BX + .5, .8, front + 3.6], [BX + .1, 1.25, front + .2], 40, 'cut'], [102.9, [BX + .45, .85, front + 3.3], [BX + .1, 1.2, front + .2], 40]], st); dbg.L = [kS]; draw(ST, st, { focus: pov ? 30 : cam.position.distanceTo(eyeOf(kS)), bloom: .45 }); if (window.GAP) trial(); return;
    }
    if (st < 105.4) {   // #22 三格：海邊 C1、C2 家、外婆家 Mandy → 張手，家人從後面走進來
      panels.begin(); beach.setTime(.8); hC.out.set(0); vr.setLamp(1);
      const L = [[BE, bC1, bB1, V(0, 0, .3), .9, 0, 2], [HC, hC2, hB3, V(0, 0, .1), -.9, 1, 3], [VR, vM, vG, V(-.2, 0, -.45), .9, 2, 4]];
      for (const [s, A, F, P, away, col, seed] of L) { const turn = ramp(st, 103.0, 103.45); standAt(A, P, away * (1 - turn), st + seed); A.err = chorus(A, st, C22, {}); gaze(A, eyeOf(A).add(V(0, 0, 2)), .6 * turn); face(A, st, st > 104.9 ? 'happy' : 'base', st > 104.9 || col === 1 ? 'base' : 'calm', SING, seed);   /* 三人平常平靜（C2 閉嘴微笑），家人進來才笑（閉嘴） */
        /* 家人：從畫面外的後方走進來，停在主角斜後方（整個人在格子裡、不被分割線切到，也不碰到主角張開的手） */
        const side = col === 1 ? -1 : 1, f0 = P.clone().add(V(side * 1.35, 0, -.85)), f1 = P.clone().add(V(side * (T5().fx ?? .4), 0, -(T5().fz ?? .5))), k = ease(prog(st, 104.3, 105.05)), wy = Math.atan2(f1.x - f0.x, f1.z - f0.z), fy = -side * .3;
        if (k > 0) { const fp = f0.clone().lerp(f1, k); const wo = (T5().wo22 || { B1T: .16, B3T: .2, GT: .34 })[F.code] ?? .15; F.xo = (T5().xo22 || { B1T: .1, B3T: .12, GT: .24 })[F.code];   /* 12/05：家人走路時手臂張開一點、站好後也是（手指、前臂不擦進大腿和肚子；阿嬤身體寬） */
          if (k < 1) { standAt(F, fp, wy, (st - 104.3) * 1.1, 'walk'); armsOut(F, wo); } else { standAt(F, fp, wy, (105.05 - 104.3) * 1.1, 'walk'); armsOut(F, wo); const s0 = snap(F); standAt(F, fp, lerp(wy, fy, ease(prog(st, 105.05, 105.3))), st, 'idle'); blendTo(F, s0, ease(prog(st, 105.05, 105.25))); } gaze(F, eyeOf(A), .6 * ramp(st, 104.9, 105.2)); face(F, st, 'base', k < 1 ? 'calm' : 'base', null, seed + 3); }   /* 家人：走進來平靜、站好閉嘴微笑 */
        setCam([P.x, 1.12, P.z + 2.6], [P.x, .9, P.z], 38); draw(s, st, { focus: 2.6 }); panels.grab(col * 640 + (col ? 4 : 0), 0, 632, H, 960 - 316, 0); dbg.L.push(A); }
      panels.line(640, 0, 640, H); panels.line(1280, 0, 1280, H); if (window.GAP) trial(); return;
    }
    if (st < 110.38) {   // #23／#24 四格：張開雙臂、點手腕，白天變夜晚；然後拉開、往中央伸手
      const night = st < 108.2 ? ramp(st, W23.any + .6, W23.when + .2) : 1; panels.begin();
      for (const q of QUAD) { const { s, A, P } = q, seed = q.cx + 2 * q.cy + 3, tt = st + q.cx * .6 + q.cy; if (q.set) q.set.setTime(1 - night); else hA.out.set(1 - night);
        standAt(A, P, 0, tt); if (st < 108.2) goWide(A, st, seed); else if (st < 108.45) { goWide(A, st, seed); const s0 = snap(A); standAt(A, P, 0, tt); goApart(A, st, q.dir, seed); blendTo(A, s0, ease(prog(st, 108.2, 108.45))); } else goApart(A, st, q.dir, seed);   /* 第 23 → 24 句：從點手腕的姿勢慢慢合手（不跳格） */
        if (A === rM) { hat.position.copy(headTop(rM, T5().hatUp ?? .02)).add(headDir(rM, 0, -hat.dim.y * .56, 0)); hat.quaternion.copy(rM.B.Head.getWorldQuaternion(new THREE.Quaternion())); }
        setCam([P.x, 1.15, P.z + q.d], [P.x, q.look ?? .95, P.z], 36); draw(s, st, { focus: q.d - .05, ...(s === RV ? { bloom: .2, threshold: .95 } : {}) }); panels.grab(q.cx * 964, q.cy * 544, 956, 536, q.ax, q.ay);   /* 下排往上移：伸向中央的手不被字幕框蓋住 */ dbg.L.push(A); }
      panels.line(960, 0, 960, H); panels.line(0, 540, W, 540); if (window.GAP) trial(); return;
    }
    if (st < 112.9) {   // #25 左：Angela 拿筆寫明信片；右：Kai 坐在床邊讀明信片、貼胸口、放到腿上 → 兩人做手勢
      panels.begin(); hA.out.set(0); room.setTime(0);
      // ── Angela：寫（110.4–110.85，字隨筆出現）→ 把筆放到卡片旁邊（110.85–111.0）→ 放手、轉向鏡頭做手勢 ──
      standAt(aA, AP.clone().addScaledVector(toA, .07 * ease(prog(st, 111.06, 111.4))), -.785 + .5 * ramp(st, 111.03, 111.35), st);   /* 筆放好才轉身、退半步 */   /* 轉向鏡頭時退半步，不貼到桌角 */ armsOut(aA, .1); worldTurn(aA.B.LeftArm, bodyDir(aA, 0, 0, 1), .2);   /* 垂著的左手離開大腿 */ worldTurn(aA.B.Spine1, bodyDir(aA, 1, 0, 0), .12 * (1 - ramp(st, 110.9, 111.2)));
      const tp = desk.position.clone().addScaledVector(toA, (T5().dk ?? .58) - .4).add(V(0, dTop + .004, 0)); cardA.visible = true; cardA.position.copy(tp); cardA.rotation.set(-Math.PI / 2, 0, -.785); cardA.updateMatrixWorld(true);
      const wk = prog(st, 110.4, 110.8); if (wk !== lastWk) { cardTexA.draw(wk); lastWk = wk; }
      const cpt = (u, v) => cardA.localToWorld(V(u * .2 - .1, .07 - v * .14, .0026));   /* 卡片上的點：u、v＝貼圖的 0–1 座標 */
      const wpt = k => { const [a, b, L, T] = k < .6 ? [0, .6, L1, TW[0]] : [.6, .95, L2, TW[1]], f = clamp((k - a) / (b - a)), x = (L.cx - T / 2 + T * f) / CW; return cpt(x, (L.y - 12 + 8 * Math.sin(f * 40)) / CH); };
      const restTip = cpt(T5().pu ?? -.12, .9).setY(dTop + .0045), restAx = cardA.localToWorld(V(0, 1, 0)).sub(cardA.getWorldPosition(V(0, 0, 0))).setY(0).normalize(), lay = ease(prog(st, 110.8, 111.05));   /* 12/03：放筆拉長到 0.25 秒 */
      const tip = wpt(Math.min(wk, .95)).lerp(restTip, lay), wax = UP.clone().add(bodyDir(aA, -.3, 0, -.55).setY(0)).normalize(), ax = wax.clone().lerp(restAx, lay).normalize();
      const pinch = tip.clone().addScaledVector(ax, .032).add(V(0, .02 * Math.sin(Math.PI * lay) + (T5().ply ?? .018) * lay, 0)), hf = ax.clone().negate().add(bodyDir(aA, 0, 0, .25)).normalize(), hn = V(0, -1, 0).add(bodyDir(aA, .55 + (T5().hnl ?? 0) * lay, 0, 0)).normalize();   /* 12/06：筆放在 Angela 右手邊（不往左邊放，前臂不橫過胸口）；放筆時捏著筆的地方比桌面高 1.8 公分（筆尖先碰桌面）、無名指和小指伸直一點（不戳進桌面），放手後筆才躺平 */
      fingers(aA, 'Right', [.42, .62, .78 - (T5().lr ?? .45) * lay, .85 - (T5().lp ?? .6) * lay]); const eA = reach(aA, 'Right', pinch, hf, hn, bodyDir(aA, ...(T5().apole || [-.8, -1, -.2])), 1, 'tip');
      { const it = (aA.B.RightHandIndex4 || aA.B.RightHandIndex3).getWorldPosition(V(0, 0, 0)), th = (aA.B.RightHandThumb4 || aA.B.RightHandThumb3).getWorldPosition(V(0, 0, 0)), mid = it.lerp(th, .5); if (st < 111.05) setPen(tip, mid.sub(tip)); else { const dropAx = restAx.clone().multiplyScalar(.032).add(V(0, T5().ply ?? .018, 0)).normalize(); setPen(restTip, dropAx.lerp(restAx, ease(prog(st, 111.05, 111.15))).normalize()); }   /* 放手後筆尾從手指高度倒下、躺平（0.1 秒） */ }   /* 筆從筆尖穿過拇指和食指中間（真的捏著） */
      aA.err = [eA]; if (st >= 111.05) { const s0 = snap(aA); aA.err = chorus(aA, st, C25, {}); blendTo(aA, s0, ramp(st, 111.05, 111.3)); }
      gaze(aA, tip, .5 * (1 - ramp(st, 110.9, 111.15)), .9); gaze(aA, eyeOf(aA).add(V(.4, 0, 2)), .6 * ramp(st, 111.0, 111.3), .9);   /* 眼神慢慢從筆抬到鏡頭（不一格抬頭） */
      face(aA, st, st > 112.5 ? 'happy' : 'base', st > 112.5 ? 'base' : 'calm', SING, 2);   /* 專心寫、做手勢時平靜；最後閉嘴微笑 */ setCam([-.1, 1.12, 2.4], [-.3, .9, -.2], 36); draw(HA, st, { focus: 2.4 }); panels.grab(0, 0, 956, H);
      dbg.chk.push([aA, deskTop()], [aA, cbox(cardA, 'cardA')]); if (st >= 111.05) dbg.chk.push([aA, penBox()]);
      // ── Kai：讀 → 貼胸口 → 兩手把卡片放到腿上 → 右手先接手勢、左手後放回大腿（都有過渡）──
      sitAt(kP, KSEAT, 0, st, { rest: true }); const K = kP.arm, pr = ramp(st, 110.48, 110.64), pl = ease(prog(st, 110.72, 111.02));   /* 12/03：放到腿上拉長到 0.3 秒 */
      const Xb = bodyDir(kP, 1, 0, 0), fwd = bodyDir(kP, 0, 0, 1).setY(0).normalize(), Xf = Xb.clone().setY(0).normalize();
      const cRead = bodyPt(kP, 0, -K * .75, K * 1.45), cChest = bodyPt(kP, 0, -K * (T5().cy ?? .45), T5().cz ?? .14), upV = bodyDir(kP, 0, 1, -.3 * (1 - pr)).normalize();
      const along = T5().lap ?? 1,   /* 12/06：卡片放在靠膝蓋的地方（扶著卡片的左前臂不貼進肚子） */ lu = kP.B.LeftUpLeg.getWorldPosition(V(0, 0, 0)).lerp(kP.B.LeftLeg.getWorldPosition(V(0, 0, 0)), along), ru = kP.B.RightUpLeg.getWorldPosition(V(0, 0, 0)).lerp(kP.B.RightLeg.getWorldPosition(V(0, 0, 0)), along), lc = lu.lerp(ru, T5().lcx ?? .5); lc.y = lapTop(kP, lc, Xf, fwd, .1, .07) + .0035;
      const cc = cRead.lerp(cChest, pr).lerp(lc, pl).addScaledVector(fwd, (T5().larc ?? .13) * Math.sin(Math.PI * pl)).add(V(0, (T5().lup ?? .03) * Math.sin(Math.PI * pl), 0)), cUp = upV.lerp(fwd, pl).normalize(), cX = Xb.lerp(Xf, pl); cX.addScaledVector(cUp, -cX.dot(cUp)).normalize();
      const fr = putCard(cardK, cc, cX, cUp); fr.lapK = pl; fr.flat = .3 * pl;   /* 放到腿上時手提高一點，小指不壓進大腿 */ const eK = gripCard(kP, fr, ['Left', 'Right']);   /* 左手一直扶著腿上的卡片，到第 25 句的 not 前才由手勢接走（chorus 的左手自己會慢慢接） */
      kP.err = eK; { const s1 = snap(kP), ec = chorus(kP, st, C25, {}); blendTo(kP, s1, ramp(st, 110.98, 111.26), armOf('Right')); if (st > 111.26) kP.err = ec; }
      { const kw = ramp(st, C25.know - .2, C25.know - .05, C25.not - .4, C25.not - .22) * ramp(st, 110.98, 111.26); if (kw > 0) { const tb = kP.B.RightHandIndex4 || kP.B.RightHandIndex3, t0 = tb.getWorldPosition(V(0, 0, 0)), hc = kP.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(kP, 0, .1, 0)), hb = handBox(kP, 'Right'); reach(kP, 'Right', t0.clone().addScaledVector(hc.sub(t0).normalize(), T5().kn ?? .045), hb.up, hb.nz, bodyDir(kP, ...(T5().kpole || [-.75, -1, .3])), kw, 'tip'); } }   /* know：Kai 頭髮很蓬，手指停在頭髮外面像指空中 → 再往太陽穴靠 4.5 公分 */
      { const nt = C25.not; worldTurn(kP.B.RightArm, bodyDir(kP, 0, 0, 1), (T5().na ?? .32) * ramp(st, nt - .35, nt - .15, nt + .3, nt + .5)); }   /* 第 25 句 not：搖手移到臉的外側，不擋嘴 */
      gaze(kP, cardK.position, (.75 - .55 * pr) * (1 - ramp(st, 110.7, 110.95)), .8); gaze(kP, eyeOf(kP).add(V(-.3, .1, 2)), .6 * ramp(st, 110.85, 111.15), .8);   /* 貼胸口時抬頭（不低頭把卡片貼到嘴上） */   /* 左手扶著卡片時不推 */
      face(kP, st, (st > 110.55 && st < 111.0) || st > 112.5 ? 'happy' : 'base', st > 111.0 && st < 112.5 ? 'calm' : 'base', SING, 3);   /* 讀卡片、貼胸口、最後：閉嘴微笑；做手勢時平靜 */ setCam(T5().kcam?.[0] || [KSEAT.x + .1, .95, 1.55], T5().kcam?.[1] || [KSEAT.x + .1, .72, KSEAT.z - .15], 36); draw(KR, st, { focus: cam.position.distanceTo(eyeOf(kP)) }); panels.grab(964, 0, 956, H); panels.line(960, 0, 960, H);
      dbg.chk.push([kP, fr]); dbg.L = [aA, kP]; if (window.GAP) trial(); return;
    }
    {   // #26 開學日早上：Kai 從校門裡跑出來、煞停 → 全班圍成大半圓做手勢 → 張手牽成一圈
      gate.setTime(1); banner('Welcome back!'); const N = KIDS.length, cen = V(0, 0, -.9), R = T5().r26 ?? 2.15, G26 = T5().g26 ?? .15;
      /* 開場鏡頭比較高：越過同學的頭看得到 Kai 從校門裡跑出來 */
      /* 半圓（12/05）：相鄰兩人的距離＝兩人身體半寬＋G26（約 0.55–0.65 公尺：垂手剛好牽得到，大塊頭旁邊站開一點；Kai 兩邊多 4 公分，書包不會掃到 Angela、Luke），從 Kai（正中央）往兩邊排，兩端約 ±80 度 */
      const ch26 = i => BW[KIDS[i]] + BW[KIDS[i + 1]] + G26 + ((T5().g26x || { 1: .03, 2: .06, 3: .06, 4: .06, 5: .06, 8: .12, 9: .04 })[i] || 0), ANG = [0]; for (let i = 4; i >= 0; i--) ANG.unshift(ANG[0] - 2 * Math.asin(ch26(i) / (2 * R))); for (let i = 5; i < N - 1; i++) ANG.push(ANG[i] + 2 * Math.asin(ch26(i) / (2 * R)));
      const P = KIDS.map((_, i) => cen.clone().add(V(Math.sin(ANG[i]) * R, 0, -Math.cos(ANG[i]) * R)));
      gift.visible = true; gift.position.copy(cen).add(V(0, 0, .1)); gift.rotation.y = .3;
      const K0 = V(...(T5().k0 || [-1.1, 0, -4.5])), kp0 = prog(st, 112.9, 113.42), kRun = kp0 >= 1 ? 1 : 1 - (1 - kp0) ** 2;   /* 12/03：跑近一點、最後減速 */
      KIDS.forEach((c, i) => { const A = GA[c], yaw = Math.atan2(cen.x - P[i].x, cen.z - P[i].z);
        if (c === 'KT') { const ry = Math.atan2(P[i].x - K0.x, P[i].z - K0.z);
          if (kRun < 1) { standAt(A, K0.clone().lerp(P[i], kRun), ry, st, 'run'); armsOut(A, .16); }
          else { standAt(A, P[i], ry, 113.42, 'run'); armsOut(A, .16); const s0 = snap(A); standAt(A, P[i], lerp(ry, yaw, ease(prog(st, 113.42, 113.75))), st + i * .3, 'idle'); blendTo(A, s0, ease(prog(st, 113.42, 113.7))); }
          if (st >= 113.35 && st < 113.85) worldTurn(A.B.Spine, bodyDir(A, 1, 0, 0), -.2 * ramp(st, 113.35, 113.45, 113.6, 113.85)); }   /* 煞停：身體往後仰一下 */
        else standAt(A, P[i], yaw, st + i * .3, 'idle'); });
      /* 牽手的點（12/05 真實並排牽法）：大家都站好之後、做手勢之前一次算好（holdPt：兩人中間、手臂垂下、大腿高度）；Kai 到位前不算 */
      const OT = KIDS.map(() => ({ Left: null, Right: null })); if (kRun >= 1) for (let i = 0; i + 1 < N; i++) { const A = GA[KIDS[i]], B = GA[KIDS[i + 1]], h = holdPt(A, B); OT[i][P[i + 1].clone().sub(P[i]).dot(bodyDir(A, 1, 0, 0)) > 0 ? 'Left' : 'Right'] = h; OT[i + 1][P[i].clone().sub(P[i + 1]).dot(bodyDir(B, 1, 0, 0)) > 0 ? 'Left' : 'Right'] = h; }
      KIDS.forEach((c, i) => { const A = GA[c]; if (window.ONLY && !window.ONLY.includes(c)) { dbg.L.push(A); return; }   /* 除錯用：只算指定的人 */
        const dt = i % 2 ? 0 : (T5().dt26 ?? .06), T = dt ? { ...C26, know: C26.know + dt, not: C26.not + dt, alone: C26.alone + dt } : C26;   /* 相鄰兩人錯開：偶數位置的人手勢晚 0.06 秒（張手牽手同一時間，握著的手才會一起擺） */
        /* 12/06：know 之前右手先抬到肚子前方（chorus 從垂手直接混到太陽穴時，右手會從身體側邊橫掃出去、打到右邊同學垂著的左前臂） */
        if (c !== 'KT' && st < T.know) { const U = A.arm, w = (T5().pre26 ?? 1) * ramp(st, 112.98, 113.25); if (w > 0) reach(A, 'Right', bodyPt(A, -U * (T5().prx ?? .9), -U * (T5().pry ?? .75), U * (T5().prz ?? 1.3)), bodyDir(A, .25, .35, 1).normalize(), bodyDir(A, 1, .2, 0).normalize(), bodyDir(A, -.6, -1, -.2), w); }
        const s1 = c === 'KT' ? snap(A) : null; A.err = chorus(A, st, T, { openTo: OT[i], clasp: CL, swing: .03 }); if (s1) blendTo(A, s1, ramp(st, 113.45, 113.75));   /* Kai 煞停時才接上手勢（不一格跳） */
        /* 表情 3B：Kai 煞停、大家看到他（重逢）張嘴笑 1 秒；做手勢時閉嘴微笑或平靜（每人輪流）；張手牽成一圈（在一起的高點）再張嘴笑，到段落結束不到 0.7 秒 */
        const reun = st > 113.4 && st < 114.4 && (c === 'KT' || i % 2 === 0), hi = st > C26.open - .05, mid = [['base', 'calm'], ['happy', 'base'], ['base', 'base']][i % 3];
        if (c === 'KT') putBag(A); gaze(A, eyeOf(A).add(bodyDir(A, 0, .1, 2)), .5); face(A, st, reun || hi ? 'happy' : mid[0], reun || (hi && i % 3 !== 1) ? 'happy' : hi ? 'base' : mid[1], SING, i); dbg.L.push(A); });
      const bb = obox(bag, 'bag', .9); dbg.chk.push([GA.AT, bb], [GA.LT, bb]);
      if (st > 113.5 && st < C26.open - .25) for (let i = 0; i < N - 1; i++) { const A = GA[KIDS[i]], B = GA[KIDS[i + 1]]; for (const sd of ['Left', 'Right']) dbg.chk.push([A, handBox(B, sd)], [B, handBox(A, sd)]); }   /* 手勢時鄰居的手不可碰到身體 */
      if (st > C26.open + .05) for (let i = 0; i < N - 1; i++) { const A = GA[KIDS[i]], B = GA[KIDS[i + 1]], sa = P[i + 1].clone().sub(P[i]).dot(bodyDir(A, 1, 0, 0)) > 0 ? 'Left' : 'Right', sb = P[i].clone().sub(P[i + 1]).dot(bodyDir(B, 1, 0, 0)) > 0 ? 'Left' : 'Right'; dbg.chk.push([A, handBox(B, sb)], [B, handBox(A, sa)]); }
      camAt(cam, [[112.9, [-1.0, 2.4, 3.8], [-.4, .55, -2.4], 40, 'cut'], [113.25, [-1.0, 2.4, 3.8], [-.4, .55, -2.4], 40], [113.8, [0, 1.3, 2.9], [0, .9, -1.6], 42], [115.6, [0, 1.35, 3.0], [0, .9, -1.6], 42], [116.1, [0, 1.45, 3.05], [0, .88, -1.6], 42], [116.5, [0, 3.2, 3.4], [0, .5, -1.5], 44]], st); draw(G, st, { focus: 4, sat: 1.08 }); if (window.GAP) trial(); return;
    }
  }
  function trial(L = dbg.L) { window.TRIAL = { err: L.map(A => (A.err || []).map(e => Math.round(e * 1000) / 10)), pen: L.map(A => ['Left', 'Right'].map(x => selfPen(A, x))), frame: dbg.chk.length ? (() => { let w = 0, nm = ''; for (const [A, bx] of dbg.chk) { const d = boxPen(A, bx); if (d > w) { w = d; nm = A.code + '→' + bx.name + ' ' + window.BOXWHO; } } window.HIT = nm; return w; })() : '', hit: window.HIT }; }
  const LISTEN = new URLSearchParams(location.search).get('nosub') === '1';   /* 聽力版（沒有字幕）
  */
  function overlay(c, t, st) {
    if (!LISTEN && st >= 97.3 && st < 98.55) {   /* 「See you!」對話泡泡：不是歌詞，聽力版拿掉（和「Together!」一樣，12/03 規格卡） */ const a = clamp((st - 97.3) / .25) * clamp((98.5 - st) / .2); c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(255,250,240,.96)'; c.beginPath(); c.roundRect(1430, 250, 330, 120, 30); c.fill(); c.fillStyle = '#3a2a3a'; c.font = '800 56px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('See you!', 1595, 312); c.restore(); }
    if (st >= SNAP + .05 && st < 100.45) {   // 拍立得白框
      const m = ease(clamp((st - SNAP - .05) / .2)), x0 = 400 * m, y0 = 46 * m, w = W - 2 * x0, h = H - y0 - 404 * m, ox = x0 - 22 * m, oy = y0 - 22 * m, ow = w + 44 * m, oh = h + 22 * m + 120 * m;   /* 12/03：拍立得縮小，底邊在 796 px，不蓋住字幕 */
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(ox, oy, ow, oh); const dg = c.createLinearGradient(0, 760, 0, 830); dg.addColorStop(0, `rgba(20,24,40,${.6 * m})`); dg.addColorStop(1, 'rgba(20,24,40,0)'); c.fillStyle = dg; c.fill('evenodd');   /* 暗底在字幕上方淡掉，字幕不變灰 */
      c.beginPath(); c.rect(ox, oy, ow, oh); c.rect(x0, y0, w, h); c.fillStyle = '#fffdf6'; c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 30 * m; c.fill('evenodd'); c.shadowBlur = 0;
      if (!LISTEN) { c.globalAlpha = m; c.fillStyle = '#3a2a3a'; c.font = '800 50px "Comic Relief",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Together!', W / 2, y0 + h + 62 * m); } c.restore(); }   /* 聽力版不寫歌詞字 */
  }
  window.S5 = { hatCut, desk, aA, THREE, cam, hero, street, room, kP, ST, KR, hill, bag, cam7, polar, hat, rM, GA, gT, RV, HI, pen, cardA, cardK, kS, bC1, bB1, bL, hC2, hB3, vM, vG, hK };   /* 除錯用 */
  /* 跳字位置：拍立得那段放在照片裡面（左上，不跨在白框邊）；四格放左上；其他在上方中間 */
  return { dur: DUR, songStart: S0, frame, keys, overlay, pop: st => st >= SNAP && st < 100.45 ? (T5().pop20 || [640, 150]) : st >= 105.4 && st < 110.38 ? [300, 90] : st >= 102.9 && st < 112.9 ? [960, 84] : [470, 110], under: c => panels.under(c) };
}
