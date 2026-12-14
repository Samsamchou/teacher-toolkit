// 截止時間的設定列（線上小考、指派任務共用）：「沒有最後期限」開關、1 天／1 星期／2 週、自己挑日期時間、還剩多久、延長 1 天
import { h } from "../dom.js";
import { serverNow } from "../../common/clock.js";
import { untilText } from "@shared/until.js";

const DAY = 86400000, pad = (n) => String(n).padStart(2, "0");
export { untilText };
/** 還剩 3 天 2 小時／還剩 45 分鐘／已截止 */
export function leftOf(ms, now = serverNow()) {
  const m = Math.floor((ms - now) / 60000); if (m < 0) return "已截止";
  const d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60);
  return d ? `還剩 ${d} 天${hh ? ` ${hh} 小時` : ""}` : hh ? `還剩 ${hh} 小時${m % 60 && hh < 3 ? ` ${m % 60} 分鐘` : ""}` : `還剩 ${Math.max(1, m)} 分鐘`;
}
const toLocal = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/** until＝毫秒或 null；set(新的值) 只改畫面上的設定（還要按儲存）；saved＝已經存在後端的值，過期時顯示「延長 1 天」，按了 extend(新的值) 直接存 */
export function untilRow({ until, saved, set, extend, name }) {
  const now = serverNow(), over = typeof saved === "number" && saved === until && now > saved;
  const quick = (t, days) => h("button", { type: "button", role: "radio", "aria-checked": String(until !== null && Math.abs(until - (now + days * DAY)) < 90000), onclick: () => set(now + days * DAY) }, t);
  return h("div.until", { "data-over": String(over) },
    h("span.u-label", {}, "截止："),
    h("button.kind", { type: "button", role: "switch", "aria-checked": String(until === null), "aria-label": `${name}沒有最後期限`, onclick: () => set(until === null ? now + DAY : null) }, h("i", { "aria-hidden": "true" }), "沒有最後期限"),
    until !== null && h("div.seg.small", { role: "radiogroup", "aria-label": "幾天後截止" }, quick("1 天", 1), quick("1 星期", 7), quick("2 週", 14)),
    until !== null && h("input.field.small", { type: "datetime-local", "aria-label": `${name}截止的日期和時間`, value: toLocal(until), min: toLocal(now), max: toLocal(now + 60 * DAY),
      onchange: (e) => { const t = new Date(e.target.value).getTime(); if (Number.isFinite(t)) set(t); } }),
    until !== null && h("span.u-left.num", { "data-until": String(until) }, now > until ? `${untilText(until)} 已截止` : `到 ${untilText(until)} 截止・${leftOf(until, now)}`),
    over && extend && h("button.btn.small", { type: "button", onclick: (e) => extend(now + DAY, e.currentTarget) }, "延長 1 天"));
}
