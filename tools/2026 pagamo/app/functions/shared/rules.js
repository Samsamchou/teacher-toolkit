// 遊戲數值（前後端共用）。真正的判定只在後端。
export const COLS = 32, ROWS = 28;
export const SCHOOL_YEAR = 115;
export const STUDENT_ID = /^[3-6](0[1-9]|[1-9]\d)(0[1-9]|[12]\d|30)$/; // 與 Lesson Hub 相同：年級1＋班級2＋座號2
export const NEW_PASSWORD = /^eses(?!0000$)\d{4}$/;
export const DEFAULT_PASSWORD = "eses0000";
export const MAX_FAILS = 5, LOCK_MS = 5 * 60 * 1000;
export const TICKET_MS = 10 * 60 * 1000;
export const ATTEMPT_MS = 10 * 60 * 1000;
export const ENERGY_MAX = 300, ENERGY_COST = 15, ENERGY_REFUND = 9, ENERGY_FULL_MS = 24 * 3600 * 1000;
export const TILE_HP = 75, HP_PER_LEVEL = 25, MAX_LEVEL = 5, HIT = 25;
export const maxHp = (level = 1) => TILE_HP + HP_PER_LEVEL * (level - 1);
export const PROTECT_DAYS = 3, PROTECT_TILES = 7, START_TILES = 7;
export const AVATARS = ["ken", "zunbo", "shuiling"];
export const classOf = (sid) => sid.slice(0, 3);
export const seatOf = (sid) => Number(sid.slice(3));
export const classDocId = (year, cls) => `${year}_${cls}`;
export const accountDocId = (year, sid) => `${year}_${sid}`;
export const uidOf = (year, sid) => `stu_${year}_${sid}`;
export function energyNow(p, now) {
  const e = p.energy + ((now - p.energyAt) * ENERGY_MAX) / ENERGY_FULL_MS;
  return Math.max(0, Math.min(ENERGY_MAX, Math.floor(e)));
}
