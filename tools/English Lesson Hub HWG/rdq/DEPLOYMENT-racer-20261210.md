# Kart Racing（3D 賽車）單人課間遊戲：正式部署（2026-12-10）

**狀態：已部署。** 教師 2026-12-10 回覆「同意正式上線」。2026-12-10 12:19（台北）發布完成：

- **liveV2**：`livev2-00031-low` → `livev2-00032-zub`，ACTIVE／Ready；7 個 LIVE_* 設定與 Secret 綁定前後相同（`backend-readiness.json`：runtimePreserved、secretBindingsPreserved、無差異）。
- **Hosting lesson-hub-v03**：`9381262ea9796516` → `sites/lesson-hub-v03/versions/8f8dfcb29721ec8b`（UTC 2026-12-10T04:19:14Z）。
- 13 個 Functions 只有 liveV2 更新；預設 Hosting、規則不變。正式入口：https://lesson-hub-v03.web.app/lab 。

規格：`rdq/RDQ-spec-racer-two-builds-20261210.md`（confirmed，從學習扶助考古題專案 `sites/racer-proto/docs/` 複製）。變更包與說明另存一份在 `G:\我的雲端硬碟\學習扶助考古題\sites\racer-lessonhub\`。

## 這次上線的內容

- 新單人課間遊戲 **Kart Racing**（代號 `racer`），課堂與分配（作業）都可選，和 Bowling、Basketball、Soccer、Baseball、Slot、Plink-oh 並列。
- **回合**：1 次機會 = 1 回合 25 秒（3-2-1 倒數不算）；按住 ◀ ▶（或鍵盤左右鍵）左右移動收集星星，撞到障礙減速。
- **計分**：1 顆星 1 分；iPad 回報顆數，伺服器每回合最多收 30 分（`RACER_CAP`），非整數或超過 999 拒收。
- **配置**：星星／障礙／加速板位置由伺服器種子決定（`sports3d/racer-layout.mjs`）。
- **老師切題／公布答案／Eyes Up Front**：賽車立刻結束，已收集的星星照算（回報在切題後仍收；racer 的回報不檢查 revision／blockId，只認同一個未完成回合）。
- **老師投影畫面**：標題旁「🎮 遊戲進行中 N 人」（`room.gamesInPlay`，有未完成回合的學生數）。
- **中斷**：重新整理後「繼續賽車（不重複扣次數）」。
- **載入**：10 個 GLB 約 1.9 MB，整堂課下載一次（`preload3D('racer')`）；不支援 WebGL 2 或被判定太慢 → 2D 俯視版（`racer-2d.js`，不下載模型）。
- **聲音**：全部程式合成（`racer-audio.js`）；課堂預設靜音、分配預設有聲。黃／藍車記在裝置（`lh-racer-preferences`／`lh-assignment-racer-preferences`）。

## 檔案

- 伺服器規則：`src/live/reward-sports.mjs`（`RACER_SECONDS`、`RACER_CAP`、`endsItself`）、`rewards.mjs`、`domain.mjs`（`gamesInPlay`）、`src/assignments/assignment-domain.mjs`、`assignment-rewards.mjs`；`functions/generated/` 同步 5 檔。
- 前端：`src/live/RacerReward.jsx`、`racer.css`、`sports3d/racer-host.js`、`racer-2d.js`、`racer-audio.js`、`racer-layout.mjs`、`racer-track.mjs`；接線 `sports3d/preload.mjs`、`RewardGames.jsx`、`LiveApp.jsx`。
- 素材：`public/live-3d/racer/v1/*.glb`（Tripo 模型，縮貼圖）。
- 測試：`tests/live-sports.test.mjs`（+2）、`tests/assignment-rewards.test.mjs`。

## 部署前證據（`qa/racer-production-20261210/`）

- 開發與建置副本 `%TEMP%\lesson-hub-racer-20261210`（含 `.env.production`；`src`、`tests`、`functions/generated`、`functions/src`、`public/live-3d/racer` 與 G 槽逐檔相同）。放進 G 槽前比對過 15 個既有檔的 SHA-256，沒有被別人改過。
- `checks.jsonl`：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 376／376、Functions 10／10、語法、正式建置皆通過；site-data 在 Temp 副本找不到上層題庫（與以往相同）。
- 本機流程（Playwright，`classroom.py`、`assignment.py`、`fallback.py`、`auto.py`，截圖 `sheet.jpg`）：課堂兩回合＋老師中途下一頁強制結束、分配三回合、2D 備援、比賽中重新整理皆通過；第 2 回合起模型下載 0 次。
- 自動駕駛試算：完美路線 47–62 顆、不轉彎 14–29 顆。

## 發布紀錄

- `cloud.cjs before` → `envfile`（7 個 LIVE_*）→ `deploy`（只 liveV2）→ `hosting`；部署後已刪除 Temp 的 `functions/.env.hwg7teaching`。
- `http.cjs` 公開讀回 **338／338**（317 全文 SHA-256、21 大檔 ETag＋長度），`/`、`/lab`、`/lab?assignment=000000` 都 200 且是新首頁，`init.json` 專案正確。
- `cloud.cjs after`：只有 liveV2 改變（其他 12 個不變）、預設 Hosting 不變。
- 正式 `/lab?join=000000` 匿名開啟：主控台沒有錯誤。
- 原始碼 zip（含設定值，不放專案）：`%TEMP%\lesson-hub-racer-evidence-20261210\previous-liveV2-source.zip`、`deployed-liveV2-source.zip`。
- 另有 Hosting 預覽頻道 `racer-test`（2026-12-24 到期）`https://lesson-hub-v03--racer-test-fhm79d4z.web.app/racer-demo/`：不登入、不記成績的試玩頁，原始碼在變更包 `qa/demo/`，不在正式站。

## 還沒驗證（請老師用正式站試）

- 正式站實際開一堂選 Kart Racing 的課與一份分配（我沒有代填教師通行碼，也沒有寫入正式學生資料；課堂與分配流程是在本機驗收的）。
- 實體 iPad：聲音、流暢度、◀ ▶ 手感、舊 iPad 是否正確退回 2D。
- 難度：不轉彎也可能拿到接近 30 分，是否要調整由老師決定（改 `racer-layout.mjs` 密度或 `RACER_CAP`，後者要重新部署 liveV2）。
- 未 commit。

## 復原

- 先還原 Hosting（Firebase Console → Hosting lesson-hub-v03 → 發布紀錄，還原 `9381262ea9796516`），選單就不再出現 Kart Racing；liveV2 多認得一個遊戲代號不影響其他遊戲，可以不動。
- 已經把 `rewardGame` 存成 racer 的課程，在舊網頁上要改選別的遊戲。
- 要連 liveV2 一起還原：用上面的 `previous-liveV2-source.zip` 重新部署，保留 7 個 LIVE_* 設定。
