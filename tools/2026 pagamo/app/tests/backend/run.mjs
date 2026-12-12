// 用法：node tests/backend/run.mjs [測試檔]   （啟動模擬器 → 跑整合測試 → 模擬器自動關閉）
// 連接埠被別人占用時只等待，不會關掉別人的程式。
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PORTS = [9199, 8180, 9299, 5101, 5199, 4400, 4500];
const busy = (port) => new Promise((ok) => {
  const s = net.connect({ port, host: "127.0.0.1" });
  s.once("connect", () => { s.destroy(); ok(true); });
  s.once("error", () => ok(false));
});
const end = Date.now() + Number(process.env.WAIT_MIN ?? 8) * 60000;
for (;;) {
  const used = (await Promise.all(PORTS.map(async (p) => ((await busy(p)) ? p : 0)))).filter(Boolean);
  if (!used.length) break;
  if (Date.now() > end) { console.error(`連接埠一直被占用：${used.join(", ")}`); process.exit(3); }
  console.log(`等待連接埠 ${used.join(", ")} …`);
  await new Promise((r) => setTimeout(r, 5000));
}
const only = process.argv[2] ?? "tests/backend/*.test.mjs";
const p = spawn("firebase", ["emulators:exec", "--project", "demo-ershui-land", "--only", "auth,firestore,storage,functions",
  `"node --test --test-concurrency=1 ${only}"`], { cwd: root, stdio: "inherit", shell: true,
  env: { ...process.env, FUNCTIONS_DISCOVERY_TIMEOUT: "60" } });
p.on("exit", (c) => process.exit(c ?? 1));
