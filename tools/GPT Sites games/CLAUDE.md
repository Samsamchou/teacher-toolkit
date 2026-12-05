# GPT Sites games — 上課互動遊戲大集合（Claude Code 接手）

本專案原由 Codex 開發，現由 Claude Code 全權接手。基線以 `agent.md` 為準，本檔只補充接手資訊。

## 對話開始時請先讀

- `agent.md`：專案基線（國小英語教師、3–6 年級、檔案用繁體中文＋英文、先 RDQ 再製作）
- `README.md`：依日期倒序的功能與部署歷史（最新在最上方）
- 最新部署：`DEPLOYMENT-BASEBALL-20261128.md`（版本 `2026.11.28-baseball.1`，2026-11-28 13:54）；之前 `DEPLOYMENT-PLINKO-3D-20261127.md`、`DEPLOYMENT-SOCCER-3D-20261127.md`、`DEPLOYMENT-POWER-CARD-ART-20261127.md`、 `DEPLOYMENT-BASKETBALL-HOLD-20261126.md`、 `DEPLOYMENT-BASKETBALL-3D-20261126.md`、 `DEPLOYMENT-BOWLING-3D-20261126.md`。3D 實作細節在 `BOWLING3D-PILOT-20261126.md`、`BASKETBALL3D-PILOT-20261126.md`
- 最新 `CLOSEOUT-*.md`：`CLOSEOUT-GAME-ENTRY-20261014.md`（11/26 之後尚未寫收工紀錄）
- `rdq/`：各功能已確認的需求規格；新功能先走 RDQ 再動工

## 專案概況

- React／Vite + Firebase（Hosting、Cloud Functions、Firestore／Storage 規則）。
- Firebase 專案與 Hosting site：`gamesinclass-5d9d1`；正式站 <https://gamesinclass-5d9d1.web.app>。
- 教師以六碼通行碼登入（伺服器驗證）；不使用 Gmail 教師登入。
- 遊戲：Scratch & Reveal、Beach Cleanup、Spin、Animal Basketball、Unscramble、Vocabulary、Plink-oh!、Bowling、Space Slot Machine、World Pup Soccer、Phonics、Baseball（11/28 上線）。
- 英文介面規則：管理區英文大＋繁中小，遊戲畫面純英文；字型 Comic Relief。

## Skills（已從 Codex 複製到 `.claude/skills/`）

- `class-game`：復刻遊戲、擴充可自建題組、Phonics 聲音拼圖（來源：`skills/class-game/`，內容一致）
- `gpt-image-2-api`：AI 圖片只走 Images API gpt-image-2；須確認成本、金鑰不入庫、保留 JSON 紀錄與 SHA-256
- `initialize-project`：專案初始化（agent.md、.gitignore）
- 另有全域 `rdq`、`startup`、`shutdown` 可用（`~/.claude/skills`）。

## 工作規則

- 沿用父層 teacher-toolkit Git；只處理本子目錄，保留他人／其他專案的未提交變更。
- 不提交 `.env`、金鑰、token、服務帳戶；`.gitignore` 已涵蓋。學生資料去識別化。
- **正式部署（firebase deploy）、付費 API、發布公開內容皆須教師明確授權**，並核對精確目標；部署後從正式網址讀回版本與資產雜湊。
- 區分證據層級：單元測試、本機瀏覽器、模擬器、正式伺服器、實體裝置；不把本機測試當成實機驗收。
- Google Drive 對 `node_modules` 同步易衝突：本機預覽用 `scripts/*-preview.ps1`（複製到暫存目錄執行），以本資料夾 `src` 為唯一正式來源。
- 每次重大交付新增 `DEPLOYMENT-*.md`／`CLOSEOUT-*.md`，並更新 README 頂端段落。

## 3D 遊戲（2026-11-26 起）

- Bowling 的 3D 在 `src/bowling3d/`：`physics.mjs`／`planner.mjs`（物理與「照規則瓶數」規劃）、`stage.js`／`director.js`／`cards3d.js`／`fx.js`（場景、導播、功能卡）、`audio3d.js`、`Bowling3DLane.jsx`（接進 `BowlingGame.jsx` 的元件）。分數永遠由 `bowling-model.mjs` 決定。
- 試片頁 `bowling3d-pilot.html`（`scripts/bowling3d-preview.ps1`，埠 5221）只在本機，不會進正式建置。
- 音效來源與授權記在 `public/bowling3d/audio/manifest.json`，用 `scripts/prepare-bowling3d-audio.mjs` 重做；下載新素材前先列清單問教師。
- 測試與建置在 C 槽暫存副本跑；正式建置 `npm run build` 會檢查 `public/release.json` 的來源雜湊，改了清單內的檔案要先更新版本。
- Animal Basketball 的 3D 在 `src/basket3d/`（試片頁 `basket3d-pilot.html`，同一個預覽腳本）。2026-11-26 已接進 `BasketballGame.jsx`（`Basket3DLane.jsx` 延後載入，沒有 WebGL 2 時退回 2D），規則改為六張功能卡（`basketball-model.mjs` 存檔版本 3）；同日已部署正式站。紀錄：`BASKETBALL3D-PILOT-20261126.md`；規格：`rdq/RDQ-spec-basketball-power-cards-20261126.md`。
- World Pup Soccer 的 3D 在 `src/soccer3d/`（試片頁 `soccer3d-pilot.html`，同一個預覽腳本）。2026-11-27 已接進 `WorldPupSoccerGame.jsx`（`Soccer3DLane.jsx` 延後載入，沒有 WebGL 2 時退回 2D；Unscramble 的 Soccer 獎勵一起變 3D），2026-11-27 12:26 已部署正式站。音效在 `public/soccer3d/audio/`（`scripts/prepare-soccer3d-audio.mjs`，原檔 `qa/soccer3d-audio-20261127/source/`）。紀錄：`SOCCER3D-PILOT-20261127.md`；規格：`rdq/RDQ-spec-soccer-plinkoh-3d-20261127.md`。瀏覽器測試：`WORLDPUP_TEST_URL=http://127.0.0.1:5221 node tests/worldpup-browser.mjs`。
- Plink-oh! 的 3D 在 `src/plinko3d/`（試片頁 `plinko3d-pilot.html`）：分數由 Rapier 真實彈跳決定（`physics.mjs`，盤面沿用 `makeBoard`），碰到的柱子亮起後爆掉（同 2D 規則）。舊瀏覽器測試 `PLINKOH_2D=1 PLINKOH_TEST_URL=http://127.0.0.1:5221 node tests/plinkoh-browser.mjs` 測 2D 備援。
- Baseball（新遊戲，2026-11-28 起）：規則 `src/baseball-model.mjs`（`npm run test:baseball`），3D 在 `src/baseball3d/`，試片頁 `baseball3d-pilot.html`（同一個預覽腳本），`window.__baseball3dQA`。11/28 已接進正式遊戲（`src/BaseballGame.jsx` 外殼＋`baseball3d/BaseballBoard.jsx` 球場畫面，首頁卡片與 `/baseball`），11/28 13:54 已部署（讀回 179／179）。紀錄 `BASEBALL3D-PILOT-20261128.md`；規格 `rdq/RDQ-spec-baseball-3d-20261128.md`。球員圖在 `public/baseball3d/players/`（8 個姿勢＋球衣遮罩，`scripts/prepare-baseball-players.py`；原圖 `generated-images/baseball-characters-20261128/`），`players.js` 依隊伍換色。右打者握棒＝左手在下、右手在上。**從捕手後方看：右打者站本壘板左邊、球棒在畫面左側（圖 `readyR`／`swingR`）；左打者站右邊、球棒在畫面右側（圖 `ready`／`swing`）**；第 1、3、5 隊右打，第 2、4 隊左打。畫打者前先寫明這條，並附版面參考圖、放大檢查雙手。
- 四款共用的 3D 模組在 `src/game3d/`（舞台基礎、鏡頭、觀眾、卡片套件、畫面疊層 `ShowOverlays.jsx`）；改這裡要四款都重測。
- 功能卡牌卡面＝插圖＋卡名＋一句英文（`src/game3d/card-art.mjs`，插圖在 `public/cards/`）；卡牌畫在 `stage.overlay`（光暈與色調處理之後），不受霧影響。新增卡牌要補插圖（Codex CLI，`scripts/prepare-card-art.py`）與說明文字，總覽用 `scripts/preview-card-faces.py`。
- 瀏覽器逐格測試：遊戲內 `window.__basket3dQA`／`window.__bowling3dQA`／`window.__soccer3dQA`／`window.__plinko3dQA`（`manual=true` 後 `engine().step(秒)`、`okay()`）。內建瀏覽器在背景時每秒只有 2 格，不能拿來判斷流暢度。

## 待辦

-1. Baseball：11/28 13:54 已部署（`2026.11.28-baseball.1`）。等教師教室驗收（登入後畫面、音效聽感與音量、流暢度、大螢幕、iPad）。第二階段：Unscramble／Phonics 獎勵接入、更多角色造型。11/27–11/28 的程式與文件已 commit＋push（`f8fe07b`，167 檔；原圖、音效原檔、截圖、參考影片不入庫）。3D 單人遊戲接入 Lesson Hub：12/05 四款（Soccer、Bowling、Basketball、Baseball）＋舊 iPad 自動降畫質／退回 2D 都已上 Lesson Hub 正式站（見 `../English Lesson Hub HWG/CLAUDE.md`），改這裡的 3D 時記得 Lesson Hub 的 `src/live/sports3d/` 是精簡複本。（以下為當天稍早的進度）試片 11/28 完成（本機）。正式角色已換上（教師選 A 版握棒）、規則改成揮棒一定有分數。音效已換成教師同意的 CC0 錄音＋播報（`public/baseball3d/audio/`，`scripts/prepare-baseball3d-audio.mjs`）。等教師試玩試聽回饋 → 接進正式遊戲（首頁入口、存檔）→ 準備部署。

0. World Pup Soccer 3D（`2026.11.27-soccer-3d.1`）與 Plink-oh 3D（`2026.11.27-plinko-3d.1`，16:42，讀回 136／136）都已部署：等教師在教室驗收（登入後畫面、大螢幕、iPad、喇叭音量；Plink-oh 另含 Phonics 流程）。紀錄：`PLINKO3D-PILOT-20261127.md`、`DEPLOYMENT-PLINKO-3D-20261127.md`。真國旗（51 面）要另外列清單。
1. 教師在正式站登入後驗收 Bowling 3D、Basketball 3D 與 Soccer 3D：流暢度、聲音、六張功能卡、Unscramble 獎勵、Phonics 接入版；教室電腦、投影、iPad／Safari。
2. Animal Basketball：等待時雙手捧球已部署（`2026.11.26-basketball-hold.1`，21:35；新圖 `public/basketball/hold.png`，球位置與腳線在 `src/basket3d/hold.mjs`）。換角色圖要重跑 `scripts/prepare-basketball-hold.py` 並重新量球位置。Phonics 接入版還沒在瀏覽器走過；Slam Dunk 專屬灌籃圖要先報價。
3. Git：2026-11-26 的 3D 工作已 commit＋push（`b5e1cdc`，只收當天改動的 211 個檔）；11/27–11/28 程式與文件 `f8fe07b`。資料夾內 9–10 月累積的約 2,450 個舊檔（參考影片、測試截圖、其他遊戲）仍未提交，要提交前先與教師確認範圍。
