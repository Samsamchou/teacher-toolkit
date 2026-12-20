# English Lesson Hub V03 (HWG) — Claude 專案指引

本檔由 Codex 專案基線 `agent.md` 與各 HANDOFF／CLOSEOUT 整理而來，供 Claude 接續使用。`agent.md` 仍是 Codex 的原始基線，兩者衝突時先向使用者確認。上層 `../../CLAUDE.md`（teacher-toolkit）的規則同樣適用。

## 基本設定

- 使用者是國小英語老師，教學對象國小 3–6 年級；所有檔案用繁體中文與英文。
- 目標：教師可免改程式碼編排 Lesson、管理教材、用 Previous / Next 授課，並使用原生 Vocabulary Quiz 與結果紀錄。
- 需求來源：`Lesson_Hub_V03.docx`、`Lesson_Hub_V03.md`；兩者有差異時，變更前先標示並確認。
- 核心驗收：8 張預設 Lesson Cards；Step 可動態新增／刪除／排序；Start Lesson 後以 Previous / Next 推進；教材可由資料層更換；Practice Score 與 Slot Reward 分離；Reward Session 完成後才正式保存。
- 安全基線：保留教學來源與最終產物；沒有明確授權不刪除、不重設、不 commit／push、不部署、不寫正式學生資料。學生資料一律去識別化。不提交 `.env`、金鑰、token。

## 對話開始時請先讀

1. 本檔與 `agent.md`
2. `rdq/CLOSEOUT-godot-six-heroes-20261016.md`（最新收工狀態與下次接續）
3. `preview/HANDOFF.md`（最新狀態在最上方，下方是歷史紀錄；「未部署」敘述多為歷史）
4. 最上層的 `HANDOFF-*.md`（godot-six-heroes、godot-heroes-trial、phonics、six-level，皆 2026-10-15/16）
5. Obsidian 筆記 `G:\我的雲端硬碟\secondbrain\teacher-toolkit\工作筆記.md`

## 目錄地圖

| 路徑 | 內容 |
|---|---|
| `preview/` | 網站主程式（Vite + React，`src/live/`）、Firebase Functions（`functions/`，liveV2）、規則、測試、`HANDOFF.md` |
| `godot/` | 真正 Godot 遊戲：`forest-of-words-six-heroes-20261016`（現行完整六關）及較早的試玩／舊版 |
| `question-bank/` | 題庫 JSON、審查紀錄與驗證腳本（Python） |
| `rdq/` | RDQ 需求規格（`RDQ-spec-*`）、`CLOSEOUT-*`、`DEPLOYMENT-*` |
| `qa/` | 各輪驗證證據與腳本 |
| `skills/` | Codex 專案 skill 原件（`godot-games`） |
| `research/`、`prototypes/`、`generated-*`、`HWG5/HWG7` 圖卡資料夾 | 研究、原型、AI 生成與單字圖卡來源，視為教學來源，不刪改 |

## 目前狀態（截至 2026-11-24 部署）

- **2026-12-20 14:47 標籤題、填充題出題改成和領地爭奪戰一樣＋選擇題選項可放圖片已上線（liveV2 `livev2-00034-yif`＋Hosting `18f45ef6bffbaa07`，讀回 338／338，見 `rdq/DEPLOYMENT-label-fill-choice-20261220.md`；未 commit；等老師正式站＋iPad 驗收）**（部署／復原要 liveV2＋Hosting 一起）：規格 `rdq/RDQ-spec-label-fill-choice-image-20261220.md`；`FillEditor.jsx`／`FillQuestion.jsx`、`OptionImage.jsx`、`LabelEditor.jsx`／`LabelQuestion.jsx`／`LabelStage.jsx`；Temp `%TEMP%\lesson-hub-label-fill-choice-20261220` Node 396／396；截圖 `preview/qa/label-fill-choice-20261220/`。
- **2026-12-20 13:33 上傳的 MP4 也能修剪起訖時間已上線（liveV2 `livev2-00033-qay`＋Hosting `d13dd010a9470a81`，讀回 338／338，見 `rdq/DEPLOYMENT-mp4-trim-20261220.md`；未 commit；等老師正式站＋iPad 驗收）**（部署／復原要 liveV2＋Hosting 一起）：規格 `rdq/RDQ-spec-mp4-trim-20261220.md`；`kind: 'video'` 可帶 `trim`、上傳後自動跳修剪窗、「設為開始／結束」、`ClipVideo.jsx` 片段播放列；Temp `%TEMP%\lesson-hub-mp4-trim-20261220` Node 380／380；截圖 `preview/qa/mp4-trim-20261220/`。
- **2026-12-10 12:19 新單人課間遊戲 Kart Racing（3D 賽車，代號 `racer`）已上線（liveV2 `livev2-00032-zub`＋Hosting `8f8dfcb29721ec8b`，讀回 338／338，見 `rdq/DEPLOYMENT-racer-20261210.md`；未 commit；等老師正式站＋iPad 驗收）**：1 次機會＝25 秒 1 回合、1 星 1 分、伺服器每回合上限 30；老師切題立刻結束、星星照算；老師畫面顯示「遊戲進行中 N 人」；不支援 3D 的裝置用 2D 俯視版。`src/live/RacerReward.jsx`、`sports3d/racer-*.js|mjs`、`public/live-3d/racer/v1/`。
- **2026-12-08 17:31 投影片編輯器新增圖形／96、120px 字級／右鍵跨頁跨課程複製已上線（liveV2 `livev2-00031-low`＋Hosting `9381262ea9796516`，讀回 312／312，見 `rdq/DEPLOYMENT-canvas-shapes-copy-20261208.md`；未 commit；等老師正式站＋iPad 驗收）**：規格 `rdq/RDQ-spec-canvas-shapes-copy-20261208.md`；新物件 `shape` 與字級上限 120 都在伺服器驗證，**部署／復原都要 liveV2＋Hosting 一起**；程式 `canvas-tools.mjs`、`CanvasShapes.jsx`、`SlideCanvas.jsx`；Temp Node 374／374。
- **2026-12-08 15:18 開始上課後影片預先載入已上線（只 Hosting `3591f012e0dd7eac`＋Storage CORS，liveV2 不變，讀回 312／312，見 `rdq/DEPLOYMENT-video-preload-20261208.md`；未 commit；等老師上傳 Leo's Day 720p 試轉檔＋教室實測）**：老師電腦開始上課後依頁序背景預載——YouTube 隱藏播放器先緩衝前 120 秒、翻頁時用 `moveBefore` 接手（Chrome／Edge 133+），本站影片整支下載成 blob；頂端「🎬 影片預載 n／N 已就緒」；程式 `src/live/video-preload.mjs`、`video-preloader.js`；規格 `rdq/RDQ-spec-video-preload-20261208.md`。
- **2026-12-07 17:02 課堂投影／iPad 版面四項修正已上線（只 Hosting `6b78d241e45fb35f`，liveV2 不變，讀回 312／312，見 `rdq/DEPLOYMENT-classroom-layout-fixes-20261207.md`；未 commit；等老師正式站＋iPad 驗收）**：舊投影片圖片填滿標題下方、「提交答案」固定畫面底部、6 款遊戲按鈕疊在畫面下緣一頁看完、公布答案後大螢幕出現正解卡（母音題亮出字母組合）；規格 `rdq/RDQ-spec-classroom-layout-fixes-20261207.md`（進度在卡片最後），截圖 `preview/qa/classroom-layout-fixes-20261207/`；Temp Node 361／361。建置副本不可排除 `.env.production`（少了會變本機模式）。
- **2026-12-07 14:34 第 2 段分組登入＋頭像、第 3 段等候小遊戲已上線**（liveV2 `livev2-00030-wax`＋Hosting `410cf2c34aa0fa8b`，讀回 312／312，見 `rdq/DEPLOYMENT-group-avatar-lobby-20261207.md`；未 commit；等老師正式站＋iPad 驗收）：學號每 5 碼一人串接（6012960130）、`me`／`members`／`group`／`avatar`、報表每學號一列＋組別；頭像 `src/live/avatar-data.mjs`、`Avatars.jsx`、圖 `public/live-avatars/v1/`（144 種，Codex 原創，原圖與腳本 `preview/qa/group-avatar-20261207/art/`）；小遊戲 `LobbyGame.jsx`＋`lobby-flight.mjs`（30 秒出現、佔 2/3、開始上課自動關）。Temp Node 356／356、functions 10／10。見 `preview/HANDOFF.md` 最上段；角色英文名字 12/07 已確認。配件第 4 輪已改（派對帽、光環、星星髮夾取代眼鏡、耳機、蝴蝶結，本機完成，檢查圖 `preview/qa/group-avatar-20261207/11-*`），老師 12/07 配件通過；待確認英文名字。
- **2026-12-07 09:38 Teacher-led Wayground 式投影第 1 段已上線（liveV2 `livev2-00029-cuz`＋Hosting `620baeb2d5aa8644`，讀回 301／301，見 `rdq/DEPLOYMENT-wayground-stage-20261207.md`；未 commit；等老師正式站驗收）**：`src/live/TeacherStage.jsx`、`stage-summary.mjs`、`stage.css`、`JoinPanel.jsx`（JoinChip）、`LiveApp.jsx` 教師分支；後端 `domain.mjs` 開放作答可帶 `seconds` 倒數、時間到自動鎖題。規格 `rdq/RDQ-spec-teacher-led-wayground-layout-20261207.md`（3 段；第 2 段分組登入＋Codex 頭像、第 3 段等候小遊戲未做）。
- **2026-12-05 15:12 舊 iPad 自動降畫質／退回 2D 已上線（只 Hosting `06802633ca08a731`，讀回 301／301，liveV2 不變；見 `rdq/DEPLOYMENT-3d-slow-device-20261205.md`；未 commit）**：`src/live/sports3d/perf-guard.mjs`，四款 3D 都接上。演出中低於每秒 18 格（每 3 秒檢查）→ 先降像素，再慢 → 這台裝置下一回合起用 2D（記 7 天，`?3d=1` 重設）。測試 343／343。紀錄 `rdq/PILOT-3d-slow-device-20261205.md`。部署只要 Hosting。
- **2026-12-05 11:01 第二段已上線（liveV2 `livev2-00028-keh`＋Hosting `c08f436301f33d5b`，讀回 299／299，見 `rdq/DEPLOYMENT-3d-phase2-20261205.md`；未 commit；等老師 iPad 驗收）**：Bowling 3D、Animal Basketball 3D（只改前端）＋新遊戲 Baseball（伺服器規則 `reward-sports.mjs`：只選打擊區 1–7、每次揮棒至少 1 分；3D `sports3d/baseball-*`，球員 WebP `public/live-3d/baseball/players-v1/`，2D 備援）。測試 342／342。紀錄 `rdq/PILOT-3d-phase2-20261205.md`。部署 Functions 前 Temp 副本的 `functions/` 要先 `npm ci`。
- **2026-12-05 08:03 第一段 Soccer 3D 已上線（只 Hosting `4f97d3c3d9354694`，讀回 229／229，liveV2 不變 `livev2-00027-nux`，見 `rdq/DEPLOYMENT-3d-soccer-single-20261205.md`）**：`src/live/sports3d/`（整堂課只建一次的球場 `soccer-host.js`、背景預載 `preload.mjs`、`Soccer3DView.jsx`）、音效 `public/live-3d/soccer/audio-v1/`，`package.json` 加 three。第一次下載約 310 KB，第二回合起無新下載；`?no3d=1` 強制 2D。紀錄 `rdq/PILOT-3d-soccer-single-20261205.md`。等教師用學校 iPad 驗收（按下即開始、流暢、聲音）→ 第二段 Bowling、Basketball、Baseball（Baseball 要部署 liveV2）。
- **2026-12-04 新任務（規格）**：3D 單人遊戲接入（Bowling、Basketball、Soccer 3D＋新遊戲 Baseball），規格卡 `rdq/RDQ-spec-3d-single-games-20261204.md` 已 confirmed。重點：一堂課只下載一次、iPad 輕量素材、每回合 5–8 秒；第一段只做 Soccer（只部署 Hosting）給老師 iPad 量秒數，第二段其他三款（Baseball 要部署 liveV2，保留 7 個 LIVE_* 設定）。3D 原始碼在 `../GPT Sites games/src/{soccer3d,bowling3d,basket3d,baseball3d,game3d}`。

- 2026-11-24：拖放／下拉題正解與干擾可只差大小寫（Street／street）已上線（liveV2 `livev2-00027-nux`、Hosting `0da483dc7c8e9fae`），見 `rdq/DEPLOYMENT-drag-case-20261124.md`。

- 2026-11-19：分配作答頁母音題結束後回饋框顯示字母組合顏色已上線（liveV2 `livev2-00026-xat`、Hosting `34412addf3b034e1`），見 `rdq/DEPLOYMENT-vowel-assignment-combo-20261119.md`。

- 2026-11-18 第四次：母音題照輸入大小寫顯示＋字母組合（ur/er 自動、a_e 老師連結）綠底紅字已上線（liveV2 `livev2-00025-rik`、Hosting `f02c74c0d84956f0`），見 `rdq/DEPLOYMENT-vowel-case-combo-20261118.md`。G 槽 `preview/node_modules` 的 firebase 套件損壞，完整測試在 Temp 副本跑。

- 2026-11-18 第三次：作答中斷接續（不綁裝置、換學號、離開提醒、報表最後作答欄）已上線（liveV2 `livev2-00024-seq`、Hosting `b8124e78932d0a87`），見 `rdq/DEPLOYMENT-resume-progress-20261118.md`。部署流程沿用 `qa/reward-games-production-20261117/cloud.cjs`（envfile → deploy → hosting → after）＋`http.cjs`（需先產生 `dist-manifest.tsv`）。

- 2026-11-18 第二次：投影大字＋分配遊戲預設有聲音＋投籃音效（Hosting `2c9fe24aa6b7412d`），見 `rdq/DEPLOYMENT-projector-text-sound-20261118.md`。分配遊戲用自己的偏好鍵（`lh-assignment-*-preferences`），課堂版不受影響；投籃音效在 `src/live/basketball-sounds.mjs`。

- 2026-11-18：分配遊戲獨立頁已上線（Hosting `e321f6982d1fcdb6`，只部署 Hosting），見 `rdq/DEPLOYMENT-assignment-game-page-20261118.md`。遊戲頁樣式在 `src/assignments/assignments.css` 的 `.as-game-page`／`.as-game-stage` 區段，逐款調整讓 1024×768 一頁看完。

- 2026-11-17：分配可選 5 款課堂單人遊戲已上線（Hosting `ee5feb721b238850`、liveV2 `livev2-00023-wuq`），見 `rdq/DEPLOYMENT-assignment-reward-games-20261117.md`。liveV2 部署前用 `qa/reward-games-production-20261117/cloud.cjs envfile` 由線上值產生 Temp 專用 `functions/.env.hwg7teaching`，保留 LIVE_AI_MODEL 等 7 個設定。

- 2026-10-27 晚：右鍵刪除單一學生紀錄＋AI 口說 85 分過關已上線（liveV2 `livev2-00022-qix`、liveAudioV2 `liveaudiov2-00006-hic`），見 `rdq/DEPLOYMENT-student-reset-audio-pass-20261027.md`。
- 2026-10-27：AI 錄音題修復已上線（liveV2 `livev2-00021-hut`、liveAudioV2 `liveaudiov2-00005-yel`，模型 `gemini-3.5-flash`）。部署時 Functions 環境變數必須包含 `LIVE_AI_MODEL`，見 `rdq/DEPLOYMENT-ai-audio-fix-20261027.md`。

- 正式入口：https://lesson-hub-v03.web.app/lab ；Firebase 專案 `hwg7teaching`，Hosting `lesson-hub-v03` 版本 `066eeb180f4a7d72`，Function `liveV2` 為 `livev2-00020-wuk`（2026-10-17 課程配色＋已結束分配刪除，見 `rdq/DEPLOYMENT-course-color-20261017.md`、`rdq/DEPLOYMENT-assignment-delete-20261017.md`）。
- 部署用 `firebase deploy --account u9431818@gmail.com`（預設登入帳號缺 ActAs 權限）；流程與讀回腳本見 `qa/assignment-delete-production-20261017/`（`cloud.cjs before|deploy|hosting|after`、`http.cjs`、`srcdiff.py`，以 `LH_RELEASE`／`LH_EVIDENCE` 指定 Temp 目錄）。
- 已上線：三英雄與技能、完整六關、Boss、教師明細／CSV、觸控修補。新分配使用 `gameVersion2`，舊分配維持相容。
- 待辦：教師以正式站建立新分配並用實體 iPad／Safari 驗收；GitHub 新版同步需先列清單確認範圍，本輪未 commit／push。
- 工作區 Git 有大量未提交變更（含其他專案）；不要擅自 stage 全部，commit 前先與使用者確認範圍。

## 常用指令（接續前先實際核對 `package.json`）

- 網站：`preview/` 內 `npm test`、`npm run validate`、`npm run build`；Functions 在 `preview/functions/`。
- 題庫：`question-bank/validate_question_bank*.py`。
- Godot：先找本機 Godot 並取 `--version`（案例使用 4.7.2）；細節見 godot-games skill 的 validation 參考。
- 不確定的指令先讀 `package.json`／scripts，不要照抄歷史文件中的路徑與數字當成現況。

## Skill

- Codex 專案 skill `godot-games` 已複製為 Claude 個人 skill：`C:\Users\User\.claude\skills\godot-games\`（SKILL.md＋references、assets、scripts；略去 Codex 專用的 `agents/openai.yaml`）。專案內原件 `skills/godot-games/` 保持不動。
- 其餘 Codex skill（english-exam、ershui-local-curriculum-builder、rdq、shutdown、startup、soil-* 系列）早已存在於 `~/.claude/skills`，不需重複複製。
- 其他 Codex 個人 skill（`~/.codex/skills/` 下 `gem-*` 等）與本專案無直接關係，未複製。
- 該 skill 中提到的 `$godot-games`、AGENTS 為 Codex 寫法；在 Claude 中以 Skill 工具呼叫 `godot-games`，規則改讀本檔與 `agent.md`。

## 工作原則

- 修改前先讀實際檔案與 Git 狀態；區分「測試／模擬器通過」與「教師真機驗收」，不冒稱未做的驗證。
- 正式部署、付費生成、資料庫寫入、GitHub 推送各自需要使用者明確授權，且不從先前的授權推導。
- 題目、答案與成績權威留在受保護的服務端；金鑰不進 repo。
- 完成後讀回檔案確認，並更新對應的 HANDOFF／CLOSEOUT。
