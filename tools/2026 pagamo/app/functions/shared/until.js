// 截止時間（線上小考、指派任務共用）。until＝毫秒時間；null 或沒有＝沒有最後期限
export const UNTIL_MIN_MS = 10 * 60000, UNTIL_MAX_MS = 60 * 86400000, UNTIL_SLACK_MS = 2 * 60000;
/** 已經過了截止時間？ */
export const isOver = (until, now) => typeof until === "number" && now > until;
/** 檢查老師送來的截止時間。null＝沒有期限；和原本存的一樣＝照舊（就算已經過期也可以存其他設定）；
 *  新的時間要在 10 分鐘後到 60 天內（各留 2 分鐘，免得按下去的瞬間剛好超過）。不合格傳回 undefined */
export function cleanUntil(v, old, now) {
  if (v === null || v === undefined) return null;
  if (!Number.isSafeInteger(v)) return undefined;
  if (v === old) return v;
  return v >= now + UNTIL_MIN_MS - UNTIL_SLACK_MS && v <= now + UNTIL_MAX_MS + UNTIL_SLACK_MS ? v : undefined;
}
const pad = (n) => String(n).padStart(2, "0");
/** 畫面上的寫法：12/15（二）21:00（用看的人那台電腦的時區） */
export const untilText = (ms) => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()}（${"日一二三四五六"[d.getDay()]}）${pad(d.getHours())}:${pad(d.getMinutes())}`; };
