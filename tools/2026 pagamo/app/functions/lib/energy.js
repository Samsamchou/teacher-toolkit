import { ENERGY_MAX, ENERGY_FULL_MS } from "../shared/rules.js";

const MS_PER_POINT = ENERGY_FULL_MS / ENERGY_MAX; // 288000
// 結算能量再加減 delta。energy 存整數，不足 1 點的時間留在 energyAt，
// 否則連續答題會一直把零頭丟掉，永遠不會恢復。
export function settleEnergy(p, now, delta = 0) {
  const elapsed = Math.max(0, now - p.energyAt);
  const gained = Math.floor(elapsed / MS_PER_POINT);
  const whole = Math.min(ENERGY_MAX, p.energy + gained);
  const energy = Math.max(0, Math.min(ENERGY_MAX, whole + delta));
  const full = whole >= ENERGY_MAX || energy >= ENERGY_MAX;
  return { energy, energyAt: full ? now : now - (elapsed - gained * MS_PER_POINT) };
}
