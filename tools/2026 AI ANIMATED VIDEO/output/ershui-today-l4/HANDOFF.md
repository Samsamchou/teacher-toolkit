# 〈水和山，怎麼改變二水人的生活？〉第4節影片 — 交接

三年級〈二水的現在〉第4節，一支分四段、可貫穿整節課的旁白式影片（約 17:41，含 12 分鐘倒數）。
教材與教案在 `tools/localcoursesErshui/202609 在地課程3年級上學期教案/二水的現在 第1-5週/04_第4節/15_第4節v2教案與教材_20261220/`；
規格卡 `tools/localcoursesErshui/rdq/RDQ-spec-ershui-today-l4-v2-video-materials-20261220.md`。

## 結構
| 段 | 內容 | 結尾 |
|---|---|---|
| 1 Warm-up | B01 從八卦山往南看，六種線索；5 字帶念 | 暫停 1：找一找 |
| 2 Presentation | 地形剖面 → 水圳→農田（B03、3D 沙盤 A）→ 水源→聚落（B06、3D 沙盤 B、二八水翻牌）→ 淺山→野生動物（B08–B10）→ 安全（B11、B12b、L3B11） | 暫停 2：Kahoot |
| 3 Production | 學習單說明（用真的學習單 PNG）→ 12 分鐘倒數（程式配樂、剩 6／1 分提醒） | 暫停 3：時間到 |
| 4 Wrap-up | 第二大題對答案（排列＝學習單）→ 一起說 ×3 → 5 字再念 → 結尾 | 暫停 4：我學會了 |

## 檔案
- `narration/build_narration.py` → `narration.wav`、`timeline.json`、`engine/timeline.js`；`mix_audio.py` → `mix.wav`（16-bit，bit_guard）
- `engine/`：`ershui4.js`（共用＋S3D 載入）、`shots4.js`（第 1 段、暫停、倒數、字卡）、`shots4b.js`（第 2、3a、4 段）、`s3d.js`（finish_s3d.sh 產生）、`render.py`、`stills.py`、`qa_units.py`
- `art/bg/`：11 張依真實照片重畫（參考照片 `art/refsearch/`，對照圖 `art/compare/`）＋第3節 4 張；`art/chars/` 沿用第3節角色
- `art/worksheet.png`、`worksheet2.png`：學習單學生版 PNG（教材 `_work/qa/ws_s/` 複製來）
- `src/sandbox.py`：3D 沙盤（Blender 程式建模）；`src/runpod_l4.py`：RunPod 一鍵渲染（照 HWG7 runpod_run.py 改）
- `sync_render.sh`：複製到 C 槽 `%TEMP%/ershui-l4-render` 再渲染；`finish_s3d.sh`：3D 逐格搬到 C 槽、寫 s3d.js

## 重做順序
1. 改旁白 → `python -I narration/build_narration.py && python -I narration/mix_audio.py`
2. 改 3D → `CPU_OK=1 python -I src/runpod_l4.py A,B 16 75`（先 `A1,B120 16 100` 出檢查圖）→ `sh finish_s3d.sh`
3. `sh sync_render.sh` → C 槽 engine 下 `python -I stills.py <秒…> --tag x` 抽格 → `python -I render.py --jobs 8 --out ../renders/<名>.mp4`

## 踩坑（2026-12-20）
- 畫風樣張被退：關鍵畫面一定先找真實照片（已寫進 `tools/動畫共用踩坑規則.md` §11）。
- Codex 的 gpt-image-2-api skill 會走付費 API：批次前先看 codex.log／png.json，付費先問老師。本片生圖共約 US$1.2。
- RunPod 社群 4090＋pytorch 映像：`cuInit Unknown error`，Blender 只能 CPU（sandbox.py 會印 DEVICES、沒 GPU 就停，`CPU_OK=1` 才用 CPU）。3D 共約 US$0.29。
- 板子頂面和地面同高 → Cycles 共面整片黑；稻子縮放 z=0 會留底座小點 → 用 0.001 等比縮放。
- B01 前景是樹頂：角色不站在 B01 上（用圓形頭像框）。
- RunPod exec-pod 的 timeoutSeconds 最多 25。

## 狀態
- 第 1 段試片通過（12/20）；全片 v1 → 教師「1B 2A」（教材通過、改一句旁白）→ 全片 v1.1（renders/水和山-全片-v1.1-1080p／720p.mp4，v1 在 renders/_history/v1、旁白 v1 在 narration/_history/v1），✅ 2026-12-20 教師「定為正式版」（qa/teacher-acceptance-v1.1.json）。renders/ 的 v1.1 不再修改，新版放新檔名。
- 未上傳 YouTube（要先問）；未 commit。

## 三個故事詳解版（2026-12-20 晚，製作中）
規格卡 `tools/localcoursesErshui/rdq/RDQ-spec-ershui-today-l4-story-explainer-20261220.md`（confirmed）；文字稿資料 `…/15_第4節v2教案與教材_20261220/_work/explainer_script.py`。
- ✅ 第②關通過（12/20）：沙盤 `src/sandbox2.py`（S2–S8）、真實地形 `src/terrain.py`（內政部 20 m DEM＋GLO-30、OSM 圳路；資料 `art/3d/terrain/`，`prep_dem.py`→`prep_terrain.py`→`add_canals.py`）、B13 林先生廟、B14 跑水節。
- ✅ Tripo 三角色通過（12/20）：`art/3d/chars/C1_boy_rigged.glb`、`C2_girl_rigged.glb`、`C3_macaque_rigged.glb`（H3.1→重拓撲 10 萬三角面→Mixamo 65 骨，各 80 點，Tripo 餘 7,915）；檢查圖 `qa/check-C1-boy-v3.jpg`、`check-C2-girl-v1.jpg`、`check-C3-macaque-v1.jpg`；`src/char_check.py`（`CHAR=檔名`、`DEV=CUDA`）。
- ⏳ 第③關故事 1 試片（明天接著做）：
  - 新寫 `src/sandbox_c.py`：S1 泥沙進田（120 格）、C1 女孩舉手（180）、C2 男孩托下巴想（150）、C3 金黃稻田＋獼猴揮手（210）。**還沒渲染過**（12/20 晚兩次都在同一台主機下載 Blender 失敗），明天先出檢查圖 `S1_60,S1_115,C1_1,C1_70,C2_70,C3_1,C3_33,C3_39`，特別看 C2 手托下巴有沒有穿臉、獼猴揮手、腳貼地（log 的 FEET）。
  - `src/terrain.py` 新增 TU（往上游看濁水溪，150 格）、TK（濁水溪整條發亮，150 格）、POI 加「濁水溪」「八卦山」；檢查圖在 `C:/Users/User/ershui-ex/chk/`（✅ 自己看過：TU、TK、T1 堤防暗線修好）。
  - `runpod_l4.py`：`OUTDIR=` 指定下載資料夾（逐格放 C 槽 `C:/Users/User/ershui-ex/`）、`SCRIPT=sandbox_c.py` 會帶三個 glb、`CHAR`／`DEV` 傳進 Blender。
  - 故事 1 鏡頭規劃：開頭 C1＋問題卡 → 1-1：T1（起飛＋八卦山／濁水溪標籤）、TU（上游、泥沙）、S1、C2＋想像泡泡、關鍵 TK＋大字「濁水溪」 → 1-2：B03＋1719、S2 竹籠（標「傳說」）、B13、B14、T2（圳路長出來＋往集集攔河堰）、關鍵 S2 竹籠特寫＋「竹籠＋石頭」 → 1-3：v1.1 沙盤 A 影格（C 槽 `ershui-l4-render/art/3d/s/A_*`）、S3 分水門、2D 足球場＋18,596 公頃、A 稻子變金黃、C3、關鍵「水圳 → 農田」。每小段後「回答第 N 題」卡 3 秒；關鍵畫面停 15 秒。
  - 還沒寫：旁白建置（新資料夾 `explainer/`，照 `narration/build_narration.py`，HsiaoChen／YunJhe −10%）、引擎 `explainer/engine/`（照 `engine/ershui4.js`，3D 逐格依秒數取格、地形標籤讀 `poi_*.json`）。
  - 全部渲染建議三台同時開（sandbox_c 660 格、terrain T1/TU/TK/T2 750 格、sandbox2 S2/S3 540 格），75%、24 samples；**要錯開一分鐘開機**（同時下載 Blender 會失敗）。
- RunPod 12/20 全天約 US$0.18（餘 US$5.01，三角色檢查、地形檢查；機器全刪，list-pods 0 台）。
