# teacher-toolkit — 我的班級工具總專案

## 對話開始時請先讀

- 專案藍圖：`CLAUDE.md`
- Obsidian 工作筆記：`G:\我的雲端硬碟\secondbrain\teacher-toolkit\工作筆記.md`
- Codex 專案基線：`agent.md`

## 工作模式

- **加新工具**：對 Codex 說「我想做一個 XXX 工具」→ 建立 `tools/<工具名>/` 子資料夾，保留來源與驗證紀錄。
- **開工接續**：說「開工」或「讀工作筆記、告訴我上次做到哪」→ 使用 Codex 內建 `startup` skill，讀取工作筆記並檢查 Git；不主動 pull。
- **結束工作**：說「收工」→ 使用 Codex 內建 `shutdown` skill，盤點變更、更新工作筆記，再依確認過的範圍 commit + push。
- Codex 已有原生 `startup`／`shutdown` skill，不在本專案放入 Claude Code 的 `.claude-skills` 或本機設定。

## 工作桌與三個家

- 📋 GDrive 工作桌：`G:\我的雲端硬碟\teacher-toolkit\`
- 🐙 GitHub repo：[Samsamchou/teacher-toolkit](https://github.com/Samsamchou/teacher-toolkit)
- 🌐 GitHub Pages：[https://samsamchou.github.io/teacher-toolkit/](https://samsamchou.github.io/teacher-toolkit/)
- 📘 Obsidian 駕駛艙：`G:\我的雲端硬碟\secondbrain\teacher-toolkit\工作筆記.md`
- 🔥 電子語音繪本館：Firebase 專案 `g4-remedial-all-vocab-app` 的獨立
  Hosting site `ershui-storybooks`；不得把金鑰寫入此 repo。

## 工具清單

- `tools/coordinate-hunter/`：座標獵人，11×11 整數格點、10 個隱藏座標、60 秒計時、得分與重新開始。
- `tools/sf3-4-voc/`：SF3–SF4 單字練習網站完整乾淨備份。
- `tools/allstorybooks/`：電子語音繪本館完整備份；含兩本四年級學扶繪本、
  來源 PDF／音訊、資產重建腳本、Firebase 設定與 `HANDOFF.md`。
- `tools/letterslistenandwrite/`：AI 英文字母聽寫（Firebase `g5-remedial-action-verbs`，
  https://g5-remedial-action-verbs.web.app）。v3 手寫辨識＝程式判四線格＋AI 認字；題組出題＋華麗拉霸。
  先讀該資料夾 `HANDOFF.md`；部署用 `--account u9431818@gmail.com`，在 C 槽暫存副本 npm ci 後建置。
- `tools/monster-in-my-mind-site/`：Monster in My Mind 正式 ChatGPT Sites 原始碼；
  國小五、六年級 English × SEL × Art × AI 四步驟網站，私人網址為
  `https://monster-in-my-mind.samchou.chatgpt.site`。
- `tools/monster-in-my-mind-legacy-vite/`：改寫為 ChatGPT Sites 前的 React／Vite
  歷史原型，只供比較與復原，不從此資料夾部署或繼續開發。
- `tools/2026 REA Games/`：REA（Reverse Engineer Anything）研究＋ Ken's Jump Island。
  `godot-jump-island/` 是 Mario 64 式手感、造型全原創的 13 關 3D 平台遊戲（HWG5 51 題，一星一題，
  12、13 關魔王），網站在 hwg5-clock-tower 的 `jump3d/`＋任務 `ershui-3d-quest-jump/`（共用學號登入外框）。
  先讀 `工作流程與踩坑紀錄.md`、`godot-jump-island/HANDOFF.md`；第三方 YouTube 影片與逐字稿不入庫。
  `3D planet/` 是仿「基隆小行星」的二水小行星逛街版（Godot＋OSM 真實街道＋22 棟 Tripo 復刻建築、6 種句型模式），
  先讀 `3D planet/HANDOFF.md` 與 `3D planet/工作流程與踩坑紀錄.md`；正式站 hwg5-clock-tower.web.app/ershui-planet/（10/25 上線，含個人模式＋教師後台）。
  `3D planet/godot-ershui-freetime/` 是 HWG7 U03 Free Time 版（製作中，先讀 `3D planet/資料/freetime/進度-*.md` 與 rdq 規格卡）。
- `tools/2026 AI VIDEOS SENSE BAR/`：照「山獅霸」工作流（shanshiba-workflow 兩個 repo）在 Google Colab G4
  做 AI 短片；上游 repo clone 在裡面但不入庫，各片設定存 `films/<片名>/`。先讀 `HANDOFF.md`；
  範本片〈被狗吃掉的作業〉2026-10-23 驗收。影片與圖片音檔不入庫。
- `tools/RPG games/`：時鐘塔答題大作戰（回合制 RPG 答題，真 4×4 精靈幀、每份 100 分取最高分、Firestore `rpgAttempts`＋老師後台），
  Firebase site `rpg-quiz-battle`（專案 g6-english-online-learning）。先讀該資料夾 `HANDOFF.md` 與 skill `rpg-quiz-battle`；
  Firestore 規則只從 `escape room HWG5-U01-U02/site` 部署。
- `tools/vocabulary web/`：5 年級 HWG5／6（https://hwg6u01voc.web.app）與 6 年級 HWG7／8
  （https://hwg8u01voc.web.app）單字練習網站，2026-10-30 從 C 槽搬來，**之後只在這裡更新**。
  整個資料夾不入庫（.gitignore）；部署用 `stage-for-deploy.ps1` 到 C 槽暫存再 deploy，`--account u9431818@gmail.com`。
  先讀該資料夾 `CLAUDE.md`、`HANDOFF.md`。

- `tools/2026 listen read aloud videos/`：節奏單字朗讀影片（read aloud clips，黑板圖卡＋marin／coral 雙聲線 0.85 倍對拍）。
  2026-11-13 從 Codex 交接到 Claude，之後一律用 skill `rhythm-vocabulary-video`；先讀該資料夾 `CLAUDE.md`。學生作品與影音不入庫。

- `tools/2026 pagamo/`：**二水英語領地爭奪戰（Ershui English Land Battle）**——機制借鏡 PaGamO、美術名稱全原創的二水特色
  3D 英語答題佔地平台（Three.js＋Firebase，電腦課用）＋教師題庫後台。正式站 ershuienglishland.web.app。先讀 `HANDOFF.md` 最後一段、`rdq/RDQ-spec-ershui-english-land-20261211.md`、
  `開發計畫_v1.md`、`研究/研究摘要_PaGamO與二水_20261211.md`。`參考/`（錄影、學校內部資料）與 `書商題庫/` 不入庫。

- `tools/2026 Thanksgiving/`：五六年級感恩節英語活動。參考報告（Markdown＋Google 文件）、
  開場影片（南瓜派小子 Pippy，hybrid-ai-film 的 Colab 流程，進度見 HANDOFF）、
  `thankful-35/` 35 句感謝句程式動畫（網頁播放器＋MP4）、
  `thankful card/` 學生感恩卡動畫（6 位學生各一支，2D 繪本程式動畫，先讀 `thankful card/film-project/HANDOFF.md`）。
  先讀該資料夾 `HANDOFF.md`；影音不入庫。

- `tools/2026 social studies/`：社會課語音繪本〈臺灣的世界交友大冒險〉〈臺灣腳踏車的世界大冒險〉（一段一頁、Codex 水彩圖、
  edge-tts 旁白／小宇／臺灣隊長三聲音），GitHub Pages 上線 2026-12-18。先讀該資料夾 `HANDOFF.md`；`art/png`、`samples/` 不入庫。

## 工作注意事項

- **教材編輯規則 v2**（2026-11-22 起，所有課程）：做任何教案或教材前先讀 `tools/教材編輯規則_v2.md`——網路查證必走；每 1–3 堂同主題課交可編輯簡報＋影片＋單字圖字卡＋一張學習單（有影片加 Kahoot）。
- **英文單字／句子音檔**（2026-12-19 起，所有專案）：ffmpeg 插空白的 `anullsrc` 預設 8-bit，和配音一起 concat 會把整支降成 8-bit、停頓有嗡聲 → 空白一律加 `,aformat=sample_fmts=s16`，或用 `tools/共用音訊工具/audio_safe.py` 的 `concat_safe()`；串好先出 16-bit WAV 驗位元深度（`bit_guard()`）再轉 MP3；保留原始錄音。詳見 `tools/動畫共用踩坑規則.md` 第 33 類。
- 學生資料一律去識別化（只用座號與班級代號）。
- 不提交 `.env`、金鑰、token、cookies、登入狀態或本機 agent 設定。
- commit 訊息要寫清楚做了什麼與為什麼。
- 發布公開 repo、啟用 Pages、部署或產生付費資源前，先確認實際結果與範圍。
- 完成檔案後讀回檢查路徑、內容與測試結果。
