// 在這台電腦開「整套試玩環境」：Auth＋Firestore 模擬器 → 後端 → 網站（vite）。不連任何真的 Firebase 專案。
// 用法：node tests/local/stack.mjs [--seed] [--open]      按 Ctrl+C 結束；只會關掉自己開的程式。
// --official 後端改用官方 Functions 模擬器（很慢，只在上線前對照用）
// --seed 建立 501 班測試資料；--open 打開瀏覽器；--stdin 標準輸入關閉時結束（給自動測試用）
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const has = (f) => process.argv.includes(f), win = process.platform === "win32";
const PORTS = { 9199: "登入模擬器", 8180: "資料庫模擬器", 9299: "檔案模擬器", 5101: "後端", 5179: "網站" };
const official = has("--official");
const SITE = "http://localhost:5179/";
const kids = [];
let closing = false;

function stop(code = 0) {
  if (closing) return;
  closing = true;
  for (const k of kids.reverse()) {
    if (k.exitCode !== null) continue;
    if (win) spawnSync("taskkill", ["/PID", String(k.pid), "/T", "/F"], { stdio: "ignore" }); else k.kill("SIGTERM");
  }
  process.exit(code);
}
for (const s of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) process.on(s, () => stop(0));
process.on("uncaughtException", (e) => { console.error(e.message); stop(1); });
if (has("--stdin")) { process.stdin.resume(); process.stdin.on("end", () => stop(0)); process.stdin.on("error", () => stop(0)); }

const open = (port, host = "127.0.0.1") => new Promise((ok) => {
  const s = net.connect({ port, host });
  s.once("connect", () => { s.destroy(); ok(true); });
  s.once("error", () => ok(false));
});
const used = async (port) => (await open(port)) || (await open(port, "::1"));
async function until(port, what, sec = 270) {
  for (const end = Date.now() + sec * 1000; Date.now() < end;) { if (await used(port)) return; await new Promise((r) => setTimeout(r, 250)); }
  throw new Error(`等了 ${sec} 秒，「${what}」還是沒有開起來。請看上面的錯誤訊息。`);
}
function start(name, cmd, args, opt = {}) {
  const k = spawn(cmd, args, { cwd: root, stdio: ["ignore", "pipe", "pipe"], windowsHide: true, ...opt });
  kids.push(k);
  const show = (b) => { for (const l of String(b).split(/\r?\n/)) if (l.trim() && (has("--verbose") || (/error|fail|錯/i.test(l) && !/DEP0|DeprecationWarning|demo project ID/.test(l)))) console.log(`[${name}] ${l}`); };
  k.stdout.on("data", show); k.stderr.on("data", show);
  k.on("exit", (c) => { if (!closing) { console.error(`「${name}」自己停了（代碼 ${c}）。`); stop(1); } });
  return k;
}
// 直接用 node 執行 firebase-tools，關閉時才找得到全部的子程序
function firebaseTool() {
  if (process.env.FIREBASE_TOOLS_JS) return process.env.FIREBASE_TOOLS_JS;
  const list = execFileSync(win ? "where" : "which", ["firebase"], { encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  for (const f of list) for (const g of [path.join(path.dirname(f), "node_modules"), path.join(path.dirname(f), "../lib/node_modules")]) {
    const js = path.join(g, "firebase-tools/lib/bin/firebase.js");
    if (existsSync(js)) return js;
  }
  throw new Error("找不到 firebase-tools。請先安裝：npm install -g firebase-tools");
}

const busy = [];
for (const [p, name] of Object.entries(PORTS)) if (await used(Number(p))) busy.push(`${p}（${name}）`);
if (busy.length) {
  console.error(`這些連接埠已經有程式在用：${busy.join("、")}。\n可能是上一次試玩的視窗還沒關，請先關掉它再試。`);
  process.exit(3);
}
for (const d of ["functions", "site"]) if (!existsSync(path.join(root, d, "node_modules"))) { console.error(`${d} 還沒有安裝套件，請先在 ${d} 資料夾執行 npm ci。`); process.exit(4); }

const t0 = Date.now(), env = { ...process.env, FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9199", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8180", FIREBASE_STORAGE_EMULATOR_HOST: "127.0.0.1:9299" };
console.log("1/3 開啟登入和資料庫模擬器…");
start("模擬器", process.execPath, [firebaseTool(), "emulators:start", "--project", "demo-ershui-land", "--only", official ? "auth,firestore,storage,functions" : "auth,firestore,storage"], { env: { ...process.env, FUNCTIONS_DISCOVERY_TIMEOUT: "60" } });
await until(9199, PORTS[9199]); await until(8180, PORTS[8180]); await until(9299, PORTS[9299]);
console.log("2/3 開啟後端…");
if (!official) start("後端", process.execPath, ["tests/backend/serve.mjs", "5101"], { env });
await until(5101, PORTS[5101]);
// 連接埠開了不代表函式載入好了：問到有回應為止
for (const end = Date.now() + 180000; ;) {
  const r = await fetch("http://127.0.0.1:5101/demo-ershui-land/asia-east1/studentLogin", { method: "POST", headers: { "content-type": "application/json" }, body: '{"data":{}}' }).then((x) => x.json()).catch(() => null); // 函式還沒載入時回的是純文字
  if (r?.error?.details?.code) break;
  if (Date.now() > end) throw new Error("後端一直沒有回應。");
  await new Promise((ok) => setTimeout(ok, 500));
}
if (has("--seed")) {
  const r = spawnSync(process.execPath, ["tests/local/seed.mjs"], { cwd: root, env, stdio: "inherit" });
  if (r.status) { console.error("測試資料沒有建立成功。"); stop(1); }
}
console.log("3/3 開啟網站…");
start("網站", process.execPath, ["node_modules/vite/bin/vite.js", "--port", "5179", "--strictPort"], { cwd: path.join(root, "site") });
await until(5179, PORTS[5179]);
console.log(`\nREADY ${((Date.now() - t0) / 1000).toFixed(1)} 秒\n學生：${SITE}\n老師：${SITE}teacher.html\n檢查：${SITE}check.html\n\n要結束，請在這個視窗按 Ctrl+C。`);
if (has("--open")) spawn(win ? "cmd" : "open", win ? ["/c", "start", "", SITE] : [SITE], { stdio: "ignore", detached: true }).unref();
