# HANDOFF — HWG5 U04 肯亞 Safari 動漫短片

**✅ 2026-11-30 全片 v3 老師定案**（2:09.6，字幕版＋聽力版，1080p＋720p，`final/`；驗收紀錄 `final/acceptance_v3_20261130.json`）。定案檔不要動，之後修改另存新版本。

- 規格：`rdq/RDQ-spec-hwg5-u04-kenya-safari-film-20261130.md`（老師 11/30 confirmed）。
- 文字稿 v1：`文字稿_v1.html`；Google 文件 https://docs.google.com/document/d/1dsAQPvxzNE-EnKomNs0cgFCk8CEQUkbp_VNJCbkY0-8/edit （✅ 11/30 核准，數字由 Abu 唸；23 鏡，約 2:22）；分鏡資料 `shots.json`。
- 做法範本：`../HWG 7 U04 FILM/`（hybrid-ai-film）。角色定妝照原檔在那裡的 `chars/`（teddy、amber、abu）。
- 毛氈版（`tools/MIKE ESCPAEROOM/hwg5-u04-safari-count/kenya-film/`）是另一個工作階段的，不要動。老師要毛氈版先做完，這支在那之前只做不花點數的部分（文字稿、定裝照、母版、斑馬段首幀都已核准）。

- 定裝照 11/30（老師說「現在先做定裝照」）：`scripts/gen_chars.py` → `chars/`（teddy、amber、abu、amani＝網站短髮、amani_b＝加黃髮帶和小耳環），總覽 `chars/_sheet.jpg`；teddy／amber／abu 的 v1 在 `chars/_history/`（硬殼探險帽、Abu 領巾多一截，自己退件）。✅ **11/30 老師定案，Amani 用黃色髮帶版**（已改名 `amani.png`；短髮版在 `_history/amani_short.png`）。 Codex 生圖，KIE 0 點。

- 11/30 場景母版 7 張（`masters/`，獅子樹重生去掉雪山）＋斑馬段首幀 S05–S09（`frames/`，`scripts/gen_images.py`）：自己退了兩輪（空位、Abu 不見、斑馬太小、手指像指觀眾）；S06、S07 都是 6 隻；S09 補進 Amber、Abu（裁切版字幕會蓋到手，未用）。座位固定：前排觀眾左起 Teddy、Amani、Amber，Abu 在後排 Amani 和 Amber 之間。已知小差異：Amber 在 S05 頭髮放下、S08 綁著。✅ **11/30 老師核准母版與 S05–S09 首幀。** KIE 0 點。

## 花費估算（還沒花）
- Seedance 10 鏡（S01 S06 S07 S09 S11 S13 S15 S17 S18 S23）共 78 秒 × 約 8.2 點 ≈ 640 點，不含重抽。
- 對話 13 鏡共 64 秒用 Colab H3；要不到機器改 KIE 約 525 點。全 KIE ≈ 1,165 點，上限 1,200 只剩約 35 點可重抽，動用前先問老師。

## 下一步
⏸ **11/30 老師：「核准，等毛氈版」→ 暫停，毛氈版做完、老師說開始才往下。**
1. 配音（Colab VoxCPM2，開機前先報單位）→ 斑馬段試片 S05–S09（S06 12 秒、S07 4 秒、S09 8 秒用 Seedance 約 197 點；S05、S08 用 H3）。**先只做 S06，逐格數 6 隻，對了再做其他鏡；Colab 要不到時 S05、S08 改 KIE 約 66 點（先問老師）。**

## 11/30 動漫版試片（老師說「開始動漫版試片」）
- 老師同意：Colab 配音全片 28 句（預估 3–4 單位、上限 5）；S06 最多抽 2 次。
- S06 第 1 次：`seedance/S06/first_1.mp4`（720p 12 秒，98.4 點，KIE 餘額 2,120.9）。289 格全看：每格 6 隻、朝右、奔跑腿部正常，樹和石頭都在斑馬後面經過。開頭 6 格顏色比較亮（首幀色差），剪掉後 11.8 秒：`preview/S06_v1_720.mp4`。已知：六隻步伐接近同步；和首幀比顏色略暗、天空較深。
- 配音：G4 回 503（沒扣單位）→ 改 L4 只裝語音部分：`scripts/colab_voice_vm.py start`／`stop`；`make_voice_list.py` → `voices.json` → `colab_voices.py` → `post_voices.py`。數字逐個生成，`times.json` 有每個數字的時間。
- ✅ 11/30 老師核准 S06 第 1 次。
- 配音 ⏸：11/30 16:34 G4、16:41 L4 都 503，沒有開到機器（單位 56.42 沒動）；T4／A100 的嘗試被權限擋下，等老師決定。
- S07 第 1 次（32.8 點）：97 格每格 6 隻、都在跑，可用；開頭幾格顏色較亮，合成時剪掉。待老師看。
- S09 第 1 次（65.6 點）**退件**：Teddy 髮型變刺蝟頭、臉變小，Abu 黑鼻子不見，Amani 膚色變深、髮帶變暗，Teddy 張嘴笑像在說話。原因：首幀模式的 STYLE 又寫了一次畫風，模型重畫人物。改法：改 ref 模式（首幀＋角色定裝照當參考圖，U04 驗收的做法），STYLE 不重寫畫風。重抽要再花 65.6 點，先問老師。KIE 累計 196.8，餘額 2,022.5。
- 配音 28 句完成（T4，17:10 關機；單位 56.42 → 55.92，用 0.50）。聽寫全部相符，0.8 倍後製在 `voices_final/`，試聽頁 `配音試聽.html`。Amani 音高約 500 Hz 偏高、接近 Abu，另做降 4 半音 B 版（`voices_final/_amani_B/`）。數數 A 版 6.68 秒（一個一個），B 版 3.4 秒（一口氣）：S06 影片 11.8 秒，A 版放不下（3＋0.9＋6.7＋2.1），要縮間隔。待老師選。
- ✅ 11/30 老師選 Amani A（原聲）。數數 A 縮間隔版：`scripts/count_voice.py`（0.9 倍、間隔 0.12 秒，每個數字同音量），待老師聽。
- ✅ 11/30 老師同意：數數 A 縮間隔版（4.76 秒）；S09 參考模式重抽 1 次（65.6）；S05、S08 用 KIE 參考模式（65.6）。
- S09 第 2 次（ref 模式，65.6 點）：193 格長相和首幀一致，點頭大笑比讚清楚；採用 `seedance/S09/ref_2.mp4`，待老師看。KIE 累計 262.4。
- S05、S08（ref 模式，各 32.8 點）：長相一致，嘴型時間和核准配音差 0.1–0.2 秒。S08 開頭 0.8 秒 Teddy 張嘴笑（沒在說話）；Amani 問的時候看鏡頭（文字稿寫看 Teddy）。
- **斑馬段試片 v1（待老師驗收）**：`python scripts/assemble.py zebra` → `final/pilot_zebra_{sub,listen}_{1080p,720p}.mp4`，30.6 秒，−16 LUFS；`edit.json` 是剪輯表；暫存 `C:\Users\User\kenya-work\`。還沒有配樂和蹄聲。S06／S07 比有人的鏡頭暗。
- KIE 累計 328.0／1,200，餘額 1,891.3；Colab 0.50 單位。剩 18 鏡 110 秒：全用 KIE ≈ 902 點，加總 1,230，**超過上限 1,200**；動作鏡 54 秒用 KIE（≈443）＋對話鏡 56 秒用 Colab H3 → KIE 加總約 771。
- ✅ **11/30 老師核准斑馬段試片 v1**（照現狀：S06／S07 亮度、S08 看鏡頭、S09 倒數有動作都不改）。接著做其餘 18 鏡首幀（Codex，0 點）；對話鏡用 KIE 還是 Colab H3 待老師決定。
- ✅ 11/30 老師決定：其餘 11 個對話鏡用 Colab H3（S02 S03 S04 S10 S12 S14 S16 S19 S20 S21 S22）；動作鏡 7 個用 KIE。開機前先報單位。
- 11/30 其餘 18 張首幀完成（`frames/`，總覽 `_sheet.jpg`，Codex 0 點），**待老師核准**。自己退過：S01、S23 有帆布頂（改敞篷）、S23 跪在行駛的車上（改坐著）、S13 Teddy 不見（補回）。
- 下一步花費：KIE 動作鏡 7 鏡 54 秒 ≈ 443 點（加總約 771／1,200，不含重抽）；Colab H3 11 鏡＋Music 3 配樂估 6–9 單位（餘額 55.92），開機前先問。
- ✅ 11/30 老師：18 張首幀「核准，開始生成」（KIE 約 443 點、Colab 6–9 單位已報）。
- ✅ 11/30 老師：Colab H3 一律先 G4 再 A100，不用逐一詢問（`scripts/colab_open.py`；機房照實回報）。
- KIE 7 動作鏡各 1 次（442.8 點，累計 770.8）：S01、S11（每 4 格看一次，都是 4 隻）、S13、S15、S18（3 隻猴子）、S23 可用；**S17 第 1 次退件**（Amani 張嘴像在喊、太兇），第 2 次 65.6 點重抽（上限內）。S18 Amani 全程閉眼笑、雙手合掌。
- S17 第 2 次 `seedance/S17/ref_2.mp4` 可用（全程閉嘴、搖頭、雙手交叉）。KIE 累計 836.4／1,200。
- 11/30 18:16 起 Colab：G4、A100 各試一次都要不到，沒有開到機器，單位 55.92 沒動；H3 11 鏡未做。
- ✅ 11/30 老師：對話鏡改 KIE，上限提高到 **1,300**（11 鏡 52 秒 ≈ 426 點，加總約 1,263）。
- S03、S14、S22（KIE ref）可用；S03 Seedance 自己念成 go go，用核准配音。
- 其餘對話鏡 8 支（KIE ref，各 1 次）完成：KIE 累計 **1,262.8／1,300**，餘額 956.5。S10 Amani 的手落到 Amber 帽子上 → 用裁切（920×518）避開，不重抽；S21 Seedance 多念 Great! → 開頭剪 0.55 秒。各鏡配音位置照 Seedance 逐字時間對（`scripts/check_lines.py`）。
- **11/30 全片 v1 完成（待老師驗收）**：`final/HWG5U04_Kenya_Safari_{sub,listen}_{1080p,720p}.mp4`，128.8 秒、23 鏡、28 句，−16.0 LUFS、峰值 −2.0 dB。`python scripts/assemble.py film [只重做的鏡]`。配樂沿用 SF3 R1 的 Music 3 純配樂。沒有蹄聲等環境音。
- 花費合計：KIE 1,262.8／1,300（餘額 956.5）、Colab 0.50 單位（餘額 55.92，H3 沒開到機器）。
- 已知：S06／S07／S11／S15 比有人的鏡頭暗；S18 Amani 閉眼雙手合掌；S10 是裁切畫面；S12、S16 說話時間對 Seedance 逐字時間，誤差約 0.2 秒。
- 11/30 老師看全片 v1：S09 Abu「Yes, he does.」、S13 Teddy「No, she doesn't.」、S17 Abu「No, she doesn't.」說話的人沒開口 → 用 Codex 張嘴圖貼回嘴部（0 點）修，做 v2。
- **11/30 全片 v2（待老師驗收）**：S09／S13／S17 說話的 Abu、Teddy 會開口（`scripts/mouth_gen.py` Codex 張嘴圖、`scripts/mouth.py` 追蹤頭部＋只貼嘴部小橢圓，照逐字時間開合，`edit.json` 的 `mouth`）。v1 在 `final/_v1/`。KIE 沒有增加（1,262.8）。
- ✅ 11/30 老師改 Google 文字稿：S11、S15 句子互調（先數、先答數量，再說動作），RDQ v3 規格卡 confirmed；建議 ①–⑤ 未採納。
- ✅ 11/30 老師貼回建議 ①–⑤（全部採納；⑤ S18 重抽 41 點、KIE 上限 1,310），併入 v3。
- S18 第 2 次（41.0 點，KIE 累計 1,303.8／1,310）：Amani 睜眼看猴子、拍手，3 隻猴子；採用 `seedance/S18/ref_2.mp4`。環境音用程式合成（`scripts/make_sfx.py`，沒有下載）。
- **11/30 全片 v3（待老師驗收）**：129.6 秒，−16.0 LUFS、峰值 −2.0 dB。S11、S15 句子互調；① S22 `speed` 1.5 倍慢放；② S20 斑馬圖卡改裁 S07 領頭那隻；③ S06／S07／S11／S15 `match` 首幀亮度（gamma 約 0.72–0.85）；④ `amb` 蹄聲／喝水聲／風聲（程式合成）；⑤ S18 用 ref_2。v2 在 `final/_v2/`。只重做指定鏡：`python scripts/assemble.py film S11 S15 …`。
- 花費合計：KIE 1,303.8／1,310（餘額約 915.5）、Colab 0.50 單位。
- ✅ **11/30 老師：「全片定案」（v3）。** KIE 1,303.8／1,310、Colab 0.50 單位。未 commit（影音、圖片、字型不入庫）。
