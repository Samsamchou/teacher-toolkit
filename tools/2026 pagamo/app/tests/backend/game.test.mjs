// 遊戲流程（可控時鐘）
import test from "node:test";
import assert from "node:assert/strict";
import { svc, t, clock, MIN, DAY, rejects, codeOf, openClass, student, answer, choiceFor, give, own, freeNextTo, checkCounters, allTiles,
  world, key, neighbors, distance, db, QUESTIONS, errors } from "./helpers.mjs";

// b 家旁邊的一塊地 target，以及外圈可以站的位置 spot
function border(b) {
  for (const [bq, br] of neighbors(b.home.q, b.home.r)) {
    const spot = neighbors(bq, br).find(([q, r]) => world.ownable(q, r) && distance([q, r], [b.home.q, b.home.r]) === 2);
    if (spot) return { target: [bq, br], spot };
  }
  throw new Error("no border");
}
// b 的空地，但不要用到 skip
async function freeExcept(b, skip) {
  const owned = new Set((await allTiles(b.cls)).filter((x) => x.owner).map((x) => key(x.q, x.r)));
  for (const [q, r] of neighbors(b.home.q, b.home.r).flatMap(([x, y]) => neighbors(x, y)))
    if (world.ownable(q, r) && !owned.has(key(q, r)) && key(q, r) !== key(...skip)) return [q, r];
  throw new Error("no free");
}

test("進地圖：7 塊起始地、重複進入不變", async () => {
  await openClass("401", [1, 2]); const me = await student("40101");
  const p = await me.player();
  assert.deepEqual([p.tiles, p.energy, p.avatar, p.seat, p.home], [7, 300, null, 1, { q: world.SPAWNS[1].q, r: world.SPAWNS[1].r }]);
  assert.equal((await allTiles("115_401")).length, 7);
  clock.add(MIN);
  assert.deepEqual((await me.call("enterGame")).player, { uid: me.uid, ...p });
  // 第一次進入就連點 4 次
  const { ticket } = await svc.studentLogin({ sid: "40102", password: "eses0000" });
  const { token } = await svc.changePassword({ sid: "40102", ticket, newPassword: "eses1234" });
  const c = JSON.parse(Buffer.from(token.split(".")[1], "base64url")), auth = { uid: c.uid, token: c.claims };
  const rs = await Promise.all([1, 2, 3, 4].map(() => svc.enterGame({}, auth)));
  for (const x of rs) assert.deepEqual(x, rs[0]);
  assert.equal((await allTiles("115_401")).length, 14);
  await checkCounters("115_401");
  assert.deepEqual(await me.call("setAvatar", { avatar: "zunbo" }), { avatar: "zunbo" });
  await rejects(me.call("setAvatar", { avatar: "hacker" }), "bad-avatar");
  await rejects(svc.enterGame({}, undefined), "not-signed-in");
});

test("起點被佔：只拿空的；中心被佔就搬到附近空地", async () => {
  await openClass("402", [1, 2, 3]); const a = await student("40201");
  const s2 = world.SPAWNS[2], s3 = world.SPAWNS[3];
  for (const [q, r] of neighbors(s2.q, s2.r).slice(0, 2)) await own(a, q, r);
  await own(a, s3.q, s3.r);
  const b = await student("40202"); assert.equal((await b.player()).tiles, 5); assert.deepEqual(b.home, { q: s2.q, r: s2.r });
  const c = await student("40203"); assert.equal((await c.player()).tiles, 7); assert.notDeepEqual(c.home, { q: s3.q, r: s3.r });
  console.log(`# 中心被佔時搬家距離 ${distance([c.home.q, c.home.r], [s3.q, s3.r])} 格`);
  await checkCounters("115_402");
});

test("選地規則：相鄰、可佔領、保護、能量、最高等級", async () => {
  await openClass("403", [1, 2]); const a = await student("40301"), b = await student("40302");
  for (const bad of [{}, { q: "1", r: 1 }, { q: 1.5, r: 1 }, { q: 999, r: 0 }, null]) await rejects(a.call("startQuestion", bad), "bad-format");
  for (const type of ["canal", "river", "rail", "landmark"]) {
    const x = [...world.TILES.values()].find((y) => y.type === type);
    assert.ok(x, type); await rejects(a.call("startQuestion", { q: x.q, r: x.r }), "not-ownable");
  }
  await rejects(a.call("startQuestion", b.home), "not-adjacent");
  const far = [...world.TILES.values()].find((x) => world.ownable(x.q, x.r) && distance([x.q, x.r], [a.home.q, a.home.r]) > 4);
  await rejects(a.call("startQuestion", { q: far.q, r: far.r }), "not-adjacent");
  // a 站到 b 旁邊
  const { target: [bq, br], spot } = border(b);
  await own(a, ...spot);
  await rejects(a.call("startQuestion", { q: bq, r: br }), "protected"); // 剛加入
  clock.add(3 * DAY);
  await rejects(a.call("startQuestion", { q: bq, r: br }), "protected"); // 只有 7 塊
  await own(b, ...(await freeNextTo(b)));
  const s = await a.call("startQuestion", { q: bq, r: br });
  assert.deepEqual([s.mode, s.hp, s.maxHp, s.energy], ["attack", 75, 75, 285]);
  // 能量
  await give(a, { energy: 14, energyAt: clock.now() });
  const free = await freeNextTo(a);
  await assert.rejects(a.call("startQuestion", { q: free[0], r: free[1] }), (e) => e.details.code === "low-energy" && e.details.energy === 14);
  clock.add(DAY / 300);
  assert.equal((await a.call("startQuestion", { q: free[0], r: free[1] })).energy, 0);
  await give(a, { energy: 300, energyAt: clock.now() });
  await own(a, a.home.q, a.home.r, { level: 5 });
  await rejects(a.call("startQuestion", a.home), "max-level");
});

test("出題不洩漏答案；重新整理不重複扣能量；換地就放棄舊題；逾時", async () => {
  await openClass("404", [1]); const a = await student("40401"), [q, r] = await freeNextTo(a);
  const s = await a.call("startQuestion", { q, r });
  assert.deepEqual(Object.keys(s).sort(), ["aid", "attemptId", "energy", "expiresAt", "hp", "maxHp", "mode", "question", "removed"]);
  assert.ok(Object.keys(s.question).every((k) => ["id", "type", "prompt", "passage", "options"].includes(k)));
  const x = QUESTIONS.find((y) => y.id === s.question.id);
  assert.ok(!JSON.stringify(s).includes(x.explainZh));
  assert.equal(x.grade, 4); assert.deepEqual([...s.question.options].sort(), [...x.options].sort());
  clock.add(MIN);
  assert.deepEqual(await a.call("startQuestion", { q, r }), s); // 同一題、同順序、同能量
  assert.equal((await a.player()).energy, 285);
  const two = await a.call("startQuestion", a.home);
  assert.equal(two.mode, "train"); assert.notEqual(two.attemptId, s.attemptId);
  await rejects(a.call("submitAnswer", { attemptId: s.attemptId, choice: 0 }), "no-attempt");
  for (const choice of [-1, 4, "0", null, 1.2]) await rejects(a.call("submitAnswer", { attemptId: two.attemptId, choice }), "bad-format");
  await rejects(a.call("submitAnswer", { attemptId: "../../x", choice: 0 }), "bad-format");
  clock.add(10 * MIN);
  await rejects(a.call("submitAnswer", { attemptId: two.attemptId, choice: 0 }), "expired");
  assert.notEqual((await a.call("startQuestion", a.home)).attemptId, two.attemptId);
});

test("洗牌：正確答案會出現在不同位置", async () => {
  await openClass("405", [1]); const a = await student("40501"), seen = new Set();
  for (let i = 0; i < 24; i++) {
    clock.add(11 * MIN); await give(a, { energy: 300, energyAt: clock.now() });
    const s = await a.call("startQuestion", a.home); seen.add(choiceFor(s.question));
  }
  assert.ok(seen.size >= 3, [...seen].join());
});

test("佔領：答錯不扣血、3 次答對佔領、重送不重算、有紀錄", async () => {
  await openClass("406", [1, 2]); const a = await student("40601"), b = await student("40602"), [q, r] = await freeNextTo(a);
  const w = await answer(a, q, r, false);
  assert.deepEqual([w.correct, w.captured, w.tile.hp, w.player.energy, w.player.answered, w.player.correct], [false, false, 75, 285, 1, 0]);
  assert.equal(await a.tile(q, r), undefined);
  const s = await a.call("startQuestion", { q, r }), choice = choiceFor(s.question);
  await rejects(b.call("submitAnswer", { attemptId: s.attemptId, choice }), "no-attempt"); // 別人的題目
  // 同一題同時送 6 次（連點、網路重送）
  const rs = await Promise.all(Array.from({ length: 6 }, () => a.call("submitAnswer", { attemptId: s.attemptId, choice })));
  for (const x of rs) assert.deepEqual(x, rs[0]);
  assert.deepEqual([rs[0].correct, rs[0].answerIndex, rs[0].tile.hp, rs[0].tile.owner, rs[0].player.energy], [true, choice, 50, null, 279]);
  // 重送時改答案也沒用；別人也拿不到結果
  assert.deepEqual(await a.call("submitAnswer", { attemptId: s.attemptId, choice: (choice + 1) % 4 }), rs[0]);
  await rejects(b.call("submitAnswer", { attemptId: s.attemptId, choice }), "no-attempt");
  assert.equal((await a.player()).answered, 2);
  assert.equal((await answer(a, q, r)).tile.hp, 25);
  const c = await answer(a, q, r);
  assert.deepEqual([c.captured, c.tile, c.player.tiles], [true, { q, r, owner: a.uid, seat: 1, level: 1, hp: 75, maxHp: 75 }, 8]);
  assert.deepEqual((await a.tile(q, r)).hits, {});
  const log = (await db.collection("attempts").where("uid", "==", a.uid).get()).docs.map((d) => d.data());
  assert.equal(log.length, 4); assert.equal(log.filter((x) => x.correct).length, 3);
  for (const x of log) assert.ok(x.sid === "40601" && x.classDoc === "115_406" && x.questionId && x.mode === "claim" && x.at && x.result);
  await checkCounters("115_406");
});

test("升級：3 次答對升一級", async () => {
  await openClass("407", [1]); const a = await student("40701"), h = a.home;
  assert.equal((await answer(a, h.q, h.r)).tile.hp, 50); await answer(a, h.q, h.r);
  const up = await answer(a, h.q, h.r);
  assert.deepEqual([up.leveled, up.captured, up.tile.level, up.tile.hp], [true, false, 2, 75]);
  assert.equal((await a.player()).tiles, 7);
});

test("攻打：佔領後雙方計數正確；保護與換主人在送出時重新檢查", async () => {
  await openClass("408", [1, 2, 3]); const a = await student("40801"), b = await student("40802"), c = await student("40803");
  clock.add(4 * DAY);
  const { target: [bq, br], spot } = border(b);
  await own(a, ...spot); await own(b, ...(await freeExcept(b, spot))); await own(b, bq, br, { level: 2 });
  for (const hp of [75, 50, 25]) { const x = await answer(a, bq, br); assert.deepEqual([x.tile.hp, x.tile.maxHp], [hp, 100]); }
  const win = await answer(a, bq, br);
  assert.deepEqual([win.captured, win.tile.owner, win.tile.level], [true, a.uid, 1]);
  assert.equal((await b.player()).tiles, 7); await checkCounters("115_408");
  // 作答途中對方掉到 7 塊 → 不扣血
  await own(b, bq, br);
  const s = await a.call("startQuestion", { q: bq, r: br });
  await give(b, { tiles: 7 });
  const r1 = await a.call("submitAnswer", { attemptId: s.attemptId, choice: choiceFor(s.question) });
  assert.deepEqual([r1.correct, r1.note, r1.captured, r1.tile.hp], [true, "protected", false, 75]);
  // 作答途中土地被別人拿走 → 不扣血
  await give(b, { tiles: 8 });
  const s2 = await a.call("startQuestion", { q: bq, r: br });
  await own(c, bq, br);
  const r2 = await a.call("submitAnswer", { attemptId: s2.attemptId, choice: choiceFor(s2.question) });
  assert.deepEqual([r2.correct, r2.note, r2.captured, r2.tile.owner], [true, "taken", false, c.uid]);
  await checkCounters("115_408");
});

test("兩人同時完成最後一擊：只有一個主人（重複 8 輪）", async () => {
  await openClass("409", [1, 2]); const a = await student("40901"), b = await student("40902");
  const free = [...world.TILES.values()].filter((x) => world.ownable(x.q, x.r) && x.r > 14);
  let round = 0, first = 0;
  for (const x of free) {
    if (round >= 8) break;
    const near = neighbors(x.q, x.r).filter(([q, r]) => world.ownable(q, r));
    const cur = new Set((await allTiles("115_409")).filter((y) => y.owner).map((y) => key(y.q, y.r)));
    if (near.length < 2 || [[x.q, x.r], ...near].some(([q, r]) => cur.has(key(q, r)))) continue;
    round++;
    await own(a, ...near[0]); await own(b, ...near[1]);
    for (const p of [a, b]) { await give(p, { energy: 300, energyAt: clock.now() }); await answer(p, x.q, x.r); await answer(p, x.q, x.r); }
    const [sa, sb] = await Promise.all([a, b].map((p) => p.call("startQuestion", { q: x.q, r: x.r })));
    const pairs = round % 2 ? [[a, sa], [b, sb]] : [[b, sb], [a, sa]];
    const rs = await Promise.all(pairs.map(([p, s]) => p.call("submitAnswer", { attemptId: s.attemptId, choice: choiceFor(s.question) })));
    assert.equal(rs.filter((y) => y.captured).length, 1, "剛好一人佔領");
    const i = rs[0].captured ? 0 : 1, win = pairs[i][0], lose = rs[1 - i];
    if (win === a) first++;
    assert.equal((await a.tile(x.q, x.r)).owner, win.uid);
    assert.deepEqual([lose.correct, lose.note, lose.tile.owner], [true, "taken", win.uid]);
    await checkCounters("115_409");
  }
  assert.equal(round, 8);
  console.log(`# 8 輪搶地：1 號贏 ${first}、2 號贏 ${8 - first}`);
});

test("25 人同時登入、進場、答題", async () => {
  const seats = Array.from({ length: 25 }, (_, i) => i + 1), cls = "410";
  await openClass(cls, seats);
  const t0 = performance.now();
  const all = await Promise.all(seats.map((s) => student(`${cls}${String(s).padStart(2, "0")}`, `eses1${100 + s}`)));
  const t1 = performance.now();
  await checkCounters("115_410");
  assert.equal((await allTiles("115_410")).length, 175);
  for (let round = 0; round < 3; round++) {
    const spots = await Promise.all(all.map(freeNextTo));
    await Promise.all(all.map((m, i) => answer(m, ...spots[i], (i + round) % 4 !== 0)));
  }
  const t2 = performance.now();
  for (const m of all) assert.equal((await m.player()).answered, 3);
  await checkCounters("115_410");
  console.log(`# 25 人登入＋進場 ${Math.round(t1 - t0)} ms；25 人各答 3 題 ${Math.round(t2 - t1)} ms`);
});

test("全班 30 個座號都進得了地圖並能答題；全程沒有未預期錯誤", async () => {
  const seats = Array.from({ length: 30 }, (_, i) => i + 1);
  await openClass("411", seats);
  const all = await Promise.all(seats.map((s) => student(`411${String(s).padStart(2, "0")}`)));
  for (const m of all) assert.equal((await m.player()).tiles, 7);
  const codes = await Promise.all(all.map(async (m) => codeOf(answer(m, ...(await freeNextTo(m))))));
  assert.deepEqual([...new Set(codes)], ["ok"]);
  assert.deepEqual(errors.filter((e) => !/busy/.test(e)), []);
});

test("重設地圖時學生正在答題：結束後沒有孤兒土地，計數正確", async () => {
  await openClass("412", [1, 2, 3, 4, 5, 6]);
  const all = await Promise.all([1, 2, 3, 4, 5, 6].map((s) => student(`4120${s}`)));
  const play = all.map(async (m) => { const out = []; for (let i = 0; i < 4; i++) out.push(await codeOf(answer(m, m.home.q, m.home.r)), await codeOf(m.call("enterGame"))); return out; });
  const reset = t("teacherResetMap", { cls: "412", confirm: "412" });
  const codes = new Set((await Promise.all(play)).flat()); await reset;
  assert.ok([...codes].every((c) => ["ok", "not-entered", "busy", "no-attempt", "not-adjacent"].includes(c)), [...codes].join());
  for (const m of all) await m.call("enterGame");
  await checkCounters("115_412");
  const players = new Set(all.map((m) => m.uid));
  for (const x of await allTiles("115_412")) assert.ok(x.owner === null || players.has(x.owner));
  assert.equal((await allTiles("115_412")).filter((x) => x.owner).length, 42);
});

test("答題中旁邊的地被搶光：答對也不能佔領孤立的地", async () => {
  await openClass("413", [1, 2]); const a = await student("41301"), b = await student("41302");
  const [q, r] = await freeNextTo(a);
  const mineNear = () => neighbors(q, r).filter(([x, y]) => world.ownable(x, y));
  assert.equal((await answer(a, q, r)).correct, true); assert.equal((await answer(a, q, r)).correct, true);
  const s = await a.call("startQuestion", { q, r });
  for (const [x, y] of mineNear()) if ((await a.tile(x, y))?.owner === a.uid) await own(b, x, y);
  const res = await a.call("submitAnswer", { attemptId: s.attemptId, choice: choiceFor(s.question) });
  assert.deepEqual([res.correct, res.captured, res.note], [true, false, "not-adjacent"]);
  assert.equal((await a.tile(q, r))?.owner ?? null, null);
  assert.equal((await a.tile(q, r)).hits[a.uid], 50, "不扣血");
  await rejects(a.call("startQuestion", { q, r }), "not-adjacent");
  await checkCounters("115_413");
});

test("重新整理：enterGame 帶回還沒答完的題目位置（不含題目），答完就沒有", async () => {
  await openClass("414", [1]); const a = await student("41401"), [q, r] = await freeNextTo(a);
  assert.equal((await a.call("enterGame")).pending, null);
  const s = await a.call("startQuestion", { q, r });
  const e = await a.call("enterGame");
  assert.deepEqual(e.pending, { q, r, expiresAt: s.expiresAt });
  await a.call("submitAnswer", { attemptId: s.attemptId, choice: 0 });
  assert.equal((await a.call("enterGame")).pending, null);
  const s2 = await a.call("startQuestion", { q, r }); clock.add(10 * MIN);
  assert.equal((await a.call("enterGame")).pending, null, "過期的不算");
  assert.ok(s2);
});
