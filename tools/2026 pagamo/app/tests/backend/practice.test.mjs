// 練習題（data/practice.js，不入庫）補進題庫、老師題庫頁的「今天全校口說次數」
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createService } from "../../functions/lib/service.js";
import { toPublic } from "../../functions/shared/qtypes.js";
import { taipeiDay } from "../../functions/lib/items.js";
import { QUESTIONS, db, auth, world, clock, TEACHER } from "./helpers.mjs";

const has = existsSync(new URL("../../functions/data/practice.js", import.meta.url));
const { PRACTICE } = has ? await import("../../functions/data/practice.js") : { PRACTICE: [] };
const quiet = { info() {}, warn() {}, error: (m) => console.error(m) };
const make = (voice = {}) => createService({ db, auth, world, seed: QUESTIONS, practice: PRACTICE, voice, teacherEmails: "teacher@example.com", now: () => clock.now(), log: quiet });

test("練習題補進題庫，都是已發布、學生版看不到答案", { skip: !has && "沒有 data/practice.js" }, async () => {
  const { questions, speak } = await make().teacherBank({}, TEACHER);
  const got = new Map(questions.map((q) => [q.id, q]));
  for (const x of PRACTICE) {
    assert.equal(got.get(x.id)?.status, "live", x.id);
    assert.equal(got.get(x.id).book, "HWG5"); assert.equal(got.get(x.id).unit, "U4");
    const { pub } = toPublic(x);
    assert.ok(!("answer" in pub) && !("explainZh" in pub), `${x.id} 學生版不能有答案`);
    for (const m of [x.image, x.audio, ...(x.options ?? []).map((o) => o.image), ...(x.pairs ?? []).map((p) => p.image)].filter(Boolean))
      assert.match(m.url, /^\/qmedia\/hwg5-u4-p\//, x.id);
  }
  assert.equal(PRACTICE.length, 35);
  assert.equal(speak.on, false); assert.equal(speak.limit, 600); assert.equal(typeof speak.today, "number"); // 別的測試今天可能已經評過
});

test("口說評分打開時，老師看得到今天全校評了幾次", async () => {
  await db.doc(`daily/${taipeiDay(clock.now())}`).set({ speak: 7 });
  const { speak } = await make({ judge: async () => ({ score: 90, heard: "" }) }).teacherBank({}, TEACHER);
  assert.deepEqual(speak, { on: true, today: 7, limit: 600 });
  await db.doc(`daily/${taipeiDay(clock.now())}`).delete();
});
