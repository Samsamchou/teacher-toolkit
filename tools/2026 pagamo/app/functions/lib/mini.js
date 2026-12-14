// 小遊戲的純規則：獎勵、每天場數。不碰資料庫；亂數由外面傳進來的 randomInt(n) → 0…n-1
import { RARITY, ENVELOPES } from "../shared/items.js";
import { MINI_PER_DAY, MINI_ENVELOPE_PERCENT, MINI_BOSS_RARE_PERCENT } from "../shared/mini.js";
import { addItem, rollItem, pickWeighted, taipeiDay } from "./items.js";

/** 今天已經算進去幾場（換日就歸零） */
export const playedToday = (m, now) => (m?.day === taipeiDay(now) ? m.played ?? 0 : 0);
export const rewardLeft = (m, now) => Math.max(0, MINI_PER_DAY - playedToday(m, now));
/** 挑戰成功的獎勵（直接改 bag）：一般＝紅包或道具；魔王＝少見以上的道具 */
export function miniPrize(bag, boss, now, randomInt) {
  if (!boss && randomInt(100) < MINI_ENVELOPE_PERCENT) {
    const coins = pickWeighted(ENVELOPES.map((e) => [e.coins, e.weight]), randomInt);
    bag.coins += coins;
    return { kind: "envelope", coins };
  }
  const rarity = boss ? (randomInt(100) < MINI_BOSS_RARE_PERCENT ? "rare" : "uncommon") : pickWeighted(Object.entries(RARITY).map(([k, v]) => [k, v.weight]), randomInt);
  return addItem(bag, rollItem(rarity, now, randomInt), now);
}
