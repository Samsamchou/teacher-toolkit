// 座號顏色（HUD、排行榜共用）。用 tests/local/seat-palette.py 挑出：
// 不用綠色（草地）、不用淺藍／青色（水圳、濁水溪），太黑太白也不用；
// 紅綠色盲（Machado 2009）模擬下任兩色 CIEDE2000 至少 6，字卡文字對比至少 4.5。
// 顏色只是輔助：放大時每塊地上都會標座號（overlay.js），不靠顏色也分得出是誰的地。
const SEAT = ["#5a1eb4", "#784bd2", "#ff4ba5", "#871e4b", "#ffb4ff", "#ffd23c", "#d2962d", "#d20f96", "#ffa52d", "#ffb4b4",
  "#b44b69", "#d28796", "#1e4b78", "#f04b78", "#2d0fff", "#a587d2", "#694b1e", "#875a87", "#d296f0", "#b487b4",
  "#b45a0f", "#c3004b", "#ff87b4", "#7869b4", "#0f5aff", "#e196d2", "#9687ff", "#a58700", "#ffb4d2", "#ffb487"];
/** @param {number} seat 1–30 */
export function seatColor(seat) {
  const n = Math.trunc(Number(seat));
  return n >= 1 ? SEAT[(n - 1) % SEAT.length] : "#b8b8b8";
}
/** 放在座號顏色上面的文字色（深或白，取對比高的） */
export function seatTextColor(seat) {
  const h = seatColor(seat), f = (i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5);
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.0595 ? "#ffffff" : "#2b1d0e";
}
