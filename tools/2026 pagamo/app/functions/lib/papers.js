// 線上小考（測驗模式）的純規則：洗題、整理答案、判一整份、成績和詳解。不碰資料庫；亂數由外面傳 randomInt(n)
// 考卷格式見 data/papers.js（由 題目草稿/<小考>/build_bank.py 產生）：{ id, title, minutes, sections: [{ id, part: listen|read, each, partial, items: [題目編號] }], questions }
import { toPublic, grade, needOf } from "../shared/qtypes.js";
import { explainOf } from "./questions.js";

export const GRACE_MS = 90 * 1000; // 時間到之後還收多久的答案（網路慢、自動交卷）
const BIG = 2 ** 32;
const shuffle = (a, randomInt) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = randomInt(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/** 題目：題庫有就用題庫的（老師在題庫修正錯字，考卷跟著改）；沒有就用考卷自己的那一份 */
export const questionOf = (paper, all) => (id) => all?.get(id) ?? paper.questions?.find((x) => x.id === id) ?? null;
export const maxOf = (paper) => {
  const m = { listen: 0, read: 0 };
  for (const s of paper.sections) m[s.part] += s.each * s.items.length;
  return { ...m, total: m.listen + m.read };
};

/** 開一份新卷：每大題裡的題目順序、每題的選項和字卡順序都洗過（大題順序不變：聽力在前） */
export function newRun(paper, qOf, randomInt) {
  const qorder = {}, orders = {};
  for (const s of paper.sections) {
    qorder[s.id] = shuffle(s.items.filter((id) => qOf(id)), randomInt);
    for (const id of qorder[s.id]) orders[id] = toPublic(qOf(id), () => randomInt(BIG) / BIG).order;
  }
  return { qorder, orders };
}

/** 學生看到的試卷（沒有答案） */
export function publicPaper(paper, run, qOf) {
  return paper.sections.map((s) => ({ id: s.id, part: s.part, no: s.no, title: s.title, zh: s.zh, each: s.each, partial: !!s.partial,
    questions: run.qorder[s.id].map((id) => ({ id, ...toPublic(qOf(id), null, run.orders[id]).pub })) }));
}

/** 整理一題的答案：沒作答＝null；卡片題沒放的格子＝-1；格式不對也當沒作答（不讓整份卷交不出去） */
export function cleanAnswer(x, order, a) {
  if (!x || a == null) return null;
  if (x.type === "choice" || x.type === "listen") return Number.isInteger(a) && a >= 0 && a < order.length ? a : null;
  if (x.type === "fill") {
    const n = needOf(x).length;
    if (!Array.isArray(a) || a.length !== n) return null;
    const v = a.map((s) => (typeof s === "string" ? s.slice(0, 60) : ""));
    return v.some((s) => s.trim()) ? v : null;
  }
  if (x.type === "drag" || x.type === "spell") {
    const n = needOf(x).length;
    if (!Array.isArray(a) || a.length !== n || !a.every((i) => Number.isInteger(i) && i >= -1 && i < order.length)) return null;
    const put = a.filter((i) => i >= 0);
    if (new Set(put).size !== put.length) return null; // 同一張卡放兩格
    return put.length ? a : null;
  }
  return null;
}
/** 整份答案 {題號: 答案} → 只留這份卷的題目、格式正確的 */
export function cleanAnswers(run, qOf, raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, order] of Object.entries(run.orders)) if (Object.hasOwn(raw, id)) out[id] = cleanAnswer(qOf(id), order, raw[id]);
  return out;
}

/** 判一整份。partial 的大題（Read and Label、Read and Copy、韻文填字）每格各自給分；其他整題對才給分 */
export function scoreRun(paper, run, answers, qOf) {
  const items = [], sum = { listen: 0, read: 0 };
  for (const s of paper.sections) for (const id of run.qorder[s.id]) {
    const x = qOf(id), order = run.orders[id], a = answers?.[id] ?? null;
    const n = x.type === "choice" || x.type === "listen" ? 1 : x.type === "fill" ? needOf(x).length : needOf(x).length;
    const g = a == null ? { ok: false, parts: Array(n).fill(false) } : grade(x, order, a);
    const pts = g.ok ? s.each : s.partial ? round((s.each * g.parts.filter(Boolean).length) / Math.max(1, g.parts.length)) : 0;
    sum[s.part] += pts;
    items.push({ id, sec: s.id, ok: g.ok, pts, max: s.each, parts: g.parts, answer: a, blank: a == null });
  }
  const listen = round(sum.listen, 1), read = round(sum.read, 1);
  return { score: round(listen + read, 1), listen, read, max: maxOf(paper), right: items.filter((i) => i.ok).length, count: items.length, items };
}

/** 交卷後的詳解：每題的題目（學生看到的樣子）、他的答案、得分、正確答案和解說 */
export function reviewOf(paper, run, scored, qOf) {
  const by = new Map(scored.items.map((i) => [i.id, i]));
  return paper.sections.map((s) => ({ id: s.id, part: s.part, no: s.no, title: s.title, zh: s.zh, each: s.each, partial: !!s.partial,
    items: run.qorder[s.id].map((id) => {
      const x = qOf(id), order = run.orders[id], r = by.get(id);
      const ex = explainOf(x, order, r.answer == null ? null : { answer: r.answer, parts: r.parts });
      return { id, q: { id, ...toPublic(x, null, order).pub }, ok: r.ok, pts: r.pts, max: r.max, answer: r.answer, blank: r.blank,
        answerIndex: x.type === "choice" || x.type === "listen" ? order.indexOf(x.answer) : -1, ...ex, explainZh: x.explainZh ?? "", explainEn: x.explainEn ?? "" };
    }) }));
}
/** 存進資料庫的成績（不含詳解，詳解要看時再算） */
export const summaryOf = (scored) => ({ score: scored.score, listen: scored.listen, read: scored.read, max: scored.max, right: scored.right, count: scored.count,
  items: scored.items.map(({ id, ok, pts, parts, answer }) => ({ id, ok, pts, parts, answer })) });
