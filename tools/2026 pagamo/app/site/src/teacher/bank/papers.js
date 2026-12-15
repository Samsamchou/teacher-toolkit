// 線上小考的老師畫面：測驗題庫（考卷清單、看題目、試考）、派考設定、成績報表（可以匯出 Excel 用的 CSV）
import { untilRow } from "./until.js";
import { h } from "../dom.js";
import { lineOf } from "./list.js";
/** 考卷裡的選擇題要看題幹（「中文說明：\n題目」的第二行以後），不是正確答案的句子 */
const stemLine = (q) => (q.type === "choice" && /\n/.test(q.prompt ?? "") ? q.prompt.split("\n").slice(1).join("　") : lineOf(q));
import { TYPES, isLetters } from "@shared/qtypes.js";
import { ITEMS } from "@shared/items.js";

const PART = { listen: "聽力", read: "讀寫" };
const COINS = [10, 20, 50, 100];
const num = (n) => (n == null ? "–" : Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ""));
export const rewardText = (r) => !r ? "不給獎勵" : r.kind === "envelope" ? `紅包 ${r.coins} 柚子幣 ×${r.qty}` : `${r.item === "random" ? "隨機道具" : ITEMS[r.item]?.zh ?? "道具"} ×${r.qty}`;
const kindOf = (q) => (isLetters(q) ? "拼字 Spell the word" : q.type === "drag" ? { blank: "拖放填空", order: "拖放排序", match: "句子配圖", label: "圖上標籤" }[q.mode] : TYPES[q.type]?.zh ?? q.type);

/** 測驗題庫：每份考卷一張卡；「看題目」展開每一大題 */
export function papersView({ papers, onTry }) {
  const open = new Set();
  const box = h("div.papers");
  function paperCard(p) {
    const shown = open.has(p.id);
    return h("article.card.paper", {},
      h("div.p-head", {}, h("div", {}, h("h3", {}, p.title), h("p.muted.num", {}, `${p.book} Unit ${p.unit.slice(1)}・${p.count} 題・${p.minutes} 分鐘・滿分 ${p.max.total}（聽力 ${p.max.listen}、讀寫 ${p.max.read}）`)),
        h("div.p-act", {}, h("button.btn", { type: "button", "aria-expanded": String(shown), onclick: () => { shown ? open.delete(p.id) : open.add(p.id); paint(); } }, shown ? "收起題目" : "看題目"),
          h("button.btn.primary", { type: "button", onclick: (e) => onTry(p, e.currentTarget) }, "試考（不記分）"))),
      h("p.p-cls", {}, p.classes.length ? ["派考：", p.classes.map((c) => h(`span.tag.${c.on ? "good" : "off"}`, {}, `${c.cls} 班 ${c.on ? "開放中" : "已關閉"}`))] : h("span.muted", {}, "還沒有派給任何班級。到「指派任務」選班級就可以派考。")),
      h("table.p-secs", {}, h("thead", {}, h("tr", {}, ["", "大題", "題型", "題數", "每題", "小計"].map((t) => h("th", {}, t)))),
        h("tbody", {}, p.sections.map((s) => h("tr", {}, h("td", {}, h("span.tag", {}, PART[s.part])), h("td", {}, h("b", {}, `${s.no}、${s.title}`), h("br"), h("small.muted", {}, s.zh)),
          h("td", {}, kindOf(s.items[0] ?? {}), s.partial && h("small.muted", {}, "（每格分開給分）")), h("td.num", {}, s.items.length), h("td.num", {}, num(s.each)), h("td.num", {}, num(s.each * s.items.length)))))),
      shown && h("div.p-items", {}, p.sections.map((s) => h("section", {}, h("h4", {}, `${PART[s.part]} ${s.no}、${s.title}`),
        h("ol", {}, s.items.map((q) => h("li", {}, h("span", { lang: "en" }, stemLine(q)), q.audio?.text && h("small.muted", { lang: "en" }, `　🔊 ${q.audio.text}`), h("small.ans", {}, `　答案：${answerOf(q)}`))))))));
  }
  function paint() {
    box.replaceChildren(h("p.muted", {}, "小考的題目也在題庫裡（HWG5 Unit 4），地圖上一樣抽得到。改題目請到「按學習內容」或「按題型」找到那一題編輯。"),
      ...papers.map(paperCard), h("article.card.paper.soon", {}, h("h3", {}, "HWG5 U04 線上小考 B"), h("p.muted", {}, "預留：出好題目、老師審過以後放在這裡。")));
  }
  paint();
  return { el: box };
}
function answerOf(q) {
  if (q.type === "choice" || q.type === "listen") return q.options[q.answer]?.text ?? "";
  if (q.type === "drag" && q.mode === "order") return q.order.replace(/ \/ /g, " ");
  if (q.type === "drag" && q.mode === "match") return q.pairs.map((p, i) => `${i + 1}. ${p.text}`).join("　");
  if (q.type === "drag" && q.mode === "label") return q.labels.map((l, i) => `${i + 1}. ${l.text}`).join("　");
  if (q.type === "spell") return q.word;
  return (q.text.match(/\[([^\]]+)\]/g) ?? []).map((x) => x.slice(1, -1)).join("、");
}

/** 指派任務裡的「線上小考」：每份考卷一行，開關、時間、次數、獎勵 */
export function testAssignView({ cls, papers, onSave, onReport }) {
  const box = h("section.card.t-assign");
  const rows = papers.map((p) => {
    const now = p.classes.find((c) => c.cls === cls);
    return { p, v: { on: now?.on ?? false, minutes: now?.minutes ?? p.minutes, maxTries: now?.maxTries ?? 0, reward: now?.reward ?? { kind: "envelope", coins: 20, qty: 1 }, until: now?.until ?? null }, saved: !!now, savedUntil: now?.until ?? null, was: JSON.stringify(now ? { on: now.on, minutes: now.minutes, maxTries: now.maxTries, reward: now.reward, until: now.until ?? null } : null) };
  });
  const seg = (label, list, cur, set) => h("div.seg.small", { role: "radiogroup", "aria-label": label }, list.map(([v, t]) => h("button", { type: "button", role: "radio", "aria-checked": String(cur === v), onclick: () => { set(v); paint(); } }, t)));
  function row(r) {
    const { p, v } = r, rw = v.reward, dirty = JSON.stringify(v) !== r.was;
    return h("div.ta-row", {},
      h("div.ta-title", {}, h("b", {}, p.title), h("small.muted.num", {}, `${p.count} 題・滿分 ${p.max.total}`)),
      h("label.ta-sw", {}, h("button.kind", { type: "button", role: "switch", "aria-checked": String(v.on), onclick: () => { v.on = !v.on; paint(); } }, h("i", { "aria-hidden": "true" }), v.on ? "開放中" : "關閉")),
      h("div.ta-set", {},
        h("label", {}, "時間 ", h("select.field.small", { onchange: (e) => { v.minutes = Number(e.target.value); paint(); } }, [20, 30, 35, 40, 45, 50, 60].map((m) => h("option", { value: m, selected: m === v.minutes }, `${m} 分鐘`)))),
        h("label", {}, "可以考 ", h("select.field.small", { onchange: (e) => { v.maxTries = Number(e.target.value); paint(); } }, [[0, "不限次數"], [1, "1 次"], [2, "2 次"], [3, "3 次"], [5, "5 次"]].map(([n, t]) => h("option", { value: n, selected: n === v.maxTries }, t)))),
        h("div.ta-gift", {}, h("span", {}, "第一次交卷送："),
          seg("獎勵", [["none", "不給"], ["envelope", "紅包"], ["item", "道具"]], rw ? rw.kind : "none", (k) => { v.reward = k === "none" ? null : k === "envelope" ? { kind: k, coins: 20, qty: rw?.qty ?? 1 } : { kind: k, item: "random", qty: rw?.qty ?? 1 }; }),
          rw?.kind === "envelope" && seg("紅包面額", COINS.map((c) => [c, `${c} 幣`]), rw.coins, (c) => { rw.coins = c; }),
          rw?.kind === "item" && h("select.field.small", { "aria-label": "道具", onchange: (e) => { rw.item = e.target.value; paint(); } }, h("option", { value: "random", selected: rw.item === "random" }, "隨機（照抽獎機率）"), Object.entries(ITEMS).map(([id, it]) => h("option", { value: id, selected: rw.item === id }, `${it.zh}：${it.effect}`))),
          rw && seg("數量", [1, 2, 3, 4, 5].map((n) => [n, `×${n}`]), rw.qty, (n) => { rw.qty = n; })),
        untilRow({ until: v.until, saved: r.saved ? r.savedUntil : undefined, name: p.title, set: (t) => { v.until = t; paint(); }, extend: (t, btn) => onSave(p, { ...JSON.parse(r.was), until: t }, btn) })),
      h("div.ta-act", {}, h("button.btn.primary", { type: "button", disabled: !dirty, onclick: (e) => onSave(p, v, e.currentTarget) }, dirty ? (r.saved ? "儲存" : "派考") : "已經儲存"),
        r.saved && h("button.btn", { type: "button", onclick: (e) => onReport(p, e.currentTarget) }, "看成績")));
  }
  function paint() {
    box.replaceChildren(h("div.head", {}, h("h2", {}, `${cls} 班｜線上小考`), h("p.muted", {}, "開放以後學生的地圖右下角會出現「小考」。不扣能量、不佔地；可以重考，成績算最高分；獎勵只在第一次交卷發一次。")),
      ...rows.map(row));
  }
  paint();
  return { el: box };
}

/** 成績報表：座號（不放姓名）、次數、最高分、聽力、讀寫；每題答對率；可以匯出 CSV（Excel 打得開） */
export function reportView(rep, { onBack }) {
  const rate = (i) => (i.n ? Math.round((i.right / i.n) * 100) : null);
  const hard = [...rep.items].filter((i) => i.n).sort((a, b) => rate(a) - rate(b)).slice(0, 5);
  const when = (ms) => (ms ? new Date(ms).toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : "");
  function csv() {
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [[`${rep.title}`, `${rep.cls} 班`], [], ["班級", "座號", "考試次數", "最高分", "聽力", "讀寫", "第一次分數", "最後一次分數", "最高分時間"].map(q),
      ...rep.rows.map((r) => [rep.cls, r.seat, r.tries, r.best ?? "", r.listen ?? "", r.read ?? "", r.first ?? "", r.last ?? "", when(r.bestAt)].map(q)),
      [], ["題號", "大題", "答對人數", "作答人數", "答對率"].map(q), ...rep.items.map((i) => [i.no, i.title, i.right, i.n, i.n ? `${rate(i)}%` : ""].map(q))];
    const blob = new Blob(["﻿" + lines.map((l) => l.join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = h("a", { href: URL.createObjectURL(blob), download: `${rep.title}_${rep.cls}班成績.csv` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return { el: h("section.card.report", {},
    h("div.head.row", {}, h("div", {}, h("h2", {}, `${rep.cls} 班｜${rep.title} 成績`), h("p.muted.num", {}, `${rep.taken} 人考過，平均（最高分）${num(rep.avg)} 分；滿分 ${rep.max.total}（聽力 ${rep.max.listen}、讀寫 ${rep.max.read}）`)),
      h("div.end", {}, h("button.btn.primary", { type: "button", onclick: csv }, "匯出 Excel（CSV）"), h("button.btn", { type: "button", onclick: onBack }, "回到派考"))),
    h("div.scroll", {}, h("table.seats.rep", {}, h("thead", {}, h("tr", {}, ["座號", "考試次數", "最高分", "聽力", "讀寫", "第一次", "最後一次", "最高分時間"].map((t) => h("th", {}, t)))),
      h("tbody", {}, rep.rows.map((r) => h(`tr${r.tries ? "" : ".none"}`, {}, h("td.num", {}, `${r.seat} 號`), h("td.num", {}, r.tries || (r.writing ? "作答中" : "還沒考")), h("td.num", {}, h("b", {}, num(r.best))), h("td.num", {}, num(r.listen)), h("td.num", {}, num(r.read)), h("td.num", {}, num(r.first)), h("td.num", {}, num(r.last)), h("td.num", {}, when(r.bestAt))))))),
    hard.length > 0 && h("div.rep-hard", {}, h("h3", {}, "最多人答錯的 5 題"), h("ol", {}, hard.map((i) => h("li", {}, h("b", {}, i.no), ` ${i.title}：答對 ${rate(i)}%（${i.right}／${i.n} 人）`)))),
    h("details.rep-all", {}, h("summary", {}, "每一題的答對率"), h("div.rep-grid", {}, rep.items.map((i) => h("span", { title: i.title }, h("b", {}, i.no), h("i", { style: `--p:${rate(i) ?? 0}%` }), h("small.num", {}, i.n ? `${rate(i)}%` : "–")))))) };
}
