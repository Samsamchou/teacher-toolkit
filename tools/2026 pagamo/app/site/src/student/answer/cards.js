// 卡片類題型（拼字、填空格、排句子、圖字配對）共用：拖、點、鍵盤都能放卡片
import { h } from "../ui.js";

export function makeCards(q, { onChange, sound }) {
  const kind = q.type === "spell" ? "spell" : q.mode, letters = q.mode === "letters", n = q.slots, put = Array(n).fill(-1);
  const given = Number.isInteger(q.given) ? q.given : -1, wipe = () => { put.fill(-1); if (given >= 0) put[0] = given; }; wipe(); // given＝先幫忙放好的第一個字母，不能拿走
  let off = false, aim = 0, typed = "", justDragged = false;
  const cards = q.cards.map((text, i) => h("button.card-tile", { type: "button", lang: "en", "data-card": i, onclick: () => { if (justDragged) return; tap(i); }, onpointerdown: (e) => grab(e, i) }, text));
  const slots = Array.from({ length: n }, (_, i) => h("span.slot", { "data-slot": i, role: "button", tabIndex: 0, "aria-label": `第 ${i + 1} 格`, onclick: (e) => { if (e.target.closest(".card-tile") || off) return; aim = i; paint(); }, onkeydown: (e) => { if (e.key === "Enter" && put[i] < 0) { e.preventDefault(); e.stopPropagation(); aim = i; paint(); } } }));
  const bank = h("div.bank", { "data-bank": "", "aria-label": "字卡" });
  const homes = cards.map(() => h("span.home")); bank.append(...homes);
  const many = q.lines && q.lines.flat().filter((x) => x.blank != null).length > 1;
  const area = kind === "blank" ? h("div.lines", {}, q.lines.map((l) => h("p.line", { lang: "en" }, l.map((x) => (typeof x === "string" ? x : h("span.gapbox", {}, many && h("small", {}, `(${x.blank + 1})`), slots[x.blank]))))))
    : kind === "match" ? h("div.pairs", { "data-n": n, "data-long": q.cards.some((c) => c.length > 14) ? "" : null }, q.pictures.map((p, i) => h("figure", {}, p ? h("img", { src: p.url, alt: p.alt ?? `圖片 ${i + 1}`, draggable: false }) : h("span.no-pic", {}, `圖片 ${i + 1}`), slots[i])))
    : kind === "label" ? h("div.labelpic", { style: { "aspect-ratio": String(q.ratio), "--r": String(q.ratio) }, "data-n": n }, h("img", { src: q.image.url, alt: q.image.alt ?? "題目圖片", draggable: false }),
      slots.map((s, i) => { const b = q.boxes[i]; Object.assign(s.style, { left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }); if (n > 1) s.dataset.no = String(i + 1); return s; }))
    : letters ? h("div.tray.letters", { "aria-label": "要拼的單字" }, word(q.shape)) : h(`div.tray.${kind}`, {}, slots);
  // "_____ __" → 每個字一組，中間空開；o'clock 的 ' 直接印出來
  function word(shape) { let i = 0; return shape.split(" ").map((w) => h("span.word", {}, [...w].map((c) => (c === "_" ? slots[i++] : h("b.mark", {}, c))))); }
  const clear = h("button.linkish.redo", { type: "button", onclick: () => { if (off) return; wipe(); aim = Math.max(0, free()); typed = ""; sound("tick"); paint(); } }, "全部重來");
  const el = h(`div.cards.${kind}`, {}, area, bank, clear);

  const at = (c) => put.indexOf(c), free = (from = 0) => { for (let k = 0; k < n; k++) { const i = (from + k) % n; if (put[i] < 0) return i; } return -1; };
  function paint() {
    if (put[aim] >= 0) aim = Math.max(0, free(aim));
    slots.forEach((s, i) => { const c = put[i]; s.replaceChildren(...(c < 0 ? [] : [cards[c]])); s.classList.toggle("filled", c >= 0); s.classList.toggle("aim", !off && c < 0 && i === aim && kind !== "order"); });
    cards.forEach((c, i) => { if (at(i) < 0) homes[i].replaceChildren(c); homes[i].classList.toggle("away", at(i) >= 0); });
    if (kind === "label") fitLabels();
    // 字卡離開後留下同樣大小的空位，其他卡片才不會亂跳
    bank.hidden = off && put.every((c) => c >= 0); clear.hidden = off || put.every((c) => c < 0 || c === given); onChange();
  }
  // 標籤題：字太長放不進圖上的框就把字縮小（最小 10 px）；回到字卡區就恢復
  function fitLabels() {
    cards.forEach((c, i) => { if (at(i) < 0) c.style.fontSize = ""; });
    requestAnimationFrame(() => slots.forEach((s) => { const t = s.firstElementChild; if (!t) return; t.style.fontSize = ""; let f = parseFloat(getComputedStyle(t).fontSize); while (t.scrollWidth > s.clientWidth - 2 && f > 10) { f -= 1; t.style.fontSize = `${f}px`; } }));
  }
  function place(c, i) { // 那一格有卡片就互換
    const from = at(c), old = put[i]; if (from === i || (given >= 0 && (old === given || c === given))) return; put[i] = c; if (from >= 0) put[from] = old; aim = Math.max(0, free(i)); sound("tick"); paint();
  }
  function back(c) { const i = at(c); if (i < 0 || c === given) return; put[i] = -1; aim = i; if (kind === "order" || (kind === "spell" && !letters)) { const rest = put.filter((x) => x >= 0); put.fill(-1); rest.forEach((x, k) => { put[k] = x; }); aim = rest.length; } sound("tick"); paint(); }
  function tap(c) { if (off) return; if (at(c) >= 0) return back(c); const i = put[aim] < 0 ? aim : free(); if (i >= 0) place(c, i); }
  const keep = () => { for (const [i, c] of cards.entries()) if (at(i) < 0) { const r = c.getBoundingClientRect(); if (r.width) { homes[i].style.minWidth = `${c.offsetWidth}px`; homes[i].style.minHeight = `${c.offsetHeight}px`; } } };

  function grab(e, c) {
    if (off || e.button || c === given) return; keep(); const el0 = cards[c], r = el0.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; let ghost = null, hot = null, big = 1;
    const move = (m) => {
      if (!ghost) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < 7) return; ghost = el0.cloneNode(true); ghost.classList.add("ghost"); big = r.width / el0.offsetWidth || 1; Object.assign(ghost.style, { width: `${el0.offsetWidth}px`, height: `${el0.offsetHeight}px`, left: `${r.left}px`, top: `${r.top}px` }); document.body.append(ghost); el0.classList.add("lifted"); }
      ghost.style.transform = `translate(${m.clientX - x0}px, ${m.clientY - y0}px) scale(${big}) rotate(-2deg)`; const t = target(m); if (t !== hot) { hot?.classList.remove("hot"); hot = t; hot?.classList.add("hot"); }
    };
    const target = (m) => { // 滑鼠附近 40 px 內最近的格子，不用對得很準
      let best = null, d = 40; for (const s of slots) { const b = s.getBoundingClientRect(), dx = Math.max(b.left - m.clientX, 0, m.clientX - b.right), dy = Math.max(b.top - m.clientY, 0, m.clientY - b.bottom), q2 = Math.hypot(dx, dy); if (q2 < d) { d = q2; best = s; } } return best; };
    const end = (m) => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); if (!ghost) return;
      ghost.remove(); el0.classList.remove("lifted"); hot?.classList.remove("hot"); justDragged = true; setTimeout(() => { justDragged = false; });
      if (off || m.type === "pointercancel") return; if (hot) place(c, Number(hot.dataset.slot)); else back(c);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  }
  function type(ch) { // 用鍵盤打字：打到和某張字卡一樣就放上去
    if (letters) { const p = cards.map((_, i) => i).filter((i) => at(i) < 0), i = p.find((k) => q.cards[k] === ch) ?? p.find((k) => q.cards[k].toLowerCase() === ch.toLowerCase()); if (i != null) tap(i); return; } // 大小寫完全一樣的先用
    const pool = () => cards.map((_, i) => i).filter((i) => at(i) < 0), low = (i) => q.cards[i].toLowerCase();
    const tryIt = () => { const p = pool(), longer = p.some((i) => low(i).startsWith(typed) && low(i) !== typed), hit = p.find((i) => low(i) === typed); if (hit != null && !longer) { typed = ""; tap(hit); return true; } return longer || hit != null; };
    const was = typed; typed += ch.toLowerCase(); if (tryIt()) return;
    const hit = pool().find((i) => low(i) === was); typed = ch.toLowerCase(); if (hit != null) tap(hit); if (!tryIt()) typed = "";
  }
  if (given >= 0) { aim = 1; cards[given].classList.add("given"); cards[given].title = "先給你第一個字母"; }
  paint(); requestAnimationFrame(keep);
  return { el, letters, ready: () => put.every((c) => c >= 0), value: () => [...put], lock(v) { off = v; cards.forEach((c) => { c.disabled = v; }); paint(); }, put: (list) => { list.forEach((c, i) => { put[i] = c; }); paint(); },
    mark(parts) { slots.forEach((s, i) => s.classList.add(parts[i] ? "right" : "wrong")); },
    key(e) {
      if (off) return false;
      if (e.key === "Backspace") { const last = put.findLastIndex((c) => c >= 0 && c !== given); typed = ""; if (last >= 0) back(put[last]); return true; }
      if (/^[a-z']$/i.test(e.key) && kind !== "match") { type(e.key); return true; }
      const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1]; if (d) { const i = cards.map((_, k) => k).filter((k) => at(k) < 0)[d - 1]; if (i != null) tap(i); return true; }
      return false;
    } };
}
