// 道具系統的總管：左上角的星星條、面板、抽獎、使用、帽子。game.js 只跟這裡說話
import { ITEMS, COIN, SETS } from "@shared/items.js";
import { serverNow } from "../../common/clock.js";
import { h, toast } from "../ui.js";
import { play } from "../sound.js";
import { createStore } from "./store.js";
import { createPanel } from "./panel.js";
import { createPrize } from "./prize.js";
import { art, hatIcon, HAT_ZH } from "./art.js";
import { effects, usedText, OFF_TEXT, whyNot } from "./rules.js";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * env：{ prizeRoot, openModal(...內容), closeModal(), fatal(err), me(), energy(), live(), patchMe(x), startPick(item), changed() }
 */
export function createItems(env) {
  const store = createStore({ onChange: () => { paint(); panel.paint(); env.changed(); } });
  let from = ""; // 剛才按的是哪個按鈕：看完獎品後焦點回到那裡
  const blessUntil = () => env.me()?.blessUntil ?? 0;
  const prize = createPrize({ root: env.prizeRoot, onClose: () => { panel.paint(); panel.focusOn(from); env.changed(); } });
  const panel = createPanel({ store, env: { energy: env.energy, live: env.live, blessUntil, close: env.closeModal, reload: () => store.load().catch((e) => env.fatal(e)), use, wear, buy, draw, chest: () => chest() } });
  let last = null; const say = (text, o) => { last?.remove(); last = toast(text, o); }; // 道具的提示一次只留一則
  const oops = (e) => { if (env.fatal(e)) return; say(e.message, { kind: "bad" }); };
  // 獎品加上「第一次拿到」的記號
  const marked = (list, seen) => { const s = { ...seen }; return list.map((p) => { const fresh = p.kind === "item" && !s[p.id]; if (p.kind === "item") s[p.id] = 1; return { ...p, fresh }; }); };
  const newHat = (had) => store.bag.hats.find((x) => !had.includes(x)), setOf = (hat) => Object.values(SETS).find((s) => s.hat === hat);
  const hatLine = (hat) => hat && h("p.set-done", {}, hatIcon(hat), h("span", {}, `集滿${setOf(hat).zh}！可以戴${HAT_ZH[hat]}了。`), h("button.btn.small", { type: "button", "data-f": "wear-now", onclick: (e) => { e.currentTarget.disabled = true; wear(hat); } }, "戴上"));

  async function draw() {
    if (store.busy || panel.mill.running || prize.open) return; from = "draw";
    const { seen, hats } = store.bag, key = (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); e.stopPropagation(); panel.mill.skip(); } else if (e.key !== "Tab") { e.preventDefault(); e.stopPropagation(); } };
    addEventListener("keydown", key, { capture: true });
    try {
      const run = panel.mill.spin(store.act("drawPrize", { source: "star" }).then((r) => r ?? Promise.reject(Object.assign(new Error("請等一下再按。"), { code: "busy" }))), (r) => (r.prize.kind === "envelope" ? "envelope" : r.prize.id));
      panel.paint(); const res = await run; removeEventListener("keydown", key, { capture: true }); panel.paint();
      await prize.show(marked([res.prize], seen), { extra: hatLine(newHat(hats)), actions: [["收下", () => {}, true, "take"], ...(store.canDraw() ? [["再抽一次", draw, false, "again"]] : [])] });
    } catch (e) { panel.paint(); oops(e); } finally { removeEventListener("keydown", key, { capture: true }); }
  }
  async function chest(done) {
    if (store.busy || prize.open || store.bag.off || store.bag.chests < 1) return; from = "chest";
    const { seen, hats } = store.bag;
    try {
      const res = await prize.chest(store.act("drawPrize", { source: "chest" })); if (!res) return;
      const n = store.bag.chests;
      await prize.show(marked([res.prize], seen), { extra: hatLine(newHat(hats)), actions: [["收下", done, true, "take"], ...(n > 0 ? [[`再開一個（還有 ${n} 個）`, () => chest(done), false, "again"]] : [])] });
    } catch (e) { oops(e); done?.(); }
  }
  async function buy(pack) {
    if (store.busy || prize.open) return; from = `buy-${pack}`;
    const { seen, hats } = store.bag;
    try { const res = await prize.pack(pack, store.act("buyPack", { pack })); if (res) await prize.show(marked(res.prizes, seen), { extra: hatLine(newHat(hats)), actions: [["收下", () => {}, true, "take"]] }); } catch (e) { oops(e); }
  }
  async function wear(hat) {
    try { const r = await store.act("setHat", { hat }); if (!r) return; store.patch({ hat: r.hat }); env.patchMe({ hat: r.hat }); play("use"); say(r.hat ? `戴上${HAT_ZH[r.hat]}了！同學在排行榜上也看得到。` : "帽子拿下來了。"); } catch (e) { oops(e); }
  }
  /** 直接使用，或先選一塊地。at＝{q,r}：已經選好了 */
  async function use(id, at) {
    if (store.busy) return false;
    if (ITEMS[id].target && !at) { env.closeModal(); env.startPick(id); return false; }
    try {
      const r = await store.act("useItem", { item: id, ...at }); if (!r) return false;
      if (r.player) env.patchMe(r.player); if (r.blessUntil) env.patchMe({ blessUntil: r.blessUntil });
      play("use"); say(usedText(id)); return r;
    } catch (e) { oops(e); return false; }
  }

  /* ---------- 左上角：星星、寶箱、柚子幣、按鈕、正在作用的效果 ---------- */
  const $ = {}; let hold = 0;
  const strip = h("div.loot", {}, h("div.loot-row", {},
    $.stars = h("span.stars", { role: "img" }, Array.from({ length: 5 }, () => h("i.st.no"))), $.more = h("b.num.more-st", { hidden: true }),
    h("span.cnt", { title: "寶箱" }, art("chest-closed"), $.chests = h("b.num", {}, "0")), h("span.cnt", { title: COIN.zh }, art("coin"), $.coins = h("b.num", {}, "0")),
    $.btn = h("button.btn.small.bag-btn", { type: "button", title: "打開道具（按鍵盤 I）", "aria-keyshortcuts": "I", onclick: () => open() }, "道具", h("kbd", { "aria-hidden": "true" }, "I"), $.badge = h("span.badge.num", { hidden: true }))),
    $.chips = h("ul.chips", { hidden: true }));
  function paint() {
    const b = store.bag, stars = Math.max(0, b.stars - hold), ready = store.state === "ready";
    [...$.stars.children].forEach((el, i) => el.classList.toggle("no", i >= stars)); $.stars.setAttribute("aria-label", `星星 ${stars} 顆，5 顆可以抽獎`); $.stars.title = `星星 ${stars} 顆，5 顆可以抽獎 1 次`;
    $.more.hidden = stars <= 5; $.more.textContent = stars; $.chests.textContent = ready ? b.chests : "–"; $.coins.textContent = ready ? b.coins : "–";
    const n = b.off ? 0 : b.chests + (store.canDraw() ? Math.min(b.drawsLeft, Math.floor(b.stars / 5)) : 0);
    $.badge.hidden = !n; $.badge.textContent = n > 9 ? "9+" : n; $.btn.setAttribute("aria-label", n ? `道具，有 ${n} 個獎可以拿` : "道具");
    paintChips();
  }
  function paintChips() {
    const b = store.bag, list = effects(b, blessUntil(), serverNow()), key = JSON.stringify([b.off, list.map((e) => [e.id, e.short])]);
    if ($.chips.dataset.key === key) return; $.chips.dataset.key = key; $.chips.hidden = !list.length && !b.off;
    $.chips.replaceChildren(...(b.off ? [h("li.off", { title: OFF_TEXT }, "道具暫停中")] : []), ...list.map((e) => h("li", { title: `${ITEMS[e.id].zh}：${e.full}`, "data-item": e.id }, art(e.id), h("span.num", {}, e.short))));
  }
  function open(tab) { if (!env.canOpen()) return; env.openModal(panel.open(tab)); store.load().catch((e) => env.fatal(e)); }

  /** 星星、寶箱從題目面板飛到左上角 */
  function fly(from, loot) {
    const jobs = [...Array.from({ length: loot.stars }, () => ["star", $.stars]), ...Array.from({ length: loot.chests }, () => ["chest-closed", $.chests.parentNode])];
    if (!jobs.length) return; if (calm() || !from) { if (loot.stars) play("star"); return; }
    hold = loot.stars; paint(); const a = from.getBoundingClientRect();
    jobs.forEach(([kind, target], i) => {
      const b = target.getBoundingClientRect(), el = h("span.flyer", {}, kind === "star" ? h("i.st") : art(kind)), star = kind === "star"; document.body.append(el);
      const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = star ? b.left + Math.min(4, Math.max(0, store.bag.stars - hold + i)) * (b.width / 5) + b.width / 10 : b.left + 14, y1 = b.top + b.height / 2, at = (x, y, s, r) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${r}deg)`;
      const land = () => { if (!el.isConnected) return; el.remove(); if (star) { hold = Math.max(0, hold - 1); play("star"); } paint(); target.classList.remove("bump"); void target.offsetWidth; target.classList.add("bump"); };
      const an = el.animate([{ transform: at(x0, y0, 0.4, 0), opacity: 0 }, { transform: at(x0, y0 - 46, 1.7, 0), opacity: 1, offset: 0.25 }, { transform: at((x0 + x1) / 2, Math.min(y0, y1) - 30, 1.3, -180), opacity: 1, offset: 0.65 }, { transform: at(x1, y1, 0.7, -360), opacity: 1 }], { duration: 950, delay: 350 + i * 170, easing: "ease-in-out", fill: "both" });
      an.onfinish = land; an.oncancel = land;
    });
  }
  paint();
  return {
    store, strip, prize, use, chest, open, fly, paintChips,
    get busy() { return panel.mill.running || prize.open || store.busy; },
    panelOpen: () => panel.shown, load: () => store.load().catch((e) => { env.fatal(e); }),
    whyNot: (id) => whyNot(id, store.bag, { energy: env.energy(), live: env.live(), blessUntil: blessUntil(), now: serverNow() }),
    setOff(off, first) { if (store.bag.off === off) return; store.setOff(off); if (!first) say(off ? OFF_TEXT : "老師把道具打開了，可以用了！", { kind: off ? "warn" : "", ms: 8000 }); },
    stop() { prize.close(); for (const el of document.querySelectorAll(".flyer")) el.remove(); },
  };
}
