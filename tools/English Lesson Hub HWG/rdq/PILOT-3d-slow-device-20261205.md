# 3D 單人遊戲：舊 iPad 自動降畫質／退回 2D（2026-12-05，**已部署**：Hosting `06802633ca08a731`，見 `DEPLOYMENT-3d-slow-device-20261205.md`）

規格：`rdq/RDQ-spec-3d-single-games-20261204.md` 風險一欄「舊 iPad 跑 3D 可能不夠順；每秒低於門檻會自動降畫質，再不行退回 2D」。第一、二段上線時還沒做，這次補上。四款（Soccer、Bowling、Basketball、Baseball）都適用。

## 規則

- 只在**演出進行中、畫面在前景**時計算每秒畫幾格；等學生按按鈕、等待畫面都不算。每次演出的前 0.5 秒不算（裝置在準備畫面）。
- 兩格之間超過 5 秒視為頁面被暫停（不算慢）；1–5 秒的停頓照算，所以一秒不到一格的裝置也抓得到。
- 每累積 3 秒演出時間檢查一次，**低於每秒 18 格**：
  1. 第一次：這台裝置畫面改畫較少的像素（約 40 萬像素，`lowResRatio`），立刻生效。
  2. 第二次（降畫質後還是慢）：記住「這台裝置用 2D」，**從下一回合起**用原本 2D 遊戲；已經開始的 3D 回合照樣用 3D 演完（伺服器結果不變）。
- 記在這台裝置的瀏覽器（localStorage `lh-3d-slow`）7 天；網址加 `?3d=1` 立刻清掉、這次不再偵測（老師想在那台 iPad 重試 3D 時用）。`?no3d=1` 仍是強制 2D。
- 主控台會留一行英文說明（量到的每秒格數）。

## 改了哪些檔（只改前端）

- 新檔 `src/live/sports3d/perf-guard.mjs`：偵測、記住、通知。
- 四個 `*-host.js`：每畫一格交給偵測；降畫質時 `stage.resize` 用較低像素比。
- `preload.mjs`：被記為慢的裝置 `canUse3D`／`is3DReady` 回 false、不再預載 3D。
- `SportRewards.jsx`（Soccer、Bowling、Baseball）、`RewardGames.jsx`（Basketball）：收到通知且目前沒有進行中的回合時切回 2D。
- `tests/live-sports3d.test.mjs`：30 fps 不動；10 fps 先降畫質、再切 2D；每 2.5 秒一格也抓得到；超過 5 秒的停頓不算；四款都有接上。

## 已驗證

- `npm test` 343／343、`npm run test:functions` 10／10、正式建置成功、site-data PASS（Temp 副本，證據 `%TEMP%\lesson-hub-3d-slowguard-evidence-20261205\checks.jsonl`）。`perf-guard` 打包後 1.15 KB（壓縮 0.71 KB）。
- 本機瀏覽器（內建瀏覽器在背景時幾乎不畫格，正好模擬很慢的 iPad；課堂 Baseball，學號 50108）：
  - 第 1 回合 3D 揮棒時偵測到每秒約 6.6 格 → 記為慢裝置。
  - 第 2 回合「開始打擊」直接出現 2D 外野牆，揮棒正常（CURVE BALL! +3）。
  - 網址加 `?3d=1` 重新開啟：記錄清掉、`canUse3D` 回 true。
- 過程中發現原本把「兩格間隔超過 1 秒」當成暫停，會漏掉極慢的裝置，已改成 5 秒。

## 還沒驗證

- 學校 iPad 實機：正常 iPad 不應該被誤判（門檻 18 格，遊戲上限 30 格）；真的慢的 iPad 降畫質後畫面是否還能接受。
- 正式站（未部署）。

## 部署時要做（等老師說「準備部署」）

- **只部署 Hosting `lesson-hub-v03`**（liveV2 不變，仍是 `livev2-00028-keh`）；部署前確認正式站仍是 `c08f436301f33d5b`。
- 從 Temp 副本 `%TEMP%\lesson-hub-3d-20261205` 建置（已鏡像，含這次改動）；部署後讀回 `perf-guard-*`、四個 host 檔。
