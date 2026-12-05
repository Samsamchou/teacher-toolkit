# 3D 單人遊戲第一段（World Pup Soccer 3D）：正式部署（2026-12-05）

**狀態：已部署。** 教師確認規格（`rdq/RDQ-spec-3d-single-games-20261204.md`）後依序回覆「準備部署」、「確認部署」。2026-12-05 08:03（台北）Hosting 發布完成：`0da483dc7c8e9fae` → `sites/lesson-hub-v03/versions/4f97d3c3d9354694`（UTC 2026-12-05T00:03:29Z）。正式入口：https://lesson-hub-v03.web.app/lab 。製作與本機驗證：`rdq/PILOT-3d-soccer-single-20261205.md`。

- 目標：Firebase 專案 `hwg7teaching`，**只部署 Hosting `lesson-hub-v03`**；liveV2 與其他 12 個 Functions、規則、預設 Hosting 都不動。
- 發布：建置副本 `%TEMP%\lesson-hub-3d-20261205`；`LH_RELEASE=lesson-hub-3d-20261205 LH_EVIDENCE=lesson-hub-3d-evidence-20261205 node qa/reward-games-production-20261117/cloud.cjs hosting`（內部是 `firebase deploy --only hosting:lesson-hub-v03 --project hwg7teaching --account u9431818@gmail.com --non-interactive`），之後 `http.cjs` 讀回、`cloud.cjs after` 核對。

## 內容

- 課堂「本堂課單人遊戲」與分配的 **World Pup Soccer 換成 3D 球場**（iPad 支援 WebGL 2 時；不支援或網址加 `?no3d=1` 時用原本 2D）。規則與伺服器結果不變。
- 學生加入課堂或作業時在背景下載 3D（壓縮後 150 KB）與 8 個音效（159 KB），整堂課只建一次球場，第二回合起沒有新下載。
- 每回合：抽卡／骰子 1.8 秒＋射門 3.6 秒；沒有慢動作重播與 3D 翻卡。
- 其他 4 款（單人籃球、Plink-oh!、Slot Machine、Bowling）不變。

## 部署前證據

- **正式站現況**（唯讀查詢）：Hosting `sites/lesson-hub-v03/versions/0da483dc7c8e9fae`（11/24 拖放大小寫那一版），liveV2 `livev2-00027-nux`，Functions 13 個——和最後一份部署紀錄相同，之後沒有別人發布。`cloud-before.json` 在 `%TEMP%\lesson-hub-3d-evidence-20261205`。
- **建置副本**：與 G 槽 `preview/` 用 robocopy 鏡像（排除 node_modules、dist、本機測試資料），`npm ci` 後加 `three@0.180.0`（`package.json`／`package-lock.json` 已同步回 G 槽）。
- **檢查**：`npm test` 338／338、`test:functions` 10／10、`check:functions`、`verify:teacher-access`、`teacher-access:formal-gate`、`firebase:preflight` 都通過；`npm run build` 成功；`npm run validate` 原專案 PASS（errors 0）。
- **和正式站逐檔比對**（`qa/3d-soccer-production-20261205/diff-vs-live.json`，建置清單 `dist-manifest.tsv`，229 檔）：
  - 180 個檔與正式站完全相同；同名內容改變的只有 `index.html`。
  - 新檔：`soccer-host`（3D）、`preload`、`worldpup-*` 共用小檔，以及因程式結構改變而換檔名的 `LiveApp`、`SportRewards`（js＋css）、`index`、`domain`、`client`、`react-dom`、`jsx-runtime`、`lesson-data`、`preload-helper`；`/live-3d/soccer/audio-v1/` 9 個檔。
  - 比對工具把 `survivors/v1/game.pck`、`survivors/v2/engine.pck` 列為新檔，實際與正式站同大小、與 11/18 發布清單 SHA-256 相同（工具下載大檔逾時）。
  - 沒有舊的非程式檔被移除。

## 發布後讀回

- 發布前再核對：正式站仍是 `0da483dc7c8e9fae`；建置 229／229 檔與清單一致。
- `http.cjs` 公開讀回 **229／229**（208 全文 SHA-256、21 大檔 gzip ETag＋長度），`/`、`/lab`、`/lab?assignment=000000` 都 200 且是新首頁，`init.json` 專案正確。
- `cloud.cjs after`：13 個 Functions 都沒變（liveV2 仍 `livev2-00027-nux`），預設 Hosting 沒變，只有 `lesson-hub-v03` 換新版本。（此腳本原為「改後端＋網站」設計，在只部署網站時會回報非零結束碼，屬預期。）
- 正式 `/lab?join=` 匿名開啟正常、沒有錯誤；`/live-3d/soccer/audio-v1/*` 200，快取 `public,max-age=31536000,immutable`。
- 證據：`qa/3d-soccer-production-20261205/`（cloud-before／after、production-readback、deploy-hosting.log、dist-manifest、diff-vs-live）。

## 還沒驗證

- 學校 iPad／Safari 實機：按下到開始的感覺、流暢度、聲音、第一次下載時間（部署後請教師試）。
- 正式站教師登入後建立分配與上課（不代填通行碼）。

## 復原

Firebase Console → Hosting（lesson-hub-v03）→ 發布紀錄，還原 `0da483dc7c8e9fae`（2026-11-24）。
