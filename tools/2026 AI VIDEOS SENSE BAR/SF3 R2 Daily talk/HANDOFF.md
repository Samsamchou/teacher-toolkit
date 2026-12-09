# SF3 R2 Daily Talk 第二集〈Tea Time at Shuiling's〉交接

接續 `../SF3 R1 Daily talk/`。規格卡：`rdq/RDQ-spec-sf3r2-daily-talk-20261208.md`（confirmed）。
劇本：`劇本_v1.md`（內容是 v2：19 鏡、16 句；v1 在 `_history/`）。分鏡設定：`shots.json`。

## 路線（老師 12/08 決定）

- Codex CLI 生定妝照、場景母版、首幀：`python scripts/gen_images.py chars|masters|frames [ids] | sheet`（0 點）。
- Google Flow（skill `flow-video`，chrome-devtools MCP）拍影片＋原生配音；不用 H3／VoxCPM2／Seedance。
- 全員 3D 公仔風；全片 Flow 上限 700 點；影片定案後**只做 9 張圖句子卡**（.pptx＋.pdf）。
- 字幕 Comic Relief、往上 56 px；配樂 −18 dB／−16 LUFS；只交 1080p＋720p。

## 12/08 進度

- ✅ 定妝照（Ken、水鈴重做過）、場景母版 4 張（院子重做成紅屋頂）、首幀 S01–S19 全部定案。
- ✅ Flow 專案「SF3 R2 Tea Time at Shuiling's」：4 角色已建、已綁自訂聲音
  Ken＝Fenrir、Allen＝Puck、水鈴＝Leda、圳寶＝Laomedeia（試聽檔 `voices_try/`）。
- ✅ 試拍 S05＋S08（素材模式、Omni 1.2 Flash、720p、4 秒、x1，共 24 點）：`clips/trial_S05_S08_720p.mp4`。
  - S05 聲音、人物 OK，**背景跑成黃色木屋 → 明天重拍（12 點）**。
  - S08 全部 OK（提示詞寫明房子外觀就對了）。
- Flow 已用 24 點（上限 700）。

## 12/09 進度（全片 19 鏡拍完）

- ✅ 19 鏡全部拍完並逐鏡檢查（抽格＋faster-whisper 聽寫）；提示詞存 `flow_prompts.json`，
  每鏡腳本 `scripts/make_prep_js.py`（清空 → 加素材或開始幀 → 填提示詞），下載＋檢查 `scripts/grab.py`。
- 選用版本：S05＝`flow_v2_1080p`、S09＝`flow_v2_1080p`（v1 出現兩個茶壺）、S08＝`flow_try1_720p`（還沒下 1080p，Flow 上可免費補下載），
  其他都是 `clips/<鏡>/flow_v1_1080p.mp4`。
- 粗剪 `review/roughcut_v1_720p.mp4`（80.8 秒，無字幕、無配樂、未疊圖）已給老師看。
- 老師看完 v1 要求重拍 S12、S18：S12＝`flow_v2_1080p`（低拋往右、落在籃前）；S18 v2 失敗（草地冒出水坑），
  v3 改用「開始幀 S18.png＋結束幀 `frames/S18_end.png`（Codex 生、0 點）」＝`flow_v3_1080p` 成功。粗剪 `review/roughcut_v2_720p.mp4` 已給老師。
- Flow 累計 321 點（12/08 試拍 24＋12/09 297；重拍 S05、S09、S12、S18×2）；上限 700。

## 下一步

- ✅ 全片 v1 12/09 定案（`final/` 四支）。
- ✅ 9 張圖句子卡 12/09 完成（見文末），等老師印出試用。
- 剩：S08 1080p 已補；收工時 commit 程式與文件（影音、圖片、pptx／pdf 不入庫）。

## 踩坑

- 此帳號 Flow **送出不跳確認框**，按生成就扣點：送前一定先報點數、等老師說好。
- 點數：Omni 1.2 Flash 720p 每秒 3 點（4 秒＝12 點、9 秒＝27 點）。
- 素材模式**不會把首幀當起始畫面**，只當參考；背景要寫進提示詞。
- 素材選單一次只能預覽一項：角色要「點選 → 新增至提示詞」逐個加；剛上傳的圖點一下就直接加入。
- 下載時 Chrome 只留 `Downloads/*.tmp`（存檔卡住）；檔案是完整的，複製改成 .mp4 即可。
- 自訂聲音：選語音 → 填對話範例＋自訂風格 → 改聲音名稱 → 儲存新聲音（約 1–2 分鐘）→ 新增至角色。
- 影音、圖片一律不入庫（.gitignore 已排除 png／mp4／mp3）。
- **角色素材最多 3 個**：4 人鏡頭要拿掉一位不說話的角色（首幀圖裡仍有四人）。
- 場景文字不要寫首幀沒有的道具（茶室寫了「桌上有茶壺」→ S09 出現兩個茶壺）。
- 影格模式也能用提示詞生旁白（S01、S02 OK），但不能掛角色聲音；5 秒＝15 點、6 秒＝18 點。
- 歡呼／環境音會讓 whisper 幻聽成 "Thank you for watching"；用 `vad_filter=True` 再確認。
- 動作鏡（水柱、彩虹等特效）光靠文字容易亂長東西；先用 Codex 畫結束幀，用影格模式「開始＋結束」夾住最穩（只放結束幀會報錯，一定要有開始幀）。
- 按 1080p 下載有時只跳「提升畫質需幾分鐘」不下載；先下 720p 檢查，1080p 晚點再抓。

## 12/09 組裝 v1（全片 1:35，等老師看）

- 成品 `final/`：`SF3R2_1080p_sub.mp4`、`SF3R2_1080p_nosub.mp4`、`SF3R2_720p_sub.mp4`、`SF3R2_720p_nosub.mp4`
  （正片 80.6 秒＋片尾 14.4 秒＝95.0 秒、2,280 格；−16.0 LUFS、峰值 −1.5 dB）。
- 一鍵重做：`python scripts/word_times.py` → `cd scripts && python overlays.py render` → `python scripts/assemble.py`。
  - `clips/selected.json`：每鏡用哪一版（S05 v2、S09 v2、S12 v2、S18 v3，其他 v1；S08 已補 1080p）。
  - `word_times.py`：字幕時間從 Flow 片段自己的聲音抓（16 句全部對上）。
  - `overlays.py`：S01 月曆 SUNDAY＋溫度計「hot 熱」、S02 時鐘轉到 3:00＋「3:00 p.m.／afternoon 下午」（沿用第一集 `day_weather.py`）。
  - `assemble.py`：每鏡人聲調同音量（S01、S02 旁白 +6 dB）、配樂全片比人聲低 18 dB（說話時再壓 1–4 kHz、句間不回升）、片尾配樂回升；量響度後固定增益（不用 loudnorm）；不用 -shortest。
  - 配樂沿用第一集主題曲（Music 3 seed 23 純配樂，`music/`），沒有花 Colab。
  - 片尾 `ending/`（R1 範本，英文標題改 Comic Relief）。
- 沒有像第一集那樣每句後停 0.5 秒（Flow 片段本身句尾就有停頓，凍結畫面會讓環境聲斷掉）。

## 12/09 全片 v1 定案＋9 張圖句子卡

- 老師 12/09：「全片 v1 可以定案」。
- 圖句子卡規格卡 `rdq/RDQ-spec-sf3r2-sentence-cards-20261209.md`（confirmed）：黑板大卡 A4 橫式一句一張＋學生小卡 A4 一頁 6 格；
  英文 Comic Relief 粗體＋小字中文句意；插圖全部 Codex 重畫（0 點），圖上無字。
- 草稿：`python scripts/gen_cards.py [key | key:V]` → `cards/drafts/<key>_<A–D>.png`（4:3、1440×1080），
  `python scripts/draft_sheet.py` → 審圖總表 `review_1..3.jpg`（每格附「為什麼看得懂」）。
- 老師選圖：1A、2A、3A、4A、5A、6B、7D、8C、9A。
  - 6 Good afternoon 角落程式畫 3:00 時鐘（`card_art.clock_badge`；6A 時鐘蓋到 Allen 帽子所以選 B）。
  - 7 Hurry up 重畫 C／D：AI 會自己加速度線、驚嘆線，提示詞要明寫不要。
  - 8 Come here 重畫 C／D：英美手勢「掌心向上勾手指」＋Ken 走過去（原 A／B 只有圳寶一人、看不懂）。
- 排版：`python scripts/build_cards.py`（選圖在 `PICK`）→ `cards/art/*.jpg`＋`cards/SF3R2_sentence_cards.pptx`；
  再跑 `scripts/export_cards.ps1 -Pptx … -Pdf … -PngDir …`（PowerPoint COM：存成內嵌字型 pptx＋轉 PDF＋每頁 PNG）。
  成品 11 頁：第 1–9 頁黑板大卡、第 10–11 頁學生小卡（虛線剪開，第 11 頁只有 3 張）。PDF 已內嵌 Comic Relief／微軟正黑體。
- 踩坑：Comic Relief Bold 裝在使用者字型夾（`%LOCALAPPDATA%\Microsoft\Windows\Fonts`），不在 C:\Windows\Fonts；
  英文字級用 PIL 量寬自動縮（Please help yourself. 最長）。
