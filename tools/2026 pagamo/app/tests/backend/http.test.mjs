// 透過模擬器的真實 HTTP 路徑：Functions、Auth（ID token）、安全規則
import { TYPES } from "../../functions/shared/qtypes.js";
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { db, PROJECT, rightFor, freeNextTo, checkCounters, allTiles } from "./helpers.mjs";

let FN = `http://127.0.0.1:5101/${PROJECT}/asia-east1`;
const AUTH = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts`;
const FS = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
const bearer = (token) => (token ? { authorization: `Bearer ${token}` } : {});
const post = async (url, body, token) => {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...bearer(token) }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
async function call(name, data, token) {
  const { body } = await post(`${FN}/${name}`, { data }, token);
  if (body.error) throw Object.assign(new Error(body.error.message), { details: body.error.details, status: body.error.status });
  const { now, ...result } = body.result;
  assert.ok(Math.abs(now - Date.now()) < 60000, "每次回應都有伺服器時間");
  return result;
}
const rejects = (p, code) => assert.rejects(p, (e) => { assert.equal(e.details?.code, code, e.message); assert.match(e.message, /[一-龥]/); return true; });
async function google(email) {
  const id = JSON.stringify({ sub: `g-${email}`, email, email_verified: true });
  const { body } = await post(`${AUTH}:signInWithIdp?key=demo`, { postBody: `id_token=${encodeURIComponent(id)}&providerId=google.com`, requestUri: "http://localhost", returnSecureToken: true });
  assert.ok(body.idToken, JSON.stringify(body));
  return body.idToken;
}
const custom = async (token) => (await post(`${AUTH}:signInWithCustomToken?key=demo`, { token, returnSecureToken: true })).body;
const get = async (path, token) => (await fetch(`${FS}/${path}`, { headers: bearer(token) })).status;
const write = async (path, token) => (await fetch(`${FS}/${path}`, { method: "PATCH", headers: { "content-type": "application/json", ...bearer(token) }, body: JSON.stringify({ fields: { energy: { integerValue: "300" } } }) })).status;
const del = async (path, token) => (await fetch(`${FS}/${path}`, { method: "DELETE", headers: bearer(token) })).status;

let teacher;
async function join(sid, pw) {
  const { ticket } = await call("studentLogin", { sid, password: "eses0000" });
  const { token } = await call("changePassword", { sid, ticket, newPassword: pw });
  const s = await custom(token);
  const me = { sid, uid: `stu_115_${sid}`, cls: `115_${sid.slice(0, 3)}`, id: s.idToken, refresh: s.refreshToken };
  me.player = (await call("enterGame", {}, me.id)).player;
  return me;
}

test("HTTP：老師 Google 登入、建帳號、開放；非老師與學生被拒", async () => {
  teacher = await google("teacher@example.com");
  assert.deepEqual(await call("teacherCreateAccounts", { cls: "601", seats: [1, 2] }, teacher), { created: 2, existing: 0 });
  await call("teacherCreateAccounts", { cls: "602", seats: [1] }, teacher);
  await rejects(call("studentLogin", { sid: "60101", password: "eses0000" }), "first-login-closed");
  for (const cls of ["601", "602"]) await call("teacherFirstLogin", { cls, minutes: 30 }, teacher);
  const other = await google("someone@example.com"), me = await join("60101", "eses5151");
  for (const [n, d] of [["teacherHome", {}], ["teacherClass", { cls: "601" }], ["teacherCreateAccounts", { cls: "601", seats: [5] }], ["teacherFirstLogin", { cls: "601", minutes: 0 }],
    ["teacherResetPassword", { sid: "60101" }], ["teacherUnlock", { sid: "60101" }], ["teacherResetMap", { cls: "601", confirm: "601" }], ["teacherItems", { cls: "601", off: true }]]) {
    await rejects(call(n, d, other), "not-teacher"); await rejects(call(n, d, me.id), "not-teacher"); await rejects(call(n, d), "not-signed-in");
  }
  for (const [n, d] of [["enterGame", {}], ["setAvatar", { avatar: "ken" }], ["startQuestion", { q: 1, r: 1 }], ["submitAnswer", { attemptId: "a".repeat(20), choice: 0 }]]) {
    await rejects(call(n, d), "not-signed-in"); await rejects(call(n, d, teacher), "not-student");
  }
});

test("規則：學生只讀自己班，讀不到帳號、題目、紀錄，也不能寫", async () => {
  const a = await join("60102", "eses5252"), b = await join("60201", "eses5353");
  const [q, r] = await freeNextTo(a); await call("startQuestion", { q, r }, a.id);
  await db.doc("config/app").set({ year: 115 });
  for (const m of [a, b]) await db.doc(`bags/${m.uid}`).set({ uid: m.uid, classDoc: m.cls, stars: 5 });
  for (const p of ["classes/115_601", "classes/115_601/players", "classes/115_601/tiles", `classes/115_601/players/${a.uid}`]) assert.equal(await get(p, a.id), 200, p);
  const secret = ["accounts/115_60102", "accounts", `pending/${a.uid}`, "pending", "attempts", "config/app", "classes", `bags/${a.uid}`, `bags/${b.uid}`, "bags"];
  for (const p of ["classes/115_602", "classes/115_602/players", "classes/115_602/tiles", `classes/115_602/players/${b.uid}`, ...secret]) assert.equal(await get(p, a.id), 403, p);
  for (const tok of [undefined, teacher]) for (const p of ["classes/115_601", "classes/115_601/tiles", ...secret]) assert.equal(await get(p, tok), 403, p);
  const h = `${a.player.home.q}_${a.player.home.r}`;
  for (const p of [`classes/115_601/players/${a.uid}`, `classes/115_601/tiles/${h}`, "classes/115_601/tiles/1_1", "classes/115_601", "accounts/115_60102", `pending/${a.uid}`, `bags/${a.uid}`, "attempts/x", "other/x"])
    for (const tok of [a.id, teacher]) { assert.equal(await write(p, tok), 403, p); assert.equal(await del(p, tok), 403, p); }
});

test("HTTP：答題一輪，回應不含答案", async () => {
  const { token } = await call("studentLogin", { sid: "60102", password: "eses5252" });
  const id = (await custom(token)).idToken, me = { uid: "stu_115_60102", cls: "115_601" };
  const [q, r] = await freeNextTo(me), s = await call("startQuestion", { q, r }, id);
  assert.ok(!/answer|explain/i.test(Object.keys(s).concat(Object.keys(s.question)).join()));
  const w = await call("submitAnswer", { attemptId: s.attemptId, ...rightFor(s.question) }, id);
  assert.equal(w.correct, true); if (!w.captured) assert.equal(w.tile.hp, 75 - TYPES[s.question.type].hit, s.question.type); // 翰林題庫有拼字（扣 50），抽到哪種就照那種算
  await rejects(call("startQuestion", { q: -50, r: 0 }, id), "bad-format");
});

test("HTTP：背包、抽獎、老師開關走真的函式", async () => {
  const { token } = await call("studentLogin", { sid: "60102", password: "eses5252" }), id = (await custom(token)).idToken, uid = "stu_115_60102";
  await db.doc(`bags/${uid}`).set({ uid, classDoc: "115_601", stars: 5, coins: 50 });
  const d = { source: "star", opId: "http-op-0000000001" }, r = await call("drawPrize", d, id);
  assert.deepEqual(await call("drawPrize", d, id), r); assert.equal(r.bag.stars, 0); assert.ok(["item", "envelope"].includes(r.prize.kind));
  assert.equal((await call("buyPack", { pack: "small", opId: "http-op-0000000002" }, id)).prizes.length, 3);
  assert.equal((await call("myBag", {}, id)).bag.drawsLeft, 9); assert.deepEqual(await call("setHat", { hat: null }, id), { hat: null });
  assert.deepEqual(await call("teacherItems", { cls: "601", off: true }, teacher), { itemsOff: true });
  await rejects(call("useItem", { item: "guava", opId: "http-op-0000000003", attemptId: null }, id), "items-off");
  await call("teacherItems", { cls: "601", off: false }, teacher);
});

test("重設密碼後：舊 ID token 不能呼叫也不能讀", async () => {
  const { token } = await call("studentLogin", { sid: "60101", password: "eses5151" }), s = await custom(token);
  assert.equal(await get("classes/115_601/tiles", s.idToken), 200);
  await new Promise((ok) => setTimeout(ok, 1100)); // 撤銷時間以秒計
  assert.ok((await call("teacherResetPassword", { sid: "60101" }, teacher)).ok);
  await rejects(call("enterGame", {}, s.idToken), "session-ended");
  assert.equal(await get("classes/115_601/tiles", s.idToken), 403);
  const ref = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/securetoken.googleapis.com/v1/token?key=demo`, { method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(s.refreshToken)}` });
  const body = await ref.json();
  if (ref.ok) { // 就算拿到新的 ID token，版本仍是舊的
    await rejects(call("enterGame", {}, body.id_token), "session-ended");
    assert.equal(await get("classes/115_601/tiles", body.id_token), 403);
  }
  console.log(`# 撤銷後用 refresh token 換新：${ref.ok ? "模擬器仍發出 token，但呼叫與讀取都被拒" : "被拒"}`);
  const c = await call("teacherClass", { cls: "601" }, teacher);
  assert.equal(c.students[0].mustChange, true); assert.equal(c.students[0].tiles, 7);
  assert.ok(!/hash|salt|ticket/i.test(JSON.stringify(c)));
});

test("HTTP：鎖定與解鎖", async () => {
  const bad = () => call("studentLogin", { sid: "60201", password: "eses1010" });
  for (let i = 0; i < 4; i++) await rejects(bad(), "wrong-password");
  await rejects(bad(), "locked");
  await rejects(call("studentLogin", { sid: "60201", password: "eses5353" }), "locked");
  await call("teacherUnlock", { sid: "60201" }, teacher);
  assert.ok((await call("studentLogin", { sid: "60201", password: "eses5353" })).token);
});

test("HTTP：3 人同時走 Functions 模擬器", async () => {
  await call("teacherCreateAccounts", { cls: "604", seats: [1, 2, 3] }, teacher); await call("teacherFirstLogin", { cls: "604", minutes: 30 }, teacher);
  const all = await Promise.all([1, 2, 3].map((s) => join(`6040${s}`, `eses310${s}`)));
  for (const m of all) assert.equal(m.player.tiles, 7);
  await checkCounters("115_604");
});

test("HTTP：25 人同時登入、進場、答題（單一程序，像正式的 Cloud Run）", async (ctx) => {
  const emulator = FN, port = 5199;
  const p = spawn(process.execPath, [fileURLToPath(new URL("serve.mjs", import.meta.url)), String(port)], { stdio: ["ignore", "pipe", "inherit"] });
  ctx.after(() => { FN = emulator; p.kill(); });
  await new Promise((ok, no) => { p.stdout.on("data", (d) => /ready/.test(d) && ok()); p.once("exit", (c) => no(new Error(`serve 結束 ${c}`))); });
  FN = emulator.replace(":5101", `:${port}`);
  const seats = Array.from({ length: 25 }, (_, i) => i + 1);
  await call("teacherCreateAccounts", { cls: "603", seats }, teacher); await call("teacherFirstLogin", { cls: "603", minutes: 30 }, teacher);
  const t0 = performance.now();
  const all = await Promise.all(seats.map((s) => join(`603${String(s).padStart(2, "0")}`, `eses2${100 + s}`)));
  const t1 = performance.now(), took = []; let caught = 0;
  await Promise.all(all.map(async (m) => {
    const [q, r] = await freeNextTo(m), a = performance.now();
    const s = await call("startQuestion", { q, r }, m.id), w = await call("submitAnswer", { attemptId: s.attemptId, ...rightFor(s.question) }, m.id);
    took.push(performance.now() - a); assert.equal(w.correct, true); if (w.captured) caught++;
  }));
  // 一般題答對只打掉一半；小考的拼字、拖放等高分題可能一次就佔下來（12/13 起六年級地圖也有考卷題）
  assert.equal((await allTiles("115_603")).filter((x) => x.owner).length, 175 + caught); await checkCounters("115_603");
  took.sort((x, y) => x - y);
  console.log(`# HTTP 25 人：登入＋改密碼＋進場 ${Math.round(t1 - t0)} ms；出題＋送答 中位 ${Math.round(took[12])} ms、最慢 ${Math.round(took[24])} ms`);
});
