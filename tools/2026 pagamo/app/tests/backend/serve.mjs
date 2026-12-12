// 用「一個程序」跑全部 functions（像正式的 Cloud Run：一個執行個體同時處理很多人）。
// Functions 模擬器是每個同時請求各開一個 Node 程序，25 人同時測會先把電腦塞滿，所以多人測試用這支。
// 用法：先開 auth、firestore 模擬器，再 node tests/backend/serve.mjs [port=5101]
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const fn = new URL("../../functions/", import.meta.url);
const PROJECT = "demo-ershui-land", port = Number(process.argv[2] ?? 5101);
process.loadEnvFile(fileURLToPath(new URL(`.env.${PROJECT}`, fn)));
Object.assign(process.env, { GCLOUD_PROJECT: PROJECT, FIREBASE_CONFIG: JSON.stringify({ projectId: PROJECT }) });
process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8180";
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9199";

process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= "127.0.0.1:9299";
process.env.MEDIA_BUCKET ??= `${PROJECT}.appspot.com`;
process.env.LAND_LOCAL_VOICE ??= new URL("../local/win-voice.mjs", import.meta.url).href;

const express = createRequire(new URL("package.json", fn))("express");
const api = await import(new URL("index.js", fn));
const app = express();
app.use(express.json({ limit: "32mb" }));
app.all(`/${PROJECT}/asia-east1/:name`, (req, res) => {
  const f = Object.hasOwn(api, req.params.name) ? api[req.params.name] : null;
  return f ? f(req, res) : res.status(404).json({ error: { message: "no function", status: "NOT_FOUND" } });
});
const server = app.listen(port, "127.0.0.1", () => console.log(`functions ready on ${port}`));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => server.close(() => process.exit(0)));
