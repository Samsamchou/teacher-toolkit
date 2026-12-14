// 音效與背景音樂：全部用 Web Audio API 現場合成，沒有任何音檔，也不下載任何東西。
// 做法：第一次按滑鼠或鍵盤後，先把每個音效和整首音樂「算好」存成聲音緩衝，之後播放只是放緩衝，
// 遊戲進行中不會一直建立新的振盪器。旋律是為這個遊戲新寫的，沒有用到任何現成的曲子。
const KEY = "land-sound";
export const MODES = ["all", "sfx", "mute"];
export const MODE_TEXT = { all: "全開", sfx: "只留效果音", mute: "靜音" };
const MASTER = 0.5, MUSIC = 0.34, DUCK = 0.3, SFX_BUS = 0.9; // 音量都偏小：全班 30 台一起響也不吵
const SR_SFX = 32000, SR_MUSIC = 24000, EIGHTH = 6240 / SR_MUSIC; // 一個八分音符剛好 6240 個取樣點，接回開頭才不會有縫

/* ---------- 合成小工具（真的喇叭和離線算圖共用） ---------- */
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => 440 * 2 ** ((SEMI[n[0]] + (n[1] === "#" ? 1 : 0) + (Number(n.at(-1)) - 4) * 12 - 9) / 12);
function tone(ac, out, { f, to, t, d, type = "sine", g = 0.4, a = 0.006, hold = 0 }) {
  const o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a);
  if (hold) v.gain.setValueAtTime(g, t + a + hold);
  v.gain.exponentialRampToValueAtTime(0.001, t + d); v.gain.linearRampToValueAtTime(0, t + d + 0.012);
  o.connect(v).connect(out); o.start(t); o.stop(t + d + 0.02);
}
function noiseBuffer(ac) { // 固定的亂數：每次算出來的聲音都一樣
  const b = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.5), ac.sampleRate), d = b.getChannelData(0); let s = 22222;
  for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
  return b;
}
function hiss(ac, out, buf, { t, d, g, f = 6000, q = 0.8, kind = "highpass" }) {
  const s = ac.createBufferSource(), flt = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = buf; s.loop = true; flt.type = kind; flt.frequency.value = f; flt.Q.value = q;
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(flt).connect(v).connect(out); s.start(t, (t * 0.37) % 0.3); s.stop(t + d + 0.01);
}
const lowpass = (ac, out, f) => { const x = ac.createBiquadFilter(); x.type = "lowpass"; x.frequency.value = f; x.Q.value = 0.4; x.connect(out); return x; };

/* ---------- 音效 ---------- */
// len＝長度（秒），peak＝算好後調到的最大音量，make(ac, out, t0)
export const SFX = {
  // 選答案：很輕的「答」
  tick: { len: 0.12, peak: 0.3, make(ac, out, t) { tone(ac, out, { f: 1180, to: 900, t, d: 0.055, type: "triangle", g: 0.5, a: 0.002 }); } },
  // 答對：往上的三個鈴聲
  correct: { len: 0.95, peak: 0.5, make(ac, out, t) {
    ["E5", "G5", "C6"].forEach((n, i) => { const at = t + i * 0.09, d = i === 2 ? 0.6 : 0.3;
      tone(ac, out, { f: hz(n), t: at, d, type: "triangle", g: 0.42 }); tone(ac, out, { f: hz(n) * 2, t: at, d: d * 0.7, g: 0.12 }); });
  } },
  // 答錯：柔柔的兩個往下的音，不刺耳
  wrong: { len: 0.75, peak: 0.36, make(ac, out, t) {
    tone(ac, out, { f: hz("G4"), to: hz("G4") * 0.985, t, d: 0.24, g: 0.42, a: 0.02 });
    tone(ac, out, { f: hz("E4"), to: hz("E4") * 0.97, t: t + 0.18, d: 0.46, g: 0.4, a: 0.02 });
    tone(ac, out, { f: hz("E3"), t: t + 0.18, d: 0.4, type: "triangle", g: 0.1, a: 0.03 });
  } },
  // 佔領：小號角＋亮晶晶
  capture: { len: 1.6, peak: 0.55, make(ac, out, t) {
    const horn = lowpass(ac, out, 2600);
    [["C5", 0, 0.13], ["E5", 0.12, 0.13], ["G5", 0.24, 0.13], ["C6", 0.36, 0.75]].forEach(([n, at, d]) => {
      tone(ac, horn, { f: hz(n), t: t + at, d, type: "square", g: 0.26, hold: d * 0.5 }); tone(ac, out, { f: hz(n), t: t + at, d, type: "triangle", g: 0.3, hold: d * 0.5 }); });
    for (const n of ["E5", "G5"]) tone(ac, out, { f: hz(n), t: t + 0.36, d: 0.75, type: "triangle", g: 0.16, hold: 0.3 });
    tone(ac, out, { f: 150, to: 50, t, d: 0.16, g: 0.5 }); tone(ac, out, { f: 150, to: 50, t: t + 0.36, d: 0.2, g: 0.55 });
    ["C7", "E7", "G7", "C8", "G7"].forEach((n, i) => tone(ac, out, { f: hz(n), t: t + 0.52 + i * 0.1, d: 0.3, g: 0.09 }));
    const nb = noiseBuffer(ac); hiss(ac, out, nb, { t: t + 0.36, d: 0.5, g: 0.08, f: 7000 });
  } },
  // 我的地被佔走：輕輕的叮咚，提醒但不嚇人
  lost: { len: 0.95, peak: 0.36, make(ac, out, t) {
    [["A5", 0, 0.34], ["F5", 0.24, 0.6]].forEach(([n, at, d]) => { tone(ac, out, { f: hz(n), t: t + at, d, type: "triangle", g: 0.4, a: 0.01 }); tone(ac, out, { f: hz(n) / 2, t: t + at, d, g: 0.14, a: 0.02 }); });
  } },
  // 升級：一路往上跑的音階
  levelup: { len: 1.25, peak: 0.5, make(ac, out, t) {
    ["C5", "E5", "G5", "C6", "E6", "G6"].forEach((n, i) => tone(ac, out, { f: hz(n), t: t + i * 0.065, d: 0.16, type: "triangle", g: 0.34 }));
    for (const [n, g] of [["C6", 0.3], ["E6", 0.2], ["G6", 0.2], ["C7", 0.1]]) tone(ac, out, { f: hz(n), t: t + 0.4, d: 0.75, type: "triangle", g, hold: 0.15 });
  } },
  /* 怪獸小遊戲：8 種攻擊各一個短音，加上會心一擊 */
  atk_bubble: { len: 0.3, peak: 0.34, make(ac, out, t) { tone(ac, out, { f: 420, to: 1250, t, d: 0.13, g: 0.45, a: 0.004 }); tone(ac, out, { f: 900, to: 1900, t: t + 0.1, d: 0.1, g: 0.3, a: 0.003 }); } },
  atk_beam: { len: 0.32, peak: 0.36, make(ac, out, t) { tone(ac, out, { f: 2100, to: 520, t, d: 0.24, type: "sawtooth", g: 0.2, a: 0.002 }); tone(ac, out, { f: 1050, to: 260, t, d: 0.24, type: "triangle", g: 0.3 }); } },
  atk_baseball: { len: 0.22, peak: 0.4, make(ac, out, t) { tone(ac, out, { f: 760, to: 300, t, d: 0.07, type: "triangle", g: 0.55, a: 0.001 }); hiss(ac, out, noiseBuffer(ac), { t, d: 0.05, g: 0.2, f: 2500 }); } },
  atk_basketball: { len: 0.36, peak: 0.4, make(ac, out, t) { tone(ac, out, { f: 190, to: 95, t, d: 0.13, g: 0.6, a: 0.002 }); tone(ac, out, { f: 170, to: 90, t: t + 0.17, d: 0.1, g: 0.4, a: 0.002 }); } },
  atk_star: { len: 0.4, peak: 0.32, make(ac, out, t) { ["E6", "B6", "E7"].forEach((n, i) => tone(ac, out, { f: hz(n), t: t + i * 0.05, d: 0.2, g: 0.32, a: 0.003 })); } },
  atk_water: { len: 0.34, peak: 0.34, make(ac, out, t) { hiss(ac, out, noiseBuffer(ac), { t, d: 0.26, g: 0.3, f: 1800, kind: "bandpass", q: 1.2 }); tone(ac, out, { f: 620, to: 240, t, d: 0.2, g: 0.3 }); } },
  atk_fire: { len: 0.36, peak: 0.36, make(ac, out, t) { hiss(ac, out, noiseBuffer(ac), { t, d: 0.3, g: 0.34, f: 700, kind: "lowpass" }); tone(ac, out, { f: 150, to: 320, t, d: 0.26, type: "sawtooth", g: 0.16 }); } },
  atk_wind: { len: 0.42, peak: 0.3, make(ac, out, t) { hiss(ac, out, noiseBuffer(ac), { t, d: 0.36, g: 0.32, f: 1100, kind: "bandpass", q: 2.5 }); tone(ac, out, { f: 480, to: 980, t, d: 0.3, g: 0.12, a: 0.05 }); } },
  crit: { len: 0.6, peak: 0.5, make(ac, out, t) { ["C6", "G6", "C7"].forEach((n, i) => { tone(ac, out, { f: hz(n), t: t + i * 0.045, d: 0.42, type: "triangle", g: 0.36 }); tone(ac, out, { f: hz(n) * 2, t: t + i * 0.045, d: 0.3, g: 0.1 }); }); tone(ac, out, { f: 160, to: 55, t, d: 0.18, g: 0.5 }); } },
  /* 道具用的聲音 */
  // 星星飛進計數器
  star: { len: 0.45, peak: 0.34, make(ac, out, t) { tone(ac, out, { f: hz("B6"), t, d: 0.12, g: 0.4, a: 0.003 }); tone(ac, out, { f: hz("E7"), t: t + 0.07, d: 0.34, g: 0.4, a: 0.003 }); } },
  // 水車轉過一格：木頭的「叩」
  spin: { len: 0.1, peak: 0.28, make(ac, out, t) { tone(ac, out, { f: 520, to: 330, t, d: 0.05, type: "triangle", g: 0.5, a: 0.001 }); hiss(ac, out, noiseBuffer(ac), { t, d: 0.03, g: 0.14, f: 1500, q: 1, kind: "bandpass" }); } },
  // 打開寶箱：木頭蓋子「嘰」一聲，再加亮晶晶
  chest: { len: 0.95, peak: 0.45, make(ac, out, t) {
    const wood = lowpass(ac, out, 1500); tone(ac, wood, { f: 130, to: 270, t, d: 0.26, type: "sawtooth", g: 0.2, a: 0.03 }); tone(ac, out, { f: 120, to: 60, t: t + 0.24, d: 0.14, g: 0.5, a: 0.002 });
    ["G6", "B6", "D7", "G7"].forEach((n, i) => tone(ac, out, { f: hz(n), t: t + 0.3 + i * 0.06, d: 0.32, g: 0.16 }));
  } },
  // 獎品：常見（兩個音）、少見（四個音）、稀有（小樂隊）
  prize: { len: 0.6, peak: 0.44, make(ac, out, t) { [["G5", 0, 0.16], ["C6", 0.1, 0.42]].forEach(([n, at, d]) => { tone(ac, out, { f: hz(n), t: t + at, d, type: "triangle", g: 0.4 }); tone(ac, out, { f: hz(n) * 2, t: t + at, d: d * 0.7, g: 0.1 }); }); } },
  prize2: { len: 1, peak: 0.48, make(ac, out, t) { ["D5", "G5", "B5", "D6"].forEach((n, i) => { tone(ac, out, { f: hz(n), t: t + i * 0.08, d: i === 3 ? 0.65 : 0.22, type: "triangle", g: 0.36 }); tone(ac, out, { f: hz(n) * 2, t: t + i * 0.08, d: 0.2, g: 0.1 }); }); tone(ac, out, { f: hz("B5"), t: t + 0.24, d: 0.55, type: "triangle", g: 0.16 }); } },
  prize3: { len: 2, peak: 0.54, make(ac, out, t) {
    const horn = lowpass(ac, out, 2800);
    [["G4", 0, 0.14], ["C5", 0.12, 0.14], ["E5", 0.24, 0.14], ["G5", 0.36, 0.3], ["E5", 0.62, 0.12], ["G5", 0.74, 1]].forEach(([n, at, d]) => { tone(ac, horn, { f: hz(n), t: t + at, d, type: "square", g: 0.24, hold: d * 0.5 }); tone(ac, out, { f: hz(n) * 2, t: t + at, d, type: "triangle", g: 0.24, hold: d * 0.4 }); });
    for (const n of ["C5", "E5", "C6"]) tone(ac, out, { f: hz(n), t: t + 0.74, d: 1, type: "triangle", g: 0.16, hold: 0.4 });
    tone(ac, out, { f: 150, to: 50, t: t + 0.36, d: 0.18, g: 0.45 }); tone(ac, out, { f: 150, to: 50, t: t + 0.74, d: 0.22, g: 0.5 });
    ["C7", "E7", "G7", "C8", "G7", "E7", "G7"].forEach((n, i) => tone(ac, out, { f: hz(n), t: t + 0.85 + i * 0.09, d: 0.28, g: 0.08 }));
  } },
  // 柚子幣叮叮噹噹
  coins: { len: 0.95, peak: 0.4, make(ac, out, t) { ["E7", "B6", "G7", "E7", "C7", "G7"].forEach((n, i) => { tone(ac, out, { f: hz(n), t: t + i * 0.075, d: 0.2, type: "triangle", g: 0.28, a: 0.002 }); tone(ac, out, { f: hz(n) * 2.76, t: t + i * 0.075, d: 0.09, g: 0.09, a: 0.001 }); }); } },
  // 使用道具：往上滑的水聲＋一聲鈴
  use: { len: 0.75, peak: 0.42, make(ac, out, t) { tone(ac, out, { f: 420, to: 1250, t, d: 0.2, g: 0.3, a: 0.02 }); hiss(ac, out, noiseBuffer(ac), { t, d: 0.22, g: 0.1, f: 2600, q: 0.8, kind: "bandpass" }); tone(ac, out, { f: hz("A5"), t: t + 0.16, d: 0.5, type: "triangle", g: 0.34 }); tone(ac, out, { f: hz("E6"), t: t + 0.16, d: 0.42, g: 0.16 }); } },
};
function normalize(buf, peak) {
  const d = buf.getChannelData(0); let m = 0;
  for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > m) m = a; }
  if (m > 0) { const k = peak / m; for (let i = 0; i < d.length; i++) d[i] *= k; }
  return buf;
}
async function renderSfx(name) {
  const s = SFX[name], oc = new OfflineAudioContext(1, Math.ceil(s.len * SR_SFX), SR_SFX);
  s.make(oc, oc.destination, 0.004);
  return normalize(await oc.startRendering(), s.peak);
}

/* ---------- 背景音樂：48 小節（A 16＋B 16＋A 的變奏 16），C 大調，約 100 秒一輪 ---------- */
// 每小節 8 格（八分音符）：音名＝彈這個音，-＝延長，.＝休息
const A1 = ["E5 - G5 E5 C5 - D5 E5", "D5 - B4 D5 G4 - . .", "C5 - E5 C5 A4 - B4 C5", "A4 - C5 A4 F4 - . .",
  "E5 - G5 E5 C5 - D5 E5", "D5 - G5 - B4 - D5 -", "C5 A4 C5 F5 D5 B4 D5 G5", "E5 - C5 - C5 - . ."];
const A2 = ["G5 - E5 G5 C6 - G5 -", "B5 - G5 D5 G5 - . .", "A5 - E5 A5 C6 - A5 -", "A5 - F5 C5 F5 - . .",
  "G5 E5 C5 E5 G5 - E5 -", "D5 B4 G4 B4 D5 - G5 -", "A5 - F5 A5 G5 - B5 -", "C6 - - - . . G4 ."];
const B = ["A4 - C5 E5 - C5 A4 -", "F4 A4 C5 F5 - C5 A4 -", "G4 C5 E5 G5 - E5 C5 -", "D5 - B4 - G4 - . .",
  "A4 - C5 E5 - C5 E5 A5", "A5 - F5 - C5 - F5 -", "F5 - D5 F5 A5 - F5 D5", "G5 - - - B4 D5 G5 .",
  "A5 - A5 G5 F5 - C5 -", "B5 - B5 A5 G5 - D5 -", "G5 - E5 - B4 - E5 G5", "A5 - - E5 C5 - A4 -",
  "F5 - A5 - C6 - A5 -", "G5 - B5 - D6 - B5 -", "C6 - G5 E5 C5 - E5 G5", "C6 - . . C5 - . ."];
const CH_A = ["C", "G", "Am", "F", "C", "G", "F/G", "C"];
const CH_B = ["Am", "F", "C", "G", "Am", "F", "Dm", "G", "F", "G", "Em", "Am", "F", "G", "C", "C"];
const CHORD = { C: ["C3", "C", "E", "G"], G: ["G2", "G", "B", "D"], Am: ["A2", "A", "C", "E"], F: ["F2", "F", "A", "C"], Dm: ["D3", "D", "F", "A"], Em: ["E3", "E", "G", "B"] };
export const MUSIC_BARS = 48, MUSIC_SECONDS = MUSIC_BARS * 8 * EIGHTH;

// 一次只排「第 only 小節」：整首一起排的話，離線算圖要顧幾千個還沒輪到的音，會慢到二十幾秒
function scheduleMusic(ac, out, only) {
  const t0 = only * 8 * EIGHTH, t1 = t0 + 8 * EIGHTH, mine = (t) => t >= t0 - 1e-6 && t < t1 - 1e-6;
  const lead = ac.createGain(), soft = ac.createGain(), arp = ac.createGain(), bass = ac.createGain(), drum = ac.createGain();
  lead.gain.value = 0.17; soft.gain.value = 0.3; arp.gain.value = 0.06; bass.gain.value = 0.3; drum.gain.value = 1;
  lead.connect(lowpass(ac, out, 3000)); soft.connect(out); arp.connect(lowpass(ac, out, 2200)); bass.connect(out); drum.connect(out);
  const nb = noiseBuffer(ac), at = (bar, step) => (bar * 8 + step) * EIGHTH;
  const note = (bus, type, f, t, steps, g = 1) => { // 每個音都在下一格之前收尾，不會跨到下一小節
    if (!mine(t)) return; t -= t0;
    const o = ac.createOscillator(), v = ac.createGain(), end = t + steps * EIGHTH * 0.92;
    o.type = type; o.frequency.value = f;
    const rel = Math.min(0.035, (end - t) * 0.3), hold = Math.min(t + 0.12, end - rel);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(g * 0.6, hold);
    v.gain.setValueAtTime(g * 0.6, end - rel); v.gain.linearRampToValueAtTime(0, end);
    o.connect(v).connect(bus); o.start(t); o.stop(end + 0.005);
  };
  const melody = (bars, first, bus, type, up = 0, g = 1) => bars.forEach((line, b) => {
    const cell = line.split(" ");
    for (let i = 0; i < 8; i++) {
      if (cell[i] === "." || cell[i] === "-") continue;
      let n = 1; while (i + n < 8 && cell[i + n] === "-") n++;
      note(bus, type, hz(cell[i]) * 2 ** up, at(first + b, i), n, g);
    }
  });
  const halves = (name) => (name.includes("/") ? name.split("/") : [name, name]);
  const kick = (t, g = 0.5) => mine(t) && tone(ac, drum, { f: 140, to: 46, t: t - t0, d: 0.15, g, a: 0.003 });
  const hat = (t, g = 0.035) => mine(t) && hiss(ac, drum, nb, { t: t - t0, d: 0.04, g, f: 7500 });
  const snare = (t, g = 0.09) => { if (!mine(t)) return; t -= t0; hiss(ac, drum, nb, { t, d: 0.11, g, f: 1900, q: 0.7, kind: "bandpass" }); tone(ac, drum, { f: 190, to: 150, t, d: 0.08, type: "triangle", g: g * 0.8, a: 0.002 }); };
  const backing = (chords, first, style) => chords.forEach((name, b) => halves(name).forEach((c, h) => {
    const [root, ...tones] = CHORD[c], bar = first + b, s = h * 4, r = hz(root), up = tones.map((n, i) => hz(n + (i && SEMI[n] < SEMI[tones[0]] ? 5 : 4)));
    if (style === "calm") note(bass, "triangle", r, at(bar, s), 3.4);
    else { note(bass, "triangle", r, at(bar, s), 1.5); note(bass, "triangle", r * 2, at(bar, s + 2), 0.9); if (style === "full") note(bass, "triangle", r * 1.5, at(bar, s + 3), 0.8, 0.7); }
    if (style === "full") for (let i = 0; i < 8; i++) note(arp, "square", up[[0, 1, 2, 1][i % 4]] * (i > 3 ? 2 : 1), at(bar, s) + i * EIGHTH / 2, 0.5);
    else if (style !== "plain") for (let i = 0; i < 4; i++) note(arp, "square", up[[0, 2, 1, 2][i]], at(bar, s + i), 0.8, style === "calm" ? 0.8 : 1);
    kick(at(bar, s), style === "calm" ? 0.36 : 0.5);
    if (style !== "plain" && style !== "calm") snare(at(bar, s + 2));
    for (let i = 0; i < 4; i++) if (style !== "calm" || i % 2) hat(at(bar, s + i), i % 2 ? 0.04 : 0.022);
  }));
  melody(A1, 0, lead, "square"); backing(CH_A, 0, "plain");
  melody(A2, 8, lead, "square"); backing(CH_A, 8, "beat");
  melody(B, 16, soft, "triangle"); backing(CH_B.slice(0, 8), 16, "calm"); backing(CH_B.slice(8), 24, "beat");
  melody(A1, 32, lead, "square"); melody(A1, 32, soft, "sine", 1, 0.3); backing(CH_A, 32, "full");
  melody(A2, 40, lead, "square"); melody(A2, 40, soft, "sine", -1, 0.7); backing(CH_A, 40, "full");
  for (let i = 4; i < 8; i++) snare(at(47, i), 0.06 + (i - 4) * 0.012); // 最後一小節的小鼓，帶回開頭
}
async function renderMusic() {
  const bar = 8 * 6240, all = new Float32Array(MUSIC_BARS * bar);
  for (let b = 0; b < MUSIC_BARS; b++) {
    const oc = new OfflineAudioContext(1, bar, SR_MUSIC);
    scheduleMusic(oc, oc.destination, b);
    all.set((await oc.startRendering()).getChannelData(0), b * bar);
  }
  const buf = new AudioBuffer({ length: all.length, sampleRate: SR_MUSIC, numberOfChannels: 1 });
  buf.copyToChannel(all, 0);
  return normalize(buf, 0.7);
}

/* ---------- 輸出：音樂、音效 → 總音量 → 壓縮器 → 柔和限幅（6 個聲音同時響也不會破音） ---------- */
const LIMIT = new Float32Array(1025);
for (let i = 0; i < LIMIT.length; i++) { const x = i / 512 - 1, a = Math.abs(x); LIMIT[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.3 * Math.tanh((a - 0.6) / 0.3)); }
function buildOutput(ac) {
  const sfx = ac.createGain(), music = ac.createGain(), master = ac.createGain(), comp = ac.createDynamicsCompressor(), clip = ac.createWaveShaper();
  sfx.gain.value = SFX_BUS; music.gain.value = MUSIC; master.gain.value = MASTER;
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 12; comp.attack.value = 0.003; comp.release.value = 0.18;
  clip.curve = LIMIT;
  sfx.connect(master); music.connect(master); master.connect(comp).connect(clip).connect(ac.destination);
  return { sfx, music };
}

/* ---------- 播放 ---------- */
const S = { ac: null, out: null, mode: "all", buf: {}, song: null, src: null, ducked: false, dead: false, loading: null, started: 0, wantMusic: true };
try { const m = localStorage.getItem(KEY); if (MODES.includes(m)) S.mode = m; } catch { /* 沒有儲存空間：用預設 */ }
const log = (globalThis.__sfxLog ??= []); // 給自動測試看：播過哪些音效
const quiet = () => {}, listeners = new Set();

function unlock() {
  if (S.dead || navigator.userActivation?.hasBeenActive === false) return;
  try {
    if (!S.ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC || !globalThis.OfflineAudioContext) { S.dead = true; return; }
      S.ac = new AC({ latencyHint: "interactive" }); S.out = buildOutput(S.ac); S.ac.onstatechange = syncMusic;
      S.loading = Promise.all(Object.keys(SFX).map(async (n) => { S.buf[n] = await renderSfx(n); }))
        .then(() => renderMusic()).then((b) => { S.song = b; syncMusic(); }).catch(() => { /* 算不出來就沒有聲音，遊戲照常 */ });
    }
    if (S.ac.state === "suspended" && !document.hidden) S.ac.resume().then(syncMusic, quiet);
  } catch { S.dead = true; S.ac = null; } // 沒有喇叭、音效裝置壞掉：安靜地繼續玩
}
function syncMusic() {
  const ac = S.ac; if (!ac || S.dead) return;
  const want = S.mode === "all" && S.wantMusic && !!S.song && ac.state === "running";
  try {
    if (want && !S.src) {
      const src = ac.createBufferSource(); src.buffer = S.song; src.loop = true; src.connect(S.out.music);
      S.out.music.gain.cancelScheduledValues(ac.currentTime); S.out.music.gain.setValueAtTime(0.0001, ac.currentTime);
      S.out.music.gain.setTargetAtTime(MUSIC * level(), ac.currentTime, 0.4); src.start(); S.src = src;
    } else if (!want && S.src && (S.mode !== "all" || !S.wantMusic)) {
      const src = S.src; S.src = null; S.out.music.gain.cancelScheduledValues(ac.currentTime); S.out.music.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      src.stop(ac.currentTime + 0.4);
    }
  } catch { /* 略過 */ }
}
/** 播一個音效：名稱見上面的 SFX */
export function play(name) {
  if (S.mode === "mute" || !SFX[name]) return;
  log.push(name); if (log.length > 200) log.shift();
  const ac = S.ac, buf = S.buf[name];
  if (!ac || S.dead || !buf || document.hidden) return;
  try {
    if (ac.state !== "running") { ac.resume().catch(quiet); return; }
    const src = ac.createBufferSource(); src.buffer = buf; src.connect(S.out.sfx); src.start(); S.started++;
  } catch { /* 略過 */ }
}
/** 出題面板打開時把音樂壓小聲 */
/** 出題時把配樂壓小：true＝壓到 30%；"quiet"＝聽力、有錄音的題目，配樂降到沒有聲音（音樂不停，關掉題目再慢慢回來） */
export function duck(on) {
  S.ducked = on === "quiet" ? "quiet" : !!on;
  try { if (S.ac && S.src) S.out.music.gain.setTargetAtTime(MUSIC * level(), S.ac.currentTime, 0.25); } catch { /* 略過 */ }
}
/** 要不要放背景音樂（還要音量設定是「全開」才會真的播） */
const level = () => (S.ducked === "quiet" ? 0.0001 : S.ducked ? DUCK : 1);
export function music(on) { S.wantMusic = !!on; syncMusic(); }
export const getMode = () => S.mode;
export function setMode(m) {
  if (!MODES.includes(m)) return;
  S.mode = m;
  try { localStorage.setItem(KEY, m); } catch { /* 略過 */ }
  unlock(); syncMusic(); listeners.forEach((f) => f(m));
}
export const nextMode = () => { setMode(MODES[(MODES.indexOf(S.mode) + 1) % MODES.length]); if (S.mode !== "mute") play("tick"); return S.mode; };
export const onMode = (f) => { listeners.add(f); return () => listeners.delete(f); };
/** 給自動測試看現在的狀態 */
export const soundState = () => ({ mode: S.mode, ctx: S.ac?.state ?? "none", music: !!S.src, ducked: S.ducked, ready: !!S.song, started: S.started, dead: S.dead });

let installed = false;
export function initSound() {
  if (installed) return; installed = true;
  globalThis.__sound = soundState;
  for (const ev of ["pointerup", "click", "keydown"]) addEventListener(ev, unlock, { capture: true, passive: true });
  // 切到別的分頁：整個停下來，回來再繼續
  document.addEventListener("visibilitychange", () => {
    const ac = S.ac; if (!ac || S.dead) return;
    try { if (document.hidden) ac.suspend().catch(quiet); else ac.resume().then(syncMusic, quiet); } catch { /* 略過 */ }
  });
}

/** 離線算一段聲音（走同一條輸出線路），給測試存成 WAV 檢查音量：kind＝music｜sfx｜stress → {sampleRate, data: Float32Array} */
export async function renderOffline(kind, seconds = 60, sampleRate = 44100) {
  const names = Object.keys(SFX), len = kind === "sfx" ? names.length + 1 : kind === "stress" ? 6 : seconds;
  const oc = new OfflineAudioContext(1, Math.round(len * sampleRate), sampleRate), out = buildOutput(oc);
  const put = (buf, bus, t, loop = false) => { const s = oc.createBufferSource(); s.buffer = buf; s.loop = loop; s.connect(bus); s.start(t); };
  if (kind !== "sfx") put(await renderMusic(), out.music, 0, true);
  if (kind === "sfx") for (const [i, n] of names.entries()) put(await renderSfx(n), out.sfx, 0.5 + i);
  if (kind === "stress") { const b = await Promise.all(["capture", "levelup", "correct", "capture", "lost", "levelup"].map(renderSfx)); for (const t of [1, 3]) b.forEach((x) => put(x, out.sfx, t)); }
  return { sampleRate, data: (await oc.startRendering()).getChannelData(0) };
}
