// 老師後台樣張：samples-teacher.html?tab=bank｜assign、&q=題目（直接打開編輯器）、&new=1
import { h } from "../teacher/dom.js";
import { editor, newQuestion } from "../teacher/bank/editor.js";
import { bankList } from "../teacher/bank/list.js";
import { assignView } from "../teacher/bank/assign.js";
import { Q, COUNTS, fakeRec } from "./data.js";

const p = new URLSearchParams(location.search), root = document.getElementById("app"), list = Object.values(Q);
// 35 題草稿有答案，放在不入庫的 samples-media；答過幾次是樣張用的假數字
const U4 = await fetch("/samples-media/u4/questions.json").then((r) => r.json()).catch(() => []);
if (U4.length) { list.splice(0, list.length, ...U4.map((x, i) => ({ ...newQuestion(x.type), ...x, status: "live", tried: true, answered: 24 + ((i * 7) % 19), right: Math.round((24 + ((i * 7) % 19)) * (0.58 + ((i * 11) % 37) / 100)) }))); }
const VOC = Object.fromEntries([["elephant", "大象"], ["monkey", "猴子"], ["tiger", "老虎"], ["turtle", "烏龜"], ["zebra", "斑馬"], ["koala", "無尾熊"], ["horse", "馬"], ["lion", "獅子"]]);
let tab = p.get("tab") ?? "bank", cur = p.get("new") ? newQuestion(p.get("new") === "1" ? "choice" : p.get("new"), { book: "HWG5", unit: "U4" }) : Q[p.get("q")] ?? null;
const st = { book: "HWG5", unit: "U4", type: p.get("type") ?? "", cat: p.get("cat") ?? "", by: p.get("by") ?? "cat", state: "" }, SHARE = { choice: 0.4, listen: 0.2, drag: 0.15, fill: 0.08, spell: 0.09, speak: 0.08 };
const keep = (q) => { if (!list.includes(q)) list.push(q); };
const api = { rec: fakeRec, vocab: async (w) => (VOC[w] ? { zh: VOC[w], image: { url: `/samples-media/u4/${w}.jpg`, alt: VOC[w] }, audio: { how: "file", text: w, url: `/samples-media/u4/${w}.mp3` } } : null), upload: async (f) => ({ url: URL.createObjectURL(f), alt: "" }), save: async (q) => keep(q), publish: async (q) => { q.status = "live"; keep(q); cur = null; render(); },
  speak: async () => { await new Promise((r) => setTimeout(r, 500)); return { url: "/samples-media/lion.mp3" }; } };
const count = (b, u, t, c) => { if (b === "HWG5" && u === "U4" && U4.length) return U4.filter((x) => (!t || x.type === t) && (!c || x.cat === c)).length; if (c) { const all = count(b, u, t), k = { word: 0.29, phonics: 0.17, pattern: 0.26, reading: 0.14, story: 0.14 }[c]; return Math.round(all * k); } const n = COUNTS[`${b}-${u}`] ?? 0; return t ? Math.round(SHARE[t] * n) : n; };

function render() {
  const go = (t) => () => { tab = t; cur = null; render(); };
  const side = () => h("nav.side", {}, h("h2", {}, "115 學年度的班級"), [["501", 26], ["502", 25], ["601", 27], ["602", 26]].map(([c, n], i) => h("button.cls", { type: "button", "aria-current": String(i === 0) }, h("b", {}, c), h("span", {}, `${n} 人`))));
  const view = tab === "assign" ? h("div.desk", {}, side(), h("main", {}, assignView({ cls: "501", now: { units: ["HWG5-U3", "HWG5-U4"], typesOff: ["speak"], cats: p.get("only") ? { "HWG5-U4": ["word"] } : {} }, count, onSave: () => {} }).el))
    : cur ? editor({ q: cur, api, onClose: go("bank") }).el
    : bankList({ list, st, onOpen: (q) => { cur = q; render(); }, onNew: () => { cur = newQuestion("choice", { book: st.book, unit: st.unit }); render(); },
      onCopy: (q) => { list.push({ ...structuredClone(q), status: "draft", tried: false, answered: 0 }); render(); }, onState: (q) => { q.status = q.status === "off" ? "draft" : "off"; render(); } }).el;
  root.replaceChildren(h("header.top", {}, h("h1", {}, "二水英語領地爭奪戰｜老師後台"),
    h("nav.tabs", {}, [["class", "班級"], ["assign", "指派任務"], ["bank", "題庫"]].map(([k, t]) => h("button", { type: "button", "aria-current": String(tab === k), onclick: go(k) }, t))),
    h("span.who", {}, "老師帳號"), h("button.btn.small", { type: "button" }, "登出")), view);
}
render();
