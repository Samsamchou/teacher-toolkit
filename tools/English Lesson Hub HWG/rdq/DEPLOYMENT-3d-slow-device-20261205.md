# 3D 單人遊戲：舊 iPad 自動降畫質／退回 2D：正式部署（2026-12-05）

**狀態：已部署。** 教師 2026-12-05 依序回覆「準備部署」、「確認部署」。2026-12-05 15:12（台北）發布完成：Hosting `c08f436301f33d5b` → `sites/lesson-hub-v03/versions/06802633ca08a731`（UTC 2026-12-05T07:12:29Z）。製作與本機驗證：`rdq/PILOT-3d-slow-device-20261205.md`。

## 發布紀錄

- 發布前再讀一次正式站：仍是 `c08f436301f33d5b`／`livev2-00028-keh`／13 個 Functions。
- `cloud.cjs hosting`：301 檔中上傳 19 個新檔，release complete。
- `http.cjs` 公開讀回 **301／301**（280 全文 SHA-256、21 大檔 gzip ETag＋長度）；`/`、`/lab`、`/lab?assignment=000000` 都 200 且是新首頁，`init.json` 專案正確。
- `cloud.cjs after`：13 個 Functions 都沒變（liveV2 仍 `livev2-00028-keh`）、預設 Hosting 沒變、只有 lesson-hub-v03 換版（腳本在只部署網站時回報非零屬預期）。
- 正式 `/lab?join=` 匿名開啟正常、主控台沒有錯誤；首頁載入 `index-DZao5rOD.js`；`perf-guard-sb_EFNoJ.js` 200、快取 `public,max-age=31536000,immutable`。
- 證據：`qa/3d-slowguard-production-20261205/`（cloud-before／after、production-readback、deploy-hosting.log、dist-manifest、diff-vs-live、checks）。

## 還沒驗證（請老師用學校 iPad 試）

- 正常 iPad 不會被誤判成慢（四款 3D 照常出現）。
- 若某台 iPad 改成 2D：網址加 `?3d=1` 可重設。

## 部署目標（精確範圍）

Firebase 專案 `hwg7teaching`，帳號 `u9431818@gmail.com`：**只部署 Hosting `lesson-hub-v03`**。
liveV2（`livev2-00028-keh`）與其他 12 個 Functions、Firestore／Storage 規則、預設 Hosting 都不動。

## 這次上線的內容

- 四款 3D 單人遊戲（Soccer、Bowling、Basketball、Baseball）在演出時量每秒畫幾格：低於 18 格先降畫質；還是慢，這台 iPad 從下一回合起用原本 2D 遊戲（記 7 天，網址加 `?3d=1` 重設）。
- 規則、分數、伺服器都不變；正常速度的裝置看起來和現在一樣。

## 部署前證據（2026-12-05）

- **正式站現況**（唯讀）：Hosting `sites/lesson-hub-v03/versions/c08f436301f33d5b`、liveV2 `livev2-00028-keh`、Functions 13 個——和第二段部署後相同，之後沒有別人發布（`qa/3d-slowguard-production-20261205/cloud-before.json`）。
- **建置副本** `%TEMP%\lesson-hub-3d-20261205`：與 G 槽 `preview/` 鏡像，`src`、`public`、`tests`、`functions/src`、`functions/generated`、`scripts`、`config` 逐檔比對相同；`functions/` 沒有環境檔。
- **檢查全部通過**（`checks.jsonl`）：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 343／343、Functions 10／10、語法、正式建置；site-data 原專案 PASS。
- **和正式站逐檔比對**（`diff-vs-live.json`，建置 301 檔、比對 272 個非 map 檔）：
  - 260 個檔與正式站完全相同；同名內容改變的只有 `index.html`。
  - 新檔 9 個程式檔：`perf-guard`（新）、四個 `*-host`、`SportRewards`、`LiveApp`、`index`、`sports3d-frame`（內容或打包檔名改變）。
  - `survivors/v1/game.pck`、`survivors/v2/engine.pck` 被工具列為新檔（下載大檔逾時），實際與第二段發布清單 SHA-256 相同。
  - 沒有舊的非程式檔被移除；`/live-3d/` 素材全部不變。

## 確認後的步驟

1. `cloud.cjs hosting`（內部：`firebase deploy --only hosting:lesson-hub-v03 --project hwg7teaching --account u9431818@gmail.com --non-interactive`）。
2. `http.cjs` 公開讀回 301 檔；`/`、`/lab` 200。
3. `cloud.cjs after`：Functions 都沒變、預設 Hosting 沒變、只有 lesson-hub-v03 換版（此腳本在只部署網站時回報非零屬預期）。
4. 正式 `/lab?join=` 匿名開啟、主控台無錯誤；讀回 `perf-guard-*.js`。

## 復原

Firebase Console → Hosting（lesson-hub-v03）→ 發布紀錄，還原 `c08f436301f33d5b`（第二段）。liveV2 不需要動。
