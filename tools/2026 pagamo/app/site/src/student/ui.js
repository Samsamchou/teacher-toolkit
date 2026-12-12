// 小工具：建立元素、提示訊息、時間文字
import { seatColor, seatTextColor } from "../map/colors.js";

// h("button.btn.primary", {onclick}, "文字", 子元素…)；文字一律用 textContent，不吃 HTML
export function h(sel, props = {}, ...kids) {
  const [tag, ...cls] = sel.split(".");
  const el = document.createElement(tag || "div");
  if (cls.length) el.className = cls.join(" ");
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k in el && !k.includes("-") && k !== "list") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(3).filter((x) => x != null && x !== false));
  return el;
}

export function toast(text, { kind = "", ms = 4500, action, label } = {}) {
  const box = document.getElementById("toasts");
  while (box.children.length >= 3) box.firstChild.remove();
  const t = h(`div.toast${kind ? "." + kind : ""}`, {}, h("span", {}, text),
    action && h("button.btn.small", { type: "button", onclick: () => { t.remove(); action(); } }, label));
  box.append(t);
  setTimeout(() => t.remove(), ms);
  return t;
}

export const colorOf = seatColor;
// 座號牌：顏色＋數字，不只靠顏色分辨
export function seatBadge(seat, cls = "") {
  return h(`span.seat${cls ? "." + cls : ""}`, { style: { background: seatColor(seat), color: seatTextColor(seat) } }, `${seat}號`);
}

// Firestore Timestamp／毫秒都可以
export const toMs = (v) => (v == null ? null : typeof v === "number" ? v : v.toMillis?.() ?? (v.seconds != null ? v.seconds * 1000 : Number(v) || null));
const W = "日一二三四五六";
export function whenText(v) {
  const ms = toMs(v);
  if (!ms) return "";
  const d = new Date(ms), n = d.getHours();
  const part = n < 6 ? "凌晨" : n < 12 ? "上午" : n === 12 ? "中午" : n < 18 ? "下午" : "晚上";
  return `${d.getMonth() + 1}月${d.getDate()}日（${W[d.getDay()]}）${part} ${n % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
}
export const clockText = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
// 全形數字字母 → 半形
export const halfWidth = (s) => s.normalize("NFKC");

// 中文輸入法開著時提醒（學號、密碼都是英文數字）
export function imeGuard(input, hint) {
  input.addEventListener("compositionstart", () => { hint.hidden = false; });
  input.addEventListener("keydown", (e) => { if (!e.isComposing && e.key !== "Process" && e.key.length === 1) hint.hidden = true; });
}
export const imeHint = () => h("p.note.warn.hint", { hidden: true }, "現在是中文輸入法，按一下 Shift 鍵換成英文。");
