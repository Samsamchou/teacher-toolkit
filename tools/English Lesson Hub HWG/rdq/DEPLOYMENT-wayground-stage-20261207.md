# Teacher-led 投影改版第 1 段（Wayground 式舞台＋倒數鎖題）：正式部署（2026-12-07）

**狀態：已部署。** 教師 2026-12-07 回覆「授權部署 Hosting＋liveV2」。2026-12-07 09:38（台北）發布完成：

- **liveV2**：`livev2-00028-keh` → `livev2-00029-cuz`，ACTIVE／Ready；7 個 LIVE_* 設定（LIVE_AI_ENABLED、LIVE_AI_MODEL、LIVE_IMAGE_SEARCH_ENABLED、LIVE_MEDIA_ENABLED、LIVE_V2_ENABLED、LIVE_VIDEO_ENABLED、LIVE_WORKER_URL）與 Secret 綁定前後相同；部署後雲端原始碼 44 檔與副本逐位元相同。
- **Hosting lesson-hub-v03**：`06802633ca08a731` → `sites/lesson-hub-v03/versions/620baeb2d5aa8644`（UTC 2026-12-07T01:38:21Z）。
- 13 個 Functions 只有 liveV2 更新；預設 Hosting、規則不變。正式入口：https://lesson-hub-v03.web.app/lab 。

規格：`rdq/RDQ-spec-teacher-led-wayground-layout-20261207.md`（confirmed）；本機驗收截圖 `preview/qa/wayground-stage-20261207/`。

## 這次上線的內容

- 教師按「檢查並開始 Teacher-led」後的畫面改成全螢幕舞台：左上加入碼＋QR 小圖示（點開大 QR）、右上全螢幕、中間放大內容＋深色外框、下方工具列、右下洋紅大「下一頁」（開課前是「開始上課」）。
- 開課前右欄：大加入碼、QR、已加入名單。題目頁右欄：學號＋對錯顏色、回答者 n/N、倒數、可展開的答案彙整與人工評分。
- 鎖題（或時間到）自動切「回應」：答對率圓環、正確／不正確／尚未作答、各選項人數；「公布答案」＝公布給學生並在大螢幕題目上綠底標正解。
- 「更多 ⋯」：開始上課、暫停討論、結束課堂、背景音樂。快捷鍵 →／空白／PageDown、←／PageUp、F。全螢幕時工具列 3 秒自動隱藏。
- **後端**：開放作答可選 不限／20／30／60／90 秒；時間到快照回報 locked、拒收作答（「作答時間已結束」），暫停會凍結倒數。沒選秒數時沿用題目原設定（精熟題不計時，與以前相同）。
- 學生端畫面、分配（assignment）不變。

## 部署前證據

- **正式站現況**（`cloud before`）：Hosting `06802633ca08a731`、liveV2 `livev2-00028-keh`、Functions 13 個——與 12/05 最後一次部署相同。
- **原始碼範圍**：G 槽 `preview/` 對 12/05 發布副本只差 `LiveApp.jsx`、`JoinPanel.jsx`、`domain.mjs`（＋`functions/generated/live-domain.mjs`）與新檔 `TeacherStage.jsx`、`stage-summary.mjs`、`stage.css`。後端對正式 liveV2 只差 `generated/live-domain.mjs`。
- **建置副本** `%TEMP%\lesson-hub-wayground-release-20261207`（robocopy 鏡像，排除 node_modules、dist、.live-lab、audit、qa、offline-artifact；functions 已有 node_modules）。
- **檢查全部通過**（`checks.jsonl`）：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 348／348、Functions 10／10、語法、正式建置；site-data 在原專案 PASS（errors 0；Temp 副本找不到上層題庫，屬正常）。
- **網站對正式站**（`diff-vs-live.json`，301 檔）：294 檔相同；換名 `LiveApp-*.js/.css`、`index-*.js`（各含 map）；同名改變 `index.html`、`domain-*.js.map`。沒有移除其他檔。

## 發布紀錄

- `cloud.cjs envfile` → `deploy`（只 liveV2）→ `hosting`（301 檔，上傳 7 個新檔）。沒有 cleanup policy 錯誤。
- `http.cjs` 公開讀回 **301／301**（280 全文 SHA-256、21 大檔 ETag＋長度），`/`、`/lab`、`/lab?assignment=000000` 都 200 且是新首頁，`init.json` 專案正確。
- `cloud.cjs after`：只有 liveV2 改變（其他 12 個不變）、預設 Hosting 不變、lesson-hub-v03 換新版。
- 正式 `/lab?join=` 匿名開啟正常、主控台沒有錯誤。
- 證據：`qa/wayground-stage-production-20261207/`（不含原始碼 zip，因為裡面有設定值）。

## 還沒驗證（請老師用正式站試）

- 教師登入後的新舞台畫面（我沒有代填通行碼，所以正式站的教師畫面是在本機驗收的）。
- 一般 Chrome 的全螢幕與工具列自動隱藏（App 內建瀏覽器擋全螢幕）。
- 正式站 QR 視窗、真的平板掃碼加入。
- 影片投影片（元件未改）、AI 錄音題的人工放行（移到「答案彙整與人工評分」展開區）。
- 部署前已開的課堂（例如 771031）：老師頁重新整理即換新版面；這些課堂沒有 `openSeconds`，照舊相容。

## 復原

- Hosting：Firebase Console → Hosting（lesson-hub-v03）→ 發布紀錄，還原 `06802633ca08a731`。
- liveV2：用 `%TEMP%\lesson-hub-wayground-evidence-20261207\previous-liveV2-source.zip` 的原始碼重新部署（`livev2-00028-keh` 的內容）。舊後端不認得 `seconds`（會忽略），新網站搭舊後端仍可用，只是倒數不會自動鎖題。
