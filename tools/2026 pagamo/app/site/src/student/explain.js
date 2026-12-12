// 詳細解答（答題後的面板和錯題本共用）：正確的完整句子＋翻譯、每個選項或空格對不對、小訣竅、原本的解說
import { h } from "./ui.js";
import { SPEAK_PASS } from "../../../functions/shared/qtypes.js"; // 單元測試也會讀這個檔，所以不用 @shared 縮寫

const str = (v) => (typeof v === "string" ? v.trim() : "");
/** 後端回應缺欄位（舊紀錄、題庫還沒補齊）時補成畫得出來的樣子 */
export function normalizeExplain(res, shown = []) {
  const type = str(res.type) || "choice", pick = type === "choice" || type === "listen";
  const n = Number.isInteger(res.answerIndex) ? res.answerIndex : -1;
  const ok = Array.isArray(res.options) && res.options.length && res.options.every((o) => o && typeof o.text === "string");
  const one = (o, why) => { const v = { text: typeof o === "string" ? o : str(o?.text), why }; if (o?.image) v.image = o.image; return v; };
  const options = !pick ? [] : ok ? res.options.map((o) => one(o, o.why == null ? null : String(o.why))) : (shown ?? []).map((o, i) => one(o, i === n ? null : ""));
  let right = options.findIndex((o) => o.why === null);
  if (right < 0 || (n >= 0 && n < options.length && options[n].why === null)) right = n;
  const out = { fullEn: str(res.fullEn) || options[right]?.text || str(res.answerText), fullZh: str(res.fullZh), tipZh: str(res.tipZh), explainZh: str(res.explainZh), explainEn: str(res.explainEn), options, right, type, answerText: str(res.answerText) || options[right]?.text || "" };
  if (Array.isArray(res.slots)) out.slots = res.slots.filter((s) => s && typeof s.need === "string");
  for (const k of ["mode", "score", "heard", "model"]) if (res[k] != null) out[k] = res[k];
  return out;
}

const words = (s) => str(s).split(/\s+/).filter(Boolean), bare = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
/** 兩句話對照：a 的每個字在 b 裡有沒有照順序出現 */
export function matchWords(a, b) {
  const x = words(a), y = words(b).map(bare), L = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = bare(x[i]) === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; for (let i = 0, j = 0; i < x.length; i++) { while (j < y.length && bare(x[i]) !== y[j] && L[i][j + 1] === L[i][j]) j++; const ok = j < y.length && bare(x[i]) === y[j]; out.push([x[i], ok]); if (ok) j++; }
  return out;
}
/** 口說的分數和 AI 聽到的句子 */
export function scoreView(x, sentence) {
  const heard = matchWords(x.heard, sentence), miss = matchWords(sentence, x.heard).filter(([, ok]) => !ok).map(([w]) => w.replace(/[.?!,]+$/, "")), ok = x.score >= SPEAK_PASS;
  return [h("div.score", { role: "img", "aria-label": `${x.score} 分，${SPEAK_PASS} 分通過` }, h("span", {}, h("span.big.num", {}, x.score), h("span.of", {}, " 分")), h(`span.meter${ok ? "" : ".low"}`, {}, h("i", { style: { width: `${x.score}%` } }))),
    h("div", {}, h("p.muted", {}, "AI 聽到你唸的："), h("p.heard", { lang: "en" }, heard.map(([w, good]) => [h(`span.${good ? "ok" : "no"}`, {}, w), " "]))),
    miss.length > 0 && h("p.again-words", {}, "這幾個字再唸清楚一點：", h("b", { lang: "en" }, miss.join("、")))];
}

/** x＝normalizeExplain 的結果；pick＝學生選的（沒有就傳 -1） */
export function explainView(x, pick = -1) {
  const row = (o, i) => {
    const right = i === x.right, mine = i === pick;
    return h(`li${right ? ".right" : ""}${mine ? ".mine" : ""}`, {},
      h("span.mark", { "aria-hidden": "true" }, right ? "✔" : "✗"),
      o.image && h("img.w-pic", { src: o.image.url, alt: o.image.alt ?? "" }),
      o.text && h("b.w-opt", { lang: "en" }, o.text),
      h("span.w-why", {}, right ? (mine ? "正確答案，你答對了！" : "正確答案") : o.why || "這個不對。"),
      mine && !right && h("em.w-mine", {}, "你選的"));
  };
  const wrong = (x.slots ?? []).map((s, i) => [s, i]).filter(([s]) => s.ok === false && x.mode !== "order" && x.type !== "spell");
  return [
    h("div.full", {}, h("span.tag", {}, x.type === "spell" ? "正確的拼法" : "正確的句子"), h("p.full-en", { lang: "en" }, x.fullEn), x.fullZh && h("p.full-zh", {}, x.fullZh)),
    x.options.length > 0 && h("ul.why", { "aria-label": "每個選項對不對" }, x.options.map(row)),
    wrong.length > 0 && h("ul.why.gaps", { "aria-label": "答錯的地方" }, wrong.map(([s, i]) => h("li", {}, h("span.mark", { "aria-hidden": "true" }, "✗"), `第 ${i + 1} 格：`, h("s", { lang: "en" }, s.got || "沒有寫"), " → ", h("b.w-opt", { lang: "en" }, s.need)))),
    x.tipZh && h("p.tipbox", {}, h("b", {}, "小訣竅"), h("span", {}, x.tipZh)),
    (x.explainZh || x.explainEn) && h("div.more", {}, x.explainZh && h("p.zh", {}, x.explainZh), x.explainEn && h("p.enx", { lang: "en" }, x.explainEn)),
  ];
}
