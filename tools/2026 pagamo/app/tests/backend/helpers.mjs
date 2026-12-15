import assert from "node:assert/strict";
import { initializeApp, getApps, getFirestore, getAuth } from "../../functions/lib/deps.js";
import { createService } from "../../functions/lib/service.js";
import * as world from "../../functions/shared/world.js";
import { QUESTIONS } from "../../functions/data/questions.js";
import { key, neighbors, distance } from "../../functions/shared/hex.js";
import { classOf, seatOf } from "../../functions/shared/rules.js";
import { needOf } from "../../functions/shared/qtypes.js";
import { existsSync } from "node:fs";
// 線上小考的題目也會出現在地圖上（12/13 起六年級也有考卷），測試要認得
const { PAPERS = [] } = existsSync(new URL("../../functions/data/papers.js", import.meta.url)) ? await import("../../functions/data/papers.js") : {};
const { PRACTICE = [] } = existsSync(new URL("../../functions/data/practice.js", import.meta.url)) ? await import("../../functions/data/practice.js") : {};
const { HANLIN = [] } = existsSync(new URL("../../functions/data/hanlin.js", import.meta.url)) ? await import("../../functions/data/hanlin.js") : {};
const ALL = [...QUESTIONS, ...PAPERS.flatMap((p) => p.questions), ...PRACTICE, ...HANLIN];

// 沒有模擬器就拒絕執行，避免碰到真正的專案
for (const v of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"]) if (!process.env[v]) throw new Error(`${v} 未設定，測試只能在模擬器內執行`);
export const PROJECT = "demo-ershui-land";
if (!getApps().length) initializeApp({ projectId: PROJECT });
export const db = getFirestore(), auth = getAuth();
export { world, QUESTIONS, key, neighbors, distance };

export const MIN = 60000, DAY = 86400000;
export const clock = { t: Date.UTC(2026, 11, 12, 1, 0, 0), now() { return this.t; }, add(ms) { this.t += ms; } };
export const errors = [];
export const svc = createService({ db, auth, world, questions: QUESTIONS, teacherEmails: "teacher@example.com", now: () => clock.now(),
  log: { warn: (m) => errors.push(m), error: (m) => { errors.push(m); console.error(m); } } });

export const TEACHER = { uid: "teacher", token: { email: "teacher@example.com", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
export const t = (name, data) => svc[name](data, TEACHER);
export const rejects = (p, code) => assert.rejects(p, (e) => { assert.equal(e.details?.code, code, e.stack); return true; });
export const codeOf = (p) => p.then(() => "ok", (e) => e.details?.code ?? String(e));
// 把自訂 token 的內容當成登入後的身分（HTTP 測試才用真的 ID token）
export const asAuth = (token) => {
  const c = JSON.parse(Buffer.from(token.split(".")[1], "base64url"));
  return { uid: c.uid, token: c.claims };
};
export const docOf = async (p) => (await db.doc(p).get()).data();
export const acc = (sid) => docOf(`accounts/115_${sid}`);

export async function openClass(cls, seats) {
  await t("teacherCreateAccounts", { cls, seats });
  await t("teacherFirstLogin", { cls, minutes: 30 });
}
// 完成首次登入並進地圖
export async function student(sid, pw = "eses1234") {
  const { ticket } = await svc.studentLogin({ sid, password: "eses0000" });
  const r = await svc.changePassword({ sid, ticket, newPassword: pw });
  const me = { sid, pw, seat: seatOf(sid), cls: `115_${classOf(sid)}`, auth: asAuth(r.token) };
  me.uid = me.auth.uid;
  me.call = (n, d) => svc[n](d, me.auth);
  me.player = () => docOf(`classes/${me.cls}/players/${me.uid}`);
  me.tile = (q, r2) => docOf(`classes/${me.cls}/tiles/${key(q, r2)}`);
  me.home = (await me.call("enterGame")).player.home;
  return me;
}
// 測試知道題庫，所以能找出正確／錯誤的選項
export function choiceFor(question, right = true) {
  const x = QUESTIONS.find((y) => y.id === question.id), good = question.options.indexOf(x.options[x.answer[0]]);
  return right ? good : (good + 1) % question.options.length;
}
/** 任何題型都給出正確答案：回傳 submitAnswer 要帶的欄位（選擇題 { choice }，其他 { answer }） */
export function rightFor(question) {
  const x = ALL.find((y) => y.id === question.id);
  if (question.options) {
    const t = Array.isArray(x.answer) ? x.options[x.answer[0]] : x.options[x.answer], txt = (o) => (typeof o === "string" ? `${o}|` : `${o.text}|${o.image?.url ?? ""}`); // 翰林圖片選項沒有文字，要連圖一起比
    return { choice: question.options.findIndex((o) => txt(o) === txt(t)) };
  }
  if (x.type === "fill") return { answer: needOf(x) };
  const used = new Set();
  return { answer: needOf(x).map((t) => { const i = question.cards.findIndex((c, k) => c === t && !used.has(k)); used.add(i); return i; }) };
}
export async function answer(me, q, r, right = true) {
  const s = await me.call("startQuestion", { q, r });
  return me.call("submitAnswer", { attemptId: s.attemptId, choice: choiceFor(s.question, right) });
}
export const give = (me, data) => db.doc(`classes/${me.cls}/players/${me.uid}`).update(data);
export const allTiles = async (cls) => (await db.collection(`classes/${cls}/tiles`).get()).docs.map((d) => d.data());
// 計數器必須永遠等於實際擁有的土地數
export async function checkCounters(cls) {
  const tiles = await allTiles(cls), players = (await db.collection(`classes/${cls}/players`).get()).docs;
  for (const p of players) assert.equal(p.get("tiles"), tiles.filter((x) => x.owner === p.id).length, `${p.id} 的土地數`);
}
// 找一塊跟指定學生相鄰、還沒有人的地
export async function freeNextTo(me) {
  const tiles = await allTiles(me.cls), owned = new Set(tiles.filter((x) => x.owner).map((x) => key(x.q, x.r)));
  for (const x of tiles.filter((y) => y.owner === me.uid))
    for (const [q, r] of neighbors(x.q, x.r)) if (world.ownable(q, r) && !owned.has(key(q, r))) return [q, r];
  throw new Error("no free tile");
}
// 直接把土地設成某人的（佈置測試場景），原主人與新主人的計數一起更新
export async function own(me, q, r, extra = {}) {
  const prev = (await me.tile(q, r))?.owner;
  await db.doc(`classes/${me.cls}/tiles/${key(q, r)}`).set({ q, r, owner: me.uid, seat: me.seat, level: 1, hits: {}, updatedAt: clock.now(), ...extra });
  const tiles = await allTiles(me.cls);
  for (const uid of new Set([me.uid, prev].filter(Boolean)))
    await db.doc(`classes/${me.cls}/players/${uid}`).update({ tiles: tiles.filter((x) => x.owner === uid).length });
}
