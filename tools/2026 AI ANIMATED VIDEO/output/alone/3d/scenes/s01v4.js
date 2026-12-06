// s01v4 — v4 試片 0:00–22.8：片頭、第 1–4 句。Kai（KPT）在新房間；教室 Angela（AT）。每句：準備 → 動作 → 停住 → 反應。
import { THREE, V, C, prog, ease, lerp, clamp, camAt } from '../engine/world.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { kaiRoom4, classroom4, street4, makePost4, photoFrame, thermometer } from './sets4.js';
import { loadActor, measureSit, sitAt, standAt, face, word, keepCards, holdFrame, boxPen, worldTurn, bodyDir, bodyPt, headSide, headDir, gaze, handTrack, ramp, selfPen, restOnThigh, reach, fingers } from '../engine/act4.js';
const DUR = 22.8;
export async function setup({ renderer }) {
  keepCards([3, 5]);
  // ── 街道（片頭）──
  const ST = new THREE.Scene(); const street = await street4(ST, renderer); const hero = street.win.find(w => w.h.x === 0 && w.h.n === 'O02');
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .8), new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: .55, toneMapped: false })); glow.position.set(1.32, 1.62, .03); ST.add(glow); glow.userData.noAO = true;
  // ── Kai 房間 ──
  const R = new THREE.Scene(); R.background = C('#0c1230'); const room = await kaiRoom4(R, renderer), kai = await loadActor(R, 'KPT', ['idle', 'sit']); measureSit(kai); room.setTops(kai.sit.h);
  /* 12/03：窗簾下擺原本垂到 .78，穿進檯燈燈罩（燈罩頂 .90）→ 下擺提高到 .92、上緣不變（量過：窗簾 x −2.08…−.13、z −2.03…−1.77；燈罩 x −.51…−.25、z −1.91…−1.65） */
  room.g.children.forEach(o => { if (o.isGroup && Math.abs(o.position.x + 1.1) < .01 && Math.abs(o.position.y - .78) < .01) { o.scale.y *= (2.688 - .92) / (2.688 - .78); o.position.y = .92; } });
  const { BED, NS } = room; const EDGE = V(.72, 0, BED.z + BED.dep / 2), fr = await photoFrame(.22), th = await thermometer(.17); R.add(fr, th);
  const FR0 = V(NS.x + (window.FRX ?? .17), NS.top + fr.hh + .002, NS.z + (window.FRZ ?? .07)), TH0 = V(NS.x + (window.THX ?? -.07), NS.top + .036, NS.z + (window.THZ ?? .13)), stand = () => { fr.visible = true; fr.position.copy(FR0); fr.rotation.set(-.16, .5, 0, 'YXZ'); th.visible = true; th.rotation.set(-1.36, .35, 0, 'YXZ'); th.position.copy(TH0); };   /* 12/02 全片檢查：額溫槍和相框在遠景、特寫都放同一個位置 */
  th.updateMatrixWorld(true); let tm = null; th.traverse(o => { if (o.isMesh && !tm) tm = o; });   // 螢幕數字貼在模型表面上（不是浮在外面的平面）
  const thScr = new THREE.Mesh(new DecalGeometry(tm, V(.0208, .0668, .026), new THREE.Euler(0, .3, 0), V(.031, .0215, .04)), new THREE.MeshBasicMaterial({ map: th.screen.tx, toneMapped: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })); th.add(thScr);
  // ── 教室 ──
  const K = new THREE.Scene(); K.background = C('#cfe8ff'); const cls = await classroom4(K, renderer), ang = await loadActor(K, 'AT', ['idle']); cls.setTime(1);
  const seat = cls.desks.find(d => d.r === 1 && d.c === 1), bx = new THREE.Box3().setFromObject(seat.chair, true), top = { y: bx.max.y, z: bx.max.z, x: seat.x };   // 椅背上緣
  const cam = new THREE.PerspectiveCamera(36, 16 / 9, .03, 300), post = makePost4(renderer, R, cam), keys = [];
  const D = (A, x, y, z) => () => bodyDir(A, x, y, z), eyeOf = A => A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, 0, .12, .08));
  const T1 = { lost: word(1, 'lost'), mind: word(1, 'mind') }, T2 = word(2, 'know'), T3 = { los: word(3, 'losing'), mind: word(3, 'mind') }, T4 = { nev: word(4, 'never'), let: word(4, 'let'), go: word(4, 'go') };
  const SING = [4, 12.7, 20.5], PT = [.03, .75, .85, .9], TEMP = st => st < 12.8 ? 0 : 36.5 + 2 * clamp((st - 12.8) / 1.0);   /* 額溫槍讀數：12.8 起 1 秒內 36.5 → 38.5（圖卡 A03 要用同一條公式才會一致） */
  /* 額頭正前方的點（扶額用）：fy＝高度比例、dx＝左右、out＝離皮膚多遠 */
  const headFront = (A, fy, dx = 0, out = .01) => { const { P, box, hp, h } = A.head, y = box.min.y + h * fy, x0 = (box.min.x + box.max.x) / 2 + dx; let z = -9; for (const p of P) if (Math.abs(p.y - y) < .018 && Math.abs(p.x - x0) < .02) z = Math.max(z, p.z); return A.B.Head.getWorldPosition(V(0, 0, 0)).add(headDir(A, x0 - hp.x, y - hp.y, z + out - hp.z)); };
  const frBox = () => { fr.updateMatrixWorld(true); const q = fr.getWorldQuaternion(new THREE.Quaternion()); return { name: 'frame', c: fr.getWorldPosition(V(0, 0, 0)), X: V(1, 0, 0).applyQuaternion(q), up: V(0, 1, 0).applyQuaternion(q), nz: V(0, 0, 1).applyQuaternion(q), hw: fr.hw, hh: fr.hh, th: Math.max(fr.th, .012) }; };
  const nsTop = { name: 'nightstand', c: V(-.28, .26, -1.72), X: V(1, 0, 0), up: V(0, 1, 0), nz: V(0, 0, 1), hw: .23, hh: .26, th: .38 };   /* 床頭櫃外框（量過：x −.51…−.05、z −1.91…−1.53、高 .52） */
  function frame(t, st) {
    keys.length = 0; if (st >= 4 && st < 9.9) keys.push('lost'); else if (st >= 9.9 && st < 12.7) keys.push('know'); else if (st >= 12.7 && st < 20.4) keys.push('mind'); else if (st >= 20.4) keys.push('let go');
    let sc = R, opt = {}, dbg = null, act = null, look; const chk = []; kai.ch.obj.visible = false; stand(); th.screen.draw(TEMP(st)); room.lamp.intensity = 1.5;
    if (st < 4) {   // 片頭：夜空往下飛進小鎮，停在 Kai 家
      sc = ST; hero.L.intensity = 4.5; hero.L.position.set(1.3, 1.6, .9); camAt(cam, [[0, [17, 25, 36], [0, 1, 0], 38, 'cut'], [4, [2.6, 2.1, 8.2], [.5, 2.0, 0], 34]], st);
      opt = { focus: cam.position.distanceTo(V(.5, 2, 0)), aperture: .0002, maxblur: .002, bloom: .55, threshold: .8, fade: 1 - clamp(st / .8), vig: .4 };
    } else if (st < 9.9) {   // #1 迷路：往左找、往右找 → 扶額 → 嘆氣
      act = kai; sitAt(kai, EDGE, 0, st, { rest: false }); const side = -ramp(st, T1.lost - .1, 4.55, 5.2, 5.75) + ramp(st, 5.55, 6.35, 6.75, 7.2), sag = ramp(st, 7.2, T1.mind), sigh = ramp(st, 8.6, 9.3);
      worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), .06 + .13 * sag + .07 * sigh); worldTurn(kai.B.Spine2, V(0, 1, 0), side * .26 - (window.TW ?? .3) * sag); gaze(kai, eyeOf(kai).add(V(side * 2.4, .25 * Math.abs(side) - .28 * sag, 1.5)), 1);
      restOnThigh(kai, 'Right', 1, .68);
      restOnThigh(kai, 'Left', 1, window.LAL ?? .63, .088 + (window.LLF ?? .04) * ramp(st, 6.35, 6.7));   /* 12/06：轉身時左前臂貼進肚子側邊 0.9–1.1 公分 → 左手掌在大腿上往膝蓋挪一點（.60 → .63），前臂離開身體 */ kai.err = [handTrack(kai, 'Left', st, [{ t: T1.mind - (window.K0T ?? .45), p: () => bodyPt(kai, kai.arm * (window.K0X ?? .3), -kai.arm * (window.K0Y ?? .2), kai.arm * (window.K0Z ?? 1.05)), f: D(kai, -.25, 1, .15), n: D(kai, -.1, -.1, -1), pole: D(kai, .9, -1, -.1), curl: [.12, .14, .16, .18] }, { t: T1.mind - .15, p: () => headFront(kai, window.FY ?? .66, window.FDX ?? .04, window.FOUT ?? .025), f: () => headDir(kai, -1, window.FUP ?? .55, 0).normalize(), n: () => headDir(kai, 0, -.1, -1).normalize(), pole: () => bodyDir(kai, 1, window.PY ?? -.1, window.PZ ?? .2), curl: [.06, .08, .1, .12] }], .5)];   /* 12/03：手先貼著身體前面往上（掌心朝自己），再貼上額頭；不從旁邊甩到頭上（像揮手） */   /* 12/05 手臂穿透掃描：手腕貼在左太陽穴時前臂插進頭髮 2.9 公分 → 手掌往左（外側）挪 3.5 公分、離皮膚 2.5 公分，前臂在頭外面 */   /* 第 1 句 mind：左手掌貼額頭（量體溫的樣子），手臂在離鏡頭遠的那一邊，不擋臉 */
      face(kai, st, st > 7 ? 'sad' : 'base', 'sad', SING, 1); camAt(cam, [[3.9, [.15, 1.1, 1.75], [.5, .68, -.8], 35, 'cut'], [9.9, [.3, 1.05, 1.3], [.6, .72, -.8], 34]], st); opt = { focus: cam.position.distanceTo(eyeOf(kai)) };
    } else if (st < 11.35) {   // #2a 教室：Angela 走近 Kai 的空位，手放上椅背，低頭
      sc = K; act = ang; const P = V(top.x + (window.AGX ?? .5), 0, top.z - .02 + (window.AGZ ?? .05)), yaw = window.AGY ?? -1.45;standAt(ang, P, yaw + .5 * (1 - ramp(st, 9.9, 10.5)), st, 'idle'); const tgt = V(top.x + .13, top.y + .012, top.z - .03);
      gaze(ang, tgt.clone().add(V(-.25, -.1, -.2)), ramp(st, 9.9, 10.5), .7); worldTurn(ang.B.Spine1, bodyDir(ang, 1, 0, 0), .14 * ramp(st, 10, 10.6));
      ang.err = [handTrack(ang, 'Right', st, [{ t: 10.28, p: () => tgt.clone().add(V(.1, .1, -.11)), f: () => V(-1, -.1, .12).normalize(), n: () => V(0, -1, 0), pole: () => bodyDir(ang, ...(window.AGP || [-.9, -1, .1])), curl: [.2, .24, .28, .32] }, { t: 10.55, p: () => tgt.clone().add(V(-.03 - .05 * ramp(st, 10.6, 11.3), .03, 0)), f: () => V(-1, -.1, .12).normalize(), n: () => V(0, -1, 0), pole: () => bodyDir(ang, ...(window.AGP || [-.9, -1, .1])), curl: [.3, .34, .38, .42] }], .4)]; /* 12/05 手臂穿透掃描：椅背在 Angela 正前方，右前臂橫過肚子插進身體 5.5 公分 → 人往後挪 5 公分、往旁邊挪 11 公分（垂手時拇指也不碰椅背）、身體少轉一點（椅背在右手前面），手肘往外 */ chk.push([ang, { name: 'chair', c: V(top.x, top.y - .095, top.z - .04), X: V(1, 0, 0), up: V(0, 1, 0), nz: V(0, 0, 1), hw: .19, hh: .095, th: .06 }]);   /* 椅背板（量過：x ±.19、z .15–.21、y .55–.74） */
      face(ang, st, 'sad', 'sad', null, 2); camAt(cam, [[9.9, [top.x - 1.5, 1.35, top.z + 1.75], [top.x + .28, .86, top.z], 34, 'cut'], [11.4, [top.x - 1.3, 1.3, top.z + 1.6], [top.x + .3, .88, top.z], 33]], st); opt = { focus: cam.position.distanceTo(eyeOf(ang)), sat: 1.06, vig: .18 };
    } else if (st < 12.7) {   // #2b Kai：看合照 → 指太陽穴（know）→ 攤手歪頭
      act = kai; sitAt(kai, EDGE, 0, st); const q = ramp(st, 12.2, 12.5), U = kai.arm; gaze(kai, fr.position.clone().lerp(eyeOf(kai).add(V(-.2, .45, 2)), ramp(st, 11.75, 12.2)), 1, .8); worldTurn(kai.B.Head, V(0, 0, 1), -.16 * q);
      const open = x => ({ t: 12.52, p: () => bodyPt(kai, x * U * 1.75, -U * .72, U * .8), f: D(kai, x * .8, .2, .55), n: D(kai, 0, 1, .25), pole: D(kai, x * .25, -1, -.4), curl: [.1, .14, .2, .26] });
      const tip = (dz, out) => ({ p: () => headSide(kai, -1, .5, dz, out, 1.8), f: D(kai, .66, .74, -.12), n: D(kai, .55, -.45, -.1), pole: D(kai, -.75, -1, .3), curl: PT, anchor: 'tip' });
      kai.err = [handTrack(kai, 'Right', st, [{ t: T2 - .16, ...tip(.06, .075) }, { t: T2, hold: .28, ...tip(.05, .012) }, { ...open(-1), arc: () => bodyDir(kai, -.14, 0, .08) }], .38), handTrack(kai, 'Left', st, [open(1)], .4)];
      face(kai, st, 'sad', 'sad', [9.9], 1); camAt(cam, [[11.35, [.1, 1.08, 1.4], [.5, .7, -.8], 35, 'cut'], [12.7, [.16, 1.06, 1.28], [.52, .71, -.8], 34]], st); opt = { focus: cam.position.distanceTo(eyeOf(kai)) };
    } else if (st < 14.35) {   // #3a 床頭櫃上的額溫槍：數字升到 38.5
      room.lamp.intensity = .55;
      const c = th.position.clone().add(V(0, .0, -.02)), K3 = window.K3 || [.09, 1.0, .5, 22]; camAt(cam, [[12.7, [c.x + K3[0], K3[1], c.z + K3[2]], c.toArray(), K3[3], 'cut'], [14.4, [c.x + K3[0] - .02, K3[1] - .04, c.z + K3[2] - .06], c.toArray(), K3[3] - 2]], st); opt = { focus: cam.position.distanceTo(c), aperture: .0016 };
    } else if (st < 20.4) {   // #3b 抱頭左右晃 → 停在 mind → 慢慢往前垮
      act = kai; sitAt(kai, EDGE, 0, st); const g = ramp(st, T3.los - .2, T3.los + .5, T3.mind - .15, T3.mind + .25), w = Math.sin((st - T3.los) * 2.45), hold = ramp(st, T3.mind - .3, T3.mind - .05), sl = ramp(st, 18.5, 19.8), z = V(0, 0, 1);
      worldTurn(kai.B.Spine, z, w * g * .13 - .14 * hold * (1 - sl)); worldTurn(kai.B.Spine2, z, w * g * .11); worldTurn(kai.B.Head, z, Math.sin((st - T3.los - .18) * 2.45) * g * .16 - .16 * hold * (1 - sl)); worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), .06 + .26 * sl); worldTurn(kai.B.Head, bodyDir(kai, 1, 0, 0), .1 * sl);
      kai.err = ['Left', 'Right'].map((sd, i) => { const x = i ? -1 : 1; return handTrack(kai, sd, st, [{ t: T3.los, p: () => headSide(kai, x, .5, 0, .012, 1.6), f: () => headDir(kai, -x * .15, 1, .1), n: () => headDir(kai, -x, 0, -.1), pole: () => bodyDir(kai, x, -.75, .45), curl: [.14, .18, .22, .26] }], .6); });
      face(kai, st, hold > .5 && st < 18.6 ? 'blink' : 'sad', 'sad', SING, 1); camAt(cam, [[14.35, [.25, 1.08, 1.35], [.62, .74, -.8], 35, 'cut'], [18.4, [.4, 1.02, .9], [.64, .77, -.8], 34], [20.4, [.42, 1.0, 1.0], [.66, .72, -.8], 34]], st); cam.rotateZ(.05 * w * g); opt = { focus: cam.position.distanceTo(eyeOf(kai)), aperture: .0012 };
    } else if (st < 20.9) {   // #4a 插入特寫：Kai 的手伸進來，抓住相框側邊拿起來（補「伸手拿相框」）
      act = kai; const GE = window.GE || [-.03, -1.24, -1.5708]; sitAt(kai, V(GE[0], 0, GE[1]), GE[2], st, { rest: false }); const lean = ramp(st, 20.3, 20.6) - .5 * ramp(st, 20.7, 20.9); worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), (window.LEAN ?? .28) * lean); worldTurn(kai.B.Spine2, V(0, 1, 0), (window.TWI ?? -.4) * lean); restOnThigh(kai, 'Left', 1, .6, window.LTL ?? .1);   /* 12/05：彎腰時左手拇指插進大腿 1.2 公分 → 手掌抬高 1.2 公分 */ restOnThigh(kai, 'Right', 1, .68); gaze(kai, FR0.clone().add(V(0, .16, .12)), .75, .8);
      const up = ramp(st, 20.68, 20.92); fr.position.copy(FR0).add(V(-.01 * up, .1 * up, .12 * up)); fr.rotation.set(-.16 + .1 * up, .5 + .3 * up, 0, 'YXZ'); fr.updateMatrixWorld(true);
      const fq = fr.getWorldQuaternion(new THREE.Quaternion()), FX = V(1, 0, 0).applyQuaternion(fq), FY = V(0, 1, 0).applyQuaternion(fq), FZ = V(0, 0, 1).applyQuaternion(fq);
      /* 右手掌貼相框右側邊（靠床那邊），手指繞到相框背面，拇指在前面 */
      kai.err = [handTrack(kai, 'Right', st, [{ t: 20.52, p: () => FR0.clone().add(V(.16, .07, .09)), f: () => V(-.6, -.2, -.75).normalize(), n: () => V(-.3, -.9, .3).normalize(), pole: D(kai, -.6, -1, -.2), curl: [.12, .14, .16, .18] }, { t: 20.66, p: () => fr.position.clone().addScaledVector(FX, fr.hw + (window.GOUT ?? .017)).addScaledVector(FY, .01), f: () => FZ.clone().negate().addScaledVector(FY, .25).normalize(), n: () => FX.clone().negate(), pole: D(kai, -.6, -1, -.2), curl: [.5, .55, .6, .62], arc: () => V(0, .05, 0).addScaledVector(FX, window.ARX ?? .03) }], .3)];   /* 12/06：手從側邊多繞 3 公分再貼上相框（20.58 秒中指尖擦進相框 0.5） */
      face(kai, st, 'sad', 'sad', SING, 1); chk.push([kai, frBox()], [kai, nsTop]); const cp = window.CI || [[-.85, 1.1, -.6], [0, .74, -1.5], 34]; camAt(cam, [[20.4, cp[0], cp[1], cp[2], 'cut'], [20.9, [cp[0][0] + .03, cp[0][1], cp[0][2] - .03], cp[1], cp[2]]], st); opt = { focus: cam.position.distanceTo(fr.position), aperture: .0012 };
    } else {   // #4 兩手握相框看 → 搖頭（Never）→ 拉進胸口（let … go）→ 閉眼吐氣
      act = kai; sitAt(kai, EDGE, 0, st, { rest: false }); const hug = ramp(st, T4.let - .12, T4.go), sq = ramp(st, 22.1, 22.5); worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), .1 + .07 * hug);
      const pr = bodyPt(kai, 0, -kai.arm * .2, kai.arm * 1.5); gaze(kai, pr, .5 * (1 - hug * .55)); worldTurn(kai.B.Head, V(0, 1, 0), .24 * Math.sin((st - T4.nev + .1) * 8) * ramp(st, T4.nev - .25, T4.nev - .05, T4.let + .1, T4.let + .35)); worldTurn(kai.B.Head, bodyDir(kai, 1, 0, 0), .05 * hug + .06 * sq);
      dbg = holdFrame(kai, fr, hug); kai.err = dbg.err; chk.push([kai, { name: 'frame', ...dbg }]); face(kai, st, st > T4.go ? 'blink' : 'sad', 'sad', SING, 1); camAt(cam, [[20.9, [.28, .95, 1.1], [.66, .62, -.75], 35, 'cut'], [22.8, [.42, .95, .72], [.68, .64, -.75], 34]], st); opt = { focus: cam.position.distanceTo(eyeOf(kai)), aperture: .0012 };
    }
    if (window.GAP && act) window.TRIAL = { err: (act.err || []).map(e => Math.round(e * 1000) / 10), pen: ['Left', 'Right'].map(x => selfPen(act, x)), frame: chk.length ? (() => { let w = 0, nm = ''; for (const [A, bx] of chk) { const d = boxPen(A, bx); if (d > w) { w = d; nm = A.code + '→' + bx.name + ' ' + window.BOXWHO; } } window.HIT = nm; return w; })() : '', hit: window.HIT };
    if (window.CAMSET) { const [cp, cl, cf] = window.CAMSET; cam.position.set(...cp); cam.fov = cf; cam.updateProjectionMatrix(); cam.lookAt(V(...cl)); }   /* 除錯：固定鏡頭 */
    post.set({ scene: sc, camera: cam, sat: 1.04, tint: '#ffffff', vig: .28, fade: 0, t: st, aperture: .0009, maxblur: .005, bloom: .3, threshold: .9, radius: .5, ...opt }); post.render();
  }
  function overlay(c, t, st) {
    if (st > 4.2) return; const a = clamp((st - .6) / .7) * (1 - clamp((st - 3.3) / .6)); if (a <= 0) return; c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(255,214,120,.9)'; c.shadowBlur = 40; c.fillStyle = '#fff4d8';
    c.font = '800 150px "Comic Relief",sans-serif'; c.fillText('Alone', 960, 400); c.shadowBlur = 0; c.font = '400 46px "Comic Relief",sans-serif'; c.fillStyle = 'rgba(255,244,216,.9)'; c.fillText((SONG.cues[9] || [])[2] || '', 960, 520); c.restore();
  }
  return { dur: DUR, songStart: 0, frame, keys, overlay };
}
