# Bowling／Basketball 功能卡牌插圖：正式部署（2026-11-27）

**狀態：已部署。** 教師確認規格（`rdq/RDQ-spec-power-card-art-20261127.md`：1A、2A、3B，建議①②），看過樣張後回覆「可以，做全部」、「準備部署」，看過部署前檢查後回覆「確認部署」。2026-11-27 08:22:03（Asia/Taipei）完成 Firebase Hosting 發布：退出碼 0，成品 536 檔，上傳 30 個新檔。

- 目標：Firebase project／Hosting site `gamesinclass-5d9d1`。
- 版本：`2026.11.27-power-card-art.1`／production（取代 `2026.11.26-basketball-hold.1`）。正式入口：<https://gamesinclass-5d9d1.web.app/?v=20261127cards>。
- 發布命令（C 槽建置副本）：`firebase deploy --only hosting --project gamesinclass-5d9d1 --non-interactive`。只部署 Hosting。

## 內容

- 教師大螢幕試玩回報：OKAY 框太大遮住卡牌文字；卡牌只有符號，學生看不懂。
- 3D 卡面改為「POWER UP＋插圖＋卡名＋一句英文說明」（`src/game3d/card-kit.js`、`src/game3d/card-art.mjs`）。Bowling 6 張、Basketball 6 張，共用 9 張插圖（`public/cards/`，Codex CLI 生成，不另收費；紀錄 `generated-images/power-cards-20261127/record.json`；處理 `scripts/prepare-card-art.py`；總覽 `qa/power-card-art-20261127/all-card-faces.png`）。
- OKAY 縮成小按鈕，放在卡牌右側（`bowling3d.css`、`basketball.css`）。
- 卡牌改在最上層另外繪製，不再被場景的霧、光暈與色調處理洗淡（`src/game3d/stage3d.js` 的 overlay；正式站現有卡牌也有這個問題，一併修正）。
- 設定頁與 2D 備援的小卡圖換成同一套插圖（`BowlingArt.jsx`、`BasketballGame.jsx`）。
- 規則、機率、卡片效果動畫都沒有改。

## 證據

- 正式站現況：`2026.11.26-basketball-hold.1`（Last-Modified 2026-11-26 21:35:00 台北時間），之後沒有別的發布。
- `public/release.json`：版本、8 個改過的來源雜湊、新增 `game3d/card-art.mjs`（共 103 個來源）、`powerCardArt` 區塊（9 張插圖的 SHA-256）。
- C 槽隔離副本：`npm test` 127／127、`test:bowling` 15／15、`test:bowling3d` 8／8、`test:basket3d` 9／9、`test:plinkoh` 25／25、`test:slot` 9／9、`test:worldpup` 25／25；`npm run build`（發版檢查＋Vite）通過，成品 536 檔。
- 和上一次發布比對：新增 9 張 `/cards/*.png`；`index.html`、`release.json` 改變；19 個程式包換了檔名；其餘素材不變。清單在 `qa/power-card-art-production-20261127/`。
- 本機瀏覽器（1280×720、逐格）：Basketball 六張卡逐張翻卡、按 OKAY、播完，沒有錯誤；Bowling 在正式遊戲畫面翻 Double Points 確認 OKAY 位置；兩款設定頁的插圖都有顯示。

## 還沒驗證

- 登入後的正式畫面（不代填通行碼）、大螢幕投影、iPad。
- Bowling 其餘五張卡沒有在遊戲內逐張播放（與 Basketball 共用同一套卡牌程式）。

## 發布後讀回

- 發布前再核對：正式站仍是 `2026.11.26-basketball-hold.1`；成品 536／536 檔與清單一致，來源與 G 槽一致。
- `node scripts/verify-bowling3d-production.mjs qa/power-card-art-production-20261127`：正式版本 `2026.11.27-power-card-art.1`，**97／97** 個關鍵檔案 SHA-256 一致（含 9 張 `/cards/*.png`）；五個路由 HTTP 200，Last-Modified 2026-11-27 08:22:03 台北時間。
- 正式站匿名開啟：登入頁正常、`release.json` 為新版、卡牌插圖可讀取，console 無錯誤。

## 復原

Firebase Console → Hosting → 發布紀錄，還原 2026-11-26 21:35 的版本即回到 `2026.11.26-basketball-hold.1`。
