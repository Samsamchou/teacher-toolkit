// 題庫：Firestore 的 questions/{id}（前端讀不到）。每題有 pub（學生正在用的版本）和 edit（老師改到一半的版本）。
// 出題時只多讀一份 config/bank（版本號）；老師發布後版本號加 1，各執行個體下一題就會重新載入。
import { isOver } from "../shared/until.js";
import { TYPES, DRAGS, BOOKS, CATS, unitsOf, gradeOf, parseOrder, MARK_LIMIT, LABEL_MAX } from "../shared/qtypes.js";
import { FieldValue } from "./deps.js";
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

/** 網站內建的小考圖片和音檔（site/public/qmedia/<考卷>/），和網站放在一起，不用 Storage */
export const QMEDIA = /^\/qmedia\/[a-z0-9-]+\/[\w.-]+\.(jpg|png|webp|mp3)$/;
/** 老師送來的內容只留認得的欄位；圖片和音檔只能是我們自己存的檔案 */
export function cleanQuestion(raw, mediaOk = () => true) {
  if (!isObj(raw) || !Object.hasOwn(TYPES, raw.type)) throw fail("bad-format");
  const { type } = raw, media = (m) => { if (!isObj(m) || typeof m.url !== "string") return null; if (m.url.length > 600 || !(QMEDIA.test(m.url) || mediaOk(m.url))) throw fail("bad-media"); return { url: m.url, alt: text(m.alt, 120) }; };
  const q = { type, book: BOOKS.some(([b]) => b === raw.book) ? raw.book : "", unit: "", prompt: text(raw.prompt, 300), passage: text(raw.passage, 2000), image: media(raw.image), audio: null,
    fullEn: text(raw.fullEn), fullZh: text(raw.fullZh), explainZh: text(raw.explainZh, 600), explainEn: text(raw.explainEn, 600), tipZh: text(raw.tipZh), source: text(raw.source, 200) };
  if (unitsOf(q.book).some(([u]) => u === raw.unit)) q.unit = raw.unit;
  if (Object.hasOwn(CATS, raw.cat ?? "")) q.cat = raw.cat;
  const a = media(raw.audio); if (a) q.audio = { url: a.url, how: raw.audio.how === "file" ? "file" : "tts", text: text(raw.audio.text, 600), voice: raw.audio.voice === "Puck" ? "Puck" : "Leda" };
  if (type === "choice" || type === "listen") { q.options = list(raw.options, 4, (o) => ({ text: text(o?.text, 200), why: text(o?.why, 300), image: media(o?.image) })); q.answer = Number.isInteger(raw.answer) && raw.answer >= 0 && raw.answer < q.options.length ? raw.answer : -1; }
  if (type === "fill" || (type === "drag" && raw.mode === "blank")) q.text = text(raw.text, 800);
  if (type === "drag") { if (!Object.hasOwn(DRAGS, raw.mode)) throw fail("bad-format"); q.mode = raw.mode; if (raw.mode !== "order") q.extra = list(raw.extra, 4, (t) => text(t, 60)).filter(Boolean); }
  if (type === "drag" && raw.mode === "order") { q.order = text(raw.order, 300); q.also = list(raw.also, 3, (s) => text(s, 300)).filter(Boolean); }
  if (type === "drag" && raw.mode === "match") q.pairs = list(raw.pairs, 4, (p) => ({ text: text(p?.text, 60), image: media(p?.image) }));
  if (type === "drag" && raw.mode === "label") { // 標籤題：空框位置是圖的比例（0–1），ratio＝圖的寬÷高
    const n01 = (v) => (Number.isFinite(v) ? Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000 : 0);
    q.labels = list(raw.labels, LABEL_MAX, (l) => ({ x: n01(l?.x), y: n01(l?.y), w: n01(l?.w), h: n01(l?.h), text: text(l?.text, 60) }));
    q.ratio = Number.isFinite(raw.ratio) ? Math.round(Math.min(4, Math.max(0.25, raw.ratio)) * 10000) / 10000 : 0;
  }
  if (type === "spell") { q.word = text(raw.word, 40); q.tiles = list(raw.tiles, 12, (t) => text(t, 20)).filter(Boolean); if (raw.mode === "letters") { q.mode = "letters"; q.extra = list(raw.extra, 4, (t) => text(t, 1)).filter((c) => /^[A-Za-z]$/.test(c)); } }
  if (type === "speak") q.sentence = text(raw.sentence, 200);
  if ((q.mode === "order" && parseOrder(q.order).length > MARK_LIMIT) || JSON.stringify(q).length > 12000) throw fail("bad-format");
  return q;
}

/** 這個班級、這位學生現在可以抽到的題目 */
/** cats＝{ "HWG5-U4": ["word", "pattern"] }：那個單元只開這幾類學習內容（沒寫＝全部） */
/** 這一班現在指派的單元：過了截止時間（unitsUntil）就當作沒有指派 */
export const unitsNow = (cls, now) => (isOver(cls.get("unitsUntil"), now) ? [] : cls.get("units"));
export function poolOf(live, { grade, units, typesOff, cats, speakOk, not }) {
  const off = new Set(typesOff ?? []), can = live.filter((x) => x.id !== not && (speakOk || x.type !== "speak")), on = can.filter((x) => !off.has(x.type));
  const set = new Set(units ?? []), only = (k, x) => !Array.isArray(cats?.[k]) || cats[k].includes(x.cat);
  const mine = on.filter((x) => { const k = `${x.book}-${x.unit}`; return set.has(k) && only(k, x); });
  if (mine.length) return mine;
  const same = on.filter((x) => gradeOf(x.book) === grade); // 還沒指派（或指派的單元沒有題目）：這個年級的全部題目
  return same.length ? same : on.length ? on : can;
}

/** papers＝線上小考（data/papers.js）：考卷的題目也放進題庫（地圖抽得到），第一次用到時補進資料庫；practice＝老師審定的練習題（data/practice.js），一樣補進去 */
/** bulk＝{ key, version, questions }：大批題目（翰林光碟題庫 1,160 題）。不要每台伺服器開機都逐題檢查（會讀 1,000 多次資料庫），
 *  改成 config/bank 記下匯入過的版本（imports.<key>），版本不同才匯入一次；已經有的題目（老師可能改過）不覆蓋 */
export function createBank({ db, questions, seed, papers = [], practice = [], bulk = null, log = console }) {
  const extra = [...papers.flatMap((p) => p.questions ?? []), ...practice];
  const many = bulk?.questions?.length ? bulk : null;
  if (questions) { // 測試用：固定的題庫，不讀資料庫
    const all = new Map([...questions, ...extra, ...(many?.questions ?? [])].map((x) => [x.id, fromLegacy(x)])), live = [...all.values()];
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
  // 小考的題目：每個執行個體檢查一次，資料庫沒有的才建（老師改過的不覆蓋），有新建就讓大家重新載入
  let paperCheck = null, paperDone = false;
  async function addPapers() {
    if (!extra.length) return;
    const snaps = await db.getAll(...extra.map((x) => col.doc(x.id))), missing = extra.filter((_, i) => !snaps[i].exists);
    for (const { id, quiz: _q, ...pub } of missing) await col.doc(id).create({ status: "live", pub, edit: null, tried: true, createdAt: 0, updatedAt: 0 }).catch((e) => { if (e.code !== 6) throw e; });
    if (missing.length) { await ref.set({ v: FieldValue.increment(1) }, { merge: true }); log.info?.(`bank: added ${missing.length} quiz questions`); }
  }
  let bulkCheck = null;
  async function addBulk() {
    const w = db.bulkWriter(); let made = 0;
    w.onWriteError((e) => e.code !== 6 && e.failedAttempts < 3); // 6＝已經有了，不覆蓋
    for (const { id, ...pub } of many.questions) w.create(col.doc(id), { status: "live", pub, edit: null, tried: true, createdAt: 0, updatedAt: 0 }).then(() => { made++; }, (e) => { if (e.code !== 6) throw e; });
    await w.close();
    await ref.set({ v: FieldValue.increment(1), imports: { [many.key]: many.version } }, { merge: true });
    log.info?.(`bank: ${many.key} ${many.version} added ${made} of ${many.questions.length}`);
  }
  async function fresh() {
    let snap = await ref.get(), v = snap.get("v");
    if (v === undefined) { await plant(); snap = await ref.get(); v = snap.get("v"); }
    if (many && snap.get("imports")?.[many.key] !== many.version) { await (bulkCheck ??= addBulk().finally(() => { bulkCheck = null; })); v = (await ref.get()).get("v"); }
    if (!paperDone) { await (paperCheck ??= addPapers().then(() => { paperDone = true; }).finally(() => { paperCheck = null; })); v = (await ref.get()).get("v"); }
    if (got?.v !== v) { loading ??= load(v).finally(() => { loading = null; }); await loading; }
    return got;
  }
  return { fresh, ref, col };
}
