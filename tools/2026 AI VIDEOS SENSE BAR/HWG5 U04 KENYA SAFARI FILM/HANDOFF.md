# HANDOFF — HWG5 U04 肯亞 Safari 動漫短片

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
