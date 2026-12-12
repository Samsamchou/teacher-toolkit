// 道具純規則：機率、保底、每日上限、道具包、堆疊、套組（不需要模擬器）
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadBag, bagView, draw, openPack, addItem, takeItem, giveBack, rollItem, pickWeighted, hatsOf, taipeiDay, replayOf, remember, rewardOf, fruitLeft, eatFruit } from "../lib/items.js";
import { isProtected, isShielded, paidOf } from "../lib/board.js";
import { ITEMS, SETS, HATS, setItems, PITY, MAX_STACK, DRAWS_PER_DAY, PACKS, FRUIT_PER_DAY } from "../shared/items.js";

const code = (c) => (e) => e.details?.code === c;
const JUNE = Date.UTC(2026, 5, 10, 4), DEC = Date.UTC(2026, 11, 12, 4);
const me = { uid: "u", classDoc: "115_501" };
const bagOf = (o = {}) => loadBag(o, me);
// 照順序給指定的亂數，同時檢查範圍
const script = (...list) => { const f = (n) => { const v = list.shift(); assert.ok(v >= 0 && v < n, `亂數 ${v} 超出 0…${n - 1}`); return v; }; f.left = () => list.length; return f; };
// 固定種子的亂數（mulberry32），模擬結果每次都一樣
const seeded = (a) => (n) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n); };
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}：${got.toFixed(4)}，應該是 ${want}±${tol}`);
const one = (pity, ...r) => { const b = bagOf({ chests: 1, pity }), f = script(...r), p = draw(b, "chest", JUNE, f); assert.equal(f.left(), 0); return { p, b }; };

test("目錄：15 種＝常見 7、少見 5、稀有 3；每套 5 種", () => {
  const n = (r) => Object.values(ITEMS).filter((x) => x.rarity === r).length;
  assert.deepEqual([n("common"), n("uncommon"), n("rare")], [7, 5, 3]);
  for (const s of Object.keys(SETS)) assert.equal(setItems(s).length, 5);
});
test("紅包 25%：0–24 是紅包、25–99 是道具；金額照 50/30/15/5 的界線", () => {
  for (const [r, coins] of [[0, 10], [49, 10], [50, 20], [79, 20], [80, 50], [94, 50], [95, 100], [99, 100]]) {
    const { p, b } = one(0, 24, r);
    assert.deepEqual([p, b.coins, b.pity, b.chests], [{ kind: "envelope", coins }, coins, 1, 0]);
  }
  assert.equal(one(0, 25, 0, 0).p.kind, "item");
});
test("稀有度 70／25／5 的界線", () => {
  for (const [r, rarity] of [[0, "common"], [69, "common"], [70, "uncommon"], [94, "uncommon"], [95, "rare"], [99, "rare"]]) {
    const { p, b } = one(3, 99, r, 0);
    assert.deepEqual([p.rarity, ITEMS[p.id].rarity, b.pity, b.items[p.id], b.seen[p.id]], [rarity, rarity, rarity === "rare" ? 0 : 4, 1, JUNE]);
  }
});
test("10 萬次模擬：25% 紅包、70／25／5、同稀有度平均、金額比例", () => {
  const rnd = seeded(20261212), N = 100000, kind = {}, rar = {}, ids = {}, money = {};
  for (let i = 0; i < N; i++) {
    const p = draw(bagOf({ chests: 1 }), "chest", JUNE, rnd); // 每次都是新背包：不受保底影響
    kind[p.kind] = (kind[p.kind] ?? 0) + 1;
    if (p.kind === "envelope") money[p.coins] = (money[p.coins] ?? 0) + 1; else { rar[p.rarity] = (rar[p.rarity] ?? 0) + 1; ids[p.id] = (ids[p.id] ?? 0) + 1; }
  }
  near(kind.envelope / N, 0.25, 0.006, "紅包");
  for (const [k, w] of [["common", 0.7], ["uncommon", 0.25], ["rare", 0.05]]) near(rar[k] / kind.item, w, 0.006, k);
  for (const [k, w] of [[10, 0.5], [20, 0.3], [50, 0.15], [100, 0.05]]) near(money[k] / kind.envelope, w, 0.012, `${k} 幣`);
  const each = { common: 0.7 / 7, uncommon: 0.25 / 5, rare: 0.05 / 3 };
  for (const id of Object.keys(ITEMS)) near(ids[id] / kind.item, each[ITEMS[id].rarity], 0.005, id);
});
test("保底：連續 10 次沒有稀有（紅包也算），第 11 次一定是稀有；不會提早", () => {
  const b = bagOf({ chests: 30 });
  for (let i = 1; i <= PITY; i++) {
    assert.equal(bagView(b, JUNE).pityLeft, PITY - (i - 1));
    const p = i % 2 ? draw(b, "chest", JUNE, script(0, 0)) : draw(b, "chest", JUNE, script(99, 0, 0)); // 紅包、常見輪流
    assert.notEqual(p.rarity, "rare"); assert.equal(b.pity, i);
  }
  assert.equal(bagView(b, JUNE).pityLeft, 0);
  const p = draw(b, "chest", JUNE, script(2)); // 只剩「哪一個稀有」這個亂數
  assert.equal(p.rarity, "rare"); assert.equal(b.pity, 0); assert.equal(bagView(b, JUNE).pityLeft, PITY);
  // 第 10 次還不保底
  assert.equal(draw(bagOf({ chests: 1, pity: 9 }), "chest", JUNE, script(0, 0)).kind, "envelope");
  // 星星和寶箱共用同一個計數
  assert.equal(draw(bagOf({ stars: 5, pity: 10 }), "star", JUNE, script(0)).rarity, "rare");
  // 長時間抽：兩個稀有之間最多隔 10 次
  const c = bagOf({ chests: 20000 }), rnd = seeded(7); let gap = 0, most = 0, rares = 0;
  for (let i = 0; i < 20000; i++) if (draw(c, "chest", JUNE, rnd).rarity === "rare") { rares++; gap = 0; } else most = Math.max(most, ++gap);
  assert.equal(most, 10);
  console.log(`# 含保底的稀有比例 ${((rares / 20000) * 100).toFixed(1)}%`);
});
test("12 月白柚權重 3，其他月份 1；月份看台北時間", () => {
  const share = (now) => { const rnd = seeded(5); let n = 0; for (let i = 0; i < 60000; i++) if (rollItem("common", now, rnd) === "pomelo") n++; return n / 60000; };
  near(share(JUNE), 1 / 7, 0.006, "6 月"); near(share(DEC), 3 / 9, 0.006, "12 月");
  const total = (now) => { let n; rollItem("common", now, (m) => { n = m; return 0; }); return n; };
  assert.equal(total(Date.UTC(2026, 10, 30, 15, 59, 59)), 7); assert.equal(total(Date.UTC(2026, 10, 30, 16)), 9); // 台北 12/1 00:00
  assert.equal(total(Date.UTC(2026, 11, 31, 15, 59, 59)), 9); assert.equal(total(Date.UTC(2026, 11, 31, 16)), 7);
});
test("每日 10 次：台北午夜換日；寶箱不算次數；星星不夠", () => {
  const before = Date.UTC(2026, 5, 10, 15, 59, 59, 999), after = before + 1, rnd = seeded(1); // 台北 23:59:59.999 → 00:00
  assert.deepEqual([taipeiDay(before), taipeiDay(after)], ["2026-06-10", "2026-06-11"]);
  const b = bagOf({ stars: 100, chests: 1 });
  for (let i = 0; i < DRAWS_PER_DAY; i++) { assert.equal(bagView(b, before).drawsLeft, 10 - i); draw(b, "star", before, rnd); }
  assert.deepEqual([b.stars, bagView(b, before).drawsLeft], [50, 0]);
  assert.throws(() => draw(b, "star", before, rnd), code("daily-limit")); assert.equal(b.stars, 50);
  assert.ok(draw(b, "chest", before, rnd));
  assert.equal(bagView(b, after).drawsLeft, 10); draw(b, "star", after, rnd);
  assert.deepEqual([b.draws, b.drawDay], [1, "2026-06-11"]);
  assert.throws(() => draw(bagOf({ stars: 4 }), "star", JUNE, rnd), code("no-stars"));
  assert.throws(() => draw(bagOf({}), "chest", JUNE, rnd), code("no-chest"));
});
test("能量水果每日上限：台北午夜換日；0＝不限；舊背包沒有欄位也能用", () => {
  const before = Date.UTC(2026, 5, 10, 15, 59, 59, 999), after = before + 1, b = bagOf({ items: { guava: 9 } });
  for (let i = 0; i < 5; i++) { assert.equal(bagView(b, before, false, 5).fruitLeft, 5 - i); eatFruit(b, before, 5); }
  assert.equal(fruitLeft(b, before, 5), 0);
  assert.throws(() => eatFruit(b, before, 5), (e) => e.details.code === "fruit-limit" && e.details.limit === 5 && /[一-龥]/.test(e.message)); assert.equal(b.fruits, 5);
  assert.equal(fruitLeft(b, after, 5), 5); eatFruit(b, after, 5); assert.deepEqual([b.fruits, b.fruitDay, fruitLeft(b, after, 5)], [1, "2026-06-11", 4]);
  const c = bagOf(); for (let i = 0; i < 40; i++) eatFruit(c, before, 0);
  assert.equal(fruitLeft(c, before, 0), null); assert.equal(bagView(c, before, false, 0).fruitLeft, null);
  assert.equal(fruitLeft(c, before, 5), 0, "不限的時候也有記，改回上限馬上有效");
  assert.equal(bagView(bagOf({ fruits: "x", fruitDay: undefined }), before, false, 5).fruitLeft, 5);
  assert.deepEqual([FRUIT_PER_DAY, fruitLeft(bagOf(), before)], [5, 5]); // 老師要改上限時，連這一行一起改
});
test("道具包：小包全常見、中包一定有少見、大包一定有稀有；不動保底；錢不夠", () => {
  const rnd = seeded(3), seen = { small: new Set(), medium: new Set(), large: new Set() };
  for (let i = 0; i < 4000; i++) for (const k of Object.keys(PACKS)) {
    const b = bagOf({ coins: PACKS[k].price, pity: 10 }), p = openPack(b, k, JUNE, rnd);
    assert.deepEqual([p.length, b.coins, b.pity], [3, 0, 10]);
    if (k === "small") assert.ok(p.every((x) => x.rarity === "common"));
    if (k === "medium") assert.ok(p.some((x) => x.rarity === "uncommon"));
    if (k === "large") assert.ok(p.some((x) => x.rarity === "rare"));
    assert.equal(Object.values(b.items).reduce((s, n) => s + n, 0), 3);
    p.forEach((x) => seen[k].add(x.rarity));
  }
  assert.deepEqual([seen.small.size, seen.medium.size, seen.large.size], [1, 3, 3]);
  for (const k of Object.keys(PACKS)) assert.throws(() => openPack(bagOf({ coins: PACKS[k].price - 1 }), k, JUNE, rnd), code("no-coins"));
  for (const k of ["huge", "toString", "__proto__", ""]) assert.throws(() => openPack(bagOf({ coins: 999 }), k, JUNE, rnd), code("bad-item"));
});
test("堆疊上限 9：第 10 個換成 10 柚子幣，圖鑑照樣登記、時間不改", () => {
  const b = bagOf();
  for (let i = 1; i <= MAX_STACK; i++) assert.equal(addItem(b, "guava", i).overflow, false);
  assert.deepEqual(addItem(b, "guava", 99), { kind: "item", id: "guava", rarity: "common", overflow: true });
  assert.deepEqual([b.items.guava, b.coins, b.seen.guava], [9, 10, 1]);
  for (let i = 0; i < 9; i++) takeItem(b, "guava");
  assert.deepEqual(b.items, {}); assert.throws(() => takeItem(b, "guava"), code("no-item")); assert.equal(b.seen.guava, 1, "用掉也不會從圖鑑消失");
});
test("套組與帽子：缺一種就沒有；三套各自獨立", () => {
  for (const s of Object.keys(SETS)) {
    const seen = Object.fromEntries(setItems(s).map((id) => [id, 1]));
    assert.deepEqual(hatsOf(seen), [SETS[s].hat]);
    for (const id of setItems(s)) { const { [id]: _x, ...less } = seen; assert.deepEqual(hatsOf(less), []); }
  }
  assert.deepEqual(hatsOf(Object.fromEntries(Object.keys(ITEMS).map((id) => [id, 1]))), HATS);
});
test("沒有背包的舊學生、欄位壞掉的資料都當成 0", () => {
  const v = bagView(loadBag(undefined, me), JUNE, false);
  assert.deepEqual(v, { stars: 0, coins: 0, chests: 0, items: {}, seen: {}, drawsLeft: 10, fruitLeft: FRUIT_PER_DAY || null, pityLeft: 10, armed: null, extraChest: false, openGate: false, starBoost: 0, pass: null, hat: null, hats: [], off: false });
  const b = bagOf({ stars: -5, coins: "9", items: { guava: 2, hacker: 9, rice: -1 }, pass: { q: 1, r: 1, until: JUNE } });
  assert.deepEqual([b.stars, b.coins, b.items], [0, 0, { guava: 2 }]); assert.equal(bagView(b, JUNE).pass, null, "過期的火車票不顯示");
  for (const k of ["uid", "classDoc", "last", "ops", "pity"]) assert.ok(!(k in v), k);
});
test("重送：同編號同內容回傳舊結果；換內容或更早的編號都拒絕", () => {
  const b = bagOf();
  assert.equal(replayOf(b, "a", "x"), null); remember(b, "a", "n", "x", { v: 1 });
  assert.deepEqual(replayOf(b, "a", "x"), { v: 1 }); assert.throws(() => replayOf(b, "a", "y"), code("op-used"));
  remember(b, "b", "n", "x", { v: 2 }); assert.throws(() => replayOf(b, "a", "x"), code("op-used"));
  for (let i = 0; i < 50; i++) remember(b, `k${i}`, "n", "x", {}); assert.equal(b.ops.length, 20);
});
test("答題獎勵：星星、頭巾、花瓣、開閘", () => {
  const no = () => { throw new Error("不該用到亂數"); }, tile = [[1, 2], [3, 4], [5, 6]];
  let b = bagOf();
  assert.deepEqual(rewardOf(b, { correct: false, captured: false, free: [] }, no), { stars: 0, chests: 0, bonusTile: null });
  assert.deepEqual(rewardOf(b, { correct: true, captured: true, free: tile }, no), { stars: 1, chests: 1, bonusTile: null });
  assert.deepEqual([b.stars, b.chests], [1, 1]);
  b = bagOf({ starBoost: 3, extraChest: true, openGate: true });
  assert.equal(rewardOf(b, { correct: true, captured: false, free: [] }, no).stars, 2); assert.equal(rewardOf(b, { correct: false, captured: false, free: [] }, no).stars, 0);
  assert.deepEqual([b.starBoost, b.extraChest, b.openGate], [1, true, true], "沒有佔領就不會用掉");
  assert.deepEqual(rewardOf(b, { correct: true, captured: true, free: [] }, no), { stars: 2, chests: 2, bonusTile: null });
  assert.deepEqual([b.starBoost, b.extraChest, b.openGate], [0, false, true], "旁邊沒有空地：開閘留著");
  assert.deepEqual(rewardOf(b, { correct: true, captured: true, free: tile }, script(2)), { stars: 1, chests: 1, bonusTile: { q: 5, r: 6 } });
  assert.equal(b.openGate, false);
});
test("龍眼蜜退回：先放準備區，有東西就回背包", () => {
  const b = bagOf(); giveBack(b, "honey"); giveBack(b, "honey"); assert.deepEqual([b.armed, b.items], ["honey", { honey: 1 }]);
});
test("護盾、祝福、舊題目的能量", () => {
  const p = { joinedAt: 0, tiles: 20 }, now = 10 * 86400000;
  assert.ok(!isProtected(p, now)); assert.ok(!isProtected({ ...p, blessUntil: now }, now)); assert.ok(isProtected({ ...p, blessUntil: now + 1 }, now));
  assert.ok(!isShielded({}, now)); assert.ok(!isShielded(undefined, now)); assert.ok(!isShielded({ shieldUntil: now }, now)); assert.ok(isShielded({ shieldUntil: now + 1 }, now));
  assert.deepEqual([paidOf({}), paidOf({ paid: 0 }), paidOf({ paid: 15 })], [15, 0, 15]);
});
test("權重抽選的界線", () => {
  const rows = [["a", 2], ["b", 1]];
  assert.deepEqual([0, 1, 2].map((r) => pickWeighted(rows, () => r)), ["a", "a", "b"]);
});
test("每個錯誤代碼都有中文說明", async () => {
  const { fail } = await import("../lib/errors.js"), used = new Set();
  for (const f of ["items", "itemApi", "game", "teacher", "guard", "accounts", "service"])
    for (const m of readFileSync(new URL(`../lib/${f}.js`, import.meta.url), "utf8").matchAll(/fail\("([a-z-]+)"/g)) used.add(m[1]);
  assert.ok(used.size > 30);
  for (const c of used) if (c !== "internal") { const e = fail(c); assert.notEqual(e.message, fail("internal").message, c); assert.ok(e.message.length <= 45, c); }
});
