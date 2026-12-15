// 題庫列表：冊次 → 單元 → 按學習內容或按題型分類（兩種可以一起篩）
import { h } from "../dom.js";
import { typeIcon } from "./icons.js";
import { TYPES, CATS, BOOKS, isLetters, unitsOf, unitName, bookName } from "@shared/qtypes.js";

const STATE = { live: ["已發布", "good"], draft: ["草稿", "wait"], off: ["停用", "off"] };
/** 一行看懂這一題 */
export function lineOf(q) {
  if (q.type === "speak") return q.sentence;
  if (isLetters(q)) return `${q.word}（字母卡多放 ${q.extra.join("・")}）`;
  if (q.type === "spell") return `${q.word}（${q.tiles.join("・")}）`;
  if (q.type === "listen") return q.audio?.text ?? q.prompt;
  if (q.type === "drag" && q.mode === "order") return q.order;
  if (q.type === "drag" && q.mode === "match") return q.pairs.map((p) => p.text).join("、");
  if (q.type === "drag" && q.mode === "label") return q.labels.map((l) => l.text).join("、");
  return ["fill", "drag"].includes(q.type) ? q.text.replace(/\n/g, "　") : q.fullEn || q.prompt;
}
const thumbOf = (q) => q.image ?? (q.type === "listen" || q.type === "choice" ? q.options[q.answer]?.image : q.type === "drag" && q.mode === "match" ? q.pairs[0]?.image : null);

/** papers()＝測驗題庫的畫面（第三種看法） */
export function bankList({ list, st, onOpen, onNew, onState, onCopy, papers = null, note = null }) {
  const box = h("div.bank-page"), n = (f) => list.filter(f).length;
  const chip = (on, label, fn, count) => h("button.chip", { type: "button", "aria-pressed": String(on), disabled: count === 0, onclick: fn }, label, count != null && h("span.num", {}, count));
  const row = (q) => {
    const pic = thumbOf(q);
    return h(`article.q-row.${q.status}`, {},
      h("div.thumb", {}, pic ? h("img", { src: pic.url, alt: "" }) : typeIcon(q.type)),
      h("div.q-what", {}, h("p.q-line", { lang: "en" }, lineOf(q)), h("p.q-meta", {}, h("span.tag.qt", {}, isLetters(q) ? "拼字 Spell the word" : TYPES[q.type].zh), CATS[q.cat] ? h("span.tag.ct", {}, CATS[q.cat].zh) : /^HWG/.test(q.book) && h("span.tag.wait", {}, "還沒分類"), !st.unit && h("span", {}, `${bookName(q.book)} ${unitName(q.unit)}`), q.source && h("span.src", { title: q.source }, q.source))),
      h("div.q-stat", {}, h(`span.tag.${STATE[q.status][1]}`, {}, STATE[q.status][0]), q.changed && h("span.tag.wait", { title: "學生看到的還是舊的內容" }, "有修改沒發布"), h("small.num", {}, q.answered ? `答過 ${q.answered} 次，答對 ${Math.round((q.right / q.answered) * 100)}%` : "還沒有人答過")),
      h("div.q-act", {}, h("button.btn.small", { type: "button", onclick: () => onOpen(q) }, "編輯"), h("button.btn.small", { type: "button", onclick: () => onCopy(q) }, "複製"), h("button.btn.small", { type: "button", onclick: () => onState(q) }, q.status === "off" ? "恢復" : "停用")));
  };
  // 一類一張卡：題數、全部學生合計的答對率
  const rate = (l) => { const a = l.reduce((s, q) => s + (q.answered || 0), 0); return a ? Math.round((l.reduce((s, q) => s + (q.right || 0), 0) / a) * 100) : null; };
  function group(now, name, hint, l, fn) {
    const r = rate(l);
    return h("button.grp", { type: "button", "aria-pressed": String(now), disabled: !l.length && !now, title: hint, onclick: fn }, h("b", {}, name), h("span.g-n", {}, h("b.num", {}, l.length), " 題"),
      h("span.g-rate", {}, r == null ? "還沒有人答過" : [h("i", { "aria-hidden": "true" }, h("i", { style: `width:${r}%` })), h("span.num", {}, `答對 ${r}%`)]));
  }
  function paint() {
    const here = list.filter((q) => q.book === st.book && (!st.unit || q.unit === st.unit));
    const shown = here.filter((q) => (!st.type || q.type === st.type) && (!st.cat || q.cat === st.cat) && (!st.state || q.status === st.state) && (!st.find || JSON.stringify(q).toLowerCase().includes(st.find.toLowerCase())));
    const by = st.by === "paper" && papers ? "paper" : st.by === "type" && "type" || (/^HWG/.test(st.book) ? "cat" : "type"), other = by === "cat" ? "type" : "cat";
    const pick = (patch) => () => { Object.assign(st, patch); paint(); };
    const find = h("input.field.find", { type: "search", placeholder: "找題目，例如 elephant", value: st.find ?? "", oninput: (e) => { st.find = e.target.value; paint(); const f = box.querySelector(".find"); f.focus(); f.setSelectionRange(99, 99); } });
    box.replaceChildren(
      h("div.b-head", {}, h("h2", {}, "題庫"), h("div.b-sub", {}, h("p", {}, `${bookName(st.book)} 共 ${n((q) => q.book === st.book)} 題，已發布 ${n((q) => q.book === st.book && q.status === "live")} 題`), note), find, h("button.btn.primary.big", { type: "button", onclick: onNew }, "＋ 出新題目")),
      h("div.b-filter", {},
        h("div.seg.books", { role: "radiogroup", "aria-label": "冊次" }, BOOKS.map(([b, name]) => h("button", { type: "button", role: "radio", "aria-checked": String(st.book === b), onclick: pick({ book: b, unit: "", type: "", cat: "", state: "" }) }, name, h("span.num", {}, n((q) => q.book === b))))),
        h("div.chips", {}, chip(!st.unit, "全部單元", pick({ unit: "" })), unitsOf(st.book).map(([u, t]) => chip(st.unit === u, t, pick({ unit: u }), n((q) => q.book === st.book && q.unit === u)))),
        h("div.g-head", {}, h("div.seg", { role: "radiogroup", "aria-label": "分類方式" }, [["cat", "按學習內容"], ["type", "按題型"], ...(papers ? [["paper", "測驗題庫"]] : [])].map(([k, t]) => h("button", { type: "button", role: "radio", "aria-checked": String(by === k), onclick: pick({ by: k }) }, t))), h("small", {}, by === "paper" ? "" : "答對率是全部學生合計；再點一次就取消")),
        by === "paper" ? papers() : h("div.grps", { "data-by": by }, Object.entries(by === "cat" ? CATS : TYPES).map(([k, t]) => group(st[by] === k, t.zh, t.hint, here.filter((q) => q[by] === k && (!st[other] || q[other] === st[other])), pick({ [by]: st[by] === k ? "" : k })))),
        by !== "paper" && h("div.chips", {}, chip(!st[other], by === "cat" ? "全部題型" : "全部學習內容", pick({ [other]: "" })), Object.entries(by === "cat" ? TYPES : CATS).map(([k, t]) => chip(st[other] === k, t.zh, pick({ [other]: st[other] === k ? "" : k }), here.filter((q) => q[other] === k && (!st[by] || q[by] === st[by])).length)),
          h("span.sep"), Object.entries(STATE).map(([k, [t]]) => chip(st.state === k, t, pick({ state: st.state === k ? "" : k }), here.filter((q) => q.status === k).length)))),
      by === "paper" ? "" : shown.length ? h("div.q-list", {}, h("p.q-count", {}, h("b", {}, [bookName(st.book), unitName(st.unit), CATS[st.cat]?.zh, TYPES[st.type]?.zh].filter(Boolean).join("　›　")), `　${shown.length} 題`), shown.map(row)) : h("div.empty", {}, h("p", {}, "這裡還沒有題目。"), h("button.btn.primary", { type: "button", onclick: onNew }, "出第一題")));
  }
  paint();
  return { el: box, paint };
}
