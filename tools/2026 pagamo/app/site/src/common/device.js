// 觸控裝置（iPad、平板）的判斷與螢幕鍵盤處理。網址加 ?touch=1 可以在電腦上強制當成觸控裝置（測試用）。
const forced = (() => { try { const v = new URLSearchParams(location.search).get("touch"); if (v) sessionStorage.setItem("land-touch", v); return sessionStorage.getItem("land-touch"); } catch { return null; } })();
export const TOUCH = forced === "1" || (forced !== "0" && typeof matchMedia === "function" && matchMedia("(hover: none) and (pointer: coarse)").matches);

/** 開機時呼叫一次：標記觸控、螢幕鍵盤跳出時把可見範圍寫進 CSS 變數（--vvh 高度、--vvt 上緣），並讓正在打字的格子捲進畫面 */
export function initDevice() {
  const root = document.documentElement;
  if (TOUCH) root.classList.add("touch");
  const vv = window.visualViewport; if (!vv || !TOUCH) return;
  let full = Math.max(innerHeight, vv.height);
  const sync = () => {
    if (vv.width > innerWidth * 1.05) return; // 使用者自己放大畫面時不處理
    if (vv.height > full) full = vv.height;
    const kb = full - vv.height > 140; // 少了一大截＝螢幕鍵盤開著
    root.classList.toggle("kb", kb);
    root.style.setProperty("--vvh", `${Math.round(vv.height)}px`); root.style.setProperty("--vvt", `${Math.round(vv.offsetTop)}px`);
    if (kb) requestAnimationFrame(() => { const e = document.activeElement; if (e && /^(INPUT|TEXTAREA)$/.test(e.tagName)) e.scrollIntoView({ block: "center", inline: "nearest" }); });
    else if (document.scrollingElement?.scrollTop) scrollTo(0, 0); // 鍵盤收起後，Safari 有時把整頁留在往上推的位置
  };
  addEventListener("orientationchange", () => { full = 0; setTimeout(() => { full = Math.max(innerHeight, vv.height); sync(); }, 400); });
  vv.addEventListener("resize", sync); vv.addEventListener("scroll", sync); sync();
}
