// 測試用的假題目：每種題型一題（拖放 3 種），單元 HWG5 U4
const base = { book: "HWG5", unit: "U4", cat: "pattern", prompt: "Look and answer.", explainZh: "中文解說祕密", tipZh: "訣竅祕密", fullZh: "中文意思祕密" };
export const FX = {
  choice: { ...base, type: "choice", options: [{ text: "a lion", why: "原因祕密" }, { text: "two lions" }, { text: "three lions", why: "原因祕密" }], answer: 1, fullEn: "There are two lions." },
  listen: { ...base, type: "listen", audio: { how: "tts", text: "How many koalas?", voice: "Leda", url: "" }, options: [{ text: "koala" }, { text: "panda", why: "原因祕密" }], answer: 0, fullEn: "How many koalas are there?" },
  blank: { ...base, type: "drag", mode: "blank", text: "A: How [many] elephants [are] there?\nB: There are two [elephants].", extra: ["is", "much"], fullEn: "There are two elephants." },
  order: { ...base, type: "drag", mode: "order", order: "How many / lions / are / there?", fullEn: "How many lions are there?" },
  match: { ...base, type: "drag", mode: "match", pairs: [{ text: "zebra", image: null }, { text: "tiger", image: null }], extra: ["horse"], fullEn: "zebra, tiger" },
  label: { ...base, type: "drag", mode: "label", image: null, ratio: 1.5, labels: [{ x: 0.1, y: 0.1, w: 0.3, h: 0.1, text: "English" }, { x: 0.5, y: 0.6, w: 0.4, h: 0.1, text: "social studies" }], extra: ["art"], fullEn: "English, social studies" },
  fill: { ...base, type: "fill", text: "How [many] pandas [are] there?\nThere [is/'s] one [panda].", fullEn: "How many pandas are there? There is one panda." },
  spell: { ...base, type: "spell", word: "elephant", tiles: ["el", "e", "ph", "an", "t"], fullEn: "elephant" },
  speak: { ...base, type: "speak", prompt: "Read it aloud.", sentence: "There are three horses.", fullEn: "There are three horses." },
};
/** 用完整題目和學生看到的題目，算出正確答案 */
export function rightAnswer(x, pub) {
  if (pub.options) { const t = x.options[x.answer]; return pub.options.findIndex((o) => (o.text ?? o) === t.text); }
  const need = { blank: () => ["many", "are", "elephants"], order: () => x.order.split("/").map((s) => s.trim()), match: () => x.pairs.map((p) => p.text), label: () => x.labels.map((l) => l.text) }[x.mode]?.() ?? (x.type === "spell" ? x.tiles : ["many", "ARE", " is ", "panda."]);
  if (x.type === "fill") return need;
  const used = new Set(); // 同樣的字卡可能有兩張
  return need.map((t) => { const i = pub.cards.findIndex((c, k) => c === t && !used.has(k)); used.add(i); return i; });
}
export const wrongAnswer = (x, pub) => { const a = rightAnswer(x, pub); if (Number.isInteger(a)) return (a + 1) % pub.options.length; if (x.type === "fill") return ["much", ...a.slice(1)]; return [a[1], a[0], ...a.slice(2)]; };
/** 最小的合法檔案 */
export const PNG = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.alloc(200, 1)]);
export const MP3 = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(200, 2)]);
