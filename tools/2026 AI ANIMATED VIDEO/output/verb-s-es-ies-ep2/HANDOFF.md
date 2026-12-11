# 動詞 -s／-es／has 文法動畫 第二集 交接

- 規格卡：`rdq/RDQ-spec-verb-s-es-ies-ep2-20261211.md`（12/11 confirmed）
- 英文稿：`英文稿-draft-20261211.md` v1（12/11 老師通過）
- 第一集（引擎來源）：`../verb-s-es-ies/`，第一集講解時間軸備份在 `src/_ep1_film.js`。

## 講解段（畫風 I）
- `film.js`：R 回顧（雪人國度＋三團火苗、get/take/go/do）→ H1 Ken 午餐、haves 打叉 → H2 魔法雪人 have→has（煙霧＋星星）＋He has lunch／She has dinner → H3 I/You/We/They have 不變 → H4 五個動詞表 → Q 問句（火苗飛到 does、get 不加；回答時飛回 gets）→ KEN'S DAY 轉場。
- 每個場景開頭 0.45 秒雪白閃（`wipeIn`，規格建議⑤段落轉場）。
- 字幕紅字：`POSW` 自動標 gets/takes/goes/does/has；某句要只標特定字用 `say(key, t, { red: [字序] })`（film.html 的 kara 已加 `c.red`）。
- 配音：`src/voices.json` → `python src/make_voice.py audio`（聲音同第一集）。
- 新圖（Codex，工作夾 `C:\Users\User\whatif-verbs-work\gen2\`，`jobs.json`＋`queue.py`）：便當 `prop_lunch`、晚餐 `prop_dinner`、魔法雪人 `snowman_magic`；原圖 `assets/raw/`，去背 `python src/cutout.py`。
- 檢查：`SHEET_STEP=2 python src/render.py sheet`（格號×2＋1＝秒數）；輸出 `python src/render.py video <名稱>`。

## 進度
- 2026-12-11：講解段試片 v1（1:28，−15.9 LUFS）`renders/explain-trial-v1.mp4`＋720p 已傳老師；12/11 老師要先關機，**還沒看**，下次先請老師看這支。
- 2026-12-11：老師看 v1 回饋（前三段太快、回顧改 I／He／She 同畫面對照、動詞表要完整句）→ 規格卡 `rdq/RDQ-spec-explain-v2-20261211.md`（confirmed：1A 原創圖示、2B 6 組、3C 每組念兩次、建議①–⑤）。
  - `film.js` v2（v1 備份 `src/_film_explain_v1.js`）：回顧後接 `Listen and compare!` → 5 組對照（p01–p05，左 I 句先出停 1 秒、右 He／She 滑入、火苗飛到字尾、中文小卡、念兩次）→ 第 6 組 I have lunch／He ____ lunch? → haves 打叉 → 魔法雪人（先空 1 秒）→ 圍火堆 → 完整句總整理表（5 列）→ 問句段（不變）。v1 的 Ken 午餐畫面拿掉（h01_ken、r00_gt、r00_gd、h04_sum 配音不再使用）。
  - 新圖示 `assets/icon_I_cut`／`icon_He_cut`／`icon_She_cut`（Codex `gen2/jobs_icons.json`，0 元）。長句用 `fit()` 自動縮字。
  - 講解段試片 v2（2:36，−15.9 LUFS）`renders/explain-trial-v2.mp4`＋720p 已傳，等老師看。
- 2026-12-11（v3）：老師看 v2 說 He／She 手指圖示很不清楚、5 組要有動作圖 → 規格卡 `rdq/RDQ-spec-explain-v3-20261211.md`（confirmed：He＝Ken、She＝水鈴、I＝另一位戴眼鏡學生；靜態圖＋程式小動作；句子為主）。
  - 新素材（Codex，0 元）：`assets/icon3_{I,He,She}_cut.png`、`assets/act_{getup,shower,homework}_cut.png`、`act_{school,home}_{fig,bld}_cut.png`（走路圖切成人物＋建築兩層），原圖在 `assets/raw/`，工作清單 `C:\Users\User\whatif-verbs-work\gen2\jobs_v3.json`。
  - `film.js`（v2 備份 `src/_film_explain_v2.js`）：`ACT`＋`actPic()` 動作圖（伸懶腰拉伸、水滴、走路晃＋煙塵、鉛筆線）；`fitPair()`／`group()` 圖示縮小貼句子左邊、句子最大；總整理表每列加小動作圖；I 句字幕拿掉「Ken」標籤（I 圖示已不是 Ken）。
  - 檢查圖 `renders/check-v3-icons-actions.jpg` 已傳，等老師看過才重渲講解段 v3。
  - 老師要 I 句換掉 Ken 的聲音 → 試聽 A／B／C（`renders/voice-compare-A-B-C.mp3`），老師選 **A**：`voices.json` 新增 `student`＝en-US-AvaNeural、-20%、+20Hz，p01_i–p06_i 改用 student（已重配）。
  - 講解段試片 v3（2:35，−15.8 LUFS）`renders/explain-trial-v3.mp4`＋`-720p` 已傳，等老師看。洗澡圖維持原樣（浴簾上露頭、雙臂、肩膀），老師沒說要改。
- 2026-12-11：老師「講解段 v3 通過」。故事段 7 個動作鏡頭：先查姿勢（起床坐起伸懶腰、筷子上支像握筆、扒飯碗靠近嘴、走路異側手腳＋書包雙肩、寫字三指握筆）→ Codex 首幀 7 張 `assets/firstframes/ff_{getup,school,lunch,home,homework,dinner,shower}.png`（工作夾 `C:\Users\User\whatif-verbs-work\ff_ep2`，畫風 J 剪紙人偶＋第一集 cast_ref）。
  - KIE 腳本 `src/kie_actions_ep2.py`（BUDGET=0，老師同意前不能拍；ledger `renders/kie/ledger.json`）。秒數：getup／school 6 秒，其他 5 秒，共 37 秒。
  - 檢查圖＋報價 `renders/check-ep2-firstframes.jpg` 已傳：480p 約 140.6 點＋720p 約 303.4 點＝約 444 點（餘額 6,680.9）。等老師同意。
