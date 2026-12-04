# Plink-oh! 3D：正式部署（2026-11-27）

**狀態：已部署。** 教師依序回覆「接進正式遊戲」、「準備部署」、「確認部署」。2026-11-27 16:42（Asia/Taipei，Last-Modified 16:42:18）完成 Firebase Hosting 發布：退出碼 0，成品 574 檔，上傳 34 個新檔。正式入口：<https://gamesinclass-5d9d1.web.app/plinkoh?v=20261127plinko>。

- 目標：Firebase project／Hosting site `gamesinclass-5d9d1`，只部署 Hosting。
- 版本：`2026.11.27-plinko-3d.1`／production（取代 `2026.11.27-soccer-3d.1`）。
- 發布命令（C 槽建置副本 `%TEMP%\gsg-bowling3d-20261126`）：`firebase deploy --only hosting --project gamesinclass-5d9d1 --non-interactive`。

## 內容

- Plink-oh! 改為 3D 釘板（`src/plinko3d/`，`Plinko3DLane.jsx` 延後載入，2.26 MB／壓縮後約 850 KB，含 Rapier 物理引擎，只在打開 Plink-oh 時下載）。
- 分數由 3D 真實彈跳決定：碰到的柱子與落下的槽交給原本規則 `SETTLE`；`plinkoh-model.mjs`、`plinkoh-cards.mjs` 沒有改。
- 六張功能卡沿用原規則：老師選卡後在 3D 釘板翻卡、按 OKAY 才放球。
- 播報錄音 `public/plinko3d/audio/`（10 句，edge-tts，和其他 3D 遊戲同一位播報員）。
- 沒有 WebGL 2 時退回原本 2D 釘板；Phonics 接的 Plink-oh 用同一個元件。
- 詳細做法與驗證：`PLINKO3D-PILOT-20261127.md`。

## 部署前證據

- 正式站現況：`2026.11.27-soccer-3d.1`（Last-Modified 2026-11-27 12:26:43 台北時間），之後沒有別的發布。
- `public/release.json`：版本、3 個改過的來源雜湊（`PlinkOhGame.jsx`、`plinkoh.css`、`game3d/card-art.mjs`），新增 5 個 `plinko3d/*` 來源（共 115 個；試片頁 `Plinko3DPilot.jsx`、`pilot-main.jsx` 不列入），`plinko3d` 區塊記錄 10 個播報錄音的 SHA-256。
- 讀回腳本 `scripts/verify-bowling3d-production.mjs`、`scripts/bowling3d-build-manifest.mjs` 加入 `/plinko3d/`、`Plinko3DLane`、`PlinkOhGame`。
- C 槽隔離副本：`npm test` 127／127、`test:bowling` 15／15、`test:bowling3d` 8／8、`test:basket3d` 9／9、`test:soccer3d` 4／4、`test:plinko3d` 4／4、`test:plinkoh` 25／25、`test:slot` 9／9；`npm run build`（發版檢查＋Vite）通過，成品 574 檔。
- 和正式版比對（`qa/plinko3d-production-20261127/diff-vs-soccer-3d.json`）：新增 11 個非程式檔（`/plinko3d/audio/*`，約 92 KB）；新增 `Plinko3DLane` 程式包，其他 20 個程式包換新檔名、19 個舊程式包移除；同名改變的只有 `index.html`、`release.json`；試片頁沒有進成品。
- 成品 574／574 檔與建置清單 `qa/plinko3d-production-20261127/build-manifest.json` 一致；C 槽副本的 `src`、`public` 與 G 槽完全一致。
- 本機完整打一場（內建瀏覽器，開發伺服器）見 `PLINKO3D-PILOT-20261127.md`。

## 發布後讀回

- 發布前再核對：正式站仍是 `2026.11.27-soccer-3d.1`；成品 574／574 檔與清單一致；C 槽副本的 `src`、`public` 與 G 槽完全一致。
- `node scripts/verify-bowling3d-production.mjs qa/plinko3d-production-20261127`：正式版本 `2026.11.27-plinko-3d.1`，**136／136** 個關鍵檔案 SHA-256 一致（含 `Plinko3DLane` 程式包與 11 個 `/plinko3d/audio/*`）；五個路由 HTTP 200，`/plinkoh` 也 200，Last-Modified 2026-11-27 16:42:18 台北時間。第一次讀回就全部一致。
- 正式站匿名開啟 `/plinkoh`：顯示教師登入頁、`release.json` 為新版、播報錄音可讀取（200），console 無錯誤。

## 還沒驗證

- 登入後的正式畫面（不代填通行碼）、教室大螢幕投影、iPad／Safari、喇叭音量；Phonics 流程裡的 Plink-oh。

## 復原

Firebase Console → Hosting → 發布紀錄，還原 2026-11-27 12:26 的版本即回到 `2026.11.27-soccer-3d.1`。
