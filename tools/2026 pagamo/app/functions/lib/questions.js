// 選題與解說；答案永遠留在後端。題目格式見 shared/qtypes.js，題庫見 bank.js
import { toPublic, needOf, answerText, parseBlanks } from "../shared/qtypes.js";

/** pool＝這位學生現在可以抽的題目（bank.js 的 poolOf） */
export function pickQuestion(pool, recent, randomInt) {
  // 只避開最近「半個題庫」的題目：全部避開的話只剩一題可選，出題順序會變成固定的循環
  const skip = new Set(recent.slice(-Math.floor(pool.length / 2) || recent.length));
  const fresh = pool.length > 1 ? pool.filter((x) => !skip.has(x.id)) : pool;
  const from = fresh.length ? fresh : pool;
  return from[randomInt(from.length)];
}
const BIG = 2 ** 32;
/** 洗牌順序（存在後端，判分要用） */
export const orderOf = (x, randomInt) => toPublic(x, () => randomInt(BIG) / BIG).order;
/** 只給可以公開的欄位 */
export const publicQuestion = (x, order) => ({ id: x.id, ...toPublic(x, null, order).pub });

const text = (v) => (typeof v === "string" ? v : "");
const CHOICE = (x) => x.type === "choice" || x.type === "listen";
/** 送出答案之後才給的詳細解答。order＝學生看到的順序；got＝{answer, parts}，錯題本沒有 */
export function explainOf(x, order, got = null) {
  const out = { type: x.type, answerText: answerText(x), fullEn: text(x.fullEn), fullZh: text(x.fullZh), tipZh: text(x.tipZh), options: [] };
  if (CHOICE(x)) {
    out.options = (order ?? x.options.map((_, i) => i)).map((i) => { const o = x.options[i], v = { text: text(o.text), why: i === x.answer ? null : text(o.why) }; if (o.image) v.image = o.image; return v; });
    return out;
  }
  if (x.type === "speak") { if (x.audio?.url) out.model = x.audio.url; return out; }
  const need = needOf(x), cards = got && x.type !== "fill" ? toPublic(x, null, order).pub.cards : null;
  out.slots = need.map((n, i) => { const v = { need: n }; if (got) { v.got = String((cards ? cards[got.answer[i]] : got.answer[i]) ?? ""); v.ok = got.parts[i] === true; } if (x.mode === "match") v.image = x.pairs[i].image; return v; });
  if (x.mode) out.mode = x.mode;
  return out;
}
const ORDER_OK = (o, n) => Array.isArray(o) && o.length === n && [...o].sort().every((v, i) => v === i);
/** 重送同一題：改版前的紀錄（都是選擇題）沒有詳細解答時補上；題目已經不在題庫就原樣回傳 */
export function withExplain(result, x, order) {
  if (!result || Array.isArray(result.options) || !x || !CHOICE(x)) return result;
  const good = ORDER_OK(order, x.options.length), { options, ...rest } = explainOf(x, good ? order : null);
  return good ? { ...result, ...rest, options } : { ...result, ...rest };
}

export const MISTAKES_MAX = 60;
/** 錯題本：rows＝這位學生的作答紀錄 [{questionId, correct, at}]（順序不限）；all＝Map 編號→題目。「已學會」＝最後一次答錯之後又答對過 */
export function mistakesOf(rows, all) {
  const by = new Map();
  for (const a of rows) {
    if (typeof a?.questionId !== "string" || !Number.isFinite(a.at)) continue;
    let m = by.get(a.questionId);
    if (!m) by.set(a.questionId, m = { wrongCount: 0, lastWrongAt: 0, lastRightAt: 0 });
    if (a.correct === true) m.lastRightAt = Math.max(m.lastRightAt, a.at);
    else { m.wrongCount++; m.lastWrongAt = Math.max(m.lastWrongAt, a.at); }
  }
  const items = [];
  for (const [questionId, m] of by) {
    const x = m.wrongCount ? all.get(questionId) : null;
    if (!x) continue; // 沒錯過，或題目已經從題庫拿掉
    items.push({ questionId, prompt: text(x.prompt), ...explainOf(x), explainZh: text(x.explainZh), explainEn: text(x.explainEn), ...extraOf(x),
      wrongCount: m.wrongCount, lastWrongAt: m.lastWrongAt, learned: m.lastRightAt > m.lastWrongAt });
  }
  return items.sort((a, b) => b.lastWrongAt - a.lastWrongAt || (a.questionId < b.questionId ? -1 : 1)).slice(0, MISTAKES_MAX);
}
// 複習時也要看得到圖片、聽得到音檔；有空格的句子把答案遮起來
function extraOf(x) {
  const out = {}, gaps = x.text ? parseBlanks(x.text).lines.map((l) => l.map((s) => (typeof s === "string" ? s : "____")).join("")).join("\n") : "";
  if (x.passage || gaps) out.passage = x.passage || gaps;
  if (x.image) out.image = x.image;
  if (x.audio?.url) out.audio = { url: x.audio.url };
  return out;
}
