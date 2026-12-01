// actv4 — v4 演技檢查（不是正片）：固定手勢（慢／快三人）＋用程式補的動作，坐在新的床上
import { THREE, V, C, ease, clamp, makePost, camAt, lightRig } from '../engine/world.js';
import { loadAnimGLB, loadAnim, loadRigged } from '../engine/rig.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeActor, worldTurn, bodyDir, bodyPt, headSide, headDir, gaze, breath, fingers, reach, handTrack, chorus, ramp, selfPen, armsOut, restOnThigh } from '../engine/acting.js';
const GLB = '../../models/anim/batch1-kpt.glb', ROOT = '../../';
const SEG = [['固定手勢（慢，第 12 句的速度）', 0, 5], ['固定手勢（快，第 7 句的速度）', 5, 9], ['1  迷了路：左右張望 → 扶額', 9, 15], ['2b  好想知道：攤手', 15, 19.5], ['4a  不要放開：抱緊相框', 19.5, 25], ['9a  哪裡、何時', 25, 30], ['8b  Luke 扮鬼臉', 30, 36]];
export const DUR = 36;
export async function setup({ renderer }) {
  const T = new THREE.Scene(); T.background = C('#26365a'); T.environment = new THREE.PMREMGenerator(renderer).fromScene(Object.assign(new THREE.Scene(), { background: C('#7f8fb0') })).texture; T.environmentIntensity = .35;
  const L = lightRig(T); L.hemi.intensity = 1.3; L.key.position.set(2.5, 5, 6); L.rim.position.set(-4, 5, -6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#6c7ea6', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; T.add(floor);
  const cam = new THREE.PerspectiveCamera(28, 16 / 9, .1, 100), ld = new GLTFLoader();
  const prop = async (n, size, ax = 'y') => { const g = (await ld.loadAsync(`${ROOT}models/props/${n}.glb`)).scene; g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.metalness = 0; o.material.metalnessMap = null; o.material.roughnessMap = null; o.material.roughness = .75; } });
    const b = new THREE.Box3().setFromObject(g, true), z = b.getSize(V(0, 0, 0)), k = size / z[ax], m = b.getCenter(V(0, 0, 0)); g.scale.setScalar(k); g.position.set(-m.x * k, -b.min.y * k, -m.z * k); const p = new THREE.Group(); p.add(g); p.visible = false; T.add(p); p.dim = z.multiplyScalar(k); return p; };
  const mk = async (code, x, acts) => { const ch = await loadRigged(`${ROOT}models/${code}.glb`, 1.45); const A = makeActor(ch); for (const [n, i] of acts) ch.bake(n, typeof i === 'number' ? await loadAnimGLB(GLB, i) : await loadAnim(`${ROOT}models/anim/${i}.fbx`)); await ch.loadFace(ROOT + 'characters/faces', code); ch.obj.position.x = x; ch.obj.visible = false; T.add(ch.obj); return A; };
  const kai = await mk('KPT', 0, [['idle', 'idle'], ['sit', 'sit']]), trio = [await mk('LT', -.95, [['idle', 'idle'], ['silly', 3]]), await mk('KT', 0, [['idle', 'idle']]), await mk('MT', .95, [['idle', 'idle']])], luke = trio[0], LX = -.95;
  const frame = await prop('P01', .2, 'x');
  // 床：先量坐姿的臀部底和腳底高度，床墊高＝臀部底（腳剛好踩地）
  const bed = await prop('R01', 1.95, 'z'); kai.ch.play('sit', 0); let butt = 9, foot = 9, hipZ = 0; const v = V(0, 0, 0);
  kai.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), nm = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')); for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v); v.applyMatrix4(M); const s = nm[o.geometry.attributes.skinIndex.getComponent(i, 0)]; if (s === 'Hips') butt = Math.min(butt, v.y); foot = Math.min(foot, v.y); } });
  hipZ = kai.B.Hips.getWorldPosition(V(0, 0, 0)).z;
  const ray = new THREE.Raycaster(V(0, 5, 0), V(0, -1, 0)); bed.visible = true; bed.updateMatrixWorld(true); const top0 = ray.intersectObject(bed, true)[0].point.y, want = butt - foot + .012; bed.scale.set(1, want / top0, 1);
  bed.rotation.y = Math.PI / 2; bed.updateMatrixWorld(true); bed.position.z = hipZ - bed.dim.x / 2 + .2; bed.visible = false; window.ACT = { butt, foot, top0, want };
  const post = makePost(renderer, T, cam), keys = [];
  const D = (A, x, y, z) => () => bodyDir(A, x, y, z);
  const FG = [.45, .5, .55, .6];
  function frameFn(t) {
    keys.length = 0; const s = SEG.findIndex(x => t < x[2]) < 0 ? SEG.length - 1 : SEG.findIndex(x => t < x[2]), lt = t - SEG[s][1];
    for (const A of [kai, ...trio]) A.ch.obj.visible = false; bed.visible = frame.visible = false; let face = ['base', 'base'], act = kai, fk = null;
    luke.ch.obj.position.x = LX;
    const stand = (A, o = 0) => { A.ch.obj.visible = true; A.ch.play('idle', lt + o); armsOut(A); breath(A, lt + o); };
    const sitOn = () => { kai.ch.obj.visible = bed.visible = true; kai.ch.play('sit', 0); kai.ch.obj.position.y = -window.ACT.foot; kai.ch.obj.updateWorldMatrix(true, true); worldTurn(kai.B.Spine, bodyDir(kai, 1, 0, 0), .04); breath(kai, lt); restOnThigh(kai, 'Left', 1, .6); restOnThigh(kai, 'Right', 1, .68); };
    kai.ch.obj.position.y = 0; let cp = [0, 1.0, 3.7], la = [0, .82, 0], fov = 28;
    if (s === 0) { stand(kai); kai.ch.obj.updateWorldMatrix(true, true); act.err = chorus(kai, lt, { know: 1.2, not: 2.1, alone: 2.75, open: 3.75 }); face = lt > 3.5 ? ['happy', 'happy'] : lt > 2.5 ? ['sad', 'sad'] : ['base', 'base']; }
    if (s === 1) { const tt = { know: 1.1, not: 1.78, alone: 2.1, open: 2.75 };
      trio.forEach((A, i) => { stand(A, i * .7); const op = { know: tt.know, not: tt.not, alone: tt.alone, open: tt.open }; A.err = chorus(A, lt, op); if (A.ch.face) A.ch.face.set(A.ch.blinkAt(lt, i) ? 'blink' : lt > 2.6 ? 'happy' : 'base', lt > 2.6 ? 'happy' : 'base'); }); cp = [0, 1.0, 4.3]; }
    if (s === 2) { sitOn(); worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), .1);
      const eye = kai.B.Head.getWorldPosition(V(0, 0, 0)), lk = ramp(lt, .7, 1.5) * 2 - 1, side = lt < 2.2 ? -ramp(lt, .6, 1.4, 1.9, 2.5) : ramp(lt, 2.4, 3.2, 3.6, 4.1);   // 先往畫面左，再往右
      worldTurn(kai.B.Spine2, V(0, 1, 0), side * .22); gaze(kai, eye.clone().add(V(side * 2.2, 0 - .25 * ramp(lt, 3.9, 4.5), 1.6)), 1);
      const k = ramp(lt, 3.8, 4.5, 5.7, 6.2); worldTurn(kai.B.Spine, bodyDir(kai, 1, 0, 0), .12 * k); worldTurn(kai.B.Head, bodyDir(kai, 1, 0, 0), .04 * k); restOnThigh(kai, 'Left', 1, .6); restOnThigh(kai, 'Right', 1, .68);
      kai.err = [handTrack(kai, 'Right', lt, [{ t: 4.5, p: () => headSide(kai, -1, .5, .07, .03, 2), f: () => headDir(kai, .18, .95, .15), n: () => headDir(kai, .9, -.1, -.3), pole: D(kai, -.9, -.7, .5), curl: [.2, .22, .26, .3] }], .7)]; face = lt > 3.8 ? ['sad', 'sad'] : ['base', 'base']; cp = [.5, 1.0, 3.5]; la = [0, .75, 0]; }
    if (s === 3) { sitOn(); const eye = kai.B.Head.getWorldPosition(V(0, 0, 0)), k = ramp(lt, 1.1, 1.75, 3.4, 4.1); worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), .14 * ramp(lt, .3, 1)); gaze(kai, eye.clone().add(V(.5, .5, 2)), ramp(lt, .2, .9)); worldTurn(kai.B.Head, V(0, 0, 1), -.18 * k);
      worldTurn(kai.B.LeftShoulder, bodyDir(kai, 0, 0, 1), .16 * k); worldTurn(kai.B.RightShoulder, bodyDir(kai, 0, 0, 1), -.16 * k);
      const U = kai.arm; kai.err = ['Left', 'Right'].map((sd, i) => { const x = i ? -1 : 1; return handTrack(kai, sd, lt, [{ t: 1.75, p: () => bodyPt(kai, x * U * 1.75, -U * .75, U * .75), f: D(kai, x * .8, .2, .55), n: D(kai, 0, 1, .25), pole: D(kai, x * .25, -1, -.4), curl: [.1, .14, .2, .26] }], .6, 3.4, .7); }); face = ['sad', 'base']; cp = [.5, 1.0, 3.5]; la = [0, .75, 0]; }
    if (s === 4) { sitOn(); frame.visible = true; const hug = ramp(lt, 1.9, 2.7), U = kai.arm; worldTurn(kai.B.Spine1, bodyDir(kai, 1, 0, 0), .1 + .12 * hug);
      // 相框位置：先由身體決定（抬起來看 → 貼胸口），兩手再握左右邊；相框厚 1.4 公分（把支架壓平）
      const f0 = bodyPt(kai, 0, -U * .42, U * 1.6), f1 = bodyPt(kai, 0, -U * .34, .146), c = f0.lerp(f1, hug), up = bodyDir(kai, 0, 1, -.25 * (1 - hug)).normalize(), nz = bodyDir(kai, 0, .25 * (1 - hug), 1).normalize().negate();   // 相框正面朝自己
      const X = up.clone().cross(nz).normalize(), hw = frame.dim.x / 2; frame.scale.set(1, 1, .16); frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, up, nz)); frame.position.copy(c).addScaledVector(up, -frame.dim.y / 2);
      gaze(kai, c, .42 * (1 - hug * .55)); worldTurn(kai.B.Head, V(0, 1, 0), .22 * Math.sin(lt * 6.2) * ramp(lt, 1.0, 1.2, 1.8, 2.1)); worldTurn(kai.B.Head, bodyDir(kai, 1, 0, 0), .05 * hug);
      kai.err = ['Left', 'Right'].map((sd, i) => { const x = i ? -1 : 1, e = X.clone().multiplyScalar(x * (X.dot(bodyDir(kai, 1, 0, 0)) > 0 ? 1 : -1)), out = nz.clone().negate();
        const hold = c.clone().addScaledVector(e, hw + .016).addScaledVector(out, .012), hugP = c.clone().addScaledVector(e, hw * .42).addScaledVector(out, .032 + (i ? .03 : 0))  .addScaledVector(up, i ? .03 : -.02), p = hold.lerp(hugP, hug);
        const f = e.clone().multiplyScalar(-hug * .95).add(up.clone().multiplyScalar(.6 - .3 * hug)).addScaledVector(out, .6 * (1 - hug)).addScaledVector(e, -.2 * (1 - hug)).normalize(), n = e.clone().negate().multiplyScalar(1 - hug).addScaledVector(nz, hug).normalize();
        fingers(kai, sd, [.5, .5, .5, .52].map(c => c - .22 * hug), 1); return reach(kai, sd, p, f, n, bodyDir(kai, x * .7, -1, .25 * hug), 1); });
      fk = { X, up, nz, c, hw, hh: frame.dim.y / 2, th: frame.dim.z * .16 }; face = lt > 2 ? ['blink', 'sad'] : ['sad', 'sad']; cp = [.7, .86, 3.0]; la = [0, .76, 0]; }
    if (s === 5) { stand(kai); const U = kai.arm, wide = ramp(lt, 1.0, 1.7); gaze(kai, kai.B.Head.getWorldPosition(V(0, 0, 0)).add(V(Math.sin((lt - 1) * 2.2) * 1.2 * ramp(lt, 1.1, 1.4, 2.8, 3.1), .25 * wide - .5 * ramp(lt, 3, 3.4), 2)), ramp(lt, .6, 1));
      const K = (sd, x) => [{ t: .6, p: () => bodyPt(kai, x * U * .28, -U * .6, U * .85), f: D(kai, -x * .35, .7, .4), n: D(kai, -x * .2, 0, -1), pole: D(kai, x * .8, -1, 0) }, { t: 1.6, hold: 1.1, p: () => bodyPt(kai, x * U * 2.75, U * .06, U * .4), f: D(kai, x, .12, .25), n: D(kai, 0, .25, 1), pole: D(kai, x * .2, -1, -.3), arc: () => bodyDir(kai, 0, 0, .06) }];
      const kR = K('Right', -1), kL = K('Left', 1);
      kL.push({ t: 3.4, p: () => bodyPt(kai, U * .35, -U * .78, U * .95), f: D(kai, -.95, .1, .15), n: D(kai, 0, -1, .05), pole: D(kai, 1, -.6, 0), curl: SOFT2 });
      const wrist = () => kai.B.LeftHand.getWorldPosition(V(0, 0, 0)).add(bodyDir(kai, 0, .034, .0)), tap = Math.abs(Math.sin((lt - 3.75) * 5.2)) * .035 * ramp(lt, 3.7, 3.75, 4.6, 4.7);
      kR.push({ t: 3.75, p: () => wrist().add(bodyDir(kai, 0, tap, 0)), f: D(kai, .75, -.6, -.1), n: D(kai, .3, -.6, -.6), pole: D(kai, -1, -.2, .2), curl: [.05, .7, .8, .85], anchor: 'tip', arc: () => bodyDir(kai, 0, .06, .05) });
      kai.err = [handTrack(kai, 'Left', lt, kL, .5), handTrack(kai, 'Right', lt, kR, .5)]; face = lt > 1 ? ['happy', 'happy'] : ['base', 'base']; }
    if (s === 6) { luke.ch.obj.visible = true; luke.ch.obj.position.x = 0; luke.ch.play('silly', lt, { loop: false });
      const k = ramp(lt, .55, 1.2, 3.9, 4.6); luke.err = ['Left', 'Right'].map((sd, i) => { const x = i ? -1 : 1;   // Luke：一手在頭上當角、一手在下巴旁（和 Mandy 不同）
        fingers(luke, sd, [0, 1, 2, 3].map(j => .12 + .3 * (1 + Math.sin(lt * 13 - j * .9)) / 2), k);
        return reach(luke, sd, headSide(luke, x, i ? .7 : .2, i ? .03 : 0, i ? .06 : .1, 2.2), headDir(luke, x * .55, i ? 1 : .75, .2), headDir(luke, -x * .1, 0, 1), bodyDir(luke, x, -.8, .3), k); }); act = luke; face = lt > .9 ? ['happy', 'happy'] : ['base', 'base']; cp = [.5, 1.0, 3.6]; }
    if (s !== 1 && act.ch.face) act.ch.face.set(face[0] === 'blink' || act.ch.blinkAt(lt, s) ? 'blink' : face[0], face[1]);
    if (window.GAP) { const L = s === 1 ? trio : [act]; window.TRIAL = { s, err: L.map(A => (A.err || []).map(e => Math.round(e * 1000) / 10)), pen: L.map(A => ['Left', 'Right'].map(x => selfPen(A, x))) };
      if (fk) { let worst = 0; const p = V(0, 0, 0); kai.ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(); for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, p); p.applyMatrix4(M).sub(fk.c); const a = fk.hw - Math.abs(p.dot(fk.X)), b = fk.hh - Math.abs(p.dot(fk.up)), d = fk.th / 2 - Math.abs(p.dot(fk.nz)); worst = Math.max(worst, Math.min(a, b, d)); } }); window.TRIAL.frame = Math.round(worst * 1000) / 10; } }
    const cs = new URLSearchParams(location.search).get('cam'); if (cs) { const c0 = bodyPt(act === luke ? luke : s === 1 ? trio[1] : kai, 0, -.05, .1); la = c0.toArray(); const o = { front: [0, .05, 1.25], side: [1.25, .05, .15], top: [0, 1.2, .5] }[cs]; cp = [la[0] + o[0], la[1] + o[1], la[2] + o[2]]; }
    const look = camAt(cam, [[0, cp, la, fov, 'cut'], [99, cp, la, fov]], t);
    post.set({ scene: T, camera: cam, sat: 1.05, tint: '#ffffff', vig: .2, t, focus: 3.9, aperture: .0001, maxblur: .001, bloom: .1, threshold: .95, radius: .4, fade: 0 }); post.render();
  }
  function overlay(c, t) { const s = SEG.find(x => t < x[2]) || SEG[6]; c.save(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 44px "Comic Relief","Microsoft JhengHei",sans-serif'; c.fillText(s[0], 960, 80); c.restore(); }
  return { dur: DUR, songStart: 0, frame: frameFn, keys, overlay };
}
const SOFT2 = [.12, .16, .2, .24];
