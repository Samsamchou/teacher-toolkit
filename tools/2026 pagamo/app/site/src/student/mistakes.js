// 錯題本：答錯過的題目收在這裡複習。只能看，不扣能量。
// 登入後向後端要一次，之後每答一題就在這台電腦上自己更新，不用一直問後端。
import { call } from "../common/api.js";
import { serverNow } from "../common/clock.js";
import { h, whenText } from "./ui.js";
import { normalizeExplain, explainView } from "./explain.js";
import { picture, player } from "./answer/answer.js";

export function createMistakes({ onChange, fatal }) {
  const items = new Map(); // questionId → 一題
  let state = "idle", waiting = null; // idle｜loading｜ready｜failed
  const count = () => { let n = 0; for (const x of items.values()) if (!x.learned) n++; return n; };
  const list = () => [...items.values()].sort((a, b) => b.lastWrongAt - a.lastWrongAt);

  function load() {
    if (state === "ready") return Promise.resolve(true);
    return (waiting ??= (async () => {
      state = "loading";
      try {
        const { items: got } = await call("myMistakes");
        // 讀取期間剛答的題目比較新，不要被蓋掉
        for (const x of Array.isArray(got) ? got : []) if (x && typeof x.questionId === "string" && !items.has(x.questionId)) items.set(x.questionId, x);
        state = "ready"; onChange?.(); return true;
      } catch (e) { state = "failed"; fatal?.(e); return false; } finally { waiting = null; }
    })());
  }
  /** 每答完一題：答錯就收進來（或次數加一），答對以前錯過的題目就標成已學會 */
  function note(res, question) {
    const old = items.get(question.id);
    if (res.correct) { if (old && !old.learned) { items.set(question.id, { ...old, learned: true }); onChange?.(); } return; }
    const x = normalizeExplain(res, question.options);
    const gaps = question.lines?.map((l) => l.map((s) => (typeof s === "string" ? s : "____")).join("")).join("\n");
    items.set(question.id, { questionId: question.id, type: x.type, prompt: question.prompt, passage: question.passage ?? gaps, image: question.image, audio: question.audio, fullEn: x.fullEn, fullZh: x.fullZh, tipZh: x.tipZh,
      explainZh: x.explainZh, explainEn: x.explainEn, answerText: x.answerText, options: x.options, wrongCount: (old?.wrongCount ?? 0) + 1, lastWrongAt: serverNow(), learned: false });
    onChange?.();
  }

  /** 錯題本的內容（放進 game.js 的對話框）。onClose＝按關閉 */
  function view(onClose) {
    const body = h("div.book-list", { tabIndex: 0, role: "region", "aria-label": "錯題列表" }), sum = h("p.book-sum.num", {});
    const paint = () => {
      const all = list(), todo = all.filter((x) => !x.learned).length;
      sum.textContent = all.length ? `還要練習 ${todo} 題・已學會 ${all.length - todo} 題` : "";
      if (state === "loading" && !all.length) return body.replaceChildren(h("p.book-empty", {}, "正在打開錯題本…"));
      if (state === "failed" && !all.length) return body.replaceChildren(h("p.book-empty", {}, "錯題本現在讀不到。", h("br"), h("button.btn", { type: "button", onclick: () => { load().then(paint); paint(); } }, "再試一次")));
      if (!all.length) return body.replaceChildren(h("p.book-empty", {}, h("b", {}, "還沒有錯題，太棒了！"), h("br"), "答錯的題目會自動收在這裡，可以隨時回來複習。"));
      body.replaceChildren(...all.map((x, i) => {
        const lines = String(x.prompt ?? "").split("\n"), ask = lines.length > 1 ? lines.slice(1).join(" ") : lines[0];
        const first = String(x.passage ?? "").split("\n")[0], title = x.options?.some((o) => o.text) || lines.length > 1 ? ask || first : first || x.fullEn || ask; // 題目只有一句引導語時，用短文第一行當標題
        return h("details.book-item", { open: i === 0, "data-id": x.questionId },
          h("summary", {}, h(`span.badge-l${x.learned ? ".ok" : ""}`, {}, x.learned ? "已學會" : "再練習"),
            h("span.book-q", { lang: "en" }, title), h("span.book-n.num", {}, `錯 ${x.wrongCount} 次`)),
          h("div.book-body", {},
            h("p.book-when.muted.small", {}, lines.length > 1 ? `${lines[0]}　` : "", x.lastWrongAt ? `上次答錯：${whenText(x.lastWrongAt)}` : ""),
            lines.length < 2 && title !== ask && h("p.book-ask", { lang: "en" }, ask),
            (x.image || x.audio) && h("div.book-media", {}, x.image && picture(x.image), x.audio && player(x.audio.url, { big: false, label: "再聽一次" }).el),
            x.passage && h("div.passage.mini", { lang: "en" }, x.passage),
            explainView(normalizeExplain({ ...x, answerIndex: (x.options ?? []).findIndex((o) => o?.why == null) }))));
      }));
    };
    paint();
    if (state !== "ready") load().then(() => body.isConnected && paint());
    return [h("header.book-head", {}, h("h2", {}, "錯題本 ", h("span", { lang: "en" }, "My Mistakes")), sum),
      body, h("div.row.between.book-foot", {}, h("span.muted.small", {}, "按題目可以打開或收起來。只是複習，不用能量。"), h("button.btn.primary.big", { type: "button", onclick: onClose }, "關閉"))];
  }
  /** 交卷以後：後端多了很多筆作答紀錄，整本重新讀 */
  const reload = () => { if (state === "loading") return waiting; items.clear(); state = "idle"; return load(); };
  return { load, reload, note, view, count, get state() { return state; }, list };
}
