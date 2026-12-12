// 六角格座標（axial q,r，pointy-top）。前端與後端共用，不可相依瀏覽器或 Node 專屬 API。
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const key = (q, r) => `${q}_${r}`;
export const parseKey = (k) => k.split("_").map(Number);
export const neighbors = (q, r) => DIRS.map(([dq, dr]) => [q + dq, r + dr]);
export const distance = (a, b) =>
  (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[0] + a[1] - b[0] - b[1])) / 2;
// odd-r 偏移座標（col,row）與 axial 互換：地圖是 COLS×ROWS 的長方形
export const offsetToAxial = (col, row) => [col - (row - (row & 1)) / 2, row];
export const axialToOffset = (q, r) => [q + (r - (r & 1)) / 2, r];
export const HEX_SIZE = 1; // 中心到頂點
export const hexToWorld = (q, r) => [HEX_SIZE * Math.sqrt(3) * (q + r / 2), HEX_SIZE * 1.5 * r]; // [x, z]
export function worldToHex(x, z) {
  const q = ((Math.sqrt(3) / 3) * x - z / 3) / HEX_SIZE, r = ((2 / 3) * z) / HEX_SIZE;
  let rq = Math.round(q), rr = Math.round(r); const rs = Math.round(-q - r);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs + q + r);
  if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
  return [rq + 0, rr + 0];
}
