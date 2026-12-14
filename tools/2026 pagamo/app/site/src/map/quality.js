// 自動畫質：低於 30 fps 持續 3 秒就降一級；連續 30 秒很順才試著升回一級，升回後只要又變慢就鎖住，不會來回跳
export const LEVELS = [
  { name: "high", ratio: 1.5, shadows: true, animate: true, details: true },
  { name: "medium", ratio: 0.85, shadows: true, animate: true, details: false },
  { name: "low", ratio: 0.75, shadows: false, animate: false, details: false },
  { name: "lowest", ratio: 0.6, shadows: false, animate: false, details: false },
];
/** 純邏輯（可單獨測試）：每個畫面呼叫 frame(這一格的毫秒, 現在的時間毫秒)
 * - 一次卡住 2 秒（防毒掃描、Windows 更新）不算：要「一直很慢」超過 2.5 秒才直接降到最低
 * - 每段 3 秒用「真實時間」算，靜止時每秒只畫 4 次也能照常累積，大約 30 秒就能升回一級 */
/** start＝自動模式從第幾級開始（平板從中畫質開始，夠順才升上去） */
export function createGovernor(apply, { auto = true, level = 0, start = 0 } = {}) {
  let lv = level, sum = 0, n = 0, from = -1, grace = 2000, good = 0, raised = false, locked = false, on = auto;
  let slowFrom = -1, slowLast = -1, slowN = 0, clock = 0;
  const go = (v) => { lv = v; sum = n = 0; from = -1; slowFrom = -1; slowN = 0; grace = 1500; good = 0; apply(LEVELS[lv], lv); };
  return {
    get level() { return lv; }, get auto() { return on; },
    set(v) { on = v === "auto"; locked = false; raised = false; go(v === "low" ? 2 : v === "high" ? 0 : on ? start : lv); },
    rest(ms = 1000) { grace = Math.max(grace, ms); sum = n = 0; from = -1; slowFrom = -1; slowN = 0; },
    frame(ms, now) {
      if (!on) return;
      clock = now ?? clock + ms; // 沒給時間就用累加的毫秒（測試用）
      if (ms > 400) {
        sum = n = 0; from = -1;
        if (grace > 0) { grace -= ms; return; }
        if (slowFrom < 0 || clock - slowLast > 1500) { slowFrom = clock - ms; slowN = 0; } // 中間隔太久：重新算
        slowLast = clock; slowN++;
        if (slowN >= 4 && clock - slowFrom >= 2500 && lv < LEVELS.length - 1) go(LEVELS.length - 1); // 一直都很慢：直接降到最低
        return;
      }
      slowFrom = -1; slowN = 0;
      if (grace > 0) { grace -= ms; return; }
      if (from < 0) from = clock;
      sum += ms; n++;
      if (clock - from < 3000 || n < 6) return;
      const avg = sum / n; sum = n = 0; from = -1;
      if (avg > 1000 / 30) { good = 0; if (raised) locked = true; if (lv < LEVELS.length - 1) go(lv + 1); }
      else if (avg < 1000 / 54 && lv > 0 && !locked) { good++; if (good >= 10) { raised = true; go(lv - 1); } }
      else good = 0;
    },
  };
}
