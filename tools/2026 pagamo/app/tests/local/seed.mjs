// 試玩資料（只寫進本機模擬器）：501 班 1–28 號，首次登入開放 2 小時；21–28 號是已經玩了幾天的「假同學」。
import { initializeApp, getFirestore, getAuth } from "../../functions/lib/deps.js";
import { createService } from "../../functions/lib/service.js";
import * as world from "../../functions/shared/world.js";
import { existsSync } from "node:fs";
import { QUESTIONS } from "../../functions/data/questions.js";
import { key, neighbors, distance } from "../../functions/shared/hex.js";
import { AVATARS } from "../../functions/shared/rules.js";
import { ITEMS, setItems } from "../../functions/shared/items.js";

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error("只能在本機模擬器執行");
initializeApp({ projectId: "demo-ershui-land" });
const db = getFirestore(), auth = getAuth(), CLS = "501", DAY = 86400000;
// 線上小考（不入庫的 data/papers.js）：有就一起放進題庫，並派給 501 班
const { PAPERS = [] } = existsSync(new URL("../../functions/data/papers.js", import.meta.url)) ? await import("../../functions/data/papers.js") : {};
// 練習題（不入庫的 data/practice.js，例如 HWG5 U4 35 題）：有就一起放進題庫
const { PRACTICE = [] } = existsSync(new URL("../../functions/data/practice.js", import.meta.url)) ? await import("../../functions/data/practice.js") : {};
// 翰林光碟題庫（不入庫的 data/hanlin.js，HWG5／HWG7 1,160 題）：有就一起匯入
const { HANLIN = [], HANLIN_VERSION = "" } = existsSync(new URL("../../functions/data/hanlin.js", import.meta.url)) ? await import("../../functions/data/hanlin.js") : {};
const svc = createService({ db, auth, world, seed: QUESTIONS, papers: PAPERS, practice: PRACTICE, bulk: { key: "hanlin", version: HANLIN_VERSION, questions: HANLIN }, teacherEmails: "teacher@example.com" });
const T = { uid: "teacher", token: { email: "teacher@example.com", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
const claims = (r) => { const c = JSON.parse(Buffer.from(r.token.split(".")[1], "base64url")); return { uid: c.uid, token: c.claims }; };

await svc.teacherCreateAccounts({ cls: CLS, seats: Array.from({ length: 28 }, (_, i) => i + 1) }, T);
await svc.teacherFirstLogin({ cls: CLS, minutes: 120 }, T);
// 讓 Google 登入小視窗裡直接有老師帳號可以點
const id = JSON.stringify({ sub: "local-teacher", email: "teacher@example.com", email_verified: true, name: "試玩老師" });
await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo`, { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ postBody: `id_token=${encodeURIComponent(id)}&providerId=google.com`, requestUri: "http://localhost", returnSecureToken: true }) });

// 假同學：走正式流程進場，再往外多佔一些地，加入時間改成 5 天前（這樣才可以挑戰）
const col = db.collection(`classes/115_${CLS}/tiles`), taken = new Map(), kept = new Set();
for (let s = 1; s <= 20; s++) { const h = world.SPAWNS[s]; for (const [q, r] of [[h.q, h.r], ...neighbors(h.q, h.r)]) kept.add(key(q, r)); }
let seed = 7; const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
for (let s = 21; s <= 28; s++) {
  const sid = `${CLS}${s}`, { ticket } = await svc.studentLogin({ sid, password: "eses0000" });
  const me = claims(await svc.changePassword({ sid, ticket, newPassword: "eses1234" }));
  const { player } = await svc.enterGame({}, me);
  await svc.setAvatar({ avatar: AVATARS[s % 3] }, me);
  const own = [[player.home.q, player.home.r], ...neighbors(player.home.q, player.home.r)];
  own.forEach(([q, r]) => taken.set(key(q, r), me.uid));
  const w = db.batch(), goal = 11 + rnd(10), now = Date.now();
  for (let i = 0; i < 400 && own.length < goal; i++) {
    const [a, b] = own[rnd(own.length)], [q, r] = neighbors(a, b)[rnd(6)], k = key(q, r);
    if (!world.ownable(q, r) || taken.has(k) || kept.has(k) || distance([q, r], [player.home.q, player.home.r]) > 4) continue;
    taken.set(k, me.uid); own.push([q, r]);
  }
  own.forEach(([q, r]) => w.set(col.doc(key(q, r)), { q, r, owner: me.uid, seat: s, level: 1 + (rnd(4) === 0 ? 1 + rnd(3) : 0), hits: {}, updatedAt: now }));
  const answered = own.length * 4 + rnd(20);
  w.update(db.doc(`classes/115_${CLS}/players/${me.uid}`), { tiles: own.length, joinedAt: now - 5 * DAY, answered, correct: Math.round(answered * (0.6 + rnd(35) / 100)), energy: 60 + rnd(200) });
  await w.commit();
}
// 道具：21 號什麼都有（試背包、抽獎、商店、圖鑑）；22 號有護盾和斗笠、23 號有水鈴的祝福（試「同學看得到」）；1 號第一次登入就有一點東西
// 每種題型各一題示範（HWG5 Unit 4，圖片只在這台電腦，不會上傳）；501 班先只開放 HWG5 Unit 4，方便試玩新題型
await svc.teacherBank({}, T);
if (existsSync(new URL("../../site/samples-media/lion.jpg", import.meta.url))) {
  const { Q } = await import("../../site/src/samples/data.js");
  for (const { id, status, tried, answered, right, ...pub } of Object.values(Q)) await db.doc(`questions/demo-${id}`).set({ status: "live", pub, edit: null, tried: true, createdAt: Date.now(), updatedAt: Date.now() });
  await svc.teacherAssign({ cls: CLS, units: ["HWG5-U4"], typesOff: [] }, T);
}
const now = Date.now(), uid = (n) => `stu_115_${CLS}${String(n).padStart(2, "0")}`, all = Object.keys(ITEMS), count = (n) => Object.fromEntries(all.map((id) => [id, n]));
const bag = (n, x) => db.doc(`bags/${uid(n)}`).set({ uid: uid(n), classDoc: `115_${CLS}`, stars: 0, coins: 0, chests: 0, items: {}, seen: {}, pity: 0, drawDay: "", draws: 0, armed: null, extraChest: false, openGate: false, starBoost: 0, pass: null, hat: null, last: null, ops: [], ...x });
const field = setItems("field"), seen = (ids) => Object.fromEntries(ids.map((id) => [id, now - DAY]));
await bag(21, { stars: 23, coins: 480, chests: 3, items: count(2), seen: seen([...field, "shield", "bucket", "ticket"]), pity: 7 });
await bag(22, { stars: 4, coins: 60, chests: 1, items: { guava: 3, shield: 1 }, seen: seen(field), hat: "strawhat" });
await bag(23, { stars: 2, items: { blessing: 1 }, seen: seen(["blessing"]) });
await bag(1, { stars: 5, coins: 50, chests: 1, items: { eggplant: 1, inkstone: 1 }, seen: seen(["eggplant", "inkstone"]) });
const pl = (n) => db.doc(`classes/115_${CLS}/players/${uid(n)}`);
await pl(21).update({ energy: 120 }); await pl(22).update({ hat: "strawhat" }); await pl(23).update({ blessUntil: now + 2 * 3600000 });
const mine = await col.where("owner", "==", uid(22)).limit(4).get(); for (const d of mine.docs) await d.ref.update({ shieldUntil: now + DAY });
const hit = await col.where("owner", "==", uid(21)).limit(2).get(); for (const d of hit.docs) await d.ref.update({ hits: { [uid(24)]: 50 } });
for (const p of PAPERS) await svc.teacherTestAssign({ cls: CLS, paperId: p.id, on: true, minutes: p.minutes, maxTries: 3, reward: { kind: "envelope", coins: 20, qty: 2 } }, T);
console.log("測試資料好了：501 班 1–28 號，首次登入開放 2 小時。道具試玩用 50121（密碼 eses1234）。");
process.exit(0);
