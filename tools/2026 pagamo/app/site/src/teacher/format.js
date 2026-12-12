// 老師後台的純函式：座號解析、時間文字
const half = (s) => String(s).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

/** 班級代號：年級 3–6 ＋ 班 01–99 */
export const parseCls = (s) => {
  const t = half(s).trim();
  return /^[3-6](0[1-9]|[1-9]\d)$/.test(t) ? t : null;
};

/** "1-10,12,15" → {seats:[…], error:null|中文}；全形標點也可以 */
export function parseSeats(text) {
  const t = half(text).replace(/[，、；;\s]+/g, ",").replace(/[－–—~～至到]/g, "-").replace(/,*-,*/g, "-").replace(/^,+|,+$/g, "");
  if (!t) return { seats: [], error: "請輸入座號，例如 1-28。" };
  const set = new Set();
  for (const part of t.split(",")) {
    const m = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(part);
    if (!m) return { seats: [], error: `看不懂「${part}」。請用 1-28 或 1-10,12,15 這種寫法。` };
    const a = Number(m[1]), b = Number(m[2] ?? m[1]);
    if (a < 1 || b > 30 || a > 30 || b < 1) return { seats: [], error: `「${part}」超出範圍，座號只能是 1 到 30。` };
    if (a > b) return { seats: [], error: `「${part}」前後順序反了。` };
    for (let i = a; i <= b; i++) set.add(i);
  }
  return { seats: [...set].sort((x, y) => x - y), error: null };
}
export const sidOf = (cls, seat) => `${cls}${String(seat).padStart(2, "0")}`;

const pad = (n) => String(n).padStart(2, "0");
/** 剩下的毫秒 → 1:05:09 或 39:12 */
export function leftText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), H = Math.floor(s / 3600), M = Math.floor((s % 3600) / 60);
  return H ? `${H}:${pad(M)}:${pad(s % 60)}` : `${M}:${pad(s % 60)}`;
}
export const clockText = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export function whenText(ms, now) {
  if (!ms) return "還沒登入過";
  const d = new Date(ms), day = (t) => new Date(t).setHours(0, 0, 0, 0);
  const diff = Math.round((day(now) - day(ms)) / 864e5);
  if (diff <= 0) return `今天 ${clockText(ms)}`;
  if (diff === 1) return `昨天 ${clockText(ms)}`;
  return `${d.getMonth() + 1}月${d.getDate()}日 ${clockText(ms)}`;
}
export const rateText = (correct, answered) => (answered ? `${Math.round((100 * (correct ?? 0)) / answered)}%` : "—");
