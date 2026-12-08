# 投影片編輯器圖形、96／120px 字級、右鍵複製：正式部署（2026-12-08）

**狀態：已部署。** 教師 2026-12-08 回覆「確認部署」。2026-12-08 17:31（台北）發布完成：

- **liveV2**：`livev2-00030-wax` → `livev2-00031-low`，ACTIVE／Ready；7 個 LIVE_* 設定（LIVE_AI_ENABLED、LIVE_AI_MODEL、LIVE_IMAGE_SEARCH_ENABLED、LIVE_MEDIA_ENABLED、LIVE_V2_ENABLED、LIVE_VIDEO_ENABLED、LIVE_WORKER_URL）與 Secret 綁定前後相同；部署後雲端原始碼 44 檔與副本逐位元相同，對舊版只差 `generated/slide-canvas.mjs`。
- **Hosting lesson-hub-v03**：`3591f012e0dd7eac` → `sites/lesson-hub-v03/versions/9381262ea9796516`（UTC 2026-12-08T09:31:19Z）。
- 13 個 Functions 只有 liveV2 更新；預設 Hosting、規則、Storage CORS 不變。正式入口：https://lesson-hub-v03.web.app/lab 。

規格：`rdq/RDQ-spec-canvas-shapes-copy-20261208.md`（confirmed）；本機驗收截圖 `preview/qa/canvas-shapes-copy-20261208/`（01–08）。

## 這次上線的內容

- **◇ 新增圖形**（教材投影片編輯器）：三角形、圓形、正方形、直線、箭頭、手繪線條，以及紅 ✗、綠 ○、綠 ✓ 批改符號；可改線條色、粗細（2–30）、填滿與填滿色；直線／箭頭兩端可拖曳；手繪按住拖曳畫一筆，Esc 或「完成手繪」結束。題目的學生題幹不放圖形。
- **字級**：加「超大 96px」「巨大 120px」（學生題幹對應 32px），伺服器字級上限 100 → 120。
- **右鍵選單**：📋 複製物件、📥 貼上、⬆ 移到最上層、⬇ 移到最下層、🔒 鎖定／解鎖、🗑 刪除；Ctrl+C／Ctrl+V。剪貼簿存在這台電腦的瀏覽器（localStorage），可以跨頁、跨課程；貼圖片／影片時沿用同一份雲端素材，目標頁滿 12 個素材會提示；貼第二支影片會先問是否取代。

## 部署前證據

- **正式站現況**（`cloud before`）：Hosting `3591f012e0dd7eac`、liveV2 `livev2-00030-wax`、Functions 13 個——與 15:18 影片預載上線時相同。
- **建置副本** `%TEMP%\lesson-hub-shapes-release-20261208`：robocopy 鏡像 G 槽 `preview/`（只排除最上層 node_modules、dist、.live-lab、audit、qa、offline-artifact 與 functions/node_modules；保留 `.env.production`），node_modules 從測試副本 `%TEMP%\lesson-hub-shapes-20261208` 複製；`src`、`tests`、`functions/generated`、`functions/src` 與 G 槽完全相同；`functions/` 沒有 .env 檔。
- **檢查全部通過**（`checks.jsonl`）：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 374／374、Functions 10／10、語法、正式建置；site-data 在原專案 PASS（Temp 副本找不到上層題庫，屬正常）。
- **網站對正式站**（`pre-diff.txt`，312 檔）：303 檔相同；`index.html` 改變；換名 `LiveApp-*.js/.css`、`index-*.js`、`domain-*.js`（各含 map）。沒有移除其他檔。

## 發布紀錄

- `cloud.cjs envfile`（ENV_KEYS 7 個 LIVE_*）→ `deploy`（只 liveV2，`backend-readiness.json` ready、runtimePreserved、secretBindingsPreserved、無差異）→ `hosting`。沒有 cleanup policy 錯誤。
- `http.cjs` 公開讀回 **312／312**（291 全文 SHA-256、21 大檔 ETag＋長度），`/`、`/lab`、`/lab?assignment=000000` 都 200 且是新首頁，`init.json` 專案正確。
- `cloud.cjs after`：只有 liveV2 改變（其他 12 個不變）、預設 Hosting 不變、lesson-hub-v03 換新版。
- 正式 `/lab?join=` 匿名開啟：主控台沒有錯誤；載入的 `LiveApp-eiPInK_H.js` 含「新增圖形」「複製物件」，`domain-BGhAUVTh.js` 含 120px「巨大」字級。
- 證據：`qa/canvas-shapes-production-20261208/`（不含原始碼 zip，因為裡面有設定值；zip 在 `%TEMP%\lesson-hub-shapes-evidence-20261208\`）。

## 還沒驗證（請老師用正式站試）

- 正式站編輯器實際加圖形、120px 存檔、右鍵複製貼到別頁與別門課（我沒有代填教師通行碼，這些是在本機驗收的）。
- 實體 iPad 觸控畫手繪、教室投影與學生 iPad 看圖形。
- 跨電腦複製不支援（剪貼簿只在同一台電腦的瀏覽器）。

## 復原

- **兩個要一起還原**：舊後端不認得 `shape` 物件與 100 以上字級，只還原 liveV2 會讓新存的投影片存檔被擋；只還原 Hosting 則無法編輯已有圖形的投影片。
- Hosting：Firebase Console → Hosting（lesson-hub-v03）→ 發布紀錄，還原 `3591f012e0dd7eac`。
- liveV2：用 `%TEMP%\lesson-hub-shapes-evidence-20261208\previous-liveV2-source.zip`（`livev2-00030-wax` 的內容）重新部署，保留 7 個 LIVE_* 設定。
- 已經存了圖形或 120px 文字的投影片，在還原後要先刪掉圖形、把字改回 80 以下才能再存檔。
