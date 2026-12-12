// 題庫：Firestore 的 questions/{id}（前端讀不到）。每題有 pub（學生正在用的版本）和 edit（老師改到一半的版本）。
// 出題時只多讀一份 config/bank（版本號）；老師發布後版本號加 1，各執行個體下一題就會重新載入。
import { TYPES, DRAGS, BOOKS, unitsOf, gradeOf, parseOrder, MARK_LIMIT } from "../shared/qtypes.js";
import { fail } from "./errors.js";
import { isObj } from "./guard.js";

const text = (v, max = 400) => (typeof v === "string" ? v.replace(/\r/g, "").trim().slice(0, max) : "");
const list = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(f) : []);

// 第一版題目沒有 fullEn 時：把正確答案放回空格
function fullSentence(x) {
  const right = text(x.options?.[x.answer?.[0]]);
  const line = [text(x.passage, 2000), text(x.prompt)].flatMap((s) => s.split("\n")).reverse().find((s) => /_{2,}/.test(s));
  return line ? line.replace(/^[A-Z]:\s*/, "").replace(/_{2,}/, right).trim() : right;
}
/** 寫在程式裡的第一版題目（選項是文字、answer 是陣列）→ 新格式。編號不變，舊的作答紀錄和錯題本才接得上 */
export function fromLegacy(x) {
  if (!Array.isArray(x.answer)) return x;
  const [book, unit] = x.unit ? [x.unit.split(" ")[0], { U01: "U1", U02: "U2", U03: "U3", U04: "U4" }[x.unit.split(" ")[1]] ?? "SU"] : [`G${x.grade}`, "ALL"];
  return { id: x.id, type: "choice", book, unit, prompt: x.prompt, passage: x.passage ?? "", image: null, audio: null,
    options: x.options.map((t, i) => ({ text: t, why: text(x.whyWrong?.[i]) })), answer: x.answer[0],
    fullEn: text(x.fullEn) || fullSentence(x), fullZh: text(x.fullZh), explainZh: text(x.explainZh), explainEn: text(x.explainEn), tipZh: text(x.tipZh), source: "第一版原創題" };
}

/** 老師送來的內容只留認得的欄位；圖片和音檔只能是我們自己存的檔案 */
export function cleanQuestion(raw, mediaOk = () => true) {
  if (!isObj(raw) || !Object.hasOwn(TYPES, raw.type)) throw fail("bad-format");
  const { type } = raw, media = (m) => { if (!isObj(m) || typeof m.url !== "string") return null; if (m.url.length > 600 || !mediaOk(m.url)) throw fail("bad-media"); return { url: m.url, alt: text(m.alt, 120) }; };
  const q = { type, book: BOOKS.some(([b]) => b === raw.book) ? raw.book : "", unit: "", prompt: text(raw.prompt, 300), passage: text(raw.passage, 2000), image: media(raw.image), audio: null,
    fullEn: text(raw.fullEn), fullZh: text(raw.fullZh), explainZh: text(raw.explainZh, 600), explainEn: text(raw.explainEn, 600), tipZh: text(raw.tipZh), source: text(raw.source, 200) };
  if (unitsOf(q.book).some(([u]) => u === raw.unit)) q.unit = raw.unit;
  const a = media(raw.audio); if (a) q.audio = { url: a.url, how: raw.audio.how === "file" ? "file" : "tts", text: text(raw.audio.text, 600), voice: raw.audio.voice === "Puck" ? "Puck" : "Leda" };
  if (type === "choice" || type === "listen") { q.options = list(raw.options, 4, (o) => ({ text: text(o?.text, 200), why: text(o?.why, 300), image: media(o?.image) })); q.answer = Number.isInteger(raw.answer) && raw.answer >= 0 && raw.answer < q.options.length ? raw.answer : -1; }
  if (type === "fill" || (type === "drag" && raw.mode === "blank")) q.text = text(raw.text, 800);
  if (type === "drag") { if (!Object.hasOwn(DRAGS, raw.mode)) throw fail("bad-format"); q.mode = raw.mode; if (raw.mode !== "order") q.extra = list(raw.extra, 4, (t) => text(t, 60)).filter(Boolean); }
  if (type === "drag" && raw.mode === "order") { q.order = text(raw.order, 300); q.also = list(raw.also, 3, (s) => text(s, 300)).filter(Boolean); }
  if (type === "drag" && raw.mode === "match") q.pairs = list(raw.pairs, 4, (p) => ({ text: text(p?.text, 60), image: media(p?.image) }));
  if (type === "spell") { q.word = text(raw.word, 40); q.tiles = list(raw.tiles, 12, (t) => text(t, 20)).filter(Boolean); }
  if (type === "speak") q.sentence = text(raw.sentence, 200);
  if ((q.mode === "order" && parseOrder(q.order).length > MARK_LIMIT) || JSON.stringify(q).length > 12000) throw fail("bad-format");
  return q;
}

/** 這個班級、這位學生現在可以抽到的題目 */
export function poolOf(live, { grade, units, typesOff, speakOk, not }) {
  const off = new Set(typesOff ?? []), can = live.filter((x) => x.id !== not && (speakOk || x.type !== "speak")), on = can.filter((x) => !off.has(x.type));
  const set = new Set(units ?? []), mine = on.filter((x) => set.has(`${x.book}-${x.unit}`));
  if (mine.length) return mine;
  const same = on.filter((x) => gradeOf(x.book) === grade); // 還沒指派（或指派的單元沒有題目）：這個年級的全部題目
  return same.length ? same : on.length ? on : can;
}

export function createBank({ db, questions, seed, log = console }) {
  if (questions) { // 測試用：固定的題庫，不讀資料庫
    const all = new Map(questions.map((x) => [x.id, fromLegacy(x)])), live = [...all.values()];
    return { fresh: async () => ({ live, all }), bump() {} };
  }
  let got = null, loading = null;
  const ref = db.doc("config/bank"), col = db.collection("questions");
  // 第一次使用：把程式裡的 70 題搬進資料庫，狀態都是「已發布」
  async function plant() {
    const w = db.bulkWriter(); w.onWriteError((e) => e.code !== 6 && e.failedAttempts < 3); // 6＝已經有了，不覆蓋
    for (const x of seed ?? []) { const { id, ...pub } = fromLegacy(x); w.create(col.doc(id), { status: "live", pub, edit: null, tried: false, createdAt: 0, updatedAt: 0 }).catch((e) => { if (e.code !== 6) throw e; }); }
    await w.close(); await ref.create({ v: 1 }).catch((e) => { if (e.code !== 6) throw e; });
    log.info?.(`bank: planted ${seed?.length ?? 0} questions`);
  }
  async function load(v) {
    const snap = await col.where("status", "in", ["live", "off"]).get(), all = new Map();
    for (const d of snap.docs) if (d.get("pub")) all.set(d.id, { id: d.id, ...d.get("pub"), status: d.get("status") });
    got = { v, all, live: [...all.values()].filter((x) => x.status === "live") };
  }
  async function fresh() {
    let v = (await ref.get()).get("v");
    if (v === undefined) { await plant(); v = (await ref.get()).get("v"); }
    if (got?.v !== v) { loading ??= load(v).finally(() => { loading = null; }); await loading; }
    return got;
  }
  return { fresh, ref, col };
}
