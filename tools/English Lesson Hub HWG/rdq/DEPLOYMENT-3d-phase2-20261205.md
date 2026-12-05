# 3D 單人遊戲第二段（Bowling／Animal Basketball 3D＋新遊戲 Baseball）：正式部署（2026-12-05）

**狀態：已部署。** 教師 2026-12-05 依序回覆「現在準備部署」、「確認部署」。2026-12-05 11:01（台北）發布完成：

- **liveV2**：`livev2-00027-nux` → `livev2-00028-keh`，ACTIVE／Ready；7 個 LIVE_* 設定與 Secret 綁定前後相同；部署後雲端原始碼 44 檔與副本逐位元相同。
- **Hosting lesson-hub-v03**：`4f97d3c3d9354694` → `sites/lesson-hub-v03/versions/c08f436301f33d5b`（UTC 2026-12-05T03:01:05Z）。
- 13 個 Functions 只有 liveV2 更新；預設 Hosting、規則不變。正式入口：https://lesson-hub-v03.web.app/lab 。

製作與本機驗證：`rdq/PILOT-3d-phase2-20261205.md`。

## 部署目標（精確範圍）

Firebase 專案 `hwg7teaching`，帳號 `u9431818@gmail.com`：

1. **Cloud Functions：只更新 `liveV2`**（`functions:teacher-access:liveV2`）。其他 12 個 Functions、Firestore／Storage 規則、預設 Hosting 都不動。
2. **Hosting：`lesson-hub-v03`**。

為什麼這次要動 liveV2：Baseball 的結果由伺服器決定（每次揮棒至少 1 分、曲球揮棒後才決定），課堂與分配都要在伺服器認得 `baseball`。

## 這次上線的內容

- 課堂「本堂課單人遊戲」與分配的 **Bowling Game、單人籃球換成 3D**（裝置支援 WebGL 2 時；不支援或網址加 `?no3d=1` 用原本 2D）。規則與伺服器結果不變。
- **新遊戲 Baseball** 出現在課堂與分配的遊戲選單：選打擊區 1–7 揮棒一次，打到外野牆的數字得分；HOME RUN 飛出 8 分、接殺 1 分；每次揮棒至少 1 分。3D 球場（右打者、30 fps）＋2D 備援。
- World Pup Soccer 3D（已上線）程式不變；因為四款共用 three.js，打包檔名會換，學生第一次會重新下載一次共用檔（壓縮後 139 KB）。
- Plink-oh!、Slot Machine 不變。

## 部署前證據（2026-12-05）

- **正式站現況**（唯讀）：Hosting `sites/lesson-hub-v03/versions/4f97d3c3d9354694`（今天 08:03 Soccer 3D），liveV2 `livev2-00027-nux`，Functions 13 個——與上一份部署紀錄相同，之後沒有別人發布。
- **建置副本** `%TEMP%\lesson-hub-3d-20261205`：用 robocopy 與 G 槽 `preview/` 鏡像（排除 node_modules、dist、本機測試資料、audit／qa 等文件夾），鏡像後逐檔比對相同；functions 內沒有其他環境檔。
- **檢查全部通過**（`checks.jsonl`）：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 342／342、Functions 10／10、語法、正式建置；site-data 原專案 PASS（errors 0）。
- **後端相對正式 liveV2 只改 3 個檔**：`generated/rewards.mjs`（遊戲清單加 Baseball）、`generated/assignment-domain.mjs`（分配可選 Baseball）、`generated/reward-sports.mjs`（Baseball 規則）。
- **LIVE_* 設定**：已由正式 liveV2 讀出 7 個（LIVE_AI_ENABLED、LIVE_AI_MODEL、LIVE_IMAGE_SEARCH_ENABLED、LIVE_MEDIA_ENABLED、LIVE_V2_ENABLED、LIVE_VIDEO_ENABLED、LIVE_WORKER_URL）寫成 `functions/.env.hwg7teaching`，**只在 Temp 副本**，不進專案或 qa。部署後腳本會確認 7 個值與 Secret 綁定前後相同，否則停止、不發布網站。
- **網站和正式站逐檔比對**（`qa/3d-phase2-production-20261205/diff-vs-live.json`，299 檔）：
  - 196 個檔與正式站完全相同；同名內容改變的只有 `index.html`。
  - 新檔：`bowling-host`、`basket-host`、`baseball-host`、共用 three.js（`audio3d-*`）、因打包改變而換檔名的 `LiveApp`、`SportRewards`、`index`、`domain`、`soccer-host` 等；`/live-3d/bowling/audio-v1/`（14）、`/live-3d/basketball/audio-v1/`（13）＋`hold-v1.webp`、`/live-3d/baseball/audio-v1/`（10）、`/live-3d/baseball/players-v1/`（17）。
  - `survivors/v1/game.pck`、`survivors/v2/engine.pck` 被比對工具列為新檔（下載大檔逾時），實際與上一版發布清單 SHA-256 相同。
  - 沒有舊的非程式檔被移除。

## 發布紀錄

- 第一次 `cloud.cjs deploy` 在分析程式時停止：Temp 副本的 `functions/` 沒有安裝套件（找不到 firebase-functions），**沒有上傳任何東西**；唯讀確認 liveV2 仍 `livev2-00027-nux`、Hosting 仍 `4f97d3c3d9354694`。在 `functions/` 依 lock 檔 `npm ci`（284 套件）後 Functions 測試 10／10、語法通過，第二次部署成功（第一次的紀錄 `deploy-functions-attempt1-no-modules.log`）。
- `http.cjs` 公開讀回 **299／299**（278 全文 SHA-256、21 大檔 gzip ETag＋長度），`/`、`/lab`、`/lab?assignment=000000` 都 200 且是新首頁，`init.json` 專案正確。
- `cloud.cjs after`：只有 liveV2 改變（其他 12 個不變）、預設 Hosting 不變、lesson-hub-v03 換新版。
- 正式 `/lab?join=` 匿名開啟正常、主控台沒有錯誤；`/live-3d/{baseball,bowling,basketball}/…` 200，快取 `public,max-age=31536000,immutable`。
- 證據：`qa/3d-phase2-production-20261205/`（不含原始碼 zip，因為裡面有設定值）。
- 下次用 Temp 副本部署 Functions 前，先確認 `functions/node_modules` 存在。

## 當初排定的步驟

1. 再讀一次正式站，確定仍是 `4f97d3c3d9354694`／`livev2-00027-nux`（`cloud.cjs deploy` 內建檢查，有人先發布就停止）。
2. `LH_RELEASE=lesson-hub-3d-20261205 LH_EVIDENCE=lesson-hub-3d-phase2-evidence-20261205 node qa/reward-games-production-20261117/cloud.cjs deploy`：只部署 liveV2，確認新版 ACTIVE、LIVE_* 與 Secret 不變，下載部署後原始碼逐檔比對。
3. `cloud.cjs hosting`：發布 `lesson-hub-v03`。（若 functions 步驟出現 cleanup policy 錯誤，Hosting 不會發布，要單獨補。）
4. `http.cjs` 公開讀回 299 檔 SHA-256；`cloud.cjs after` 確認只有 liveV2 與 lesson-hub-v03 改變。
5. 正式站匿名開 `/lab?join=` 看主控台沒有錯誤；`/live-3d/baseball/…` 200、一年快取。

## 還沒驗證（部署後請老師試）

- 學校 iPad／Safari：三款 3D 的流暢度、按下到開始的感覺、聲音、第一次下載時間。
- 正式站老師登入後選 Baseball 上課、建立 Baseball 分配（不代填通行碼）。

## 復原

- Hosting：Firebase Console → Hosting（lesson-hub-v03）→ 發布紀錄，還原 `4f97d3c3d9354694`（Soccer 3D）或 `0da483dc7c8e9fae`（11/24）。
- liveV2：用 `previous-liveV2-source.zip`（Temp 證據資料夾）的原始碼重新部署 `livev2-00027-nux` 的內容。舊後端不認得 `baseball`，所以還原 liveV2 時網站也要一起還原。
