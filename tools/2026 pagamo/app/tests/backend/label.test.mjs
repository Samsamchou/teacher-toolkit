// 標籤題（圖上空格）：格式清理、學生看不到答案、判分、發布前檢查（純函式，不用模擬器也能跑）
import test from "node:test";
import assert from "node:assert/strict";
import { toPublic, grade, answerOk, problems, answerText, needOf } from "../../functions/shared/qtypes.js";
import { cleanQuestion } from "../../functions/lib/bank.js";

const raw = { type: "drag", mode: "label", book: "HWG5", unit: "U2", cat: "reading", prompt: "Look and label the picture.", image: { url: "/qmedia/hanlin-hwg5/x.png", alt: "圓餅圖" }, ratio: 1.33,
  labels: [{ x: 0.5, y: 0.1, w: 0.3, h: 0.08, text: "English" }, { x: 0.6, y: 0.4, w: 0.38, h: 0.08, text: "social studies" }, { x: 0.02, y: 0.3, w: 0.28, h: 0.08, text: "music", secret: 1 }],
  extra: ["art"], fullEn: "English 12%, social studies 14%, music 10%", fullZh: "英語、社會、音樂", explainZh: "看短文" };

test("標籤題：清理後保留空格位置與答案，怪欄位丟掉", () => {
  const q = cleanQuestion(raw);
  assert.equal(q.mode, "label"); assert.equal(q.ratio, 1.33); assert.equal(q.labels.length, 3); assert.equal(q.labels[2].secret, undefined);
  assert.deepEqual(q.labels[0], { x: 0.5, y: 0.1, w: 0.3, h: 0.08, text: "English" }); assert.deepEqual(problems(q), []);
  assert.equal(answerText(q), "English、social studies、music"); assert.deepEqual(needOf(q), ["English", "social studies", "music"]);
  const big = cleanQuestion({ ...raw, ratio: 99, labels: [{ x: -3, y: 2, w: 0.5, h: 0.5, text: "a" }] }); assert.equal(big.ratio, 4); assert.deepEqual([big.labels[0].x, big.labels[0].y], [0, 1]);
});

test("標籤題：學生只看到空格位置和打亂的字卡，看不到哪格放什麼", () => {
  const q = cleanQuestion(raw), { pub, order } = toPublic(q, () => 0.3);
  assert.deepEqual(pub.boxes, q.labels.map(({ x, y, w, h }) => ({ x, y, w, h }))); assert.equal(pub.ratio, 1.33); assert.equal(pub.slots, 3);
  assert.deepEqual([...pub.cards].sort(), ["English", "art", "music", "social studies"]); assert.ok(!/"text"|labels/.test(JSON.stringify(pub)));
  const right = ["English", "social studies", "music"].map((t) => pub.cards.indexOf(t));
  assert.ok(answerOk(q, order, right)); assert.deepEqual(grade(q, order, right), { ok: true, parts: [true, true, true] });
  const swap = [right[1], right[0], right[2]]; assert.deepEqual(grade(q, order, swap), { ok: false, parts: [false, false, true] });
  const art = [pub.cards.indexOf("art"), right[1], right[2]]; assert.equal(grade(q, order, art).ok, false);
  assert.ok(!answerOk(q, order, right.slice(0, 2)), "格數不對");
});

test("標籤題：發布前檢查抓得到沒圖、沒空格、空格超出圖、太多空格", () => {
  const p = (o) => problems(cleanQuestion({ ...raw, ...o }));
  assert.ok(p({ image: null }).includes("標籤題要有一張圖"));
  assert.ok(p({ labels: [] }).includes("圖上至少要有 1 個空框"));
  assert.ok(p({ labels: [{ x: 0.9, y: 0.1, w: 0.3, h: 0.1, text: "a" }] }).includes("有空框超出圖片"));
  assert.ok(p({ labels: [{ x: 0.1, y: 0.1, w: 0.3, h: 0.1, text: " " }] }).includes("有空框還沒寫答案"));
  assert.ok(p({ ratio: undefined }).includes("標籤題的圖還沒量好長寬"));
  assert.equal(cleanQuestion({ ...raw, labels: Array.from({ length: 9 }, () => raw.labels[0]) }).labels.length, 6, "最多 6 個");
});
