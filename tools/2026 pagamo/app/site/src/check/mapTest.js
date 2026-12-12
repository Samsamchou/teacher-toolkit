// 用真的遊戲地圖量載入時間和流暢度（全螢幕畫布＋鏡頭一直移動 10 秒）
import { SPAWNS, LANDMARKS } from "@shared/world.js";
import { fakeClass } from "./fake.js";

export const RUN_MS = 10000, PASS_FPS = 30, LOAD_LIMIT = 90000;

export async function runMapTest(canvas, onPhase) {
  const t0 = performance.now();
  let map = null, hidden = document.hidden;
  const onHide = () => { if (document.hidden) hidden = true; };
  document.addEventListener("visibilitychange", onHide);
  try {
    onPhase("load", 0);
    const { createMap } = await import("../map/index.js");
    const demo = fakeClass();
    await new Promise((ok, no) => {
      const timer = setTimeout(() => no(Object.assign(new Error("load-timeout"), { code: "timeout" })), LOAD_LIMIT);
      const done = () => { clearTimeout(timer); ok(); };
      try { map = createMap(canvas, { quality: "auto", onReady: done, onProgress: (p) => onPhase("load", p) }); } catch (e) { clearTimeout(timer); no(e); }
    });
    map.setPlayers(demo.players); map.setTiles(demo.tiles); map.setMe(demo.me); map.setAvatar?.("ken");
    map.focus(SPAWNS[1].q, SPAWNS[1].r, { instant: true });
    await nextFrame();
    const loadMs = performance.now() - t0;

    // 先讓貼圖上傳完再開始計時，量的是上課時的流暢度
    await wait(1200);
    const stops = [LANDMARKS[0], SPAWNS[6], LANDMARKS[2], SPAWNS[12], LANDMARKS[8], SPAWNS[20], LANDMARKS[4], SPAWNS[4], LANDMARKS[9], SPAWNS[1]];
    const frames = [];
    let last = performance.now(), start = last, step = -1, moved = -1000, quality = map.getStats?.().quality, looked = 0;
    await new Promise((ok) => {
      const tick = (t) => {
        frames.push(t - last); last = t;
        // 引擎會自動降畫質；一換畫質就重新量 10 秒，量到的才是上課時穩定下來的速度
        if (t - looked > 250) {
          looked = t; const now = map.getStats?.().quality;
          if (now !== quality) { quality = now; frames.length = 0; start = t; step = -1; moved = -1000; }
        }
        const e = t - start, pos = Math.min(0.999, e / RUN_MS) * (stops.length - 1), i = Math.floor(pos);
        // 目標每 0.1 秒往前一點，鏡頭就一直在滑（停住的話引擎會省略重畫，數字會太漂亮）
        if (e - moved >= 100) {
          moved = e; const a = stops[i], b = stops[i + 1], f = pos - i;
          map.focus(Math.round(a.q + (b.q - a.q) * f), Math.round(a.r + (b.r - a.r) * f));
        }
        if (i !== step) {
          step = i; const a = demo.mine[i % demo.mine.length];
          map.moveAvatarTo?.(...a);
          if (i % 2) map.playCapture?.(...a); else map.playHit?.(...a, 0.5);
        }
        onPhase("run", Math.min(1, e / RUN_MS), map.getStats?.());
        if (e >= RUN_MS) ok(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame((t) => { last = start = t; requestAnimationFrame(tick); });
    });
    const total = frames.reduce((a, b) => a + b, 0), fps = (frames.length * 1000) / total;
    const sorted = [...frames].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    return { loadMs, fps, lowFps: 1000 / p95, frames: frames.length, stats: map.getStats?.() ?? {}, hidden };
  } finally {
    document.removeEventListener("visibilitychange", onHide);
    try { map?.dispose(); } catch (e) { console.warn("map dispose", e); }
  }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** 量測結果 → 兩列檢查結果 */
export function judgeMap(m) {
  const sec = m.loadMs / 1000, q = { high: "高畫質", medium: "中畫質", low: "低畫質", lowest: "最低畫質" }[m.stats.quality] ?? "";
  const load = sec <= 15 ? { state: "ok", value: `${sec.toFixed(1)} 秒` }
    : { state: "warn", value: `${sec.toFixed(1)} 秒`, advice: "第一次載入比較慢。上課前先打開一次遊戲，之後會快很多。" };
  const fps = Math.round(m.fps), value = `每秒 ${fps} 格${q ? `（${q}）` : ""}`;
  let run;
  if (m.hidden) run = { state: "warn", value: "測到一半切換了視窗", advice: "數字不準，請按「重測」，中間不要切換視窗。" };
  else if (m.fps >= PASS_FPS) run = { state: "ok", value };
  else run = { state: "bad", value, advice: "地圖會卡。請關掉其他分頁和程式，再按「重測」；還是不到 30，請檢查顯示卡那一項。" };
  load.facts = { loadMs: Math.round(m.loadMs) };
  run.facts = { fps, lowFps: Math.round(m.lowFps), quality: m.stats.quality, drawCalls: m.stats.drawCalls, triangles: m.stats.triangles };
  return { load, run };
}
