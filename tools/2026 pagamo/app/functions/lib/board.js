// 地圖資料的共用小工具：文件位置、保護判斷、土地外觀、出題
import { randomBytes } from "node:crypto";
import { key, neighbors } from "../shared/hex.js";
import { ATTEMPT_MS, ENERGY_COST, TILE_HP, PROTECT_DAYS, PROTECT_TILES, maxHp } from "../shared/rules.js";
import { pickQuestion, orderOf, publicQuestion } from "./questions.js";

const RECENT = 30;
const PROTECT_MS = PROTECT_DAYS * 24 * 3600 * 1000;
// 新手保護，或是「水鈴的祝福」還有效
export const isProtected = (p, now) => !!p && (now - p.joinedAt < PROTECT_MS || p.tiles <= PROTECT_TILES || p.blessUntil > now);
export const isShielded = (tile, now) => tile?.shieldUntil > now;
export const isLive = (d, now) => !!d?.attemptId && d.expiresAt > now;
// 道具系統上線前出的題目沒有 paid：那時候一定付了 15 點
export const paidOf = (d) => d.paid ?? ENERGY_COST;

// 從某位學生的角度看一塊地：自己的地顯示升級進度，別人的地顯示剩下的血量
export function tileView(t, uid) {
  const max = t.owner === uid ? TILE_HP : maxHp(t.level);
  return { q: t.q, r: t.r, owner: t.owner, seat: t.seat, level: t.level, hp: Math.max(0, max - (t.hits?.[uid] ?? 0)), maxHp: max };
}
export const blank = (q, r) => ({ q, r, owner: null, seat: null, level: 1, hits: {} });

export function boardOf({ db, world, randomInt }) {
  const classRef = (me) => db.doc(`classes/${me.classDoc}`);
  return {
    classRef,
    refs: (me) => ({
      cls: classRef(me), account: db.doc(`accounts/${me.accountId}`), player: classRef(me).collection("players").doc(me.uid),
      pending: db.doc(`pending/${me.uid}`), bag: db.doc(`bags/${me.uid}`), speak: db.doc(`speak/${me.uid}`),
    }),
    playerRef: (me, uid) => classRef(me).collection("players").doc(uid),
    tileRef: (me, q, r) => classRef(me).collection("tiles").doc(key(q, r)),
    around: (q, r) => neighbors(q, r).filter(([a, b]) => world.ownable(a, b)),
    onMap: (q, r) => Number.isInteger(q) && Number.isInteger(r) && world.TILES.has(key(q, r)),
    /** 出一題新的：回傳要併進 pending 的欄位。x＝整題存一份（只有後端讀得到），老師中途改題也不會影響正在作答的學生 */
    newQuestion(recent, now, pool) {
      const x = pickQuestion(pool, recent, randomInt);
      return { attemptId: randomBytes(15).toString("base64url"), questionId: x.id, x, order: orderOf(x, randomInt),
        startedAt: now, expiresAt: now + ATTEMPT_MS, recent: [...recent, x.id].slice(-RECENT), removed: [], retryChoice: null };
    },
    /** 給學生看的題目（不含答案） */
    questionReply(me, d, tile, energy, x = d.x) {
      const v = tileView(tile, me.uid);
      return { attemptId: d.attemptId, mode: d.mode, energy, question: publicQuestion(x, d.order),
        hp: v.hp, maxHp: v.maxHp, expiresAt: d.expiresAt, aid: d.aid ?? null, removed: d.removed ?? [], ...(d.retryChoice != null && !d.removed?.length ? { retried: true } : {}) };
    },
  };
}
