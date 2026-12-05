# HWG7 U04 Shohei 簡報改版（Canva 第 1–17 頁）交接

- 規格卡：`../../rdq/RDQ-spec-shohei-routines-canva-refresh-20261204.md`（confirmed 12/04）。簡報 https://www.canva.com/design/DAG6EIM4DoA
- 素材全部取自世界作息之旅網站影片（`../web/video/*.mp4`、`hs/japan.mp4`），不花 Colab／Tripo／KIE／Codex。
- `src/make_clips.py` → `clips/p2–p6_*.mp4`（第 2–6 頁，1080 正方形，保留配音與字幕）
- `src/make_cells.py` → `cells/<作息>.mp4/png`（9 格動作片段，裁掉字幕與國家時間）
- `src/cycle.html`＋`src/render_stills.py` → `out/p1_cycle5.png`（第 1、7 頁）、`out/p8_cycle9.png`（第 8 頁）
- `src/make_missing.py` → `out/p11–p17_missing_*.mp4`（13 秒：8 格動作＋浮動＋時鐘轉；7–10 秒 3、2、1 倒數加滴答聲；10 秒翻牌音效，中間跳出答案卡）

## 老師 12/04 決定
- 謎底那格整個拿掉，只排 8 格，不能留空位或「?」（空位等於洩漏答案）。
- MORNING 等時段是小字、放在圖片正上方；作息單字大字、放在圖片下方。
- 公布答案前要有 3、2、1 倒數，讓老師有時間按暫停。
- take a shower、go to bed 兩格用 he/she 版日本 Haruto（I 版澳洲沒洗澡畫面、新加坡只坐床邊）；第 6 頁仍用新加坡。

## 待辦
- 7 段影片等老師看過；之後用 Chrome 複製 Canva 簡報、換進新圖與影片，第 26 頁 take a shower 改 8:00。

## 12/04 下午：What is missing? 9 格改 KIE 大動作版
- Colab 沒 GPU → 老師選 A（KIE）。流程：`src/kie_frames.py`（Codex 首幀，參考圖＝無帽／睡衣版 Tripo 參考圖；洗澡改「鴨子浴簾遮到脖子」才過安全審查）
  → `src/kie_actions.py`（Seedance 2.0 Mini ref 模式、480p、5 秒、無聲；9 段一次全過，共 171／上限 250 點，`kie/ledger.json`）
  → `src/make_kie_cells.py`（每格 3 秒：2.5 秒動作＋最誇張處停 0.5 秒；RING!、Zzz、熱氣、泡泡用 Comic Relief／程式畫；舊網站片段格備份在 `cells/_site/`）
  → `make_missing.py`、`render_stills.py` 重跑（7 段影片＋第 1、7、8 頁循環圖）。
- 待老師看：out/p11–p17、out/p1_cycle5.png、out/p8_cycle9.png；通過後再進 Canva 換圖。

## 12/04 傍晚：加題（第 18–20 頁）— 暫停中，等老師回覆時間
- 規格卡：`../../rdq/RDQ-spec-shohei-missing-more-questions-20261204.md`（confirmed）。
- 已完成：`cycle.html` 加 `start`（8 格從循環中間開始）、`miss` 可兩個（7 格模式、兩張答案卡）、答案卡加「at 時間」；
  `make_missing.py` 的 GAME 已含 p18 get up、p19 have breakfast、p20 兩題（have breakfast＋take a shower）；試做 p18、p20 已給老師看（`kie/check/_p18_p20.jpg`）。
- 老師確認時間：have breakfast 6:30、go to school 7:30、do homework 6:00（簡報沒寫的 3 個）。
- 10 支 p11–p20 已重出（每支 13 秒）並抽格檢查（`kie/check/_all_1.jpg`、`_all_2.jpg`）：謎底不在格子、倒數正常、第一格都不是 Get up、p20 兩張卡。
- 下一步：老師看過 → Chrome 複製 Canva 換圖、第 17 頁後插 3 頁、第 26 頁改 8:00（原檔不動）。

## 12/04 晚上：Canva 副本完成
- 副本：https://www.canva.com/design/DAHcwQEnOQI （標題仍是「Copy of HWG7 U04 SHohei routines」；原檔 DAG6EIM4DoA 沒動）。共 38 頁。
- 第 1、7 頁換 5 格循環圖；第 8 頁換 9 格圖；第 2–6 頁換新網站片段；第 11–17 頁換 KIE 版〈What is missing?〉影片；第 17 頁後插第 18（get up）、19（have breakfast）、20（have breakfast & take a shower）三頁；原第 32 頁（現第 35 頁）take a shower 改 8:00。
- 影片依「每頁下方的答案字」放置，不依本機檔名：本機 p13–p17 檔名順序和簡報頁序不同（第 13 頁＝do_homework 檔、14＝take_a_shower、15＝go_to_bed、16＝have_dinner、17＝go_to_school）。
- 第 11–20 頁影片下方原有的紅色靜態答案字，老師 12/04 決定拿掉，已刪除並儲存（答案只由影片 10 秒的答案卡公布）。
- Canva 上傳 MP4 只能用 Chrome 的「上傳」面板（API 上傳網址拒收 MP4），每次一組、每次重新找檔案輸入框。

## 12/04 晚上：clips 全部改 8–10 秒＋加 4 支
- 老師要每支 8–10 秒（動作片段＋那一句，保留配音與字幕），另加 have breakfast／take a shower／go home／have dinner 四支，存在 `clips/`。
- `src/make_clips.py` 重剪 9 支：p2 get up 9.2 s、p3 go to school 8.7 s、p4 have lunch 9.8 s、p5 do homework 9.9 s、p6 go to bed 8.2 s；
  新增 `have_breakfast.mp4`（埃及）8.4 s、`take_a_shower.mp4`（澳洲）9.6 s、`go_home.mp4`（印度）8.2 s、`have_dinner.mp4`（西班牙）8.2 s。舊版在 `clips/_v1/`。
- 剪點同時看語音字級時間（faster-whisper）與燒進去的字幕：網站影片字幕比聲音早約 0.3 秒出現、晚約 1 秒消失，剪點要避開「有字沒聲音」和「下一句字幕閃一下」。美國那支 9.42 秒有鏡頭切換，從 8.3 開始（女孩在家門口 1 秒當開場），不要從 8.8–9.4 開始（會閃一下）。
- 澳洲 I 版沒有洗澡畫面（拿毛巾、四分鐘沙漏、浴室門口）；要真的洗澡畫面只有 he/she 版日本 Haruto（台詞是 He takes a shower…）。
- Canva 第 2–6 頁還是舊版片段（v1），要換成新版要再進 Canva。

## 12/04 晚上：〈Leo 的一天〉句型影片（I ___ at ___.）— have lunch 試片已交，等老師回覆
- 規格卡 `../rdq/RDQ-spec-leo-daily-routine-film-20261204.md`（confirmed）。台詞以 `src/leo_script.py` 為準，Word 版 `leo-day/Leo的一天_台詞草稿.docx`（`python -X utf8 src/leo_script.py` 重出）。
- 時間：6:15、6:40、7:25、12:15、4:30、5:45、7:10、8:00、9:30；男孩叫 Leo；KIE 上限 620 點（`kie/ledger.json` 裡 film='leo' 的列），已花 41（have lunch 720p，`kie/clips720/have_lunch_1.mp4`）。
- `src/leo_kie.py <key> [--res 480p]`：720p 重拍（首幀、提示詞沿用 kie_actions.py）；`hello`、`good_night` 兩個新鏡頭的提示詞已寫，但首幀 `kie/frames/hello.png`、`good_night.png` 還沒畫（要用 Codex，先給老師看）。
- `src/leo_film.py trial <key> [A|B]` → `leo-day/trial_<key>_voice<X>.mp4`＋`trial_<key>_check.jpg`。版面：左 1440 影片、右 480 欄（時鐘從上一段時間轉過來＋滴答、叮＋紅色數字時間、I／動作片語橘／at／時間紅 逐字出現）；字幕 Comic Relief 卡拉 OK，底線下緣離底 86 px；影片 0.625 倍速（minterpolate）＋最後一格慢推。
- 聲音試聽 `leo-day/voice-test/`：A＝en-US-AnaNeural（小孩聲，−8%）、B＝en-US-BrianNeural 音高 +35Hz、−15%（試片用 B）。老師還沒選。
- 還沒做：其餘 8 段 720p、2 個新鏡頭、開場／結尾、Your turn 版（停 5 秒）、3 題測驗、配樂、聽力版；成品要存 `kie/clips/`。

- 12/04 晚：老師選聲音 **B**；主句不要拆成多行 → 版面改成 A 案（規格卡小修）：影片 1174×880 放左上、右欄時鐘 540 px＋紅色數字時間、最下面 200 px 句型列一行 `I ______ at ______.`，念到才填入（動作片語橘、時間紅，正在念的字有底線）；主句不再疊字幕，情境句／後續句字幕疊在影片下緣。Your turn 版沿用同一條句型列。試片已重出（`leo-day/trial_have_lunch_voiceB.mp4`），等老師確認後做全片。

## 12/04 晚上：〈Leo 的一天〉全片 v1 已交（等老師看）
- 老師說「這個版面可以做全片」。成品在 `kie/clips/`：`Leo_Day_I-at_v1.mp4`（字幕版 1080p，4:16，−15.6 LUFS）、`Leo_Day_I-at_v1_720p.mp4`（手機用 26 MB）、`Leo_Day_I-at_v1_listening.mp4`（聽力版：沒有字幕，句型列保持空格）。
- 結構：開場 → 9 段（情境句→主句→後續句）→ 結尾 → Your turn 版（每句後倒數 5 秒）→ 3 題測驗（get up／go home／go to bed，倒數後才出答案）→ Great job。
- KIE：9 段 720p（369）＋開場／結尾 480p 試拍（38）＋720p（82）＝ **489／620 點**，都在 `kie/ledger.json`（film='leo'）。鏡頭在 `kie/clips720/`（hello、good_night 用 `_2`，`_1` 是 480p 試拍）。抽格檢查圖 `leo-day/check/shots_a–e.jpg`。
- `leo_film.py` 的 `CUT`：go_home 只用前 3.5 秒（之後他背對鏡頭進門）、do_homework 只用前 3.3 秒（之後舉起筆記本，上面有 AI 亂寫的字）。
- 還沒給老師看過就用了的東西：開場／結尾首幀（`kie/frames/hello.png`、`good_night.png`）。go to bed 鏡頭有一格打呵欠用手遮嘴、穿著拖鞋躺上床，老師若不接受要重拍（約 41 點）。
- 配樂是程式合成的木琴小循環（不是授權伴奏），很小聲。
- 重出：`python -X utf8 src/leo_film.py film [listen] [only <段名>...]`（段落檔在 `leo-day/seg/`，沒指名的段落不重渲；全片一次約 25 分鐘）。每段檢查圖 `leo-day/check/<段名>.jpg`、合併圖 `all_A/B/C.jpg`。
- 沒做：Canva 第 2–6 頁仍是舊版 v1 片段；全部未 commit。

## 12/04 晚上：Leo 片段 9 支＋Canva 第 2–6 頁換 Leo 版
- 規格卡 `../rdq/RDQ-spec-canva-p2-6-leo-clips-20261204.md`（confirmed）。
- 聽力版 `kie/clips/Leo_Day_I-at_v1_listening.mp4` 完成（4:16、−15.6 LUFS、無字幕、句型列保持空格）。全片測驗卡副標改成「Listen and answer.」。
- `src/leo_clips.py` → `clips/leo/1_get_up.mp4`～`9_go_to_bed.mp4`：1440×1080、8.5 秒，動作先播 2.5 秒再念主句（Brian 聲音），Comic Relief 卡拉 OK（動作片語橘、時間紅），−16 LUFS；語音辨識核對 9 支都對。檢查圖 `leo-day/check/clips_all.jpg`。
- Canva 副本 DAHcwQEnOQI（已存檔，39 頁）：第 2–6 頁影片換成 Leo 版（4:3 框 906.7×680、上方置中），動作片語後加時間（get up 6:15、go to school 7:25、have lunch 12:15、do homework 5:45、go to bed 9:30）；第 7 頁是新的黑底頁「Leo's Day full film」，**整支影片由老師自己拖進去**（106 MB，Chrome 上傳工具一次上限 10 MB）。原第 7 頁以後全部往後一頁（What is missing? 變第 12–21 頁）。
- 上傳方法：檔案複製到 C 槽 scratchpad 英文路徑 → Uploads 面板 file input（每次重新找 ref，每次 ≤10 MB）→ 點縮圖放到第 1 頁 → API 讀出 videoId → insert_fill 到目標頁 → 刪掉第 1 頁暫放的影片。

## 2026-12-05 Leo 默劇 9 支（猜生活作息）

- 規格卡：`../rdq/RDQ-spec-leo-mime-9-20261205.md`（confirmed：1A 無字無答案卡、2B 每支 2 段 × 5 秒 720p、3B 小聲配樂＋結尾叮；建議①②③④全採納）。老師：**KIE 不要設定上限**（仍記帳、每批回報）。
- 手勢表：`leo-mime/gestures.md` v1（9 個動作＝〈Leo 的一天〉同一組）。
- 首幀：`kie/frames/mime_stage_M43.png`（老師選 M；M＝W 版裁切放大，再裁 4:3）。Leo 戴帽子、不背書包、空手站講台、黑板空白。程式 `src/mime_frame.py`（Codex CLI）。
- 拍攝：`src/mime_kie.py <key> [key:s2] --res 720p` → `kie/mime/<key>_720p_s1/s2.mp4`；第 2 段首幀＝第 1 段最後一格；ledger film='leo-mime'。
- 合成：`src/mime_build.py [key]` → `clips/leo-mime/<n>_<key>.mp4`（1440×1080、0.5 秒開頭停格、結尾停 1 秒＋叮、配樂 −26 LUFS）；`--mix` → `mix_shuffled.mp4`＋`answers.txt`（No. 1–9 號碼卡，種子 20261205）。檢查圖在 `leo-mime/check/`。
- 花費：默劇累計 1,259 點（480p 試拍 152、720p 全拍 738、重拍 369）。
- 踩坑：
  1. **參考模式（reference_image_urls）不照首幀構圖**（Leo 被拉近、腳被切）→ 改**首幀模式 `first_frame_url`**，首幀先裁成 4:3。
  2. 提示詞**一寫物品或地點（shower、water、cup、straw、bowl、pencil、knife），KIE 就把東西畫出來**，連「holding」「sipping」也會冒出食物、吸管、碗 → 只寫身體動作：張開空手、食指在手掌寫、握空拳鋸、咬空氣，規則逐一列出不准出現的東西。
  3. 縮圖看不出小道具（吸管、食物）→ 一定要放大裁切 Leo 那一塊檢查。
  4. have lunch 第 2 段 2.8 秒冒出碗 → `CUT2={'have_lunch': 2.6}` 剪掉（整支 9.1 秒）。
  5. 被退的舊檔在 `kie/mime/take1/`、`take2/`、`*-ref_*`、`*-v2_*`，沒有刪。
- have breakfast v3 改成「還想睡、咬空氣、醒來比讚」，沒有吸管喝豆漿，和 get up／go to bed 可能較像，等老師課堂判斷。
- 12/05 老師：三餐、go to school、go home 加提示 → 右側提示欄（x 1158、寬 262）＝〈Leo 的一天〉時鐘（Leo 的時間）＋Codex 毛氈圖樣 `kie/frames/icon_{sunrise,noon,night,school,home}.png`（`src/mime_icons.py`）。早餐＝6:40＋日出、上學＝7:25＋學校、午餐＝12:15＋正午太陽、回家＝4:30＋夕陽房子、晚餐＝7:10＋月亮。`mime_build.py` 的 HINT 表控制；合輯已重做。

### 12/05 關機前待辦（老師開機後接著做）
- 老師：5 支（breakfast、school、lunch、go home、dinner）提示欄**拿掉時鐘、只留提示圖樣**；只有 **go home 要重拍**，其他 4 支不重拍。
- 規格卡草稿 `../rdq/RDQ-spec-leo-mime-gohome-retake-20261205.md`（draft，等老師回 3 題：go home 哪裡不好／新手勢／720p 直拍或先 480p）。
- 去時鐘只改 `src/mime_build.py` 的 `hint_panel`（0 點），重建 5 支＋`--mix`；go home 重拍用 `src/mime_kie.py go_home`，舊片段先移到 `kie/mime/take3/`。

### 12/05 16:07 交接（老師要關機）
- RDQ `../rdq/RDQ-spec-leo-mime-gohome-retake-20261205.md` 已確認：1C、2B（開門→彎腰脫鞋→放下書包、累癱鬆口氣，不揮手）、3A（720p 直拍）；建議①②③④採納。
- ✅ 提示欄已拿掉時鐘、只留提示圖（300 px 卡片在右上角，`mime_build.py` 的 `hint_panel`，PX/PW/PY=1100/324/40）；2、3、4、7 已重建並抽格（`leo-mime/check/nohint_*.jpg`），不擋手。
- go home 新手勢已寫進 `src/mime_kie.py`；舊片段在 `kie/mime/take3/`。第 1 段已拍好（41 點），第 2 段 16:06 送出（task 085b47fc…）。
- **開機後接著做**：確認 `kie/mime/go_home_720p_s2.mp4` 存在（沒有就看 `kie/mime/gohome_retake.log`，只重拍第 2 段：`python -X utf8 src/mime_kie.py go_home:s2`）→ `python -X utf8 src/mime_build.py go_home` → 抽格查道具／揮手／背帶／白氣 → `python -X utf8 src/mime_build.py --mix` → 傳 5 支＋合輯給老師。
- 16:10 更新：go home 第 2 段也拍好了（兩段共 82 點，默劇累計見 `kie/ledger.json`）。開機後從「`mime_build.py go_home`」那一步開始。

### 12/05 go home 重拍結果
- 第 1 段（開門→彎腰拉靴子）一次就好。第 2 段拍了 4 次：①「從肩上放下東西」→KIE 把背心脫成兩個袋子；②接第 1 段最後一格（彎腰、背心被帽子遮住）→站起來後背心消失、鏡頭拉近；③改從站姿首幀（`go_home:s2f`）→背心對了，但「膝蓋微彎」讓 Leo 坐上一顆黑色圓凳；④老師選「站著鬆口氣」：雙腿站直、手背擦額頭、肩膀垂下、鬆口氣微笑 → 可用（擦額頭時手臂遮眼約 0.5 秒）。
- 第 2 段從站姿首幀開始，`mime_build.py` 的 `XFADE = {'go_home': 0.3}` 用 0.3 秒淡入淡出接起來；舊片段在 `kie/mime/take3〜take6/`。
- 踩坑：**第 1 段結尾若遮住服裝（彎腰、背對），第 2 段不要接最後一格**，改從站姿首幀＋淡接；提示詞不要寫「膝蓋彎」（會冒出凳子）、不要寫「從肩上拿下」（會脫衣服）。
- go home 共花 205 點（第 1 段 41＋第 2 段 4×41）；默劇累計 1,464 點，KIE 餘額 8,487.9。
- ✅ 12/05 老師定案：9 支（5 支右上角提示圖、無時鐘；get up／do homework／take a shower／go to bed 不加提示）＋mix_shuffled.mp4。
