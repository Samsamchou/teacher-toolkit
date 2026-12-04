# Baseball（新遊戲）：正式部署（2026-11-28）

**狀態：已部署。** 教師依序回覆「接進正式遊戲」、「準備部署」、「確認部署」。2026-11-28 13:54（Asia/Taipei，Last-Modified 13:54:54）完成 Firebase Hosting 發布：退出碼 0，成品 618 檔，上傳 67 個新檔。正式入口：<https://gamesinclass-5d9d1.web.app/baseball?v=20261128baseball>（或首頁遊戲架的 Baseball 卡片）。

- 目標：Firebase project／Hosting site `gamesinclass-5d9d1`，只部署 Hosting（沒有改 Functions、Firestore／Storage 規則）。
- 版本：`2026.11.28-baseball.1`／production（取代 `2026.11.27-plinko-3d.1`）。
- 發布命令（C 槽建置副本 `%TEMP%\gsg-bowling3d-20261126`）：`firebase deploy --only hosting --project gamesinclass-5d9d1 --non-interactive`。

## 內容

- 新遊戲 Baseball：首頁遊戲架多一張卡片「Baseball／歡樂棒球」，路徑 `/baseball`；程式包點開才下載（50 KB，壓縮後 19 KB；three.js 用其他 3D 遊戲共用的那一包）。
- 玩法：老師口頭出題並按 CORRECT／WRONG；答對選打擊區 1–7 把球打向外野牆的分數，再選壘。SAFE＝牆分＋壘分，OUT 也有 1 分（教師指定：揮棒一定有分數）。2–5 隊、1–10 回合；第 1、3、5 隊右打，第 2、4 隊左打；強力球、曲球、下雨打雷可關。
- 規則 `baseball-model.mjs`（固定種子）；外殼 `BaseballGame.jsx`；球場 `baseball3d/`。比賽進度存在瀏覽器（`classroom-club-baseball-v1`），可接續。沒有 WebGL 2 時顯示說明畫面。
- 角色：`public/baseball3d/players/`（10 個姿勢＋球衣遮罩共 20 張 PNG，Codex CLI 生圖，握棒與收棒姿勢經教師確認）。
- 音效：`public/baseball3d/audio/`（Freesound CC0 錄音 9 個＋edge-tts 播報 10 句，清單經教師同意）。
- 其他遊戲的程式沒有改；`main.jsx`、`model.mjs`、`backup.js`、`candy.css` 只加入 Baseball 的入口、內建清單與首頁卡片樣式。
- 詳細做法與驗證：`BASEBALL3D-PILOT-20261128.md`；規格：`rdq/RDQ-spec-baseball-3d-20261128.md`。

## 部署前證據

- 正式站現況：`2026.11.27-plinko-3d.1`（Last-Modified 2026-11-27 16:42:18 台北時間），之後沒有別的發布。
- `public/release.json`：新版本；4 個改過的來源雜湊（`main.jsx`、`model.mjs`、`backup.js`、`candy.css`）；新增 11 個來源（`baseball-model.mjs`、`BaseballGame.jsx`、`baseball.css`、8 個 `baseball3d/*`；試片頁 `Baseball3DPilot.jsx`、`pilot-main.jsx` 不列入），共 126 個；`baseball` 區塊記錄 19 個音效與 20 張球員圖的 SHA-256。
- 讀回腳本 `scripts/verify-bowling3d-production.mjs`、`scripts/bowling3d-build-manifest.mjs` 加入 `/baseball3d/` 與 `BaseballGame`。
- C 槽隔離副本：`npm test` 127／127、`test:baseball` 15／15、`test:worldpup` 25／25、`test:plinkoh` 25／25、`test:bowling` 15／15、`test:bowling3d` 8／8、`test:basket3d` 9／9、`test:soccer3d` 4／4、`test:plinko3d` 4／4、`test:slot` 9／9；`npm run build`（發版檢查＋Vite）通過，成品 618 檔。
- 和正式版比對（`qa/baseball-production-20261128/diff-vs-plinko-3d.json`）：新增 41 個非程式檔，全部在 `/baseball3d/audio/`（20 個）與 `/baseball3d/players/`（21 個），約 3.2 MB；新增程式包 `BaseballGame`（js＋css）與一個共用包 `card-kit`；另有 21 個程式包換新檔名、舊檔移除；同名改變的只有 `index.html`、`release.json`；沒有非程式檔被移除；試片頁沒有進成品。
- 成品 618／618 檔與建置清單 `qa/baseball-production-20261128/build-manifest.json` 一致；C 槽副本的 `src`、`public` 與 G 槽完全一致。
- 本機瀏覽器（開發伺服器）：首頁卡片 → 設定頁 → 用畫面按鈕打完 3 隊 × 3 回合 → 冠軍畫面 → 回設定頁 → 回首頁；重新整理可接續；沒有 console 錯誤。

## 發布後讀回

- 發布前再核對：正式站仍是 `2026.11.27-plinko-3d.1`；成品 618／618 檔與清單一致；C 槽副本的 `src`、`public` 與 G 槽完全一致。
- `node scripts/verify-bowling3d-production.mjs qa/baseball-production-20261128`：正式版本 `2026.11.28-baseball.1`，**179／179** 個關鍵檔案 SHA-256 一致（含 `BaseballGame` 程式包、20 個 `/baseball3d/audio/*`、21 個 `/baseball3d/players/*`）；五個路由 HTTP 200，`/baseball` 也 200，Last-Modified 2026-11-28 13:54:54 台北時間。第一次讀回就全部一致。
- 正式站匿名開啟 `/baseball`：顯示教師登入頁、`release.json` 為新版、播報錄音與球員圖可讀取（200）、球員清單 10 個姿勢，console 無錯誤。

## 還沒驗證

- 音效的實際聽感與音量（剪輯是看波形決定的）、實際流暢度、「減少動態」模式。
- 登入後的正式畫面（不代填通行碼）、教室大螢幕投影、iPad／Safari、喇叭。

## 復原

Firebase Console → Hosting → 發布紀錄，還原 2026-11-27 16:42 的版本即回到 `2026.11.27-plinko-3d.1`（首頁就不會有 Baseball 卡片）。
