// 大批題目（翰林光碟題庫）只匯入一次：版本號沒變就不再寫、老師改過的題目不覆蓋；data/hanlin.js 有的話逐題檢查學生版沒有答案
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createService } from "../../functions/lib/service.js";
import { toPublic, problems, TYPES } from "../../functions/shared/qtypes.js";
import { QUESTIONS, db, auth, world, clock, TEACHER } from "./helpers.mjs";

const quiet = { info() {}, warn() {}, error: (m) => console.error(m) };
const make = (bulk) => createService({ db, auth, world, seed: QUESTIONS, bulk, teacherEmails: "teacher@example.com", now: () => clock.now(), log: quiet });
const q = (id, sentence) => ({ id, book: "HWG5", unit: "U1", cat: "pattern", type: "choice", prompt: "文法選擇：\n______ Eric?", passage: "", image: null, audio: null,
  options: [{ text: "Where's" }, { text: "Who" }], answer: 0, fullEn: sentence, fullZh: "Eric 在哪裡？", explainZh: "答案是 Where's。", explainEn: "", tipZh: "", source: "測試" });

test("大批題目：版本號變了才匯入，已經有的題目不覆蓋", async () => {
  const one = [q("bulk-test-1", "Where's Eric?"), q("bulk-test-2", "Where's Eric?")];
  await make({ key: "bulktest", version: "v1", questions: one }).teacherBank({}, TEACHER);
  assert.equal((await db.doc("config/bank").get()).get("imports").bulktest, "v1");
  assert.equal((await db.doc("questions/bulk-test-1").get()).get("status"), "live");

  // 老師改了一題 → 同一版重開不會蓋回去，也不會再寫
  await db.doc("questions/bulk-test-1").update({ "pub.fullZh": "老師改過" });
  const before = (await db.doc("config/bank").get()).get("v");
  await make({ key: "bulktest", version: "v1", questions: one }).teacherBank({}, TEACHER);
  assert.equal((await db.doc("config/bank").get()).get("v"), before, "同一版不應該再匯入");
  assert.equal((await db.doc("questions/bulk-test-1").get()).get("pub.fullZh"), "老師改過");

  // 新版多一題 → 只補新的，改過的還在
  const { questions } = await make({ key: "bulktest", version: "v2", questions: [...one, q("bulk-test-3", "Where's Eric?")] }).teacherBank({}, TEACHER);
  assert.ok(questions.some((x) => x.id === "bulk-test-3"));
  assert.equal((await db.doc("questions/bulk-test-1").get()).get("pub.fullZh"), "老師改過");
  assert.equal((await db.doc("config/bank").get()).get("imports").bulktest, "v2");
  for (const id of ["bulk-test-1", "bulk-test-2", "bulk-test-3"]) await db.doc(`questions/${id}`).delete();
});

const has = existsSync(new URL("../../functions/data/hanlin.js", import.meta.url));
const { HANLIN = [] } = has ? await import("../../functions/data/hanlin.js") : {};
test("翰林光碟題庫：每題格式正確、學生版沒有答案、圖音都在 qmedia/hanlin-*", { skip: !has && "沒有 data/hanlin.js" }, () => {
  assert.ok(HANLIN.length > 1000);
  for (const x of HANLIN) {
    assert.ok(Object.hasOwn(TYPES, x.type) && x.type !== "speak", x.id);
    if (x.type === "spell") assert.equal(x.mode, "letters", `${x.id} 拼字照小考 A：一格一個字母`); // R03 看圖拼字（老師 12/15）
    assert.deepEqual(problems(x), [], x.id);
    const { pub } = toPublic(x);
    for (const k of ["answer", "explainZh", "fullEn", "fullZh", "text", "order"]) if (k !== "text" || x.type === "fill") assert.ok(!(k in pub) || k === "text", `${x.id} 學生版不能有 ${k}`);
    if (x.type === "listen" || x.type === "spell") assert.ok(!("text" in (pub.audio ?? {})), `${x.id} 學生版不能有錄音稿`);
    if (x.type === "spell") assert.ok(!("word" in pub) && !JSON.stringify(pub).includes(`"${x.word}"`), `${x.id} 學生版不能有要拼的字`);
    for (const m of [x.image, x.audio, ...(x.options ?? []).map((o) => o.image)].filter(Boolean)) assert.match(m.url, /^\/qmedia\/hanlin-hwg[57]\//, x.id);
  }
});
