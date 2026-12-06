// rig.js — 骨架人物：Tripo Auto Rig（Mixamo 骨架）的 GLB ＋ Mixamo 動作 FBX（X Bot，With Skin）。
// 動作不是直接套（兩邊骨頭的靜止方向不同），而是「世界空間的旋轉差」轉套：
//   來源骨頭這一格的世界旋轉 × 來源靜止世界旋轉的反向 ＝ 這一格相對 T-pose 轉了多少；再乘上目標骨頭的靜止世界旋轉。
// Hips 的位移照「髖高比例」縮放。烘成一般的 AnimationClip，之後用 mixer.setTime(t) 取任一格（每格只由時間決定）。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const key = n => n.replace(/^mixamorig:?/, '');
const _src = {};
// 來源動作：{ root, bones{name:Bone}, rest{name:Quaternion}, hipRest:Vector3, clip, mixer }
export function loadAnim(url) {
  if (!_src[url]) _src[url] = new FBXLoader().loadAsync(url).then(root => {
    let sk = null; root.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o.skeleton; });
    const clip = root.animations.reduce((m, c) => (c.tracks.length * c.duration > m.tracks.length * m.duration ? c : m)), mixer = new THREE.AnimationMixer(root);
    sk.pose(); root.updateWorldMatrix(true, true);
    const bones = {}, rest = {};
    for (const b of sk.bones) { bones[key(b.name)] = b; rest[key(b.name)] = b.getWorldQuaternion(new THREE.Quaternion()); }
    const hipRest = bones.Hips.getWorldPosition(new THREE.Vector3());
    mixer.clipAction(clip).play();
    return { root, bones, rest, hipRest, clip, mixer };
  });
  return _src[url];
}

// Tripo AI Animation 的 GLB（一個檔可有多段動作）：i＝第幾段。骨架和 Mixamo 同名，回傳和 loadAnim 同一種物件
export function loadAnimGLB(url, i = 0) {
  const k = url + '#' + i;
  if (!_src[k]) _src[k] = new GLTFLoader().loadAsync(url).then(g => {
    const root = g.scene; let sk = null; root.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o.skeleton; });
    const clip = g.animations[i], mixer = new THREE.AnimationMixer(root);
    sk.pose(); root.updateWorldMatrix(true, true);
    const bones = {}, rest = {};
    for (const b of sk.bones) { bones[key(b.name)] = b; rest[key(b.name)] = b.getWorldQuaternion(new THREE.Quaternion()); }
    const hipRest = bones.Hips.getWorldPosition(new THREE.Vector3());
    mixer.clipAction(clip).play();
    return { root, bones, rest, hipRest, clip, mixer };
  });
  return _src[k];
}

// 目標人物：回傳 { obj（已縮放到 height、腳底在 y=0）, bones, play(name, t), layer(fn) }
export async function loadRigged(url, height = 1.45) {
  const gltf = await new GLTFLoader().loadAsync(url), inner = gltf.scene;
  let sk = null; inner.traverse(o => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; if (!sk) sk = o.skeleton; } });
  sk.pose(); inner.updateWorldMatrix(true, true);
  const bones = {}, rest = {}, order = [];
  for (const b of sk.bones) { const k = key(b.name); bones[k] = b; rest[k] = b.getWorldQuaternion(new THREE.Quaternion()); }
  bones.Hips.traverse(b => { if (b.isBone) order.push(b); });           // 父在前
  const hipRest = bones.Hips.getWorldPosition(new THREE.Vector3());
  const hipParentInv = bones.Hips.parent.matrixWorld.clone().invert();
  const hipParentQ = bones.Hips.parent.getWorldQuaternion(new THREE.Quaternion());
  const restLocal = {}; for (const k in bones) restLocal[k] = { q: bones[k].quaternion.clone(), p: bones[k].position.clone() };
  // 手掌的方向（存在手骨自己的座標裡）：f＝手指方向、n＝掌心朝的方向（T-pose 掌心朝下）
  const handRest = {};
  for (const side of ['Left', 'Right']) { const h = bones[side + 'Hand'], m = bones[side + 'HandMiddle1']; if (!h || !m) continue;
    const qi = h.getWorldQuaternion(new THREE.Quaternion()).invert(), f = m.getWorldPosition(new THREE.Vector3()).sub(h.getWorldPosition(new THREE.Vector3())).normalize();
    const n = new THREE.Vector3(0, -1, 0); n.addScaledVector(f, -n.dot(f)).normalize();
    handRest[side] = { f: f.applyQuaternion(qi), n: n.applyQuaternion(qi) }; }
  const box = new THREE.Box3().setFromObject(inner), s = height / (box.max.y - box.min.y);
  inner.scale.multiplyScalar(s); inner.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
  const obj = new THREE.Group(); obj.add(inner);
  const mixer = new THREE.AnimationMixer(inner), clips = {}, actions = {};
  const self = { _f: undefined }; (window.__RIG = window.__RIG || []).push(self);   // 穿透檢查用：所有骨架角色的名冊

  // 把一個來源動作烘成這個人物的 clip
  function bake(name, src, { fps = 30, extra = {} } = {}) {   // extra: { 骨頭名: 世界空間再多轉的 Quaternion }（Q 版頭大，手要離頭遠一點）
    const n = Math.max(2, Math.round(src.clip.duration * fps) + 1), times = new Float32Array(n);
    const Q = {}, P = new Float32Array(n * 3), k = hipRest.y / src.hipRest.y;
    for (const b of order) Q[key(b.name)] = new Float32Array(n * 4);
    const wq = {}, d = new THREE.Quaternion(), inv = new THREE.Quaternion(), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const t = Math.min(src.clip.duration, i / fps); times[i] = t;
      src.mixer.setTime(t); src.root.updateWorldMatrix(true, true);
      for (const b of order) {
        const kn = key(b.name), sb = src.bones[kn], pk = b.parent.isBone ? key(b.parent.name) : null;
        const pw = pk ? wq[pk] : hipParentQ;
        let w;
        if (sb) { d.copy(sb.getWorldQuaternion(new THREE.Quaternion())).multiply(inv.copy(src.rest[kn]).invert()); w = d.clone().multiply(rest[kn]); if (extra[kn]) w.premultiply(extra[kn]); }
        else w = pw.clone().multiply(restLocal[kn].q);                 // 來源沒有的骨頭：維持靜止
        wq[kn] = w;
        const l = inv.copy(pw).invert().multiply(w);
        Q[kn].set([l.x, l.y, l.z, l.w], i * 4);
      }
      src.bones.Hips.getWorldPosition(v).sub(src.hipRest).multiplyScalar(k).add(hipRest).applyMatrix4(hipParentInv);
      P.set([v.x, v.y, v.z], i * 3);
    }
    const tracks = [new THREE.VectorKeyframeTrack(bones.Hips.name + '.position', times, P)];
    for (const b of order) tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, Q[key(b.name)]));
    clips[name] = new THREE.AnimationClip(name, src.clip.duration, tracks);
    actions[name] = mixer.clipAction(clips[name]);
    return clips[name];
  }
  // 取某個動作在 t 秒的姿勢（loop=true 會循環）；可再用 blend(name2, t2, w) 疊第二個動作
  function play(name, t, { loop = true, mix = null } = {}) {
    for (const a in actions) { actions[a].stop(); actions[a].setEffectiveWeight(0); }
    const set = (nm, tt, w) => { const a = actions[nm], dur = clips[nm].duration; a.play(); a.setEffectiveWeight(w); a.time = loop ? ((tt % dur) + dur) % dur : Math.min(Math.max(tt, 0), dur - 1e-4); };
    set(name, t, mix ? 1 - mix.w : 1);
    if (mix) set(mix.name, mix.t, mix.w);
    mixer.update(0);
    inner.updateWorldMatrix(true, true); self._f = window.__rigFrame;
  }
  // ── 臉部貼片：眼睛一塊、嘴巴一塊，用「綁定姿勢的模型座標 xy」正面投影到臉上（頭怎麼轉都跟著，因為用的是蒙皮前的座標）。
  //    圖檔由 src/face_patches.py 產生：characters/faces/patch/<代號>-<表情>-eyes.png／-mouth.png（512×512、透明底）。
  let face = null;
  async function loadFace(dir, code, exprs = ['blink', 'happy', 'sad', 'singA', 'singO', 'calm']) {
    const rect = await (await fetch(`${dir}/${code}-base.json`)).json();
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const cx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const imgs = {}; const ld = u => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = u; });
    const PARTS = { blink: ['eyes'], singA: ['mouth'], singO: ['mouth'], calm: ['mouth'] };   // 其他表情眼睛、嘴巴都有
    for (const e of exprs) for (const part of (PARTS[e] || ['eyes', 'mouth'])) imgs[e + '-' + part] = await ld(`${dir}/patch/${code}-${e}-${part}.png`);
    const U = { uFace: { value: tex }, uFaceRect: { value: new THREE.Vector4(rect.x0, rect.y0, rect.x1, rect.y1) }, uFaceZ: { value: (rect.zmin + rect.zmax) / 2 } };
    inner.traverse(o => {
      if (!o.isSkinnedMesh) return;
      o.material.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBindP; varying float vBindNz;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindP = position; vBindNz = normal.z;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBindP; varying float vBindNz; uniform sampler2D uFace; uniform vec4 uFaceRect; uniform float uFaceZ; float gFaceA = 0.;')
          .replace('#include <map_fragment>', `#include <map_fragment>
            { vec2 fuv = (vBindP.xy - uFaceRect.xy) / (uFaceRect.zw - uFaceRect.xy);
              if (vBindP.z > uFaceZ && fuv.x > 0. && fuv.x < 1. && fuv.y > 0. && fuv.y < 1.) { vec4 f = texture2D(uFace, fuv); gFaceA = f.a * smoothstep(-.35, -.1, vBindNz); diffuseColor.rgb = mix(diffuseColor.rgb, f.rgb, gFaceA); } }`)
          // 貼片蓋住的地方把亮面和凹凸貼圖也壓平，不然閉眼時還看得到原本眼球的反光和輪廓
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .85, gFaceA);')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef USE_NORMALMAP_TANGENTSPACE\nnormal = normalize(mix(normal, nonPerturbedNormal, gFaceA));\n#endif');
      };
      o.material.needsUpdate = true;
    });
    let cur = '';
    face = { set(eyes = 'base', mouth = 'base') {
      const k = eyes + '|' + mouth; if (k === cur) return; cur = k; cx.clearRect(0, 0, 512, 512);
      const e = imgs[eyes + '-eyes'], m = imgs[mouth + '-mouth']; if (e) cx.drawImage(e, 0, 0, 512, 512); if (m) cx.drawImage(m, 0, 0, 512, 512); tex.needsUpdate = true; } };
    return face;
  }
  // 眨眼：每 3–5 秒一次（由時間和人物編號決定，不用亂數狀態），閉眼 0.13 秒
  const blinkAt = (t, seed = 0) => { const T = 3.1 + (seed * .37) % 1.7, ph = ((t + seed * 1.3) % T + T) % T; return ph < .13; };
  Object.assign(self, { url, obj, inner, bones, clips, bake, play, restLocal, handRest, loadFace, blinkAt });
  Object.defineProperty(self, 'face', { get: () => face });   // 不能放進 Object.assign（會複製當下的 null，不是取值函式）
  return self;
}

// 把 bone 轉到「bone→child 的方向」等於世界方向 dir，k=0–1 可以只轉一部分（疊在動作上，例如擊掌的手）
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _pw = new THREE.Quaternion(), _bw = new THREE.Quaternion();
export function aim(bone, child, dir, k = 1) {
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  _q.setFromUnitVectors(_b.sub(_a).normalize(), _a.copy(dir).normalize());
  bone.parent.getWorldQuaternion(_pw); bone.getWorldQuaternion(_bw);
  const target = _pw.invert().multiply(_q.multiply(_bw));
  bone.quaternion.slerp(target, k); bone.updateWorldMatrix(false, true);
}

// ── 手伸到指定位置（兩節骨頭 IK）＋手掌方向：擊掌、拿東西用。都在 ch.play() 之後呼叫；k=0–1 可以從動作姿勢慢慢過渡。
const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _H = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _t = new THREE.Vector3();
// side 'Left'|'Right'；target＝手腕要到的世界位置；pole＝手肘大概朝哪裡（世界方向，例如往下往外）
export function armIK(ch, side, target, pole, k = 1) {
  const A = ch.bones[side + 'Arm'], F = ch.bones[side + 'ForeArm'], Hd = ch.bones[side + 'Hand'];
  A.updateWorldMatrix(true, true); A.getWorldPosition(_S); F.getWorldPosition(_E); Hd.getWorldPosition(_H);
  const a = _S.distanceTo(_E), b = _E.distanceTo(_H); _d.copy(target).sub(_S); const D = Math.min(_d.length(), (a + b) * .999); _d.normalize();
  const cosA = (a * a + D * D - b * b) / (2 * a * D), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-6) _p.set(0, -1, 0); _p.normalize();
  _t.copy(_S).addScaledVector(_d, a * cosA).addScaledVector(_p, a * sinA);            // 手肘位置
  aim(A, F, _t.clone().sub(_S), k); F.getWorldPosition(_E);
  aim(F, Hd, _S.clone().addScaledVector(_d, D).sub(_E), k);
}
// 手掌：手指朝 fingers、掌心朝 palm（世界方向）
const _m0 = new THREE.Matrix4(), _m1 = new THREE.Matrix4(), _x = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
export function orientHand(ch, side, fingers, palm, k = 1) {
  const Hd = ch.bones[side + 'Hand'], R = ch.handRest[side]; Hd.updateWorldMatrix(true, false); Hd.getWorldQuaternion(_q0);
  const f0 = R.f.clone().applyQuaternion(_q0), n0 = R.n.clone().applyQuaternion(_q0);
  const f1 = fingers.clone().normalize(), n1 = palm.clone().addScaledVector(f1, -palm.dot(f1)).normalize();
  _m0.makeBasis(f0, n0, _x.crossVectors(f0, n0).clone()); _m1.makeBasis(f1, n1, _x.crossVectors(f1, n1).clone());
  _q1.setFromRotationMatrix(_m1.multiply(_m0.invert()));                                // 世界空間要再轉多少
  Hd.parent.getWorldQuaternion(_q2); Hd.quaternion.slerp(_q2.invert().multiply(_q1.multiply(_q0)), k); Hd.updateWorldMatrix(false, true);
}
// 掌心的世界位置（手腕和中指根的中間，再往掌心方向一點點）
export function palmPos(ch, side, out = new THREE.Vector3()) {
  const Hd = ch.bones[side + 'Hand'], M = ch.bones[side + 'HandMiddle1']; Hd.updateWorldMatrix(true, true);
  Hd.getWorldPosition(out); M.getWorldPosition(_t); const len = out.distanceTo(_t); out.lerp(_t, .6);
  Hd.getWorldQuaternion(_q0); return out.addScaledVector(_x.copy(ch.handRest[side].n).applyQuaternion(_q0), len * .18);
}
// 對嘴：全曲秒 st 落在哪個字 → 嘴型。每個字前 55% 張嘴（o／oo／w 類的字用圓嘴），後面閉回去；字和字之間閉嘴。
const ROUND = /^(know|alone|no|so|go|you|who|oh|ooh|home|only|one|world|lose|lost|now)$/i;
export function mouthAt(cues, st, lines = null) {
  for (const c of cues) { if (st < c[0] - .05 || st > c[1] + .1) continue; if (lines && !lines.includes(c[0])) continue;
    for (const [a, b, w] of c[3]) { if (st < a || st >= b) continue; const k = (st - a) / Math.min(b - a, .5), word = w.replace(/[^A-Za-z']/g, '');
      if (k > 1) return 'base'; const round = ROUND.test(word);
      if (word.toLowerCase() === 'alone') return k < .3 ? 'singA' : k < .85 ? 'singO' : 'base';
      return k < .6 ? (round ? 'singO' : 'singA') : k < .8 && !round ? 'singO' : 'base'; } }
  return 'base';
}

// ── 共用：11 套骨架角色的代號、身高、動作修正 ──
// 代號：KT Kai 上學服｜KPT Kai 睡衣（額頭退熱貼）｜AT Angela｜MT Mandy 黃外套｜MPT Mandy 睡衣｜LT Luke｜C1T 紫衣女同學｜C2T 紅衣男同學｜TT 老師｜MOT 媽媽｜GT 外婆
export const CAST_H = { KT: 1.45, KPT: 1.45, AT: 1.45, MT: 1.45, MPT: 1.45, LT: 1.45, C1T: 1.47, C2T: 1.45, TT: 1.62, MOT: 1.60, GT: 1.50 };
// Q 版頭大手短：揮手、歡呼的手會蓋住臉 → 轉套時上臂往外多轉（老師 11/28 看過揮手試片 OK）
const _qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180));
export const ANIM_FIX = { wave: { RightArm: _qe(0, -50, 0) }, cheer: { RightArm: _qe(0, -35, 0), LeftArm: _qe(0, 35, 0) } };
export const ANIMS = ['idle', 'wave', 'walk', 'jump', 'sit', 'lie', 'run', 'sad', 'cheer'];
// 載入一個骨架角色：模型＋要用的動作＋表情貼片，加進 scene。path＝從場景檔看 output/alone 的相對路徑前綴（場景檔用 '../../'）
export async function loadCast(scene, code, anims = ['idle'], root = '../../') {
  const ch = await loadRigged(root + 'models/' + code + '.glb', CAST_H[code] || 1.45);
  for (const a of anims) ch.bake(a, await loadAnim(root + 'models/anim/' + a + '.fbx'), { extra: ANIM_FIX[a] || {} });
  await ch.loadFace(root + 'characters/faces', code); ch.code = code; scene.add(ch.obj); return ch;
}
// 難過站姿：Mixamo 的 Sad Idle 頭低到看不到臉 → 和 idle 各半混合（11/29 檢查圖）
export function playSad(ch, t, w = .5) { ch.play('idle', t, { mix: { name: 'sad', t, w } }); }

// ── 披布用：把骨架角色「現在這一格」的變形後頂點做成一個普通 Mesh（世界座標），交給 sets.js 的 room.drape(key, proxy, z0) ──
// 注意 drape 會照 key 快取：動作會變的鏡頭，key 要帶上時間（例如 'KPT-' + Math.round(t * 4)），或只在靜止姿勢用。
// 注意：getVertexPosition 回傳 bindMatrixInverse × (骨頭世界矩陣…)，而 bindMatrixInverse 要到算繪時才更新 → 乘回「目前的」bindMatrixInverse 的反矩陣就是世界座標（不能乘 matrixWorld，會多算一次縮放和位移）
const _pv = new THREE.Vector3(), _bm = new THREE.Matrix4();
export function skinnedWorld(o, i, out) { o.getVertexPosition(i, out); return out.applyMatrix4(_bm.copy(o.bindMatrixInverse).invert()); }
export function posedProxy(ch) {
  ch.inner.updateWorldMatrix(true, true); const pos = [];
  ch.inner.traverse(o => { if (!o.isSkinnedMesh) return; const n = o.geometry.attributes.position.count, M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert();
    for (let i = 0; i < n; i++) { o.getVertexPosition(i, _pv); _pv.applyMatrix4(M); pos.push(_pv.x, _pv.y, _pv.z); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(g); m.matrixWorld.identity(); m.matrixAutoUpdate = false; return m;
}

// ── 穿透檢查（11/29 老師：手穿進別人身體不合常理）──
// contactReport()：這一格（window.__rigFrame）有被 play() 擺過、看得見、在同一個 Scene、骨盆距離 < 1.4 m 的骨架角色兩兩比對：
// A 的頂點（每 3 個取 1）落在 B 表面「以下」多深（用 B 最近頂點的法線判斷），回傳最深的幾筆 {a, b, part, depth(公分), n(超過 1 公分的點數)}。
const _rayMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), _ray = new THREE.Raycaster(), _rdirs = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)];
// 真的在裡面嗎：往三個方向射線，數穿過對方表面幾次；至少兩個方向是奇數次才算在裡面（只用在法線判斷已經可疑的點）
function _inside(meshes, x, y, z) { let odd = 0; const o = new THREE.Vector3(x, y, z);
  for (const d of _rdirs) { _ray.set(o, d); _ray.far = 3; let n = 0; for (const m of meshes) n += _ray.intersectObject(m, false).length; if (n % 2 === 1) odd++; }
  return odd >= 2; }
function _top(o) { let p = o; while (p.parent) { if (!p.visible) return null; p = p.parent; } return p.visible ? p : null; }
function _posed(ch) {   // 這一格的世界座標頂點、法線、每個頂點主要的骨頭
  const P = [], N = [], B = [], meshes = []; ch.inner.updateWorldMatrix(true, true);
  ch.inner.traverse(o => { if (!o.isSkinnedMesh || !o.visible) return; const g = o.geometry, n = g.attributes.position.count, M = new THREE.Matrix4().copy(o.bindMatrixInverse).invert(), v = new THREE.Vector3();
    const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o.getVertexPosition(i, v); v.applyMatrix4(M); pos.set([v.x, v.y, v.z], i * 3); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (g.index) tg.setIndex(g.index); tg.computeVertexNormals();
    const nor = tg.attributes.normal.array, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, names = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, ''));
    for (let i = 0; i < n; i++) { P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); N.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
      let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } B.push(names[bi]); }
    const keep = new THREE.Mesh(tg, _rayMat); keep.matrixAutoUpdate = false; keep.updateMatrixWorld(true); meshes.push(keep); });
  return { P, N, B, meshes };
}
const _part = n => /Hand|Thumb|Index|Middle|Ring|Pinky/.test(n) ? (n.startsWith('Left') ? '左手' : '右手') : /ForeArm/.test(n) ? (n.startsWith('Left') ? '左前臂' : '右前臂') : /Arm|Shoulder/.test(n) ? (n.startsWith('Left') ? '左上臂' : '右上臂') : /Head|Neck/.test(n) ? '頭' : /Leg|Foot|Toe/.test(n) ? '腿腳' : '身體';
export function contactReport({ maxHip = 1.4, stride = 3, cell = .03 } = {}) {
  const F = window.__rigFrame, L = (window.__RIG || []).filter(c => c.obj && c._f === F && _top(c.obj) && _top(c.obj).isScene);
  const hip = c => c.bones.Hips.getWorldPosition(new THREE.Vector3()), out = [], cache = new Map();
  const get = c => { if (!cache.has(c)) cache.set(c, _posed(c)); return cache.get(c); };
  const name = c => (c.code || (c.url || '').split('/').pop().replace('.glb', ''));
  for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) {
    if (i === j || _top(L[i].obj) !== _top(L[j].obj) || hip(L[i]).distanceTo(hip(L[j])) > maxHip) continue;
    const A = get(L[i]), Bd = get(L[j]), grid = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
    for (let k = 0; k < Bd.P.length / 3; k++) { const kk = key(Math.floor(Bd.P[k * 3] / cell), Math.floor(Bd.P[k * 3 + 1] / cell), Math.floor(Bd.P[k * 3 + 2] / cell)); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(k); }
    const best = {};
    for (let k = 0; k < A.P.length / 3; k += stride) { const x = A.P[k * 3], y = A.P[k * 3 + 1], z = A.P[k * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
      let nd = 1e9, nk = -1; for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) { const a = grid.get(key(cx + dx, cy + dy, cz + dz)); if (!a) continue;
        for (const q of a) { const ex = x - Bd.P[q * 3], ey = y - Bd.P[q * 3 + 1], ez = z - Bd.P[q * 3 + 2], d = ex * ex + ey * ey + ez * ez; if (d < nd) { nd = d; nk = q; } } }
      if (nk < 0) continue; const dep = -((x - Bd.P[nk * 3]) * Bd.N[nk * 3] + (y - Bd.P[nk * 3 + 1]) * Bd.N[nk * 3 + 1] + (z - Bd.P[nk * 3 + 2]) * Bd.N[nk * 3 + 2]);
      if (dep <= .01) continue; if (!_inside(Bd.meshes, x, y, z)) continue; const part = _part(A.B[k]) + '→' + _part(Bd.B[nk]); const r = best[part] || (best[part] = { a: name(L[i]), b: name(L[j]), part, depth: 0, n: 0 }); r.n++; if (dep > r.depth) { r.depth = dep; r.at = [x, y, z].map(v => Math.round(v * 1000) / 1000); r.bAt = [Bd.P[nk * 3], Bd.P[nk * 3 + 1], Bd.P[nk * 3 + 2]].map(v => Math.round(v * 1000) / 1000); r.bBone = Bd.B[nk]; r.aBone = A.B[k]; } }
    for (const r of Object.values(best)) { r.depth = Math.round(r.depth * 1000) / 10; out.push(r); }
  }
  return out.sort((p, q) => q.depth - p.depth);
}
if (typeof window !== 'undefined') window.contactReport = contactReport;
