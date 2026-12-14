// 二水怪獸小遊戲：開始一場、回報領獎、每天 3 場、魔王條件（模擬器）
import test from "node:test";
import assert from "node:assert/strict";
import { ITEMS } from "../../functions/shared/items.js";
import { MINI_MONSTERS, MINI_BOSSES, MINI_LIMIT_MS, MINI_BOSS_LIMIT_MS, MINI_PER_DAY, MINI_OPEN_MS, MINI_GRACE_MS } from "../../functions/shared/mini.js";
import { miniPrize } from "../../functions/lib/mini.js";
import { loadBag } from "../../functions/lib/items.js";
import { db, svc, t, clock, MIN, DAY, TEACHER, rejects, openClass, student, choiceFor, give, own, freeNextTo, checkCounters, allTiles, docOf, world, neighbors, distance } from "./helpers.mjs";

const fill = (me) => give(me, { energy: 300, energyAt: clock.now() });
const raw = (me) => docOf(`bags/${me.uid}`);
const state = (me) => docOf(`minis/${me.uid}`);
/** 答一題（right＝答對或答錯），回傳 { attemptId, res } */
async function once(me, [q, r], right = true) {
  const s = await me.call("startQuestion", { q, r });
  return { attemptId: s.attemptId, res: await me.call("submitAnswer", { attemptId: s.attemptId, choice: choiceFor(s.question, right) }) };
}
/** 一直答對，直到這塊地佔領或升級；回傳最後那一次 */
async function finish(me, at) {
  await fill(me);
  for (let i = 0; i < 8; i++) { const x = await once(me, at); if (x.res.captured || x.res.leveled) return x; }
  throw new Error("沒有佔領成功");
}
const capture = async (me) => finish(me, await freeNextTo(me));
const begin = (me, attemptId) => me.call("miniStart", { attemptId });
const end = (me, attemptId, outcome) => me.call("miniEnd", { attemptId, outcome });
/** 佔領 → 開始一場 → 過 5 秒 → 回報 */
async function round(me, outcome) {
  const c = await capture(me), s = await begin(me, c.attemptId);
  assert.ok(s.mini, `應該可以開始：${s.why}`);
  clock.add(5000);
  return { ...c, start: s.mini, done: await end(me, c.attemptId, outcome) };
}
async function solo(cls) { await openClass(cls, [1]); return student(`${cls}01`); }
const countPrize = (b) => (b?.coins ?? 0) + Object.values(b?.items ?? {}).reduce((s, n) => s + n, 0);

test("佔領成功才有小遊戲：隨機一隻怪獸、25 秒；贏了領獎；重送不會多拿", async () => {
  const a = await solo("460"), c = await capture(a);
  const s = await begin(a, c.attemptId);
  assert.ok(MINI_MONSTERS.includes(s.mini.monster));
  assert.deepEqual([s.mini.boss, s.mini.limitMs, s.mini.rewardLeft, s.mini.attemptId, s.mini.q, s.mini.r], [false, MINI_LIMIT_MS, MINI_PER_DAY, c.attemptId, c.res.tile.q, c.res.tile.r]);
  assert.deepEqual((await begin(a, c.attemptId)).mini, s.mini, "重送＝同一場、同一隻");
  await rejects(end(a, c.attemptId, "won"), "bad-format"); // 不到 2.5 秒就贏：不可能
  for (const bad of [{ attemptId: c.attemptId, outcome: "win" }, { attemptId: "x", outcome: "won" }, {}, null]) await rejects(a.call("miniEnd", bad), "bad-format");
  const before = countPrize(await raw(a));
  clock.add(6000);
  const r = await end(a, c.attemptId, "won");
  assert.deepEqual([r.outcome, r.counted, r.rewardLeft], ["won", true, MINI_PER_DAY - 1]);
  assert.ok(r.prize.kind === "envelope" ? r.prize.coins > 0 : Object.hasOwn(ITEMS, r.prize.id));
  assert.ok(countPrize(await raw(a)) > before, "獎勵有進背包");
  assert.deepEqual(r.bag.coins, (await raw(a)).coins ?? 0);
  const bagAfter = await raw(a), again = await end(a, c.attemptId, "won");
  assert.deepEqual([again.outcome, again.prize, again.rewardLeft], [r.outcome, r.prize, r.rewardLeft]);
  assert.deepEqual(await raw(a), bagAfter, "重送不會再發一次獎");
  assert.equal((await end(a, c.attemptId, "lost")).outcome, "won", "同一場改口也沒用");
  assert.equal((await begin(a, c.attemptId)).mini, null, "同一次佔領只能玩一場");
  // 土地沒有因為小遊戲而改變
  assert.equal((await a.tile(c.res.tile.q, c.res.tile.r)).owner, a.uid); await checkCounters(a.cls);
});

test("不能開始的情況：沒佔領、答錯、別人的作答、亂給的編號、超過 3 分鐘、老師關掉道具", async () => {
  await openClass("461", [1, 2]);
  const a = await student("46101"), b = await student("46102"), at = await freeNextTo(a);
  await fill(a);
  const hit = await once(a, at); // 答對但還沒佔領
  assert.equal(hit.res.captured, false);
  assert.deepEqual(await begin(a, hit.attemptId), { mini: null, why: "no-capture" });
  const miss = await once(a, at, false);
  assert.equal((await begin(a, miss.attemptId)).mini, null);
  const c = await finish(a, at);
  assert.equal((await begin(b, c.attemptId)).mini, null, "別人的作答不能拿來開");
  assert.equal((await begin(a, "A".repeat(20))).mini, null);
  await rejects(a.call("miniStart", { attemptId: "短" }), "bad-format");
  clock.add(MINI_OPEN_MS + 1000);
  assert.deepEqual(await begin(a, c.attemptId), { mini: null, why: "used" });
  // 老師關掉道具：小遊戲不出現；打開後恢復
  const c2 = await capture(a);
  await t("teacherItems", { cls: "461", off: true });
  assert.deepEqual(await begin(a, c2.attemptId), { mini: null, why: "off" });
  await t("teacherItems", { cls: "461", off: false });
  // 老師只關掉小遊戲：小遊戲不出現，道具照常；打開後恢復
  await rejects(a.call("teacherMini", { cls: "461", off: true }), "not-teacher"); await rejects(t("teacherMini", { cls: "461", off: "yes" }), "bad-format");
  assert.deepEqual(await t("teacherMini", { cls: "461", off: true }), { miniOff: true });
  assert.deepEqual([(await t("teacherClass", { cls: "461" })).miniOff, (await t("teacherClass", { cls: "461" })).itemsOff], [true, false]);
  assert.deepEqual(await begin(a, c2.attemptId), { mini: null, why: "off" });
  assert.deepEqual(await t("teacherMini", { cls: "461", off: false }), { miniOff: false });
  assert.ok((await begin(a, c2.attemptId)).mini);
  // 身分
  for (const [name, d] of [["miniStart", { attemptId: c2.attemptId }], ["miniEnd", { attemptId: c2.attemptId, outcome: "lost" }]]) {
    await rejects(svc[name](d, undefined), "not-signed-in");
    await rejects(svc[name](d, TEACHER), "not-student");
    await rejects(svc[name](d, { uid: a.uid, token: { ...a.auth.token, sv: 99 } }), "session-ended");
  }
  await rejects(end(b, c2.attemptId, "lost"), "no-mini"); // 別人回報不了我的這一場
  await rejects(end(a, "B".repeat(20), "lost"), "no-mini");
});

test("每天只有前 3 場有獎勵：輸贏都算一場、略過和太晚回報不算；隔天重新算", async () => {
  const a = await solo("462");
  const r1 = await round(a, "lost");
  assert.deepEqual([r1.done.outcome, r1.done.counted, r1.done.prize, r1.done.rewardLeft], ["lost", true, null, 2]);
  const skip = await round(a, "skip");
  assert.deepEqual([skip.done.outcome, skip.done.counted, skip.done.prize, skip.done.rewardLeft], ["skip", false, null, 2]);
  // 太晚才回報：不算、沒獎
  const c = await capture(a), s = await begin(a, c.attemptId);
  clock.add(s.mini.limitMs + MINI_GRACE_MS + 1000);
  const late = await end(a, c.attemptId, "won");
  assert.deepEqual([late.outcome, late.counted, late.prize, late.rewardLeft], ["late", false, null, 2]);
  const r2 = await round(a, "won"), r3 = await round(a, "won");
  assert.deepEqual([r2.done.counted, !!r2.done.prize, r2.done.rewardLeft, r3.done.counted, !!r3.done.prize, r3.done.rewardLeft], [true, true, 1, true, true, 0]);
  // 第 4 場：可以玩，但沒有獎勵
  const before = await raw(a), r4 = await round(a, "won");
  assert.deepEqual([r4.start.rewardLeft, r4.done.outcome, r4.done.counted, r4.done.prize, r4.done.rewardLeft], [0, "won", false, null, 0]);
  assert.deepEqual(countPrize(await raw(a)), countPrize(before));
  assert.equal((await state(a)).played, 4);
  // 隔天（台北時間換日）
  clock.add(DAY);
  const r5 = await round(a, "won");
  assert.deepEqual([r5.start.rewardLeft, r5.done.counted, !!r5.done.prize, r5.done.rewardLeft], [3, true, true, 2]);
  await checkCounters(a.cls);
});

test("魔王：升到最高級、搶回自己被搶走的地才出現；35 秒；一定給少見以上的道具", async () => {
  await openClass("463", [1, 2]);
  const a = await student("46301"), b = await student("46302");
  clock.add(4 * DAY); // 過了新手保護
  // 一般升級（2 級）：一般怪獸
  const home = [a.home.q, a.home.r], up = await finish(a, home);
  assert.deepEqual([up.res.leveled, up.res.tile.level], [true, 2]);
  const s1 = await begin(a, up.attemptId);
  assert.deepEqual([s1.mini.boss, s1.mini.limitMs, MINI_MONSTERS.includes(s1.mini.monster)], [false, MINI_LIMIT_MS, true]);
  clock.add(5000); await end(a, up.attemptId, "lost");
  // 升到 5 級：魔王
  await own(a, ...home, { level: 4 });
  const top = await finish(a, home);
  assert.equal(top.res.tile.level, 5);
  const s2 = await begin(a, top.attemptId);
  assert.deepEqual([s2.mini.boss, s2.mini.limitMs, MINI_BOSSES.includes(s2.mini.monster)], [true, MINI_BOSS_LIMIT_MS, true]);
  clock.add(8000);
  const won = await end(a, top.attemptId, "won");
  assert.equal(won.prize.kind, "item"); assert.ok(["uncommon", "rare"].includes(won.prize.rarity));
  // 搶別人的地（不是自己的舊地）：一般怪獸
  for (const p of [a, b]) { const tiles = (await allTiles(p.cls)).filter((x) => !x.owner); let n = 0; for (const x of tiles) { if (n >= 4) break; if (world.ownable(x.q, x.r) && distance([x.q, x.r], [p.home.q, p.home.r]) > 6 && distance([x.q, x.r], [a.home.q, a.home.r]) > 6 && distance([x.q, x.r], [b.home.q, b.home.r]) > 6) { await own(p, x.q, x.r); n++; } } }
  const spot = await freeNextTo(a); await own(b, ...spot);
  const take = await finish(a, spot);
  assert.equal(take.res.captured, true);
  assert.equal((await begin(a, take.attemptId)).mini.boss, false);
  clock.add(5000); await end(a, take.attemptId, "skip");
  // b 搶走那塊地，a 再搶回來：魔王（以前佔領過）
  await own(b, ...spot);
  const back = await finish(a, spot), s3 = await begin(a, back.attemptId);
  assert.deepEqual([back.res.captured, s3.mini.boss], [true, true]);
  clock.add(5000); await end(a, back.attemptId, "lost");
  // b 搶走 a 的出生區，a 搶回來：魔王（出生區不需要佔領紀錄）
  const near = neighbors(...home).find(([q, r]) => world.ownable(q, r));
  await own(b, ...near);
  const mine = await finish(a, near), s4 = await begin(a, mine.attemptId);
  assert.deepEqual([mine.res.captured, s4.mini.boss], [true, true]);
  await checkCounters(a.cls);
});

test("獎勵規則：一般怪獸有紅包也有道具；魔王不給紅包", () => {
  const me = { uid: "u", classDoc: "c" }, seq = (list) => { let i = 0; return (n) => list[i++ % list.length] % n; };
  const b1 = loadBag(null, me), p1 = miniPrize(b1, false, clock.now(), seq([0, 0])); // 0 < 50 → 紅包
  assert.deepEqual([p1.kind, b1.coins > 0], ["envelope", true]);
  const b2 = loadBag(null, me), p2 = miniPrize(b2, false, clock.now(), seq([99, 0, 0]));
  assert.deepEqual([p2.kind, p2.rarity, b2.items[p2.id]], ["item", "common", 1]);
  for (let i = 0; i < 40; i++) { const b = loadBag(null, me), p = miniPrize(b, true, clock.now(), seq([i * 7, i * 3, i])); assert.equal(p.kind, "item"); assert.notEqual(p.rarity, "common"); }
});
