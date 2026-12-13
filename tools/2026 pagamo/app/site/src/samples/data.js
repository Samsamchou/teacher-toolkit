// 樣張用的示範題（HWG5 Unit 4），正式題目之後另外出
const S = "/samples-media/", m = (f, alt) => ({ url: `${S}${f}.jpg`, alt });
const base = { book: "HWG5", unit: "U4", status: "live", tried: true, passage: "", extra: [], options: [], answer: -1, text: "", order: "", pairs: [], word: "", tiles: [], sentence: "", audio: null, image: null, tipZh: "" };
export const Q = {
  choice: { ...base, type: "choice", prompt: "How many lions are there?", image: m("h5u4-12", "動物園裡有六隻獅子"),
    options: [{ text: "There are six lions." }, { text: "There is six lions.", why: "六隻是複數，要用 are。" }, { text: "There are six lion.", why: "兩隻以上，lion 後面要加 s。" }, { text: "They are six lions.", why: "說「有」幾隻要用 There are。" }], answer: 0,
    fullEn: "There are six lions.", fullZh: "有六隻獅子。", explainZh: "六隻是複數，所以用 There are，lion 要加 s。", source: "單元圖 Infographic 12，依原則新編", answered: 46, right: 35 },
  listen: { ...base, type: "listen", prompt: "Listen and choose the right picture.", audio: { how: "tts", voice: "Leda", text: "How many lions are there? There's one lion.", url: `${S}lion.mp3` },
    options: [{ text: "", image: m("lion", "一隻獅子") }, { text: "", image: m("lions", "三隻獅子"), why: "這裡有三隻。" }, { text: "", image: m("tiger", "一隻老虎"), why: "這是 tiger。" }, { text: "", image: m("elephant", "一隻大象"), why: "這是 elephant。" }], answer: 0,
    fullEn: "There's one lion.", fullZh: "有一隻獅子。", explainZh: "聽到 one lion，所以選一隻獅子的圖。", source: "依原則新編", answered: 31, right: 27 },
  blank: { ...base, type: "drag", mode: "blank", prompt: "Look and drag the words.", image: m("h5u4-02", "水池邊有兩隻大象"), text: "A: How many elephants [are] there?\nB: There [are] two [elephants].", extra: ["is", "elephant"],
    fullEn: "How many elephants are there? There are two elephants.", fullZh: "有幾隻大象？有兩隻大象。", explainZh: "兩隻是複數，用 are，elephant 要加 s。", source: "單元圖 Infographic 02 改寫", answered: 22, right: 13 },
  order: { ...base, type: "drag", mode: "order", prompt: "What does the girl ask? Make the sentence.", image: m("h5u4-10", "草原上有三匹馬"), order: "How many / horses / are / there?",
    fullEn: "How many horses are there?", fullZh: "有幾匹馬？", explainZh: "問數量用 How many，後面接複數的動物。", source: "單元圖 Infographic 10 改寫", status: "draft", tried: false },
  match: { ...base, type: "drag", mode: "match", prompt: "Match the words and the pictures.", pairs: [{ image: m("zebras", "三隻斑馬"), text: "zebras" }, { image: m("turtle", "一隻烏龜"), text: "turtle" }, { image: m("koala", "一隻無尾熊"), text: "koala" }, { image: m("monkeys", "三隻猴子"), text: "monkeys" }],
    fullEn: "zebras, turtle, koala, monkeys", fullZh: "斑馬、烏龜、無尾熊、猴子", explainZh: "兩隻以上的動物，單字後面要加 s。", source: "依原則新編", answered: 12, right: 10 },
  fill: { ...base, type: "fill", prompt: "Look at the picture and write.", image: m("h5u4-14", "竹林裡有一隻貓熊"), text: "A: How many [pandas] are there?\nB: There [is] one [panda].",
    fullEn: "How many pandas are there? There is one panda.", fullZh: "有幾隻貓熊？有一隻貓熊。", explainZh: "問數量用複數 pandas；只有一隻，所以回答 There is one panda。", source: "單元圖 Infographic 14 改寫", status: "draft", tried: false },
  spell: { ...base, type: "spell", prompt: "Look and spell the word.", image: m("elephant", "一隻大象"), word: "elephant", tiles: ["el", "e", "ph", "an", "t"], fullEn: "elephant", fullZh: "大象", explainZh: "ph 唸 /f/。", source: "核心單字", answered: 18, right: 11 },
  letters: { ...base, type: "spell", mode: "letters", cat: "word", prompt: "Listen, look, and spell the word.", image: m("u4/koala", "無尾熊"), audio: { how: "file", text: "koala", url: `${S}u4/koala.mp3` }, word: "koala", extra: ["c", "u", "r", "e"], fullEn: "koala", fullZh: "無尾熊", explainZh: "koala 開頭的 k 音寫 k，不是 c；中間是 oa，最後是 la。", source: "HWG5 課本 p. 58 A" },
  phrase: { ...base, book: "HWG7", unit: "U3", type: "spell", mode: "letters", cat: "word", prompt: "Listen, look, and spell the word.", image: m("u4/watch-tv", "看電視"), audio: { how: "file", text: "watch TV", url: `${S}u4/watch-tv.mp3` }, word: "watch TV", extra: ["d", "j", "Q", "V"], fullEn: "watch TV", fullZh: "看電視", explainZh: "TV 兩個字母都要大寫。", source: "老師的截圖" },
  speak: { ...base, type: "speak", prompt: "Read it aloud.", sentence: "How many koalas are there?", image: m("koalas", "三隻無尾熊"), fullEn: "How many koalas are there?", fullZh: "有幾隻無尾熊？", explainZh: "koalas 的 s 唸 /z/。", source: "核心句型", status: "off" },
};
Object.entries(Q).forEach(([k, q]) => { q.id = k; });
export const COUNTS = { "HWG5-U3": 37, "HWG5-U4": 35, "HWG7-U3": 36, "HWG7-U4": 35, "HWG5-SU": 5, "HWG5-U1": 5, "HWG5-U2": 5, "HWG7-U1": 5, "HWG7-U2": 5 };
// 樣張用的假麥克風：不會真的錄音
let t0 = 0;
export const fakeRec = { async start() { t0 = performance.now(); }, level: () => 0.55 + 0.4 * Math.sin((performance.now() - t0) / 170), async stop() { return { url: `${S}koala.mp3` }; }, cancel() {} };
