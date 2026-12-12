// 標題畫面：先用 2D 背景；電腦夠快時，淡入慢慢移動的 3D 二水地圖
import { LANDMARKS } from "@shared/world.js";
import { onMap } from "./mapctl.js";

const ROUTE = ["station", "waterpark", "fengbo", "yuanquan", "baobao", "lintemple", "school"].map((id) => LANDMARKS.find((l) => l.id === id)).filter(Boolean);
const SPEED = 0.75, DIST = 21; // 每秒走幾格、鏡頭距離
const slowPC = () => (navigator.hardwareConcurrency || 4) < 4 || matchMedia("(prefers-reduced-motion: reduce)").matches;

export function startTitle() {
  let off = null, timer = 0, raf = 0, stopped = false, map = null, seen = false, seg = 0, u = 0, last = 0;
  function pan(now) { // 沿著景點慢慢飛；focus 可以吃小數座標
    raf = requestAnimationFrame(pan);
    const dt = Math.min(0.06, (now - last) / 1000); last = now;
    const a = ROUTE[seg % ROUTE.length], b = ROUTE[(seg + 1) % ROUTE.length];
    const len = Math.max(1, Math.hypot(b.q - a.q + (b.r - a.r) / 2, (b.r - a.r) * 0.87));
    u += (dt * SPEED) / len;
    const e = Math.min(1, u);
    map.focus(a.q + (b.q - a.q) * e, a.r + (b.r - a.r) * e, { instant: true, distance: DIST });
    if (u >= 1) { u = 0; seg++; }
  }
  function watch(s) {
    if (stopped || seen || !s.ready) return;
    seen = true; map = s.map;
    if (slowPC()) return map.setPaused?.(true); // 地圖先停著，把力氣留給打字
    last = performance.now(); raf = requestAnimationFrame(pan);
    timer = setTimeout(() => { // 先在背後跑一下，確定順才換上
      const st = map.getStats();
      if (stopped) return;
      if (st.quality !== "low" && st.fps >= 28) return document.body.classList.add("live");
      cancelAnimationFrame(raf); map.setPaused?.(true);
    }, 3500);
  }
  return {
    preload(load) { setTimeout(load, 900); off ??= onMap(watch); }, // 等畫面畫好再開始下載
    stop() { stopped = true; clearTimeout(timer); cancelAnimationFrame(raf); off?.(); map?.setPaused?.(false); document.body.classList.remove("live"); },
  };
}
