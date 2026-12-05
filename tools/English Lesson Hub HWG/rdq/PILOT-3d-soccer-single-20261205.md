# 3D 單人遊戲第一段：World Pup Soccer 3D（2026-12-05，已部署 Hosting `4f97d3c3d9354694`）

規格：`rdq/RDQ-spec-3d-single-games-20261204.md`（12/04 confirmed）。這一段只做 Soccer；後端（liveV2）沒有改，部署時只需要 Hosting。

## 做了什麼

- **3D 程式**（`preview/src/live/sports3d/`）：從 GPT Sites games 複製 Soccer 3D 需要的部分（每個檔開頭註明來源，修 bug 時兩邊要一起改）：`stage3d.js`、`camera-rig.js`、`crowd.js`、`fx.js`、`textures.js`（只留兩個）、`kicks.mjs`、`dogs.js`、`soccer-stage.js`、`soccer-director.js`、`audio3d.js`、`ShowOverlays.jsx`、`sports3d.css`。複製腳本：`scratchpad/port-soccer3d.py` 的做法已寫在本檔「重做」段。
- **單人版新增**：
  - `soccer-host.js`：整堂課只建一次的 3D 球場。畫布在每次遊戲面板打開時搬進去、關掉時拿出來（不銷毀）；iPad 設定：關光暈與陰影、每秒最多 30 格、面板關閉時不畫。
  - `preload.mjs`：學生加入課堂（`LiveApp.jsx`）或加入作業（`AssignmentStudent.jsx`）時就在背景下載 3D 程式、預先畫好狗狗、抓好音效。不支援 WebGL 2、或網址加 `?no3d=1` 時不載入，直接用原本 2D。
  - `Soccer3DView.jsx`：3D 面板（可點的球門分區、GOAL／SAVED 字卡）。卡片、骰子、分數文字沿用 `SportRewards.jsx` 原本的區塊。
  - `soccer-cards-lite.js`：不做 3D 翻卡（規格 ④）。
  - `soccer-audio.js`＋`public/live-3d/soccer/audio-v1/`：8 個音檔共 159 KB（踢球、球網、撲救、哨音、歡呼、噢～、Goal、What a save；CC0＋edge-tts，來源記在 manifest）。資料夾名稱帶版本，因為 mp3 會被快取一年。
- **接進遊戲**：`SportRewards.jsx` 的 World Pup Soccer 在 3D 準備好時換成 3D 面板；已經在 2D 開始的那一回合仍用 2D 完成；3D 射門由 3D 面板演完才解鎖「完成回合」。規則與伺服器結果完全沒改。
- **相依套件**：`package.json` 新增 `three@^0.180.0`（與 GPT Sites games 同版）。
- **測試**：`tests/live-sports3d.test.mjs`（3 項）：6 種球門配置 × 4 區 × 4 種守門員猜測都能演出且落在對的區；3D 是獨立下載、有 2D 備援；音檔存在、雜湊相符、合計 < 400 KB。

## 下載量（正式建置）

| 項目 | 大小 |
|---|---|
| 3D 程式（含 three.js，`soccer-host-*.js`） | 583 KB，壓縮後 150 KB |
| 音效 | 159 KB |
| **第一次合計** | **約 310 KB**（目標 1.5 MB 以內） |
| 每次都會載入的主程式增加 | 很少（`preload.mjs`、`Soccer3DView.jsx`、CSS） |

js 與 mp3 在 Hosting 設定是一年快取（`immutable`），同一台 iPad 下次上課不用再下載。

## 已驗證（本機開發伺服器，1024×768）

- `npm test` 338／338、`npm run test:functions` 10／10、`npm run validate` 原專案 PASS（errors 0）、`vite build` 成功。
- **課堂**：學生加入、老師還沒開題時，3D 程式與 8 個音檔就已下載完。答對後兩次機會：Silver Ball → 射門 GOAL +5；Match ball 3 → GOAL +3。**第二回合整段只有和伺服器的對話，沒有任何新的下載。**射門演出 3.6 秒（逐格量），加上抽卡／骰子 1.8 秒，每回合約 5.5 秒。
- **作業（練習模式）**：加入時就背景下載；作業遊戲頁 3D 填滿畫面。Miss Shot 卡顯示「MEOW! NO SHOT」0 分；Match ball 1 → GOAL +1；遊戲總分 1。
- `?no3d=1`：作業遊戲頁顯示原本 2D 球場。
- 修掉的問題：Lesson Hub 的通用按鈕樣式讓 3D 分區變成白色方塊（改成透明）；守門員擋住第 3 區號碼（號碼改成永遠畫在最上層）。
- 截圖：`qa/3d-soccer-single-20261205/`。

## 還沒驗證

- **實際流暢度與按下到開始的感覺**：內建瀏覽器面板隱藏時每秒只有 2 格，演出是逐格推進檢查的。要在學校 iPad（Safari）實機確認。
- iPad 的聲音（需要先點一下）、學校 Wi-Fi 下第一次下載的時間、舊 iPad 是否需要退回 2D。
- 正式站（未部署）。

## 部署時要做

- 只部署 Hosting（`lesson-hub-v03`）；liveV2 不動。
- 從 Temp 副本（`%TEMP%\lesson-hub-3d-20261205`，已 `npm ci`＋`three`）建置；部署前比對正式站版本，部署後讀回 `soccer-host-*.js` 與 `/live-3d/soccer/audio-v1/*`。
- `package.json`／`package-lock.json` 的 three 版本要同步回 G 槽。
