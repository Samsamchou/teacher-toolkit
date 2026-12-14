// 二水怪獸小遊戲的數值（前後端共用）。規格：rdq/RDQ-spec-3d-visual-minigame-20261214.md
// 佔領或升級成功後出現；不答題、只考反應；輸贏都不影響土地。獎勵只有後端能發。
export const MINI_MONSTERS = ["ink_slime", "gear_gremlin", "paddy_frog"]; // 一般怪獸：電腦隨機出一隻
export const MINI_BOSSES = ["boss_dragon", "boss_serpent"]; // 魔王：升到最高級，或搶回自己被搶走的地
export const MINI_NAMES = {
  ink_slime: { zh: "墨水史萊姆", en: "Ink Slime" }, gear_gremlin: { zh: "齒輪小妖", en: "Gear Gremlin" }, paddy_frog: { zh: "稻田蛙", en: "Paddy Frog" },
  boss_dragon: { zh: "蒸汽鐵龍", en: "Steam Dragon" }, boss_serpent: { zh: "水圳龍王", en: "Canal Serpent King" },
};
export const MINI_LIMIT_MS = 25000, MINI_BOSS_LIMIT_MS = 35000; // 一場最多玩多久（老師 12/14 指定）
export const MINI_PER_DAY = 3; // 每人每天前 3 場有獎勵（輸贏都算一場，略過不算）
export const MINI_OPEN_MS = 3 * 60 * 1000; // 佔領／升級後多久內可以開始
export const MINI_MIN_MS = 2500; // 比這個還快就說「贏了」＝不可能，拒絕
export const MINI_GRACE_MS = 30000; // 下載怪獸、預備動畫、網路延遲的寬限
export const MINI_ENVELOPE_PERCENT = 50; // 一般怪獸的獎勵：一半機率紅包，一半機率道具
export const MINI_BOSS_RARE_PERCENT = 30; // 魔王一定給道具：30% 稀有，其餘少見
