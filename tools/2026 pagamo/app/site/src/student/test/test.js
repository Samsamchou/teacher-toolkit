// 線上小考（測驗模式）：試卷畫面、倒數、自動存檔、交卷、成績與詳解。學生端和老師試考共用。
// 試卷＝後端 testStart 的回傳：{ runId, title, endsAt, max, sections: [{ id, part, no, title, zh, each, partial, questions }], answers }
import { untilText } from "@shared/until.js";
import { call } from "../../common/api.js";
import { serverNow } from "../../common/clock.js";
import { h, toast, clockText } from "../ui.js";
import { answerView, picture, player } from "../answer/answer.js";
import { normalizeExplain, explainView } from "../explain.js";
import { ITEMS } from "@shared/items.js";

const PART = { listen: "聽力", read: "讀寫" };
const SAVE_MS = 20000;
const num = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ""));
const pts = (n) => (Number.isInteger(n) ? String(n) : (Math.round(n * 100) / 100).toString());
export const rewardText = (r) => !r ? "" : r.kind === "envelope" ? `紅包 ${r.coins} 柚子幣${r.qty > 1 ? ` ×${r.qty}` : ""}` : `${r.item === "random" ? "隨機道具" : ITEMS[r.item]?.zh ?? "道具"}${r.qty > 1 ? ` ×${r.qty}` : ""}`;
const gotText = (g) => !g ? "" : g.kind === "envelope" ? `紅包 ${g.coins} 柚子幣` : g.items.map((x) => (x.overflow ? `${ITEMS[x.id].zh}（背包滿了，換成 10 柚子幣）` : ITEMS[x.id].zh)).join("、");

/** 題目說明：第一行是中文說明（和大題說明一樣就不重複），其餘是英文題幹 */
function stemOf(q, sec) {
  const lines = String(q.prompt ?? "").split("\n").filter((l) => l.trim());
  if (lines[0]?.replace(/[：:]$/, "") === sec.zh) lines.shift();
  return lines.length ? h("div.t-stem", { lang: "en" }, lines.map((l) => h("p", {}, l))) : null;
}
/** 一題作答區的答案：沒作答＝null */
function valueOf(v, q) {
  if (q.type === "choice" || q.type === "listen") { const p = v.value(); return p >= 0 ? p : null; }
  if (q.type === "fill") { const s = v.value(); return s.some(Boolean) ? s : null; }
  const p = v.value(); return p.some((i) => i >= 0) ? p : null;
}
/** 把存好的答案放回作答區（重新整理、換電腦之後） */
function restore(v, q, a) {
  if (a == null) return;
  if (q.type === "choice" || q.type === "listen") { v.opts?.[a]?.click(); return; }
  if (q.type === "fill") { v.set(a); return; }
  v.put?.(a);
}

/**
 * 寫試卷。paper＝testStart 的回傳；onDone(成績)＝交卷完成；onError(e)＝網路以外的錯誤
 * 回傳 { el, stop() }
 */
export function testView(paper, { onDone, onError = () => {}, sound = () => {}, note = "" }) {
  const list = paper.sections.flatMap((s) => s.questions.map((q) => ({ q, s })));
  list.forEach((x, i) => { x.n = i + 1; });
  const answers = { ...paper.answers }, dirty = new Set(), views = new Map();
  let cur = -1, timer = 0, saver = 0, sending = false, done = false, warned = false, saving = null, restoring = false;
  const nav = h("nav.t-nav", { "aria-label": "題號" }), clock = h("b.t-clock.num", { role: "timer" }), saved = h("span.t-saved", { "aria-live": "polite" });
  const body = h("div.t-body"), head = h("header.t-sec"), prev = h("button.btn.big", { type: "button", onclick: () => go(cur - 1) }, "← 上一題"), next = h("button.btn.big.primary", { type: "button", onclick: () => go(cur + 1) }, "下一題 →");
  const finish = h("button.btn.danger.big.t-hand", { type: "button", onclick: () => ask() }, "交卷");
  const layer = h("div.t-layer", { hidden: true });
  const el = h("section.t-paper", { "aria-label": paper.title },
    h("div.t-top", {}, h("h1", {}, paper.title, paper.trial && h("span.tag.wait", {}, "老師試考，不記分")), h("span.t-left", {}, "剩下 ", clock), saved, finish),
    h("div.t-main", {}, h("aside.t-side", {}, nav, h("p.t-legend", {}, h("i.l-done"), "寫完 ", h("i.l-half"), "寫一半 ", h("i.l-none"), "還沒寫"), note && h("p.t-note", {}, note)),
      h("div.t-card", {}, head, body, h("div.t-foot", {}, prev, h("span.t-pos.num"), next))), layer);

  // 題號：聽力、讀寫兩組；大題之間空一點
  const dots = list.map((x, i) => h("button.t-dot.num", { type: "button", title: `${PART[x.s.part]} ${x.s.no}、${x.s.title}`, "aria-label": `第 ${x.n} 題`, onclick: () => go(i) }, String(x.n)));
  for (const part of ["listen", "read"]) {
    const mine = list.map((x, i) => [x, i]).filter(([x]) => x.s.part === part);
    if (!mine.length) continue;
    const pts0 = paper.sections.filter((s) => s.part === part).reduce((n, s) => n + s.each * s.questions.length, 0);
    nav.append(h("p.t-part", {}, `${PART[part]}（${num(pts0)} 分）`), h("div.t-dots", {}, mine.map(([, i]) => dots[i])));
  }
  function state(i) { const x = list[i], v = views.get(x.q.id), a = v ? valueOf(v, x.q) : answers[x.q.id]; return a == null ? "none" : v ? (v.ready() ? "done" : "half") : "done"; }
  const paintDot = (i) => { dots[i].dataset.s = state(i); dots[i].classList.toggle("now", i === cur); dots[i].setAttribute("aria-current", i === cur ? "step" : "false"); };

  function viewOf(i) {
    const { q } = list[i];
    let v = views.get(q.id);
    if (!v) {
      v = answerView(q, { sound, autoplay: false, onChange: () => { if (!v || restoring) return; dirty.add(q.id); answers[q.id] = valueOf(v, q); paintDot(i); saved.textContent = ""; } }); // 卡片題建立時就會叫一次 onChange
      restoring = true;
      views.set(q.id, v); try { restore(v, q, answers[q.id]); } finally { restoring = false; }
    }
    return v;
  }
  function go(i) {
    if (i < 0 || i >= list.length || i === cur || done) return;
    const old = cur >= 0 ? views.get(list[cur].q.id) : null; old?.stop();
    cur = i; const { q, s } = list[i], v = viewOf(i);
    head.replaceChildren(h("span.t-part-tag", {}, PART[s.part]), h("b", {}, `${s.no}、${s.title}`), h("span", {}, s.zh), h("small.num", {}, `每題 ${num(s.each)} 分${s.partial ? "（每格分開給分）" : ""}`));
    body.dataset.kind = q.type === "drag" || q.mode === "letters" ? q.mode : q.type; body.classList.toggle("with-pic", !!q.image);
    body.replaceChildren(...[h("p.t-no", {}, `第 ${list[i].n} 題`), stemOf(q, s), q.image ? h("div.t-two", {}, h("div.t-media", {}, v.top), h("div.t-ans", {}, v.el)) : h("div.t-one", {}, v.top.length > 0 && h("div.t-media", {}, v.top), v.el)].filter(Boolean)); // replaceChildren 會把 null 印成字
    prev.disabled = i === 0; next.disabled = i === list.length - 1;
    el.querySelector(".t-pos").textContent = `${i + 1} ／ ${list.length}`;
    dots.forEach((_, k) => paintDot(k)); dots[i].scrollIntoView({ block: "nearest" });
    if (dirty.size) save();
    requestAnimationFrame(() => v.focus());
  }
  /** 存檔：只送改過的題目；失敗就留著下次再送 */
  function save() {
    if (!dirty.size || done || saving) return saving;
    const send = {}; for (const id of dirty) send[id] = answers[id] ?? null;
    const ids = [...dirty]; dirty.clear();
    saving = call("testSave", { runId: paper.runId, answers: send }).then(() => { saved.textContent = "已自動存檔"; },
      (e) => { ids.forEach((id) => dirty.add(id)); if (e.code === "test-time-up" || e.code === "test-done") return submit(true); saved.textContent = "還沒存到，等一下會再存"; if (e.code !== "network") onError(e); })
      .finally(() => { saving = null; });
    return saving;
  }
  function tick() {
    const left = paper.endsAt - serverNow();
    clock.textContent = clockText(left); el.classList.toggle("hurry", left <= 5 * 60000);
    if (!warned && left <= 5 * 60000 && left > 0) { warned = true; if (document.getElementById("toasts")) toast("剩下 5 分鐘，記得檢查還沒寫的題目。", { kind: "warn", ms: 8000 }); }
    if (left <= 0) submit(true);
  }
  /** 交卷前確認：列出沒寫完的題號 */
  function ask() {
    if (done || sending) return;
    const miss = list.map((x, i) => [x, state(i)]).filter(([, st]) => st !== "done");
    const close = () => { layer.hidden = true; layer.replaceChildren(); };
    layer.hidden = false;
    layer.replaceChildren(h("div.t-ask", { role: "dialog", "aria-modal": "true" },
      h("h2", {}, miss.length ? `還有 ${miss.length} 題沒寫完` : "全部都寫完了！"),
      miss.length ? h("div.t-miss", {}, miss.map(([x]) => h("button.t-dot.num", { type: "button", "data-s": state(x.n - 1), onclick: () => { close(); go(x.n - 1); } }, String(x.n)))) : h("p", {}, "交卷以後就不能再改了。"),
      miss.length > 0 && h("p", {}, "點題號可以回去寫。交卷以後就不能再改了。"),
      h("div.row.mid", {}, h("button.btn.big", { type: "button", onclick: close }, "回去檢查"), h("button.btn.danger.big", { type: "button", onclick: () => { close(); submit(false); } }, "確定交卷"))));
    layer.querySelector(".danger").focus();
  }
  async function submit(timeUp) {
    if (done || sending) return;
    sending = true; finish.disabled = true; clearInterval(timer); clearInterval(saver);
    views.get(list[cur]?.q.id)?.stop();
    for (const x of list) { const v = views.get(x.q.id); if (v) answers[x.q.id] = valueOf(v, x.q); }
    layer.hidden = false; layer.replaceChildren(h("div.t-ask", {}, h("h2", {}, timeUp ? "時間到！" : "交卷中…"), h("p", {}, timeUp ? "試卷自動交出去了，正在算分數…" : "正在算分數…")));
    for (let k = 0; ; k++) {
      try { const r = await call("testSubmit", { runId: paper.runId, answers }, { timeout: 60000 }); done = true; stop(); onDone(r); return; }
      catch (e) {
        if (e.code !== "network" && e.code !== "server-error" && e.code !== "busy") { sending = false; onError(e); return; }
        layer.replaceChildren(h("div.t-ask", {}, h("h2", {}, "網路不穩，正在重新交卷…"), h("p", {}, "答案都還在，請不要關掉這個畫面。")));
        await new Promise((ok) => setTimeout(ok, Math.min(8000, 1500 * (k + 1))));
      }
    }
  }
  function onKey(e) {
    if (done || !layer.hidden || e.ctrlKey || e.altKey || e.metaKey) return;
    const v = cur >= 0 ? views.get(list[cur].q.id) : null;
    if (e.key === "PageDown") { e.preventDefault(); return go(cur + 1); }
    if (e.key === "PageUp") { e.preventDefault(); return go(cur - 1); }
    if (v?.key(e)) e.preventDefault();
  }
  function stop() { clearInterval(timer); clearInterval(saver); removeEventListener("keydown", onKey); for (const v of views.values()) v.stop(); }
  addEventListener("keydown", onKey);
  timer = setInterval(tick, 500); saver = setInterval(save, SAVE_MS); tick();
  go(Math.max(0, list.findIndex((x) => answers[x.q.id] == null)));
  return { el, stop, save };
}

/** 交卷後的成績和詳解。onBack＝回到地圖（或老師後台）；onAgain＝再考一次（沒有就不顯示） */
export function resultView(r, { onBack, onAgain = null, backText = "回到地圖" }) {
  let onlyWrong = r.right < r.count;
  const list = h("div.r-list"), all = r.sections.flatMap((s) => s.items.map((it) => ({ it, s })));
  const box = (label, v, m) => h("div.r-box", {}, h("span", {}, label), h("b.num", {}, num(v)), h("small.num", {}, ` ／ ${m}`));
  const toggle = h("button.btn.small", { type: "button", "aria-pressed": "true", onclick: () => { onlyWrong = !onlyWrong; paint(); } });
  function item({ it, s }, n) {
    const x = normalizeExplain(it, it.q.options), mark = it.ok ? "✔" : it.pts > 0 ? "◐" : "✘";
    const media = [it.q.audio && player(it.q.audio.url, { big: false, label: "再聽一次" }).el, it.q.image && picture(it.q.image)].filter(Boolean);
    return h(`details.r-item.${it.ok ? "ok" : it.pts > 0 ? "half" : "no"}`, { open: !it.ok },
      h("summary", {}, h("span.r-mark", { "aria-hidden": "true" }, mark), h("b.num", {}, `第 ${n} 題`), h("span.r-sec", {}, `${PART[s.part]} ${s.no}`),
        h("span.r-line", { lang: "en" }, x.fullEn), h("span.r-pts.num", {}, it.blank ? "沒有作答　" : "", `${pts(it.pts)} ／ ${num(it.max ?? s.each)} 分`)),
      h("div.r-body", {}, media.length > 0 && h("div.book-media", {}, media), it.q.prompt && it.q.type === "choice" && h("p.t-stem.small", { lang: "en" }, it.q.prompt.split("\n").slice(1).join("　")),
        explainView(x, Number.isInteger(it.answer) ? it.answer : -1)));
  }
  function paint() {
    toggle.textContent = onlyWrong ? "看全部的題目" : "只看錯的題目"; toggle.setAttribute("aria-pressed", String(onlyWrong));
    const shown = all.map((x, i) => [x, i + 1]).filter(([x]) => !onlyWrong || !x.it.ok);
    list.replaceChildren(...(shown.length ? shown.map(([x, n]) => item(x, n)) : [h("p.r-empty", {}, "全部答對了，太厲害了！")]));
  }
  const best = r.best && r.best.score > r.score ? h("p", {}, "你的最高分是 ", h("b.num", {}, num(r.best.score)), " 分（成績算最高的那一次）。") : r.best && r.best.tries > 1 ? h("p", {}, "這是你目前的最高分！") : null;
  const el = h("section.t-result", { "aria-label": "小考成績" },
    h("div.r-head", {}, h("div", {}, h("h1", {}, r.title, r.trial && h("span.tag.wait", {}, "老師試考，不記分")), h("p.muted", {}, r.late ? "時間到，系統自動交卷。" : "交卷完成。", r.best ? `這是你第 ${r.best.tries} 次考。` : "")),
      h("div.r-score", {}, h("span", {}, "總分"), h("b.num", {}, num(r.score)), h("small.num", {}, ` ／ ${r.max.total}`)),
      box("聽力", r.listen, r.max.listen), box("讀寫", r.read, r.max.read), h("div.r-box", {}, h("span", {}, "答對"), h("b.num", {}, r.right), h("small.num", {}, ` ／ ${r.count} 題`))),
    (r.reward || best) && h("div.r-note", {}, r.reward && h("p.r-gift", {}, "🎁 第一次交卷的獎勵：", h("b", {}, gotText(r.reward)), "，已經放進背包。"), best),
    h("div.r-bar", {}, h("h2", {}, "答案和詳解"), toggle, h("span.grow"), onAgain && h("button.btn.big", { type: "button", onclick: onAgain }, "再考一次"), h("button.btn.primary.big", { type: "button", onclick: onBack }, backText)),
    list);
  paint();
  return { el };
}

/** 學生的小考清單（放進遊戲的對話框）。tests＝myTests 的回傳 */
export function testList(tests, { onStart, onResult, onClose }) {
  const card = (t) => {
    const left = t.triesLeft, over = !!t.until && serverNow() > t.until, can = (left == null || left > 0 || !!t.active) && (!over || !!t.active);
    return h("article.tl-card", {},
      h("div.tl-main", {}, h("h3", {}, t.title), h("p.num", {}, `${t.count} 題・${t.minutes} 分鐘・滿分 ${t.max.total}（聽力 ${t.max.listen}、讀寫 ${t.max.read}）`),
        h("p", {}, t.tries ? ["已經考 ", h("b.num", {}, t.tries), " 次，最高 ", h("b.num", {}, num(t.best)), " 分"] : "還沒考過", left != null && `　還可以考 ${left} 次`),
        t.until && h("p.tl-until.num", { "data-over": String(over) }, over ? `⏰ ${untilText(t.until)} 已經截止` : `⏰ 到 ${untilText(t.until)} 截止`),
        t.reward && h("p.tl-gift", {}, t.rewarded ? "🎁 獎勵已經拿到了" : `🎁 第一次交卷送：${rewardText(t.reward)}`)),
      h("div.tl-act", {}, t.active ? h("button.btn.primary.big", { type: "button", onclick: () => onStart(t) }, "繼續寫") : h("button.btn.primary.big", { type: "button", disabled: !can, onclick: () => onStart(t) }, can ? (t.tries ? "再考一次" : "開始考試") : over ? "已經截止" : "次數用完了"),
        t.bestRun && h("button.btn", { type: "button", onclick: () => onResult(t.bestRun) }, "看最高分的詳解")));
  };
  return [h("h2", {}, "線上小考"), tests.length ? h("div.tl", {}, tests.map(card)) : h("p", {}, "現在沒有小考。"),
    h("p.muted.small", {}, "小考不扣能量、不佔地。開始以後時間會一直算，中途離開也一樣；時間到會自動交卷。"),
    h("div.row.mid", {}, h("button.btn.big", { type: "button", onclick: onClose }, "關閉"))];
}
