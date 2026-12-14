// 線上小考（測驗模式）：老師派考卷給班級 → 學生在限時內作答、交卷 → 成績取最高分、第一次交卷發獎勵、錯的題目進錯題本。
// 不扣能量、不佔地。老師也可以試考（不記分）。資料：
//   classes/{班}/tests/{考卷}            派考設定 { paperId, on, minutes, maxTries(0＝不限), reward, until(截止時間，毫秒；null＝沒有期限) }
//   classes/{班}/tests/{考卷}/takers/{uid} 每位學生 { seat, tries, best, active(進行中的卷) , rewarded }
//   testRuns/{runId}                      一次作答 { uid, classDoc, paperId, endsAt, qorder, orders, answers, done, result }
import { isOver, cleanUntil } from "../shared/until.js";
import { randomBytes } from "node:crypto";
import { fail } from "./errors.js";
import { studentOf, checkSession, teacherOf, needCls, str } from "./guard.js";
import { FieldValue } from "./deps.js";
import { classDocId } from "../shared/rules.js";
import { ITEMS, RARITY, ENVELOPES } from "../shared/items.js";
import { loadBag, addItem, pickWeighted, rollItem } from "./items.js";
import { questionOf, maxOf, newRun, publicPaper, cleanAnswers, scoreRun, reviewOf, summaryOf, GRACE_MS } from "./papers.js";

export const REWARD_COINS = ENVELOPES.map((e) => e.coins); // 紅包可以選的面額：10、20、50、100
const RUN_ID = /^[A-Za-z0-9_-]{20}$/;

/** 老師送來的獎勵設定：紅包（面額）或道具（哪一種或隨機），數量 1–5 */
export function cleanReward(r) {
  if (r == null) return null;
  const qty = r.qty;
  if (!Number.isInteger(qty) || qty < 1 || qty > 5) throw fail("bad-format");
  if (r.kind === "envelope" && REWARD_COINS.includes(r.coins)) return { kind: "envelope", coins: r.coins, qty };
  if (r.kind === "item" && (r.item === "random" || Object.hasOwn(ITEMS, r.item))) return { kind: "item", item: r.item, qty };
  throw fail("bad-format");
}
/** 發獎勵（直接改 bag）。回傳學生看到的獎勵清單 */
export function giveReward(bag, rw, now, randomInt) {
  if (rw.kind === "envelope") { bag.coins += rw.coins * rw.qty; return { kind: "envelope", coins: rw.coins * rw.qty, each: rw.coins, qty: rw.qty }; }
  const got = [];
  for (let i = 0; i < rw.qty; i++) {
    const id = rw.item === "random" ? rollItem(pickWeighted(Object.entries(RARITY).map(([k, v]) => [k, v.weight]), randomInt), now, randomInt) : rw.item;
    got.push(addItem(bag, id, now));
  }
  return { kind: "item", items: got };
}

export function testApi(ctx) {
  const { db } = ctx, papers = ctx.papers ?? [];
  const paperOf = (id) => papers.find((p) => p.id === id) ?? null;
  const runRef = (id) => db.doc(`testRuns/${id}`);
  const testRef = (classDoc, pid) => db.doc(`classes/${classDoc}/tests/${pid}`);
  const takerRef = (classDoc, pid, uid) => db.doc(`classes/${classDoc}/tests/${pid}/takers/${uid}`);
  const needRun = (id) => { if (typeof id !== "string" || !RUN_ID.test(id)) throw fail("bad-format"); return id; };

  /** 學生或老師（老師＝試考） */
  async function whoOf(auth) {
    if (auth?.token?.role === "student") { const me = studentOf(auth); checkSession(me, await db.doc(`accounts/${me.accountId}`).get()); return me; }
    return { ...teacherOf(auth, ctx.teacherEmails()), teacher: true };
  }
  async function qOfPaper(paper) { return questionOf(paper, (await ctx.bank.fresh()).all); }

  /** 畫面要的試卷：題目、截止時間、已經存的答案 */
  async function viewOf(run, id) {
    const paper = paperOf(run.paperId), qOf = await qOfPaper(paper);
    return { runId: id, trial: !!run.trial, title: paper.title, minutes: Math.round((run.endsAt - run.startedAt) / 60000), endsAt: run.endsAt, max: maxOf(paper),
      sections: publicPaper(paper, run, qOf), answers: run.answers ?? {} };
  }

  /** 結束一份卷（交卷、時間到、或下次登入時補交）：判分、更新最高分、第一次交卷發獎勵、寫進錯題本 */
  async function closeRun(id, me, raw) {
    const now = ctx.now(), snap0 = await runRef(id).get(), r0 = snap0.data();
    if (!r0 || (me && r0.uid !== me.uid)) throw fail("no-run");
    const paper = paperOf(r0.paperId);
    if (!paper) throw fail("no-paper");
    const qOf = await qOfPaper(paper);
    let stats = null;
    const out = await ctx.tx(async (t) => {
      stats = null;
      const rs = await t.get(runRef(id)), r = rs.data();
      if (r.done) return { r, again: true };
      const late = now > r.endsAt + GRACE_MS, answers = { ...r.answers, ...(raw && !late ? cleanAnswers(r, qOf, raw) : {}) };
      const scored = scoreRun(paper, r, answers, qOf), result = summaryOf(scored);
      const fin = { done: true, submittedAt: now, late: now > r.endsAt + GRACE_MS, answers, result, score: result.score };
      if (r.trial) { t.update(runRef(id), fin); return { r: { ...r, ...fin } }; }
      const tRef = takerRef(r.classDoc, r.paperId, r.uid), bRef = db.doc(`bags/${r.uid}`);
      const [tk, as, bs] = await t.getAll(tRef, testRef(r.classDoc, r.paperId), bRef);
      const k = tk.data() ?? {}, better = !(k.best >= result.score), first = !k.rewarded, rw = as.get("reward") ?? null;
      let reward = null;
      if (first && rw) { const bag = loadBag(bs.data(), { uid: r.uid, classDoc: r.classDoc }); reward = giveReward(bag, rw, now, ctx.randomInt); t.set(bRef, bag); }
      t.set(tRef, { uid: r.uid, sid: r.sid, seat: r.seat, tries: (k.tries ?? 0) + 1, lastRun: id, lastScore: result.score, lastAt: now, active: k.active === id ? null : k.active ?? null,
        ...(better ? { best: result.score, bestListen: result.listen, bestRead: result.read, bestRun: id, bestAt: now } : {}),
        ...(first ? { rewarded: true, reward, firstScore: result.score, firstAt: now } : {}) }, { merge: true });
      t.update(runRef(id), { ...fin, reward, best: better });
      // 錯題本、題庫的答對率：每一題記一筆作答紀錄（mode＝test，不是地圖上的格子）
      scored.items.forEach((it, i) => t.create(db.doc(`attempts/${id}_${i}`), { uid: r.uid, sid: r.sid, classDoc: r.classDoc, questionId: it.id, type: qOf(it.id).type, mode: "test", test: r.paperId,
        answer: it.answer, order: r.orders[it.id], correct: it.ok, at: now, result: null }));
      stats = scored.items;
      return { r: { ...r, ...fin, reward, best: better } };
    });
    if (stats) { // 交易成功後才記；記失敗不影響學生
      const b = db.batch();
      for (const it of stats) b.set(db.doc(`qstats/${it.id}`), { answered: FieldValue.increment(1), right: FieldValue.increment(it.ok ? 1 : 0) }, { merge: true });
      await b.commit().catch((e) => ctx.log.warn(`qstats: ${e?.message}`));
    }
    return out.r;
  }
  /** 交卷後的成績＋詳解 */
  async function resultOf(r, id) {
    const paper = paperOf(r.paperId), qOf = await qOfPaper(paper), each = new Map(paper.sections.flatMap((s) => s.items.map((q) => [q, s.each]))),
      scored = { ...r.result, items: r.result.items.map((i) => ({ ...i, max: each.get(i.id) ?? 0, blank: i.answer == null })) };
    let best = null;
    if (!r.trial) { const k = (await takerRef(r.classDoc, r.paperId, r.uid).get()).data() ?? {}; best = { score: k.best ?? r.result.score, tries: k.tries ?? 1 }; }
    return { runId: id, trial: !!r.trial, title: paper.title, score: r.result.score, listen: r.result.listen, read: r.result.read, max: r.result.max, right: r.result.right, count: r.result.count,
      reward: r.reward ?? null, late: !!r.late, best, submittedAt: r.submittedAt, sections: reviewOf(paper, r, scored, qOf) };
  }

  // ── 學生 ──
  /** 我的小考：老師開放的考卷、我考了幾次、最高分、有沒有正在寫的卷（時間過了就先幫他交卷） */
  async function myTests(_d, auth) {
    const me = await whoOf(auth); if (me.teacher) throw fail("not-student");
    const snap = await db.collection(`classes/${me.classDoc}/tests`).where("on", "==", true).get(), now = ctx.now(), out = [];
    for (const d of snap.docs) {
      const paper = paperOf(d.id); if (!paper) continue;
      let k = (await takerRef(me.classDoc, d.id, me.uid).get()).data() ?? {};
      if (k.active) {
        const r = (await runRef(k.active).get()).data();
        if (r && !r.done && now > r.endsAt + GRACE_MS) { await closeRun(k.active, me, null); k = (await takerRef(me.classDoc, d.id, me.uid).get()).data() ?? {}; }
      }
      const a = d.data(), tries = k.tries ?? 0;
      out.push({ until: a.until ?? null, over: isOver(a.until, now), id: d.id, title: paper.title, minutes: a.minutes, count: paper.sections.reduce((n, s) => n + s.items.length, 0), max: maxOf(paper), maxTries: a.maxTries ?? 0,
        tries, triesLeft: a.maxTries ? Math.max(0, a.maxTries - tries) : null, best: k.best ?? null, bestListen: k.bestListen ?? null, bestRead: k.bestRead ?? null,
        lastRun: k.lastRun ?? null, bestRun: k.bestRun ?? null, active: k.active ?? null, reward: a.reward ?? null, rewarded: !!k.rewarded });
    }
    return { tests: out };
  }

  /** 開始（或接著寫）一份卷。學生傳 testId；老師試考傳 paperId */
  async function testStart(d, auth) {
    const me = await whoOf(auth), now = ctx.now();
    if (me.teacher) {
      const paper = paperOf(d?.paperId); if (!paper) throw fail("no-paper");
      const id = randomBytes(15).toString("base64url"), run = { uid: me.uid, trial: true, paperId: paper.id, classDoc: null, startedAt: now, endsAt: now + paper.minutes * 60000, ...newRun(paper, await qOfPaper(paper), ctx.randomInt), answers: {}, done: false };
      await runRef(id).create(run);
      return viewOf(run, id);
    }
    const pid = d?.testId; if (!str(pid, 60) || !paperOf(pid)) throw fail("no-paper");
    const as = (await testRef(me.classDoc, pid).get()).data();
    if (!as?.on) throw fail("test-closed");
    const tRef = takerRef(me.classDoc, pid, me.uid), k0 = (await tRef.get()).data() ?? {};
    if (k0.active) { // 已經有一份在寫：時間還沒到就接著寫，到了就先交掉（過了截止時間也讓他把這一份寫完）
      const r = (await runRef(k0.active).get()).data();
      if (r && !r.done && now <= r.endsAt + GRACE_MS) return viewOf(r, k0.active);
      if (r && !r.done) await closeRun(k0.active, me, null);
    }
    if (isOver(as.until, now)) throw fail("test-over"); // 過了截止時間：不能再開始新的一次
    const paper = paperOf(pid), qOf = await qOfPaper(paper), id = randomBytes(15).toString("base64url");
    const run = { uid: me.uid, sid: me.sid, seat: me.seat, classDoc: me.classDoc, paperId: pid, trial: false, startedAt: now, endsAt: now + as.minutes * 60000, ...newRun(paper, qOf, ctx.randomInt), answers: {}, done: false };
    const got = await ctx.tx(async (t) => {
      const k = (await t.get(tRef)).data() ?? {};
      if (k.active) { const r = (await t.get(runRef(k.active))).data(); if (r && !r.done) return { r, id: k.active }; } // 同時按兩次：用先開的那份
      if (as.maxTries && (k.tries ?? 0) >= as.maxTries) throw fail("test-no-tries");
      t.create(runRef(id), run); t.set(tRef, { uid: me.uid, sid: me.sid, seat: me.seat, active: id, startedAt: now }, { merge: true });
      return { r: run, id };
    });
    return viewOf(got.r, got.id);
  }
  /** 作答中自動存檔（換題、每 20 秒）。時間過了就不收 */
  async function testSave(d, auth) {
    const me = await whoOf(auth), id = needRun(d?.runId), now = ctx.now();
    const r = (await runRef(id).get()).data();
    if (!r || r.uid !== me.uid) throw fail("no-run");
    if (r.done) throw fail("test-done");
    if (now > r.endsAt + GRACE_MS) throw fail("test-time-up");
    const qOf = await qOfPaper(paperOf(r.paperId)), clean = cleanAnswers(r, qOf, d?.answers);
    if (Object.keys(clean).length) await runRef(id).update(Object.fromEntries(Object.entries(clean).map(([k, v]) => [`answers.${k}`, v])));
    return { saved: Object.keys(clean).length, endsAt: r.endsAt };
  }
  /** 交卷（按交卷或時間到）。同一份重送＝回傳同樣的成績 */
  async function testSubmit(d, auth) {
    const me = await whoOf(auth), id = needRun(d?.runId);
    const r = await closeRun(id, me, d?.answers ?? null);
    return resultOf(r, id);
  }
  /** 看以前交過的卷 */
  async function testResult(d, auth) {
    const me = await whoOf(auth), id = needRun(d?.runId), r = (await runRef(id).get()).data();
    if (!r || r.uid !== me.uid || !r.done) throw fail("no-run");
    return resultOf(r, id);
  }

  // ── 老師 ──
  const guard = (a) => teacherOf(a, ctx.teacherEmails());
  /** 測驗題庫：所有考卷（含題目和答案，老師看得到）＋每個班的派考狀態 */
  async function teacherPapers(_d, a) {
    guard(a);
    const year = await ctx.year(), { all } = await ctx.bank.fresh();
    const cls = (await db.collection("classes").get()).docs.filter((x) => x.id.startsWith(`${year}_`));
    const out = [];
    for (const p of papers) {
      const qOf = questionOf(p, all), given = [];
      for (const c of cls) { const t = (await testRef(c.id, p.id).get()).data(); if (t) given.push({ cls: c.get("cls"), on: !!t.on, minutes: t.minutes, maxTries: t.maxTries ?? 0, reward: t.reward ?? null, until: t.until ?? null }); }
      out.push({ id: p.id, title: p.title, book: p.book, unit: p.unit, minutes: p.minutes, max: maxOf(p), count: p.sections.reduce((n, s) => n + s.items.length, 0),
        sections: p.sections.map((s) => ({ id: s.id, part: s.part, no: s.no, title: s.title, zh: s.zh, each: s.each, partial: !!s.partial, items: s.items.map(qOf).filter(Boolean) })),
        classes: given.sort((x, y) => x.cls.localeCompare(y.cls)) });
    }
    return { papers: out, classes: cls.map((c) => c.get("cls")).sort() };
  }
  /** 派考（或關閉、改設定）：時間 10–90 分鐘、重考上限 0（不限）–10、獎勵 */
  async function teacherTestAssign(d, a) {
    guard(a);
    const id = classDocId(await ctx.year(), needCls(d?.cls)), paper = paperOf(d?.paperId);
    if (!paper) throw fail("no-paper");
    const minutes = d.minutes ?? paper.minutes, maxTries = d.maxTries ?? 0;
    if (!Number.isInteger(minutes) || minutes < 10 || minutes > 90 || !Number.isInteger(maxTries) || maxTries < 0 || maxTries > 10 || typeof d.on !== "boolean") throw fail("bad-format");
    const reward = cleanReward(d.reward);
    if (!(await db.doc(`classes/${id}`).get()).exists) throw fail("no-class");
    const now = ctx.now(), until = cleanUntil(d.until, (await testRef(id, paper.id).get()).get("until") ?? null, now);
    if (until === undefined) throw fail("bad-until");
    const v = { paperId: paper.id, on: d.on, minutes, maxTries, reward, until, updatedAt: now };
    await testRef(id, paper.id).set(v, { merge: true });
    return { cls: d.cls, ...v };
  }
  /** 成績報表：全班每個座號（沒考的也列出來）、每一題的答對率（用每個人最高分那一次） */
  async function teacherTestReport(d, a) {
    guard(a);
    const id = classDocId(await ctx.year(), needCls(d?.cls)), paper = paperOf(d?.paperId), now = ctx.now();
    if (!paper) throw fail("no-paper");
    let takers = await db.collection(`classes/${id}/tests/${paper.id}/takers`).get();
    // 時間過了還沒交的卷：先幫他交掉，報表才完整
    let closed = 0;
    for (const t of takers.docs) {
      const act = t.get("active"); if (!act) continue;
      const r = (await runRef(act).get()).data();
      if (r && !r.done && now > r.endsAt + GRACE_MS) { await closeRun(act, null, null); closed++; }
    }
    if (closed) takers = await db.collection(`classes/${id}/tests/${paper.id}/takers`).get();
    const accounts = await db.collection("accounts").where("classDoc", "==", id).select("sid").get();
    const by = new Map(takers.docs.map((t) => [t.get("seat"), t.data()]));
    const seats = [...new Set([...accounts.docs.map((x) => Number(x.get("sid").slice(3))), ...by.keys()])].filter(Number.isInteger).sort((x, y) => x - y);
    const rows = seats.map((seat) => { const k = by.get(seat) ?? {}; return { seat, tries: k.tries ?? 0, best: k.best ?? null, listen: k.bestListen ?? null, read: k.bestRead ?? null, first: k.firstScore ?? null, last: k.lastScore ?? null, bestAt: k.bestAt ?? null, lastAt: k.lastAt ?? null, writing: !!k.active }; });
    const best = takers.docs.map((t) => t.get("bestRun")).filter(Boolean), runs = best.length ? await db.getAll(...best.map(runRef)) : [];
    const qOf = questionOf(paper, (await ctx.bank.fresh()).all), tally = new Map();
    for (const r of runs) for (const it of r.get("result")?.items ?? []) { const v = tally.get(it.id) ?? { right: 0, n: 0 }; v.n++; if (it.ok) v.right++; tally.set(it.id, v); }
    const items = paper.sections.flatMap((s) => s.items.map((qid, i) => { const v = tally.get(qid) ?? { right: 0, n: 0 }, x = qOf(qid); return { id: qid, sec: s.id, part: s.part, no: `${s.part === "listen" ? "聽" : "讀"}${s.no}-${i + 1}`, title: s.title, type: x?.type, mode: x?.mode ?? null, right: v.right, n: v.n }; }));
    const done = rows.filter((r) => r.best != null);
    return { cls: d.cls, paperId: paper.id, title: paper.title, max: maxOf(paper), rows, items,
      avg: done.length ? Math.round((done.reduce((s, r) => s + r.best, 0) / done.length) * 10) / 10 : null, taken: done.length };
  }
  return { myTests, testStart, testSave, testSubmit, testResult, teacherPapers, teacherTestAssign, teacherTestReport };
}
