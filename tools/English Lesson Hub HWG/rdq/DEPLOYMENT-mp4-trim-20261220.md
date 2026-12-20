# 上傳 MP4 影片修剪起訖時間：正式部署（2026-12-20）

**狀態：已部署。** 教師 2026-12-20 回覆「部署」。13:33（台北）發布完成：

- **liveV2**：`livev2-00032-zub` → `livev2-00033-qay`，ACTIVE／Ready；7 個 LIVE_* 設定與 Secret 綁定前後相同（`backend-readiness.json`：runtimePreserved、secretBindingsPreserved、無差異）。
- **Hosting lesson-hub-v03**：`8f8dfcb29721ec8b` → `sites/lesson-hub-v03/versions/d13dd010a9470a81`（UTC 2026-12-20T05:33:32Z）。
- 13 個 Functions 只有 liveV2 更新；預設 Hosting 不變。正式入口：https://lesson-hub-v03.web.app/lab 。

規格：`rdq/RDQ-spec-mp4-trim-20261220.md`（confirmed，實作結果在卡片最後）。

## 這次上線的內容

- 投影片畫布上的上傳影片（`kind: 'video'`）可帶 `trim: {start, end}`（整數秒、至少 5 秒）。
- 上傳影片後自動跳出「修剪影片」視窗（轉檔排隊中的不跳）；選取影片有「✂ 修剪影片」；多「⏮ 設為開始／⏭ 設為結束」。
- 播放（編輯器、老師開課、學生題目影片、分配作答頁）只播片段：從開始時間播、到結束自動停、重播從開始；播放列進度從片段開頭算。
- 伺服器同步：`blockVideoTrim` 會讀同步影片的片段，老師播放／跳轉夾在片段內、播到結束自動停。

## 部署前證據（`qa/mp4-trim-production-20261220/`）

- 建置副本 `%TEMP%\lesson-hub-mp4-trim-20261220`（含 `.env.production`；`src`、`tests`、`functions/generated`、`functions/src`、`public`、`scripts` 與 G 槽逐檔相同）。
- 部署前比對：正式站是 12/10 賽車版（無他人更新）；正式 liveV2 原始碼與副本只差 `generated/slide-canvas.mjs`、`generated/video.mjs`；G 槽 12/10 部署後只有本次檔案有修改。
- `checks.jsonl`：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 380／380、Functions 10／10、語法、正式建置皆通過；site-data 在 Temp 副本找不到上層題庫（與以往相同），在專案資料夾跑通過（`site-data-project.log`）。
- 本機實測截圖：`preview/qa/mp4-trim-20261220/`。

## 發布紀錄

- `cloud.cjs before` → `envfile`（7 個 LIVE_*）→ `deploy`。第一次 deploy 在分析階段失敗（副本 `functions/node_modules` 缺 firebase-functions，`deploy-functions-attempt1-npm-missing.log`），**沒有任何雲端變更**；`functions/` 跑 `npm ci` 後重試成功 → `hosting`；部署後已刪除 Temp 的 `functions/.env.hwg7teaching`。
- 部署後 liveV2 原始碼與副本 44 檔相同（`deployed-liveV2-source-diff.json`；唯一差異是已刪除的設定暫存檔）。
- `http.cjs` 公開讀回 **338／338**（317 全文 SHA-256、21 大檔 ETag＋長度），`/`、`/lab`、`/lab?assignment=000000` 都 200，專案正確。
- `cloud.cjs after`：只有 liveV2 改變（其他 12 個不變）、預設 Hosting 不變。
- 正式 `/lab?join=000000` 匿名開啟：「雲端 v2」、主控台沒有錯誤。
- 原始碼 zip（不放專案）：`%TEMP%\lesson-hub-mp4-trim-evidence-20261220\previous-liveV2-source.zip`、`deployed-liveV2-source.zip`。

## 還沒驗證（請老師用正式站試）

- 正式站編輯器：上傳 MP4 → 修剪 → 開課播放（我沒有代填教師通行碼，也沒有寫入正式資料）。
- 已存在的 story01.mp4 事後修剪、改回完整影片。
- 實體 iPad Safari 學生端題目影片／分配作答頁。
- 未 commit。

## 復原

- 兩個要一起還原：Hosting 還原 `8f8dfcb29721ec8b`；liveV2 用 `previous-liveV2-source.zip` 重新部署（保留 7 個 LIVE_* 設定）。
- 只還原 Hosting 時，已經存了 trim 的 MP4 在舊網頁會照完整影片播放；只還原 liveV2 時，帶 trim 的課程存檔會被舊伺服器擋下。
