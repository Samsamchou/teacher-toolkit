import test from "node:test";
import assert from "node:assert/strict";
import { TILES, SPAWNS, LANDMARKS, CROSSINGS, RAIL_PATH, CANAL_PATH, ownable } from "../shared/world.js";
import { key, neighbors, distance, axialToOffset, hexToWorld } from "../shared/hex.js";
import { COLS, ROWS } from "../shared/rules.js";

const TYPES = new Set("grass farm forest hill sakura bike canal river rail landmark bridge".split(" "));
const cluster = (p) => [[p.q, p.r], ...neighbors(p.q, p.r)];

test("地圖是完整的 32×28，型別都合法", () => {
  assert.equal(TILES.size, COLS * ROWS);
  for (const [k, t] of TILES) {
    assert.equal(k, key(t.q, t.r)); assert.ok(TYPES.has(t.type), t.type);
    const [c, r] = axialToOffset(t.q, t.r); assert.ok(c >= 0 && c < COLS && r >= 0 && r < ROWS);
  }
  for (const t of TYPES) assert.ok([...TILES.values()].some((x) => x.type === t), `缺少 ${t}`);
});

test("ownable：水、鐵路、景點、地圖外都不能占", () => {
  assert.equal(ownable(999, 999), false); assert.equal(ownable(-1, 0), false);
  for (const t of TILES.values())
    assert.equal(ownable(t.q, t.r), !["canal", "river", "rail", "landmark"].includes(t.type));
});

test("所有可占領的格子連成一塊", () => {
  const own = [...TILES.values()].filter((t) => ownable(t.q, t.r));
  const seen = new Set([key(own[0].q, own[0].r)]), stack = [own[0]];
  while (stack.length) {
    const t = stack.pop();
    for (const [q, r] of neighbors(t.q, t.r)) if (ownable(q, r) && !seen.has(key(q, r))) { seen.add(key(q, r)); stack.push({ q, r }); }
  }
  assert.equal(seen.size, own.length);
});

test("30 個出生點：7 格都可占、互不重疊、旁邊有空格", () => {
  assert.equal(SPAWNS.length, 31); assert.equal(SPAWNS[0], null);
  const used = new Set();
  for (let i = 1; i <= 30; i++) for (const [q, r] of cluster(SPAWNS[i])) {
    assert.ok(ownable(q, r), `${i}號 ${q},${r}`); assert.ok(!used.has(key(q, r)), `${i}號重疊`); used.add(key(q, r));
  }
  for (let i = 1; i <= 30; i++) {
    const free = new Set(cluster(SPAWNS[i]).flatMap(([q, r]) => neighbors(q, r)).filter(([q, r]) => ownable(q, r) && !used.has(key(q, r))).map(([q, r]) => key(q, r)));
    assert.ok(free.size >= 3, `${i}號只有 ${free.size} 個空格`);
  }
});

test("10 個景點：7 格都是 landmark、互不重疊、說明齊全", () => {
  assert.equal(LANDMARKS.length, 10);
  const used = new Set();
  for (const l of LANDMARKS) {
    for (const f of ["id", "zh", "en", "model", "factZh", "factEn"]) assert.ok(l[f], `${l.id}.${f}`);
    assert.ok(Number.isFinite(l.size) && Number.isFinite(l.rotY));
    for (const [q, r] of cluster(l)) { assert.equal(TILES.get(key(q, r))?.type, "landmark"); assert.ok(!used.has(key(q, r))); used.add(key(q, r)); }
  }
  assert.equal(new Set(LANDMARKS.map((l) => l.id)).size, 10);
});

test("相對方位與真實二水相同", () => {
  const p = Object.fromEntries(LANDMARKS.map((l) => { const [x, z] = hexToWorld(l.q, l.r); return [l.id, { x, z }]; }));
  const north = (a, b) => assert.ok(p[a].z < p[b].z, `${a} 應在 ${b} 北邊`), west = (a, b) => assert.ok(p[a].x < p[b].x, `${a} 應在 ${b} 西邊`);
  for (const [a, b] of [["fengbo", "waterpark"], ["waterpark", "station"], ["station", "market"], ["market", "school"], ["school", "library"], ["post", "library"], ["library", "lintemple"], ["yuanquan", "lintemple"], ["fengbo", "station"]]) north(a, b);
  for (const [a, b] of [["post", "market"], ["market", "station"], ["library", "school"], ["school", "station"], ["station", "fengbo"], ["station", "yuanquan"], ["yuanquan", "lintemple"], ["lintemple", "baobao"]]) west(a, b);
});

test("鐵路與水圳連續，跨越點兩側都可走", () => {
  for (const path of [RAIL_PATH, CANAL_PATH]) for (let i = 1; i < path.length; i++)
    assert.equal(distance([path[i - 1].q, path[i - 1].r], [path[i].q, path[i].r]), 1);
  for (const p of RAIL_PATH) assert.ok(["rail", "bridge"].includes(TILES.get(key(p.q, p.r)).type));
  for (const p of CANAL_PATH) assert.ok(["canal", "bridge"].includes(TILES.get(key(p.q, p.r)).type));
  for (const [k, under] of CROSSINGS) {
    const t = TILES.get(k); assert.equal(t.type, "bridge");
    assert.ok((under === "rail" ? RAIL_PATH : CANAL_PATH).some((p) => key(p.q, p.r) === k), k);
    // 移除跨越點後，兩側的可占鄰格至少分成兩群
    const own = neighbors(t.q, t.r).filter(([q, r]) => ownable(q, r)).map(([q, r]) => key(q, r));
    let groups = 0; const left = new Set(own);
    while (left.size) { groups++; const st = [[...left][0]]; left.delete(st[0]);
      while (st.length) { const [q, r] = st.pop().split("_").map(Number); for (const [a, b] of neighbors(q, r)) if (left.delete(key(a, b))) st.push(key(a, b)); } }
    assert.ok(groups >= 2, `${k} 沒有連接兩側`);
  }
});
