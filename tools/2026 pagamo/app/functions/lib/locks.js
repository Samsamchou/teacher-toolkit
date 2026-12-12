// 密碼錯誤次數「按帳號＋來源網路」分開算：
// 校外的人一直猜錯，只會鎖住他自己那邊，不會把整班學生鎖在教室外面。
// 同一間電腦教室共用一個對外 IP，所以同學在教室裡猜錯，還是會鎖住這個帳號（老師接受的代價）。
import { createHash } from "node:crypto";
import { MAX_FAILS, LOCK_MS } from "../shared/rules.js";

export const KEEP_SOURCES = 12; // 每個帳號最多記幾個來源，避免文件被灌大
const FORGET_MS = 24 * 3600 * 1000;

// IP 不直接存，只存雜湊的前 16 碼（也當 Firestore 欄位名稱，所以只用英數字）
export const sourceKey = (ip) => `s${createHash("sha256").update(`ershui-land:${ip || "unknown"}`).digest("hex").slice(0, 16)}`;

/** 這個來源現在鎖到什麼時候（0＝沒鎖） */
export const lockOf = (a, src, now) => (a.locks?.[src]?.until > now ? a.locks[src].until : 0);
/** 這個來源目前累積的錯誤次數；鎖過期後重新計算 */
export function failsOf(a, src, now) {
  const s = a.locks?.[src];
  return !s || (s.until && s.until <= now) ? 0 : s.n;
}
export function prune(locks, now) {
  const live = Object.entries(locks ?? {}).filter(([, s]) => s.until > now || s.at > now - FORGET_MS)
    .sort((x, y) => y[1].at - x[1].at).slice(0, KEEP_SOURCES);
  return Object.fromEntries(live);
}
/** 記一次錯誤 → {n, until, locks} */
export function withFail(a, src, now) {
  const n = failsOf(a, src, now) + 1, until = n >= MAX_FAILS ? now + LOCK_MS : 0;
  return { n, until, locks: prune({ ...(a.locks ?? {}), [src]: { n, until, at: now } }, now) };
}
/** 這個來源登入成功：清掉它的紀錄 */
export function withoutSource(a, src, now) {
  const { [src]: _done, ...rest } = a.locks ?? {};
  return prune(rest, now);
}
/** 老師後台：任何來源的鎖都算 */
export const lockedUntilAny = (a, now) => Math.max(0, ...Object.values(a.locks ?? {}).map((s) => (s.until > now ? s.until : 0)));
/** 某個時間之後發生過幾次鎖定 */
export const locksSince = (a, since) => Object.values(a.locks ?? {}).filter((s) => s.until && s.until - LOCK_MS >= since).length;
