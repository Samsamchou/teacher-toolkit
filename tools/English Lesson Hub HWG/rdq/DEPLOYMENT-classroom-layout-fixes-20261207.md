# 課堂投影／iPad 版面四項修正：正式部署（2026-12-07）

**狀態：已部署。** 老師 2026-12-07 回覆「確認部署」。2026-12-07 17:02（台北）發布完成：Hosting `410cf2c34aa0fa8b` → `sites/lesson-hub-v03/versions/6b78d241e45fb35f`（UTC 2026-12-07T09:02:17Z）。規格與本機驗證：`rdq/RDQ-spec-classroom-layout-fixes-20261207.md`（進度在卡片最後）。

## 部署目標（精確範圍）

Firebase 專案 `hwg7teaching`，帳號 `u9431818@gmail.com`：**只部署 Hosting `lesson-hub-v03`**。liveV2（`livev2-00030-wax`）與其他 12 個 Functions、Firestore／Storage 規則、預設 Hosting 都不動。

## 這次上線的內容

1. 舊投影片（沒內文）圖片填滿標題下方（只改顯示，不改存檔）。
2. 沒圖題幹自動高度；所有題型「提交答案」固定在畫面底部；有圖選擇題在 iPad 橫放時四個選項都在提交列上方。
3. 6 款課間遊戲（籃球、Plink-oh、拉霸、保齡球、足球、棒球）的選擇與出手按鈕疊在遊戲畫面下緣，遊戲出現時自動捲到頂、一頁看完；分配遊戲頁同樣適用。
4. 老師按「公布答案」後大螢幕出現「✓ 正確答案」卡：母音題亮出全部正確字母與組合（bike : i_e）、填空／下拉／拖放把答案填回句子、排序列出順序。

## 發布前證據

- **正式站現況**（唯讀，`cloud-before.json`）：Hosting `410cf2c34aa0fa8b`（12/07 14:34）、liveV2 `livev2-00030-wax`、Functions 13 個——之後沒有別人發布。
- **建置副本** `%TEMP%\lesson-hub-layout-release-20261207`：node_modules 從上一版副本複製，其餘 robocopy 鏡像 G 槽 `preview/`；`src`、`public`、`tests`、`functions/src`、`functions/generated`、`scripts`、`config` 逐檔相同；`functions/` 沒有環境檔。
- **檢查全部通過**（`checks.jsonl`）：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 361／361、Functions 10／10、語法、正式建置；site-data 在原專案 PASS（Temp 副本找不到上層題庫屬正常）。
- **後端不受影響**：model-sync 把 G 槽 `functions/generated/` 舊的 `review.mjs`、`slide-canvas.mjs` 更新成和 `src/live` 一樣（已同步回 G 槽）。`review.mjs` 和正式 liveV2 原始碼（14:34 部署壓縮檔）SHA-256 相同；`slide-canvas.mjs` 這次只改 `canvasFor`，後端完全沒有呼叫——所以 liveV2 不用重新部署。
- **和上一版逐檔比對**（312 檔）：301 檔相同；新檔名只有 `LiveApp-*.js／.css`、`SportRewards-*`、`domain-*`、`index-*`（含 map）；同名改變只有 `index.html`；所有圖片、音效、3D 素材不變。

## 發布紀錄

- 第 1 次 16:59:27（版本 `19a918322c6e7603`）**有錯**：建置副本用 robocopy `/XF ".env*"` 排除環境檔，連 `.env.production`（前端公開設定 `VITE_LIVE_V2_TRANSPORT`、App Check 站台鍵）也排除了，網站被建成「本機驗收」模式，學生頁顯示「此新版目前僅供本機驗收，雲端服務尚未啟用。」。讀回時發現，紀錄在 `qa/classroom-layout-production-20261207/attempt1-no-env/`。**約 3 分鐘內（16:59–17:02）正式站無法開課加入。**
- 第 2 次 17:02:17（版本 `6b78d241e45fb35f`）：只把 `.env.production` 複製進建置副本（和上一版副本相同，值不寫入紀錄）、重新建置、重新產生清單與比對，再部署。
- `http.cjs` 公開讀回 **312／312**（291 全文 SHA-256、21 大檔 gzip ETag＋長度）；`/`、`/lab`、`/lab?assignment=000000` 都 200 且是新首頁，`init.json` 專案正確。
- `cloud.cjs after`：13 個 Functions 都沒變（liveV2 仍 `livev2-00030-wax`）、預設 Hosting 沒變、只有 lesson-hub-v03 換版。
- 正式站顯示「雲端 v2 測試版」；`/lab?join=` 學生入口、`/lab` 教師頁（內建瀏覽器，真實瀏覽器）主控台沒有錯誤。無頭瀏覽器在教師頁會出現 App Check 403＋liveV2 401，是 reCAPTCHA 擋自動化瀏覽器，非網站問題。
- 證據：`qa/classroom-layout-production-20261207/`（cloud-before／after、checks、各檢查 log、dist-manifest、pre-diff、production-readback、deploy-hosting.log；不含壓縮檔；App Check 站台鍵不在證據中）。

## 還沒驗證（請老師用正式站＋學校 iPad 試）

- 舊課程開課：只有標題＋圖片的頁面，圖片是否變大。
- 學生 iPad（Safari 橫放）：選擇題、其他題型不用捲動就按得到「提交答案」；答對後課間遊戲一頁看完、按鈕在畫面下緣。
- 大螢幕按「公布答案」：母音題與其他題型出現綠色正確答案卡。

## 復原

Firebase Console → Hosting（lesson-hub-v03）→ 發布紀錄，還原 `410cf2c34aa0fa8b`（12/07 14:34 分組頭像版）。liveV2 不需要動。

## 下次部署要記得

- 建置副本**不可排除 `.env.production`**（前端公開設定，少了會變本機模式）；只要確認 `functions/` 底下沒有環境檔。
- 部署後先看正式頁面標示是「雲端 v2 測試版」，不是「本機研發預覽」。
