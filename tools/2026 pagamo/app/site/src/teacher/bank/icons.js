// 題型小圖示（線條畫，和文字同色）
const P = {
  choice: '<rect x="5" y="6" width="30" height="12" rx="4"/><rect x="5" y="22" width="30" height="12" rx="4"/><path d="m10 28 3 3 6-6"/>',
  listen: '<path d="M6 16v8h6l9 7V9l-9 7z"/><path d="M26 15q4 5 0 10M30 11q7 9 0 18"/>',
  drag: '<rect x="4" y="6" width="17" height="12" rx="3"/><rect x="19" y="23" width="17" height="12" rx="3" stroke-dasharray="4 3"/><path d="M11 22v5h5M12 12l0 0"/>',
  fill: '<path d="M5 33h30M9 26l2-7L26 4l6 6-15 14z"/>',
  spell: '<rect x="3" y="12" width="10" height="16" rx="3"/><rect x="15" y="12" width="10" height="16" rx="3"/><rect x="27" y="12" width="10" height="16" rx="3" stroke-dasharray="4 3"/><path d="M6 23l2-6 2 6M18 17v6h2q2 0 2-1.700-2-1.700-2-1.700"/>',
  speak: '<rect x="14" y="4" width="12" height="19" rx="6"/><path d="M8 18q0 11 12 11t12-11M20 29v6M14 35h12"/>',
};
export function typeIcon(type) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 40 40"); s.setAttribute("class", "ti"); s.setAttribute("aria-hidden", "true");
  s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2.600"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
  s.innerHTML = P[type]; return s; // 只有上面寫死的圖形，沒有使用者輸入
}
