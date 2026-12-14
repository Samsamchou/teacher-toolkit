// 線上小考（測驗模式）：派考、作答、部分給分、交卷、取最高分、獎勵只發一次、時間到補交、錯題本、報表、老師試考
// 考卷用 functions/data/papers.js（不入庫）；沒有這個檔就跳過
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createService } from "../../functions/lib/service.js";
import { needOf, toPublic } from "../../functions/shared/qtypes.js";
import { QUESTIONS, db, auth, world, clock, MIN, TEACHER, rejects, openClass, student, docOf, errors } from "./helpers.mjs";

const has = existsSync(new URL("../../functions/data/papers.js", import.meta.url));
const { PAPERS } = has ? await import("../../functions/data/papers.js") : { PAPERS: [] };
const svc = createService({ db, auth, world, seed: QUESTIONS, papers: PAPERS, teacherEmails: "teacher@example.com", now: () => clock.now(), log: { info() {}, warn() {}, error: (m) => { errors.push(m); console.error(m); } } });
const T = (n, d) => svc[n](d, TEACHER), S = (me, n, d) => svc[n](d, me.auth);
const P = PAPERS[0], X = new Map(P?.questions.map((x) => [x.id, x]));
/** 從學生看到的題目算出正確答案；wrong＝第幾格要放錯（-1＝全對；"all"＝整題錯） */
function answerFor(q, wrong = -1) {
  const x = X.get(q.id);
  if (x.type === "choice" || x.type === "listen") { const i = q.options.findIndex((o) => (o.text ?? o) === x.options[x.answer].text); return wrong === -1 ? i : (i + 1) % q.options.length; }
  const need = needOf(x);
  if (x.type === "fill") return need.map((w, i) => (i === wrong || wrong === "all" ? "zzz" : w.toUpperCase())); // 大小寫不計
  const used = new Set(), a = need.map((w) => { const i = q.cards.findIndex((c, k) => c === w && !used.has(k)); used.add(i); return i; });
  if (wrong === "all") return [...a].reverse();
  if (wrong >= 0) { const j = (wrong + 1) % a.length; [a[wrong], a[j]] = [a[j], a[wrong]]; } // 和下一格對調：兩格都錯
  return a;
}
const all = (view, tweak = {}) => Object.fromEntries(view.sections.flatMap((s) => s.questions.map((q) => [q.id, answerFor(q, tweak[q.id] ?? -1)])));
const pick = (view, sec, n = 0) => view.sections.find((s) => s.id === sec).questions[n];

test("線上小考：整份流程", { skip: !has && "沒有 data/papers.js" }, async () => {
  // 老師：測驗題庫看得到小考 A（45 題、聽力 54、讀寫 46）
  const { papers } = await T("teacherPapers");
  const pa = papers.find((p) => p.id === P.id);
  assert.equal(pa.count, 45); assert.deepEqual(pa.max, { listen: 54, read: 46, total: 100 });
  // 題目也放進題庫（地圖抽得到）：Spell the word 留著多餘字母、學習內容
  const { questions } = await T("teacherBank");
  const sp = questions.find((q) => q.id === "hwg5u4a_L4_1");
  assert.equal(sp.status, "live"); assert.equal(sp.mode, "letters"); assert.equal(sp.extra.length, 4); assert.equal(sp.cat, "word");
  // 老師改題目再發布：網站內建的圖音（/qmedia/）可以用，分類和多餘字母不會不見
  const saved = (await T("teacherQuestionSave", { id: sp.id, q: { ...sp, fullZh: "大象（老師改過）" }, tried: true })).question;
  assert.equal(saved.mode, "letters"); assert.equal(saved.extra.length, 4); assert.equal(saved.cat, "word"); assert.match(saved.image.url, /^\/qmedia\//);

  await openClass("581", [1, 2, 3]);
  const [a, b] = [await student("58101"), await student("58102")];
  assert.deepEqual((await S(a, "myTests")).tests, []); // 還沒派考
  await rejects(T("teacherTestAssign", { cls: "581", paperId: P.id, on: true, minutes: 40, maxTries: 2, reward: { kind: "envelope", coins: 30, qty: 2 } }), "bad-format"); // 沒有 30 元紅包
  await rejects(T("teacherTestAssign", { cls: "581", paperId: P.id, on: true, minutes: 40, maxTries: 2, reward: { kind: "item", item: "guava", qty: 6 } }), "bad-format");
  await T("teacherTestAssign", { cls: "581", paperId: P.id, on: true, minutes: 40, maxTries: 2, reward: { kind: "envelope", coins: 20, qty: 2 } });

  // 學生：開始 → 45 題、大題順序固定、沒有答案
  const [t0] = (await S(a, "myTests")).tests;
  assert.equal(t0.count, 45); assert.equal(t0.triesLeft, 2); assert.equal(t0.best, null);
  const v = await S(a, "testStart", { testId: P.id });
  assert.deepEqual(v.sections.map((s) => s.id), ["L1", "L2", "L3", "LC", "L4", "L5", "L6", "L7", "R1", "R2", "R3", "R4", "R5", "R6"]);
  assert.equal(v.sections.flatMap((s) => s.questions).length, 45); assert.equal(v.endsAt - clock.now(), 40 * MIN);
  const raw = JSON.stringify(v);
  for (const k of ['"answer"', "explainZh", "fullEn", "road, rule, ride"]) assert.ok(!raw.includes(k), `試卷裡不能有 ${k}`);
  // 每個人的題目順序不一樣（45 題至少有一大題不同）
  const vb = await S(b, "testStart", { testId: P.id });
  assert.notDeepEqual(v.sections.map((s) => s.questions.map((q) => q.id)), vb.sections.map((s) => s.questions.map((q) => q.id)));

  // 存檔 → 重新整理（再按開始）＝同一份、答案還在；亂送的答案不收
  const l1 = pick(v, "L1");
  await S(a, "testSave", { runId: v.runId, answers: { [l1.id]: answerFor(l1), nope: 1, [pick(v, "R1").id]: 5 } });
  const again = await S(a, "testStart", { testId: P.id });
  assert.equal(again.runId, v.runId); assert.deepEqual(Object.keys(again.answers).filter((k) => again.answers[k] != null), [l1.id]);

  // 交卷：R4 對 2 格（4 分）、L3 第一題排錯（0 分）、韻文第一題 3 格對 2 格（2×2/3）、讀一第一題沒寫
  const r4 = pick(v, "R4"), l3 = v.sections.find((s) => s.id === "L3").questions.find((q) => q.id === "hwg5u4a_L3_1"), lc = v.sections.find((s) => s.id === "LC").questions.find((q) => q.id === "hwg5u4a_LC_1");
  const r1 = pick(v, "R1"), ans = all(v, { [r4.id]: 0, [l3.id]: "all" }); delete ans[r1.id];
  ans[lc.id][1] = -1; // 韻文第一題第 2 格空著：3 格對 2 格 → 2×2/3＝1.33 分
  const res = await S(a, "testSubmit", { runId: v.runId, answers: ans });
  assert.equal(res.listen, 51.3); assert.equal(res.read, 40); assert.equal(res.score, 91.3);
  assert.equal(res.sections.flatMap((s) => s.items).find((i) => i.id === lc.id).pts, 1.33);
  assert.deepEqual(res.reward, { kind: "envelope", coins: 40, each: 20, qty: 2 });
  assert.equal(res.best.tries, 1);
  const item = (id) => res.sections.flatMap((s) => s.items).find((i) => i.id === id);
  assert.equal(item(r4.id).pts, 4); assert.equal(item(l3.id).pts, 0); assert.equal(item(r1.id).blank, true); assert.equal(item(r4.id).max, 8); assert.equal(item(lc.id).max, 2);
  assert.ok(item(l3.id).fullEn && item(l3.id).explainZh, "交卷後有正確答案和詳解");
  assert.equal((await docOf(`bags/${a.uid}`)).coins, 40);
  // 重送同一份：同樣的成績，獎勵不會再發
  assert.equal((await S(a, "testSubmit", { runId: v.runId, answers: {} })).score, res.score);
  assert.equal((await docOf(`bags/${a.uid}`)).coins, 40);
  await rejects(S(a, "testSave", { runId: v.runId, answers: {} }), "test-done");
  // 錯題本：錯的題目進去了
  const book = (await S(a, "myMistakes")).items.map((x) => x.questionId);
  assert.ok(book.includes(l3.id) && book.includes(r4.id) && !book.includes(l1.id));

  clock.add(MIN);
  // 重考：全對 → 最高分 100，獎勵不再發；次數用完就不能再考
  const v2 = await S(a, "testStart", { testId: P.id });
  assert.notEqual(v2.runId, v.runId); assert.deepEqual(v2.answers, {});
  const res2 = await S(a, "testSubmit", { runId: v2.runId, answers: all(v2) });
  assert.equal(res2.score, 100); assert.equal(res2.reward, null); assert.equal(res2.best.score, 100); assert.equal(res2.best.tries, 2);
  assert.equal((await docOf(`bags/${a.uid}`)).coins, 40);
  await rejects(S(a, "testStart", { testId: P.id }), "test-no-tries");
  const [ta] = (await S(a, "myTests")).tests;
  assert.equal(ta.best, 100); assert.equal(ta.triesLeft, 0); assert.equal(ta.rewarded, true);
  // 錯題本：重考答對 → 已學會
  assert.equal((await S(a, "myMistakes")).items.find((x) => x.questionId === l3.id).learned, true);

  // 時間到：b 寫了一題就沒交，過了 40 分鐘＋寬限 → 下次打開小考清單時自動交卷，用存好的答案
  await S(b, "testSave", { runId: vb.runId, answers: { [pick(vb, "L1").id]: answerFor(pick(vb, "L1")) } });
  clock.add(39 * MIN);
  await S(b, "testSave", { runId: vb.runId, answers: { [pick(vb, "L2").id]: answerFor(pick(vb, "L2")) } }); // 時間內還能存
  clock.add(3 * MIN + 1);
  await rejects(S(b, "testSave", { runId: vb.runId, answers: {} }), "test-time-up");
  const [tb] = (await S(b, "myTests")).tests;
  assert.equal(tb.tries, 1); assert.equal(tb.best, 4); assert.equal(tb.active, null);
  assert.equal((await docOf(`bags/${b.uid}`)).coins, 40); // 第一次交卷（自動交也算）就發獎勵

  // 別人的卷看不到
  await rejects(S(b, "testResult", { runId: v.runId }), "no-run");
  assert.equal((await S(a, "testResult", { runId: v.runId })).score, res.score);

  // 報表：3 號沒考也列出來；每題答對率用每個人最高分那一次
  const rep = await T("teacherTestReport", { cls: "581", paperId: P.id });
  assert.deepEqual(rep.rows.map((r) => [r.seat, r.tries, r.best]), [[1, 2, 100], [2, 1, 4], [3, 0, null]]);
  assert.equal(rep.taken, 2); assert.equal(rep.avg, 52);
  assert.equal(rep.items.length, 45); const b1 = rep.items.find((i) => i.id === pick(vb, "L1").id); assert.equal(b1.right, 2); assert.equal(b1.n, 2);

  // 老師試考：不記分、不在報表、學生看不到
  const tv = await T("testStart", { paperId: P.id });
  assert.equal(tv.trial, true);
  const tr = await T("testSubmit", { runId: tv.runId, answers: all(tv) });
  assert.equal(tr.score, 100); assert.equal(tr.trial, true); assert.equal(tr.reward, null);
  assert.equal((await T("teacherTestReport", { cls: "581", paperId: P.id })).rows.find((r) => r.seat === 3).tries, 0);
  await rejects(S(a, "testResult", { runId: tv.runId }), "no-run");

  // 關閉後學生看不到；派考狀態在測驗題庫看得到
  await T("teacherTestAssign", { cls: "581", paperId: P.id, on: false, minutes: 40, maxTries: 2, reward: null });
  assert.deepEqual((await S(b, "myTests")).tests, []);
  await rejects(S(b, "testStart", { testId: P.id }), "test-closed");
  const after = (await T("teacherPapers")).papers.find((p) => p.id === P.id);
  assert.deepEqual(after.classes.map((c) => [c.cls, c.on]), [["581", false]]);
  // 學生不能叫老師的功能
  await rejects(S(a, "teacherTestReport", { cls: "581", paperId: P.id }), "not-teacher");
  assert.deepEqual(errors, []);
});

test("指派任務：每個單元可以只開幾類學習內容（小考的題目也在地圖題庫）", { skip: !has && "沒有 data/papers.js" }, async () => {
  const { freeNextTo } = await import("./helpers.mjs");
  await openClass("582", [1]);
  const me = await student("58201");
  await rejects(T("teacherAssign", { cls: "582", units: ["HWG5-U4"], typesOff: [], cats: { "HWG5-U3": ["word"] } }), "bad-format"); // 沒選的單元
  await rejects(T("teacherAssign", { cls: "582", units: ["HWG5-U4"], typesOff: [], cats: { "HWG5-U4": ["nope"] } }), "bad-format");
  const r = await T("teacherAssign", { cls: "582", units: ["HWG5-U4"], typesOff: ["speak"], cats: { "HWG5-U4": ["word"] } });
  assert.deepEqual(r.cats, { "HWG5-U4": ["word"] });
  assert.deepEqual((await T("teacherClass", { cls: "582" })).cats, { "HWG5-U4": ["word"] });
  const cat = new Map((await T("teacherBank")).questions.map((q) => [q.id, q.cat]));
  await db.doc(`classes/115_582/players/${me.uid}`).update({ energy: 300, energyAt: clock.now() });
  for (let i = 0; i < 6; i++) {
    const [q, r2] = await freeNextTo(me), s = await S(me, "startQuestion", { q, r: r2 });
    assert.equal(cat.get(s.question.id), "word", s.question.id);
    await svc.startQuestion({ q, r: r2 }, me.auth).catch(() => {});
  }
  // 全部打開＝不限
  assert.deepEqual((await T("teacherAssign", { cls: "582", units: ["HWG5-U4"], typesOff: [], cats: { "HWG5-U4": ["word", "phonics", "pattern", "reading", "story"] } })).cats, {});
});

test("Spell the word：多餘的字母可以 0～4 個，字母卡最多 18 張", async () => {
  const { problems } = await import("../../functions/shared/qtypes.js");
  const base = { type: "spell", mode: "letters", prompt: "Listen, look, and spell.", image: { url: "/x.jpg" }, audio: { url: "/x.mp3" } };
  const msgs = (q) => problems({ ...base, ...q }).join("；");
  assert.doesNotMatch(msgs({ word: "surf the Internet", extra: [] }), /多餘|太長|太多/);
  assert.doesNotMatch(msgs({ word: "play basketball", extra: ["i", "o", "d", "c"] }), /多餘|太長|太多/);
  assert.match(msgs({ word: "surf the Internet", extra: ["a", "o", "v", "m"] }), /字母卡太多了（19 張）/);
  assert.match(msgs({ word: "lion", extra: ["a", "b", "c", "d", "e"] }), /最多 4 個/);
});

test("O／X 題不打亂：一律 O 在左、X 在右", () => {
  const q = (opts, answer) => ({ type: "listen", prompt: "", options: opts.map((text) => ({ text })), answer });
  for (let k = 0; k < 30; k++) {
    const r = Math.random;
    assert.deepEqual(toPublic(q(["O", "X"], 0), r).pub.options, ["O", "X"]);
    const back = toPublic(q(["X", "O"], 1), r); assert.deepEqual(back.pub.options, ["O", "X"]); assert.deepEqual(back.order, [1, 0]);
  }
  const seen = new Set(); for (let k = 0; k < 40; k++) seen.add(toPublic(q(["A", "B", "C"], 0), Math.random).order.join());
  assert.ok(seen.size > 1, "其他選擇題照樣打亂");
});
