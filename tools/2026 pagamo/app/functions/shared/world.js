// 二水小鎮地圖（純資料＋純函式，前後端共用；北＝−z＝row 小，東＝+x＝col 大）。
// 真實的鎮中心很擠，這裡把距離拉開，但保留相對方位。
import { key, neighbors, offsetToAxial, axialToOffset, distance } from "./hex.js";
import { COLS, ROWS } from "./rules.js";

const ax = (col, row) => { const [q, r] = offsetToAxial(col, row); return { q, r }; };
const inMap = (q, r) => { const [c, w] = axialToOffset(q, r); return c >= 0 && c < COLS && w >= 0 && w < ROWS; };

// 兩格之間的六角直線
function hexLine(a, b) {
  const n = distance([a.q, a.r], [b.q, b.r]), out = [];
  for (let i = 0; i <= n; i++) {
    const t = n ? i / n : 0, q = a.q + (b.q - a.q) * t + 1e-6, r = a.r + (b.r - a.r) * t + 2e-6, s = -q - r;
    let rq = Math.round(q), rr = Math.round(r); const rs = Math.round(s);
    const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
    out.push({ q: rq + 0, r: rr + 0 });
  }
  return out;
}
// 折線 [col,row]… → 連續六角路徑
function path(points) {
  const out = [];
  for (let i = 1; i < points.length; i++)
    for (const p of hexLine(ax(...points[i - 1]), ax(...points[i])))
      if (!out.length || out.at(-1).q !== p.q || out.at(-1).r !== p.r) out.push(p);
  return out;
}

// 鐵路：縱貫線由北邊進二水車站，集集線由車站往東南經源泉、再往東
export const RAIL_PATH = path([[12, 0], [12, 4], [14, 8], [15, 11], [19, 14], [24, 14], [27, 13], [31, 12]]);
// 八堡圳：東南方引水口 → 往西
export const CANAL_PATH = path([[30, 21], [28, 20], [25, 19], [19, 19], [15, 21], [10, 21], [5, 20], [0, 21]]);
// 跨越點（平交道／橋），type 都是 bridge，可以占領
const RAIL_CROSS = [[12, 2], [13, 7], [15, 11], [17, 13], [21, 14], [26, 13], [29, 13]];
const CANAL_CROSS = [[2, 21], [7, 20], [13, 21], [18, 19], [22, 19], [27, 20]];

// 景點：中心＋周圍 6 格。size＝建築水平最長邊（世界單位）、rotY＝弧度（0＝正面朝南 +z）、
// at＝[x,z] 離中心的偏移、sy＝高度倍率；parts＝同一園區的其他模型（欄位意思相同）
const L = (id, zh, en, model, col, row, size, rotY, factZh, factEn, { at = [0, 0], sy = 1, parts = [] } = {}) =>
  ({ id, zh, en, model, ...ax(col, row), size, rotY, x: at[0], z: at[1], sy, factZh, factEn, parts });
const PI = Math.PI;
export const LANDMARKS = [
  // 車站與月台同向（鐵路在東側），正面朝西南的街道；CT278 蒸汽火車停在站旁
  L("station", "二水車站", "Ershui Station", "bld_station", 12, 9, 3.15, -PI / 3,
    "集集線的起點就是二水車站。", "The Jiji Line starts at Ershui Station.",
    { at: [0.62, -0.36], sy: 1.3, parts: [{ model: "steam_locomotive", x: -0.72, z: 0.78, size: 1.7, rotY: PI / 6, sy: 1 }] }),
  L("school", "二水國小", "Ershui Elementary School", "bld_school", 11, 14, 3.3, 0,
    "我們的學校二水國小在 1902 年創校。", "Our school, Ershui Elementary School, opened in 1902.", // 老師 2026-12-12 確認 1902 年創校
    { at: [0, -0.95], sy: 1.35, parts: [{ model: "bld_school_gym", x: 0.98, z: 0.45, size: 1.4, rotY: 0, sy: 1.1 }, { model: "bld_school_gate", x: -0.6, z: 1.35, size: 0.95, rotY: 0, sy: 1 }] }),
  L("waterpark", "二八水水公園", "Erbashui Water Park", "bld_waterpark", 7, 6, 2.95, 0,
    "二八水是二水的舊地名。", "Erbashui is an old name for Ershui."),
  L("library", "二水圖書館", "Ershui Library", "bld_library", 9, 18, 2.4, 0.12,
    "在圖書館可以看書，也可以借書。", "You can read and borrow books at the library."),
  L("post", "二水郵局", "Ershui Post Office", "bld_post", 4, 15, 2.4, 0.15,
    "在郵局可以寄信和寄包裹。", "You can send letters and parcels at the post office."),
  L("market", "二水超市", "Ershui Supermarket", "bld_market", 6, 11, 2.5, 0.1,
    "在超市可以買水果和牛奶。", "You can buy fruit and milk at the supermarket."),
  L("fengbo", "豐柏廣場", "Fengbo Square", "bld_fengbo", 16, 3, 3.2, 0,
    "附近的山上住著臺灣獼猴。", "Formosan macaques live in the hills nearby."),
  L("yuanquan", "源泉國小", "Yuanquan Elementary School", "bld_yuanquan", 21, 17, 3.1, 0,
    "源泉國小在集集線鐵路附近。", "This school is near the Jiji Line."),
  L("lintemple", "林先生廟", "Temple of Mr. Lin", "bld_lintemple", 23, 21, 3.1, 0,
    "這座廟紀念教大家引水開圳的林先生。", "This temple honors Mr. Lin. He helped build the Babao Canal."),
  L("baobao", "八堡圳公園", "Babao Canal Park", "bld_baobao", 28, 17, 3.1, 0,
    "八堡圳在 1719 年完工。", "The Babao Canal was finished in 1719."),
];

// 濁水溪北岸的 row（依 col 變化；東邊靠近引水口）
const riverTop = (col) => Math.round(25 - Math.max(0, col - 22) * 0.42 + Math.sin(col * 0.55) * 0.5);
const hash = (c, r) => { const s = Math.sin(c * 127.1 + r * 311.7) * 43758.5453; return s - Math.floor(s); };

function baseType(col, row) {
  if (row >= riverTop(col)) return "river";
  const hill = (col - 18) * 0.55 - row + 4 + Math.sin(col * 0.9) * 0.8; // 東北方八卦山脈
  if (hill > 2.2) return hash(col, row) < 0.3 ? "forest" : "hill";
  if (hill > 0.4) return "forest";
  if (row > 21) return hash(col, row) < 0.8 ? "farm" : "grass"; // 圳南田區
  if (col <= 3 || (col <= 11 && row <= 3)) return hash(col, row) < 0.75 ? "farm" : "grass";
  if (col >= 13 && col <= 18 && row >= 15) return hash(col, row) < 0.6 ? "farm" : "grass";
  if (col >= 17 && row >= 9 && row <= 12) return hash(col, row) < 0.45 ? "farm" : "grass";
  const n = hash(col + 9, row + 4);
  return n < 0.1 ? "forest" : n < 0.2 ? "farm" : "grass";
}

export const TILES = new Map();
/** 跨越點的下方是什麼：key → "rail" | "canal" */
export const CROSSINGS = new Map();
const put = (q, r, type) => { if (inMap(q, r)) TILES.set(key(q, r), { q, r, type }); };
const typeAt = (q, r) => TILES.get(key(q, r))?.type;

for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
  const { q, r } = ax(col, row); put(q, r, baseType(col, row));
}
for (const p of CANAL_PATH) put(p.q, p.r, "canal");
for (const p of RAIL_PATH) put(p.q, p.r, "rail");
for (const l of LANDMARKS) { put(l.q, l.r, "landmark"); for (const [q, r] of neighbors(l.q, l.r)) put(q, r, "landmark"); }
for (const [list, under] of [[RAIL_CROSS, "rail"], [CANAL_CROSS, "canal"]])
  for (const [col, row] of list) { const { q, r } = ax(col, row); put(q, r, "bridge"); CROSSINGS.set(key(q, r), under); }
// 自行車道沿著集集線南側；源泉附近的鐵路兩旁種花旗木
const soft = new Set(["grass", "farm", "forest"]);
export const BIKE_PATH = [];
for (const p of RAIL_PATH) {
  const [col, row] = axialToOffset(p.q, p.r);
  if (row < 9) continue;
  for (const [q, r] of [[p.q - 1, p.r + 1], [p.q, p.r + 1]])
    if (soft.has(typeAt(q, r))) { put(q, r, "bike"); BIKE_PATH.push({ q, r }); }
  if (col >= 17 && col <= 27)
    for (const [q, r] of [[p.q, p.r - 1], [p.q + 1, p.r - 1]]) if (soft.has(typeAt(q, r))) put(q, r, "sakura");
}

const BLOCKED = new Set(["canal", "river", "rail", "landmark"]);
export const ownable = (q, r) => { const t = TILES.get(key(q, r)); return !!t && !BLOCKED.has(t.type); };

// 1–30 號的出生點 [col,row]（離線排好後固定，順序已打散）
const SPAWN_LIST = [
  [14, 2], [1, 9], [4, 23], [24, 2], [9, 1], [25, 16], [4, 7], [25, 10], [12, 18], [5, 2],
  [3, 18], [30, 15], [2, 14], [21, 22], [8, 23], [1, 3], [8, 14], [11, 6], [30, 10], [20, 1],
  [17, 17], [16, 9], [10, 10], [26, 21], [20, 8], [13, 23], [13, 13], [30, 6], [22, 12], [24, 6],
];
export const SPAWNS = [null, ...SPAWN_LIST.map(([c, r]) => ax(c, r))];
