// 詳細解答與錯題本的純邏輯測試（用自己的假題目，不依賴正式題庫）
import test from "node:test";
import assert from "node:assert/strict";
import { publicQuestion as pubOf, explainOf as explain, withExplain as redo, mistakesOf as book, MISTAKES_MAX } from "../lib/questions.js";
import { fromLegacy as L } from "../lib/bank.js";

// 這些題目是第一版的寫法，經過 fromLegacy 轉成新格式再測（正式站的 70 題也是這樣搬進資料庫）
const publicQuestion = (x, o) => pubOf(L(x), o), explainOf = (x, o) => explain(L(x), o), withExplain = (r, x, o) => redo(r, x && L(x), o), mistakesOf = (rows, bank) => book(rows, new Map(bank.map((x) => [x.id, L(x)])));

const NEW = { id: "n1", type: "choice", grade: 3, prompt: "選出最適合的字：\nShe ____ my teacher.", options: ["is", "am", "are", "can"], answer: [0],
  explainZh: "She 要搭配 is。", explainEn: "We say \"she is\".", fullEn: "She is my teacher.", fullZh: "她是我的老師。",
  whyWrong: [null, "am 只能跟 I 一起用。", "are 要跟 you、we、they 一起用。", "can 後面要接動作。"], tipZh: "I am、You are、She is" };
const OLD = { id: "o1", type: "choice", grade: 3, prompt: "選出最適合的回答：", passage: "A: How old are you?\nB: ____", options: ["I'm fine.", "I'm ten.", "It's red."], answer: [1],
  explainZh: "問年紀。", explainEn: "" };

test("出題時不洩漏：公開題目沒有任何解答欄位", () => {
  const pub = publicQuestion(NEW, [3, 2, 1, 0]);
  assert.deepEqual(Object.keys(pub).sort(), ["id", "options", "prompt", "type"]);
  const s = JSON.stringify(pub);
  for (const secret of [NEW.fullEn, NEW.fullZh, NEW.tipZh, NEW.explainZh, ...NEW.whyWrong.filter(Boolean)]) assert.ok(!s.includes(secret), secret);
});
test("詳細解答：錯誤原因跟著洗牌後的選項走", () => {
  for (const order of [[0, 1, 2, 3], [3, 2, 1, 0], [2, 0, 3, 1], [1, 3, 0, 2]]) {
    const e = explainOf(NEW, order);
    assert.deepEqual([e.fullEn, e.fullZh, e.tipZh], [NEW.fullEn, NEW.fullZh, NEW.tipZh]);
    assert.deepEqual(e.options.map((o) => o.text), order.map((i) => NEW.options[i]));
    e.options.forEach((o, k) => assert.equal(o.why, NEW.whyWrong[order[k]], `${order} 第 ${k} 個`));
    assert.equal(e.options.filter((o) => o.why === null).length, 1);
    assert.equal(e.options.findIndex((o) => o.why === null), order.indexOf(0));
  }
});
test("詳細解答：題庫還沒有新欄位也不會壞", () => {
  const e = explainOf(OLD, [2, 1, 0]);
  assert.equal(e.fullEn, "I'm ten.", "把正確答案放回空格");
  assert.deepEqual([e.fullZh, e.tipZh], ["", ""]);
  assert.deepEqual(e.options, [{ text: "It's red.", why: "" }, { text: "I'm ten.", why: null }, { text: "I'm fine.", why: "" }]);
  assert.equal(explainOf({ ...NEW, fullEn: undefined }, [0, 1, 2, 3]).fullEn, "She is my teacher.");
  assert.equal(explainOf({ ...OLD, passage: undefined, prompt: "What color is it?" }).fullEn, "I'm ten.");
  // 欄位型別不對（題庫改到一半）：當成沒有
  const odd = explainOf({ ...NEW, whyWrong: "x", fullZh: 5, tipZh: null }, [0, 1, 2, 3]);
  assert.deepEqual([odd.fullZh, odd.tipZh, odd.options[1].why], ["", "", ""]);
});
test("重送：新紀錄原樣回傳；舊紀錄補上解答；題目不見了也不會壞", () => {
  const full = { correct: true, answerIndex: 1, options: [{ text: "x", why: null }] };
  assert.equal(withExplain(full, NEW, [0, 1, 2, 3]), full);
  const old = { correct: false, answerIndex: 3, explainZh: "z", explainEn: "e" };
  const a = withExplain(old, NEW, [3, 2, 1, 0]);
  assert.deepEqual([a.correct, a.answerIndex, a.fullEn, a.tipZh], [false, 3, NEW.fullEn, NEW.tipZh]);
  assert.equal(a.options[a.answerIndex].why, null);
  // 更舊的紀錄連選項順序都沒存：只補句子，不猜順序
  for (const order of [undefined, [0, 1], [0, 0, 1, 2], "x"]) {
    const b = withExplain(old, NEW, order);
    assert.equal(b.fullEn, NEW.fullEn); assert.equal(b.options, undefined);
  }
  assert.equal(withExplain(old, undefined, [0, 1, 2, 3]), old);
  assert.equal(withExplain(undefined, NEW, [0, 1, 2, 3]), undefined);
});
test("錯題本：錯過才列入、答對後變已學會、再錯又變回來、最新的在前", () => {
  const bank = [NEW, OLD, { ...NEW, id: "n2" }];
  const rows = [
    { questionId: "n1", correct: false, at: 100 }, { questionId: "n1", correct: true, at: 200 },
    { questionId: "o1", correct: true, at: 50 }, { questionId: "o1", correct: false, at: 300 }, { questionId: "o1", correct: false, at: 250 },
    { questionId: "n2", correct: true, at: 400 }, { questionId: "gone", correct: false, at: 500 }, { questionId: 5, correct: false, at: 1 }, null,
  ];
  const items = mistakesOf(rows, bank);
  assert.deepEqual(items.map((x) => [x.questionId, x.wrongCount, x.lastWrongAt, x.learned]), [["o1", 2, 300, false], ["n1", 1, 100, true]]);
  const n1 = items[1];
  assert.deepEqual(Object.keys(n1).sort(), ["answerText", "explainEn", "explainZh", "fullEn", "fullZh", "lastWrongAt", "learned", "options", "prompt", "questionId", "tipZh", "type", "wrongCount"]);
  assert.deepEqual([n1.answerText, n1.fullEn, n1.options[1].why, n1.options[0].why], ["is", NEW.fullEn, NEW.whyWrong[1], null]);
  assert.equal(items[0].passage, OLD.passage);
  assert.equal(mistakesOf([...rows, { questionId: "n1", correct: false, at: 600 }], bank)[0].learned, false);
  assert.deepEqual(mistakesOf([], bank), []);
});
test("錯題本：最多 60 題", () => {
  const bank = Array.from({ length: 80 }, (_, i) => ({ ...NEW, id: `q${i}` }));
  const items = mistakesOf(bank.map((x, i) => ({ questionId: x.id, correct: false, at: i + 1 })), bank);
  assert.equal(items.length, MISTAKES_MAX); assert.equal(items[0].questionId, "q79");
});

// 前端的補洞邏輯也在這裡測（純函式，不需要瀏覽器）
test("前端：後端回應缺欄位（舊紀錄、舊題庫）時，畫面資料照樣補得齊", async () => {
  const { normalizeExplain } = await import("../../site/src/student/explain.js");
  const shown = ["am", "is", "are", "can"];
  const old = normalizeExplain({ correct: false, answerIndex: 1, explainZh: " 解說 ", explainEn: "" }, shown);
  assert.deepEqual([old.fullEn, old.fullZh, old.tipZh, old.explainZh, old.right], ["is", "", "", "解說", 1]);
  assert.deepEqual(old.options, [{ text: "am", why: "" }, { text: "is", why: null }, { text: "are", why: "" }, { text: "can", why: "" }]);
  const full = normalizeExplain({ answerIndex: 2, fullEn: "She is my teacher.", fullZh: "她是我的老師。", tipZh: "She is", options: [{ text: "am", why: "a" }, { text: "can", why: "c" }, { text: "is", why: null }, { text: "are", why: "r" }] }, shown);
  assert.deepEqual([full.fullEn, full.right, full.options[1].why, full.options.length], ["She is my teacher.", 2, "c", 4]);
  // 壞掉的 options（不是陣列、少了 text）：退回學生看到的選項
  for (const bad of [{ options: "x" }, { options: [{ why: null }] }, { options: [] }, { options: [null] }])
    assert.deepEqual(normalizeExplain({ answerIndex: 0, ...bad }, shown).options.map((o) => o.text), shown);
  assert.equal(normalizeExplain({}, []).fullEn, "");
});
