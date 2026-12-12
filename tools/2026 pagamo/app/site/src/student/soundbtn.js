// 右上角的聲音按鈕：全開 → 只留效果音 → 靜音（這台電腦的這個瀏覽器會記住）
import { h } from "./ui.js";
import { MODE_TEXT, getMode, nextMode, onMode } from "./sound.js";

const SPEAKER = '<path d="M3 9.5h4l5-4.5v14l-5-4.5H3z" fill="currentColor"/>';
const svg = (more) => `<svg viewBox="0 0 26 24" width="26" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">${SPEAKER}${more}</svg>`;
const ICON = {
  all: svg('<path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>'),
  sfx: svg('<path d="M15.5 8.5a5 5 0 0 1 0 7"/>'),
  mute: svg('<path d="M16 9l7 6M23 9l-7 6"/>'),
};
const LABEL = { all: "聲音：全開", sfx: "只留效果音", mute: "靜音" };

export function soundButton() {
  const icon = h("span.snd-ico", { "aria-hidden": "true" }), text = h("span", {});
  const b = h("button.btn.small.sound", { id: "sound", type: "button", "data-safe": "", title: "聲音：全開 → 只留效果音 → 靜音", onclick: () => nextMode() }, icon, text);
  const paint = (m) => {
    icon.innerHTML = ICON[m]; text.textContent = LABEL[m]; b.dataset.mode = m; // 圖示是寫死在程式裡的，不是外來文字
    b.setAttribute("aria-label", `聲音：${MODE_TEXT[m]}。按一下切換`);
  };
  onMode(paint); paint(getMode());
  return b;
}
