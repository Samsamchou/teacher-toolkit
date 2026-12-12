// 道具目錄與數值（前後端共用）。真正的判定只在後端。規格：rdq/RDQ-spec-items-20261212.md
// target：null＝直接使用；"own"＝選自己的一塊地；"far"＝選不相鄰的地
// aid：answer＝作答輔助（一題最多 1 個）；when：before＝出題前先準備、during＝出題後使用、both＝兩者都可以
export const ITEMS = {
  guava: { rarity: "common", set: "field", zh: "珍珠芭樂", en: "Pearl Guava", effect: "能量 +30", energy: 30 },
  pomelo: { rarity: "common", set: "field", zh: "白柚", en: "White Pomelo", effect: "能量 +60", energy: 60 },
  eggplant: { rarity: "common", set: "field", zh: "麻糬茄", en: "Mochi Eggplant", effect: "刪掉一個錯誤選項", aid: true, when: "during" },
  rice: { rarity: "common", set: "field", zh: "濁水米", en: "Zhuoshui Rice", effect: "下一題不扣能量", aid: true, when: "before" },
  bittermelon: { rarity: "common", set: "field", zh: "白玉苦瓜", en: "White Bitter Melon", effect: "下一題答錯時，能量全部退回", aid: true, when: "both" },
  bucket: { rarity: "common", set: "water", zh: "圳水桶", en: "Canal Water Bucket", effect: "把自己一塊地的體力補滿", target: "own" },
  monkeycard: { rarity: "common", set: "rail", zh: "獼猴換題卡", en: "Monkey Swap Card", effect: "換一題，不另外扣能量", aid: true, when: "during" },
  shield: { rarity: "uncommon", set: "water", zh: "圳水護盾", en: "Canal Shield", effect: "自己一塊地 24 小時不會被搶", target: "own", ms: 24 * 3600 * 1000 },
  ticket: { rarity: "uncommon", set: "rail", zh: "集集線火車票", en: "Jiji Line Ticket", effect: "挑戰一塊不相鄰的地", target: "far", ms: 24 * 3600 * 1000 },
  inkstone: { rarity: "uncommon", set: "rail", zh: "螺溪石硯", en: "Luoxi Inkstone", effect: "答錯時可以再選一次", aid: true, when: "both" },
  petals: { rarity: "uncommon", set: "rail", zh: "花旗木花瓣", en: "Pink Shower Petals", effect: "下一次佔領成功，多開一個寶箱" },
  scarf: { rarity: "uncommon", set: "water", zh: "跑水紅頭巾", en: "Water Run Scarf", effect: "接下來 3 題，答對的星星加倍", questions: 3 },
  honey: { rarity: "rare", set: "rail", zh: "龍眼蜜", en: "Longan Honey", effect: "下一次答對，傷害加倍", aid: true, when: "both" },
  blessing: { rarity: "rare", set: "water", zh: "水鈴的祝福", en: "Shuiling's Blessing", effect: "自己全部的地 2 小時不會被搶", ms: 2 * 3600 * 1000 },
  sluice: { rarity: "rare", set: "water", zh: "八堡圳開閘", en: "Open the Babao Canal", effect: "下一次佔領成功，旁邊一塊空地也變成自己的" },
};
export const RARITY = { common: { zh: "常見", weight: 70 }, uncommon: { zh: "少見", weight: 25 }, rare: { zh: "稀有", weight: 5 } };
export const ENVELOPE_PERCENT = 25;
export const ENVELOPES = [{ coins: 10, weight: 50 }, { coins: 20, weight: 30 }, { coins: 50, weight: 15 }, { coins: 100, weight: 5 }];
export const COIN = { zh: "柚子幣", en: "Pomelo Coin" };
export const PACKS = {
  small: { zh: "小包", price: 50, size: 3, only: "common", effect: "3 個常見道具" },
  medium: { zh: "中包", price: 120, size: 3, sure: "uncommon", effect: "3 個道具，至少 1 個少見" },
  large: { zh: "大包", price: 300, size: 3, sure: "rare", effect: "3 個道具，一定有 1 個稀有" },
};
export const SETS = {
  field: { zh: "田園套", hat: "strawhat", hatZh: "斗笠" }, water: { zh: "圳水套", hat: "redscarf", hatZh: "紅頭巾" },
  rail: { zh: "山林鐵道套", hat: "stationcap", hatZh: "站長帽" },
};
export const HATS = Object.values(SETS).map((s) => s.hat);
export const STARS_PER_DRAW = 5, DRAWS_PER_DAY = 10, MAX_STACK = 9, OVERFLOW_COINS = 10;
export const PITY = 10; // 連續 10 次沒有稀有，下一次一定是稀有
export const POMELO_MONTH = 12, POMELO_WEIGHT = 3; // 12 月白柚比較容易抽到（其他常見道具權重 1）
export const FRUIT_PER_DAY = 5; // 能量水果（芭樂＋白柚合計）每個台北日最多吃幾個；0＝不限
export const setItems = (set) => Object.keys(ITEMS).filter((id) => ITEMS[id].set === set);
