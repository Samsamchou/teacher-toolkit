// 電腦教室的舊電腦時鐘常常不準：用網站回應的 Date 標頭校正，倒數與精力才會對
let offset = 0, fromServer = false;
export const serverNow = () => Date.now() + offset;
// 後端每次回應都附上現在時間 now，比網頁標頭更準，收到就校正
export const noteServerTime = (now) => { if (Number.isFinite(now)) { const d = now - Date.now(); offset = Math.abs(d) > 2000 ? d : 0; fromServer = true; } };
export async function syncClock() {
  try {
    const t0 = Date.now();
    const res = await fetch(`/?clock=${t0}`, { method: "HEAD", cache: "no-store" });
    const server = Date.parse(res.headers.get("date") || "");
    const d = server + 500 - (t0 + Date.now()) / 2;
    if (Number.isFinite(d) && !fromServer) offset = Math.abs(d) > 5000 ? d : 0;
  } catch { /* 沒有校正就用本機時間 */ }
}
