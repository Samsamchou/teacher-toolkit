# HWG5 Review 2 Daily Talk〈Where Are the Animals?〉交接

- 規格卡：`rdq/RDQ-spec-hwg5-review2-daily-talk-20261212.md`（12/12 confirmed）。劇本與分鏡：`劇本與分鏡分配_v1.md`。流程：`../B5_DailyTalk_3D短片_製作流程.md`。
- 共用上一支 `../HWG7 Review 2 Daily talk/` 的 Jay／Nina／Zibo／太空船模型、`scene.py`、`runpod_run.py`、`assemble.py`。
- Flow 上限 350 點（12/12 餘額 397，12/22 21:19 重設），目前已用 0。每批送前報點數。

## 2026-12-12
- 模型檢查：二水小行星 `bld_library.glb`（LIBRARY）、`bld_pxmart.glb`（SUPERMARKET）、`playground.glb` 可用。Safari 的動物是寫實風、`kenya_baboon_walk` 腳掌破面，和卡通角色不搭，不用。
- 卡通動物造型 A／B（Codex，0 點）：`python scripts/animals.py lineup` → `concepts/animals_A|B.png`，選擇圖 `concepts/動物造型選擇.jpg`。**老師 12/12 選 A 款，同意 Tripo 約 330 點（上限 400）。**
- Tripo 估價：猴子 105（建模 45＋網格 40＋骨架 20，要擺 5 種姿勢）、獅子 3 姿勢 135（站、坐、趴）、馬 45、無尾熊 45。
- Tripo 建模完成：共用 **330 點**（8,795 → 8,465；上限 400）。H3.1 圖生 3D 每個 45；猴子再加網格 40（9,001 四邊面）、Mixamo 骨架 20（65 骨）。
  - 編號（studio.tripo3d.ai/workspace/generate/<id>）：獅站 `4e4f5b7e-72cd-4708-9d76-e75544b39795`、獅坐 `bf4eb99b-78af-4447-a05f-f8291cc8af92`、獅趴 `a1fcc52b-0f36-4fcd-9104-0502e20e177c`、馬 `17071ee1-f7ae-4806-ade2-c880f886a99b`、無尾熊 `dd839b82-1197-4ca2-802d-eedd4de26fa6`、猴子 `128474cc-7656-469c-a697-739a46501302`。
  - 匯出選 GLB＋2K；Chrome 會留下 `<uuid>.tmp`，`python scripts/grab_glb.py <name>` 檢查完整後存 `models/raw/`；`python scripts/slim_glb.py <name>` 本機減面（200 萬 → 9–19 萬面）存 `models/`。全部面向 −Y，不用轉向。
  - `models/raw/lion_stand.glb` 還沒取回：按了兩次 Export 都沒有新檔（原因未確認，可能是 Chrome 擋住連續下載）→ 請老師按一次。取回後核對 1,954,832 面、尺寸 1.00×0.86×0.83（第一次誤取成坐姿，已刪）；`grab_glb.py lion_stand <幾分鐘內>` 只認最新檔，不認姿勢。
- `scripts/scene.py`（新片場景，接在 HWG7 `scene.py` 的 `BASE =` 之前那一段後面）＋`scripts/runpod_run.py`（模型 zip 只傳一次、KEEP=1 保留機器、POD=<id> 沿用）。檢查圖 `chk`：動物比例、猴子姿勢、超市、圖書館、路牌都可用。
- 開始／結束畫面：13 鏡正式畫質完成（S02、S04–S08、S10–S12、S14–S17；`renders/blender/`，1080p）。S01、S03、S09、S13 要用站立獅子，還沒渲（S09 b 用趴姿，但和 a 一起渲）。
  - 總表：`python scripts/sheet_review.py` → `總表_第1–3張.jpg`，12/12 交老師看。**老師看過才送 Flow，每批先報點數。**
  - 檢查特寫：`CU=1`；猴子姿勢特寫 `CHK=m` 渲 `chk`。踩坑寫在 `tools/動畫共用踩坑規則.md` 30.35–30.41。
  - RunPod 12/12 共約 US$0.6（2.11 → 1.53），機器已全部刪除。正式畫質每張約 1 分鐘。
- 12/12 晚：`lion_stand` 已取回（老師手動匯出，1,954,832 面）→ S01a、S03、S09、S13 正式畫面完成，**17 鏡開始／結束畫面全部齊**，總表已補齊。S13 加了補光並靠近鏡頭。RunPod 餘額約 US$1.41，機器已刪。
- 12/12 晚：老師同意總表與 90 點 → **Flow 第一批 S02、S04、S05、S06、S07 完成（90／350 點）**，Flow 專案 `project/46cc0b8b-447c-464d-b37f-29fed12f064d`。
  - `flow/<shot>_flow_raw.mp4`、提示詞 `flow/prompts_batch1.json`、圖名前綴 `r2b_`。whisper 台詞全對，猴子每格都 5 隻。
  - **S07 要剪在 3.95 秒**：猴子走路時香蕉消失，約 4.05 秒右邊猴子手上又冒出香蕉（首尾幀香蕉數不同造成）。
  - 操作：Flow 選幀視窗的「上傳媒體」按鈕可直接 `upload_file`（一次 10 張）；`work/flowjs/setup_<shot>.js` 放幀＋提示詞、`gen_dl.js` 送出＋下載 720p、`scripts/flow_check.py <shot>` 收檔＋聽台詞＋抽 12 格。
  - 預覽：`scripts/preview.py` → `預覽_第1批_5鏡.mp4`。
- 12/12 21:20：老師同意 S07 剪在 3.95 秒（不重拍）、S15／S16 都不拿香蕉 → 四張已重渲（5 隻猴子、沒有香蕉），總表已更新。
- 12/12 21:20：**Flow 第二批 S03、S08–S11 完成（老師同意 90 點，累計 180／350）**，全部一次成功、台詞全對。提示詞 `flow/prompts_batch2.json`。預覽 `預覽_第2批_5鏡.mp4`、連起來看 `預覽_S02到S11.mp4`。
  - S09 獅子吼在 0.3–1.4 秒、Calm down. 在 2.0–2.7 秒；配樂和音效不要蓋到。
- 12/12 21:49：**Flow 第三批 S12–S16 完成（老師同意 90 點，累計 270／350）**，15 鏡對話全部拍完、台詞全對。提示詞 `flow/prompts_batch3.json`。預覽 `預覽_第3批_5鏡.mp4`、全部連著看 `預覽_S02到S16.mp4`（89 秒）。
  - S16 在 0.8–2.9 秒 Flow 自己畫了「Take care!」對話泡泡 → `scripts/fix_s16_bubble.py` 用同一支影片的乾淨背景補掉（0 點）；原版 `flow/s16_flow_raw_bubble_original.mp4`。
  - S13 在 4.3–5.0 秒 Nina 有兩小聲閉嘴的「嗯嗯」（沒有字）→ 先留著，老師不要的話組片時換成環境音。
  - 台詞時間：S12 問 0.7–2.2、答 3.0–3.9；S13 2.1–3.5；S14 1.4–2.4＋2.9–4.0；S15 1.25–2.0；S16 1.25–1.9 秒。
- **組片時要做**：S13 比 S12、S14 亮，三鏡調成一樣亮；S07 剪在 3.95 秒；數字 1–5（S06）、1（S08）、愛心（S12、S14）、✗（S13）、閃光（S15）用程式疊。
- 12/12 23:03：**Muse 拍 S01、S17（免費），全片 v1 組好（2:41，Flow 仍 270／350）**，等老師看。
  - S01 一次成功，用 take1 的 0–8 秒。S17 take1 的車站招牌被寫成 BOOKSHOP、take2 冒出綠色小球 → 提示詞寫死「這是車站、牆上只有 STATION」，take3 可用（0–8.6 秒，`muse/s17/s17_selected.mp4`）。
  - 組片 `python scripts/assemble.py`（約 10–15 分鐘；改完程式想只重做幾段：把那幾段的 `work/assemble/*.mp4` 移走，其餘 touch 成最新）。檢查 `python scripts/check_film.py` → 規格、音量、`work/check/sheet1–3.jpg`、整片辨識。
  - 成品 `final/HWG5R2_{1080p,720p}_{sub,nosub}.mp4`：−16 LUFS、配樂低 17–18 dB。
  - Let's Review!：4 句 Daily Talk 各播兩次＋3 秒「Your turn!」（畫面用最看得懂的一格，`STILL`），再快播其他 11 鏡。
- **12/12 收工：老師明天看 v1**（看 `final/HWG5R2_720p_sub.mp4`，或 1080p）。程式與文件已 commit；影片、圖片、模型只在 G 槽。
- 已告訴老師的小地方：S01 車站門口暗處有很淡的多餘招牌字、Zibo 最後多了銀色護腕；S13 句子後 Nina 兩聲輕輕的「嗯嗯」。
- 下一步：老師看 v1 → 照回饋修改（Flow 剩 80 點，重拍前先報點數）→ 定案 → 更新 B5 流程文件與總覽的案例 → 問老師要不要整理成 skill。

## 2026-12-13：v1 回饋 → 全片 v2（✅ 老師 12/13 定案）
- 回饋：字幕擋到人和動物（S05、S06）；五年級沒看過 HWG7 R2，要把「外星人降臨」放進來。規格卡 `rdq/RDQ-spec-hwg5r2-v2-subtitle-arrival-20261213.md`（confirmed，1A 2A 3A＋建議全採納）。
- **字幕條版**：字幕版畫面縮到 84%（1618×910）放上方、兩側補模糊暗化畫面、下方 170 px 深色字幕條，字幕置中、太長自動縮字（`assemble.py` 的 `BAND`、`at_band`）。無字幕版滿版。
- **開頭**：A01–A04 直接用 HWG7 R2 的 S01–S04（路徑 `H7(...)`，台詞時間從 HWG7 `work/word_times.json` 複製）→ A05 艙門打開、動物跑走（Muse）→ A06 Zibo "Oh no! My animals!"（Flow 18 點）→ 原本的 S02 起。
  - A05：`scene_o01`／`scene_o02` 在 `scene.py`（`open_hatch()` 沿船身貼深色門洞＋斜坡、`startled`、`hands_on_head`＝雙手舉在臉旁）。Muse 拍 4 次（免費）：take1/2 艙門裡一直冒出新猴子 → 門口和斜坡淨空重渲；take3 Nina 變馬尾／辮子 → 提示詞寫死短髮；take4 可用，Zibo 約 4 秒後也往左走 → **剪在 3.75 秒**（`muse/o01/o01_selected.mp4`）。
  - A06：`flow/o02_flow_raw.mp4` 一次成功（無尾熊騎在猴子背上跑走、天線球微亮，已告訴老師）。
- **S13**：Nina 兩聲「嗯嗯」換成環境聲（`HUSH`）。
- 成品 `final/HWG5R2_{1080p,720p}_{sub,nosub}.mp4`（3:07.2，−16 LUFS），v1 在 `final/v1/`。`timeline.json` 對外部路徑改用 relpath。
- 花費：Flow 累計 288／350；RunPod 12/13 約 US$0.10（機器已刪）；Muse 0。
- 同時：HWG7 R2 用 `HWG7 Review 2 Daily talk/scripts/band_resub.py` 重壓成字幕條版（v4 原字幕版在該片 `final/v4/`）。踩坑寫進 `tools/動畫共用踩坑規則.md` 30.46–30.48、B5 流程文件步驟 5、10。
- 程式與文件未 commit（等收工）。
