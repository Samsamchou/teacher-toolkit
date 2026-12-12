// 道具、抽獎、紅包、帽子、老師開關（模擬器）
import test from "node:test";
import assert from "node:assert/strict";
import { createService } from "../../functions/lib/service.js";
import { FieldValue } from "../../functions/lib/deps.js";
import { ITEMS, setItems } from "../../functions/shared/items.js";
import { QUESTIONS, db, auth, svc, t, clock, MIN, DAY, TEACHER, rejects, codeOf, openClass, student, answer, choiceFor, give, own, freeNextTo, checkCounters,
  allTiles, docOf, world, key, neighbors, distance, errors } from "./helpers.mjs";

let n = 0;
const op = () => `op-${String(++n).padStart(16, "0")}`;
const bag = async (me) => (await me.call("myBag")).bag;
const raw = (me) => docOf(`bags/${me.uid}`);
// 佈置背包：沒寫到的欄位＝0
const setBag = (me, o = {}) => db.doc(`bags/${me.uid}`).set({ uid: me.uid, classDoc: me.cls, ...o });
const use = (me, item, more = {}) => me.call("useItem", { item, opId: op(), ...more });
const useAt = (me, item, [q, r]) => use(me, item, { q, r });
const start = (me, [q, r]) => me.call("startQuestion", { q, r });
const submit = (me, s, right = true) => me.call("submitAnswer", { attemptId: s.attemptId, choice: typeof right === "number" ? right : choiceFor(s.question, right) });
const energy = (me, v) => give(me, { energy: v, energyAt: clock.now() });
const fill = (me) => energy(me, 300);
const homeOf = (me) => [me.home.q, me.home.r];
// 離所有人的地都很遠的空地，外圍 6 格也都能佔領
async function remote(cls, skip = []) {
  const used = [...(await allTiles(cls)).filter((x) => x.owner).map((x) => [x.q, x.r]), ...skip];
  for (const y of world.TILES.values())
    if (world.ownable(y.q, y.r) && neighbors(y.q, y.r).every(([a, b]) => world.ownable(a, b)) && used.every((u) => distance(u, [y.q, y.r]) > 3)) return [y.q, y.r];
  throw new Error("no remote tile");
}
// b 沒有新手保護、超過 7 塊；a 站在 b 的 target 旁邊（ring[3]）
async function rivals(cls) {
  await openClass(cls, [1, 2]);
  const a = await student(`${cls}01`), b = await student(`${cls}02`);
  clock.add(4 * DAY);
  const target = await remote(a.cls), ring = neighbors(...target);
  for (const x of [target, ring[0], ring[1]]) await own(b, ...x);
  await own(a, ...ring[3]);
  await fill(a); await fill(b);
  return { a, b, target, ring };
}
async function solo(cls) { await openClass(cls, [1]); return student(`${cls}01`); }

test("還沒有背包的舊學生：全部是 0、查看不會建立文件；身分與格式檢查", async () => {
  const a = await solo("430"), v = await bag(a);
  assert.deepEqual([v.stars, v.coins, v.chests, v.items, v.seen, v.drawsLeft, v.pityLeft, v.hats, v.off], [0, 0, 0, {}, {}, 10, 10, [], false]);
  for (const [name, d] of [["myBag", {}], ["drawPrize", { source: "star", opId: op() }], ["buyPack", { pack: "small", opId: op() }], ["useItem", { item: "guava", opId: op() }], ["setHat", { hat: null }]]) {
    await rejects(svc[name](d, undefined), "not-signed-in");
    await rejects(svc[name](d, TEACHER), "not-student");
    await rejects(svc[name](d, { uid: a.uid, token: { ...a.auth.token, sv: 99 } }), "session-ended");
  }
  await rejects(a.call("drawPrize", { source: "star", opId: op() }), "no-stars");
  await rejects(a.call("drawPrize", { source: "chest", opId: op() }), "no-chest");
  await rejects(a.call("buyPack", { pack: "small", opId: op() }), "no-coins");
  for (const item of Object.keys(ITEMS)) await rejects(useAt(a, item, homeOf(a)), "no-item");
  for (const item of ["hacker", "constructor", "__proto__", "", null, 3]) await rejects(use(a, item), "bad-item");
  for (const opId of [undefined, "short", "x".repeat(41), "a b".repeat(8), 1234567890123456]) await rejects(a.call("drawPrize", { source: "star", opId }), "bad-format");
  for (const source of [undefined, "coins", "pack"]) await rejects(a.call("drawPrize", { source, opId: op() }), "bad-format");
  assert.equal(await raw(a), undefined, "被拒絕不會留下任何東西");
});

test("答題得星星、佔領得寶箱、再抽獎；重送不會多拿", async () => {
  const a = await solo("431"), at = await freeNextTo(a);
  const w = await answer(a, ...at, false);
  assert.deepEqual([w.loot, w.aid], [{ stars: 0, chests: 0, starsTotal: 0, chestsTotal: 0, bonusTile: null }, null]);
  for (const i of [1, 2]) assert.deepEqual((await answer(a, ...at)).loot, { stars: 1, chests: 0, starsTotal: i, chestsTotal: 0, bonusTile: null });
  const s = await start(a, at), rs = await Promise.all(Array.from({ length: 5 }, () => submit(a, s)));
  for (const x of rs) assert.deepEqual(x, rs[0]);
  assert.deepEqual([rs[0].captured, rs[0].loot], [true, { stars: 1, chests: 1, starsTotal: 3, chestsTotal: 1, bonusTile: null }]);
  for (const _ of [1, 2]) await answer(a, ...homeOf(a));
  const v = await bag(a);
  assert.deepEqual([v.stars, v.chests], [5, 1]);
  const d1 = { source: "star", opId: op() }, r1 = await a.call("drawPrize", d1);
  assert.deepEqual([r1.bag.stars, r1.bag.drawsLeft, r1.bag.chests], [0, 9, 1]);
  assert.deepEqual(await a.call("drawPrize", d1), r1, "重送：同一個獎品");
  await rejects(a.call("drawPrize", { source: "chest", opId: d1.opId }), "op-used");
  await rejects(a.call("buyPack", { pack: "small", opId: d1.opId }), "op-used");
  const d2 = { source: "chest", opId: op() }, r2 = await a.call("drawPrize", d2);
  assert.deepEqual([r2.bag.chests, r2.bag.drawsLeft], [0, 9]);
  await rejects(a.call("drawPrize", d1), "op-used"); // 更早的動作晚到：不再抽一次，也不會拿到別的動作的結果
  assert.deepEqual(await a.call("drawPrize", d2), r2);
  const b = await raw(a), got = [r1.prize, r2.prize];
  assert.equal(b.coins, got.reduce((x, p) => x + (p.coins ?? 0), 0));
  assert.equal(Object.values(b.items).reduce((x, y) => x + y, 0), got.filter((p) => p.kind === "item").length);
  for (const p of got) if (p.kind === "item") assert.ok(b.seen[p.id] && ITEMS[p.id].rarity === p.rarity && p.overflow === false);
});

test("同時抽、同時買、同時用：只有一個成功；同編號同時送 5 次只做一次", async () => {
  const a = await solo("432");
  for (let i = 0; i < 5; i++) {
    await setBag(a, { stars: 5 });
    const codes = await Promise.all([1, 2].map(() => codeOf(a.call("drawPrize", { source: "star", opId: op() }))));
    assert.deepEqual(codes.sort(), ["no-stars", "ok"]);
    assert.equal((await raw(a)).stars, 0);
  }
  await setBag(a, { stars: 50 });
  const same = { source: "star", opId: op() }, rs = await Promise.all([1, 2, 3, 4, 5].map(() => a.call("drawPrize", same)));
  for (const x of rs) assert.deepEqual(x, rs[0]);
  assert.equal((await raw(a)).stars, 45);
  await setBag(a, { coins: 60 });
  assert.deepEqual((await Promise.all([1, 2].map(() => codeOf(a.call("buyPack", { pack: "small", opId: op() }))))).sort(), ["no-coins", "ok"]);
  await setBag(a, { items: { petals: 1 } });
  assert.deepEqual((await Promise.all([1, 2].map(() => codeOf(use(a, "petals"))))).sort(), ["no-item", "ok"]);
});

test("每天 10 次：台北午夜之後恢復；道具包重送不重買；保底由寶箱和星星共用", async () => {
  const a = await solo("433"), keep = clock.t;
  clock.t = Date.UTC(2026, 11, 20, 15, 50); // 台北 23:50
  await setBag(a, { stars: 100, chests: 1, pity: 10 });
  const first = await a.call("drawPrize", { source: "chest", opId: op() });
  assert.deepEqual([first.prize.rarity, first.bag.pityLeft], ["rare", 10]);
  for (let i = 9; i >= 0; i--) assert.equal((await a.call("drawPrize", { source: "star", opId: op() })).bag.drawsLeft, i);
  await rejects(a.call("drawPrize", { source: "star", opId: op() }), "daily-limit");
  clock.add(10 * MIN);
  assert.equal((await bag(a)).drawsLeft, 10);
  assert.equal((await a.call("drawPrize", { source: "star", opId: op() })).bag.drawsLeft, 9);
  await setBag(a, { coins: 420, pity: 4 });
  const d = { pack: "large", opId: op() }, r = await a.call("buyPack", d);
  assert.deepEqual([r.prizes.length, r.prizes[2].rarity, r.bag.coins, r.bag.pityLeft], [3, "rare", 120, 6]);
  assert.deepEqual(await a.call("buyPack", d), r);
  await rejects(a.call("buyPack", { pack: "medium", opId: d.opId }), "op-used");
  const m = await a.call("buyPack", { pack: "medium", opId: op() });
  assert.deepEqual([m.prizes[2].rarity, m.bag.coins], ["uncommon", 0]);
  for (const pack of ["free", "constructor", undefined]) await rejects(a.call("buyPack", { pack, opId: op() }), "bad-item");
  clock.t = Math.max(keep, clock.t);
});

test("芭樂、白柚：加能量、封頂；滿的時候拒絕而且道具還在；重送不會吃兩個", async () => {
  const a = await solo("434");
  await setBag(a, { items: { guava: 3, pomelo: 2 } });
  await rejects(use(a, "guava"), "energy-full");
  assert.equal((await bag(a)).items.guava, 3);
  await energy(a, 100);
  const d = { item: "guava", opId: op() }, r = await a.call("useItem", d);
  assert.deepEqual([r.item, r.player, r.bag.items.guava], ["guava", { energy: 130, energyAt: clock.now() }, 2]);
  assert.deepEqual(await a.call("useItem", d), r);
  assert.equal((await a.player()).energy, 130);
  await rejects(a.call("useItem", { ...d, item: "pomelo" }), "op-used");
  assert.equal((await use(a, "pomelo")).player.energy, 190);
  await energy(a, 280);
  const last = await use(a, "pomelo");
  assert.deepEqual([last.player.energy, last.bag.items.pomelo], [300, undefined]);
  await energy(a, 10); await rejects(use(a, "pomelo"), "no-item");
});

test("能量水果一天 5 個：芭樂白柚合計、超過拒絕而且留著、重送不多算、同時吃、午夜恢復、0＝不限", async () => {
  const a = await solo("455"), keep = clock.t, eat = async (item = "guava") => { await energy(a, 100); return use(a, item); };
  clock.t = Date.UTC(2026, 11, 28, 15, 50); // 台北 23:50
  await setBag(a, { items: { guava: 9, pomelo: 3 } }); // 沒有 fruits／fruitDay 欄位的舊背包
  assert.equal((await bag(a)).fruitLeft, 5);
  await fill(a); await rejects(use(a, "guava"), "energy-full"); assert.equal((await bag(a)).fruitLeft, 5, "被拒絕不算次數");
  await energy(a, 100);
  const d = { item: "guava", opId: op() }, rs = await Promise.all([1, 2, 3].map(() => a.call("useItem", d)));
  for (const r of rs) assert.deepEqual(r, rs[0]);
  assert.deepEqual([rs[0].bag.fruitLeft, rs[0].bag.items.guava], [4, 8]);
  for (const [item, left] of [["pomelo", 3], ["guava", 2], ["pomelo", 1]]) assert.equal((await eat(item)).bag.fruitLeft, left);
  await energy(a, 100);
  assert.deepEqual((await Promise.all(["guava", "pomelo"].map((x) => codeOf(use(a, x))))).sort(), ["fruit-limit", "ok"], "只剩 1 次時同時吃兩個");
  const v = await bag(a), before = await a.player();
  assert.deepEqual([v.fruitLeft, v.items.guava + (v.items.pomelo ?? 0)], [0, 7]);
  for (const x of ["guava", "pomelo"]) if (v.items[x]) await assert.rejects(use(a, x), (e) => e.details.code === "fruit-limit" && /5 個.*明天/.test(e.message));
  assert.deepEqual([(await bag(a)).items, await a.player()], [v.items, before], "水果還在、能量沒變");
  await rejects(a.call("useItem", d), "op-used"); // 更早的重送也不會再吃一個
  assert.equal((await answer(a, ...(await freeNextTo(a)))).correct, true, "其他玩法不受影響");
  // 上限 0＝不限
  const free = createService({ db, auth, world, questions: QUESTIONS, teacherEmails: "teacher@example.com", now: () => clock.now(), fruitPerDay: 0 });
  await energy(a, 100);
  const f = await free.useItem({ item: "guava", opId: op() }, a.auth);
  assert.deepEqual([f.player.energy, f.bag.fruitLeft, (await free.myBag({}, a.auth)).bag.fruitLeft], [130, null, null]);
  clock.add(10 * MIN); // 台北 00:00
  assert.equal((await bag(a)).fruitLeft, 5); await setBag(a, { ...(await raw(a)), items: { guava: 2 } });
  const e = { item: "guava", opId: op() }; await energy(a, 100); assert.equal((await a.call("useItem", e)).bag.fruitLeft, 4);
  assert.equal((await a.call("useItem", e)).bag.fruitLeft, 4); assert.equal((await bag(a)).items.guava, 1);
  clock.t = Math.max(keep, clock.t);
});

test("濁水米：下一題免費（能量不夠也能答），答對不退能量；不能用在正在作答的題目", async () => {
  const a = await solo("435"), at = await freeNextTo(a);
  await setBag(a, { items: { rice: 3, bittermelon: 1 } });
  const live = await start(a, at);
  await rejects(use(a, "rice", { attemptId: live.attemptId }), "before-only");
  await rejects(use(a, "rice"), "question-open");
  await submit(a, live, false);
  assert.equal((await use(a, "rice")).bag.armed, "rice");
  for (const x of ["rice", "bittermelon"]) await rejects(use(a, x), "effect-active");
  await energy(a, 3);
  const s = await start(a, at);
  assert.deepEqual([s.aid, s.removed, s.energy, (await raw(a)).armed], ["rice", [], 3, null]);
  assert.deepEqual(await start(a, at), s);
  const res = await submit(a, s);
  assert.deepEqual([res.correct, res.aid, res.player.energy, res.loot.stars], [true, "rice", 3, 1]);
  await use(a, "rice");
  assert.equal((await submit(a, await start(a, at), false)).player.energy, 3);
  await assert.rejects(start(a, at), (e) => e.details.code === "low-energy" && e.details.need === 15);
});

test("白玉苦瓜：答錯退回 15；答對照平常退 9；可以先準備或作答中用", async () => {
  const a = await solo("436"), at = await freeNextTo(a);
  await setBag(a, { items: { bittermelon: 3 } });
  await energy(a, 100); await use(a, "bittermelon");
  let s = await start(a, at);
  assert.deepEqual([s.aid, s.energy], ["bittermelon", 85]);
  assert.equal((await submit(a, s, false)).player.energy, 100);
  s = await start(a, at);
  const d = { item: "bittermelon", opId: op(), attemptId: s.attemptId }, r = await a.call("useItem", d);
  assert.deepEqual(Object.keys(r).sort(), ["bag", "item"]);
  assert.deepEqual(await a.call("useItem", d), r);
  await rejects(use(a, "bittermelon", { attemptId: s.attemptId }), "aid-used");
  assert.equal((await bag(a)).items.bittermelon, 1);
  assert.equal((await submit(a, s)).player.energy, 94);
  await rejects(use(a, "bittermelon", { attemptId: s.attemptId }), "no-attempt");
  await rejects(use(a, "bittermelon", { attemptId: "x" }), "bad-format");
  s = await start(a, at); clock.add(10 * MIN);
  await rejects(use(a, "bittermelon", { attemptId: s.attemptId }), "expired");
  // Firebase 前端套件會把沒填的欄位送成 null
  assert.equal((await use(a, "bittermelon", { attemptId: null, q: null, r: null })).bag.armed, "bittermelon");
});

test("螺溪石硯：第一次答錯不洩漏答案、不計分；重送同樣回應；第二次才算", async () => {
  const a = await solo("437"), at = await freeNextTo(a);
  await setBag(a, { items: { inkstone: 4 } });
  await use(a, "inkstone");
  let s = await start(a, at);
  assert.equal(s.aid, "inkstone");
  const good = choiceFor(s.question), bad = (good + 1) % 4, before = await a.player(), r1 = await submit(a, s, bad);
  assert.deepEqual(r1, { retry: true, removed: [bad] }, "只有這兩個欄位：沒有答案、沒有解說");
  assert.deepEqual(await submit(a, s, bad), r1);
  assert.deepEqual(await a.player(), before);
  assert.equal((await raw(a)).stars, 0);
  assert.equal(await docOf(`attempts/${s.attemptId}`), undefined);
  assert.deepEqual((await a.call("myMistakes")).items, []);
  assert.deepEqual(await start(a, at), { ...s, removed: [bad] }, "重新整理：還是同一題，選錯的標出來");
  await rejects(use(a, "inkstone", { attemptId: s.attemptId }), "aid-used");
  const fin = await submit(a, s, good);
  assert.deepEqual([fin.correct, fin.loot.stars, fin.player.answered, fin.player.correct, fin.aid], [true, 1, 1, 1, "inkstone"]);
  assert.deepEqual(await submit(a, s, bad), fin, "答完後才晚到的第一次重送：回傳最後結果");
  assert.equal((await docOf(`attempts/${s.attemptId}`)).firstChoice, bad);
  // 作答中才用；兩次都錯
  s = await start(a, at); await use(a, "inkstone", { attemptId: s.attemptId });
  const g2 = choiceFor(s.question);
  assert.equal((await submit(a, s, (g2 + 1) % 4)).retry, true);
  const lose = await submit(a, s, (g2 + 2) % 4);
  assert.deepEqual([lose.correct, lose.answerIndex, lose.player.answered, lose.loot.stars], [false, g2, 2, 0]);
  // 第一次就答對：直接結束
  await use(a, "inkstone"); assert.equal((await submit(a, await start(a, at))).correct, true);
  // 同時送兩個不同的錯誤選項：一個是「再選一次」，另一個算最後答案
  await use(a, "inkstone"); s = await start(a, at);
  const g3 = choiceFor(s.question), two = await Promise.all([1, 2].map((i) => submit(a, s, (g3 + i) % 4)));
  assert.deepEqual([two.filter((x) => x.retry).length, two.filter((x) => x.correct === false).length], [1, 1]);
});

test("麻糬茄：只刪一個錯的；刪掉的不能選；回應不含答案；一題一個道具", async () => {
  const a = await solo("438"), at = await freeNextTo(a), seen = new Set();
  await setBag(a, { items: { eggplant: 9, monkeycard: 1, honey: 1 } });
  for (const x of ["eggplant", "monkeycard"]) await rejects(use(a, x), "need-question");
  for (let i = 0; i < 9; i++) {
    await fill(a);
    const s = await start(a, at), good = choiceFor(s.question), d = { item: "eggplant", opId: op(), attemptId: s.attemptId }, r = await a.call("useItem", d);
    assert.deepEqual(Object.keys(r).sort(), ["bag", "item", "removed"]);
    assert.equal(r.removed.length, 1); assert.notEqual(r.removed[0], good); seen.add(r.removed[0]);
    assert.deepEqual(await a.call("useItem", d), r, "重送不會刪第二個");
    assert.deepEqual((await start(a, at)).removed, r.removed);
    await rejects(submit(a, s, r.removed[0]), "removed-choice");
    for (const x of ["honey", "monkeycard"]) await rejects(use(a, x, { attemptId: s.attemptId }), "aid-used");
    const res = await submit(a, s, i % 2 === 0 ? good : [0, 1, 2, 3].find((k) => k !== good && k !== r.removed[0]));
    assert.deepEqual([res.correct, res.aid], [i % 2 === 0, "eggplant"]);
  }
  assert.ok(seen.size >= 2, "刪掉的位置會變");
});

test("麻糬茄、換題卡幫不上忙時拒絕（只剩兩個選項、沒有別的題目），道具還在", async () => {
  const a = await solo("439"), [q, r] = await freeNextTo(a);
  const bank = [{ id: "tf1", type: "choice", grade: 4, prompt: "?", options: ["Yes", "No"], answer: [0] }];
  const fx = createService({ db, auth, world, questions: bank, teacherEmails: "teacher@example.com", now: () => clock.now() });
  await setBag(a, { items: { eggplant: 1, monkeycard: 1 } });
  const s = await fx.startQuestion({ q, r }, a.auth);
  for (const item of ["eggplant", "monkeycard"]) await rejects(fx.useItem({ item, opId: op(), attemptId: s.attemptId }, a.auth), "cant-help");
  assert.deepEqual((await bag(a)).items, { eggplant: 1, monkeycard: 1 });
});

test("獼猴換題卡：換成不同題、不再扣能量、舊題失效、答對只退 9；同一題不能再換", async () => {
  const a = await solo("440"), at = await freeNextTo(a);
  await setBag(a, { items: { monkeycard: 9 } });
  for (let i = 0; i < 6; i++) {
    await energy(a, 100);
    const s = await start(a, at), d = { item: "monkeycard", opId: op(), attemptId: s.attemptId }, r = await a.call("useItem", d);
    const { item, bag: b, ...q } = r;
    assert.deepEqual([item, b.items.monkeycard], ["monkeycard", 8 - i]);
    assert.deepEqual(Object.keys(q).sort(), Object.keys(s).sort());
    assert.notEqual(q.question.id, s.question.id); assert.notEqual(q.attemptId, s.attemptId);
    assert.deepEqual([q.energy, q.mode, q.aid, q.removed, q.expiresAt], [85, s.mode, "monkeycard", [], clock.now() + 10 * MIN]);
    assert.ok(Object.keys(q.question).every((k) => ["id", "type", "prompt", "passage", "options"].includes(k)));
    assert.equal(QUESTIONS.find((x) => x.id === q.question.id).grade, 4);
    assert.deepEqual(await a.call("useItem", d), r, "重送：同一個新題目");
    assert.deepEqual(await start(a, at), q, "重新整理也是新題目");
    await rejects(submit(a, s), "no-attempt");
    await rejects(use(a, "monkeycard", { attemptId: q.attemptId }), "aid-used");
    await rejects(use(a, "monkeycard", { attemptId: s.attemptId }), "no-attempt");
    const res = await submit(a, q, i % 2 === 0);
    assert.deepEqual([res.player.energy, res.player.answered], [i % 2 === 0 ? 94 : 85, i + 1]);
  }
});

test("龍眼蜜：佔領、升級、攻打都是兩倍；答錯或沒打到就留到下一題", async () => {
  const { a, b, target, ring } = await rivals("441"), at = ring[4], h = homeOf(a);
  await setBag(a, { items: { honey: 9 } });
  await use(a, "honey");
  let s = await start(a, at), r = await submit(a, s, false);
  assert.deepEqual([s.aid, r.correct, r.aidBack, (await raw(a)).armed], ["honey", false, true, "honey"]);
  s = await start(a, at); r = await submit(a, s);
  assert.deepEqual([s.aid, r.tile.hp, r.aidBack, (await raw(a)).armed], ["honey", 25, false, null]);
  s = await start(a, at); await use(a, "honey", { attemptId: s.attemptId }); r = await submit(a, s);
  assert.deepEqual([r.captured, r.tile.level], [true, 1]);
  await use(a, "honey"); s = await start(a, h);
  assert.equal(s.mode, "train"); assert.equal((await submit(a, s)).tile.hp, 25);
  await use(a, "honey"); assert.equal((await submit(a, await start(a, h))).leveled, true);
  await fill(a); await use(a, "honey"); s = await start(a, target);
  assert.equal(s.mode, "attack"); assert.equal((await submit(a, s)).tile.hp, 25);
  // 作答時對方放了護盾：答對但沒打到 → 蜜留著
  await use(a, "honey"); s = await start(a, target);
  await setBag(b, { items: { shield: 1 } }); await useAt(b, "shield", target);
  r = await submit(a, s);
  assert.deepEqual([r.correct, r.note, r.captured, r.tile.hp, r.aidBack, r.loot.stars], [true, "shielded", false, 25, true, 1]);
  // 帶著蜜的題目放著不答、換一塊地：蜜跟著到下一題，不會變兩份
  s = await start(a, h);
  const left = (await bag(a)).items.honey, s2 = await start(a, ring[5]);
  assert.deepEqual([s.aid, s2.aid, (await raw(a)).armed, (await bag(a)).items.honey], ["honey", "honey", null, left]);
  await rejects(submit(a, s), "no-attempt");
  // 別的效果（苦瓜、米）放著不答就沒有了：不能一直免費重抽題目
  await submit(a, s2); await setBag(a, { items: { rice: 1 } }); await use(a, "rice");
  const e0 = (await start(a, h)).energy, s3 = await start(a, ring[5]);
  assert.deepEqual([s3.aid, s3.energy], [null, e0 - 15]);
  await checkCounters(a.cls);
});

test("圳水桶：清掉同學的傷害、留著自己的升級進度；滿的、別人的、亂填都拒絕", async () => {
  const { a, b, target } = await rivals("442"), at = { q: target[0], r: target[1] };
  await setBag(b, { items: { bucket: 2 } });
  await rejects(use(b, "bucket", at), "tile-full");
  await answer(b, ...target); await rejects(use(b, "bucket", at), "tile-full"); // 只有自己的進度也算滿
  await answer(a, ...target); await answer(a, ...target);
  assert.deepEqual((await b.tile(...target)).hits, { [a.uid]: 50, [b.uid]: 25 });
  const d = { item: "bucket", opId: op(), ...at }, r = await b.call("useItem", d);
  assert.deepEqual(r.tile, { ...at, owner: b.uid, seat: 2, level: 1, hp: 50, maxHp: 75, shieldUntil: 0 });
  assert.deepEqual((await b.tile(...target)).hits, { [b.uid]: 25 });
  assert.deepEqual(await b.call("useItem", d), r);
  await rejects(b.call("useItem", { ...d, q: at.q + 1 }), "op-used");
  assert.equal((await bag(b)).items.bucket, 1);
  await rejects(useAt(b, "bucket", homeOf(a)), "not-yours");
  await rejects(useAt(b, "bucket", await freeNextTo(b)), "not-yours");
  for (const bad of [{}, { q: 999, r: 0 }, { q: "1", r: 2 }, { q: 1.5, r: 1 }]) await rejects(use(b, "bucket", bad), "bad-format");
  const canal = [...world.TILES.values()].find((x) => x.type === "canal");
  await rejects(useAt(b, "bucket", [canal.q, canal.r]), "not-ownable");
  assert.equal((await start(a, target)).hp, 75, "攻打的人看到體力補滿");
});

test("圳水護盾：24 小時不能搶；重複放拒絕；到期可以搶，被佔領後護盾消失", async () => {
  const { a, b, target } = await rivals("443");
  await setBag(b, { items: { shield: 2 } });
  const r = await useAt(b, "shield", target);
  assert.equal(r.tile.shieldUntil, clock.now() + DAY); assert.equal((await a.tile(...target)).shieldUntil, clock.now() + DAY);
  await rejects(useAt(b, "shield", target), "effect-active"); await rejects(useAt(b, "shield", homeOf(a)), "not-yours");
  assert.equal((await bag(b)).items.shield, 1);
  await rejects(start(a, target), "shielded");
  assert.equal((await answer(b, ...target)).correct, true, "自己還是可以升級");
  clock.add(DAY - 1); await rejects(start(a, target), "shielded");
  clock.add(1); await fill(a);
  for (let i = 0; i < 3; i++) await answer(a, ...target);
  const now = await a.tile(...target);
  assert.deepEqual([now.owner, "shieldUntil" in now, now.hits], [a.uid, false, {}]);
  await checkCounters(a.cls);
});

test("兩位同學同時攻打、主人同時放護盾：結果合理、計數正確（8 輪）", async () => {
  const cls = "444"; await openClass(cls, [1, 2, 3]);
  const [a, b, c] = await Promise.all([1, 2, 3].map((s) => student(`${cls}0${s}`)));
  clock.add(4 * DAY);
  let shielded = 0, taken = 0;
  for (let i = 0; i < 8; i++) {
    const sp = await remote(a.cls), ring = neighbors(...sp);
    await own(b, ...sp); await own(b, ...ring[0]); await own(a, ...ring[2]); await own(c, ...ring[4]);
    await setBag(b, { items: { shield: 1 } });
    for (const p of [a, c]) { await fill(p); await answer(p, ...sp); await answer(p, ...sp); }
    const [sa, sc] = await Promise.all([start(a, sp), start(c, sp)]);
    const jobs = [() => submit(a, sa), () => submit(c, sc), () => codeOf(useAt(b, "shield", sp))];
    const out = []; // 輪流換出手順序
    await Promise.all([0, 1, 2].map((k) => (k + i) % 3).map(async (k) => { out[k] = await jobs[k](); }));
    const [ra, rc, rb] = out, now = await a.tile(...sp), wins = [ra, rc].filter((x) => x.captured).length;
    if (rb === "ok") {
      shielded++; assert.equal(wins, 0); assert.deepEqual([now.owner, ra.note, rc.note], [b.uid, "shielded", "shielded"]); assert.ok(now.shieldUntil > clock.now());
    } else {
      taken++; assert.equal(rb, "not-yours"); assert.equal(wins, 1); assert.ok([a.uid, c.uid].includes(now.owner)); assert.ok(!now.shieldUntil);
      assert.equal((await bag(b)).items.shield, 1, "沒放成功，護盾還在");
    }
    await checkCounters(a.cls);
  }
  console.log(`# 同時搶與護盾：護盾先到 ${shielded} 次、先被佔領 ${taken} 次`);
});

test("火車票：不相鄰也能打，佔領後用掉；保護、護盾、自己的、相鄰的、重複都拒絕；會到期", async () => {
  const { a, b, target } = await rivals("445"), far = homeOf(b), T = (x) => useAt(a, "ticket", x);
  await setBag(a, { items: { ticket: 5 } });
  for (const x of [homeOf(a), target]) await rejects(T(x), "not-far");
  await give(b, { joinedAt: clock.now() }); await rejects(T(far), "protected"); await give(b, { joinedAt: 0 });
  await db.doc(`classes/${a.cls}/tiles/${key(...far)}`).update({ shieldUntil: clock.now() + 1 });
  await rejects(T(far), "shielded"); clock.add(1);
  await rejects(start(a, far), "not-adjacent");
  const r = await T(far);
  assert.deepEqual([r.bag.pass, r.bag.items.ticket, (await a.player()).energy], [{ q: far[0], r: far[1], until: clock.now() + DAY }, 4, 300]);
  const empty = await remote(a.cls);
  await rejects(T(empty), "pass-active"); await rejects(start(a, empty), "not-adjacent");
  for (const hp of [50, 25]) {
    const s = await start(a, far); assert.equal(s.mode, "attack");
    assert.equal((await submit(a, s)).tile.hp, hp); assert.ok((await bag(a)).pass, "還沒佔領，車票還在");
  }
  const win = await submit(a, await start(a, far));
  assert.deepEqual([win.captured, win.loot.chests, (await bag(a)).pass], [true, 1, null]);
  await checkCounters(a.cls);
  // 空地也可以；作答途中到期就打不到；到期後可以再用一張
  await T(empty);
  let e = await start(a, empty);
  assert.equal(e.mode, "claim"); assert.equal((await submit(a, e)).tile.hp, 50);
  e = await start(a, empty); await db.doc(`bags/${a.uid}`).update({ "pass.until": clock.now() });
  const late = await submit(a, e);
  assert.deepEqual([late.correct, late.note, (await bag(a)).pass], [true, "not-adjacent", null]);
  await rejects(start(a, empty), "not-adjacent"); assert.ok((await T(empty)).bag.pass);
});

test("花瓣、頭巾、開閘：效果正確、重複使用拒絕、用完就沒有", async () => {
  const a = await solo("446");
  await setBag(a, { items: { petals: 2, scarf: 2, sluice: 2 } });
  assert.equal((await use(a, "petals")).bag.extraChest, true);
  assert.equal((await use(a, "scarf")).bag.starBoost, 3);
  assert.equal((await use(a, "sluice")).bag.openGate, true);
  for (const x of ["petals", "scarf", "sluice"]) await rejects(use(a, x), "effect-active");
  assert.deepEqual((await bag(a)).items, { petals: 1, scarf: 1, sluice: 1 });
  const at = await freeNextTo(a), L = [];
  let last;
  for (const right of [true, false, true, true]) { last = await start(a, at); L.push(await submit(a, last, right)); }
  assert.deepEqual(L.map((x) => x.loot.stars), [2, 0, 2, 1], "頭巾算 3 題，答錯也算一題");
  const cap = L[3], bt = cap.loot.bonusTile;
  assert.deepEqual([cap.captured, cap.loot.chests, cap.loot.chestsTotal, cap.player.tiles], [true, 2, 2, 9]);
  assert.equal(distance([bt.q, bt.r], at), 1);
  const bonus = await a.tile(bt.q, bt.r);
  assert.deepEqual([bonus.owner, bonus.seat, bonus.level, bonus.hits], [a.uid, 1, 1, {}]);
  const v = await bag(a);
  assert.deepEqual([v.extraChest, v.openGate, v.starBoost, v.stars], [false, false, 0, 5]);
  assert.deepEqual(await submit(a, last), cap, "重送不會再多一塊"); await checkCounters(a.cls);
  // 旁邊沒有空地：開閘留著
  const sp = await remote(a.cls);
  for (const x of neighbors(...sp)) await own(a, ...x);
  await use(a, "sluice"); await fill(a);
  for (let i = 0; i < 3; i++) last = await answer(a, ...sp);
  assert.deepEqual([last.captured, last.loot.bonusTile, (await bag(a)).openGate], [true, null, true]);
  await checkCounters(a.cls);
});

test("開閘的空地同時被同學搶：只有一個主人、計數正確（6 輪）", async () => {
  const cls = "447"; await openClass(cls, [1, 2]);
  const [a, b] = await Promise.all([1, 2].map((s) => student(`${cls}0${s}`)));
  let gate = 0;
  for (let i = 0; i < 6; i++) {
    const sp = await remote(a.cls), ring = neighbors(...sp), bonus = ring[0]; // 佔領 sp 之後，旁邊只剩 bonus 是空地
    for (const x of ring.slice(1, 5)) await own(a, ...x);
    await own(b, ...ring[5]);
    await setBag(a, { items: { sluice: 1 } }); await use(a, "sluice");
    for (const p of [a, b]) await fill(p);
    for (const _ of [1, 2]) { await answer(a, ...sp); await answer(b, ...bonus); }
    const sa = await start(a, sp), sb = await start(b, bonus), jobs = [() => submit(a, sa), () => submit(b, sb)], out = [];
    await Promise.all((i % 2 ? [1, 0] : [0, 1]).map(async (k) => { out[k] = await jobs[k](); }));
    const [ra, rb] = out, owner = (await a.tile(...bonus)).owner;
    assert.equal(ra.captured, true);
    if (rb.captured) assert.deepEqual([owner, ra.loot.bonusTile, (await bag(a)).openGate], [b.uid, null, true]);
    else { gate++; assert.deepEqual([owner, rb.note, ra.loot.bonusTile], [a.uid, "taken", { q: bonus[0], r: bonus[1] }]); }
    await checkCounters(a.cls);
  }
  console.log(`# 開閘先到 ${gate} 次、同學先到 ${6 - gate} 次`);
});

test("水鈴的祝福：2 小時內全部的地都不能搶；作答途中祝福也有效", async () => {
  const { a, b, target } = await rivals("448");
  await setBag(b, { items: { blessing: 2 } }); await setBag(a, { items: { ticket: 1 } });
  const s = await start(a, target), until = clock.now() + 120 * MIN, r = await use(b, "blessing");
  assert.deepEqual([r.blessUntil, (await b.player()).blessUntil], [until, until]);
  assert.equal((await submit(a, s)).note, "protected");
  await rejects(start(a, target), "protected"); await rejects(useAt(a, "ticket", homeOf(b)), "protected");
  await rejects(use(b, "blessing"), "effect-active"); assert.equal((await bag(b)).items.blessing, 1);
  clock.add(120 * MIN);
  assert.equal((await start(a, target)).mode, "attack"); assert.equal((await use(b, "blessing")).bag.items.blessing, undefined);
});

test("帽子：集滿一套才能戴、同學看得到、可以脫掉；重設地圖後還戴著", async () => {
  const a = await solo("449"), seen = Object.fromEntries(setItems("field").map((id) => [id, 1])), { rice: _r, ...less } = seen;
  await setBag(a, { seen: less }); await rejects(a.call("setHat", { hat: "strawhat" }), "hat-locked");
  await setBag(a, { seen }); assert.deepEqual((await bag(a)).hats, ["strawhat"]);
  assert.deepEqual(await a.call("setHat", { hat: "strawhat" }), { hat: "strawhat" }); assert.equal((await a.player()).hat, "strawhat");
  await rejects(a.call("setHat", { hat: "redscarf" }), "hat-locked");
  for (const hat of ["crown", undefined, 1, ""]) await rejects(a.call("setHat", { hat }), "bad-item");
  assert.deepEqual(await a.call("setHat", { hat: null }), { hat: null }); assert.equal((await a.player()).hat, null);
  await a.call("setHat", { hat: "strawhat" }); await setBag(a, { ...(await raw(a)), items: { guava: 1 } });
  await t("teacherResetMap", { cls: "449", confirm: "449" });
  await rejects(use(a, "guava"), "not-entered");
  assert.equal((await a.call("enterGame")).player.hat, "strawhat");
});

test("重設地圖：背包留著，綁在舊地圖上的效果清掉；別班不受影響", async () => {
  const a = await solo("450"), other = await solo("451");
  const full = { stars: 7, coins: 30, chests: 2, items: { guava: 2 }, seen: { guava: 5 }, pity: 3, armed: "honey", extraChest: true, openGate: true, starBoost: 2, pass: { q: 1, r: 1, until: clock.now() + DAY } };
  await setBag(a, full); await setBag(other, full);
  await t("teacherResetMap", { cls: "450", confirm: "450" });
  const v = await raw(a);
  assert.deepEqual([v.stars, v.coins, v.chests, v.items, v.seen, v.pity], [7, 30, 2, { guava: 2 }, { guava: 5 }, 3]);
  assert.deepEqual([v.armed, v.extraChest, v.openGate, v.starBoost, v.pass], [null, false, false, 0, null]);
  assert.equal((await raw(other)).armed, "honey");
});

test("老師開關：關掉不能抽、買、用，沒有星星寶箱，效果暫停不消耗；打開後繼續", async () => {
  const cls = "452", a = await solo(cls), off = (v) => t("teacherItems", { cls, off: v });
  await rejects(a.call("teacherItems", { cls, off: true }), "not-teacher"); await rejects(svc.teacherItems({ cls, off: true }), "not-signed-in");
  for (const v of ["yes", 1, undefined, null]) await rejects(off(v), "bad-format");
  await rejects(t("teacherItems", { cls: "459", off: true }), "no-class");
  assert.equal((await t("teacherClass", { cls })).itemsOff, false);
  const far = await remote(a.cls), all = { guava: 1, rice: 1, honey: 1, inkstone: 1, ticket: 1, scarf: 1, petals: 1, sluice: 1 };
  await setBag(a, { stars: 10, coins: 100, chests: 2, items: all, seen: Object.fromEntries(setItems("rail").map((id) => [id, 1])) });
  for (const x of ["rice", "scarf", "petals", "sluice"]) await use(a, x);
  await useAt(a, "ticket", far);
  const last = { source: "chest", opId: op() }, done = await a.call("drawPrize", last);
  assert.deepEqual(await off(true), { itemsOff: true });
  assert.deepEqual([(await t("teacherClass", { cls })).itemsOff, (await docOf(`classes/${a.cls}`)).itemsOff], [true, true]);
  const v = await bag(a); assert.equal(v.off, true);
  assert.deepEqual((await a.call("drawPrize", last)).prize, done.prize, "關掉之前做完的動作，重送還是拿得到結果");
  for (const [k, d] of [["drawPrize", { source: "star" }], ["drawPrize", { source: "chest" }], ["buyPack", { pack: "small" }], ["useItem", { item: "guava" }], ["useItem", { item: "honey" }]])
    await rejects(a.call(k, { ...d, opId: op() }), "items-off");
  assert.deepEqual(await a.call("setHat", { hat: "stationcap" }), { hat: "stationcap" });
  await rejects(start(a, far), "not-adjacent");
  const at = await freeNextTo(a);
  let res;
  for (let i = 0; i < 3; i++) {
    const s = await start(a, at); assert.equal(s.aid, null); res = await submit(a, s);
    assert.deepEqual([res.loot.stars, res.loot.chests, res.loot.bonusTile], [0, 0, null]);
  }
  assert.deepEqual([res.captured, res.player.energy, res.loot.starsTotal], [true, 300 - 18, v.stars]);
  assert.deepEqual({ ...(await bag(a)), hat: null }, v, "星星、道具、效果都沒動");
  await off(false);
  const s = await start(a, far); assert.deepEqual([s.aid, s.mode], ["rice", "claim"]);
  assert.equal((await submit(a, s)).loot.stars, 2); assert.equal((await bag(a)).starBoost, 2);
  // 作答中途關掉：已經用在這一題的道具照樣有效，但沒有星星；火車票先不算
  const s2 = await start(a, at); await use(a, "inkstone", { attemptId: s2.attemptId }); await off(true);
  const good = choiceFor(s2.question);
  assert.equal((await submit(a, s2, (good + 1) % 4)).retry, true);
  const f = await submit(a, s2, good); assert.deepEqual([f.correct, f.loot.stars], [true, 0]);
  await off(false); const s3 = await start(a, far); await off(true);
  const p = await submit(a, s3); assert.deepEqual([p.correct, p.note], [true, "not-adjacent"]);
  await off(false); assert.ok((await bag(a)).pass); await checkCounters(a.cls);
});

test("上線前的舊資料：沒有新欄位的玩家、土地、題目、紀錄都能繼續", async () => {
  const { a, b, target } = await rivals("453"), x = FieldValue.delete(), old = { aid: x, removed: x, paid: x, retryChoice: x };
  for (const p of [a, b]) await give(p, { hat: x, blessUntil: x });
  const s = await start(a, target); await db.doc(`pending/${a.uid}`).update(old);
  assert.deepEqual(await start(a, target), s, "重新整理還是同一題");
  const r = await submit(a, s);
  assert.deepEqual([r.correct, r.tile.hp, r.player.energy, r.loot.stars, r.aid], [true, 50, 294, 1, null]);
  const s2 = await start(a, target); await db.doc(`pending/${a.uid}`).update(old);
  await setBag(a, { items: { bittermelon: 1 } }); await use(a, "bittermelon", { attemptId: s2.attemptId });
  assert.equal((await submit(a, s2, false)).player.energy, 294, "舊題目當作付過 15");
  // 改版前已經答完的紀錄重送
  const ref = db.doc(`attempts/${s.attemptId}`), { loot: _l, aid: _a, aidBack: _b, ...before } = (await ref.get()).get("result");
  await ref.update({ result: before, aid: x, firstChoice: x });
  assert.deepEqual(await submit(a, s), before);
  assert.deepEqual(await b.call("setHat", { hat: null }), { hat: null });
  await checkCounters(a.cls);
});

test("拿不到也用不到別人的背包；全程沒有未預期錯誤", async () => {
  await openClass("454", [1, 2]); const a = await student("45401"), b = await student("45402");
  await setBag(a, { stars: 9, items: { honey: 1 } });
  assert.equal((await b.call("myBag", { uid: a.uid })).bag.stars, 0);
  await rejects(b.call("useItem", { item: "honey", opId: op(), uid: a.uid }), "no-item");
  const s = await start(a, await freeNextTo(a)); await setBag(b, { items: { eggplant: 1 } });
  await rejects(use(b, "eggplant", { attemptId: s.attemptId }), "no-attempt");
  assert.equal((await bag(a)).items.honey, 1);
  assert.deepEqual(errors.filter((e) => !/busy/.test(e)), []);
});
