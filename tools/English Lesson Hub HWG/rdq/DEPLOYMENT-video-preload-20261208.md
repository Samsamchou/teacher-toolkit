# 開始上課後影片預先載入：正式部署（2026-12-08）

**狀態：已部署。** 老師 2026-12-08 說「完成後直接進行部署正式站」，Storage CORS 選「一起加上」。最後一次發布在 15:18（台北），Hosting `6b78d241e45fb35f` → `e9a5dfe10beb8ee5`（15:12）→ `sites/lesson-hub-v03/versions/3591f012e0dd7eac`（15:18，標籤加亮）。規格與本機驗證見 `rdq/RDQ-spec-video-preload-20261208.md`，進度寫在卡片最後。

## 部署範圍

Firebase 專案 `hwg7teaching`，帳號 `u9431818@gmail.com`：

1. **Hosting `lesson-hub-v03`**：前端程式更新。
2. **Storage 值區 `hwg7teaching.firebasestorage.app` 的 CORS**：原本沒有設定（`null`）。現在只允許 `https://lesson-hub-v03.web.app` 和 `https://lesson-hub-v03.firebaseapp.com` 用 `GET`／`HEAD` 讀取，回應標頭限 `Content-Type`、`Content-Length`、`Content-Range`、`Accept-Ranges`，快取 3600 秒。用途是讓老師電腦把本站同步影片從簽名網址整支下載，必要時從中斷處續傳。檔案權限沒有改，影片仍然只能用 liveV2 發出的簽名網址讀取。

以下都沒有動：liveV2（`livev2-00030-wax`）和其他 12 個 Functions、Firestore／Storage 規則、預設 Hosting。

## 這次上線的內容

- 老師按「開始上課」後，老師電腦依頁面順序、從最近要播的開始，一支一支在背景預先載入影片。
  - **YouTube**：用隱藏的播放器以靜音、2 倍速先緩衝每支影片前 120 秒（修剪過的片段緩衝到片段結尾）。每支最多花 90 秒，全部輪過一次後再回頭補完長影片。翻到該頁時直接接手這個播放器，不必再按「準備觀看」。只在 Chrome／Edge 133 以後的版本有效，其他瀏覽器的標籤會說明。
  - **本站同步影片**：整支下載到老師電腦，中斷時自動續傳，最多 3 次。單支超過 200 MB、總量超過 400 MB 或電腦記憶體少於 4 GB 時不預先下載，改成翻到該頁時才載入。
  - 前景影片播放時，背景預載會暫停，把頻寬讓給正在播的影片。
- 老師畫面頂端顯示「🎬 影片預載 1／2 已就緒」標籤，第 2 次發布把標籤改成深藍底白字。
- 備課畫面的 YouTube 欄位和畫布影片對話框加了提示：「自己的影片改上傳 MP4」。
- 學生端、備課畫面和沒有影片的課程，行為都不變。

## 發布前證據

- **正式站現況**（唯讀，`cloud-before.json`，14:59）：Hosting `6b78d241e45fb35f`（12/07 17:02），liveV2 `livev2-00030-wax`，共 13 個 Functions。之後沒有別人發布。
- **建置副本** `%TEMP%\lesson-hub-video-preload-20261208`：含 `.env.production`；`functions/` 底下沒有環境檔。
- **第 1 次發布的檢查全部通過**（`checks.jsonl`）：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 366／366、Functions 測試、語法、正式建置；site-data 在原專案執行，PASS。
- **第 2 次發布的檢查**（`release2/checks.jsonl`，只改了 CSS）：model-sync、teacher-security、formal-gate、Node 測試、正式建置都通過。
- **和上一版逐檔比對**（`pre-diff.txt`，共 312 檔）：306 檔相同；有新檔名的只有 `index-*.js`、`LiveApp-*.js`、`LiveApp-*.css`（含 map），同名而內容改變的只有 `index.html`。圖片、音效、3D 素材都沒變。

## 發布紀錄

- **第 1 次**，15:12，版本 `e9a5dfe10beb8ee5`：讀回 312／312；`cloud after` 顯示 Functions 都沒變。證據在 `release1/`。
- **第 2 次**，15:18，版本 `3591f012e0dd7eac`：預載標籤在深色工具列上太暗，改成深藍底白字（`stage.css`）。
  - `http.cjs` 公開讀回 **312／312**：291 檔比對全文 SHA-256，21 個大檔比對 gzip ETag 和長度。
  - `/`、`/lab`、`/lab?assignment=000000` 都回 200，`init.json` 專案正確。
  - `cloud.cjs after`：13 個 Functions 都沒變（liveV2 仍是 `livev2-00030-wax`），預設 Hosting 沒變，只有 lesson-hub-v03 換版。`after` 的結束碼是 1，因為腳本預期 liveV2 會換版；這次只部署 Hosting，所以屬正常。
- **CORS**：
  - 套用前為 `null`（`storage-cors-before.json`）。
  - 套用的設定在 `storage-cors-applied.json`。
  - 套用後讀回相同（`storage-cors-after.json`）。
  - 以 lesson-hub-v03 來源送出的預檢請求，回應帶 `Access-Control-Allow-Origin`；其他網域不帶。
- **正式站檢查**（內建瀏覽器）：
  - 標示為「雲端 v2 測試版」，載入的是新版程式 `index-CA1ZtwWl.js`、`LiveApp-D7I3tmvr.js`、`LiveApp-CgNs_z6G.css`。
  - 學生入口 `/lab?join=` 正常顯示，主控台沒有新錯誤。
  - 教師頁沒有輸入教師通行碼時，會出現 liveV2 403 和「請先輸入教師通行碼」提示。這是沒有解鎖的正常結果；後端這次沒有改，也沒有替老師輸入通行碼。

## 本機慢速網路比較（改前／改後）

測試環境：本機 Chrome 真實視窗，經限速代理，YouTube 和本站影片各限 300 kbps。進入課堂後先停在第 1 頁 4 分鐘，再翻到影片頁按播放，觀看 45 秒。截圖和數據在 `preview/qa/video-preload-20261208/`（`before-*`、`after-*`、`*-result.json`）。

| | 改前 | 改後 |
|---|---|---|
| YouTube：按播放到開始 | 2.6 秒，卡 1 次（0.7 秒） | 0.3 秒，0 次 |
| 本站影片：45 秒內卡頓 | 4 次，共 39.6 秒 | 0 次（播的是老師電腦上的完整副本） |
| 是否需要先按「準備觀看」 | 需要 | 不需要 |

## 還沒驗證（請老師試）

- 把壓好的 Leo's Day 720p 上傳成「本站同步影片」，確認正式站轉檔成功：`tools/MIKE ESCPAEROOM/hwg7-u04-world-routines/canva-shohei/kie/clips/lesson-hub-upload/Leo_Day_I-at_v1_720p_hq.mp4`，35.4 MB。
- 用教室投影電腦的 Chrome 或 Edge 開課，確認頂端標籤會跑到「已就緒」，翻到影片頁後播放順暢。
- 教室實際網路速度與 YouTube 緩衝長度（本機只測過模擬的慢速網路）。

## 復原

- **Hosting**：在 Firebase Console → Hosting（lesson-hub-v03）→ 發布紀錄，還原 `6b78d241e45fb35f`（12/07 17:02 課堂版面修正版）。liveV2 不需要動。
- **CORS**：如要移除，執行 `gcloud storage buckets update gs://hwg7teaching.firebasestorage.app --clear-cors`。移除後本站影片仍可播放，只是不能預先下載。

## 證據

`qa/video-preload-production-20261208/`：cloud-before／after、checks、各檢查的 log、dist-manifest、pre-diff、production-readback、deploy-hosting.log、storage-cors-before／applied／after、`release1/`、`release2/`。壓縮檔和 App Check 站台鍵不放在證據裡。
