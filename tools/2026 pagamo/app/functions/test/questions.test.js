// 題庫驗證。改題後更新審查表：UPDATE_REVIEW=1 node --test test/questions.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { QUESTIONS, QUESTION_KINDS, WORD_NOTES } from "../data/questions.js";

const REVIEW = new URL("../../docs/題目審查表.md", import.meta.url);
const KIND_ZH = { read: "閱讀理解", complete: "完成句子", dialogue: "對話回應", word: "情境字義", unscramble: "句子重組", daily: "Daily Talk 日常用語", phonics: "Phonics 字母拼讀" };
const PER_GRADE = { 3: 15, 4: 15, 5: 20, 6: 20 }, TOTAL = 70;
const BOOK = { 5: "HWG5", 6: "HWG7" }, UNITS = ["U01", "U02", "U03", "U04"];
const GRADES = [3, 4, 5, 6];
const FIELDS = ["id", "type", "modelVersion", "points", "grade", "unit", "prompt", "passage", "options", "answer", "explainZh", "explainEn", "fullEn", "fullZh", "whyWrong", "tipZh"];
const norm = (s) => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " "); // 與 Lesson Hub normalize 相同
const right = (q) => q.options[q.answer[0]];
const each = (fn) => QUESTIONS.forEach((q) => fn(q, q.id));

test("70 題、各年級題數、id 不重複、換掉的舊題號沒有再用", () => {
  assert.equal(QUESTIONS.length, TOTAL);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, TOTAL);
  for (const g of GRADES) assert.equal(QUESTIONS.filter((q) => q.grade === g).length, PER_GRADE[g]);
  each((q, id) => {
    assert.match(id, /^c\d{3}$/);
    const n = Number(id.slice(1));
    assert.ok(n <= 30 || n === 32 || n === 34 || n >= 61, `${id} 是已經換掉的舊題號`);
  });
});

test("五、六年級：HWG5／HWG7 每單元 5 題，題型照規格卡分配", () => {
  for (const g of [3, 4]) assert.ok(QUESTIONS.filter((q) => q.grade === g).every((q) => !("unit" in q)));
  for (const g of [5, 6]) for (const u of UNITS) {
    const ks = QUESTIONS.filter((q) => q.grade === g && q.unit === `${BOOK[g]} ${u}`).map((q) => QUESTION_KINDS[q.id][0]);
    const n = (...k) => ks.filter((x) => k.includes(x)).length, at = `${BOOK[g]} ${u}`;
    assert.equal(ks.length, 5, at);
    assert.deepEqual([n("word"), n("complete", "dialogue", "unscramble"), n("daily"), n("phonics"), n("read")], g === 5 ? [1, 1, 1, 1, 1] : [1, 2, 0, 1, 1], at);
  }
});

test("欄位符合契約與 Lesson Hub choice（modelVersion 3）", () => each((q, id) => {
  for (const k of Object.keys(q)) assert.ok(FIELDS.includes(k), `${id} 多餘欄位 ${k}`);
  assert.equal(q.type, "choice", id); assert.equal(q.modelVersion, 3, id); assert.equal(q.points, 1, id);
  for (const k of ["prompt", "explainZh", "explainEn"]) assert.ok(typeof q[k] === "string" && q[k].trim() === q[k] && q[k], `${id} ${k}`);
  if ("passage" in q) assert.ok(q.passage.trim() === q.passage && q.passage, id);
  assert.equal(q.options.length, 4, id);
  assert.ok(q.options.every((o) => typeof o === "string" && o && o.trim() === o), id);
  assert.equal(new Set(q.options.map(norm)).size, 4, `${id} 選項重複`);
  assert.equal(q.answer.length, 1, id);
  assert.ok(Number.isInteger(q.answer[0]) && q.answer[0] >= 0 && q.answer[0] < 4, id);
}));

test("題目不重複", () => {
  assert.equal(new Set(QUESTIONS.map((q) => norm(`${q.prompt}|${q.passage ?? ""}`))).size, TOTAL);
});

test("正解位置平均", () => {
  const count = (qs) => [0, 1, 2, 3].map((i) => qs.filter((q) => q.answer[0] === i).length);
  for (const g of GRADES) assert.ok(count(QUESTIONS.filter((q) => q.grade === g)).every((n) => (g < 5 ? n === 3 || n === 4 : n === 5)), `${g} 年級`);
});

test("選項長度相近，正解不會因為最長或最短而被猜到", () => {
  each((q, id) => {
    const len = q.options.map((o) => o.length), max = Math.max(...len), min = Math.min(...len);
    assert.ok(max - min <= 8, `${id} 選項長度差 ${max - min}`);
  });
  const only = (cmp) => QUESTIONS.filter((q) => q.options.every((o) => o === right(q) || cmp(right(q).length, o.length))).length;
  assert.ok(only((a, b) => a > b) <= 20, `正解是唯一最長：${only((a, b) => a > b)} 題`);
  assert.ok(only((a, b) => a < b) <= 20, `正解是唯一最短：${only((a, b) => a < b)} 題`);
});

test("解說：中文為繁中短句、英文為一句，不提選項位置", () => each((q, id) => {
  assert.match(q.explainZh, /[一-鿿]/, id);
  assert.ok(q.explainZh.length <= 110, `${id} 中文解說太長`);
  assert.ok(q.explainEn.split(/\s+/).length <= 16, `${id} 英文解說太長`);
  assert.doesNotMatch(q.explainEn, /[一-鿿]/, id);
  assert.match(q.explainEn, /[.!?]"?$/, id);
  assert.doesNotMatch(q.explainZh + q.explainEn, /第[一二三四]個選項|選項\s?[A-D1-4]|option [A-D1-4]/i, id);
}));

test("題幹與選項不需要圖片、選項全英文", () => each((q, id) => {
  assert.doesNotMatch(q.prompt + (q.passage ?? ""), /picture|photo|圖片|看圖|如圖/i, id);
  q.options.forEach((o) => assert.match(o, /^[\x20-\x7e]+$/, `${id} ${o}`));
}));

test("短文長度適合年級", () => each((q, id) => {
  const words = (q.passage ?? "").split(/\s+/).length;
  assert.ok(words <= { 3: 25, 4: 30, 5: 35, 6: 45 }[q.grade], `${id} 短文 ${words} 字`);
}));

test("題型與二水情境比例", () => {
  assert.deepEqual(Object.keys(QUESTION_KINDS), QUESTIONS.map((q) => q.id));
  for (const g of GRADES) {
    const ks = QUESTIONS.filter((q) => q.grade === g).map((q) => QUESTION_KINDS[q.id]);
    if (g < 5) for (const k of ["read", "complete", "dialogue", "word", "unscramble"]) assert.ok(ks.filter(([x]) => x === k).length >= 2, `${g} 年級 ${k}`);
    assert.ok(ks.every(([k]) => k in KIND_ZH));
  }
  const local = Object.values(QUESTION_KINDS).filter(([, e]) => e).length;
  assert.ok(local >= 12 && local <= 24, `二水情境 ${local} 題`);
  each((q, id) => { if (QUESTION_KINDS[id][0] === "read") assert.ok(q.passage, id); if (["dialogue", "daily"].includes(QUESTION_KINDS[id][0])) assert.match(q.passage, /^A: [^]*\nB: /, id); });
});

test("重組題：題目的字和每個選項的字完全相同，且題目順序不是答案", () => each((q, id) => {
  if (QUESTION_KINDS[id][0] !== "unscramble") return;
  const bag = (s) => s.toLowerCase().match(/[a-z']+|[.?!]/g).sort().join(" ");
  const line = q.prompt.split("\n")[1].replace(/（[^）]*）|\([^)]*\)/g, "");
  q.options.forEach((o) => assert.equal(bag(o), bag(line), `${id} ${o}`));
  assert.notEqual(norm(line.replace(/[/.?!]/g, " ")), norm(right(q).replace(/[.?!]/g, "")), id);
}));

// ── 2026-12-12 追加：詳細解答（fullEn、fullZh、whyWrong、tipZh）──
const HAN = /[一-鿿]/;
// 不可以提選項位置（選項會洗牌）
const POSITION = /第\s*[一二三四1-4１-４]\s*個|選項|答案\s*[A-DＡ-Ｄ]|option\s*[A-D1-4]|[（(][A-D1-4][)）]/i;
// 常見的簡體專用字與對岸用語（只抓便宜抓得到的）
const SIMPLIFIED = /[们这说没对时会学为国个来过还样东车长门问间见书语习题选项错话请谁让边远进关开听写读爱亲师头买卖钱饭鱼鸟马猫树绿红蓝黄热饿图馆线岁两师员厨灯净轻贵脚骑从给着么吗该应当种类词动现将经验观]/;
const MAINLAND = /視頻|信息|軟件|網絡|屏幕|鼠標|打印|默認|質量|水平|土豆|西紅柿|公交車|出租車|自行車賽|橡皮(?!擦)/;
const zhFields = (q) => [q.fullZh, q.tipZh, ...q.whyWrong.filter((w) => w !== null)];

test("詳細解答四個欄位都有、型別正確", () => each((q, id) => {
  for (const k of ["fullEn", "fullZh", "tipZh"]) assert.ok(typeof q[k] === "string" && q[k] && q[k].trim() === q[k], `${id} ${k}`);
  assert.ok(Array.isArray(q.whyWrong), id);
  assert.equal(q.whyWrong.length, 4, `${id} whyWrong 要 4 個`);
  q.whyWrong.forEach((w, i) => {
    if (i === q.answer[0]) return assert.equal(w, null, `${id} 正解位置要是 null`);
    assert.ok(typeof w === "string" && w.trim() === w, `${id} whyWrong[${i}]`);
    assert.ok(w.length >= 8 && w.length <= 40, `${id} whyWrong[${i}] 長度 ${w?.length}`);
    assert.match(w, HAN, `${id} whyWrong[${i}]`);
    assert.match(w, /。$/, `${id} whyWrong[${i}] 要用句號結尾`);
    assert.doesNotMatch(w, /^(不對|錯了|不是)。?$/, `${id} whyWrong[${i}] 要說原因`);
  });
  assert.equal(new Set(q.whyWrong).size, 4, `${id} whyWrong 重複`);
}));

test("fullEn 是完整英文句子，而且和正解一致", () => each((q, id) => {
  assert.match(q.fullEn, /^[\x20-\x7e]+$/, id);
  assert.match(q.fullEn, /^[A-Z].*[.!?]$/, id);
  assert.doesNotMatch(q.fullEn, /_{2,}/, id);
  assert.ok(q.fullEn.split(/\s+/).length <= 16, `${id} fullEn 太長`);
  const kind = QUESTION_KINDS[id][0], strip = (s) => norm(s.replace(/\s*[（(][^）)]*[一-鿿][^）)]*[)）]/g, ""));
  if (kind === "dialogue" || kind === "daily" || kind === "unscramble") assert.ok(q.fullEn.startsWith(right(q)), `${id} fullEn 要以正解開頭`);
  if (kind === "complete" || kind === "word") {
    // 題目的空格填入正解後，要包含 fullEn
    const filled = strip(q.prompt.split("\n").slice(1).join(" ").replace(/_{2,}/, right(q)));
    assert.ok(filled.includes(norm(q.fullEn)), `${id} fullEn 和填好的句子不同`);
  }
  if (kind === "phonics") assert.ok(norm(q.fullEn).split(/[ .]/).includes(right(q)), `${id} fullEn 要有正解`);
  if (kind === "read") assert.ok(right(q).match(/[A-Za-z]{4,}/g).some((w) => norm(q.fullEn).includes(norm(w))), `${id} fullEn 沒有用到正解的字`);
}));

test("fullZh、tipZh、whyWrong：繁體中文、長度、不提選項位置", () => each((q, id) => {
  assert.match(q.fullZh, HAN, id);
  assert.match(q.fullZh, /[。？！]$/, id);
  assert.ok(q.fullZh.length <= 45, `${id} fullZh 太長`);
  assert.match(q.tipZh, HAN, id);
  assert.ok(q.tipZh.length <= 45, `${id} tipZh 長度 ${q.tipZh.length}`);
  for (const s of zhFields(q)) {
    assert.doesNotMatch(s, POSITION, `${id} 提到選項位置：${s}`);
    assert.doesNotMatch(s, SIMPLIFIED, `${id} 有簡體字：${s}`);
    assert.doesNotMatch(s, MAINLAND, `${id} 有對岸用語：${s}`);
    assert.doesNotMatch(s, /[\uFF10-\uFF19]|\s{2,}|[,;:]$/, `${id} 標點或空白：${s}`);
  }
  assert.doesNotMatch(q.explainZh, SIMPLIFIED, id);
}));

// 審查表由題庫產生，避免兩份內容不同。一題一節；「老師意見」那一行可以自由填寫
const NOTE = "- 老師意見：";
function oldNotes() {
  const note = {};
  if (!existsSync(REVIEW)) return note;
  let id = null;
  for (const l of readFileSync(REVIEW, "utf8").replaceAll("\r", "").split("\n")) {
    const h = l.match(/^### (c\d{3})/);
    if (h) id = h[1];
    else if (id && l.startsWith(NOTE)) note[id] = l.slice(NOTE.length).trim();
    else if (/^\| c\d{3}/.test(l)) note[l.slice(2, 6)] = l.split(/(?<!\\)\|/)[8]?.trim() ?? ""; // 舊版表格
  }
  return note;
}
function review() {
  const note = oldNotes(); // 重新產生時保留老師已經寫的意見
  const md1 = (s) => s.replaceAll("____", "\\_\\_\\_\\_").replaceAll("\n", "<br>");
  const local = QUESTIONS.filter((q) => QUESTION_KINDS[q.id][1]).length;
  let md = `# 題目審查表（${TOTAL} 題）\n\n- 三、四年級各 15 題（這次沒有改）；五年級 HWG5、六年級 HWG7 各 20 題，每單元 5 題。全部原創；其中 ${local} 題使用二水情境（標題有「二水」）。\n- 遊戲中選項順序會隨機洗牌，所以這裡不標 A–D。✔ 是正解；✘ 後面是學生選錯時會看到的「為什麼不對」。\n- 「用字提醒」是課本大綱沒有列的字，請確認學生學過；沒學過的告訴我，我換掉。\n- 請在每題最後的「老師意見」後面寫下要修改的地方；沒問題就留空白。\n- 本表由題庫自動產生，改題請改 \`functions/data/questions.js\`，再執行 \`UPDATE_REVIEW=1 node --test test/questions.test.js\`（老師意見會保留）。\n`;
  for (const g of [5, 6, 3, 4]) {
    md += `\n## ${"三四五六"[g - 3]}年級\n`;
    let unit = "";
    for (const q of QUESTIONS.filter((x) => x.grade === g)) {
      if (q.unit && q.unit !== unit) md += `\n---\n\n**▌${(unit = q.unit)}**\n`;
      const [k, e] = QUESTION_KINDS[q.id], a = q.answer[0];
      md += `\n### ${q.id}｜${q.unit ?? `${g} 年級`}｜${KIND_ZH[k]}${e ? "｜二水" : ""}\n\n`;
      md += `**題目**：${md1(q.prompt)}\n\n`;
      if (q.passage) md += `> ${md1(q.passage)}\n\n`;
      md += q.options.map((o, i) => (i === a ? `- ✔ **${o}**` : `- ✘ ${o} — ${q.whyWrong[i]}`)).join("\n") + "\n\n";
      md += `- 完整句子：${q.fullEn}\n- 中文意思：${q.fullZh}\n- 小提醒：${q.tipZh}\n- 解說：${q.explainZh}\n- 英文解說：${q.explainEn}\n${WORD_NOTES[q.id] ? `- 用字提醒：${WORD_NOTES[q.id]}\n` : ""}${NOTE}${note[q.id] ?? ""}\n`;
    }
  }
  return md;
}
test("題目審查表與題庫一致", (t) => {
  if (process.env.UPDATE_REVIEW) writeFileSync(REVIEW, review());
  if (!existsSync(REVIEW)) return t.skip("沒有審查表（只部署 functions 時）");
  // 「老師意見」可以填字，比對時不看那一行的內容
  const strip = (s) => s.replaceAll("\r", "").split("\n").map((l) => (l.startsWith(NOTE) ? NOTE : l)).join("\n");
  assert.equal(strip(readFileSync(REVIEW, "utf8")), strip(review()));
});
