// 老師後台樣張：samples-teacher.html?tab=bank｜assign、&q=題目（直接打開編輯器）、&new=1
import { h } from "../teacher/dom.js";
import { editor, newQuestion } from "../teacher/bank/editor.js";
import { bankList } from "../teacher/bank/list.js";
import { assignView } from "../teacher/bank/assign.js";
import { Q, COUNTS, fakeRec } from "./data.js";

const p = new URLSearchParams(location.search), root = document.getElementById("app"), list = Object.values(Q);
let tab = p.get("tab") ?? "bank", cur = p.get("new") ? newQuestion("choice", { book: "HWG5", unit: "U4" }) : Q[p.get("q")] ?? null;
const st = { book: "HWG5", unit: "U4", type: "", state: "" }, SHARE = { choice: 0.4, listen: 0.2, drag: 0.15, fill: 0.08, spell: 0.09, speak: 0.08 };
const keep = (q) => { if (!list.includes(q)) list.push(q); };
const api = { rec: fakeRec, upload: async (f) => ({ url: URL.createObjectURL(f), alt: "" }), save: async (q) => keep(q), publish: async (q) => { q.status = "live"; keep(q); cur = null; render(); },
  speak: async () => { await new Promise((r) => setTimeout(r, 500)); return { url: "/samples-media/lion.mp3" }; } };
const count = (b, u, t) => { const n = COUNTS[`${b}-${u}`] ?? 0; return t ? Math.round(SHARE[t] * n) : n; };

function render() {
  const go = (t) => () => { tab = t; cur = null; render(); };
  const side = () => h("nav.side", {}, h("h2", {}, "115 學年度的班級"), [["501", 26], ["502", 25], ["601", 27], ["602", 26]].map(([c, n], i) => h("button.cls", { type: "button", "aria-current": String(i === 0) }, h("b", {}, c), h("span", {}, `${n} 人`))));
  const view = tab === "assign" ? h("div.desk", {}, side(), h("main", {}, assignView({ cls: "501", now: { units: ["HWG5-U3", "HWG5-U4"], typesOff: ["speak"] }, count, onSave: () => {} }).el))
    : cur ? editor({ q: cur, api, onClose: go("bank") }).el
    : bankList({ list, st, onOpen: (q) => { cur = q; render(); }, onNew: () => { cur = newQuestion("choice", { book: st.book, unit: st.unit }); render(); },
      onCopy: (q) => { list.push({ ...structuredClone(q), status: "draft", tried: false, answered: 0 }); render(); }, onState: (q) => { q.status = q.status === "off" ? "draft" : "off"; render(); } }).el;
  root.replaceChildren(h("header.top", {}, h("h1", {}, "二水英語領地爭奪戰｜老師後台"),
    h("nav.tabs", {}, [["class", "班級"], ["assign", "指派任務"], ["bank", "題庫"]].map(([k, t]) => h("button", { type: "button", "aria-current": String(tab === k), onclick: go(k) }, t))),
    h("span.who", {}, "老師帳號"), h("button.btn.small", { type: "button" }, "登出")), view);
}
render();
