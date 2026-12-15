// 出題編輯器：左邊填內容，右邊馬上看到學生會看到的樣子；試答正確才能發布
import { h } from "../dom.js";
import { SPEAK_PASS, TYPES, CATS, DRAGS, isLetters, mixLetters, BOOKS, unitsOf, toPublic, grade, problems, parseBlanks, splitTiles, answerText } from "@shared/qtypes.js";
import { typeIcon } from "./icons.js";
import { answerView, hintOf } from "../../student/answer/answer.js";

const PROMPT = { choice: "Look and choose.", listen: "Listen and choose.", drag: "Look and fill in the blanks.", fill: "Look and write.", spell: "Look and spell.", speak: "Read it aloud." };
const DRAG_PROMPT = { blank: PROMPT.drag, order: "Look and make the sentence.", match: "Match the words and the pictures.", label: "Look and label the picture." };
const SPELLS = { letters: "Spell the word（一張卡一個字母）", tiles: "音節卡（一張卡幾個字母）" }, SPELL_PROMPT = { letters: "Listen, look, and spell the word.", tiles: PROMPT.spell };
const promptOf = (type, mode) => (type === "drag" ? DRAG_PROMPT[mode] : type === "spell" ? SPELL_PROMPT[mode] ?? PROMPT.spell : PROMPT[type]);
const modeFor = (type, mode) => (type === "spell" ? (SPELLS[mode] ? mode : "letters") : type === "drag" ? (DRAGS[mode] ? mode : "blank") : mode);
const GUESS = { choice: "pattern", listen: "word", drag: "pattern", fill: "pattern", spell: "word", speak: "story" }; // 程式先猜的學習內容，老師可以改
const four = () => Array.from({ length: 4 }, () => ({ text: "" }));
export const newQuestion = (type, at = {}) => ({ type, cat: GUESS[type], mode: modeFor(type, "blank"), prompt: promptOf(type, modeFor(type, "blank")), passage: "", options: four(), answer: -1, text: "", extra: [], order: "", pairs: four(), word: "", tiles: [], sentence: "",
  image: null, audio: null, fullEn: "", fullZh: "", explainZh: "", tipZh: "", source: "", status: "draft", tried: false, ...at });
const words = (v) => v.split("/").map((s) => s.trim()).filter(Boolean);
const ACCEPT = { image: "image/png,image/jpeg,image/webp", audio: "audio/mpeg,audio/wav,audio/mp4,audio/ogg" };

/** editor({q, api:{upload(file)→{url}, speak({text,voice})→{url}, judge(錄音, 句子)→{score,heard}, save(q)→成功嗎, publish(q), rec}, onClose})；失敗時回傳 undefined */
export function editor({ q, api, onClose }) {
  const sig = () => JSON.stringify({ ...q, tried: 0, id: 0 });
  let view = null, timer = 0, saved = sig(), tiles = null, found = "", asked = 0;
  const formBox = h("div.ed-form"), stage = h("div.ed-stage"), need = h("div.ed-need", { "aria-live": "polite" }), footBox = h("footer.ed-foot");
  const set = (patch, redraw = false) => { Object.assign(q, patch); q.tried = false; clearTimeout(timer); timer = setTimeout(preview, 250); if (redraw) form(); foot(); };
  const label = (t, ctl, small) => h("label.f", {}, h("b", {}, t), ctl, small && h("small", {}, small));
  const text = (key, ph, o = {}) => h(o.rows ? "textarea.field" : "input.field", { value: q[key] ?? "", "data-k": key, placeholder: ph, rows: o.rows, lang: o.lang ?? "en", spellcheck: false, oninput: (e) => { set({ [key]: e.target.value }); o.then?.(e.target.value); } });
  const seg = (name, list, now, then) => h("div.seg", { role: "radiogroup", "aria-label": name }, list.map(([k, t]) => h("button", { type: "button", role: "radio", "aria-checked": String(now === k), onclick: () => then(k) }, t)));
  const box = (title, em, ...kids) => h("fieldset.box", {}, h("legend", {}, title, em), kids);

  /* ---------- 圖片、音檔 ---------- */
  function drop(value, then, small = false) {
    const take = async (file) => { if (!file) return then(null); el.classList.add("busy"); const r = await api.upload(file); el.classList.remove("busy"); if (r) then(r); };
    const input = h("input", { type: "file", accept: ACCEPT.image, hidden: true, onchange: () => input.files[0] && take(input.files[0]) });
    const el = h(`div.drop${small ? ".sm" : ""}${value ? ".has" : ""}`, { ondragover: (e) => { e.preventDefault(); el.classList.add("over"); }, ondragleave: () => el.classList.remove("over"),
      ondrop: (e) => { e.preventDefault(); el.classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) take(f); } },
    value ? [h("img", { src: value.url, alt: value.alt ?? "" }), h("div.d-act", {}, h("button.btn.small", { type: "button", onclick: () => input.click() }, "換圖"), h("button.btn.small", { type: "button", onclick: () => take(null) }, "拿掉"))]
      : h("button.d-add", { type: "button", onclick: () => input.click() }, h("b", {}, small ? "＋圖" : "＋ 加圖片"), !small && h("small", {}, "按這裡選檔案、把圖拖進來，或直接 Ctrl＋V 貼上。會自動縮小，最大 10 MB")), input);
    return el;
  }
  function audioBox() {
    const a = q.audio, s = { how: a?.how ?? "tts", text: a?.text ?? (q.type === "speak" ? q.sentence : ""), voice: a?.voice ?? "Leda" }, body = h("div.a-body");
    const paint = () => {
      const go = h("button.btn.primary", { type: "button", onclick: async () => { go.disabled = true; go.textContent = "產生中…"; const r = await api.speak(s); if (r) set({ audio: { ...s, ...r } }, true); else paint(); } }, a?.url && a.how === "tts" ? "重新產生" : "產生語音");
      const file = h("input", { type: "file", accept: ACCEPT.audio, onchange: async () => { const f = file.files[0]; if (!f) return; file.disabled = true; const r = await api.upload(f); if (r) set({ audio: { how: "file", text: s.text, ...r } }, true); else paint(); } });
      body.replaceChildren(seg("音檔來源", [["tts", "打字自動產生"], ["file", "上傳音檔"]], s.how, (k) => { s.how = k; paint(); }), ...(s.how === "tts"
        ? [h("textarea.field", { rows: 2, lang: "en", value: s.text, placeholder: "How many elephants are there?", "aria-label": "要唸的英文", oninput: (e) => { s.text = e.target.value; } }),
          h("div.row-l", {}, seg("聲音", [["Leda", "女孩"], ["Puck", "男孩"]], s.voice, (k) => { s.voice = k; paint(); }), go, h("small", {}, "速度 0.8 倍、念兩遍"))]
        : [file, h("small", {}, "MP3、WAV、M4A、OGG，最長 60 秒、最大 10 MB")]));
    };
    paint();
    return box(q.type === "speak" ? "標準唸法" : "音檔", q.type === "listen" || isLetters(q) ? h("em.must", {}, "必填") : h("em", {}, q.type === "speak" ? "可以不加；學生答完才聽得到" : "可以不加"), body,
      a?.url && h("div.a-now", {}, h("span.ok", {}, "✔ 已經有音檔"), h("audio", { src: a.url, controls: true }), h("button.btn.small", { type: "button", onclick: () => set({ audio: null }, true) }, "拿掉")));
  }

  /* ---------- 各題型的答案區 ---------- */
  const extraField = (tip) => label("多餘的字卡", h("input.field", { lang: "en", value: (q.extra ?? []).join(" / "), placeholder: "is / much", oninput: (e) => set({ extra: words(e.target.value) }) }), tip);
  function gapText(ph) {
    const n = h("span.muted"), count = () => { const k = parseBlanks(ta.value).answers.length; n.textContent = k ? `現在有 ${k} 個空格` : "還沒有空格"; };
    const ta = h("textarea.field", { rows: 3, lang: "en", value: q.text ?? "", spellcheck: false, placeholder: ph, oninput: (e) => { set({ text: e.target.value }); count(); } });
    const wrap = () => { const { selectionStart: a, selectionEnd: b, value: v } = ta, pick = v.slice(a, b), t = pick.trim(); ta.focus(); if (!t) return; const s = a + pick.indexOf(t); ta.value = `${v.slice(0, s)}[${t}]${v.slice(s + t.length)}`; ta.dispatchEvent(new Event("input")); };
    count();
    return [label("句子（一行一句）", ta), h("div.row-l", {}, h("button.btn.small", { type: "button", onmousedown: (e) => e.preventDefault(), onclick: wrap }, "把選取的字變成空格"), n, h("small", {}, "兩種寫法都對，用 / 分開，例如 [do not/don't]"))];
  }
  function options() {
    const del = (i) => { q.options.splice(i, 1); set({ answer: q.answer === i ? -1 : q.answer > i ? q.answer - 1 : q.answer }, true); };
    const row = (o, i) => { const on = q.answer === i; return h(`div.op${on ? ".right" : ""}`, {},
      h("label.pickme", {}, h("input", { type: "radio", name: "ans", checked: on, onchange: () => set({ answer: i }, true) }), h("span", {}, on ? "正確答案" : "設為答案")),
      h("input.field", { value: o.text ?? "", lang: "en", "aria-label": `選項 ${i + 1}`, placeholder: o.image ? "可以不寫字" : `選項 ${i + 1}`, oninput: (e) => { o.text = e.target.value; set({}); } }),
      drop(o.image, (r) => { o.image = r; set({}, true); }, true),
      on ? h("span.why-in.muted", {}, "這個選項不用寫原因") : h("input.field.why-in", { value: o.why ?? "", "aria-label": `選項 ${i + 1} 為什麼不對`, placeholder: "為什麼不對？", oninput: (e) => { o.why = e.target.value; set({}); } }),
      q.options.length > 2 && h("button.x", { type: "button", "aria-label": `刪除選項 ${i + 1}`, onclick: () => del(i) }, "×")); };
    return box("選項", h("em", {}, "學生看到的順序會自動打亂"), q.options.map(row), q.options.length < 4 && h("div", {}, h("button.btn.small", { type: "button", onclick: () => { q.options.push({ text: "" }); set({}, true); } }, "＋ 加選項")));
  }
  function pairs() {
    return [h("div.pairs-ed", {}, q.pairs.map((p, i) => h("div.pair", {}, drop(p.image, (r) => { p.image = r; set({}, true); }, true),
      h("input.field", { value: p.text, lang: "en", placeholder: `單字 ${i + 1}`, oninput: (e) => { p.text = e.target.value; set({}); } }),
      q.pairs.length > 2 && h("button.x", { type: "button", "aria-label": `刪除第 ${i + 1} 組`, onclick: () => { q.pairs.splice(i, 1); set({}, true); } }, "×")))),
    q.pairs.length < 4 && h("div", {}, h("button.btn.small", { type: "button", onclick: () => { q.pairs.push({ text: "" }); set({}, true); } }, "＋ 加一組")), extraField("可以不加；用 / 分開")];
  }
  const ANSWER = {
    choice: options, listen: options,
    fill: () => box("句子和答案", h("em", {}, "用 [ ] 框起來的字會變成空格"), gapText("How [many] koalas [are] there?"), h("p.hintbox", {}, "大小寫、前後空白和句尾標點不同，都算對。")),
    spell: () => box("要拼的單字", null, seg("拼字種類", Object.entries(SPELLS), isLetters(q) ? "letters" : "tiles", (k) => set({ mode: k, prompt: q.prompt === promptOf("spell", q.mode) ? SPELL_PROMPT[k] : q.prompt, ...(k === "letters" ? { extra: mixLetters(q.word) } : { tiles: splitTiles(q.word) }) }, true)),
      isLetters(q) ? [h("div.two", {}, label("單字或片語", text("word", "elephant", { then: (v) => { set({ extra: mixLetters(v) }); tiles.value = q.extra.join(" / "); look(v); } }), h("span.ok", { id: "voc-got" }, found)), label("多餘的字母（0～4 個）", tiles, "自動配容易搞混的字母，可以自己改，用 / 分開；不要就清空"))] : h("div.two", {}, label("單字", text("word", "elephant", { then: (v) => { set({ tiles: splitTiles(v) }); tiles.value = q.tiles.join(" / "); } })), label("字母卡", tiles, "自動拆好了，可以自己改，用 / 分開"))),
    speak: () => box("要唸的句子", null, label("學生看著唸", text("sentence", "There are three horses.")), h("p.hintbox", {}, "AI 評分 85 分通過，答對扣 50 點體力。每位學生每天最多 20 次。")),
    drag: () => box("拖放", null, seg("拖放種類", Object.entries(DRAGS).filter(([k]) => k !== "label" || q.mode === "label"), q.mode, (k) => set({ mode: k, prompt: q.prompt === DRAG_PROMPT[q.mode] ? DRAG_PROMPT[k] : q.prompt }, true)),
      q.mode === "blank" ? [gapText("A: How [many] elephants [are] there?\nB: There are two [elephants]."), extraField("誘答，用 / 分開，建議 2 張")] : q.mode === "order" ? label("把句子切成字卡", text("order", "How many / lions / are / there?"), "用 / 分開，照正確的順序寫") : q.mode === "label" ? h("p.hintbox", {}, `圖上 ${q.labels?.length ?? 0} 個空格：${(q.labels ?? []).map((l) => l.text).join("、")}。空格位置要在下一版的標籤題編輯器裡改。`) : pairs()),
  };

  // 一鍵出題：打好單字，單字網站有的話就自動帶入圖片、發音、中文
  async function look(v) {
    const w = v.trim(), me = ++asked; if (!api.vocab || w.length < 2) return; const r = await api.vocab(w); if (me !== asked || q.word.trim() !== w) return;
    found = r ? "✔ 自動帶入單字網站的圖片、發音和中文" : ""; const s = formBox.querySelector("#voc-got"); if (s) s.textContent = found;
    if (r) { set({ image: r.image, audio: r.audio, fullEn: w, fullZh: r.zh }, true); const i = formBox.querySelector('[data-k="word"]'); i?.focus(); i?.setSelectionRange(99, 99); }
  }
  function form() {
    const y = formBox.scrollTop;
    tiles = h("input.field", { value: ((isLetters(q) ? q.extra : q.tiles) ?? []).join(" / "), lang: "en", placeholder: isLetters(q) ? "a / u / c / i" : "el / e / ph / an / t", oninput: (e) => set({ [isLetters(q) ? "extra" : "tiles"]: words(e.target.value) }) });
    const sel = (key, list, ph) => h("select.field", { onchange: (e) => set(key === "book" ? { book: e.target.value, unit: unitsOf(e.target.value).some(([u]) => u === q.unit) ? q.unit : unitsOf(e.target.value).length === 1 ? "ALL" : "" } : { [key]: e.target.value }, key === "book") }, h("option", { value: "", disabled: true, selected: !q[key] }, ph), list.map(([v, t]) => h("option", { value: v, selected: q[key] === v }, t)));
    const change = (k) => { const m = modeFor(k, q.mode); if (q.type !== k) set({ type: k, mode: m, cat: !q.cat || q.cat === GUESS[q.type] ? GUESS[k] : q.cat, prompt: q.prompt === promptOf(q.type, q.mode) ? promptOf(k, m) : q.prompt }, true); };
    const parts = [
      h("div.types", { role: "radiogroup", "aria-label": "題型" }, Object.entries(TYPES).map(([k, t]) => h("button.type", { type: "button", role: "radio", "aria-checked": String(q.type === k), title: t.hint, onclick: () => change(k) }, typeIcon(k), t.zh))),
      h("div.two", {}, label("冊次", sel("book", BOOKS, "選冊次")), label("單元", sel("unit", unitsOf(q.book), "選單元"))),
      h("div.f", {}, h("b", {}, "學習內容"), h("div.chips", { role: "radiogroup", "aria-label": "學習內容" }, Object.entries(CATS).map(([k, t]) => h("button.chip", { type: "button", role: "radio", "aria-checked": String(q.cat === k), "aria-pressed": String(q.cat === k), title: t.hint, onclick: () => set({ cat: k }, true) }, t.zh)))),
      label("題目說明", text("prompt", "Look and choose.")),
      ["choice", "listen"].includes(q.type) && h("details.more-f", { open: !!q.passage }, h("summary", {}, "加一段短文或對話（閱讀題用）"), text("passage", "", { rows: 4 })),
      h("div.f", {}, h("b", {}, "題目圖片"), drop(q.image, (r) => set({ image: r }, true))),
      ANSWER[q.type](), audioBox(),
      box("解說", h("em", {}, "學生答完會看到"), label("完整的正確句子", text("fullEn", "There are two elephants.")), label("中文意思", text("fullZh", "有兩隻大象。", { lang: "zh-Hant" })), label("為什麼（中文）", text("explainZh", "兩隻是複數，所以用 There are。", { rows: 2, lang: "zh-Hant" })), label("小訣竅", text("tipZh", "可以不寫", { lang: "zh-Hant" }))),
      label("題目來源（只有老師看得到）", text("source", "例如：HWG5 習作 p.32 改寫", { lang: "zh-Hant" })),
    ];
    formBox.replaceChildren(...parts.filter(Boolean)); formBox.scrollTop = y;
  }

  /* ---------- 右邊：學生畫面、試答 ---------- */
  function frame(pub, trial) {
    view?.stop(); const body = h("div.q-body"), send = h("button.btn.primary.big", { type: "button", disabled: true }, "送出答案"); let v = null;
    v = answerView(pub, { onChange: () => { if (v) send.disabled = !trial || !v.ready(); }, onEnter: () => send.click(), rec: api.rec, autoplay: trial }); view = v;
    body.append(...[pub.passage && h("div.passage", { lang: "en" }, pub.passage), h("p.prompt", { lang: "en" }, pub.prompt), ...v.top, v.el].filter(Boolean));
    const el = h("section.panel.question", { "data-fit": "0" }, h("header.q-head", {}, h("span.mode.claim", {}, trial ? "試答" : "學生看到的畫面"), h("span.lv", {}, TYPES[pub.type].zh), h("span.muted", {}, `答對扣 ${TYPES[pub.type].hit} 點體力、${TYPES[pub.type].stars} 顆星星`)), body, h("footer.q-foot", {}, h("span.tip.muted", {}, hintOf(pub)), send));
    return { el, send, body, fit() { for (let i = 0; i <= 4; i++) { el.dataset.fit = String(i); if (body.scrollHeight <= body.clientHeight + 1) break; } scale(); } };
  }
  // 預覽用學生電腦 1366×768 的真實大小排版，再等比例縮小，所以和學生看到的一樣
  function scale() { const p = stage.firstElementChild; if (!p) return; const k = Math.min(stage.clientWidth / 737, stage.clientHeight / 768, 1.25); p.style.transform = `translateX(${(stage.clientWidth - 737 * k) / 2}px) scale(${k})`; }
  function preview() {
    if (!stage.isConnected) return;
    const list = problems(q).filter((p) => !/解說|中文意思|冊次/.test(p)); let f = null;
    try { f = frame(toPublic(q, () => 0.42).pub, false); } catch (e) { console.warn("preview", e); }
    if (f) { stage.replaceChildren(f.el); view.lock(true); f.fit(); }
    need.hidden = !list.length; need.replaceChildren(h("b", {}, "還差："), list.join("、"));
  }
  function tryIt() {
    clearTimeout(timer); // 剛打完字就按試答：不要讓晚到的預覽蓋掉試答畫面
    const { pub, order } = toPublic(q), f = frame(pub, true), v = view; stage.replaceChildren(f.el); f.el.classList.add("trial"); need.hidden = true; f.fit(); f.el.tabIndex = -1; f.el.focus({ preventScroll: true }); v.focus();
    f.el.addEventListener("keydown", (e) => { // 和學生一樣：數字鍵、打字、空白鍵、Enter 都能用
      if (e.ctrlKey || e.altKey || e.metaKey || !f.send.isConnected) return;
      if (e.key === "Enter") { if (!e.repeat && !f.send.disabled && !(e.target.tagName === "BUTTON" && !e.target.matches(".opt, .card-tile"))) { e.preventDefault(); f.send.click(); } } else if (v.key(e)) e.preventDefault();
    });
    f.send.addEventListener("click", async () => {
      let r; v.lock(true); f.send.disabled = true;
      if (q.type === "speak") { f.send.textContent = "AI 正在聽…"; const j = await api.judge(v.value(), q.sentence); if (!j) { f.send.textContent = "送出答案"; f.send.disabled = false; return v.lock(false); } r = { ok: j.score >= SPEAK_PASS, parts: [], say: `AI 給 ${j.score} 分，${SPEAK_PASS} 分通過。聽到的是：${j.heard || "（沒有聲音）"}` }; }
      else r = grade(q, order, v.value()); v.mark?.(r.parts); q.tried = r.ok;
      f.body.prepend(h(`div.result.${r.ok ? "good" : "bad"}`, { role: "status" }, h("p.r-title", {}, h("b", {}, r.ok ? "試答正確，可以發布了！" : "這樣答不對"), (r.say || !r.ok) && h("span", {}, r.say ?? `正確答案是：${answerText(q)}`))));
      f.fit(); f.send.replaceWith(h("button.btn.big", { type: "button", onclick: tryIt }, "再試一次")); foot();
    });
  }
  function foot() {
    const list = problems(q), dirty = sig() !== saved;
    const say = list.length ? h("span.muted", {}, `還差：${list.slice(0, 3).join("、")}${list.length > 3 ? ` 等 ${list.length} 項` : ""}`) : q.tried ? h("span.ok", {}, "✔ 試答正確") : h("span.muted", {}, "都填好了，請先試答一次");
    footBox.replaceChildren(h("button.btn", { type: "button", onclick: onClose }, "回題庫"), h("span.ed-state", {}, h(`span.tag.${q.status === "live" ? "good" : "wait"}`, {}, { live: "已發布", draft: "草稿", off: "停用" }[q.status]), say),
      h("button.btn", { type: "button", disabled: !dirty, onclick: async (e) => { e.currentTarget.disabled = true; const now = sig(); if (await api.save(q)) saved = now; foot(); } }, dirty ? (q.status === "live" ? "先存起來" : "存草稿") : "已存檔"),
      h("button.btn", { type: "button", disabled: list.length > 0, onclick: tryIt }, "試答"),
      h("button.btn.primary", { type: "button", disabled: !q.tried || list.length > 0 || (q.status === "live" && !dirty && !q.changed), title: q.tried ? "" : "試答正確後才能發布", onclick: async (e) => { const b = e.currentTarget; b.disabled = true; await api.publish(q); b.disabled = false; } }, q.status !== "live" ? "發布給學生" : dirty || q.changed ? "發布修改" : "已發布"));
  }
  form(); foot(); requestAnimationFrame(preview); new ResizeObserver(scale).observe(stage);
  const el = h("div.editor", {}, h("div.ed-cols", {}, formBox, h("aside.ed-side", {}, stage, need)), footBox);
  el.addEventListener("paste", async (e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/")); if (f) { e.preventDefault(); const r = await api.upload(f); if (r) set({ image: r }, true); } });
  return { el, tryIt, dirty: () => sig() !== saved, stop: () => view?.stop() };
}
