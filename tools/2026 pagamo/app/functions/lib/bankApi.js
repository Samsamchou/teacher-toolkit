// 老師的題庫：列表、存草稿、發布、停用、指派單元、上傳圖片和音檔、自動產生語音
import { cleanUntil } from "../shared/until.js";
import { randomBytes } from "node:crypto";
import { FieldValue } from "./deps.js";
import { fail } from "./errors.js";
import { teacherOf, needCls, isObj } from "./guard.js";
import { cleanQuestion } from "./bank.js";
import { okAudio, schoolDay } from "./speakApi.js";
import { classDocId } from "../shared/rules.js";
import { TYPES, BOOKS, CATS, unitsOf, problems, SPEAK_SCHOOL_DAILY } from "../shared/qtypes.js";

const ID = /^[A-Za-z0-9_-]{3,40}$/;
const UNIT_KEYS = new Set(BOOKS.flatMap(([b]) => unitsOf(b).map(([u]) => `${b}-${u}`)));

export function bankApi(ctx) {
  const { db, bank } = ctx, guard = (a) => teacherOf(a, ctx.teacherEmails());
  const clean = (q) => cleanQuestion(q, (u) => !!ctx.media?.ok(u));
  const ref = (id) => { if (typeof id !== "string" || !ID.test(id)) throw fail("bad-format"); return db.doc(`questions/${id}`); };
  // 老師看到的是「改到一半的版本」；學生用的還是已發布的 pub
  const view = (id, d, s) => ({ id, ...(d.edit ?? d.pub), status: d.status, changed: d.status === "live" && !!d.edit, tried: d.tried === true, updatedAt: d.updatedAt ?? 0, answered: s?.answered ?? 0, right: s?.right ?? 0 });
  const bump = (t) => t.set(db.doc("config/bank"), { v: FieldValue.increment(1) }, { merge: true });

  async function teacherBank(_d, a) {
    guard(a);
    await bank.fresh(); // 第一次打開時，先把原本的 70 題搬進來
    const [qs, stats, day] = await Promise.all([db.collection("questions").get(), db.collection("qstats").get(), schoolDay(db, ctx.now()).get()]);
    const by = new Map(stats.docs.map((d) => [d.id, d.data()]));
    // 今天全校口說 AI 評分幾次（老師 12/14：要看得到，方便盯費用）
    const speak = { on: !!ctx.voice?.judge, today: day.get("speak") ?? 0, limit: SPEAK_SCHOOL_DAILY };
    return { speak, questions: qs.docs.map((d) => view(d.id, d.data(), by.get(d.id))).sort((x, y) => y.updatedAt - x.updatedAt || (x.id < y.id ? -1 : 1)) };
  }

  async function write(d, a, publish) {
    guard(a);
    if (!isObj(d)) throw fail("bad-format");
    const q = clean(d.q), tried = d.tried === true, id = d.id ?? `q_${randomBytes(9).toString("base64url")}`, r = ref(id), now = ctx.now();
    if (publish) { const miss = problems(q); if (miss.length || !tried) throw fail("not-ready", { miss }); }
    await bank.fresh();
    return ctx.tx(async (t) => {
      const old = (await t.get(r)).data();
      if (d.id !== undefined && !old) throw fail("no-such-question");
      const doc = publish ? { status: "live", pub: q, edit: null } : { status: old?.status ?? "draft", pub: old?.pub ?? null, edit: q };
      const next = { ...doc, tried, createdAt: old?.createdAt ?? now, updatedAt: now };
      t.set(r, next);
      if (publish) bump(t);
      return { question: view(id, next) };
    });
  }
  const teacherQuestionSave = (d, a) => write(d, a, false), teacherQuestionPublish = (d, a) => write(d, a, true);

  // 停用：學生抽不到，紀錄和錯題本都還在。恢復：回到停用之前的樣子
  async function teacherQuestionState(d, a) {
    guard(a);
    const r = ref(d?.id);
    if (typeof d.off !== "boolean") throw fail("bad-format");
    return ctx.tx(async (t) => {
      const old = (await t.get(r)).data();
      if (!old) throw fail("no-such-question");
      const status = d.off ? "off" : old.pub ? "live" : "draft";
      t.update(r, { status, updatedAt: ctx.now() });
      if (old.pub) bump(t);
      return { question: view(d.id, { ...old, status, updatedAt: ctx.now() }) };
    });
  }

  async function teacherAssign(d, a) {
    guard(a);
    const { units, typesOff } = isObj(d) ? d : {};
    if (!Array.isArray(units) || units.length > UNIT_KEYS.size || !units.every((u) => UNIT_KEYS.has(u))) throw fail("bad-units");
    if (!Array.isArray(typesOff) || !typesOff.every((k) => typeof k === "string" && Object.hasOwn(TYPES, k)) || new Set(typesOff).size >= Object.keys(TYPES).length) throw fail("bad-format");
    // 每個單元開哪幾類學習內容：沒寫或全開＝不限
    const raw = isObj(d.cats) ? d.cats : {}, cats = {};
    for (const [k, l] of Object.entries(raw)) {
      if (!units.includes(k) || !Array.isArray(l) || !l.every((c) => typeof c === "string" && Object.hasOwn(CATS, c))) throw fail("bad-format");
      const set = [...new Set(l)]; if (set.length && set.length < Object.keys(CATS).length) cats[k] = set;
    }
    // 截止時間 unitsUntil：過了以後學生回到「這個年級的全部題目」；沒有指派單元就不需要期限
    const r = db.doc(`classes/${classDocId(await ctx.year(), needCls(d.cls))}`), now = ctx.now();
    return ctx.tx(async (t) => {
      const c = await t.get(r); if (!c.exists) throw fail("no-class");
      const unitsUntil = units.length ? cleanUntil(d.until, c.get("unitsUntil") ?? null, now) : null; if (unitsUntil === undefined) throw fail("bad-until");
      const v = { units: [...new Set(units)], typesOff: [...new Set(typesOff)], cats, unitsUntil }; t.update(r, v); return v;
    });
  }

  async function teacherUpload(d, a) {
    guard(a);
    if (!ctx.media || typeof d?.data !== "string" || d.data.length > 14e6) throw fail("bad-media");
    return ctx.media.save(Buffer.from(d.data, "base64"));
  }
  async function teacherSpeak(d, a) {
    guard(a);
    const text = typeof d?.text === "string" ? d.text.trim() : "";
    if (!text || text.length > 600 || !/[A-Za-z]/.test(text)) throw fail("bad-format");
    let file = null;
    try { file = await ctx.voice.speak({ text, voice: d.voice === "Puck" ? "Puck" : "Leda" }); } catch (e) { ctx.log.warn(`speak: ${e?.message ?? e}`); }
    if (!file || !ctx.media) throw fail("no-voice");
    return ctx.media.save(file);
  }
  // 口說題的試答：和學生用同一個評分
  async function teacherJudge(d, a) {
    guard(a);
    const { audio, mime, sentence } = isObj(d) ? d : {};
    if (!okAudio(audio, mime) || typeof sentence !== "string" || !sentence.trim() || sentence.length > 200) throw fail("bad-format");
    let v = null;
    try { v = await ctx.voice.judge({ audio, mime: mime.split(";")[0], sentence }); } catch (e) { ctx.log.warn(`judge: ${e?.message ?? e}`); }
    if (!v) throw fail("no-voice");
    return { score: Math.round(v.score), heard: v.heard };
  }
  return { teacherJudge, teacherBank, teacherQuestionSave, teacherQuestionPublish, teacherQuestionState, teacherAssign, teacherUpload, teacherSpeak };
}
