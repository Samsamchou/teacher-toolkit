// 道具的純規則：抽獎機率、保底、每日上限、堆疊、套組。不碰資料庫；亂數一律由外面傳進來的 randomInt(n) → 0…n-1
import { ITEMS, RARITY, ENVELOPE_PERCENT, ENVELOPES, PACKS, SETS, STARS_PER_DRAW, DRAWS_PER_DAY, MAX_STACK, OVERFLOW_COINS,
  PITY, FRUIT_PER_DAY, POMELO_MONTH, POMELO_WEIGHT, setItems } from "../shared/items.js";
import { fail } from "./errors.js";

const KEEP_OPS = 20; // 記住最近幾個動作編號，舊的重送不會再做一次
const TAIPEI = 8 * 3600 * 1000; // 台灣沒有日光節約時間
export const taipeiDay = (now) => new Date(now + TAIPEI).toISOString().slice(0, 10);
const taipeiMonth = (now) => Number(taipeiDay(now).slice(5, 7));

const num = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
const known = (m) => Object.fromEntries(Object.entries(m ?? {}).filter(([id, n]) => Object.hasOwn(ITEMS, id) && n > 0));
/** 資料庫讀到的背包 → 補齊欄位（還沒有背包的舊學生＝全部是 0） */
export function loadBag(raw, me) {
  const b = raw ?? {};
  return { uid: me.uid, classDoc: me.classDoc, stars: num(b.stars), coins: num(b.coins), chests: num(b.chests), items: known(b.items), seen: known(b.seen),
    pity: num(b.pity), drawDay: b.drawDay ?? "", draws: num(b.draws), fruitDay: b.fruitDay ?? "", fruits: num(b.fruits), armed: b.armed ?? null, extraChest: b.extraChest === true, openGate: b.openGate === true,
    starBoost: num(b.starBoost), pass: b.pass ?? null, hat: b.hat ?? null, last: b.last ?? null, ops: Array.isArray(b.ops) ? b.ops : [] };
}
export const hatsOf = (seen) => Object.keys(SETS).filter((s) => setItems(s).every((id) => seen[id])).map((s) => SETS[s].hat);
export const passOf = (bag, now) => (bag.pass?.until > now ? bag.pass : null);
export const drawsLeft = (bag, now) => Math.max(0, DRAWS_PER_DAY - (bag.drawDay === taipeiDay(now) ? bag.draws : 0));
/** 今天還能吃幾個能量水果；null＝不限 */
export const fruitLeft = (bag, now, limit = FRUIT_PER_DAY) => (limit > 0 ? Math.max(0, limit - (bag.fruitDay === taipeiDay(now) ? bag.fruits : 0)) : null);
/** 吃一個能量水果：算進今天的次數，超過就拒絕。不限的時候也照樣記，之後改回有上限才會準 */
export function eatFruit(bag, now, limit = FRUIT_PER_DAY) {
  if (fruitLeft(bag, now, limit) === 0) throw fail("fruit-limit", { limit });
  const day = taipeiDay(now);
  bag.fruits = (bag.fruitDay === day ? bag.fruits : 0) + 1; bag.fruitDay = day;
}
/** 給學生自己看的背包。pityLeft＝再幾次沒抽到稀有就保底；0＝下一次一定是稀有 */
export function bagView(bag, now, off, fruitLimit = FRUIT_PER_DAY) {
  const { stars, coins, chests, items, seen, armed, extraChest, openGate, starBoost, hat } = bag;
  return { stars, coins, chests, items: { ...items }, seen: { ...seen }, drawsLeft: drawsLeft(bag, now), fruitLeft: fruitLeft(bag, now, fruitLimit), pityLeft: Math.max(0, PITY - bag.pity), armed, extraChest, openGate,
    starBoost, pass: passOf(bag, now), hat, hats: hatsOf(seen), off: !!off };
}

// rows＝[[值, 權重]…]
export function pickWeighted(rows, randomInt) {
  let n = randomInt(rows.reduce((s, [, w]) => s + w, 0));
  for (const [v, w] of rows) if ((n -= w) < 0) return v;
  return rows.at(-1)[0];
}
const rollRarity = (randomInt) => pickWeighted(Object.entries(RARITY).map(([k, v]) => [k, v.weight]), randomInt);
export function rollItem(rarity, now, randomInt) {
  const ids = Object.keys(ITEMS).filter((id) => ITEMS[id].rarity === rarity);
  return pickWeighted(ids.map((id) => [id, id === "pomelo" && taipeiMonth(now) === POMELO_MONTH ? POMELO_WEIGHT : 1]), randomInt);
}
/** 放進背包並登記圖鑑；已經有 9 個就換成柚子幣 */
export function addItem(bag, id, now) {
  const have = bag.items[id] ?? 0, overflow = have >= MAX_STACK;
  if (overflow) bag.coins += OVERFLOW_COINS; else bag.items[id] = have + 1;
  bag.seen[id] ??= now;
  return { kind: "item", id, rarity: ITEMS[id].rarity, overflow };
}
export function takeItem(bag, id) {
  if (!(bag.items[id] > 0)) throw fail("no-item");
  if (--bag.items[id] === 0) delete bag.items[id];
}
/** 沒用掉的道具還給學生：先放回「準備好」，那裡有東西就放回背包 */
export function giveBack(bag, id) {
  if (!bag.armed) bag.armed = id; else bag.items[id] = Math.min(MAX_STACK, (bag.items[id] ?? 0) + 1);
}

/** 抽一次（星星或寶箱）：先扣費用，再決定獎品 */
export function draw(bag, source, now, randomInt) {
  if (source === "chest") {
    if (bag.chests < 1) throw fail("no-chest");
    bag.chests--;
  } else {
    if (!drawsLeft(bag, now)) throw fail("daily-limit");
    if (bag.stars < STARS_PER_DRAW) throw fail("no-stars");
    const day = taipeiDay(now);
    bag.stars -= STARS_PER_DRAW; bag.draws = (bag.drawDay === day ? bag.draws : 0) + 1; bag.drawDay = day;
  }
  const sure = bag.pity >= PITY; // 連續 10 次沒有稀有：這一次一定是稀有道具，不會是紅包
  if (!sure && randomInt(100) < ENVELOPE_PERCENT) {
    const coins = pickWeighted(ENVELOPES.map((e) => [e.coins, e.weight]), randomInt);
    bag.coins += coins; bag.pity++;
    return { kind: "envelope", coins };
  }
  const rarity = sure ? "rare" : rollRarity(randomInt);
  bag.pity = rarity === "rare" ? 0 : bag.pity + 1;
  return addItem(bag, rollItem(rarity, now, randomInt), now);
}
/** 買道具包：保證的那一個放最後開；不看也不改保底 */
export function openPack(bag, name, now, randomInt) {
  if (!Object.hasOwn(PACKS, name)) throw fail("bad-item");
  const pack = PACKS[name];
  if (bag.coins < pack.price) throw fail("no-coins");
  bag.coins -= pack.price;
  return Array.from({ length: pack.size }, (_, i) =>
    addItem(bag, rollItem(pack.only ?? (pack.sure && i === pack.size - 1 ? pack.sure : rollRarity(randomInt)), now, randomInt), now));
}

/** 重送的動作：同一個編號＋同樣內容 → 回傳上次結果；編號用過但內容不同，或是更早的動作 → 拒絕，不會再做一次 */
export function replayOf(bag, opId, sig) {
  if (bag.last?.opId === opId && bag.last.sig === sig) return bag.last.result;
  if (bag.last?.opId === opId || bag.ops.includes(opId)) throw fail("op-used");
  return null;
}
export function remember(bag, opId, name, sig, result) {
  bag.last = { opId, name, sig, result };
  bag.ops = [...bag.ops, opId].slice(-KEEP_OPS);
}

/** 答完一題之後的獎勵（直接改 bag）。free＝佔領的地旁邊的空地 [[q,r]…] */
export function rewardOf(bag, { correct, captured, free, base = 1 }, randomInt) {
  let stars = 0, chests = 0, bonusTile = null;
  if (correct) stars = base * (bag.starBoost > 0 ? 2 : 1); // base＝這個題型給幾顆（填充最多）
  if (bag.starBoost > 0) bag.starBoost--; // 頭巾算「題數」，答錯也算一題
  if (captured) {
    chests = bag.extraChest ? 2 : 1; bag.extraChest = false;
    if (bag.openGate && free.length) {
      const [q, r] = free[randomInt(free.length)];
      bonusTile = { q, r }; bag.openGate = false; // 旁邊沒有空地就留著，下次再用
    }
  }
  bag.stars += stars; bag.chests += chests;
  return { stars, chests, bonusTile };
}
