# 標籤題／填充題新出題方式＋選擇題圖片選項：正式部署（2026-12-20）

**狀態：已部署。** 教師 2026-12-20 回覆「部署」。14:47（台北）發布完成：

- **liveV2**：`livev2-00033-qay` → `livev2-00034-yif`，ACTIVE／Ready；7 個 LIVE_* 設定與 Secret 綁定前後相同（`backend-readiness.json`：runtimePreserved、secretBindingsPreserved、無差異）。
- **Hosting lesson-hub-v03**：`d13dd010a9470a81` → `sites/lesson-hub-v03/versions/18f45ef6bffbaa07`（UTC 2026-12-20T06:47:22Z）。
- 13 個 Functions 只有 liveV2 更新；預設 Hosting 不變。正式入口：https://lesson-hub-v03.web.app/lab 。

規格：`rdq/RDQ-spec-label-fill-choice-image-20261220.md`（confirmed，實作結果在卡片最後）。

## 這次上線的內容

- **填充題**：句子裡用 `[ ]` 框答案、`/` 分替代答案、「把選取的字變成空格」、旁邊即時學生預覽可試答；學生端一字母一格、多格有編號、Enter 換格；判分忽略大小寫、空白、句尾標點、引號樣式。
- **選擇題／多項選擇題**：每個選項可以是文字、圖片或圖加文字（`optionImages`）；學生端、老師回應頁、課後報告都顯示圖片。
- **標籤題**：點圖加框（最多 4 個）、框內打答案、拖動／方向鍵／改大小、藍點拉指示線、點底線自動貼齊、整句放圖片下方、干擾字卡（全部最多 8 張、至少 1 張干擾）；學生端左字卡右圖，點或拖字卡、交換、退回、全部重來；公布答案與課後報告把正解放回圖上。舊題（中心點格式）照常上課，第一次編輯才轉成框。
- 舊的標籤、填充出題介面已移除。

## 部署前證據（`qa/label-fill-choice-production-20261220/`）

- 建置副本 `%TEMP%\lesson-hub-label-fill-choice-20261220`（含 `.env.production`；`src`、`tests`、`functions/generated`、`functions/src`、`public`、`scripts` 與 G 槽逐檔相同）。
- 部署前比對：正式站仍是當天 13:33 的 MP4 修剪版（無他人更新）；正式 liveV2 原始碼與副本只差 `generated/live-domain.mjs`、`parity.mjs`、`review.mjs`、`slide-canvas.mjs`。
- `checks.jsonl`：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 396／396（含 functions 10 項）、Functions 10／10、語法、正式建置皆通過；site-data 在 Temp 副本找不到上層題庫（與以往相同），在專案資料夾跑通過（`site-data-project.log`）。
- 本機實測截圖：`preview/qa/label-fill-choice-20261220/01`–`10`（含本機課堂三種題型實跑到課後報告）。

## 發布紀錄

- `cloud.cjs before` → `envfile`（7 個 LIVE_*）→ `deploy`（一次成功）→ `hosting`；部署後已刪除 Temp 的 `functions/.env.hwg7teaching`。
- 部署後 liveV2 原始碼與副本 44 檔相同（`deployed-liveV2-source-diff.json`；唯一差異是已刪除的設定暫存檔）。
- `http.cjs` 公開讀回 **338／338**（317 全文 SHA-256、21 大檔 ETag＋長度），`/`、`/lab`、`/lab?assignment=000000` 都 200，專案正確。
- `cloud.cjs after`：只有 liveV2 改變（其他 12 個不變）、預設 Hosting 不變。
- 正式 `/lab?join=000000` 匿名開啟：「雲端 v2」、載入新版 `LiveApp-BQW7ZZIr.js`，本站資源全部 200；主控台有 1 筆第三方 400（部署前同一頁就有）。
- 原始碼 zip（不放專案）：`%TEMP%\lesson-hub-label-fill-choice-evidence-20261220\previous-liveV2-source.zip`、`deployed-liveV2-source.zip`。

## 還沒驗證（請老師用正式站試）

- 正式站編輯器實際出三種題、開課、學生作答（我沒有代填教師通行碼，也沒有寫入正式資料）。
- 實體 iPad Safari：手指拖字卡、字母格鍵盤輸入、圖片選項。
- 舊格式標籤題在出題畫面轉成新框（只有自動測試）。
- 分配作答頁實跑（和課堂共用同一組元件）。
- 未 commit。

## 復原

- 兩個要一起還原：Hosting 還原 `d13dd010a9470a81`；liveV2 用 `previous-liveV2-source.zip` 重新部署（保留 7 個 LIVE_* 設定）。
- 還原後，已經用新格式存的題目（標籤題的框、選擇題的圖片選項）在舊伺服器會被擋下或顯示不正確；還原前先確認老師有沒有用新格式出題。
