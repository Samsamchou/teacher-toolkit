// 題型規則（前後端共用）：老師存的完整題目 → 學生看得到的樣子、判分。這裡只有規則，沒有任何題目的答案。
// hit＝答對扣幾點體力、stars＝答對幾顆星星。填充要自己打字、常常有好幾格，所以獎勵最高（老師 2026-12-12 指定）
export const TYPES = {
  choice: { zh: "選擇", hit: 25, stars: 1, hint: "看題目或圖片，選一個答案" },
  listen: { zh: "聽力", hit: 25, stars: 1, hint: "聽音檔，選文字或圖片" },
  drag: { zh: "拖放", hit: 25, stars: 1, hint: "字卡填空格、排句子、圖字配對" },
  fill: { zh: "填充", hit: 75, stars: 2, hint: "用鍵盤打出答案，獎勵最高" },
  spell: { zh: "拼字", hit: 50, stars: 1, hint: "用字母卡拼出單字" },
  speak: { zh: "口說", hit: 50, stars: 1, hint: "看句子唸出來，AI 評分" },
};
export const HONEY_HIT = 25; // 龍眼蜜：每種題型都多扣 25
export const DRAGS = { blank: "字卡填空格", order: "排句子", match: "單字配圖片" };
export const BOOKS = [["HWG5", "HWG5", 5], ["HWG6", "HWG6", 5], ["HWG7", "HWG7", 6], ["HWG8", "HWG8", 6], ["G3", "三年級", 3], ["G4", "四年級", 4]];
export const bookName = (b) => BOOKS.find(([k]) => k === b)?.[1] ?? b;
export const gradeOf = (b) => BOOKS.find(([k]) => k === b)?.[2] ?? Number(/^G(\d)$/.exec(b)?.[1] ?? 0);
export const UNITS = [["SU", "Starter"], ["U1", "Unit 1"], ["U2", "Unit 2"], ["R1", "Review 1"], ["U3", "Unit 3"], ["U4", "Unit 4"], ["R2", "Review 2"]];
export const unitsOf = (book) => (/^HWG/.test(book) ? UNITS : /^G\d$/.test(book) ? [["ALL", "全部"]] : []);
export const unitName = (u) => (u === "ALL" ? "" : UNITS.find(([k]) => k === u)?.[1] ?? u);
export const MARK_LIMIT = 12; // 一題最多幾張字卡
export const SPEAK_BROKEN = 3, SPEAK_SCHOOL_DAILY = 600; // 麥克風壞掉一天最多換幾題；全校一天最多評幾次
export const SPEAK_PASS = 85, SPEAK_DAILY = 20, SPEAK_SECONDS = 10;

const clean = (s) => String(s ?? "").normalize("NFKC").replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
// 填充比對：大小寫、多餘空白、彎引號、句尾標點不同都算對
export const sameText = (a, b) => { const f = (s) => clean(s).toLowerCase().replace(/[.!?,]+$/, ""); return f(a) === f(b) && f(a) !== ""; };

/** "A: How [many] koalas are there?" → 每一行的文字和空格；空格可以寫 [don't/do not] 代表兩個都對 */
export function parseBlanks(text) {
  let n = 0; const answers = [];
  const lines = String(text ?? "").split("\n").filter((l) => l.trim()).map((line) => line.split(/(\[[^\]]*\])/).filter((x) => x !== "").map((x) => {
    const m = /^\[([^\]]*)\]$/.exec(x); if (!m) return x;
    answers.push(m[1].split("/").map(clean).filter(Boolean)); return { blank: n++ };
  }));
  return { lines, answers };
}
const pieces = (s) => String(s ?? "").split("/").map(clean).filter(Boolean);
/** 排序題的字卡："How many / lions / are / there?" */
export const parseOrder = pieces;

function shuffled(n, rnd) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** 所有卡片（含多餘的）和每一格的正解 */
function cardsOf(q) {
  if (q.type === "spell") return { cards: q.tiles.map((t) => ({ text: t })), need: q.tiles.map((t) => [t]), also: [] };
  if (q.mode === "order") { const p = parseOrder(q.order); return { cards: p.map((t) => ({ text: t })), need: p.map((t) => [t]), also: (q.also ?? []).map((s) => parseOrder(s)) }; }
  if (q.mode === "match") return { cards: [...q.pairs.map((p) => p.text), ...(q.extra ?? [])].map((t) => ({ text: t })), need: q.pairs.map((p) => [p.text]), also: [] };
  const { answers } = parseBlanks(q.text);
  return { cards: [...answers.map((a) => a[0]), ...(q.extra ?? [])].map((t) => ({ text: t })), need: answers, also: [] };
}
/** 回傳 { pub: 學生看得到的題目（沒有答案）, order: 洗牌順序（存在後端） } */
export function toPublic(q, rnd = Math.random, fixed = null) {
  const pub = { type: q.type, prompt: q.prompt ?? "" };
  if (q.passage) pub.passage = q.passage; if (q.image) pub.image = q.image; if (q.audio?.url && q.type !== "speak") pub.audio = { url: q.audio.url }; // 聽力原文不給學生；口說的標準唸法答完才給
  if (q.type === "choice" || q.type === "listen") {
    const order = fixed ?? shuffled(q.options.length, rnd);
    return { pub: { ...pub, options: order.map((i) => (q.options[i].image ? { text: q.options[i].text ?? "", image: q.options[i].image } : q.options[i].text)) }, order };
  }
  if (q.type === "fill") return { pub: { ...pub, lines: parseBlanks(q.text).lines }, order: [] };
  if (q.type === "speak") return { pub: { ...pub, sentence: q.sentence }, order: [] };
  const { cards, need } = cardsOf(q); let order = fixed ?? shuffled(cards.length, rnd);
  // 洗完剛好就是正確順序時再轉一格，不要一打開就排好了
  if (!fixed && cards.length > 1 && need.every((a, i) => a.includes(cards[order[i]].text))) order = [...order.slice(1), order[0]];
  pub.cards = order.map((i) => cards[i].text); pub.slots = need.length;
  if (q.type === "drag") { pub.mode = q.mode; if (q.mode === "blank") pub.lines = parseBlanks(q.text).lines; if (q.mode === "match") pub.pictures = q.pairs.map((p) => p.image); }
  return { pub, order };
}
/** 學生送來的答案格式對不對（選擇＝數字；填充＝文字陣列；卡片＝卡片編號陣列） */
export function answerOk(q, order, a) {
  const each = (n, f) => Array.isArray(a) && a.length === n && a.every(f);
  if (q.type === "choice" || q.type === "listen") return Number.isInteger(a) && a >= 0 && a < order.length;
  if (q.type === "fill") return each(parseBlanks(q.text).answers.length, (s) => typeof s === "string" && s.length <= 60);
  if (q.type === "speak") return false;
  return each(cardsOf(q).need.length, (i) => Number.isInteger(i) && i >= 0 && i < order.length);
}
/** 每一格的正確答案（排句子和拼字也是照順序）；選擇和聽力沒有 */
export function needOf(q) {
  if (q.type === "fill") return parseBlanks(q.text).answers.map((a) => a[0]);
  return q.type === "drag" || q.type === "spell" ? cardsOf(q).need.map((a) => a[0]) : [];
}
/** 判分（口說另外由 AI 判）。回傳 { ok, parts: 每一格對不對 } */
export function grade(q, order, answer) {
  if (q.type === "choice" || q.type === "listen") { const ok = order[answer] === q.answer; return { ok, parts: [ok] }; }
  if (q.type === "fill") { const { answers } = parseBlanks(q.text), parts = answers.map((a, i) => a.some((x) => sameText(x, answer?.[i]))); return { ok: parts.length > 0 && parts.every(Boolean), parts }; }
  const { cards, need, also } = cardsOf(q), got = (Array.isArray(answer) ? answer : []).slice(0, need.length).map((i) => cards[order[i]]?.text);
  const parts = need.map((a, i) => a.includes(got[i]));
  const dup = new Set(answer).size !== (answer?.length ?? 0); // 同一張卡不能用兩次
  return { ok: !dup && (parts.every(Boolean) || also.some((s) => s.length === need.length && s.every((t, i) => t === got[i]))), parts };
}
/** 正確答案寫成一句話（解說用） */
export function answerText(q) {
  if (q.type === "choice" || q.type === "listen") return q.options[q.answer]?.text || q.options[q.answer]?.image?.alt || "";
  if (q.type === "spell") return q.tiles.join(""); if (q.type === "speak") return q.sentence;
  if (q.type === "drag" && q.mode === "order") return parseOrder(q.order).join(" ").replace(/ ([?.!,])/g, "$1");
  if (q.type === "drag" && q.mode === "match") return q.pairs.map((p) => p.text).join("、");
  return parseBlanks(q.text).answers.map((a) => a[0]).join("、");
}
/** 單字拆成字母卡：最多 5 張、不重複、少於 5 個字母就一個字母一張 */
export function splitTiles(word) {
  const w = clean(word); if (w.length <= 5) return [...w];
  const G = /^(?:igh|tch|ch|sh|th|ph|ck|ng|wh|oo|ee|ea|ai|ay|oa|ow|ou|oi|oy|ar|er|ir|or|ur|ey|ie|ue|ui|qu)/i; let u = [];
  for (let i = 0; i < w.length;) { const m = G.exec(w.slice(i)); u.push(m ? m[0] : w[i]); i += m ? m[0].length : 1; }
  while (u.length > 5) { // 把相鄰最短的兩段合起來
    let k = 0, best = 99; for (let i = 0; i < u.length - 1; i++) { const l = u[i].length + u[i + 1].length; if (l < best) { best = l; k = i; } } u.splice(k, 2, u[k] + u[k + 1]); }
  for (let i = 0; i < u.length; i++) while (u.length > 2 && u.indexOf(u[i]) !== i) { u.splice(i - 1, 2, u[i - 1] + u[i]); i = Math.max(0, i - 1); }
  return u;
}
/** 發布前檢查：還缺什麼（回傳中文清單，空的代表可以試答） */
export function problems(q) {
  const out = [], no = (c, t) => { if (c) out.push(t); };
  no(!q.book || !q.unit, "還沒選冊次和單元"); no(!clean(q.prompt) && q.type !== "speak", "還沒寫題目說明");
  if (q.type === "choice" || q.type === "listen") {
    const o = q.options ?? []; no(o.length < 2, "至少要 2 個選項"); no(o.some((x) => !clean(x.text) && !x.image), "有選項是空的");
    no(new Set(o.map((x) => clean(x.text) || x.image?.url)).size !== o.length, "有兩個選項一樣"); no(!(q.answer >= 0 && q.answer < o.length), "還沒勾正確答案"); no(q.type === "listen" && !q.audio?.url, "聽力題還沒有音檔");
  }
  if (q.type === "fill" || (q.type === "drag" && q.mode === "blank")) { const { answers } = parseBlanks(q.text); no(!answers.length, "句子裡還沒有用 [ ] 框出答案"); no(answers.some((a) => !a.length), "有空格沒寫答案"); }
  if (q.type === "drag" && q.mode === "order") no(parseOrder(q.order).length < 3, "排句子至少要 3 張字卡");
  if (q.type === "drag" && q.mode === "match") { const p = q.pairs ?? []; no(p.length < 2, "至少要 2 組圖片和單字"); no(p.some((x) => !x.image || !clean(x.text)), "有一組缺圖片或單字"); no(new Set(p.map((x) => clean(x.text))).size !== p.length, "有兩組單字一樣"); }
  if (q.type === "spell") { const t = q.tiles ?? []; no(t.length < 2, "還沒寫要拼的單字"); no(t.join("") !== clean(q.word), "字母卡合起來和單字不一樣"); no(new Set(t).size !== t.length && clean(q.word).length > 5, "有兩張字母卡一樣"); }
  if (q.type === "speak") no(!clean(q.sentence), "還沒寫要唸的句子");
  no(!clean(q.fullEn) || !clean(q.fullZh), "還沒寫完整英文句子和中文意思"); no(!clean(q.explainZh), "還沒寫中文解說");
  return out;
}
