// 口說：錄音 → AI 評分 → 和其他題型一樣結算。錄音只在記憶體裡，評完就丟掉，不存檔。
// 麥克風壞掉、沒有聲音、AI 沒回應 → 自動換一題，不扣能量、不算次數；一天滿 3 次，今天就不再出口說題
import { unitsNow } from "./bank.js";
import { fail } from "./errors.js";
import { studentOf, checkSession, isObj, ATTEMPT_ID } from "./guard.js";
import { FieldValue } from "./deps.js";
import { boardOf, blank } from "./board.js";
import { taipeiDay } from "./items.js";
import { poolOf } from "./bank.js";
import { energyNow } from "../shared/rules.js";
import { SPEAK_PASS, SPEAK_DAILY, SPEAK_BROKEN, SPEAK_SCHOOL_DAILY } from "../shared/qtypes.js";

const MAX_AUDIO = 900000; // base64 字數；10 秒的錄音大約 20 萬
const JUDGE_LOCK_MS = 45000; // 同一題正在評分時，重送的先等
const MIME = /^audio\/(webm|ogg|mp4|wav)(;codecs=[\w.-]+)?$/;

export const okAudio = (audio, mime) => typeof mime === "string" && MIME.test(mime) && typeof audio === "string" && audio.length >= 200 && audio.length <= MAX_AUDIO && /^[A-Za-z0-9+/]+={0,2}$/.test(audio);
/** 今天用掉幾次、壞掉幾次 */
export const speakToday = (s, now) => (s?.day === taipeiDay(now) ? { used: s.used ?? 0, broken: s.broken ?? 0 } : { used: 0, broken: 0 });
export const canSpeak = (s, now, school) => { const n = speakToday(s, now); return n.used < SPEAK_DAILY && n.broken < SPEAK_BROKEN && school < SPEAK_SCHOOL_DAILY; };
export const schoolDay = (db, now) => db.doc(`daily/${taipeiDay(now)}`);

export function speakApi(ctx, { finish }) {
  const { db } = ctx, { refs, tileRef, newQuestion, questionReply } = boardOf(ctx);
  const count = (me, s, now, add) => { const n = speakToday(s, now); return { uid: me.uid, day: taipeiDay(now), used: n.used + (add.used ?? 0), broken: n.broken + (add.broken ?? 0) }; };

  // 換成不是口說的題目：同一塊地、已付的能量和準備好的道具都照舊
  async function swap(me, attemptId, broken) {
    const R = refs(me), { live } = await ctx.bank.fresh();
    return ctx.tx(async (t) => {
      const now = ctx.now(), [acc, pSnap, pend, cls, sSnap] = await t.getAll(R.account, R.player, R.pending, R.cls, R.speak);
      checkSession(me, acc);
      const d = pend.data();
      if (!pSnap.exists) throw fail("not-entered");
      if (d?.attemptId !== attemptId || d.x?.type !== "speak") throw fail("no-attempt");
      const pool = poolOf(live, { grade: Number(me.sid[0]), units: unitsNow(cls, ctx.now()), typesOff: cls.get("typesOff"), cats: cls.get("cats"), speakOk: false });
      if (!pool.length) throw fail("no-question");
      const tile = (await t.get(tileRef(me, d.q, d.r))).data() ?? blank(d.q, d.r);
      const next = { ...d, ...newQuestion(d.recent ?? [], now, pool), judging: 0 };
      t.set(R.pending, next);
      if (broken) t.set(R.speak, count(me, sSnap.data(), now, { broken: 1 }));
      return { swapped: broken ? "mic" : "ai", next: questionReply(me, next, tile, energyNow(pSnap.data(), now)) };
    });
  }

  async function micBroken(data, auth) {
    const me = studentOf(auth), attemptId = isObj(data) ? data.attemptId : null;
    if (typeof attemptId !== "string" || !ATTEMPT_ID.test(attemptId)) throw fail("bad-format");
    return swap(me, attemptId, true);
  }

  async function submitSpeech(data, auth) {
    const me = studentOf(auth), R = refs(me), { attemptId, audio, mime, opId } = isObj(data) ? data : {};
    if (![attemptId, opId].every((s) => typeof s === "string" && ATTEMPT_ID.test(s)) || !okAudio(audio, mime)) throw fail("bad-format");
    // 1. 確認這一題還在，鎖住，避免重送時評兩次
    const start = await ctx.tx(async (t) => {
      const now = ctx.now(), [acc, pend, done] = await t.getAll(R.account, R.pending, db.doc(`attempts/${attemptId}`));
      checkSession(me, acc);
      if (done.exists) { if (done.get("uid") !== me.uid) throw fail("no-attempt"); return { result: done.get("result") }; }
      const d = pend.data();
      if (d?.attemptId !== attemptId || d.x?.type !== "speak") throw fail("no-attempt");
      if (d.retryChoice === opId) return { result: { retry: true, removed: [], ...d.heard } };
      if (d.expiresAt <= now) throw fail("expired");
      if (d.judging > now) throw fail("judging");
      t.update(R.pending, { judging: now + JUDGE_LOCK_MS });
      return { sentence: d.x.sentence };
    });
    if (start.result) return start.result;
    // 2. 評分（在交易外面，可能要幾秒）
    let v = null;
    try { v = await ctx.voice.judge({ audio, mime: mime.split(";")[0], sentence: start.sentence }); } catch (e) { ctx.log.warn(`judge: ${e?.message ?? e}`); }
    if (!v || !Number.isFinite(v.score)) return swap(me, attemptId, false);
    if (!String(v.heard ?? "").trim()) return swap(me, attemptId, true); // 完全沒聽到聲音
    const score = Math.max(0, Math.min(100, Math.round(v.score))), heard = String(v.heard).slice(0, 200);
    // 3. 結算，並記一次今天的口說
    const out = await finish(me, { attemptId, key: opId, verdict: { ok: score >= SPEAK_PASS, score, heard }, also: (t, s) => t.set(R.speak, count(me, s, ctx.now(), { used: 1 })) });
    await schoolDay(db, ctx.now()).set({ speak: FieldValue.increment(1) }, { merge: true }).catch((e) => ctx.log.warn(`daily: ${e?.message}`));
    return out;
  }
  return { micBroken, submitSpeech };
}
