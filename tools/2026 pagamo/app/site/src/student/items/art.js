// 道具的圖、稀有度標籤、帽子小圖示。圖片用到才下載；沒有圖或下載失敗時，改用寫著中文名字的牌子
import { ITEMS, RARITY, COIN, PACKS, SETS } from "@shared/items.js";
import { h } from "../ui.js";

const BASE = import.meta.env?.BASE_URL ?? "/", NAME = { envelope: "紅包", coin: COIN.zh, "chest-closed": "寶箱", "chest-open": "寶箱", ...Object.fromEntries(Object.entries(PACKS).map(([k, p]) => [`pack-${k}`, p.zh])) };
export const nameOf = (id) => ITEMS[id]?.zh ?? NAME[id] ?? "";
export const srcOf = (id) => `${BASE}items/${id}.webp`;
export function art(id, cls = "") {
  const box = h(`span.art${cls ? "." + cls : ""}`, { "data-art": id, "aria-hidden": "true" }), img = h("img", { alt: "", draggable: false, decoding: "async" });
  img.addEventListener("error", () => { box.classList.add("noart"); img.replaceWith(h("span.noname", {}, nameOf(id))); });
  img.src = srcOf(id); box.append(img);
  return box;
}

/* ---------- 效果小圖：疊在道具圖的右下角 ---------- */
// 已經放進 public/items/badges/ 的檔名。圖還沒好就不要寫進來：沒寫的一律不畫，也不會去下載（主控台不會有錯誤）
export const BADGES_READY = new Set(["bolt", "bolt-back", "cross", "heart", "swap", "lock", "pin", "retry", "star", "hit", "land", "chest-closed"]);
const hours = (id) => `${ITEMS[id].ms / 3600000}h`;
const BADGE = {
  guava: ["bolt", `+${ITEMS.guava.energy}`], pomelo: ["bolt", `+${ITEMS.pomelo.energy}`], rice: ["bolt", "0"], bittermelon: ["bolt-back"], eggplant: ["cross"], bucket: ["heart"], monkeycard: ["swap"],
  shield: ["lock", hours("shield")], blessing: ["lock", hours("blessing")], ticket: ["pin"], inkstone: ["retry"], petals: ["chest-closed", "+1"], scarf: ["star", "×2"], honey: ["hit", "×2"], sluice: ["land", "+1"],
};
const badgeSrc = (name) => (name === "chest-closed" ? srcOf(name) : `${BASE}items/badges/${name}.webp`);
/** 道具圖＋效果小圖（背包、商店、圖鑑、獎品共用）。圖小於 60 px 時只有小圖、沒有字（CSS 決定） */
export function itemArt(id, cls = "") {
  const box = art(id, cls), [name, text] = BADGE[id] ?? [];
  if (!name || !BADGES_READY.has(name)) return box;
  const b = h("span.fxb", { "data-badge": name }, h("img", { alt: "", draggable: false, decoding: "async", src: badgeSrc(name) }), text && h("b", { lang: "en" }, text));
  b.firstChild.addEventListener("error", () => b.remove()); box.classList.add("has-fx"); box.append(b);
  return box;
}
const warm = new Map();
/** 先把動畫要用的圖下載好，播的時候才不會閃 */
export function preload(ids) { for (const id of ids) if (!warm.has(id)) { const i = new Image(); i.src = srcOf(id); warm.set(id, i); } }
export const MACHINE_ART = ["chest-closed", "chest-open", "envelope", "coin", ...Object.keys(ITEMS)];

export const rarityTag = (r) => h(`span.rar.${r}`, {}, RARITY[r].zh);
export const itemName = (id) => [h("b", {}, ITEMS[id].zh), h("span.en", { lang: "en" }, ITEMS[id].en)];

// 帽子：寫死在程式裡的向量圖
const HAT = {
  strawhat: '<path d="M2 22C9 19.5 12 9 16 6c4 3 7 13.5 14 16-4 3.2-24 3.2-28 0z" fill="#f3c65b" stroke="#7a4d0c" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 16.5c4 1.700 9 1.700 13 0" fill="none" stroke="#b3322a" stroke-width="2.2"/>',
  redscarf: '<path d="M6 19C5 10 10 6 16 6s11 4 10 13c-6-2.5-14-2.5-20 0z" fill="#e0443a" stroke="#6f1a14" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 19c6-2.5 14-2.5 20 0l-.4 3c-6-2.5-13.2-2.5-19.2 0z" fill="#b92f26" stroke="#6f1a14" stroke-width="1.4" stroke-linejoin="round"/><path d="M25.5 20l5 1.5-3 2 2.5 4-5-1.5z" fill="#e0443a" stroke="#6f1a14" stroke-width="1.5" stroke-linejoin="round"/>',
  stationcap: '<path d="M4 11c3-5 21-5 24 0l-3 6H7z" fill="#2c4f95" stroke="#12213f" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 16.5h18V21H7z" fill="#c8372d" stroke="#12213f" stroke-width="1.5"/><path d="M5 21c6-1.5 16-1.5 22 0-2 5.5-20 5.5-22 0z" fill="#1d2a44" stroke="#12213f" stroke-width="1.5" stroke-linejoin="round"/><circle cx="16" cy="14.5" r="3" fill="#ffd23f" stroke="#12213f" stroke-width="1.2"/>',
};
export const HAT_ZH = Object.fromEntries(Object.values(SETS).map((s) => [s.hat, s.hatZh]));
export function hatIcon(id, cls = "") {
  if (!HAT[id]) return null;
  const el = h(`span.hat${cls ? "." + cls : ""}`, { role: "img", "aria-label": HAT_ZH[id], title: HAT_ZH[id], "data-hat": id });
  el.innerHTML = `<svg viewBox="0 0 32 30" aria-hidden="true">${HAT[id]}</svg>`; // 不是外來文字
  return el;
}
