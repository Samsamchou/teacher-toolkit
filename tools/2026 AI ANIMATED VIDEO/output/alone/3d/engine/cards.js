// cards.js — 〈Alone〉詞義圖卡（引擎從 Birds 複製；PROG 在 cards-alone.js）：右上角的「拍立得回憶照片」（老師 11/05 RDQ）
// Polaroid meaning cards in the top-right corner. Codex illustrations (C) or code-drawn animations (P),
// each photo = left half literal picture + right half everyday metaphor. Everything is a function of time.
// 用法：drawCards(ctx, st)；需要全域 SONG（song-data.js）與 CARDS（cards-data.js）。
import { PROG } from './cards-alone.js';
const IMG = {};
export async function preloadCards() {
  const codes = [...new Set(CARDS.filter(c => c.how === 'C').map(c => c.code))];
  await Promise.all(codes.map(code => new Promise(res => { const im = new Image(); im.onload = () => { IMG[code] = im; res(); }; im.onerror = () => res(); im.src = '../cards/' + code + '.png'; })));
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const easeOut = k => 1 - Math.pow(1 - k, 3);
const backOut = k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

// 每張圖卡的出現時間：句首 +0.1 秒進場；若下一張緊接著來，就和下一張的進場重疊 0.32 秒（無縫接力）
// Card windows: in at line start + .1 s; when the next card follows closely, stay until it has dropped in.
function windows() {
  if (windows.cache) return windows.cache;
  const w = CARDS.map(c => { const cue = SONG.cues[c.n - 1]; return { card: c, t0: cue[0] + .1, end: cue[1] - .05 }; });
  w.forEach((x, i) => { const nx = w[i + 1]; x.t1 = nx && nx.t0 - x.end < .6 ? nx.t0 + .32 : x.end; });
  return (windows.cache = w);
}
const stateOf = (x, st) => ({ card: x.card, k: (st - x.t0) / (x.t1 - x.t0), tIn: st - x.t0, tOut: x.t1 - st, dur: x.t1 - x.t0 });
export function cardStates(st) { return windows().filter(x => st >= x.t0 && st < x.t1).map(x => stateOf(x, st)); }
export function cardState(st) { const a = cardStates(st); return a.length ? a[a.length - 1] : null; }
// 鏡頭平移（以鏡頭為單位）：這個鏡頭 [a, b] 期間只要有圖卡，就整個鏡頭固定讓位 1，否則 0
// Shot-based shift: 1 for the whole shot if any card shows during it — constant inside a shot, changes only at cuts.
// 小卡（tiny）不讓位；左上角的卡（pos 'tl'）讓位方向相反 / tiny cards don't shift; top-left cards shift the other way
export const cardShift = card => card.size === 'tiny' ? 0 : card.pos === 'tl' ? -1 : 1;
export function shotShift(a, b) { const x = windows().find(x => x.t0 < b && x.t1 > a && cardShift(x.card) !== 0); return x ? cardShift(x.card) : 0; }
export function featherPulse(st) { const s = cardState(st); if (!s) return 0; return Math.max(0, 1 - s.tIn / .7) * Math.sin(Math.min(1, s.tIn / .12) * Math.PI / 2); }

export function drawCards(c, st, opt = {}) { for (const s of cardStates(st)) drawOne(c, s, opt); }   // 先畫滑出的、再畫落下的
function drawOne(c, s, { gray = 0 } = {}) {
  const { card } = s; const W = card.size === 'tiny' ? 384 : card.big ? 768 : 576, PH = W * .62, M = W * .045, BOT = W * .14;   // 40% 或 30% 畫面寬
  const H = PH + M + BOT;
  const inK = clamp(s.tIn / .38), outK = clamp(1 - s.tOut / .32);
  const x0 = card.pos === 'tl' ? 40 : 1920 - 40 - W, y0 = 36;
  c.save();
  c.translate(x0 + W / 2 + outK * (card.pos === 'tl' ? -900 : 900), y0 + H / 2 - (1 - easeOut(inK)) * 260);
  c.rotate((-4 + (card.repeat ? 3 : 0)) * Math.PI / 180 + (1 - inK) * .12);
  const sc = .7 + .3 * backOut(inK); c.scale(sc, sc); c.globalAlpha = Math.min(1, inK * 2.2) * (1 - outK * .6);
  // 拍立得白框＋陰影 / polaroid frame
  c.shadowColor = 'rgba(30,20,10,.45)'; c.shadowBlur = 26; c.shadowOffsetY = 10;
  c.fillStyle = '#fbf8f1'; c.fillRect(-W / 2, -H / 2, W, H); c.shadowColor = 'transparent';
  // 一小片膠帶 / a strip of tape
  c.save(); c.translate(0, -H / 2 + 4); c.rotate(.04); c.fillStyle = 'rgba(232,214,170,.82)'; c.fillRect(-60, -16, 120, 30); c.restore();
  // 照片區 / photo area
  const px = -W / 2 + M, py = -H / 2 + M, pw = W - 2 * M, ph = PH;
  c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); c.translate(px, py);
  if (card.how === 'C' && IMG[card.code]) { const im = IMG[card.code], r = Math.max(pw / im.width, ph / im.height); c.drawImage(im, (pw - im.width * r) / 2, (ph - im.height * r) / 2, im.width * r, im.height * r); }
  else { c.fillStyle = '#f6efe0'; c.fillRect(0, 0, pw, ph); (PROG[card.code] || PROG.none)(c, pw, ph, s.tIn, s.k, card); }
  if (gray > 0) { c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(128,128,128,${gray})`; c.fillRect(0, 0, pw, ph); c.globalCompositeOperation = 'source-over'; }
  // 照片的光澤 / a soft gloss
  const g = c.createLinearGradient(0, 0, pw, ph); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, pw, ph);
  c.restore();
  c.strokeStyle = 'rgba(80,60,40,.18)'; c.lineWidth = 2; c.strokeRect(px, py, pw, ph);
  // 白邊手寫中文關鍵詞 / handwritten label on the white strip
  c.fillStyle = '#3d3036'; c.font = `700 ${Math.round(BOT * .5)}px "DFKai-SB","BiauKai","KaiTi",serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(card.label, 0, H / 2 - BOT / 2 - 2);
  c.restore();
}

