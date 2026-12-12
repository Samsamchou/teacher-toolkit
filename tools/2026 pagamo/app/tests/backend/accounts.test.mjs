// 帳號流程（可控時鐘，直接呼叫邏輯層）
import test from "node:test";
import assert from "node:assert/strict";
import { svc, t, clock, MIN, rejects, codeOf, asAuth, acc, openClass, student, db, auth, TEACHER, give, docOf, errors } from "./helpers.mjs";

const login = (sid, password, ip = "203.0.113.10") => svc.studentLogin({ sid, password }, undefined, { ip });

test("首次登入完整流程", async () => {
  const sid = "50102";
  await rejects(login(sid, "eses0000"), "no-account");
  assert.deepEqual(await t("teacherCreateAccounts", { cls: "501", seats: [2, 3, 3] }), { created: 2, existing: 0 });
  assert.deepEqual(await t("teacherCreateAccounts", { cls: "501", seats: [2, 4] }), { created: 1, existing: 1 });
  await rejects(login(sid, "eses0000"), "first-login-closed");
  const { firstLoginUntil } = await t("teacherFirstLogin", { cls: "501", minutes: 30 });
  assert.equal(firstLoginUntil, clock.now() + 30 * MIN);

  const a = await login(sid, "eses0000");
  assert.deepEqual(Object.keys(a).sort(), ["mustChange", "ticket"]); // 改密碼前絕不發 token
  assert.equal((await acc(sid)).lastLoginAt, null);
  for (const weak of ["eses0000", "eses12", "12345678", "ESES1234", "", null, "eses12345"])
    await rejects(svc.changePassword({ sid, ticket: a.ticket, newPassword: weak }), "weak-password");
  const b = await svc.changePassword({ sid, ticket: a.ticket, newPassword: "eses4821" });
  assert.deepEqual([b.sid, b.seat, b.cls, b.lastLoginAt], [sid, 2, "501", null]);
  assert.deepEqual(asAuth(b.token), { uid: "stu_115_50102", token: { role: "student", cls: "115_501", sid, seat: 2, sv: 1 } });

  await rejects(login(sid, "eses0000"), "wrong-password");
  const first = clock.now(); clock.add(3 * MIN);
  const c = await login(sid, "eses4821");
  assert.equal(c.lastLoginAt, first); assert.ok(c.token);
  const second = clock.now(); clock.add(MIN);
  assert.equal((await login(sid, "eses4821")).lastLoginAt, second);
  const raw = JSON.stringify(await acc(sid));
  assert.ok(!raw.includes("eses4821") && !raw.includes(a.ticket), "資料庫不可有明碼或票");

  // 關閉後，還沒改密碼的同學不能登入，已改的不受影響
  await t("teacherFirstLogin", { cls: "501", minutes: 0 });
  await rejects(login("50103", "eses0000"), "first-login-closed");
  // 關閉時打預設密碼：改過與沒改過的帳號回一樣的話，外人分不出誰還在用預設密碼
  await rejects(login(sid, "eses0000"), "first-login-closed");
  assert.ok((await login(sid, "eses4821")).token);
  // 時間到自動關閉
  await t("teacherFirstLogin", { cls: "501", minutes: 1 }); clock.add(MIN);
  await rejects(login("50103", "eses0000"), "first-login-closed");
});

test("票：一次性、10 分鐘過期、不能給別人用；票還有效時第二個人拿不到票", async () => {
  await openClass("502", [1, 2, 3]);
  const { ticket } = await login("50201", "eses0000");
  await rejects(svc.changePassword({ sid: "50202", ticket, newPassword: "eses1111" }), "bad-ticket");
  await rejects(svc.changePassword({ sid: "50201", ticket: "x".repeat(43), newPassword: "eses1111" }), "bad-ticket");
  await rejects(svc.changePassword({ sid: "50201", newPassword: "eses1111" }), "bad-ticket");
  // 別人（同學或校外）也用預設密碼登入：不發第二張票，原本的學生照樣能改，老師看得到警告
  await assert.rejects(login("50201", "eses0000", "198.51.100.66"), (e) => e.details.code === "in-progress" && e.details.until === clock.now() + 10 * MIN);
  assert.equal((await t("teacherClass", { cls: "502" })).students[0].conflictAt, clock.now());
  assert.equal((await t("teacherClass", { cls: "502" })).students[0].changing, true);
  assert.ok((await svc.changePassword({ sid: "50202", ticket: "y".repeat(43), newPassword: "eses1111" }).catch((e) => e)).details.code === "bad-ticket");
  const { ticket: t2 } = await login("50202", "eses0000");
  clock.add(10 * MIN);
  await rejects(svc.changePassword({ sid: "50202", ticket: t2, newPassword: "eses1111" }), "bad-ticket");
  await rejects(svc.changePassword({ sid: "50201", ticket, newPassword: "eses1111" }), "bad-ticket");
  // 打錯學號：按「這不是我的學號」把票作廢，主人馬上可以登入
  const { ticket: wrong } = await login("50203", "eses0000");
  await rejects(svc.cancelTicket({ sid: "50203", ticket: "z".repeat(43) }), "bad-ticket");
  assert.deepEqual(await svc.cancelTicket({ sid: "50203", ticket: wrong }), { ok: true });
  await rejects(svc.changePassword({ sid: "50203", ticket: wrong, newPassword: "eses1111" }), "bad-ticket");
  assert.ok((await login("50203", "eses0000")).ticket);
  // 學生關掉畫面：老師按解鎖就能重來
  await rejects(login("50203", "eses0000"), "in-progress");
  await t("teacherUnlock", { sid: "50203" });
  assert.ok((await login("50203", "eses0000")).ticket);
  const { ticket: t3 } = await login("50201", "eses0000");
  // 同一張票同時送出 5 次，只有一次成功
  const rs = await Promise.all([1, 2, 3, 4, 5].map((n) => codeOf(svc.changePassword({ sid: "50201", ticket: t3, newPassword: `eses111${n}` }))));
  assert.deepEqual(rs.sort(), ["bad-ticket", "bad-ticket", "bad-ticket", "bad-ticket", "ok"]);
  await rejects(svc.changePassword({ sid: "50201", ticket: t3, newPassword: "eses2222" }), "bad-ticket");
});

test("錯 5 次鎖 5 分鐘；鎖住時正確密碼也不行；到期與老師解鎖", async () => {
  await openClass("503", [1]); const sid = "50301"; await student(sid, "eses7777");
  for (const left of [4, 3, 2, 1]) await assert.rejects(login(sid, "eses1111"), (e) => e.details.code === "wrong-password" && e.details.left === left);
  await assert.rejects(login(sid, "eses1111"), (e) => e.details.code === "locked" && e.details.until === clock.now() + 5 * MIN);
  await rejects(login(sid, "eses7777"), "locked");
  clock.add(5 * MIN - 1); await rejects(login(sid, "eses7777"), "locked");
  clock.add(1);
  await assert.rejects(login(sid, "eses1111"), (e) => e.details.left === 4, "到期後重新計算");
  assert.ok((await login(sid, "eses7777")).token);
  for (let i = 0; i < 5; i++) await codeOf(login(sid, "eses1111"));
  await rejects(login(sid, "eses7777"), "locked");
  assert.ok((await t("teacherClass", { cls: "503" })).students[0].lockedUntil > clock.now());
  await t("teacherUnlock", { sid });
  assert.ok((await login(sid, "eses7777")).token);
  assert.deepEqual((await acc(sid)).locks, {});
});

test("校外的人猜錯整班的密碼，教室裡的學生照樣能登入；老師可以全班解鎖", async () => {
  await openClass("510", [1, 2, 3]);
  const me = await student("51001", "eses7777"); await student("51002", "eses7777");
  const OUT = "198.51.100.23", ROOM = "203.0.113.10";
  for (const sid of ["51001", "51002", "51003"]) for (let i = 0; i < 5; i++) await codeOf(login(sid, "eses1111", OUT));
  for (const sid of ["51001", "51002", "51003"]) await rejects(login(sid, "eses7777", OUT), "locked");
  assert.ok((await login("51001", "eses7777", ROOM)).token, "教室裡的學生不受影響");
  assert.ok((await login("51003", "eses0000", ROOM)).ticket, "還沒首次登入的同學也不受影響");
  const c = await t("teacherClass", { cls: "510" });
  assert.equal(c.locksLastHour, 3); assert.ok(c.students.every((s) => s.lockedUntil > clock.now()));
  assert.deepEqual(await t("teacherUnlockClass", { cls: "510" }), { unlocked: 3 });
  assert.ok((await login("51002", "eses7777", OUT)).token);
  assert.equal((await t("teacherClass", { cls: "510" })).students[2].changing, true, "全班解鎖不會作廢正在改密碼的票");
  assert.ok(me);
});

test("同時送 30 個錯誤密碼也不會超過 5 次", async () => {
  await openClass("504", [1]); const sid = "50401"; await student(sid, "eses7777");
  const rs = await Promise.all(Array.from({ length: 30 }, (_, i) => codeOf(login(sid, `eses1${100 + i}`))));
  const n = (c) => rs.filter((x) => x === c).length;
  assert.equal(n("ok"), 0);
  assert.equal(n("wrong-password"), 4, rs.join()); // 第 5 次直接回 locked
  assert.equal(n("locked") + n("busy"), 26, rs.join());
  console.log(`# 30 個同時猜：wrong ${n("wrong-password")}、locked ${n("locked")}、busy ${n("busy")}`);
  assert.deepEqual(Object.values((await acc(sid)).locks).map((x) => x.n), [5]);
  await rejects(login(sid, "eses7777"), "locked");
});

test("重設密碼：進度保留、舊連線失效、要重新開放才能登入", async () => {
  await openClass("505", [1]); const me = await student("50501", "eses7777");
  await give(me, { correct: 12, answered: 20 });
  const before = await me.player(), last = (await acc(me.sid)).lastLoginAt;
  await t("teacherFirstLogin", { cls: "505", minutes: 0 });
  for (let i = 0; i < 5; i++) await codeOf(login(me.sid, "eses1111"));
  assert.deepEqual(await t("teacherResetPassword", { sid: me.sid }), { ok: true, firstLoginUntil: 0 });
  for (const [n, d] of [["enterGame"], ["setAvatar", { avatar: "ken" }], ["startQuestion", me.home], ["submitAnswer", { attemptId: "a".repeat(20), choice: 0 }]])
    await rejects(me.call(n, d), "session-ended");
  assert.deepEqual(await me.player(), { ...before, sv: 2 });
  await rejects(login(me.sid, "eses7777"), "wrong-password");
  await rejects(login(me.sid, "eses0000"), "first-login-closed");
  await t("teacherFirstLogin", { cls: "505", minutes: 10 });
  const { ticket } = await login(me.sid, "eses0000");
  // 拿到票之後又被重設一次：舊票失效
  await t("teacherResetPassword", { sid: me.sid });
  await rejects(svc.changePassword({ sid: me.sid, ticket, newPassword: "eses3333" }), "bad-ticket");
  const { ticket: t2 } = await login(me.sid, "eses0000");
  clock.add(MIN);
  const r = await svc.changePassword({ sid: me.sid, ticket: t2, newPassword: "eses3333" });
  assert.equal(r.lastLoginAt, last);
  const p = (await svc.enterGame({}, asAuth(r.token))).player;
  assert.deepEqual([p.correct, p.answered, p.tiles, p.sv], [12, 20, 7, 3]);
  await rejects(me.call("enterGame"), "session-ended");
});

test("登入過的學生被重設時，Firebase 的更新憑證也會撤銷", async () => {
  await openClass("506", [1]); await student("50601");
  await auth.createUser({ uid: "stu_115_50601" });
  await t("teacherResetPassword", { sid: "50601" });
  assert.ok(Date.parse((await auth.getUser("stu_115_50601")).tokensValidAfterTime) > Date.now() - MIN);
});

test("老師功能擋掉非老師、學生與未登入；參數檢查", async () => {
  await openClass("507", [1]); const me = await student("50701");
  const other = { uid: "x", token: { ...TEACHER.token, email: "other@example.com" } };
  const unverified = { uid: "x", token: { ...TEACHER.token, email_verified: false } };
  const pw = { uid: "x", token: { ...TEACHER.token, firebase: { sign_in_provider: "password" } } };
  const args = { cls: "507", seats: [9], minutes: 5, sid: "50701", confirm: "507" };
  const before = await acc("50701");
  for (const n of ["teacherHome", "teacherClass", "teacherCreateAccounts", "teacherFirstLogin", "teacherResetPassword", "teacherUnlock", "teacherUnlockClass", "teacherResetMap"]) {
    for (const a of [other, unverified, pw, me.auth]) await rejects(svc[n](args, a), "not-teacher");
    await rejects(svc[n](args, undefined), "not-signed-in");
  }
  assert.deepEqual(await acc("50701"), before); assert.equal(await acc("50709"), undefined);
  for (const bad of [[], [0], [31], ["1"], [1.5], "1", undefined]) await rejects(t("teacherCreateAccounts", { cls: "507", seats: bad }), "bad-format");
  for (const bad of [-1, 121, 1.5, "5", undefined]) await rejects(t("teacherFirstLogin", { cls: "507", minutes: bad }), "bad-format");
  await rejects(t("teacherFirstLogin", { cls: "599", minutes: 5 }), "no-class");
  await rejects(t("teacherClass", { cls: "../x" }), "bad-format");
  await rejects(t("teacherResetPassword", { sid: "50730" }), "no-account");
  for (const bad of [{}, { sid: 1, password: "a" }, { sid: "50701" }, { sid: "50701", password: "x".repeat(99) }, "x", null]) await rejects(svc.studentLogin(bad), "bad-format");
});

test("老師看到的資料不含雜湊；重設地圖要確認、帳號保留", async () => {
  await openClass("508", [1, 2]); await openClass("509", [1]);
  const a = await student("50801"), b = await student("50901");
  const c = await t("teacherClass", { cls: "508" });
  assert.deepEqual(Object.keys(c.students[0]).sort(), ["answered", "changedAt", "changing", "conflictAt", "correct", "energy", "joined", "lastLoginAt", "lockedUntil", "mustChange", "seat", "sid", "tiles"]);
  assert.deepEqual([c.students[0].tiles, c.students[0].energy, c.students[1].mustChange, c.students[1].joined], [7, 300, true, false]);
  const home = await t("teacherHome");
  assert.equal(home.year, 115); assert.equal(home.classes.find((x) => x.cls === "508").count, 2);
  await a.call("startQuestion", a.home);
  for (const confirm of [undefined, "509", true]) await rejects(t("teacherResetMap", { cls: "508", confirm }), "need-confirm");
  assert.ok(await a.player());
  await t("teacherResetMap", { cls: "508", confirm: "508" });
  assert.equal(await a.player(), undefined); assert.equal(await docOf(`pending/${a.uid}`), undefined);
  assert.equal((await db.collection("classes/115_508/tiles").get()).size, 0);
  assert.equal((await acc("50801")).mustChange, false);
  assert.ok(await b.player(), "別班不受影響");
  await rejects(a.call("startQuestion", a.home), "not-entered");
  assert.equal((await a.call("enterGame")).player.tiles, 7);
  assert.deepEqual(errors.filter((e) => !/busy/.test(e)), []);
});
