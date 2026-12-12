// 詳細解答與錯題本（模擬器；用自己的假題庫，不依賴正式題庫的內容）
import test from "node:test";
import assert from "node:assert/strict";
import { createService } from "../../functions/lib/service.js";
import { db, auth, world, clock, MIN, TEACHER, rejects, openClass, student, freeNextTo, docOf, errors } from "./helpers.mjs";

const mk = (n) => ({ id: `fx${n}`, type: "choice", modelVersion: 3, points: 1, grade: 4, prompt: `選出最適合的字：\nItem ${n} ____ here.`, options: [`a${n}`, `b${n}`, `c${n}`, `d${n}`], answer: [n % 4],
  explainZh: `解說${n}`, explainEn: `Explain ${n}`, fullEn: `Item ${n} is here.`, fullZh: `第 ${n} 個在這裡。`, tipZh: `訣竅${n}`,
  whyWrong: [0, 1, 2, 3].map((i) => (i === n % 4 ? null : `因為 ${"abcd"[i]}${n} 不對`)) });
const BANK = Array.from({ length: 6 }, (_, i) => mk(i));
const OLD_BANK = BANK.map(({ fullEn, fullZh, tipZh, whyWrong, ...x }) => x); // 題庫還沒改版的樣子
const make = (questions) => createService({ db, auth, world, questions, teacherEmails: "teacher@example.com", now: () => clock.now(), log: { warn() {}, error: (m) => { errors.push(m); console.error(m); } } });
const fx = make(BANK), old = make(OLD_BANK);
const call = (svc, me, name, data) => svc[name](data, me.auth);
const SECRET = /fullEn|fullZh|tipZh|whyWrong|why|answer|explain|解說|訣竅|因為/;
// 出一題並作答；right＝答對或答錯。回傳出題、作答結果和題庫裡的那一題
async function play(svc, me, right, at) {
  const [q, r] = at ?? await freeNextTo(me);
  const s = await call(svc, me, "startQuestion", { q, r });
  const x = BANK.find((y) => y.id === s.question.id), good = s.question.options.indexOf(x.options[x.answer[0]]);
  const choice = right ? good : (good + 1) % 4;
  return { s, x, choice, good, at: [q, r], res: await call(svc, me, "submitAnswer", { attemptId: s.attemptId, choice }) };
}

test("送出前不洩漏；送出後有完整句子、訣竅，錯誤原因照學生看到的順序", async () => {
  await openClass("421", [1]); const me = await student("42101");
  let moved = 0;
  for (let i = 0; i < 6; i++) {
    const right = i % 2 === 0, { s, x, choice, good, res } = await play(fx, me, right);
    assert.deepEqual(Object.keys(s.question).sort(), ["id", "options", "prompt", "type"]);
    assert.ok(!SECRET.test(JSON.stringify({ ...s, question: { ...s.question, prompt: "" } })), "出題的回應不能有解答");
    assert.ok(!SECRET.test(JSON.stringify((await call(fx, me, "enterGame")).pending ?? {})));
    assert.deepEqual([res.correct, res.answerIndex, res.fullEn, res.fullZh, res.tipZh, res.explainZh], [right, good, x.fullEn, x.fullZh, x.tipZh, x.explainZh]);
    assert.deepEqual(res.options.map((o) => o.text), s.question.options, "順序和學生看到的一樣");
    res.options.forEach((o, k) => assert.equal(o.why, x.whyWrong[x.options.indexOf(o.text)], `第 ${k} 個選項的原因`));
    assert.equal(res.options[good].why, null); assert.equal(typeof res.options[choice].why, right ? "object" : "string");
    if (s.question.options.join() !== x.options.join()) moved++;
    clock.add(MIN);
  }
  assert.ok(moved > 0, "選項有洗牌過，原因還是對得上");
});

test("重送：回傳一樣的詳細解答；改版前的舊紀錄也補得回來", async () => {
  await openClass("422", [1]); const me = await student("42201");
  const { s, x, choice, good, res } = await play(fx, me, false);
  const before = await me.player();
  assert.deepEqual(await call(fx, me, "submitAnswer", { attemptId: s.attemptId, choice: good }), res, "重送不重算，連解答都一樣");
  assert.deepEqual(await me.player(), before);
  const saved = await docOf(`attempts/${s.attemptId}`);
  assert.deepEqual([saved.order.length, saved.result.fullEn, saved.choice], [4, x.fullEn, choice]);
  // 假裝這是改版前存的：result 沒有新欄位
  const { fullEn, fullZh, tipZh, options, ...slim } = saved.result;
  await db.doc(`attempts/${s.attemptId}`).update({ result: slim });
  assert.deepEqual(await call(fx, me, "submitAnswer", { attemptId: s.attemptId, choice }), res, "用存下來的順序重建，結果相同");
  // 更早的紀錄連順序都沒有：不當掉，句子照樣有
  await db.doc(`attempts/${s.attemptId}`).set({ ...saved, result: slim, order: null });
  const bare = await call(fx, me, "submitAnswer", { attemptId: s.attemptId, choice });
  assert.deepEqual([bare.correct, bare.answerIndex, bare.fullEn, bare.options], [false, good, x.fullEn, undefined]);
  // 別人拿不到我的結果
  await openClass("423", [1]); const other = await student("42301");
  await rejects(call(fx, other, "submitAnswer", { attemptId: s.attemptId, choice }), "no-attempt");
});

test("題庫還沒有新欄位：作答和錯題本都照常運作", async () => {
  await openClass("424", [1]); const me = await student("42401");
  const { x, good, res } = await play(old, me, false);
  assert.deepEqual([res.correct, res.fullEn, res.fullZh, res.tipZh], [false, `Item ${x.id.slice(2)} ${x.options[x.answer[0]]} here.`, "", ""]);
  assert.equal(res.options[good].why, null); assert.deepEqual(res.options.filter((o) => o.why === "").length, 3);
  const { items } = await call(old, me, "myMistakes");
  assert.deepEqual([items.length, items[0].questionId, items[0].fullZh, items[0].learned], [1, x.id, "", false]);
});

test("錯題本：答錯列入、之後答對變已學會、再錯變回來；不扣能量；看不到別人的", async () => {
  await openClass("425", [1, 2]); const a = await student("42501"), b = await student("42502");
  assert.deepEqual(await call(fx, a, "myMistakes"), { items: [] });
  const first = await play(fx, a, false); clock.add(MIN);
  const energy = (await a.player()).energy;
  let m = (await call(fx, a, "myMistakes")).items;
  assert.equal(m.length, 1);
  const x = first.x, it = m[0];
  assert.deepEqual([it.questionId, it.prompt, it.fullEn, it.fullZh, it.tipZh, it.explainZh, it.explainEn, it.answerText, it.wrongCount, it.learned],
    [x.id, x.prompt, x.fullEn, x.fullZh, x.tipZh, x.explainZh, x.explainEn, x.options[x.answer[0]], 1, false]);
  assert.deepEqual(it.options, x.options.map((text, i) => ({ text, why: x.whyWrong[i] })));
  assert.equal(it.lastWrongAt, clock.now() - MIN);
  assert.equal((await a.player()).energy, energy, "看錯題本不扣能量");
  // 一直出題，直到同一題再出現：先答對（已學會），下一次再答錯（變回還沒學會）。其他題一律答對
  const again = async (right) => { for (let i = 0; i < 40; i++) { clock.add(MIN); const s = await call(fx, a, "startQuestion", Object.fromEntries((await freeNextTo(a)).map((v, k) => ["qr"[k], v])));
    const y = BANK.find((z) => z.id === s.question.id), good = s.question.options.indexOf(y.options[y.answer[0]]), hit = y.id === x.id;
    await call(fx, a, "submitAnswer", { attemptId: s.attemptId, choice: hit ? (right ? good : (good + 1) % 4) : good }); if (hit) return; } throw new Error("同一題沒有再出現"); };
  await give300(a); await again(true);
  m = (await call(fx, a, "myMistakes")).items;
  assert.deepEqual(m.map((i) => [i.questionId, i.wrongCount, i.learned]), [[x.id, 1, true]], "別題答對不會進錯題本");
  await give300(a); await again(false);
  m = (await call(fx, a, "myMistakes")).items;
  assert.deepEqual(m.map((i) => [i.questionId, i.wrongCount, i.learned]), [[x.id, 2, false]]);
  assert.equal(m[0].lastWrongAt, clock.now());
  // 同班同學和別班都看不到
  assert.deepEqual(await call(fx, b, "myMistakes"), { items: [] });
  const bw = await play(fx, b, false);
  assert.deepEqual((await call(fx, b, "myMistakes")).items.map((i) => [i.questionId, i.wrongCount]), [[bw.x.id, 1]]);
  assert.equal((await call(fx, a, "myMistakes")).items.length, 1);
  // 傳別人的 uid 進來也沒用：身分只看登入憑證
  assert.deepEqual((await fx.myMistakes({ uid: a.uid, sid: a.sid }, b.auth)).items.map((i) => i.questionId), [bw.x.id]);
});
const give300 = (me) => db.doc(`classes/${me.cls}/players/${me.uid}`).update({ energy: 300, energyAt: clock.now() });

test("錯題本：沒登入、老師、登入失效都拒絕", async () => {
  await openClass("426", [1]); const me = await student("42601");
  await play(fx, me, false);
  await rejects(fx.myMistakes({}, undefined), "not-signed-in");
  await rejects(fx.myMistakes({}, TEACHER), "not-student");
  await rejects(fx.myMistakes({}, { uid: me.uid, token: { ...me.auth.token, role: "teacher" } }), "not-student");
  await rejects(fx.myMistakes({}, { uid: me.uid, token: { ...me.auth.token, sv: me.auth.token.sv + 1 } }), "session-ended");
  await fx.teacherResetPassword({ sid: "42601" }, TEACHER);
  await rejects(call(fx, me, "myMistakes"), "session-ended");
});
