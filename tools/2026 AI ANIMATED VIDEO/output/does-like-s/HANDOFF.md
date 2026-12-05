# Does 問句＋like 小火苗 s 文法動畫（翰林五年級動物單元）交接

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
