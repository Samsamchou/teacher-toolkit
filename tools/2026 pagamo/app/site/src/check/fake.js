// 假的全班領地：28 位同學各自從出生點往外長，讓檢查時的地圖跟真的上課一樣滿
import { SPAWNS, ownable } from "@shared/world.js";
import { key, neighbors } from "@shared/hex.js";
import { AVATARS } from "@shared/rules.js";

export function fakeClass(seats = 28, each = 14) {
  const tiles = new Map(), players = new Map(), lists = [];
  const take = (seat, q, r) => {
    const k = key(q, r), n = lists[seat].length;
    tiles.set(k, { q, r, owner: `demo_${seat}`, seat, level: n === 0 ? 3 : 1 + ((q * 7 + r * 13 + 400) % 9 === 0 ? 1 : 0), hits: {}, updatedAt: 0 });
    lists[seat].push([q, r]);
  };
  for (let s = 1; s <= seats; s++) {
    lists[s] = []; const p = SPAWNS[s];
    take(s, p.q, p.r); for (const [q, r] of neighbors(p.q, p.r)) take(s, q, r);
  }
  for (let round = 7; round < each; round++) for (let s = 1; s <= seats; s++) {
    const next = lists[s].flatMap(([q, r]) => neighbors(q, r)).find(([q, r]) => ownable(q, r) && !tiles.has(key(q, r)));
    if (next) take(s, ...next);
  }
  for (let s = 1; s <= seats; s++) players.set(`demo_${s}`, {
    sid: "", seat: s, avatar: AVATARS[s % AVATARS.length], energy: 150, energyAt: Date.now(), tiles: lists[s].length, correct: 0, answered: 0, joinedAt: 0, home: { ...SPAWNS[s] }, sv: 1,
  });
  return { tiles, players, me: "demo_1", mine: lists[1] };
}
