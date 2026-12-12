// 道具現在能不能用（只給畫面提示；真正的判定在後端）
import { ITEMS, RARITY } from "@shared/items.js";
import { ENERGY_MAX } from "@shared/rules.js";

export const OFF_TEXT = "老師先把道具關起來了。你的東西都還在，老師打開後就可以用。";
export const ORDER = Object.keys(ITEMS).sort((a, b) => Object.keys(RARITY).indexOf(ITEMS[a].rarity) - Object.keys(RARITY).indexOf(ITEMS[b].rarity));
/** 剩下多久：約 23 小時／35 分鐘／不到 1 分鐘 */
export const leftText = (ms) => (ms >= 5400000 ? `約 ${Math.round(ms / 3600000)} 小時` : ms >= 60000 ? `${Math.ceil(ms / 60000)} 分鐘` : "不到 1 分鐘");

/** 從背包使用時，不能用的原因；"" ＝可以用。ctx＝{energy, live(有沒有還沒答完的題目), blessUntil, now} */
export function whyNot(id, bag, { energy, live, blessUntil, now }) {
  const it = ITEMS[id];
  if (bag.off) return "老師先把道具關起來了。";
  if (!(bag.items[id] > 0)) return "你現在沒有這個道具。";
  if (it.energy && bag.fruitLeft === 0) return "今天的水果已經吃夠了，明天再吃吧。";
  if (it.energy) return energy >= ENERGY_MAX ? "能量已經滿了，等一下再吃。" : "";
  if (it.aid) {
    if (it.when === "during") return "作答的時候才能用，按鈕會出現在題目下面。";
    if (live) return "你還有一題沒答完，先回去答完再準備。";
    return bag.armed ? `已經準備了「${ITEMS[bag.armed].zh}」，下一題會先用它。` : "";
  }
  if (id === "ticket") return bag.pass?.until > now ? "你已經有一張火車票在用了，先去那塊地吧。" : "";
  if (id === "petals") return bag.extraChest ? "效果還在，下一次佔領會多開一個寶箱。" : "";
  if (id === "sluice") return bag.openGate ? "效果還在，下一次佔領就會開閘。" : "";
  if (id === "scarf") return bag.starBoost > 0 ? `效果還在，還有 ${bag.starBoost} 題星星加倍。` : "";
  if (id === "blessing") return blessUntil > now ? `祝福還在，剩下${leftText(blessUntil - now)}。` : "";
  return "";
}
/** 按鈕上的字 */
export const useLabel = (id) => (ITEMS[id].aid && ITEMS[id].when !== "during" ? "準備好，下一題用" : ITEMS[id].target ? "選一塊地" : "使用");
/** 用完以後的提示 */
export function usedText(id) {
  const it = ITEMS[id], n = `用了${it.zh}：`;
  if (it.energy) return `${n}能量 +${it.energy}！`;
  if (it.aid) return `${it.zh}準備好了，下一題會自動使用。`;
  return { ticket: "火車票蓋好章了！24 小時內，這塊地不用相鄰也能挑戰。", shield: `${n}這塊地 24 小時不會被搶。`, bucket: `${n}這塊地的體力補滿了。` }[id] ?? `${n}${it.effect}。`;
}
/** 正在作用的效果 → [{id, short(小標籤), full(說明)}] */
export function effects(bag, blessUntil, now) {
  const out = [], add = (id, short, full) => out.push({ id, short, full });
  if (blessUntil > now) add("blessing", leftText(blessUntil - now), `全部的地都受到保護，剩下${leftText(blessUntil - now)}`);
  if (bag.armed) add(bag.armed, "下一題", `下一題使用：${ITEMS[bag.armed].effect}`);
  if (bag.starBoost > 0) add("scarf", `${bag.starBoost} 題`, `星星加倍，還有 ${bag.starBoost} 題`);
  if (bag.extraChest) add("petals", "下次佔領", "下一次佔領，多開一個寶箱");
  if (bag.openGate) add("sluice", "下次佔領", "下一次佔領，旁邊一塊空地也變成你的");
  if (bag.pass?.until > now) add("ticket", leftText(bag.pass.until - now), `火車票：去地圖上有車票的那一格，剩下${leftText(bag.pass.until - now)}`);
  return out;
}
