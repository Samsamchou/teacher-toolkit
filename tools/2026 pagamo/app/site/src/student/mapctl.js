// 地圖引擎只建立一次：標題畫面先在背後載入，進遊戲時直接用
import { createMap } from "../map/index.js";
import { toast } from "./ui.js";

const listeners = new Set();
const S = { map: null, ready: false, progress: 0, error: null };
let box, quality = "auto", dog = 0;
try { quality = localStorage.getItem("land-quality") || "auto"; } catch { /* 沒有儲存空間也能玩 */ }

const emit = () => listeners.forEach((f) => f(S));
export const mapState = S;
export const onMap = (f) => { listeners.add(f); f(S); return () => listeners.delete(f); };
export const getQuality = () => quality;
export function setQuality(q) {
  quality = q;
  try { localStorage.setItem("land-quality", q); } catch { /* 略過 */ }
  S.map?.setQuality(q);
}

function failed(why) {
  clearTimeout(dog);
  if (S.ready || S.error) return;
  S.error = why; emit();
}
const feedDog = () => { clearTimeout(dog); dog = setTimeout(() => failed("地圖下載太久了，網路可能不穩。"), 30000); };

export function startMap(container = box) {
  box = container;
  if (S.map && !S.error) return;
  try { S.map?.dispose(); } catch { /* 壞掉的地圖直接丟掉 */ }
  Object.assign(S, { map: null, ready: false, progress: 0, error: null });
  const canvas = document.createElement("canvas");
  canvas.addEventListener("webglcontextcreationerror", () => failed("這台電腦打不開 3D 地圖，請換一台電腦或告訴老師。"));
  box.replaceChildren(canvas);
  feedDog(); emit();
  try {
    S.map = createMap(canvas, {
      quality,
      onProgress: (p) => { if (canvas.isConnected) { S.progress = Math.max(S.progress, p); feedDog(); emit(); } },
      onReady: () => { if (canvas.isConnected) { clearTimeout(dog); S.ready = true; S.error = null; S.progress = 1; emit(); } },
      onError: (e) => { if (canvas.isConnected) { console.error("map", e); failed("地圖沒有載入成功。"); } },
    });
    // 地名標籤避開蓋在地圖上的面板（HUD、標題畫面的表單）
    const SAFE = ".hud > .me, .hud > .rank, .hud > nav.tools, .hud > .zoom, .hud > .last, .title-screen > *, [data-safe]";
    S.map.setSafeAreas?.(() => [...document.querySelectorAll(SAFE)].map((el) => el.getBoundingClientRect()));
    // 顯示晶片重設：引擎會自己恢復，這裡只提醒
    S.map.onContext?.((ok) => toast(ok ? "地圖恢復了！" : "3D 地圖暫停了一下，正在恢復…", { kind: ok ? "" : "warn" }));
  } catch (e) {
    console.error("map", e);
    failed("這台電腦打不開 3D 地圖，請換一台電腦或告訴老師。");
  }
}

export const zoom = (dir) => (dir > 0 ? S.map?.zoomIn() : S.map?.zoomOut());
