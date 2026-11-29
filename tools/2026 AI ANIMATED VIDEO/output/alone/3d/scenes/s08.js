// s08 — 尾奏（全曲 155.5–163.25 s；本地秒 t＝全曲秒 − 155.5）沒有歌詞
//   鏡頭從小鎮上空一直升高：六個地點＋很多普通人家的屋頂上都有一顆光點，全部連成一張亮亮的網，輕輕地閃。
//   157.3 大字 You are not alone → 158.3 你並不孤單 → 最後慢慢暗下來。
import { THREE, V, C, prog, ease, easeOut, lerp, clamp, hash, makePost, camAt, W, H } from '../engine/world.js';
import { town, lightNet, PLACES } from './sets.js';

const S0 = 155.5, DUR = 7.75;

export async function setup({ renderer }) {
  const T = new THREE.Scene(); T.background = C('#0d1330'); T.fog = new THREE.Fog('#0d1330', 90, 300);
  const tw = town(T); const cam = new THREE.PerspectiveCamera(44, 16 / 9, .1, 900);
  tw.hemi.intensity = 1.5; tw.moonL.intensity = 1.8;
  const net = lightNet(T, { size: 6.5, width: .13 });
  // 節點：六個地點＋普通人家（從 town() 蓋好的房子裡挑）/ nodes: the six places plus ordinary houses picked from the town
  const nodes = []; const special = new Set(Object.values(tw.houses));
  for (const [id, p] of Object.entries(PLACES)) nodes.push({ id, p: p.clone().add(V(0, id === 'school' ? 11 : 6.2, 0)), col: id === 'kai' ? '#9fd0ff' : id === 'angela' ? '#ffb070' : '#ffe08a', t0: 0 });
  let n = 0; tw.group.children.forEach((o, i) => { if (!o.userData.wins || special.has(o)) return; const d = Math.hypot(o.position.x, o.position.z + 6); if (d > 70 || hash(i * 3.7 + 1) < .62) return;
    if (nodes.some(q => Math.hypot(q.p.x - o.position.x, q.p.z - o.position.z) < 9)) return;
    nodes.push({ id: 'h' + (n++), p: o.position.clone().add(V(0, 6.2, 0)), col: ['#ffe08a', '#ffd0a0', '#bfe0ff', '#ffe08a'][n % 4], t0: 155.6 + d / 70 * 2.0 }); });
  nodes.forEach(q => net.point(q.id, q.p, q.col));
  // 線：六個地點互相連；每個節點再連到最近的 3 個 / lines: the six places to each other, then each node to its 3 nearest
  const ON = {}, GROW = {}, done = new Set();
  const link = (a, b) => { const key = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id; if (a === b || done.has(key)) return; done.add(key); net.line(a.id, b.id, .1); const t0 = Math.max(a.t0, b.t0); GROW[a.id + '-' + b.id] = t0 === 0 ? [0, .1] : [t0 + .1, t0 + .9]; };
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (!(i === 4 && j === 5)) link(nodes[i], nodes[j]);
  nodes.forEach(a => { nodes.filter(b => b !== a).sort((b, c) => a.p.distanceTo(b.p) - a.p.distanceTo(c.p)).slice(0, 3).forEach(b => link(a, b)); });
  nodes.forEach(q => ON[q.id] = q.t0 === 0 ? 0 : q.t0);

  const post = makePost(renderer, T, cam); const keys = [];
  function frame(t, st) {
    keys.length = 0;
    // 光點跟著拍子輕輕地閃（約每 0.5 秒一拍）/ dots pulse gently on the beat
    const bp = Math.exp(-4 * (((st - 50.675) / 0.6186) % 1));   // 11/29 主程式：照原曲大鼓拍點閃（原本是每 0.5 秒估的）
    nodes.forEach((q, i) => { net.pts[q.id].base = 6.5 * (1 + .16 * bp * (.7 + .3 * hash(i))) * (1 + .25 * prog(st, 155.5, 162)); });
    net.update(st, ON, GROW, { pulse: 1 });
    const look = camAt(cam, [[155.5, [6, 24, 40], [0, 6, -4], 44, 'cut'], [162.2, [0, 78, 92], [0, 2, -8], 44], [163.25, [0, 82, 96], [0, 2, -8], 44]], st);
    post.set({ scene: T, camera: cam, sat: 1, tint: '#ffffff', vig: .4, t: st, focus: cam.position.distanceTo(look), aperture: .0002, maxblur: .002, bloom: .95 + .1 * bp, threshold: .5, radius: .6,
      fade: clamp((st - 161.5) / 1.6), fadeCol: '#05060f' });
    post.render();
  }
  // 片尾字（Comic Relief）/ the end text
  function overlay(c, t, st) {
    const out = 1 - clamp((st - 162.3) / .9), k1 = clamp((st - 157.3) / .7), k2 = clamp((st - 158.3) / .7); if (k1 <= 0 || out <= 0) return;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const s = .86 + .14 * easeOut(k1) + .012 * Math.sin(st * Math.PI * 2);
    c.globalAlpha = k1 * out; c.translate(W / 2, 430); c.scale(s, s); c.font = '800 168px "Comic Relief",sans-serif';
    c.shadowColor = 'rgba(255,200,90,.9)'; c.shadowBlur = 46; c.lineWidth = 22; c.strokeStyle = 'rgba(16,20,50,.82)'; c.strokeText('You are not alone', 0, 0);
    c.shadowBlur = 0; c.shadowColor = 'transparent'; c.fillStyle = '#fff6da'; c.fillText('You are not alone', 0, 0); c.restore();
    if (k2 > 0) { c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.globalAlpha = k2 * out; c.translate(W / 2, 606 + 16 * (1 - easeOut(k2)));
      c.font = '700 96px "Microsoft JhengHei","Segoe UI",sans-serif'; c.lineWidth = 16; c.strokeStyle = 'rgba(16,20,50,.82)'; c.strokeText('你並不孤單', 0, 0); c.fillStyle = '#ffe08a'; c.fillText('你並不孤單', 0, 0); c.restore(); }
  }
  return { dur: DUR, songStart: S0, frame, keys, overlay };
}
