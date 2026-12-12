// 6 種題型的規則：不洩漏答案、判分、發布前檢查、題庫整理
import test from "node:test";
import assert from "node:assert/strict";
import { TYPES, toPublic, grade, answerOk, problems, splitTiles, parseBlanks, sameText, answerText, unitsOf } from "../shared/qtypes.js";
import { publicQuestion, explainOf, mistakesOf } from "../lib/questions.js";
import { cleanQuestion, fromLegacy, poolOf } from "../lib/bank.js";
import { scoreOf, judgePrompt } from "../lib/voice.js";
import { sniff } from "../lib/media.js";
import { QUESTIONS } from "../data/questions.js";
import { FX, rightAnswer, wrongAnswer, PNG, MP3 } from "../../tests/fixtures.mjs";

const all = Object.entries(FX), SECRET = /祕密|fullEn|explain|tipZh|"why"|"answer"|"need"/;
test("獎勵：填充最高；一題就能佔領一塊空地", () => {
  for (const [k, t] of Object.entries(TYPES)) if (k !== "fill") assert.ok(TYPES.fill.hit > t.hit && TYPES.fill.stars > t.stars, k);
  assert.equal(TYPES.fill.hit, 75);
});
test("每種題型：學生看到的內容沒有答案；答對、答錯都判得對；解說對得上", () => {
  for (const [name, q] of all) for (let n = 0; n < 20; n++) {
    const { pub, order } = toPublic({ id: "x", ...q });
    assert.ok(!SECRET.test(JSON.stringify(pub)), name);
    assert.deepEqual(publicQuestion({ id: "x", ...q }, order), { id: "x", ...pub }, `${name}：用存下來的順序重建，內容一樣`);
    if (q.type === "speak") { assert.equal(pub.sentence, q.sentence); assert.equal(answerOk(q, order, 0), false); continue; }
    const good = rightAnswer(q, pub), bad = wrongAnswer(q, pub);
    assert.ok(answerOk(q, order, good) && answerOk(q, order, bad), name);
    assert.equal(grade(q, order, good).ok, true, `${name} ${JSON.stringify(good)}`); assert.equal(grade(q, order, bad).ok, false, name);
    const e = explainOf(q, order, { answer: bad, parts: grade(q, order, bad).parts });
    assert.equal(e.answerText, answerText(q));
    if (pub.options) assert.equal(e.options.findIndex((o) => o.why === null), good);
    else { assert.ok(e.slots.some((s) => !s.ok)); for (const s of e.slots) assert.equal(s.ok, sameText(s.got, s.need), name); }
  }
});
test("亂送的答案一律擋下", () => {
  for (const [name, q] of all) {
    const { pub, order } = toPublic(q), long = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    for (const bad of [-1, 99, "0", null, undefined, {}, [], long, [null], [1.5], ["x".repeat(99)]]) assert.equal(answerOk(q, order, bad), false, `${name} ${JSON.stringify(bad)}`);
    if (pub.cards) { const a = rightAnswer(q, pub).map(() => 0); assert.equal(grade(q, order, a).ok, false, "同一張卡重複用"); }
  }
});
test("排序題不會一打開就排好；可以有第二種正確順序", () => {
  for (let i = 0; i < 60; i++) { const { pub } = toPublic(FX.order); assert.notEqual(pub.cards.join(" "), "How many lions are there?"); }
  const q = { ...FX.order, order: "On Sunday / I / play games", also: ["I / play games / On Sunday"] }, o = [0, 1, 2];
  assert.ok(grade(q, o, [1, 2, 0]).ok); assert.ok(!grade(q, o, [1, 0, 2]).ok);
});
test("填充：大小寫、空白、彎引號、句尾標點都算對，拼錯不算", () => {
  assert.ok(sameText(" Don’t ", "don't") && sameText("Pandas.", "pandas") && !sameText("pandaz", "pandas") && !sameText("", ""));
  assert.deepEqual(parseBlanks("I [do not/don't] like it.").answers, [["do not", "don't"]]);
});
test("字母卡：最多 5 張、合起來等於單字", () => {
  for (const w of ["elephant", "kangaroo", "giraffe", "zebra", "koala", "banana", "hippopotamus", "strawberry"]) { const t = splitTiles(w); assert.equal(t.join(""), w); assert.ok(t.length <= 5 && t.length > 1, `${w} ${t}`); }
});
test("發布前檢查：缺東西就列出來；填好就沒有", () => {
  const url = { url: "u" }, full = { ...FX, listen: { ...FX.listen, audio: url }, match: { ...FX.match, pairs: FX.match.pairs.map((p) => ({ ...p, image: url })) } };
  for (const [name, q] of Object.entries(full)) assert.deepEqual(problems(q), [], name);
  for (const [name, q] of Object.entries(full)) { assert.ok(problems({ ...q, book: "" }).length, name); assert.ok(problems({ ...q, explainZh: " " }).length, name); assert.ok(problems({ type: q.type, mode: q.mode }).length > 2, name); }
  assert.ok(problems(FX.listen).length && problems(FX.match).length);
  assert.ok(problems({ ...FX.choice, options: [{ text: "a" }, { text: "a" }], answer: 0 }).length);
});
test("整理老師送來的題目：只留認得的欄位，外面的網址不收", () => {
  const q = cleanQuestion({ ...FX.choice, status: "live", hack: 1, options: [...FX.choice.options, { text: "x" }, { text: "y" }], answer: 9 });
  assert.ok(!("hack" in q) && !("status" in q)); assert.equal(q.options.length, 4); assert.equal(q.answer, -1);
  assert.throws(() => cleanQuestion({ ...FX.choice, image: { url: "https://evil.example/x.png" } }, () => false), (e) => e.details.code === "bad-media");
  for (const bad of [null, [], {}, { type: "constructor" }, { type: "drag", mode: "x" }]) assert.throws(() => cleanQuestion(bad), (e) => e.details.code === "bad-format");
  for (const [name, x] of all) { const c = cleanQuestion(x); assert.ok(!JSON.stringify(c).includes("undefined") && Object.values(c).every((v) => v !== undefined), name); assert.deepEqual(cleanQuestion(c), c, `${name}：再整理一次也一樣`); }
  assert.equal(cleanQuestion({ ...FX.fill, book: "HWG5", unit: "U9" }).unit, "");
});
test("第一版 70 題都能轉成新格式，答案不變", () => {
  for (const x of QUESTIONS) {
    const q = fromLegacy(x); assert.equal(answerText(q), x.options[x.answer[0]]); assert.ok(unitsOf(q.book).some(([u]) => u === q.unit), x.id);
    assert.deepEqual(problems(q), [], x.id); assert.deepEqual(cleanQuestion(q).options.map((o) => o.text), x.options);
  }
});
test("抽題範圍：指派的單元 → 年級 → 全部；關掉的題型和口說不會出現", () => {
  const mk = (id, book, unit, type = "choice") => ({ id, book, unit, type }), ids = (p) => p.map((x) => x.id).join();
  const bank = [mk("a", "HWG5", "U3"), mk("b", "HWG5", "U4"), mk("c", "HWG5", "U4", "speak"), mk("d", "HWG7", "U3"), mk("e", "HWG5", "U4", "fill")];
  assert.equal(ids(poolOf(bank, { grade: 5 })), "a,b,e"); assert.equal(ids(poolOf(bank, { grade: 5, speakOk: true })), "a,b,c,e");
  assert.equal(ids(poolOf(bank, { grade: 5, units: ["HWG5-U4"], speakOk: true, typesOff: ["fill"] })), "b,c");
  assert.equal(ids(poolOf(bank, { grade: 5, units: ["HWG7-U3"] })), "d", "老師可以跨年級指派");
  assert.equal(ids(poolOf(bank, { grade: 5, units: ["HWG8-U1"] })), "a,b,e", "指派的單元還沒有題目"); assert.equal(ids(poolOf(bank, { grade: 5, units: ["HWG5-U3"], not: "a" })), "b,e");
});
test("錯題本：新題型也看得到，空格用底線遮起來", () => {
  const bank = new Map(all.map(([k, q]) => [k, { id: k, ...q }])), items = mistakesOf(all.map(([k], i) => ({ questionId: k, correct: false, at: i + 1 })), bank);
  assert.equal(items.length, all.length);
  assert.equal(items.find((x) => x.questionId === "fill").passage, "How ____ pandas ____ there?\nThere ____ one ____.");
});
test("口說評分：合成一個分數；格式不對就當作沒評到", () => {
  assert.deepEqual(scoreOf('{"transcript":" hi ","accuracy":90,"fluency":80,"completeness":100}'), { score: 91, heard: "hi" });
  for (const bad of ["{}", "x", '{"transcript":"a","accuracy":101,"fluency":1,"completeness":1}', '{"transcript":"a","accuracy":"9","fluency":1,"completeness":1}']) assert.throws(() => scoreOf(bad));
  assert.ok(judgePrompt('He said "hi"').includes('{"sentence":"He said \\"hi\\""}'));
});
test("檔案種類看內容，不看檔名", () => {
  assert.equal(sniff(PNG)[0], "png"); assert.equal(sniff(MP3)[0], "mp3"); assert.equal(sniff(Buffer.from("\xff\xfb\x90", "latin1"))[0], "mp3");
  for (const bad of ["<svg xmlns=", "<html>", "MZ\x90", "%PDF-1.7"]) assert.equal(sniff(Buffer.from(bad.padEnd(40), "latin1")), null);
});
