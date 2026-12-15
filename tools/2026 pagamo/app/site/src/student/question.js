// 出題面板：題目 → 選答案 → 結果 → 再答一題
import { call } from "../common/api.js";
import { serverNow } from "../common/clock.js";
import { HIT, ENERGY_COST, ENERGY_REFUND } from "@shared/rules.js";
import { h, clockText, seatBadge } from "./ui.js";
import { MODE } from "./tileinfo.js";
import { play } from "./sound.js";
import { normalizeExplain, explainView, scoreView } from "./explain.js";
import { answerView, hintOf, picture, player } from "./answer/answer.js";
import { createRec, toBase64 } from "./rec.js";
import { TYPES } from "@shared/qtypes.js";
import { ITEMS } from "@shared/items.js";
import { TOUCH } from "../common/device.js";
import { art } from "./items/art.js";

const LOCK_MS = 2000; // 答錯後要先看解說：「我懂了」2 秒後才能按
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// 這一題正在用的道具，要給學生看的一句話
const SWAPPED = { mic: "麥克風沒有聲音，先換一題。不扣能量，也不算次數。", ai: "AI 評分沒有回應，先換一題。不扣能量，也不算次數。" };
const AID_ON = { eggplant: "刪掉一個錯的選項了", monkeycard: "已經換了一題", rice: "這一題不扣能量", bittermelon: "這一題答錯，能量全部退回", inkstone: "這一題答錯，可以再選一次", honey: "這一題答對，多扣 25 點體力" };

export function hpBar(hp, max, mode, from = hp) {
  const n = Math.round(max / HIT), on = Math.round(hp / HIT), was = Math.round(from / HIT);
  const done = n - on;
  const text = mode === "train" ? `升級進度 ${done}／${n}` : `體力 HP ${hp}／${max}`;
  return h("div.hp", { role: "img", "aria-label": text },
    h("span.hp-cells", {}, Array.from({ length: n }, (_, i) => h(mode === "train" ? `i${i < done ? ".train" : ""}` : `i${i < on ? ".on" : i < was ? ".hit" : ""}`))),
    h("span.num", {}, text));
}

/**
 * openQuestion({info, first, root, onResult(res, info), onAgain(), onClose(), onExpired(), fatal(err)})
 * info＝這一格的說明（tileinfo.describe），data＝startQuestion 的回應
 * aids＝{ list() → [[道具, 個數]…], use(道具, attemptId) }；onSwap(新的 data)＝獼猴換題卡；chest＝{ open(開完以後) }
 */
export function openQuestion({ info, data, root, onResult, onAgain, onTrain, onNext, onClose, onGone, fatal, aids = null, onSwap, chest = null, swapped = false }) {
  let busy = false, view = null, done = false, timer = 0, closed = false, locked = false, lockTimer = 0, refit = null;
  const q = data.question, m = MODE[data.mode], removed = new Set(); let aid = data.aid ?? null, retried = false;
  const lines = String(q.prompt).split("\n"), lead = lines.length > 1 ? lines.shift() : "";
  const KEYS = hintOf(q), kind = TYPES[q.type], speak = q.type === "speak", rec = speak ? createRec() : null;
  const submit = h("button.btn.primary.big.submit", { type: "button", disabled: true, onclick: send }, "送出答案");
  const left = h("span.num.left", {});
  const msg = h("p.note.bad", { role: "alert", hidden: true });
  const closeBtn = h("button.btn.small", { type: "button", onclick: () => close() }, "先回地圖");
  const head = h("header.q-head", {},
    h(`span.mode.${data.mode}`, {}, m.zh), info.seat && data.mode !== "claim" ? seatBadge(info.seat) : null,
    h("span.lv", {}, data.mode === "claim" ? info.terrain[0] : `Lv.${info.level}`), kind.hit > 25 && h("span.lv.hard", { title: kind.hint }, `${kind.zh}題：扣 ${kind.hit} 點`), hpBar(data.hp, data.maxHp, data.mode), closeBtn);
  const passage = q.passage ? h("div.passage", { lang: "en" }, q.passage) : null;
  const aidbar = h("div.aids", { hidden: true }), tip = h("span.tip.muted", {}, KEYS), again1 = h("p.note.warn.once-more", { role: "status", hidden: true });
  const body = h("div.q-body", {}, lead && h("p.lead", { lang: "en" }, lead), passage,
    h("p.prompt", { lang: "en", id: "q-prompt" }, lines.join("\n")));
  const ready = () => !busy && !done && view?.ready();
  view = answerView(q, { onChange: () => { submit.disabled = !ready(); }, onEnter: () => ready() && send(), sound: play, rec, onGiveUp: giveUp });
  body.append(...view.top, view.el);
  const foot = h("footer.q-foot", {}, left, tip, submit);
  const el = h(`section.panel.question${swapped ? ".swapped" : ""}`, { role: "dialog", "aria-label": `英語題目：${m.zh}`, tabIndex: -1 }, head, body, again1, msg, aidbar, foot);

  // 放不下時依序：加寬選項、縮小留白；1366×768 也不用捲動
  function fit() {
    if (done) return refit?.();
    el.dataset.fit = "0"; el.removeAttribute("data-long");
    for (let i = 0; i <= 4; i++) { el.dataset.fit = String(i); if (body.scrollHeight <= body.clientHeight + 1 && el.scrollHeight <= el.clientHeight + 1) break; }
    // 長短文（翰林閱讀題約 15 行）縮到最小還放不下：只讓短文在自己的框裡捲，題目、選項、送出鈕都看得到（老師 2026-12-15）
    if (passage && body.scrollHeight > body.clientHeight + 1) el.setAttribute("data-long", "");
  }
  /* ---------- 道具：一題最多用 1 個 ---------- */
  function drop(i) { // 這個選項不能選了
    if (!view.drop || removed.has(i)) return; removed.add(i); view.drop(i);
    view.opts[i].setAttribute("aria-label", `${q.options[i].text ?? q.options[i]}（已經刪掉）`); submit.disabled = !ready();
  }
  function paintAids() {
    const list = !aid && !done ? (aids?.list() ?? []).filter(([id]) => id !== "eggplant" || view.drop) : []; // 麻糬茄只用在有選項的題目
    aidbar.hidden = done || (!aid && !list.length); if (aidbar.hidden) return;
    const say = (id) => () => { tip.textContent = id ? `${ITEMS[id].zh}：${ITEMS[id].effect}（一題只能用 1 個）` : KEYS; tip.classList.toggle("hot", !!id); };
    if (aid) say()();
    aidbar.replaceChildren(...(aid ? [h("p.aid-on", { role: "status", "data-aid": aid }, art(aid), h("b", {}, ITEMS[aid].zh), h("span", {}, retried ? "這是第二次，想清楚再送出" : AID_ON[aid]))]
      : list.map(([id, n]) => h("button.aid", { type: "button", "data-item": id, disabled: busy, title: `${ITEMS[id].zh}：${ITEMS[id].effect}`, "aria-label": `用${ITEMS[id].zh}，${ITEMS[id].effect}，有 ${n} 個`,
        onmouseenter: say(id), onmouseleave: say(), onfocus: say(id), onblur: say(), onclick: () => useAid(id) }, art(id), h("b.aid-n.num", {}, n), h("span", {}, ITEMS[id].zh)))));
  }
  async function useAid(id) {
    if (busy || done || aid || closed) return;
    busy = true; submit.disabled = true; msg.hidden = true; paintAids();
    try {
      const r = await aids.use(id, data.attemptId); if (closed) return;
      busy = false;
      if (r && id === "monkeycard") { close(true); return onSwap(r); }
      if (r) { aid = id; for (const i of r.removed ?? []) drop(i); }
      submit.disabled = !ready(); paintAids(); el.focus({ preventScroll: true });
    } catch (e) {
      if (closed) return;
      if (fatal(e)) return close(true);
      if (e.code === "expired" || e.code === "no-attempt") return gone(e.code === "expired" ? "這一題超過時間了，換一題吧。" : "這一題已經結束了，請重新選一格。");
      busy = false; submit.disabled = !ready(); msg.textContent = e.message; msg.hidden = false; paintAids();
    }
    fit();
  }
  // 螺溪石硯：第一次答錯，只說「再試一次」，不告訴答案
  const ONCE = () => [h("b", {}, view.drop ? "再選一次！" : "再試一次！"), "剛才那個不對，螺溪石硯再給你一次機會。"];
  function onceMore(res) {
    busy = false; retried = true; view.lock(false); for (const i of res.removed ?? []) drop(i);
    submit.textContent = "送出答案"; submit.disabled = true; closeBtn.disabled = false; play("use");
    again1.replaceChildren(...ONCE(), speak ? `這次 ${res.score} 分。` : ""); again1.hidden = false; paintAids(); el.focus({ preventScroll: true }); fit();
  }
  function tick() {
    if (closed || done) return;
    const ms = data.expiresAt - serverNow();
    left.textContent = ms > 0 ? `剩下 ${clockText(ms)}` : "";
    left.classList.toggle("soon", ms < 60000);
    if (ms <= 0 && !busy) return gone("這一題超過時間了，換一題吧。");
    timer = setTimeout(tick, 500);
  }
  function gone(text) { close(true); onGone(text); }

  // 麥克風不能用：換一題，不扣能量
  async function giveUp() {
    if (busy || done || closed) return;
    busy = true; submit.disabled = true; closeBtn.disabled = true; view.lock(true);
    try { const r = await call("micBroken", { attemptId: data.attemptId }); if (closed) return; swapTo(r); }
    catch (e) { if (closed) return; if (fatal(e)) return close(true); if (e.code === "no-attempt") return gone("這一題已經結束了，請重新選一格。"); busy = false; closeBtn.disabled = false; view.lock(false); msg.textContent = e.message; msg.hidden = false; fit(); }
  }
  const swapTo = (r) => { close(true); onSwap(r.next, SWAPPED[r.swapped]); };
  async function submitNow(v) {
    if (!speak) return call("submitAnswer", { attemptId: data.attemptId, answer: v });
    v.b64 ??= await toBase64(v.blob);
    return call("submitSpeech", { attemptId: data.attemptId, opId: v.opId, mime: v.mime, audio: v.b64 }, { timeout: 60000 });
  }

  async function send() {
    if (!ready()) return;
    const value = view.value();
    busy = true; submit.disabled = true; submit.textContent = speak ? "AI 正在聽…" : "送出中…"; msg.hidden = true; closeBtn.disabled = true; paintAids();
    view.lock(true);
    try {
      const res = await submitNow(value);
      if (closed) return;
      if (res.swapped) return swapTo(res);
      if (res.retry) return onceMore(res);
      done = true; clearTimeout(timer); aidbar.hidden = again1.hidden = true;
      showResult(res); onResult(res, data);
    } catch (e) {
      if (closed) return;
      if (fatal(e)) return close(true);
      if (e.code === "expired" || e.code === "no-attempt") return gone(e.code === "expired" ? "這一題超過時間了，換一題吧。" : "這一題已經結束了，請重新選一格。");
      if (e.code === "not-entered") return gone("老師剛剛重設了地圖，大家重新開始！");
      if (e.code === "removed-choice") { busy = false; view.lock(false); drop(value); closeBtn.disabled = false; submit.textContent = "送出答案"; msg.textContent = e.message; msg.hidden = false; paintAids(); return fit(); }
      // 同一題重送不會重複計分，所以可以放心再按
      busy = false; submit.disabled = false; closeBtn.disabled = false; submit.textContent = "再送一次";
      msg.textContent = `${e.message}你的答案還在，按「再送一次」就好。`; msg.hidden = false; fit();
    }
  }

  function showResult(res) {
    const t = res.tile, again = [], shownAt = performance.now(); // 剛顯示時不接受連按，免得送出答案的那一下 Enter 直接跳過
    const x = normalizeExplain(res, q.options), choosing = !!view.opts, pick = choosing ? view.value() : -1;
    let title, sub;
    const power = res.hit ?? HIT, stars = res.loot?.stars ?? 0;
    if (!res.correct) { title = "差一點！"; sub = res.aid === "bittermelon" ? "白玉苦瓜把能量都退給你了。看看解說吧。" : res.aidBack ? "龍眼蜜幫你留到下一題。看看解說吧。" : "沒關係，看看解說，下一題再加油。"; }
    else if (res.note === "taken") { title = "答對了！"; sub = "可是這塊地剛剛換了主人，這次沒有效果。"; }
    else if (res.note === "shielded") { title = "答對了！"; sub = "可是這塊地剛剛放了圳水護盾，這次沒有效果。"; }
    else if (res.note === "protected") { title = "答對了！"; sub = "可是這位同學現在受到保護，這次沒有效果。"; }
    else if (res.note === "not-adjacent") { title = "答對了！"; sub = "可是這塊地旁邊已經沒有你的地了，這次沒有效果。"; }
    else if (res.captured) { title = "佔領成功！"; sub = res.loot?.bonusTile ? "開閘了！旁邊一塊空地也變成你的！" : "這塊地是你的了！"; }
    else if (res.leveled) { title = `升級！現在是 ${t.level} 級`; sub = "等級越高，越不容易被搶走。"; }
    else if (data.mode === "train") { title = "答對了！"; sub = `升級進度加 ${power}，最多再答對 ${Math.ceil(t.hp / HIT)} 題就升級。`; }
    else { title = "答對了！"; sub = `${res.aid === "honey" ? "龍眼蜜加強！" : ""}扣掉 ${power} 點體力，最多再答對 ${Math.ceil(t.hp / HIT)} 題就能佔領。`; }

    // 題目縮小放上面，詳細解答放中間當主角；放不下時只有解答區自己捲動
    const more = h("button.more-hint", { type: "button", tabIndex: -1, hidden: true, onclick: () => explain.scrollBy({ top: explain.clientHeight * 0.7, behavior: calm() ? "auto" : "smooth" }) }, "▼ 往下還有");
    const explain = h("div.explain", { role: "region", "aria-label": "詳細解答", tabIndex: 0 }, speak && scoreView(x, q.sentence), explainView(x, pick));
    const longText = passage && (q.passage.length > 70 || q.passage.split("\n").length > 2);
    const show = longText && h("button.linkish.small", { type: "button", "aria-expanded": "false", onclick: () => { const on = passage.hidden; passage.hidden = !on; show.textContent = on ? "收起短文" : "看短文"; show.setAttribute("aria-expanded", String(on)); refit(); } }, "看短文");
    if (passage) { passage.classList.add("mini"); passage.hidden = !!longText; }
    const mini = h("div.q-mini", {}, h("p.q-again", { lang: "en" }, h("span.tag", {}, "題目"), lines.join(" "), show, q.audio && player(q.audio.url, { big: false, label: "再聽一次" }).el, speak && x.model && player(x.model, { big: false, label: "聽標準唸法" }).el),
      passage, (!choosing || q.image) && h(`div.q-kept${q.image && q.mode !== "label" ? ".with-pic" : ""}`, {}, q.image && q.mode !== "label" && picture(q.image), !choosing && !speak && view.el));
    view.lock(true); view.mark?.((res.slots ?? []).map((s) => s.ok)); view.stop();
    const verdict = h(`div.result.${res.correct ? "good" : "bad"}`, { role: "status" },
      h("p.r-title", {}, h("b", {}, title), h(`span${/苦瓜|龍眼蜜|開閘|可是/.test(sub) ? ".keep" : ""}`, {}, sub), h("span.gains", {}, stars > 0 && h("span.gain.star.num", {}, h("i.st", { "aria-hidden": "true" }), `星星 +${stars}`),
        res.correct && res.aid !== "rice" && h("span.gain.num", {}, `能量 +${ENERGY_REFUND}`), !res.correct && res.aid === "bittermelon" && h("span.gain.num", {}, `能量 +${ENERGY_COST}`))));
    body.replaceChildren(verdict, mini, explain, more);
    body.classList.add("answered");
    const hint = () => { more.hidden = explain.scrollHeight - explain.scrollTop - explain.clientHeight < 12; };
    explain.addEventListener("scroll", hint, { passive: true });
    refit = () => { // 放不下就一步一步收緊，最後才讓解答區捲動
      for (let i = 0; i <= 3; i++) { el.dataset.fit = String(i); if (explain.scrollHeight <= explain.clientHeight + 1) break; }
      hint();
    };

    const hpWas = data.hp;
    head.querySelector(".hp").replaceWith(res.captured ? h("span.mode.claim", {}, "現在是你的地！") : res.leveled ? h("span.mode.train", {}, `Lv.${t.level}`) : hpBar(t.hp, t.maxHp, data.mode, hpWas));
    if (res.captured || res.leveled) head.querySelector(".lv")?.remove();
    const low = res.player.energy < ENERGY_COST && !aids?.free?.();
    const go = (fn, label, cls = ".primary") => again.push(h(`button.btn${cls}.big`, { type: "button", disabled: low, onclick: () => { if (performance.now() - shownAt < 400) return; again.forEach((b) => { b.disabled = true; }); fn(setBusy); } }, low ? "能量不夠，先休息" : label));
    // 佔領後最常做的是往外擴張：「找下一格」放第一個（Enter），訓練放後面
    // 佔領有寶箱：「開寶箱」排第一個，開完輪到「找下一格」；不想開也可以直接找下一格
    const boxes = !!chest && res.captured && res.loot?.chests > 0, opened = () => { if (closed) return; box.remove(); again.splice(again.indexOf(box), 1); const b = again.find((x) => !x.disabled && x !== back) ?? back; b.classList.add("primary"); b.focus({ preventScroll: true }); };
    const box = boxes && h("button.btn.primary.big.open-chest", { type: "button", onclick: () => { if (performance.now() - shownAt >= 400) chest.open(opened); } }, art("chest-closed"), "開寶箱");
    if (boxes) { again.push(box); if (onNext) go(onNext, "找下一格", ""); }
    else if (res.captured) { if (onNext) go(onNext, "找下一格"); if (onTrain) go(onTrain, "訓練這塊地", onNext ? "" : ".primary"); }
    else if (!res.note && !(res.leveled && t.level >= 5)) go(onAgain, "再答一題");
    const back = h(`button.btn.big${again.length && !low ? "" : ".primary"}`, { type: "button", onclick: () => close() }, "回到地圖");
    again.push(back);
    const setBusy = (text) => { // 下一題沒拿到：恢復按鈕
      again.forEach((b) => { b.disabled = false; });
      if (text) { msg.textContent = text; msg.hidden = false; refit(); }
    };
    const buttons = () => {
      foot.replaceChildren(h("span.tip.muted", {}, TOUCH ? "" : again.length > 2 ? "Enter：繼續" : "Enter：繼續　Esc：回地圖"), back, ...again.filter((b) => b !== back));
      (again[0].disabled ? back : again[0]).focus({ preventScroll: true });
    };
    closeBtn.hidden = true;
    el.classList.add("done", res.correct ? "was-right" : "was-wrong");
    if (res.correct) buttons();
    else { // 答錯：一定要按「我懂了」，而且前 2 秒不能按（Enter、Esc 也跳不過）
      const until = performance.now() + LOCK_MS;
      const ok = h("button.btn.primary.big.got-it", { type: "button", disabled: true, onclick: () => { if (locked) return; el.classList.add("got"); buttons(); } });
      const count = () => {
        const left = until - performance.now();
        locked = left > 0; ok.disabled = locked;
        ok.textContent = locked ? `我懂了（${Math.ceil(left / 1000)}）` : "我懂了";
        ok.setAttribute("aria-label", locked ? `我懂了，${Math.ceil(left / 1000)} 秒後可以按` : "我懂了");
        if (locked) lockTimer = setTimeout(count, 100); else if (!closed && foot.contains(ok)) ok.focus({ preventScroll: true });
      };
      foot.replaceChildren(h("span.tip.muted", {}, "先看看哪裡不一樣，看懂了再按「我懂了」。"), ok);
      locked = true; count();
      if (!calm()) el.classList.add("nudge");
      explain.focus({ preventScroll: true });
    }
    refit();
  }

  function keys(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Escape") { if ((!busy || done) && !needOk()) { e.preventDefault(); close(); } return; }
    if (done || busy) return;
    const on = document.activeElement;
    if (e.key === "Enter") {
      // 按鈕自己會處理 Enter（道具、先回地圖、重新錄音）；選項和字卡上的 Enter 是送出答案
      if (on === closeBtn || aidbar.contains(on) || (on?.tagName === "BUTTON" && !on.matches(".opt, .card-tile, .submit"))) return;
      if (!e.repeat && ready()) { e.preventDefault(); send(); }
    } else if (!aidbar.contains(on) && view.key(e)) e.preventDefault();
  }
  const needOk = () => done && el.classList.contains("was-wrong") && !el.classList.contains("got"); // 答錯還沒按「我懂了」
  function close(silent) {
    if (closed) return;
    closed = true; clearTimeout(timer); clearTimeout(lockTimer); removeEventListener("keydown", keys); removeEventListener("resize", fit); view.stop(); el.remove();
    if (silent !== true) onClose(done);
  }

  for (const i of data.removed ?? []) drop(i);
  if (aid === "inkstone" && (removed.size || data.retried)) { retried = true; again1.replaceChildren(...ONCE()); again1.hidden = false; }
  root.replaceChildren(el); paintAids();
  addEventListener("keydown", keys); addEventListener("resize", fit);
  fit(); document.fonts?.ready.then(() => !closed && fit());
  tick(); el.focus({ preventScroll: true }); view.focus();
  return { close: () => close(true), refreshAids() { if (!closed && !done && !busy) { paintAids(); fit(); } }, get done() { return done; }, get pending() { return !done && !closed; }, get mustRead() { return !closed && needOk(); } };
}
