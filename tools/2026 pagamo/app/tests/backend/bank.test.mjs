// 老師的題庫、指派單元、新題型作答、口說、圖片音檔（模擬器）
import test from "node:test";
import assert from "node:assert/strict";
import { createService } from "../../functions/lib/service.js";
import { getStorage } from "../../functions/lib/deps.js";
import { storageMedia } from "../../functions/lib/media.js";
import { QUESTIONS, db, auth, world, clock, MIN, DAY, TEACHER, rejects, openClass, student, freeNextTo, docOf, give, checkCounters, errors } from "./helpers.mjs";
import { FX, rightAnswer, wrongAnswer, PNG, MP3 } from "../fixtures.mjs";

const bucket = getStorage().bucket("demo-ershui-land.appspot.com");
const media = storageMedia({ bucket, host: `http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST}` });
const ai = { score: 92, heard: "there are three horses", fail: false, calls: 0, wait: 0 };
const voice = { async judge({ audio, mime, sentence }) { ai.calls++; ai.got = { audio, mime, sentence }; if (ai.wait) await new Promise((r) => setTimeout(r, ai.wait)); if (ai.fail) throw new Error("AI 壞了"); return { score: ai.score, heard: ai.heard }; },
  async speak({ text }) { if (/broken/.test(text)) throw new Error("x"); return MP3; } };
const make = (o = {}) => createService({ db, auth, world, seed: QUESTIONS, voice, media, teacherEmails: "teacher@example.com", now: () => clock.now(), log: { info() {}, warn() {}, error: (m) => { errors.push(m); console.error(m); } }, ...o });
const svc = make(), T = (n, d) => svc[n](d, TEACHER), S = (me, n, d, s = svc) => s[n](d, me.auth);
let n = 0; const op = () => `op_${String(++n).padStart(20, "0")}`;
const AUDIO = "QUJD".repeat(100), say = (s, x = {}) => ({ attemptId: s.attemptId, opId: op(), audio: AUDIO, mime: "audio/webm;codecs=opus", ...x });
const energy = (me) => give(me, { energy: 300, energyAt: clock.now() });
const setBag = (me, x) => db.doc(`bags/${me.uid}`).set({ uid: me.uid, classDoc: me.cls, ...x });
const ids = {};
async function publish(k, unit) { const q = { ...FX[k], unit: unit ?? FX[k].unit }; if (k === "listen") q.audio = { ...q.audio, ...(await T("teacherSpeak", { text: q.audio.text, voice: "Leda" })) };
  if (k === "match") { const i = await T("teacherUpload", { data: PNG.toString("base64") }); q.pairs = q.pairs.map((p) => ({ ...p, image: i })); }
  if (k === "label") q.image = await T("teacherUpload", { data: PNG.toString("base64") });
  return (await T("teacherQuestionPublish", { q, tried: true })).question; }
// 只開放一題：另外開一個單元專門放這一題
const only = async (cls, book, unit) => T("teacherAssign", { cls, units: [`${book}-${unit}`], typesOff: [] });
async function solo(cls, unit) { await openClass(cls, [1]); const me = await student(`${cls}01`); await only(cls, "HWG5", unit); return me; }

test("題庫：第一次打開就有原本 70 題，都是已發布；只有老師能看", async () => {
  const { questions } = await T("teacherBank");
  assert.equal(questions.length, 70); assert.ok(questions.every((q) => q.status === "live" && q.book && q.unit && q.fullEn));
  assert.deepEqual(new Set(questions.map((q) => q.book)), new Set(["HWG5", "HWG7", "G3", "G4"]));
  const other = make(); await Promise.all([other.teacherBank({}, TEACHER), make().teacherBank({}, TEACHER)]);
  assert.equal((await T("teacherBank")).questions.length, 70, "重複搬不會變多");
  await openClass("511", [1]); const me = await student("51101");
  for (const f of ["teacherBank", "teacherQuestionSave", "teacherQuestionPublish", "teacherQuestionState", "teacherAssign", "teacherUpload", "teacherSpeak", "teacherJudge"]) { await rejects(S(me, f, { cls: "511", id: "c061", off: true, units: [], typesOff: [], data: "x", text: "hi" }), "not-teacher"); await rejects(svc[f]({}, undefined), "not-signed-in"); }
});

test("存草稿、試答、發布、修改、停用、恢復：學生看到的版本正確", async () => {
  const draft = (await T("teacherQuestionSave", { q: { ...FX.choice, unit: "U1", explainZh: "" } })).question;
  assert.equal(draft.status, "draft");
  const q = { ...FX.choice, unit: "SU" };
  await rejects(T("teacherQuestionPublish", { id: draft.id, q: { ...q, explainZh: "" }, tried: true }), "not-ready");
  await rejects(T("teacherQuestionPublish", { id: draft.id, q, tried: false }), "not-ready");
  await rejects(T("teacherQuestionSave", { id: "nope_1", q }), "no-such-question");
  await rejects(T("teacherQuestionSave", { id: "../x", q }), "bad-format");
  const me = await solo("512", "SU"), at = await freeNextTo(me);
  const s0 = await S(me, "startQuestion", { q: at[0], r: at[1] });
  assert.notEqual(s0.question.id, draft.id, "草稿抽不到；指派的單元沒有題目時，用這個年級的題目");
  const live = (await T("teacherQuestionPublish", { id: draft.id, q, tried: true })).question; assert.deepEqual([live.id, live.status, live.changed], [draft.id, "live", false]);
  clock.add(11 * MIN); const s1 = await S(me, "startQuestion", { q: at[0], r: at[1] });
  assert.equal(s1.question.id, live.id, "發布後馬上抽得到"); assert.equal(s1.question.prompt, q.prompt);
  // 發布後再改：學生先看到舊的，按發布才換
  const edit = (await T("teacherQuestionSave", { id: live.id, q: { ...q, prompt: "New prompt." } })).question; assert.deepEqual([edit.status, edit.changed, edit.prompt], ["live", true, "New prompt."]);
  clock.add(11 * MIN); assert.equal((await S(me, "startQuestion", { q: at[0], r: at[1] })).question.prompt, q.prompt);
  // 正在作答時老師改了答案：這一題照學生看到的版本算
  clock.add(11 * MIN); const s2 = await S(me, "startQuestion", { q: at[0], r: at[1] });
  await T("teacherQuestionPublish", { id: live.id, q: { ...q, prompt: "New prompt.", options: [{ text: "x" }, { text: "y" }], answer: 0 }, tried: true });
  assert.equal((await S(me, "submitAnswer", { attemptId: s2.attemptId, answer: rightAnswer(q, s2.question) })).correct, true);
  assert.equal((await S(me, "startQuestion", { q: at[0], r: at[1] })).question.prompt, "New prompt.");
  // 停用後抽不到，錯題本還在；恢復後又抽得到
  assert.equal((await T("teacherQuestionState", { id: live.id, off: true })).question.status, "off");
  clock.add(11 * MIN); assert.notEqual((await S(me, "startQuestion", { q: at[0], r: at[1] })).question.id, live.id);
  assert.equal((await T("teacherQuestionState", { id: live.id, off: false })).question.status, "live");
  const row = (await T("teacherBank")).questions.find((x) => x.id === live.id); assert.deepEqual([row.answered, row.right], [1, 1]);
  await T("teacherQuestionState", { id: live.id, off: true });
});

test("指派：只抽到勾選的單元；可以關掉題型；不合法的擋下", async () => {
  await openClass("513", [1]); const me = await student("51301"), at = await freeNextTo(me), seen = new Set();
  await T("teacherAssign", { cls: "513", units: ["HWG5-U1", "HWG5-U2", "HWG5-U2"], typesOff: [] });
  assert.deepEqual((await T("teacherClass", { cls: "513" })).units, ["HWG5-U1", "HWG5-U2"]);
  for (let i = 0; i < 14; i++) { clock.add(11 * MIN); await energy(me); seen.add((await S(me, "startQuestion", { q: at[0], r: at[1] })).question.id); }
  const want = new Set(QUESTIONS.filter((x) => ["HWG5 U01", "HWG5 U02"].includes(x.unit)).map((x) => x.id));
  assert.ok(seen.size >= 5 && [...seen].every((id) => want.has(id)), [...seen].join());
  for (const d of [{ units: ["HWG9-U1"], typesOff: [] }, { units: ["HWG5-ALL"], typesOff: [] }, { units: "HWG5-U1", typesOff: [] }]) await rejects(T("teacherAssign", { cls: "513", ...d }), "bad-units");
  for (const typesOff of [["x"], null, ["choice", "listen", "drag", "fill", "spell", "speak"]]) await rejects(T("teacherAssign", { cls: "513", units: [], typesOff }), "bad-format");
  await rejects(T("teacherAssign", { cls: "599", units: [], typesOff: [] }), "no-class");
});

test("聽力、拖放四種、填充、拼字：答對答錯都結算正確，獎勵照題型", async () => {
  const me = await solo("514", "R2"), HIT = { listen: 25, blank: 25, order: 25, match: 25, label: 25, fill: 75, spell: 50 };
  for (const k of Object.keys(HIT)) {
    const q = await publish(k, "R2"); ids[k] = q.id;
    for (const ok of [false, true]) {
      clock.add(11 * MIN); await energy(me);
      const at = await freeNextTo(me); await db.doc(`classes/${me.cls}/tiles/${at[0]}_${at[1]}`).delete();
      const s = await S(me, "startQuestion", { q: at[0], r: at[1] });
      assert.equal(s.question.id, q.id); assert.ok(!/祕密|"why"|"need"|"answer"|How many koalas/.test(JSON.stringify(s)), k);
      const answer = (ok ? rightAnswer : wrongAnswer)(FX[k], s.question), d = { attemptId: s.attemptId, answer };
      await rejects(S(me, "submitAnswer", { attemptId: s.attemptId, answer: Number.isInteger(answer) ? [0] : 0 }), "bad-format");
      const res = await S(me, "submitAnswer", d);
      assert.deepEqual([res.correct, res.hit, res.loot.stars, res.type], [ok, ok ? HIT[k] : 0, ok ? (k === "fill" ? 2 : 1) : 0, FX[k].type], k);
      assert.equal(res.captured, ok && k === "fill"); if (!res.captured) assert.equal(res.tile.hp, 75 - (ok ? HIT[k] : 0));
      assert.equal(res.explainZh, "中文解說祕密"); assert.ok(res.answerText);
      if (res.slots) assert.equal(res.slots.every((x) => x.ok), ok);
      assert.deepEqual(await S(me, "submitAnswer", d), res, "重送不重算");
    }
    await T("teacherQuestionState", { id: q.id, off: true });
  }
  const { items } = await S(me, "myMistakes"); assert.equal(items.length, Object.keys(HIT).length); assert.ok(items.every((x) => x.learned));
  await checkCounters("115_514");
});

test("道具配新題型：麻糬茄只能用在選擇和聽力；石硯可以再答一次；龍眼蜜多扣 25", async () => {
  const me = await solo("515", "R1"), q = await publish("spell", "R1"), next = async () => { clock.add(11 * MIN); await energy(me); const at = await freeNextTo(me); return S(me, "startQuestion", { q: at[0], r: at[1] }); };
  await setBag(me, { items: { eggplant: 1, inkstone: 1, honey: 1 } });
  let s = await next(); await rejects(S(me, "useItem", { item: "eggplant", opId: op(), attemptId: s.attemptId }), "cant-help");
  await S(me, "useItem", { item: "inkstone", opId: op(), attemptId: s.attemptId });
  const bad = { attemptId: s.attemptId, answer: wrongAnswer(FX.spell, s.question) }, r = await S(me, "submitAnswer", bad);
  assert.deepEqual(r, { retry: true, removed: [] }); assert.deepEqual(await S(me, "submitAnswer", bad), r);
  assert.equal((await S(me, "submitAnswer", { attemptId: s.attemptId, answer: rightAnswer(FX.spell, s.question) })).hit, 50);
  s = await next(); await S(me, "useItem", { item: "honey", opId: op(), attemptId: s.attemptId });
  const h = await S(me, "submitAnswer", { attemptId: s.attemptId, answer: rightAnswer(FX.spell, s.question) }); assert.deepEqual([h.hit, h.captured], [75, true]);
  await T("teacherQuestionState", { id: q.id, off: true });
});

test("口說：85 分通過、不存錄音、重送不重評、每天 20 次", async () => {
  const me = await solo("516", "SU"), q = await publish("speak", "SU"), at = async () => { const [a, b] = await freeNextTo(me); return { q: a, r: b }; }, next = async (x = {}) => { clock.add(11 * MIN); await energy(me); return S(me, "startQuestion", { ...(await at()), ...x }); };
  let s = await next(); assert.deepEqual([s.question.id, s.question.sentence], [q.id, FX.speak.sentence]);
  for (const bad of [{ audio: "x" }, { audio: "<b>".repeat(100) }, { audio: "QUJD".repeat(300000) }, { mime: "video/mp4" }, { opId: "1" }]) await rejects(S(me, "submitSpeech", say(s, bad)), "bad-format");
  await rejects(S(me, "submitAnswer", { attemptId: s.attemptId, answer: 0 }), "bad-format");
  ai.calls = 0; ai.score = 84; ai.wait = 300; const d = say(s), twins = await Promise.allSettled([S(me, "submitSpeech", d), S(me, "submitSpeech", d)]);
  ai.wait = 0; const res = twins.find((x) => x.status === "fulfilled").value; for (const x of twins) assert.ok(x.status === "fulfilled" || x.reason.details.code === "judging"); // 太早重送＝請等一下；晚一點就拿到同一個結果
  assert.equal(ai.calls, 1, "只評一次");
  assert.deepEqual([res.correct, res.score, res.heard, res.hit], [false, 84, ai.heard, 0]); assert.deepEqual([ai.got.mime, ai.got.sentence], ["audio/webm", FX.speak.sentence]);
  assert.deepEqual(await S(me, "submitSpeech", d), res); assert.equal(ai.calls, 1);
  assert.ok(!JSON.stringify(await docOf(`attempts/${s.attemptId}`)).includes("QUJDQUJD"), "紀錄裡沒有錄音");
  ai.score = 85; s = await next(); const ok = await S(me, "submitSpeech", say(s)); assert.deepEqual([ok.correct, ok.hit, ok.tile.hp], [true, 50, 25]);
  assert.equal((await docOf(`speak/${me.uid}`)).used, 2);
  // 瀏覽器沒有麥克風、今天用完、全校用完：都不出口說題
  assert.notEqual((await next({ mic: false })).question.type, "speak");
  const day = new Date(clock.now() + 8 * 3600000).toISOString().slice(0, 10);
  await db.doc(`speak/${me.uid}`).set({ uid: me.uid, day, used: 20, broken: 0 }); assert.notEqual((await S(me, "startQuestion", me.home)).question.type, "speak");
  clock.add(DAY); assert.equal((await next()).question.type, "speak", "隔天又可以");
  const today = new Date(clock.now() + 8 * 3600000).toISOString().slice(0, 10);
  await db.doc(`daily/${today}`).set({ speak: 600 }); assert.notEqual((await next()).question.type, "speak"); await db.doc(`daily/${today}`).delete();
});

test("口說備案：麥克風壞掉或 AI 沒回應就換一題，能量不變；壞 3 次今天不再出", async () => {
  const me = await solo("517", "SU"), start = async () => { clock.add(MIN); await energy(me); const at = await freeNextTo(me); return S(me, "startQuestion", { q: at[0], r: at[1] }); };
  ai.fail = true; let s = await start(); const before = (await me.player()).energy, a = await S(me, "submitSpeech", say(s)); ai.fail = false;
  assert.equal(a.swapped, "ai"); assert.notEqual(a.next.question.type, "speak"); assert.notEqual(a.next.attemptId, s.attemptId); assert.equal((await me.player()).energy, before);
  assert.equal((await me.player()).answered, 0); assert.equal(await docOf(`speak/${me.uid}`), undefined, "AI 沒回應不算學生的次數");
  for (let i = 1; i <= 3; i++) {
    await S(me, "startQuestion", me.home).catch(() => {}); // 換地，放掉剛才那一題
    s = await start(); assert.equal(s.question.type, "speak", `第 ${i} 次`);
    if (i === 2) { ai.heard = " "; assert.equal((await S(me, "submitSpeech", say(s))).swapped, "mic"); ai.heard = "x"; } else assert.equal((await S(me, "micBroken", { attemptId: s.attemptId })).swapped, "mic");
    await rejects(S(me, "micBroken", { attemptId: s.attemptId }), "no-attempt");
  }
  await S(me, "startQuestion", me.home); assert.notEqual((await start()).question.type, "speak"); assert.equal((await docOf(`speak/${me.uid}`)).broken, 3);
  const off = make({ voice: {} }); clock.add(DAY); const at = await freeNextTo(me); await energy(me);
  assert.notEqual((await S(me, "startQuestion", { q: at[0], r: at[1] }, off)).question.type, "speak", "服務沒開就不出口說題");
  await rejects(off.teacherSpeak({ text: "Hi" }, TEACHER), "no-voice");
});

test("圖片和音檔：存得進去、讀得到、同一個檔只存一份；假的檔案和外面的網址不收", async () => {
  const a = await T("teacherUpload", { data: PNG.toString("base64") }), b = await T("teacherUpload", { data: PNG.toString("base64") });
  assert.deepEqual(a, b); const r = await fetch(a.url); assert.deepEqual([r.status, r.headers.get("content-type")], [200, "image/png"]); assert.ok(Buffer.from(await r.arrayBuffer()).equals(PNG));
  assert.notEqual((await fetch(a.url.replace(/&token=.*/, ""))).status, 200, "沒有權杖讀不到");
  for (const data of [Buffer.from("<svg onload=1>".padEnd(200)).toString("base64"), "", 5]) await rejects(T("teacherUpload", { data }), "bad-media");
  assert.ok((await T("teacherSpeak", { text: "There are two lions.", voice: "Puck" })).url.includes(".mp3"));
  await rejects(T("teacherSpeak", { text: "broken" }), "no-voice"); for (const text of ["", "中文", "a".repeat(601)]) await rejects(T("teacherSpeak", { text }), "bad-format");
  for (const url of ["https://evil.example/a.png", `${a.url}"><script>`, "javascript:alert(1)"]) await rejects(T("teacherQuestionSave", { q: { ...FX.choice, image: { url } } }), "bad-media");
});
