# Teacher-led 改版第 2、3 段（分組登入＋頭像、等候小遊戲）：正式部署（2026-12-07）

**狀態：已部署。** 教師 2026-12-07 回覆「確認部署」。2026-12-07 14:34（台北）發布完成：

- **liveV2**：`livev2-00029-cuz` → `livev2-00030-wax`，ACTIVE／Ready；7 個 LIVE_* 設定（LIVE_AI_ENABLED、LIVE_AI_MODEL、LIVE_IMAGE_SEARCH_ENABLED、LIVE_MEDIA_ENABLED、LIVE_V2_ENABLED、LIVE_VIDEO_ENABLED、LIVE_WORKER_URL）與 Secret 綁定前後相同；部署後雲端原始碼 43 檔與副本逐位元相同。
- **Hosting lesson-hub-v03**：`620baeb2d5aa8644` → `sites/lesson-hub-v03/versions/410cf2c34aa0fa8b`（UTC 2026-12-07T06:34:46Z）。
- 13 個 Functions 只有 liveV2 更新；預設 Hosting、規則不變。正式入口：https://lesson-hub-v03.web.app/lab 。

規格：`rdq/RDQ-spec-teacher-led-wayground-layout-20261207.md`（confirmed，第 2–4 輪）；本機驗收截圖 `preview/qa/group-avatar-20261207/`（01–11）。

## 這次上線的內容

- **分組登入**：學號每 5 碼一人，可接在一起（6012960130＝60129＋60130，1–4 人）；同一學號不能在兩組；全組同分；報表／CSV 每個學號一列，加「組別、同組學號」（逐題檢討 CSV 的「組別」在最後一欄，原欄位順序不變）。舊課堂、單人學號照舊。
- **頭像**：6 角色（Bolt 機器人、Mango 橘貓、Pebble 小恐龍、Inky 小章魚、Sky 小火龍、Twinkle 獨角獸）× 6 配件（不戴、帽子、派對帽、皇冠、光環、星星髮夾）× 4 背景＝144 種；伺服器只存代碼 `c1-a0-b0`。圖 `live-avatars/v1/`（11 張 WebP，約 150 KB）。教師開課前名單與題目頁右欄顯示頭像＋組別。
- **等候小遊戲**（只在學生平板本機，不計分不上傳）：加入 30 秒後頭像旁出現「🚀 等候小遊戲」，打開佔 2/3；老師按「開始上課」自動關閉。

## 部署前證據

- **正式站現況**（`cloud before`）：Hosting `620baeb2d5aa8644`、liveV2 `livev2-00029-cuz`、Functions 13 個——與第 1 段（09:38）相同，沒有別人更新。
- **原始碼範圍**：G 槽 `preview/` 對第 1 段發布副本只差 `LiveApp.jsx`、`domain.mjs`（＋`functions/generated/live-domain.mjs`）、`review.mjs`、`functions/src/live-service.mjs`、`scripts/live-lab-plugin.mjs`，新檔 `Avatars.jsx`、`avatar-data.mjs`、`avatar.css`、`LobbyGame.jsx`、`lobby-flight.mjs`、`tests/group-avatar.test.mjs`、`public/live-avatars/`（另 HANDOFF.md 文件）。
- **建置副本** `%TEMP%\lesson-hub-group-avatar-release-20261207`（從第 1 段副本複製 node_modules，再 robocopy 鏡像 G 槽，排除 node_modules、dist、.live-lab、audit、qa、offline-artifact）。第一次檢查因為 robocopy `/XD dist` 連 `node_modules/*/dist` 也排除，vite 壞掉 → 補複製 node_modules 後重跑；第一次紀錄留在 `attempt1/`。
- **檢查全部通過**（`checks.jsonl`）：model-sync、config-sync、teacher-security、formal-gate、firebase-preflight、Node 356／356、Functions 10／10、語法、正式建置；site-data 在原專案 PASS（Temp 副本找不到上層題庫，屬正常）。
- **網站對正式站**（`diff-vs-live.json`，312 檔）：294 檔相同；新增 11 張頭像圖；換名 `LiveApp-*.js/.css`、`index-*.js`（各含 map）；同名改變 `index.html`、`domain-*.js.map`。沒有移除其他檔。

## 發布紀錄

- `cloud.cjs envfile` → `deploy`（只 liveV2）→ `hosting`。沒有 cleanup policy 錯誤。
- `http.cjs` 公開讀回 **312／312**（291 全文 SHA-256、21 大檔 ETag＋長度），`/`、`/lab`、`/lab?assignment=000000` 都 200 且是新首頁，`init.json` 專案正確。
- `cloud.cjs after`：只有 liveV2 改變（其他 12 個不變）、預設 Hosting 不變、lesson-hub-v03 換新版。
- 正式 `/lab?join=` 匿名開啟：學號欄已是「一人 5 碼；同組請把學號接在一起」、主控台沒有錯誤、頭像圖 200 image/webp。
- 證據：`qa/group-avatar-production-20261207/`（不含原始碼 zip，因為裡面有設定值；zip 在 `%TEMP%\lesson-hub-group-avatar-evidence-20261207\`）。

## 還沒驗證（請老師用正式站試）

- 正式站真的開一堂課：學生分組加入、選頭像、30 秒後小遊戲、老師名單頭像與組別、開始上課自動關遊戲（我沒有代填教師通行碼，這些是在本機驗收的）。
- 實體 iPad 觸控與小遊戲流暢度、30 人以上名單版面。
- 部署前已開的課堂：學生重新整理會換新畫面；舊參與者沒有頭像，名單顯示「?」圈，可在等候畫面換頭像。

## 復原

- Hosting：Firebase Console → Hosting（lesson-hub-v03）→ 發布紀錄，還原 `620baeb2d5aa8644`。
- liveV2：用 `%TEMP%\lesson-hub-group-avatar-evidence-20261207\previous-liveV2-source.zip`（`livev2-00029-cuz` 的內容）重新部署。舊後端不認得合併學號與頭像，所以要兩個一起還原。
