# Does 問句＋like 小火苗 s 文法動畫（翰林五年級動物單元）交接

> ✅ **2026-12-06 全片 v1 定案**（4:31）。成品在 `renders/final/`（16 檔：全片＋講解／故事 1／故事 2，字幕版＋聽力版，1080p＋720p）。要改版：改該段程式 → 重出 `renders/parts/` 那一段（字幕版＋`-listening`）→ `python src/assemble.py v2`。KIE 全片 0 點。

- 規格卡：`rdq/RDQ-spec-does-like-s-20261205.md`（12/05 confirmed）
- 結構：講解（畫風 I 雪人國）→ 故事 2 段（畫風 J 剪紙人偶＋三選一）；字幕版＋聽力版，1080p／720p；全片＋3 支單獨影片。
- 主詞只用 He、She、Tina（不教 It）；只教 like 加 s；問句 Does，回答 does／doesn't；名詞複數 s＝藍綠色＋小雪花（不是火苗）。

## 第一部分 講解（畫風 I）
- 引擎從 `../verb-s-es-ies/` 複製（`film.html`、`src/render.py`、`make_voice.py`、`cutout.py`、`assemble.py`、字型、音效）；舊時間軸備份 `src/_verbs_ref_film.js`。
- `film.html` 改：卡拉 OK 加 `window.PLW`（複數名詞最後的 s 用藍綠色 `.pl`）。
- `film.js` 段落：V0 like／likes 為什麼多 s → V1 三個冷雪人 he／she／Tina → V2 一團小火苗、She likes monkeys、He likes horses、Tina likes zebras → V3 一大群雪人（I／You／We／They like，不加 s）→ V3b 雪花 s（lions、monkeys、horses、zebras）→ V4 **Does 雪橇**（She likes horses. → 坐上 Does 雪橇 → Does 放最前面 → Does 燈籠很暖、like 的火苗熄掉 → Does she like horses?）→ V5 Yes, she does.／No, she doesn't. She likes zebras. → V6 常見錯誤 Does she likes?（兩團火太熱、雪人融化）→ V7 總整理。
- 配音：`src/voices.json`（旁白 Jenny、Ken、Zun-Bo）→ `python src/make_voice.py audio`。
- 新圖（Codex，工作夾 `C:\Users\User\whatif-doeslike-work\gen\`，`jobs.json`＋`queue.py`）：lion、monkey、horse、zebra、sled（雪橇＋燈籠，面板空白，Does 程式寫上）、snowman_hot（太熱融化）。去背 `python src/cutout.py`，再裁到外框；雪橇燈籠的綠色光暈已改成橘色。雪橇位置常數 `SLED`（面板、燈籠、座位）在 film.js 開頭。
- 檢查：`SHEET_STEP=3 python src/render.py sheet`、`python src/render.py still <秒…>`；輸出 `python src/render.py video <名稱>`。

## 進度
- 2026-12-05：規格卡確認；講解段試片 v1 輸出中 `renders/does-explain-trial-v1.mp4`。花費 0（Codex 生圖、edge-tts、本機渲染）。未 commit。
- 2026-12-05：講解試片 v1（2:24）已傳。老師：字幕縮小、下移（規格卡「修改」段）。`film.html` 字幕 46 px、底邊 60 px、寬 1400 px（只這支片破例）；V2 三雪人往上移。試片 v2 輸出中 `renders/does-explain-trial-v2.mp4`。故事段也用同樣的字幕設定。
- 2026-12-05：✅ 老師「講解段 v2 可以通過」（`renders/does-explain-trial-v2.mp4`＋720p，2:24）。沒修的小地方：常見錯誤段「Too hot!」靠近 Does；Ken 出場時靠近小馬。**下一步（明天）**：故事 2 段——先寫故事稿（Google 文件，Shuiling、Zun-Bo＋朋友看動物，每段 6–7 句＋3 題三選一）→ 定裝圖（沿用 verb-s-es-ies 的剪紙人偶 `cutout/`）→ 故事 1 試片（動作鏡頭可用 KIE，不設上限、要記帳）。
- 2026-12-06：故事稿 v1 草稿 `故事稿-draft-20261206.md`＋Google 文件 https://docs.google.com/document/d/1bjrW52FOF44J0BrbZ7DxHGeiwPDDGzDE2_W57cznXac/edit （2 段各 7 句＋3 題三選一；朋友 Tina 或 Ken 待老師選）。等老師刪修後才做定裝圖。
- 2026-12-06：✅ 故事稿 v1 通過（朋友 Ken）。故事 1 試片 v1 `renders/story1-trial-v1.mp4`＋720p（1:06）已傳，全部剪紙程式動畫（`cutout/story1.py`、配音 `cutout/make_voices.py`），KIE 0 點。等老師看。
- 2026-12-06：✅ 故事 1 試片 v1 通過。故事 2 試片 v1 `renders/story2-trial-v1.mp4`＋720p（約 1:01）已傳：`cutout/story2.py`（共用 story1.py 的背景、字卡、字幕、測驗；Ken 用 hands 參數摸馬、圳寶跳跑到斑馬前、合照閃光＋白相框），配音 C01–C07、CQ1–CQ3 加在 `make_voices.py`。story1.quiz 加 bg 參數、題幹 Does 紅字。KIE 0 點。下一步：全片組裝＋聽力版＋3 支單獨影片。
- 2026-12-06：老師要「人物動作更明顯」（規格卡「修改 2」1A、2A、3C、建議全採，已 confirmed）。`cutout/cast.py` 加：pose `heart`（雙手捧紅心，手肘往外）、`cross`（前臂胸前交叉 ✗，不擋臉）、`clap`；expr `upset`（皺眉＋嘴角往下，圳寶也有）、`lookl`／`lookr`、`ponder`（歪頭）；`draw(..., shake=, nod=)` 搖頭／點頭；托腮手移到下巴下面。`story1.py` 共用工具 `win`、`float_hearts`、`no_mark`、`answer_icon`（只認小寫 does／doesn't）、`head_top`；字卡與測驗答案 does 加紅心、doesn't 加灰色 ✗。姿勢檢查圖 `renders/pose_check_v1.png`（老師通過）、`cutout/pose_check.py`。v1 程式備份 `_story1_v1.py`、`_story2_v1.py`、`_cast_before_v2.py`。試片 v2 `renders/story1-trial-v2.mp4`、`story2-trial-v2.mp4`＋720p 已傳，等老師看。KIE 0 點。
- 2026-12-06：✅ 老師「通過，做全片」（故事 1、2 v2）。全片 v1 輸出完成：`renders/parts/` 6 段（explain＝講解 v2、story1／story2＝試片 v2 直接複製；`-listening` 三段重出：故事用 `--nokara`、講解用 `python src/render.py video parts/explain-listening --nokara`，只拿掉卡拉 OK，字卡、三選一、紅心／灰 ✗ 保留）→ `python src/assemble.py v1`（改成 3 段、檔名 `does-like-s-*`）→ `renders/final/` 16 檔：`does-like-s-full-v1`（4:31，271.2 秒）＋單獨影片 `1-explain`（2:24）、`2-story1`（1:06）、`3-story2`（1:01），各字幕版／`-listening`、1080p／`-720p`，全部 −16 LUFS、30 fps。抽格檢查接縫（2 STORIES → Story 1 → Story 2）正常，沒有 1.5 秒以上的靜音。全片比規格卡估的 5–6 分鐘短（講解 2:24＋故事各約 1 分鐘）。KIE 全片 0 點（全部程式動畫）。等老師定案；未 commit。要改版：改該段程式 → 重出 `renders/parts/` 那一段（字幕版＋`-listening`）→ `python src/assemble.py v2`。
- 2026-12-06：✅ 老師「v1 定案」。成品 `renders/final/does-like-s-full-v1*.mp4`＋3 支單獨影片（字幕版、聽力版，各 1080p／720p）。KIE 0 點。規格卡驗收條件全勾。未 commit（等收工）。
