// 6 種題型的作答區：answerView(題目, 選項) → 可以放進出題面板、老師編輯器預覽、試答
import { h } from "../ui.js";
import { SPEAK_SECONDS } from "@shared/qtypes.js";
import { makeCards } from "./cards.js";

import { TOUCH } from "../../common/device.js";
const HINT = { choice: "按鍵盤 1–4 選答案，Enter 送出", listen: "空白鍵再聽一次，按 1–4 選答案", fill: "用鍵盤打字，Tab 換下一格", spell: "點字母卡、拖過去，或直接用鍵盤打字", letters: "聽單字，照順序點字母；點錯再點一下就收回", speak: "按「開始錄音」，大聲唸出句子",
  blank: "把字卡拖到空格，也可以點一下字卡", order: "點字卡排成句子，排錯再點一下就收回", match: "把單字拖到圖片旁邊的格子", label: "把字卡拖到圖上的空格，也可以點一下字卡" };
const HINT_TOUCH = { label: "點字卡放進圖上的空格，或把它拖過去", choice: "點一個答案，再按「送出答案」", listen: "點播放鍵可以再聽一次，再點一個答案", fill: "點格子打字，打完按「送出答案」", spell: "點字母卡，或把它拖到格子裡" };
export const hintOf = (q) => (TOUCH && HINT_TOUCH[q.type === "drag" || q.mode === "letters" ? q.mode : q.type]) || HINT[q.type === "drag" || q.mode === "letters" ? q.mode : q.type];

/** 圖片：點一下放大看 */
export function picture(img, cls = "q-pic") {
  const big = () => {
    const d = h("dialog.zoom", { "aria-label": "放大的圖片", onclick: () => d.close() }, h("img", { src: img.url, alt: img.alt ?? "" }), h("button.btn", { type: "button" }, "關閉"));
    d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal();
  };
  return h(`button.${cls}`, { type: "button", tabIndex: -1, "aria-label": `放大圖片：${img.alt ?? "題目圖片"}`, onclick: big }, h("img", { src: img.url, alt: img.alt ?? "", draggable: false }), h("span.zoom-tip", { "aria-hidden": "true" }, "點一下放大"));
}

/** 聽力播放鈕 */
export function player(url, { big = true, label = "播放" } = {}) {
  const a = new Audio(url), bar = h("i"), text = h("b", {}, label); a.preload = "auto"; let n = 0;
  const btn = h(`button.play${big ? ".large" : ""}`, { type: "button", "aria-label": label, onclick: () => toggle() }, h("span.disc", { "aria-hidden": "true" }), h("span.p-text", {}, text, h("span.track", { "aria-hidden": "true" }, bar)));
  const paint = () => { btn.classList.toggle("on", !a.paused); text.textContent = !a.paused ? "播放中…" : n ? "再聽一次" : label; };
  a.addEventListener("timeupdate", () => { bar.style.width = `${a.duration ? (a.currentTime / a.duration) * 100 : 0}%`; });
  for (const e of ["play", "pause", "ended"]) a.addEventListener(e, () => { if (e === "ended") { n++; bar.style.width = "0"; } paint(); });
  a.addEventListener("error", () => { text.textContent = "音檔讀不到，請再按一次"; });
  function toggle() { if (!a.paused) { a.pause(); a.currentTime = 0; return; } a.currentTime = 0; a.play().catch(() => {}); }
  return { el: btn, toggle, play: () => a.play().catch(() => {}), stop: () => a.pause() };
}

/**
 * q＝toPublic().pub；onChange()＝作答有變動；onEnter()＝在輸入框按 Enter；sound(名稱)
 * 回傳 { top, el, ready(), value(), key(事件) → 有沒有用到, lock(開關), focus(), stop() }
 */
export function answerView(q, { onChange = () => {}, onEnter = () => {}, sound = () => {}, rec = null, onGiveUp = null, autoplay = true } = {}) {
  const aud = q.audio ? player(q.audio.url, { label: "播放音檔" }) : null;
  const top = [aud?.el, q.image && q.mode !== "label" && picture(q.image)].filter(Boolean); // 標籤題的圖在作答區裡（空格疊在圖上）
  const base = { top, stop: () => aud?.stop(), focus() {}, lock() {}, key: () => false };
  const replay = (e) => { if (aud && e.code === "Space" && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { aud.toggle(); return true; } return false; };

  if (q.type === "choice" || q.type === "listen") {
    q = { ...q, options: q.options.map((o) => (typeof o === "string" ? { text: o } : o)) };
    let pick = -1, off = false; const gone = new Set(), pics = q.options.some((o) => o.image);
    const opts = q.options.map((o, i) => h(`button.opt${o.image ? ".pic" : ""}`, { type: "button", role: "radio", "aria-checked": "false", lang: "en", "aria-label": o.text || o.image?.alt || `圖片 ${i + 1}`, onclick: () => choose(i) },
      h("kbd", {}, String(i + 1)), o.image && h("img", { src: o.image.url, alt: "", draggable: false }), o.text && h("span", {}, o.text)));
    const choose = (i) => { if (off || !opts[i] || gone.has(i)) return; if (pick !== i) sound("tick"); pick = i; opts.forEach((o, k) => o.setAttribute("aria-checked", String(k === i))); onChange(); };
    const el = h(`div.opts${pics ? ".pics" : q.image ? ".two" : ""}`, { role: "radiogroup", "data-n": opts.length }, opts);
    return { ...base, el, opts, ready: () => pick >= 0, value: () => pick, lock: (v) => { off = v; opts.forEach((o, i) => { o.disabled = v || gone.has(i); }); },
      drop(i) { gone.add(i); opts[i].classList.add("gone"); opts[i].disabled = true; if (pick === i) { pick = -1; opts[i].setAttribute("aria-checked", "false"); onChange(); } },
      key(e) {
        const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1]; if (n && opts[n - 1]) { choose(n - 1); if (!gone.has(n - 1)) opts[n - 1].focus({ preventScroll: true }); return true; }
        if (/^Arrow(Up|Down|Left|Right)$/.test(e.key)) { const d = /Up|Left/.test(e.key) ? opts.length - 1 : 1; let i = pick < 0 ? 0 : (pick + d) % opts.length; while (gone.has(i)) i = (i + d) % opts.length; choose(i); opts[i].focus({ preventScroll: true }); return true; }
        return replay(e);
      } };
  }

  if (q.type === "fill") {
    // 每一格：單字和片語是一格一個字母（watch TV → □□□□□ □□），句子才用一個長輸入框
    const blanks = [], cells = [], many = q.lines.flat().filter((y) => y.blank != null).length > 1;
    const enter = (e) => { if (e.key !== "Enter" || e.isComposing) return false; e.preventDefault(); e.stopPropagation(); const next = blanks.find((b) => !b.full()); next ? next.focus() : onEnter(); return true; };
    const go = (i) => { const c = cells[Math.max(0, Math.min(cells.length - 1, i))]; c?.focus({ preventScroll: true }); c?.select?.(); };
    function letterBlank(x) {
      const words = x.size.map((n, w) => Array.from({ length: n }, (_, k) => {
        const c = h("input.lb", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: false, maxlength: "2", lang: "en", "aria-label": `第 ${x.blank + 1} 格，第 ${w + 1} 個字的第 ${k + 1} 個字母`,
          oninput: () => { const v = [...c.value].filter((ch) => /[A-Za-z]/.test(ch)).pop() ?? ""; c.value = v; onChange(); if (v) go(cells.indexOf(c) + 1); },
          onkeydown: (e) => {
            if (enter(e)) return;
            const i = cells.indexOf(c);
            if (e.key === "Backspace" && !c.value) { e.preventDefault(); const p = cells[i - 1]; if (p) { p.value = ""; go(i - 1); onChange(); } }
            else if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); } else if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
            else if (e.key === " ") { e.preventDefault(); if (c.dataset.first && !c.value) return; const nx = cells.findIndex((d, j) => j > i && d.dataset.first); if (nx >= 0) go(nx); } // 空白鍵＝跳到下一個字（已經在字的開頭就不動）
          },
          onpaste: (e) => { e.preventDefault(); const t = [...(e.clipboardData?.getData("text") ?? "")].filter((ch) => /[A-Za-z]/.test(ch)); let i = cells.indexOf(c); for (const ch of t) { if (!cells[i]) break; cells[i++].value = ch; } go(i); onChange(); } });
        if (k === 0) c.dataset.first = "1";
        cells.push(c); return c;
      }));
      const all = words.flat(), get = () => (all.every((c) => !c.value) ? "" : words.map((w) => w.map((c) => c.value || "_").join("")).join(" "));
      blanks.push({ get, full: () => all.every((c) => c.value), set: (v) => { const t = [...String(v ?? "").replace(/ /g, "")]; all.forEach((c, i) => { c.value = /[A-Za-z]/.test(t[i] ?? "") ? t[i] : ""; }); },
        lock: (v) => all.forEach((c) => { c.disabled = v; }), mark: (ok) => all.forEach((c) => c.classList.add(ok ? "right" : "wrong")), focus: () => all.find((c) => !c.value)?.focus() ?? all[0].focus() });
      return h("span.gapbox.letters-gap", { "aria-label": `第 ${x.blank + 1} 格，${x.size.length > 1 ? `${x.size.length} 個字` : `${x.size[0]} 個字母`}` }, many && h("small", {}, `(${x.blank + 1})`), words.map((w) => h("span.lw", {}, w)));
    }
    const el = h("div.lines", {}, q.lines.map((line) => h("p.line", { lang: "en" }, line.map((x) => {
      if (typeof x === "string") return x;
      if (Array.isArray(x.size) && x.size.length) return letterBlank(x);
      const i = h("input.gap", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: false, maxlength: "40", "aria-label": `第 ${x.blank + 1} 格`, lang: "en",
        oninput: () => { i.style.width = `${Math.max(5, [...i.value].reduce((n, c) => n + (/[A-Zmw]/.test(c) ? 1.45 : 1), 1.5))}ch`; onChange(); }, onkeydown: enter });
      cells.push(i);
      blanks.push({ get: () => i.value.trim(), full: () => !!i.value.trim(), set: (v) => { i.value = v ?? ""; i.dispatchEvent(new Event("input")); }, lock: (v) => { i.disabled = v; }, mark: (ok) => i.classList.add(ok ? "right" : "wrong"), focus: () => i.focus() });
      return h("span.gapbox", {}, many && h("small", {}, `(${x.blank + 1})`), i);
    }))));
    return { ...base, el, ready: () => blanks.length > 0 && blanks.every((b) => b.full()), value: () => blanks.map((b) => b.get()), set: (a) => blanks.forEach((b, i) => b.set(a?.[i])),
      lock: (v) => blanks.forEach((b) => b.lock(v)), mark: (parts) => blanks.forEach((b, i) => b.mark(parts[i])), focus: () => blanks[0]?.focus(), key: replay };
  }

  if (q.type === "speak") {
    const s = h("p.say", { lang: "en" }, q.sentence), stage = h("div.mic-stage", { "aria-live": "polite" }), el = h("div.speak", {}, s, stage);
    let state = "idle", clip = null, bad = 0, timer = 0, raf = 0, off = false;
    let why = ""; // 麥克風的問題：沒有裝、沒有允許、沒有聲音
    const fail = (e) => { bad++; why = /NotFound|NotReadable/.test(e?.name) ? "找不到麥克風，看看有沒有插好。" : /NotAllowed|Security/.test(e?.name) ? "瀏覽器沒有允許使用麥克風。" : "沒有聽到聲音，靠近麥克風大聲一點。"; if (bad >= 2 && onGiveUp) return onGiveUp(); paint("bad"); };
    const bars = h("span.wave", { "aria-hidden": "true" }, Array.from({ length: 15 }, () => h("i")));
    function paint(st) {
      state = st; el.dataset.state = st; clearInterval(timer); cancelAnimationFrame(raf);
      if (st === "idle") stage.replaceChildren(h("button.mic", { type: "button", onclick: start }, h("span.m-ico", { "aria-hidden": "true" }), "開始錄音"), h("p.muted", {}, `最多 ${SPEAK_SECONDS} 秒，唸完可以先聽聽看再送出。`));
      if (st === "wait") stage.replaceChildren(h("p.mic-msg", {}, "請在瀏覽器上方按「允許」使用麥克風…"));
      if (st === "rec") {
        const left = h("b.num", {}, String(SPEAK_SECONDS)), until = performance.now() + SPEAK_SECONDS * 1000;
        stage.replaceChildren(h("button.mic.on", { type: "button", onclick: stop }, h("span.m-ico", { "aria-hidden": "true" }), "唸完了，停止"), h("p.rec-line", {}, bars, h("span", {}, "錄音中，還有 ", left, " 秒")));
        timer = setInterval(() => { const ms = until - performance.now(); left.textContent = String(Math.max(0, Math.ceil(ms / 1000))); if (ms <= 0) stop(); }, 200);
        const draw = () => { const v = rec.level(); [...bars.children].forEach((b, i) => { b.style.height = `${18 + 82 * Math.min(1, v * (0.45 + Math.abs(Math.sin(i * 1.7 + performance.now() / 130))))}%`; }); raf = requestAnimationFrame(draw); }; draw();
      }
      if (st === "done") { const p = player(clip.url, { big: false, label: "聽我的錄音" }); stage.replaceChildren(h("p.mic-msg.ok", {}, "錄好了！"), h("div.row.mid", {}, p.el, h("button.btn", { type: "button", onclick: start }, "重新錄音"))); }
      if (st === "bad") stage.replaceChildren(h("p.mic-msg.bad", {}, why), h("div.row.mid", {}, h("button.btn", { type: "button", onclick: start }, "再試一次"), onGiveUp && h("button.btn.primary", { type: "button", onclick: () => onGiveUp() }, "換一題（不扣能量）")));
      onChange();
    }
    async function start() { if (off || state === "wait" || state === "rec") return; clip = null; paint("wait"); try { await rec.start(); sound("tick"); paint("rec"); } catch (e) { if (state === "wait") fail(e); } }
    async function stop() { if (state !== "rec") return; state = "stopping"; clip = await rec.stop(); clip ? paint("done") : fail(); }
    paint("idle");
    return { ...base, el, ready: () => state === "done", value: () => clip, state: () => state, lock: (v) => { off = v; stage.querySelectorAll("button").forEach((b) => { b.disabled = v; }); }, stop() { clearInterval(timer); cancelAnimationFrame(raf); state = "idle"; rec?.cancel?.(); },
      key(e) { if (e.code !== "Space" || /INPUT|BUTTON/.test(document.activeElement?.tagName)) return false; if (state === "rec") stop(); else if (state === "idle") start(); else return false; return true; } };
  }
  const c = makeCards(q, { onChange, sound });
  if (c.letters && aud && autoplay) setTimeout(() => c.el.isConnected && aud.play(), 350); // Spell the word：一打開先唸一次
  return { ...base, ...c, key: (e) => replay(e) || c.key(e) };
}
