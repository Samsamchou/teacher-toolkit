// 題庫列表：冊次 → 單元 → 題型／狀態篩選
import { h } from "../dom.js";
import { typeIcon } from "./icons.js";
import { TYPES, BOOKS, unitsOf, unitName, bookName } from "@shared/qtypes.js";

const STATE = { live: ["已發布", "good"], draft: ["草稿", "wait"], off: ["停用", "off"] };
/** 一行看懂這一題 */
export function lineOf(q) {
  if (q.type === "speak") return q.sentence;
  if (q.type === "spell") return `${q.word}（${q.tiles.join("・")}）`;
  if (q.type === "listen") return q.audio?.text ?? q.prompt;
  if (q.type === "drag" && q.mode === "order") return q.order;
  if (q.type === "drag" && q.mode === "match") return q.pairs.map((p) => p.text).join("、");
  return ["fill", "drag"].includes(q.type) ? q.text.replace(/\n/g, "　") : q.fullEn || q.prompt;
}
const thumbOf = (q) => q.image ?? (q.type === "listen" || q.type === "choice" ? q.options[q.answer]?.image : q.type === "drag" && q.mode === "match" ? q.pairs[0]?.image : null);

export function bankList({ list, st, onOpen, onNew, onState, onCopy }) {
  const box = h("div.bank-page"), n = (f) => list.filter(f).length;
  const chip = (on, label, fn, count) => h("button.chip", { type: "button", "aria-pressed": String(on), disabled: count === 0, onclick: fn }, label, count != null && h("span.num", {}, count));
  const row = (q) => {
    const pic = thumbOf(q);
    return h(`article.q-row.${q.status}`, {},
      h("div.thumb", {}, pic ? h("img", { src: pic.url, alt: "" }) : typeIcon(q.type)),
      h("div.q-what", {}, h("p.q-line", { lang: "en" }, lineOf(q)), h("p.q-meta", {}, h("span.tag.qt", {}, TYPES[q.type].zh), h("span", {}, `${bookName(q.book)} ${unitName(q.unit)}`), q.source && h("span", {}, q.source))),
      h("div.q-stat", {}, h(`span.tag.${STATE[q.status][1]}`, {}, STATE[q.status][0]), q.changed && h("span.tag.wait", { title: "學生看到的還是舊的內容" }, "有修改沒發布"), h("small.num", {}, q.answered ? `答過 ${q.answered} 次，答對 ${Math.round((q.right / q.answered) * 100)}%` : "還沒有人答過")),
      h("div.q-act", {}, h("button.btn.small", { type: "button", onclick: () => onOpen(q) }, "編輯"), h("button.btn.small", { type: "button", onclick: () => onCopy(q) }, "複製"), h("button.btn.small", { type: "button", onclick: () => onState(q) }, q.status === "off" ? "恢復" : "停用")));
  };
  function paint() {
    const here = list.filter((q) => q.book === st.book && (!st.unit || q.unit === st.unit));
    const shown = here.filter((q) => (!st.type || q.type === st.type) && (!st.state || q.status === st.state) && (!st.find || JSON.stringify(q).toLowerCase().includes(st.find.toLowerCase())));
    const pick = (patch) => () => { Object.assign(st, patch); paint(); };
    const find = h("input.field.find", { type: "search", placeholder: "找題目，例如 elephant", value: st.find ?? "", oninput: (e) => { st.find = e.target.value; paint(); const f = box.querySelector(".find"); f.focus(); f.setSelectionRange(99, 99); } });
    box.replaceChildren(
      h("div.b-head", {}, h("h2", {}, "題庫"), h("p", {}, `${bookName(st.book)} 共 ${n((q) => q.book === st.book)} 題，已發布 ${n((q) => q.book === st.book && q.status === "live")} 題`), find, h("button.btn.primary.big", { type: "button", onclick: onNew }, "＋ 出新題目")),
      h("div.b-filter", {},
        h("div.seg.books", { role: "radiogroup", "aria-label": "冊次" }, BOOKS.map(([b, name]) => h("button", { type: "button", role: "radio", "aria-checked": String(st.book === b), onclick: pick({ book: b, unit: "", type: "", state: "" }) }, name, h("span.num", {}, n((q) => q.book === b))))),
        h("div.chips", {}, chip(!st.unit, "全部單元", pick({ unit: "" })), unitsOf(st.book).map(([u, t]) => chip(st.unit === u, t, pick({ unit: u }), n((q) => q.book === st.book && q.unit === u)))),
        h("div.chips", {}, chip(!st.type, "全部題型", pick({ type: "" })), Object.entries(TYPES).map(([k, t]) => chip(st.type === k, t.zh, pick({ type: st.type === k ? "" : k }), here.filter((q) => q.type === k).length)),
          h("span.sep"), Object.entries(STATE).map(([k, [t]]) => chip(st.state === k, t, pick({ state: st.state === k ? "" : k }), here.filter((q) => q.status === k).length)))),
      shown.length ? h("div.q-list", {}, shown.map(row)) : h("div.empty", {}, h("p", {}, "這裡還沒有題目。"), h("button.btn.primary", { type: "button", onclick: onNew }, "出第一題")));
  }
  paint();
  return { el: box, paint };
}
