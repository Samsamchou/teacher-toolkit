# World Pup Soccer 3D：正式部署（2026-11-27）

**狀態：已部署。** 教師確認規格後依序回覆「接進正式遊戲」、「準備部署」、「確認部署」。2026-11-27 12:26:43（Asia/Taipei）完成 Firebase Hosting 發布：退出碼 0，成品 561 檔，上傳 46 個新檔。正式入口：<https://gamesinclass-5d9d1.web.app/worldpup?v=20261127soccer>。

- 目標：Firebase project／Hosting site `gamesinclass-5d9d1`，只部署 Hosting。
- 版本：`2026.11.27-soccer-3d.1`／production（取代 `2026.11.27-power-card-art.1`）。
- 發布命令（C 槽建置副本 `%TEMP%\gsg-bowling3d-20261126`）：`firebase deploy --only hosting --project gamesinclass-5d9d1 --non-interactive`。

## 內容

- World Pup Soccer 改為 3D 球場（`src/soccer3d/`，`Soccer3DLane.jsx` 延後載入，39 KB）：守門員撲救、球網鼓起、慢動作重播、最後一球全場暗下＋聚光燈。
- 五張卡沿用原規則，在 3D 球場揭曉後等老師按 OKAY；卡面插圖 `public/cards/soccer-*.png`（5 張）。
- 音效：Freesound CC0 錄音（教師同意清單後下載）＋edge-tts 播報，`public/soccer3d/audio/`（18 個檔＋manifest）。
- Unscramble 的 Soccer 獎勵用同一個元件，也變 3D。
- 規則與計分（`worldpup-model.mjs`）沒有改；沒有 WebGL 2 時退回原本 2D。
- 詳細做法與驗證：`SOCCER3D-PILOT-20261127.md`。

## 部署前證據

- 正式站現況：`2026.11.27-power-card-art.1`（Last-Modified 2026-11-27 08:22:03 台北時間），之後沒有別的發布。
- `public/release.json`：版本、4 個改過的來源雜湊（`WorldPupSoccerGame.jsx`、`worldpup.css`、`bowling3d/bowling3d.css`、`game3d/card-art.mjs`），新增 7 個 `soccer3d/*` 來源（共 110 個；試片頁檔案不列入），`soccer3d` 區塊記錄 18 個音效與 5 張卡圖的 SHA-256。
- C 槽隔離副本：`npm test` 127／127、`test:bowling` 15／15、`test:bowling3d` 8／8、`test:basket3d` 9／9、`test:soccer3d` 4／4、`test:plinkoh` 25／25、`test:slot` 9／9、worldpup 單元測試 25／25；`npm run build`（發版檢查＋Vite）通過，成品 561 檔。
- 瀏覽器整套測試 `tests/worldpup-browser.mjs`（headless Edge，本機）連跑兩次通過、沒有頁面錯誤。
- 和上一次正式版比對（`qa/soccer3d-production-20261127/diff-vs-power-card-art.json`）：新增 24 個非程式檔（5 張 `/cards/soccer-*.png`、19 個 `/soccer3d/audio/*`，約 1.9 MB）；20 個程式包換新檔名、19 個舊程式包移除；同名改變的只有 `index.html`、`release.json`；試片頁沒有進成品。建置清單：`qa/soccer3d-production-20261127/build-manifest.json`。

## 還沒驗證

- 登入後的正式畫面（不代填通行碼）、教室大螢幕投影、iPad／Safari、喇叭音量平衡。

## 發布後讀回

- 發布前再核對：正式站仍是 `2026.11.27-power-card-art.1`；成品 561／561 檔與清單一致；C 槽副本的 `src`、`public` 與 G 槽完全一致。
- `node scripts/verify-bowling3d-production.mjs qa/soccer3d-production-20261127`：正式版本 `2026.11.27-soccer-3d.1`，**124／124** 個關鍵檔案 SHA-256 一致（含 19 個 `/soccer3d/audio/*`、5 張 `/cards/soccer-*.png`、`Soccer3DLane`／`WorldPupSoccerGame` 程式包）；五個路由 HTTP 200，Last-Modified 2026-11-27 12:26:43 台北時間。
- 發布後第一次讀回（約 40 秒內）有 8 個程式包回傳 731 bytes、雜湊不符；改用 curl 逐一下載都與成品一致，1 分鐘後重跑讀回 124／124 全部一致。判斷是 CDN 剛發布時的暫時狀態；第一次結果保留在 `production-verification-first-attempt.json`。
- 正式站匿名開啟 `/worldpup`：顯示教師登入頁、`release.json` 為新版、足球音效可讀取，console 無錯誤。

## 復原

Firebase Console → Hosting → 發布紀錄，還原 2026-11-27 08:22 的版本即回到 `2026.11.27-power-card-art.1`。
