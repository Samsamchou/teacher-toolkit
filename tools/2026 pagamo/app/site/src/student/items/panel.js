// 「道具」面板：背包、抽獎機、商店、圖鑑
import { ITEMS, RARITY, SETS, PACKS, COIN, STARS_PER_DRAW, DRAWS_PER_DAY, setItems } from "@shared/items.js";
import { serverNow } from "../../common/clock.js";
import { h } from "../ui.js";
import { art, itemArt, rarityTag, itemName, hatIcon, preload, MACHINE_ART } from "./art.js";
import { ORDER, OFF_TEXT, whyNot, useLabel, effects } from "./rules.js";
import { createMill } from "./mill.js";

const TABS = [["bag", "背包", "Bag"], ["draw", "抽獎機", "Water Wheel"], ["shop", "商店", "Shop"], ["dex", "圖鑑", "Collection"]];
export const HOW = `答對 1 題得 1 顆星星，${STARS_PER_DRAW} 顆星星抽獎 1 次。佔領 1 塊地得 1 個寶箱。`;

export function createPanel({ store, env }) {
  let tab = "bag", pick = null, root = null;
  const mill = createMill();
  const ctx = () => ({ energy: env.energy(), live: env.live(), blessUntil: env.blessUntil(), now: serverNow() });
  const btn = (f, label, fn, { cls = "", off = false } = {}) => h(`button.btn${cls}`, { type: "button", "data-f": f, disabled: off, onclick: fn }, label);
  const count = (id, n, label) => h("span.pur", { title: label, "aria-label": `${label} ${n}` }, id === "star" ? h("i.st", { "aria-hidden": "true" }) : art(id), h("b.num", {}, n));

  /* ---------- 背包 ---------- */
  function bagView(bag) {
    const own = ORDER.filter((id) => bag.items[id] > 0), on = effects(bag, env.blessUntil(), serverNow());
    const strip = on.length > 0 && h("ul.active", { "aria-label": "正在作用" }, on.map((e) => h("li", { title: `${ITEMS[e.id].zh}：${e.full}` }, art(e.id), h("span", {}, on.length < 4 && h("b", {}, ITEMS[e.id].zh), on.length > 1 ? e.short : e.full, bag.off && e.id !== "blessing" && on.length === 1 ? "（暫停中）" : "")))); // 只佔一行，下面才放得下三排道具;
    if (!own.length) return h("div.bagv", {}, strip, h("div.empty", {}, art("chest-open", "big"), h("p", {}, h("b", {}, "背包還是空的")), h("p", {}, "先去答題，拿到星星和寶箱就能換道具。"),
      store.canDraw() ? btn("goto-draw", "去抽獎", () => go("draw"), { cls: ".primary.big" }) : bag.chests > 0 && btn("chest", "打開寶箱", env.chest, { cls: ".primary.big", off: bag.off || store.busy })));
    if (!own.includes(pick)) pick = own[0];
    const it = ITEMS[pick], why = whyNot(pick, bag, ctx());
    return h("div.bagv", {}, strip, h("div.bag2", {},
      h("div.grid", { role: "radiogroup", "aria-label": "我的道具" }, own.map((id) => h(`button.cell.${ITEMS[id].rarity}`, { type: "button", role: "radio", "aria-checked": String(id === pick), "data-f": `item-${id}`, "data-item": id, "aria-label": `${ITEMS[id].zh}，${RARITY[ITEMS[id].rarity].zh}，有 ${bag.items[id]} 個`, onclick: () => { pick = id; paint(); } },
        itemArt(id), h("b.cell-n.num", {}, `×${bag.items[id]}`), h("span.cell-zh", {}, ITEMS[id].zh), rarityTag(ITEMS[id].rarity)))),
      h("section.detail", { "aria-live": "polite" }, itemArt(pick, "big"), h("p", {}, rarityTag(it.rarity), h("span.num.have", {}, `有 ${bag.items[pick]} 個`)), h("h3", {}, itemName(pick)), h("p.eff", {}, it.effect),
        it.energy && bag.fruitLeft > 0 && h("p.fruit.num", {}, `今天還可以吃 ${bag.fruitLeft} 個水果`),
        it.aid && it.when === "both" && !why && h("p.muted.small", {}, "也可以等題目出來，在題目下面按。一題只能用 1 個。"), why && h("p.note.warn", {}, why),
        btn("use", useLabel(pick), () => env.use(pick), { cls: ".primary.big", off: !!why || store.busy }))));
  }

  /* ---------- 抽獎機 ---------- */
  const side = h("div.draw-side", {});
  const drawView = h("div.draw", {}, h("div.mill-box", { onclick: () => mill.skip() }, mill.el), side);
  function paintSide(bag) {
    const need = STARS_PER_DRAW - bag.stars, spin = mill.running, no = spin || store.busy || bag.off;
    const why = bag.off ? "" : bag.drawsLeft < 1 ? "今天的抽獎次數用完了，明天再來。寶箱還是可以開！" : need > 0 ? `再 ${need} 顆星星就可以抽獎。` : "";
    side.replaceChildren(...[
      h("h3", {}, "八堡圳水車抽獎"), h("p.pity", {}, bag.pityLeft > 0 ? ["再抽 ", h("b.num", {}, bag.pityLeft), " 次都沒有稀有道具的話，下一次一定會有！"] : h("b", {}, "下一次一定是稀有道具！")),
      h("div.five", { role: "img", "aria-label": `星星 ${bag.stars} 顆，抽獎要 ${STARS_PER_DRAW} 顆` }, Array.from({ length: STARS_PER_DRAW }, (_, i) => h(`i.st${i < bag.stars ? "" : ".no"}`)), bag.stars > STARS_PER_DRAW && h("b.num", {}, `有 ${bag.stars} 顆`)),
      btn("draw", spin ? "轉動中…" : `用 ${STARS_PER_DRAW} 顆星星抽獎`, env.draw, { cls: ".primary.big", off: no || !!why }),
      h("p.small.num", {}, `今天還可以抽 ${bag.drawsLeft}／${DRAWS_PER_DAY} 次`), why && h("p.note.warn", {}, why), spin && h("p.muted.small", {}, "按 Enter 或點一下水車，可以直接看結果"),
      h("div.chest-row", {}, art("chest-closed"), h("div", {}, h("b.num", {}, `寶箱 ×${bag.chests}`), h("p.small", {}, "佔領土地就有，不限次數")), btn("chest", "打開", env.chest, { off: no || bag.chests < 1 }))].filter(Boolean));
  }

  /* ---------- 商店 ---------- */
  const shopView = (bag) => h("div.shop", {}, h("p.coins", {}, art("coin"), "你有 ", h("b.num", {}, bag.coins), ` 枚${COIN.zh}。紅包裡會有，重複太多的道具也會換成${COIN.zh}。`),
    h("div.packs", {}, Object.entries(PACKS).map(([id, p]) => { const less = p.price - bag.coins;
      return h(`section.packc.${id}`, {}, art(`pack-${id}`, "big"), h("h3", {}, p.zh), h("p.eff", {}, p.effect), h("p.price", {}, art("coin"), h("b.num", {}, p.price)),
        btn(`buy-${id}`, bag.off ? "暫停中" : less > 0 ? `還差 ${less} 枚` : "買一包", () => env.buy(id), { cls: ".primary.big", off: bag.off || less > 0 || store.busy })); })));

  /* ---------- 圖鑑 ---------- */
  const dexView = (bag) => h("div.dex", {}, Object.entries(SETS).map(([id, s]) => {
    const all = setItems(id), got = all.filter((x) => bag.seen[x]).length, mine = bag.hats.includes(s.hat), on = bag.hat === s.hat;
    return h("section.dex-set", { "data-set": id }, h("h3", {}, s.zh, h("span.num", {}, `${got}／${all.length}`)),
      h("ul", {}, all.map((x) => (bag.seen[x] ? h(`li.${ITEMS[x].rarity}`, { title: ITEMS[x].effect, "data-item": x }, itemArt(x), h("b", {}, ITEMS[x].zh), h("span.en", { lang: "en" }, ITEMS[x].en), rarityTag(ITEMS[x].rarity))
        : h("li.unseen", { "data-item": x, "aria-label": `還沒發現，${RARITY[ITEMS[x].rarity].zh}` }, art(x), h("b", {}, "？？？"), rarityTag(ITEMS[x].rarity))))),
      h(`div.dex-hat${mine ? ".mine" : ""}`, {}, hatIcon(s.hat, "big"), h("b", {}, s.hatZh), mine ? btn(`hat-${s.hat}`, on ? "拿下" : "戴上", () => env.wear(on ? null : s.hat), { cls: on ? ".small" : ".primary.small", off: store.busy }) : h("span.small.num", {}, `再 ${all.length - got} 個`)));
  }));

  /* ---------- 外框 ---------- */
  const go = (t) => { tab = t; paint(); root?.querySelector(`[data-f="tab-${t}"]`)?.focus({ preventScroll: true }); };
  const tabKeys = (e) => { const d = { ArrowRight: 1, ArrowLeft: 3 }[e.key]; if (d) { e.preventDefault(); go(TABS[(TABS.findIndex(([t]) => t === tab) + d) % 4][0]); } };
  function paint() {
    if (!root?.isConnected) return;
    const bag = store.bag, was = root.contains(document.activeElement) ? document.activeElement.dataset.f : null, scroll = root.querySelector(".items-body > *")?.scrollTop;
    root.querySelector(".purse").replaceChildren(count("star", bag.stars, "星星"), count("chest-closed", bag.chests, "寶箱"), count("coin", bag.coins, COIN.zh));
    for (const b of root.querySelectorAll("[role=tab]")) { const on = b.dataset.f === `tab-${tab}`; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; b.querySelector(".dot").hidden = !(b.dataset.f === "tab-draw" && !bag.off && (store.canDraw() || bag.chests > 0)); }
    const off = root.querySelector(".off-note"); off.hidden = !bag.off;
    const body = root.querySelector(".items-body"); body.setAttribute("aria-labelledby", `t-${tab}`);
    if (store.state !== "ready") return body.replaceChildren(h("div.empty", {}, store.state === "failed" ? [h("p", {}, "背包現在讀不到，遊戲還是可以繼續玩。"), btn("retry", "再試一次", env.reload, { cls: ".primary.big" })] : h("p", {}, "正在打開背包…")));
    if (tab === "draw") { paintSide(bag); if (body.firstChild !== drawView) body.replaceChildren(drawView); } else body.replaceChildren({ bag: bagView, shop: shopView, dex: dexView }[tab](bag));
    if (scroll) body.firstChild.scrollTop = scroll;
    if (was && !root.contains(document.activeElement)) (root.querySelector(`[data-f="${was}"]:not(:disabled)`) ?? root.querySelector(`[data-f="tab-${tab}"]`)).focus({ preventScroll: true });
  }
  return {
    mill, paint, get shown() { return !!root?.isConnected; },
    focusOn(f) { root?.isConnected && root.querySelector(`[data-f="${f}"]:not(:disabled)`)?.focus({ preventScroll: true }); },
    get tab() { return tab; }, set tab(t) { tab = t; },
    /** 放進 game.js 對話框的內容 */
    open(at) {
      if (at) tab = at; preload(MACHINE_ART);
      root = h("div.items", {}, h("header.items-head", {}, h("h2", {}, "道具 ", h("span", { lang: "en" }, "Items")), h("div.purse", {}), btn("close", "關閉", env.close, { cls: ".small" })),
        h("div.tabs", { role: "tablist", "aria-label": "道具", onkeydown: tabKeys }, TABS.map(([id, zh, en]) => h("button", { type: "button", role: "tab", id: `t-${id}`, "data-f": `tab-${id}`, onclick: () => go(id) }, h("span.dot", { "aria-label": "可以抽獎或開寶箱", hidden: true }), zh, h("span.en", { lang: "en" }, en)))),
        h("p.off-note.note.warn", { role: "status", hidden: true }, OFF_TEXT), h("div.items-body", { role: "tabpanel" }), h("p.items-foot.small.muted", {}, HOW));
      queueMicrotask(paint); return root;
    },
  };
}
