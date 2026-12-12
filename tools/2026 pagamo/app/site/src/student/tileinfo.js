// 這一格能做什麼（只給畫面提示；真正的判定在後端）
import { key, neighbors, distance } from "@shared/hex.js";
import { TILES, LANDMARKS, ownable } from "@shared/world.js";
import { maxHp, energyNow, TILE_HP, HIT, MAX_LEVEL, ENERGY_COST, PROTECT_DAYS, PROTECT_TILES, ENERGY_FULL_MS, ENERGY_MAX } from "@shared/rules.js";
import { toMs } from "./ui.js";
import { leftText } from "./items/rules.js";

export const TERRAIN = {
  grass: ["草地", "Grassland"], farm: ["農田", "Farm"], forest: ["樹林", "Forest"], hill: ["八卦山丘", "Hill"],
  sakura: ["花旗木步道", "Blossom path"], bike: ["自行車道", "Bike path"], bridge: ["橋", "Bridge"],
  canal: ["八堡圳", "Babao Canal"], river: ["濁水溪", "Zhuoshui River"], rail: ["鐵路", "Railway"], landmark: ["景點", "Landmark"],
};
export const MODE = {
  claim: { zh: "佔領空地", en: "Claim", verb: "答題佔領" },
  attack: { zh: "挑戰同學的地", en: "Challenge", verb: "答題挑戰" },
  train: { zh: "訓練自己的地", en: "Train", verb: "答題訓練" },
};
const landmarkByTile = new Map();
for (const l of LANDMARKS) for (const [q, r] of [[l.q, l.r], ...neighbors(l.q, l.r)]) landmarkByTile.set(key(q, r), l);
export const landmarkAt = (q, r) => landmarkByTile.get(key(q, r)) || null;

export const MS_PER_ENERGY = ENERGY_FULL_MS / ENERGY_MAX;
export const energyWait = (p, now) => { // 還要多久才夠答一題
  const need = ENERGY_COST - p.energy;
  return need <= 0 ? 0 : Math.max(0, toMs(p.energyAt) + need * MS_PER_ENERGY - now);
};

// 保護中：加入未滿 3 天，或只剩起始的土地
export function protection(p, now) {
  if (!p) return null;
  const left = toMs(p.joinedAt) + PROTECT_DAYS * 864e5 - now;
  if (left > 0) return `這位同學剛加入，還在保護期（約再 ${left > 864e5 ? Math.ceil(left / 864e5) + " 天" : Math.ceil(left / 36e5) + " 小時"}）。`;
  if (p.blessUntil > now) return `水鈴的祝福保護著這位同學的地（再${leftText(p.blessUntil - now)}）。`;
  return p.tiles <= PROTECT_TILES ? `這位同學只有 ${p.tiles} 塊地，受到保護，不能挑戰。` : null;
}

// → { mode, ok, why, code, level, hp, maxHp, owner, seat, terrain, landmark }
export function describe(state, q, r, now) {
  const k = key(q, r), type = TILES.get(k)?.type;
  if (!type) return null;
  const base = { q, r, type, terrain: TERRAIN[type] || ["土地", "Land"], landmark: landmarkAt(q, r) };
  if (!ownable(q, r)) return { ...base, ok: false, code: "not-ownable",
    why: type === "landmark" ? "" : type === "river" ? "這裡是濁水溪，不能佔領。" : `這裡是${base.terrain[0]}，不能佔領。找橋或平交道就能走到對面！` };
  const t = state.tiles.get(k), mine = !!t?.owner && t.owner === state.uid;
  const mode = mine ? "train" : t?.owner ? "attack" : "claim", level = t?.level ?? 1;
  const max = mine ? TILE_HP : maxHp(level), hp = Math.max(0, max - (t?.hits?.[state.uid] ?? 0));
  const out = { ...base, mode, level, hp, maxHp: max, owner: t?.owner ?? null, seat: t?.seat ?? null, left: Math.ceil(hp / HIT), ok: true, why: "" };
  const no = (code, why, more) => ({ ...out, ok: false, code, why, ...more });
  out.shieldLeft = t?.owner && t.shieldUntil > now ? t.shieldUntil - now : 0;
  // 這塊地現在能不能被挑戰（距離以外的原因）
  const guard = () => { if (mode !== "attack") return null; if (out.shieldLeft) return ["shielded", `這塊地有圳水護盾，還有${leftText(out.shieldLeft)}，現在不能搶。`]; const why = protection(state.players.get(t.owner), now); return why ? ["protected", why] : null; };
  const pass = state.pass?.(), byPass = !!pass && pass.q === q && pass.r === r; // 火車票：這一格不用相鄰
  out.byPass = byPass;
  if (mine && level >= MAX_LEVEL) return no("max-level", "這塊地已經是最高的 5 級，很厲害！去別的地方看看吧。");
  if (!mine && !byPass && !neighbors(q, r).some(([a, b]) => ownable(a, b) && state.tiles.get(key(a, b))?.owner === state.uid))
    return no("not-adjacent", "這裡離你的領地太遠了。要選「緊貼著你的領地」的格子。", { ticketOk: !guard() });
  const g = guard(); if (g) return no(...g);
  const me = state.players.get(state.uid);
  if (me && !state.freeNext?.() && energyNow({ energy: me.energy, energyAt: toMs(me.energyAt) }, now) < ENERGY_COST) return no("low-energy", "能量不夠了。");
  return out;
}

// 幫我找一格：離角色最近、可以佔領的空地；沒有空地就找可以挑戰的
export function suggest(state, from, now) {
  let best = null;
  const seen = new Set();
  for (const [k, t] of state.tiles) {
    if (t.owner !== state.uid) continue;
    const [a, b] = k.split("_").map(Number);
    for (const [q, r] of neighbors(a, b)) {
      const n = key(q, r);
      if (seen.has(n) || !ownable(q, r)) continue;
      seen.add(n);
      const d = describe(state, q, r, now);
      if (!d || d.mode === "train" || (!d.ok && d.code !== "low-energy")) continue;
      // 已經打到一半的優先，再來是空地，再來是近的
      const score = d.left * 4 + (d.mode === "attack" ? 10 : 0) + distance([q, r], from);
      if (!best || score < best.score) best = { q, r, score };
    }
  }
  return best;
}
