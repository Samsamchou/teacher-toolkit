// 自動檢查：瀏覽器、顯示卡、螢幕、網路。每個函式回傳 {state:"ok"|"warn"|"bad", value, advice?, facts?}
import { firebaseConfig } from "../common/firebase-config.js";

const GPU_ADVICE = "請打開 Chrome 的「設定 → 系統」，開啟「可用時使用圖形加速功能」，再按「重新啟動」。還是不行，請資訊老師更新顯示卡驅動程式。";
export const isSoftware = (name) => /swiftshader|llvmpipe|softpipe|basic render|software|\bwarp\b/i.test(name || "");
// "ANGLE (Intel, Intel(R) UHD Graphics 630 (0x3E92) Direct3D11 vs_5_0 ps_5_0, D3D11)" → 中間的卡名
export function shortGpu(name) {
  const m = /^ANGLE \([^,]+, (.+), [^,]*\)$/.exec(name || "");
  const s = (m ? m[1] : name || "").replace(/\s*\(0x[0-9a-f]+\)/gi, "").replace(/\s*Direct3D\S*.*$/i, "").replace(/\((R|TM)\)/gi, "").replace(/\s+/g, " ").trim();
  return s || "查不到名稱";
}

export function checkBrowser() {
  const ua = navigator.userAgent, v = (re) => Number(re.exec(ua)?.[1] ?? 0);
  const edge = v(/Edg\/(\d+)/), opera = v(/OPR\/(\d+)/), chrome = v(/(?:Chrome|HeadlessChrome)\/(\d+)/), fx = v(/Firefox\/(\d+)/);
  const name = edge ? "Edge" : opera ? "Opera" : chrome ? "Chrome" : fx ? "Firefox" : /Safari/.test(ua) ? "Safari" : "其他瀏覽器";
  const ver = edge || opera || chrome || fx || v(/Version\/(\d+)/);
  const value = `${name} ${ver || ""}`.trim();
  if (!chrome) return { state: "warn", value, advice: "遊戲是用 Google Chrome 測試的，請改用 Chrome 開這一頁。" };
  if (chrome < 109) return { state: "warn", value, advice: "這個 Chrome 比較舊，請到「說明 → 關於 Google Chrome」更新。" };
  return { state: "ok", value };
}

export function checkGpu() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2");
  if (!gl) return { state: "bad", value: "不能畫 3D（沒有 WebGL2）", advice: GPU_ADVICE, noGl: true };
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const full = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "");
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  const facts = { gpu: full };
  if (isSoftware(full)) return { state: "warn", value: `沒有用到顯示卡（${/basic render/i.test(full) ? "Basic Render" : /swiftshader/i.test(full) ? "SwiftShader" : shortGpu(full)}）`, advice: `現在是用 CPU 慢慢畫，地圖會卡。${GPU_ADVICE}`, facts };
  return { state: "ok", value: shortGpu(full), facts };
}

export function checkScreen() {
  const dpr = devicePixelRatio || 1;
  const w = Math.round(screen.width * dpr), ht = Math.round(screen.height * dpr);
  const value = `${w}×${ht}，網頁範圍 ${innerWidth}×${innerHeight}`;
  const facts = { screen: `${w}x${ht}`, viewport: `${innerWidth}x${innerHeight}`, dpr };
  if (innerWidth < 1200 || innerHeight < 560)
    return { state: "warn", value, facts, advice: "畫面有點小。請把視窗放到最大，按 Ctrl＋0 恢復縮放；還是太小可以按 F11 全螢幕。" };
  return { state: "ok", value, facts };
}

const timed = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);
async function reach(url) {
  try { await timed(fetch(url, { mode: "no-cors", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" }), 6000); return true; } catch { return false; }
}
export async function checkNetwork() {
  // 只有下載，沒有上傳：先量反應時間，再下載一個地圖模型量速度
  const pings = [];
  for (let i = 0; i < 5; i++) {
    const t = performance.now();
    try { const r = await timed(fetch(`/check.html?ping=${Date.now()}_${i}`, { cache: "no-store" }), 6000); await r.arrayBuffer(); if (r.ok) pings.push(performance.now() - t); } catch { /* 算失敗 */ }
  }
  if (pings.length < 4) return { state: "bad", value: pings.length ? "網路斷斷續續" : "連不到遊戲網站", advice: "請檢查網路線或 Wi-Fi，再按「重測」。" };
  const ms = Math.round(pings.sort((a, b) => a - b)[pings.length >> 1]);
  let mbps = 0;
  try {
    const t = performance.now();
    const r = await timed(fetch(`/models/bld_school.glb?speed=${Date.now()}`, { cache: "no-store" }), 20000);
    const n = (await timed(r.arrayBuffer(), 20000)).byteLength;
    if (r.ok) mbps = (n * 8) / 1e6 / ((performance.now() - t) / 1000);
  } catch { /* 下面會提醒 */ }
  // 登入與資料庫的網址，學校防火牆有時會擋（只看連不連得到，不送資料）
  const hosts = ["identitytoolkit.googleapis.com", "firestore.googleapis.com", "securetoken.googleapis.com", ...(firebaseConfig.projectId ? [`asia-east1-${firebaseConfig.projectId}.cloudfunctions.net`] : [])];
  const ok = await Promise.all(hosts.map((x) => reach(`https://${x}/`)));
  const blocked = hosts.filter((_, i) => !ok[i]);
  const value = `反應 ${ms} 毫秒，下載 ${mbps >= 100 ? "100 Mbps 以上" : `${mbps.toFixed(1)} Mbps`}`;
  const facts = { ping: ms, mbps: Math.round(mbps * 10) / 10, blocked, project: firebaseConfig.projectId || "未設定" };
  if (blocked.length) return { state: "bad", value: "登入用的網址連不到", facts, advice: `請資訊老師在防火牆放行 *.googleapis.com 和 *.cloudfunctions.net（被擋：${blocked.join("、")}）。` };
  if (ms > 800 || mbps < 2) return { state: "warn", value, facts, advice: "網路比較慢，地圖第一次載入要等久一點。全班同時開的時候，可以分組先後進入。" };
  return { state: "ok", value, facts };
}
