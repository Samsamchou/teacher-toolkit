// 答對、佔領、升級時蓋在地圖上的慶祝畫面：大字＋星星彩紙。
// 全部用 CSS 動畫（只動位置和透明度，不吃顯示卡以外的力氣），播完自己移除；不擋滑鼠也不擋鍵盤。
import { h } from "./ui.js";

const COLORS = ["#ffd23f", "#ff7aa2", "#7fd8ff", "#ffffff", "#9be564", "#ffa24a"];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // 不用 Math.random：畫面可重現

export function bits(n, kind) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5, d = 150 + rnd() * 260, star = i % 3 === 0;
    const style = kind === "fall"
      ? { left: `${rnd() * 100}%`, "--x": `${(rnd() - 0.5) * 160}px`, "--r": `${(rnd() - 0.5) * 1400}deg`, "--t": `${1.7 + rnd() * 1.2}s`, "--d": `${rnd() * 0.9}s`, "--c": COLORS[i % COLORS.length] }
      : { "--x": `${Math.cos(a) * d}px`, "--y": `${Math.sin(a) * d * 0.8 - 60}px`, "--r": `${(rnd() - 0.5) * 900}deg`, "--t": `${0.9 + rnd() * 0.5}s`, "--d": `${rnd() * 0.12}s`, "--c": COLORS[i % COLORS.length] };
    return h(`i.bit.${kind}${star ? ".star" : ""}`, { style });
  });
}

/**
 * kind：ok（答對，約 1.5 秒）｜cap（佔領，約 3 秒）｜up（升級，約 2 秒）｜miss（答錯，小字）
 * low＝慢電腦，彩紙減少。回傳「馬上收掉」的函式
 */
export function celebrate(box, kind, { title, sub = "", low = false } = {}) {
  clearCelebration(box);
  const quiet = calm(), ms = quiet ? (kind === "cap" ? 2000 : 1100) : { ok: 1500, cap: 3000, up: 2000, miss: 1500 }[kind]; // 減少動態：只顯示文字，時間也短一點
  const n = quiet || kind === "miss" ? 0 : { ok: low ? 10 : 26, cap: low ? 16 : 46, up: low ? 10 : 30 }[kind];
  const el = h(`div.cele.${kind}${quiet ? ".calm" : ""}`, { style: { "--ms": `${ms}ms` } },
    kind === "cap" && n ? bits(n, "fall") : null,
    h("div.cele-mid", {}, kind !== "cap" && n ? bits(n, "burst") : null,
      h("b.cele-title", {}, title), sub && h("span.cele-sub", {}, sub)));
  box.append(el);
  const timer = setTimeout(() => el.remove(), ms);
  el.stop = () => { clearTimeout(timer); el.remove(); };
  return el.stop;
}
export function clearCelebration(box) { for (const el of [...box.querySelectorAll(".cele")]) el.stop?.(); }
