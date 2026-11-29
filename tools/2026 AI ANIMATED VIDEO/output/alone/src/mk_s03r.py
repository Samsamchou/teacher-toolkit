"""mk_s03r.py — 由 3d/scenes/s03.js 產生骨架人物版 3d/scenes/s03r.js（Kai、Luke、Mandy 換成骨架模型）。
s03.js 不動；之後直接改 s03r.js 即可，這支腳本只是記錄當初改了哪些地方。用法: python -I src/mk_s03r.py
"""
import pathlib
root = pathlib.Path(__file__).resolve().parents[1]
s = (root / '3d/scenes/s03.js').read_text(encoding='utf-8')


def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:60], s.count(a))
    s = s.replace(a, b)


rep("// s03 — 間奏 1", "// s03r — s03 的骨架人物版（試片）：Kai、Luke、Mandy 換成有骨架的模型（會走路、揮手、擊掌、眨眼、換表情、對嘴）；Angela、同學、老師還是固定姿勢。\n// s03 — 間奏 1")
rep("import { classroom, lightNet, box, glowTex } from './sets.js';",
    "import { classroom, lightNet, box, glowTex } from './sets.js';\nimport { loadAnim, loadRigged, armIK, orientHand, palmPos, mouthAt } from '../engine/rig.js';")
rep("export async function setup({ renderer }) {", """const WAVE_FIX = { RightArm: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -50 * Math.PI / 180, 0)) };   // Q 版頭大：揮手的上臂往外 50 度，手不擋臉
async function rigged(code, scene, anims) {
  const ch = await loadRigged(M + code + '.glb', 1.45);
  for (const a of anims) ch.bake(a, await loadAnim(M + 'anim/' + a + '.fbx'), { extra: a === 'wave' ? WAVE_FIX : {} });
  await ch.loadFace('../../characters/faces', code); scene.add(ch.obj); return ch;
}
// 走路動作本身的速度（公尺／秒）：照這個速度往前移動，腳才不會滑
function walkSpeed(ch) { let mn = 1e9, mx = -1e9; const v = V(0, 0, 0); ch.obj.position.set(0, 0, 0); ch.obj.rotation.set(0, 0, 0);
  for (let i = 0; i < 24; i++) { ch.play('walk', ch.clips.walk.duration * i / 24); ch.bones.LeftFoot.getWorldPosition(v); mn = Math.min(mn, v.z); mx = Math.max(mx, v.z); } return 2 * (mx - mn) / ch.clips.walk.duration; }
const SING = [50.5, 60.3];   // 這一段有人對嘴的兩句（副歌主句）
const sing = st => mouthAt(SONG.cues, st, SING), singing = st => (st >= 50.45 && st < 54.6) || (st >= 60.25 && st < 64.6);

export async function setup({ renderer }) {""")
rep("  const gK = await makeChar(M, { K4: 'K4.glb' }, { default: 1.45 }); G.add(gK);\n",
    "  const gK = await rigged('KT', G, ['walk', 'wave']); const GV = walkSpeed(gK), GEND = V(1.0, 0, -.3), GRY = Math.PI - .12, GSTOP = 48.0;\n")
rep("  gK.setPose('K4'); gK.position.set(1.0, 0, -.3); gK.rotation.y = Math.PI - .12;\n", "")

i = s.index("  const kai = await makeChar(M, { K4: 'K4.glb', K7: 'K7.glb' }")
j = s.index("  const post = makePost(renderer, K, kCam); const keys = [];")
new = """  const kai = await rigged('KT', K, ['idle', 'wave', 'jump']), man = await rigged('MT', K, ['idle', 'wave', 'jump']), luk = await rigged('LT', K, ['idle', 'wave', 'jump']);
  const ang = await makeChar(M, { A5: 'A5.glb' }, { default: 1.45 }); K.add(ang);
  const c1 = await makeChar(M, { C1: 'C1.glb' }, { default: 1.5 }); K.add(c1);
  const c2 = await makeChar(M, { C2: 'C2.glb' }, { default: 1.45 }); K.add(c2);
  const tea = await makeChar(M, { T1: 'T1.glb' }, { default: 1.62 }); K.add(tea);
  const put = (g, pose, x, z, ry, y = 0) => { g.setPose(pose); g.position.set(x, y, z); g.rotation.set(0, ry, 0); };
  // 骨架人物：站位＋動作＋臉（眼睛會眨；唱到的句子對嘴，其他時候照 mood）
  const RIG = { kai, man, luk }, SEED = { kai: 1, man: 2, luk: 3 };
  function act(id, x, z, ry, anim, t, st, { mood = 'happy', lip = false, mix = null } = {}) {
    const ch = RIG[id]; ch.obj.visible = true; ch.obj.position.set(x, 0, z); ch.obj.rotation.set(0, ry, 0); ch.play(anim, t, { mix });
    const s = lip && singing(st), blink = ch.blinkAt(st, SEED[id]);
    if (s) ch.face.set(blink ? 'blink' : 'base', sing(st)); else if (mood === 'happy') ch.face.set('happy', 'happy'); else ch.face.set(blink ? 'blink' : 'base', 'base');
  }
  // 擊掌：兩個人面對面偏向鏡頭站，裡側的手伸到中間同一點（掌心對掌心），拍到的那一刻才亮閃光。不用跳。
  const KP = V(.75, 0, -3.0), PP = V(KP.x - .7, 0, KP.z), CT = V(KP.x - .35, 1.17, KP.z + .33), CTS = { L: CT, M: CT };
  const HF = [[bt(5), 'L'], [bt(7), 'M'], [bt(9), 'L'], [bt(10), 'L'], [bt(14), 'L'], [bt(15), 'L']];
  const partner = st => (st >= bt(6) && st < bt(8)) ? 'M' : 'L';
  const raise = (st, who) => { let k = 0; for (const [tb, w] of HF) if (w === who) k = Math.max(k, st < tb + .05 ? ease(clamp((st - tb + .32) / .28)) : 1 - ease(clamp((st - tb - .05) / .3))); return k; };
  // 一隻手拍到 CT：先用完整的 IK 找出手腕該到哪（修三次），再重放動作、照 k 過渡過去
  const _pc = V(0, 0, 0), _tg = V(0, 0, 0);
  function slap(ch, side, palmN, k, replay) {
    if (k <= 0) return; const want = CT.clone().addScaledVector(palmN, -.012), F = V(palmN.x * -.12, 1, .1).normalize();
    _tg.copy(want).addScaledVector(F, -.05); const pole = V(-palmN.x * .5, -1, -.2);
    for (let i = 0; i < 3; i++) { armIK(ch, side, _tg, pole); orientHand(ch, side, F, palmN); _tg.add(want.clone().sub(palmPos(ch, side, _pc))); }
    replay(); armIK(ch, side, _tg, pole, k); orientHand(ch, side, F, palmN, k);
  }
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#fffbe0', transparent: true, depthWrite: false, depthTest: false })); K.add(flash);
  const sparks = []; for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: i % 2 ? '#ffd24a' : '#ffffff', transparent: true, depthWrite: false, depthTest: false })); K.add(s); sparks.push(s); }
  const IDS = ['kai', 'ang', 'man', 'luk', 'c1', 'c2'], net = lightNet(K, { size: .36, width: .004, color: '#ffd24a' });
  IDS.forEach(id => net.point(id, V(0, 0, 0), id === 'kai' ? '#7fc4ff' : '#ffd24a')); net.point('tea', V(0, 0, 0), '#ff9ad0'); net.point('hub', V(0, 0, 0), '#fff2c0'); net.pts.hub.base = .2;
  [...IDS, 'tea'].forEach(id => net.line('hub', id)); IDS.slice(1).forEach(id => net.line('kai', id)); [['c2', 'man'], ['ang', 'luk'], ['luk', 'c1'], ['c1', 'tea']].forEach(([a, b]) => net.line(a, b));
  const dot = (id, x, y, z) => { net.pts[id].p.set(x, y, z); net.pts[id].s.position.set(x, y, z); };
  function pulse(n, st, amt = 1, thick = 1) { const b = beatPulse(st); for (const P of Object.values(n.pts)) if (P.s.visible) P.s.scale.multiplyScalar(1 + .55 * amt * b);
    for (const L of Object.values(n.lines)) if (L.m.visible) { L.m.scale.x = L.m.scale.z = thick * (1 + .8 * amt * b); L.m.material.opacity = .4 + .4 * b; } }
  const ON = { ang: bt(-3) + .1, man: bt(-2) + .1, luk: bt(-1) + .1, c2: bt(-1) + .25, c1: bt(0) + .1, kai: bt(0) + .15, hub: bt(1), tea: bt(17) };
  const GROW = { 'hub-tea': [bt(17) + .2, bt(18)], 'c1-tea': [bt(17) + .4, bt(18) + .3], 'c2-man': [bt(19), bt(20)], 'ang-luk': [bt(19) + .15, bt(20) + .15], 'luk-c1': [bt(19) + .3, bt(20) + .3] };
  IDS.forEach((id, i) => GROW['hub-' + id] = [bt(1) + i * .1, bt(2) + i * .1]); IDS.slice(1).forEach((id, i) => GROW['kai-' + id] = [bt(2) + .3 + i * .12, bt(3) + .3 + i * .12]);

  // W1 歡迎：Kai 站在門口揮手（唱第 13 句），Mandy、Luke 也對他揮手
  const DOORP = V(3.45, 0, DZ + .05), TOP = { ang: 1.8, man: 1.8, luk: 1.8, c1: 1.84, c2: 1.8, tea: 1.98, kai: 1.8 };
  const W1S = { ang: ['A5', 2.0, -2.6], c1: ['C1', .55, -3.25], c2: ['C2', .15, -2.5], tea: ['T1', -.7, -3.75] }, W1R = { man: [1.7, -3.65], luk: [1.1, -2.25] }, CH = { ang, c1, c2, tea };
  function W1(st) { act('kai', DOORP.x, DOORP.z, -Math.PI / 2 + .3, 'wave', st, st, { lip: true }); dot('kai', DOORP.x, TOP.kai, DOORP.z); dot('hub', 1.9, 2.7, -2.9);
    for (const [id, [x, z]] of Object.entries(W1R)) { act(id, x, z, face(x, z, DOORP.x, DOORP.z), 'wave', st + (id === 'man' ? .2 : .37), st); dot(id, x, TOP[id], z); }
    for (const [id, [pose, x, z]] of Object.entries(W1S)) { put(CH[id], pose, x, z, face(x, z, DOORP.x, DOORP.z)); dot(id, x, TOP[id], z); } }
  // W2 擊掌：Kai 和這個鏡頭的對手面對面（都偏向鏡頭），另一個站旁邊看
  const W2P = { ang: ['A5', 2.45, -3.5], c1: ['C1', -2.0, -3.4], c2: ['C2', -2.45, -2.6], tea: ['T1', 3.3, -2.7] }, LA = [1.75, -2.8], MA = [-1.3, -3.2];
  function W2(st) { const who = partner(st), pid = who === 'L' ? 'luk' : 'man', oid = who === 'L' ? 'man' : 'luk', O = who === 'L' ? MA : LA, k = raise(st, who);
    const kPlay = () => act('kai', KP.x, KP.z, -.6, 'idle', st, st, { lip: true }), pPlay = () => act(pid, PP.x, PP.z, .6, 'idle', st + .7, st);
    kPlay(); slap(kai, 'Right', V(-1, 0, 0), k, kPlay); pPlay(); slap(RIG[pid], 'Left', V(1, 0, 0), k, pPlay);
    act(oid, O[0], O[1], face(O[0], O[1], CT.x, CT.z + 1), 'idle', st + 1.3, st);
    dot('kai', KP.x, 1.84, KP.z); dot(pid, PP.x, TOP[pid], PP.z); dot(oid, O[0], TOP[oid], O[1]); dot('hub', .35, 2.7, -2.85);
    for (const [id, [pose, x, z]] of Object.entries(W2P)) { put(CH[id], pose, x, z, face(x, z, CT.x, CT.z + 1.2)); dot(id, x, TOP[id], z); }
    let f = -1; for (const [tb, w] of HF) if (w === who && st >= tb - .03 && st < tb + .32) f = (st - tb + .03) / .35;
    if (f >= 0) { flash.visible = true; flash.position.copy(CT); flash.scale.setScalar(.18 + .34 * Math.sin(Math.min(1, f * 2.2) * Math.PI / 2)); flash.material.opacity = 1 - f * f;
      sparks.forEach((s, i) => { const a = i * Math.PI / 4 + .3, r = .1 + .34 * f; s.visible = true; s.position.set(CT.x + Math.cos(a) * r * SPX.x, CT.y + Math.sin(a) * r, CT.z + Math.cos(a) * r * SPX.z); s.scale.setScalar(.13 * (1 - f * .6)); s.material.opacity = 1 - f; }); } }
  const SPX = V(1, 0, 0);
  // W3 合照：全組在黑板前排一排；Kai、Mandy、Luke 一起唱第 14 句，唱完開心跳一下
  const W3P = [['c2', 'C2', -1.5], ['man', null, -.8], ['kai', null, -.08], ['ang', 'A5', .62], ['luk', null, 1.32], ['c1', 'C1', 2.05]], JD = kai.clips.jump.duration;
  function W3(st) { W3P.forEach(([id, pose, x], i) => { const z = -3.3 - Math.abs(x - .3) * .06, ry = (.3 - x) * .1;
      if (pose) put(CH[id], pose, x, z, ry);
      else { const tj = st - 64.55 - i * .06, w = tj > 0 && tj < JD ? Math.min(1, tj / .25, (JD - tj) / .3) : 0; act(id, x, z, ry, 'idle', st + i * .5, st, { lip: true, mix: w > 0 ? { name: 'jump', t: tj, w: ease(w) } : null }); }
      dot(id, x, TOP[id], -3.3); });
    put(tea, 'T1', 2.85, -3.75, -.3); dot('tea', 2.85, TOP.tea, -3.75); dot('hub', .5, 2.85, -3.0); }

"""
s = s[:i] + new + s[j:]
rep("    keys.length = 0; flash.visible = false;", "    keys.length = 0; kai.obj.visible = man.obj.visible = luk.obj.visible = true; flash.visible = false;")
rep("      post.set({ scene: G, camera: gCam }); gNet.update(", """      { const dir = V(Math.sin(GRY), 0, Math.cos(GRY)), tw = Math.min(st, GSTOP) - GSTOP, p = GEND.clone().addScaledVector(dir, GV * tw), k = clamp((st - GSTOP) / .35);   // 走到校門口停下來揮手
        gK.obj.position.copy(p); gK.obj.rotation.set(0, GRY, 0); gK.play('walk', st - 46.5, { mix: k > 0 ? { name: 'wave', t: st - GSTOP, w: ease(k) } : null });
        gK.face.set(k > 0 ? 'happy' : gK.blinkAt(st, 1) ? 'blink' : 'base', k > 0 ? 'happy' : 'base'); gNet.pts.k.p.set(p.x, 1.85, p.z); gNet.pts.k.s.position.set(p.x, 1.85, p.z); }
      post.set({ scene: G, camera: gCam }); gNet.update(""")
rep("W1(); kai.setPose(null);", "W1(st); kai.obj.visible = false;", 2)
rep("post.set({ scene: K, camera: kCam }); W1(); net.update", "post.set({ scene: K, camera: kCam }); W1(st); net.update")
rep("cam([[bt(6), [1.8, 1.6, -1.55], [CM.x + .1, 1.42, CM.z], 34, 'cut'], [bt(8), [1.7, 1.6, -1.65], [CM.x + .1, 1.44, CM.z], 34]], st); post.set({ focus: 1.9, aperture: .0012 });",
    "cam([[bt(6), [CM.x + .25, 1.38, CM.z + 1.75], [CM.x, 1.17, CM.z - .2], 34, 'cut'], [bt(8), [CM.x + .15, 1.38, CM.z + 1.6], [CM.x, 1.18, CM.z - .2], 34]], st); post.set({ focus: 1.8, aperture: .0012 });")
rep("cam([[bt(8), [-.3, 1.55, -1.25], [CL.x + .05, 1.3, CL.z], 36, 'cut'], [bt(11), [-.2, 1.55, -1.35], [CL.x + .05, 1.32, CL.z], 35]], st); post.set({ focus: 1.9, aperture: .001 });",
    "cam([[bt(8), [CL.x - .5, 1.5, CL.z + 2.3], [CL.x, 1.1, CL.z - .2], 36, 'cut'], [bt(11), [CL.x - .35, 1.5, CL.z + 2.1], [CL.x, 1.12, CL.z - .2], 35]], st); post.set({ focus: 2.3, aperture: .001 });")
(root / '3d/scenes/s03r.js').write_text(s, encoding='utf-8')
print('wrote s03r.js', len(s))
