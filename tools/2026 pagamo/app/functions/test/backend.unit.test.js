// 純邏輯單元測試（不需要模擬器）
import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, newTicket, hashTicket, ticketMatches } from "../lib/password.js";
import { settleEnergy } from "../lib/energy.js";
import { pickQuestion, orderOf, publicQuestion } from "../lib/questions.js";
import { fromLegacy, poolOf } from "../lib/bank.js";
import { parseEmails, teacherOf, studentOf, checkSession, needSid, needCls } from "../lib/guard.js";
import { isProtected, tileView } from "../lib/game.js";
import { sourceKey, lockOf, withFail, withoutSource, lockedUntilAny, locksSince, KEEP_SOURCES } from "../lib/locks.js";
import { clientIp } from "../lib/guard.js";
import { randomInt } from "node:crypto";
import { energyNow, NEW_PASSWORD, ENERGY_MAX } from "../shared/rules.js";
import { fail } from "../lib/errors.js";

const code = (c) => (e) => e.details?.code === c;
const DAY = 86400000;

test("密碼：每次鹽不同、可驗證、雜湊不含明碼", async () => {
  const a = await hashPassword("eses1234"), b = await hashPassword("eses1234");
  assert.notEqual(a.salt, b.salt); assert.notEqual(a.hash, b.hash);
  assert.equal(await verifyPassword("eses1234", a.hash, a.salt), true);
  assert.equal(await verifyPassword("eses1235", a.hash, a.salt), false);
  assert.ok(!JSON.stringify(a).includes("eses"));
});
test("新密碼規則", () => {
  for (const ok of ["eses0001", "eses1231", "eses9999"]) assert.ok(NEW_PASSWORD.test(ok), ok);
  for (const no of ["eses0000", "eses123", "eses12345", "ESES1234", "1234", "", "eses12a4", " eses1234", "eses1234\n"]) assert.ok(!NEW_PASSWORD.test(no), JSON.stringify(no));
});
test("票只存雜湊", () => {
  const t = newTicket();
  assert.notEqual(hashTicket(t), t);
  assert.ok(ticketMatches(t, hashTicket(t))); assert.ok(!ticketMatches(newTicket(), hashTicket(t))); assert.ok(!ticketMatches(t, null));
});
test("能量：零頭不遺失、封頂 300、與前端算法一致", () => {
  let p = { energy: 100, energyAt: 0 }, now = 0;
  for (let i = 0; i < 480; i++) { now += 30000; p = settleEnergy(p, now); assert.equal(energyNow(p, now), p.energy); }
  assert.equal(p.energy, 150); // 4 小時應恢復 50 點
  assert.equal(settleEnergy({ energy: 299, energyAt: 0 }, 0, 9).energy, ENERGY_MAX);
  assert.equal(settleEnergy({ energy: 300, energyAt: 0 }, DAY * 9, -15).energy, 285);
  const full = settleEnergy({ energy: 300, energyAt: 0 }, DAY, -15);
  assert.equal(energyNow(full, DAY), 285);
});
test("選題：同年級、短期內不重複；題庫只有一題也能運作", () => {
  const bank = Array.from({ length: 8 }, (_, i) => ({ id: `x${i}`, book: i < 5 ? "G3" : "G4", unit: "ALL", type: "choice" }));
  for (let n = 0; n < 50; n++) {
    const x = pickQuestion(poolOf(bank, { grade: 3 }), ["x0", "x1", "x2", "x3"], (m) => n % m);
    assert.equal(x.book, "G3"); assert.ok(!["x2", "x3"].includes(x.id), x.id); // 5 題的題庫避開最近 2 題
  }
  assert.equal(pickQuestion([{ id: "a" }], ["a"], () => 0).id, "a");
  assert.equal(poolOf(bank, { grade: 6 }).length, 8);
});
test("公開題目不含答案與解釋", () => {
  const q = fromLegacy({ id: "a", type: "choice", prompt: "?", options: ["A", "B", "C", "D"], answer: [2], explainZh: "z", explainEn: "e", grade: 3 });
  const order = orderOf(q, (n) => n - 1);
  assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
  const x = publicQuestion(q, [3, 2, 1, 0]);
  assert.deepEqual(x, { id: "a", type: "choice", prompt: "?", options: ["D", "C", "B", "A"] });
});
test("保護：加入未滿 3 天或 7 塊以下", () => {
  assert.ok(isProtected({ joinedAt: 0, tiles: 20 }, 3 * DAY - 1));
  assert.ok(!isProtected({ joinedAt: 0, tiles: 8 }, 3 * DAY));
  assert.ok(isProtected({ joinedAt: 0, tiles: 7 }, 30 * DAY));
});
test("土地血量依觀看者計算", () => {
  const t = { q: 0, r: 0, owner: "a", seat: 1, level: 3, hits: { a: 25, b: 50 } };
  assert.equal(tileView(t, "b").hp, 75); assert.equal(tileView(t, "b").maxHp, 125);
  assert.equal(tileView(t, "a").hp, 50); assert.equal(tileView(t, "a").maxHp, 75);
});
test("老師身分：只接受名單內、已驗證的 Google 帳號", () => {
  const list = parseEmails(" Teacher@Example.com , ");
  assert.deepEqual(list, ["teacher@example.com"]);
  const tok = (o = {}, p = "google.com") => ({ uid: "t", token: { email: "teacher@example.com", email_verified: true, firebase: { sign_in_provider: p }, ...o } });
  assert.ok(teacherOf(tok(), list));
  for (const bad of [tok({ email_verified: false }), tok({ email: "x@example.com" }), tok({}, "password"), tok({ role: "student" }), tok({ email: undefined })])
    assert.throws(() => teacherOf(bad, list), code("not-teacher"));
  assert.throws(() => teacherOf(tok({ email: "" }), parseEmails("")), code("not-teacher"));
  assert.throws(() => teacherOf(undefined, list), code("not-signed-in"));
});
test("學生身分與連線版本", () => {
  const me = studentOf({ uid: "stu_115_50102", token: { role: "student", cls: "115_501", sid: "50102", seat: 2, sv: 1 } });
  assert.equal(me.accountId, "115_50102");
  assert.throws(() => studentOf({ uid: "t", token: { email: "teacher@example.com" } }), code("not-student"));
  const snap = (o) => ({ data: () => o });
  assert.ok(checkSession(me, snap({ sv: 1, mustChange: false, classDoc: "115_501" })));
  for (const o of [undefined, { sv: 2, mustChange: false, classDoc: "115_501" }, { sv: 1, mustChange: true, classDoc: "115_501" }])
    assert.throws(() => checkSession(me, snap(o)), code("session-ended"));
});
test("格式檢查", () => {
  for (const no of ["70101", "50131", "50100", "5010", 50102, null, "50102\n", { a: 1 }]) assert.throws(() => needSid(no), code("bad-format"));
  for (const no of ["701", "500", "5", null]) assert.throws(() => needCls(no), code("bad-format"));
  assert.equal(needSid("50102"), "50102");
  assert.equal(fail("locked", { until: 5 }).details.until, 5);
});

test("選題：15 題的題庫不會變成固定循環，最近 7 題不重複", () => {
  const bank = Array.from({ length: 15 }, (_, i) => ({ id: `q${i}`, grade: 4 }));
  let recent = []; const ids = [];
  for (let n = 0; n < 60; n++) { const x = pickQuestion(bank, recent, randomInt); ids.push(x.id); recent = [...recent, x.id].slice(-30); }
  for (let i = 7; i < ids.length; i++) assert.ok(!ids.slice(i - 7, i).includes(ids[i]), `第 ${i} 題重複`);
  assert.notDeepEqual(ids.slice(15, 30), ids.slice(30, 45), "第 16–30 題和 31–45 題不應完全相同");
});
test("密碼錯誤次數按來源分開：外面的人鎖不住教室裡的學生", () => {
  const A = sourceKey("203.0.113.5"), B = sourceKey("198.51.100.7"), MIN = 60000;
  assert.match(A, /^s[0-9a-f]{16}$/); assert.notEqual(A, B); assert.equal(sourceKey(undefined), sourceKey("unknown"));
  let a = { locks: {} }; const now = 1e12;
  for (let i = 1; i <= 5; i++) { const f = withFail(a, A, now + i); a = { locks: f.locks }; assert.equal(f.n, i); assert.equal(!!f.until, i === 5); }
  assert.ok(lockOf(a, A, now + 10)); assert.equal(lockOf(a, B, now + 10), 0, "另一個來源不受影響");
  assert.equal(lockedUntilAny(a, now + 10), now + 5 + 5 * MIN); assert.equal(locksSince(a, now), 1);
  assert.equal(lockOf(a, A, now + 5 + 5 * MIN), 0, "5 分鐘後自動解開");
  assert.equal(withFail(a, A, now + 5 + 5 * MIN).n, 1, "鎖過期後重新計算");
  assert.deepEqual(withoutSource(a, A, now + 20), {});
  // 很多來源灌進來：只留最近的幾個，文件不會無限變大
  for (let i = 0; i < 40; i++) a = { locks: withFail(a, sourceKey(`10.0.0.${i}`), now + 100 + i).locks };
  assert.equal(Object.keys(a.locks).length, KEEP_SOURCES);
});
test("連線來源只信任 Google 前端加上的最後一個 IP", () => {
  assert.equal(clientIp({ headers: { "x-forwarded-for": "1.1.1.1, 203.0.113.9" }, ip: "10.0.0.1" }), "203.0.113.9");
  assert.equal(clientIp({ headers: {}, ip: "127.0.0.1" }), "127.0.0.1");
  assert.equal(clientIp(undefined), "unknown");
});
