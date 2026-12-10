# HWG7 Review 2 Daily talk — 交接

- 規格卡：`rdq/RDQ-spec-hwg7-review2-daily-talk-20261210.md`（12/10 confirmed）。下一部 HWG5 Review 2 Daily talk 共用角色與場景。
- 參考：`../參考/HWG 5 7 Review animations/`（翰林 Review 動畫 4 支＋課本截圖；不入庫）。HWG7 Review 2＝Little Witch 遇 Milo（What time／free time）；
  Excuse me／Calm down／Say cheese 其實出自 HWG5 Review 2（老師仍要放進這部，HWG5 那部是否重複之後再定）。
- 做法（老師 1C＋3A）：Tripo 建模＋綁骨 → Blender 二水場景渲各鏡開始／結束幀（Colab G4，只渲靜幀）→ Google Flow
  影格模式拍動作、素材模式拍對白（Flow 原生聲音）→ 沿用 SF3 R2 組裝（時鐘疊圖、Comic Relief 卡拉 OK、R1／R2 主題曲、片尾 Review 快播）。
- 老師 12/10 規則：原本 Colab 做影片／配音的地方都改 Google Flow（Blender 靜幀渲染除外，已在規格卡講明）。
- Flow 上限 450 點；先試 2 鏡（建議 S10＋S17）；每批送前報點數。

## 12/10 進度

- 劇本 v1：`劇本_v1.md`（21 鏡，What time 兩組：get up 6:30／go to school 7:30；do my homework 7:00／take a shower 8:30）。
- 角色 3 案：`python scripts/concepts.py` → `concepts/cast_A|B|C.png`（Codex，0 點）。
  - A Max／Mia／Zibo（薄荷綠水滴外星人）：外形簡單、手張開，最好建模（推薦）。
  - B Jay／Nina／Pip（紫色果凍外星人、四手、噴射背包）：透明材質與四隻手 Tripo 較難。
  - C Ethan／Lily／Bobo（橘色獨眼、玻璃頭盔）：頭盔透明難建模；Lily 手拿書不是張開手。

- 12/10 老師選角色：Jay、Nina（B 案）＋Zibo（A 案）；劇本名字已改。
- 定裝圖（Codex，0 點）：`python scripts/concepts.py sheets` → `chars/jay|nina|zibo.png`（正面＋側面 A-pose、手張開），總表 `chars/_sheet.jpg`。
- Tripo 報價（照 Ken v2 服裝流程：H3.1 多視角 55＋Smart Mesh Quad 40＋Auto Rig 20＝每個 115）：3 角色 345＋太空船靜態約 55＝約 400 點；
  多視角要補背面圖（Codex，0 點）。Tripo 餘額 12/09 約 9,890（ken-jump-island 紀錄）。等老師同意。

- 12/10 老師同意 Tripo 約 400 點。送 Tripo 的圖（0 點）：`tripo/<name>_front.png`（從定裝圖切正面、置中）＋`tripo/<name>_back.png`
  （`cd scripts && python tripo_backs.py`），總表 `tripo/_front_back.jpg`。踩坑：反戴帽子的背面 Codex 會同時畫帽簷和調整扣，要寫明扣環在額頭那側看不到。
- Tripo Studio 用 Claude in Chrome 操作（chrome-devtools 連不上；Chrome 關著時我用 PowerShell 開 Chrome 即可）。
- 12/10 Tripo 建模（多視角：左邊第 2 個圖示＝正／左／右／背四格；第 3 個是「批次」會一張圖做一個模型，別點）：
  AI Model 改 **H3.1**（預設 H3.5 Preview）、貼圖 2K → 每個 45 點。餘額 9,195 → 9,060。
  - Jay：https://studio.tripo3d.ai/workspace/generate/b84da9bb-aee0-44f3-a678-0762f671dd2f
  - Nina：https://studio.tripo3d.ai/workspace/generate/555f1cd3-9186-49ba-a5d4-5969046c6c5c
  - Zibo：https://studio.tripo3d.ai/workspace/generate/13c299d9-3fd1-4d31-8f8a-b7610ae46246
  - 太空船：https://studio.tripo3d.ai/workspace/generate/d6d03b1d-9e8f-4036-bb34-846e014bd2a5

- 12/10 晚：三角色 H3.1（45）→ Smart Mesh Quad 10000（40）→ Auto Rig Humanoid／Mixamo（20）＝每個 105；
  太空船：Codex 單圖 `tripo/spaceship.png`（`cd scripts && python spaceship.py`）→ H3.1 單圖（45）→ Quad 10000（40），不綁骨。
  **Tripo 共用 400 點**（9,195 → 8,795），剛好在老師同意的約 400 內。
- 模型：`models/jay_rigged.glb`、`nina_rigged.glb`、`zibo_rigged.glb`（65 骨、每手 21 骨、高度都正規化成 0.98，Blender 裡再縮放：
  小孩約 1.45 m、Zibo 約 0.85 m）、`models/spaceship.glb`（寬約 1 m，要放大到約 3 m；玻璃罩是不透明灰，Blender 換玻璃材質）。
  檢查圖 `models/_tripo_check.jpg`：三人手張開、A-pose、手指自然、骨架位置正確。
- 踩坑：Chrome 匯出會留下 `<uuid>.tmp` 不改名（GLB 其實已完整，檔頭長度＝檔案大小即可用），直接從 Downloads 複製改名。
  Jay／Nina 用頂點數分辨（Jay 較多）。

## 下一步

1. Blender 場景（沿用二水小行星建築／二水問路 town.py）＋太空船 → 渲試拍 2 鏡的首尾幀 → Flow 試拍。

## 12/10 晚：Blender 試拍 S10／S17 開始＋結束畫面（Colab L4）

- G4 拿不到機器，老師同意改 L4（`GPU=L4 python -u scripts/colab_run.py <shots> <samples> <scale%>`；`CU=1` 加手部特寫檢查）。
- 成品：`renders/blender/s10a/s10b/s17a/s17b.png`；檢查總圖 `_review_S10_S17.jpg`。
- 修過的坑：
  - `set_frame()` 會把 scale 歸 1 → 平板變 1 m 大箱子；建好盒子先 `transform_apply(scale=True)`。
  - 平板放在左手掌上：先量掌心皮膚最高點（只看掌心 4.5 cm 內）再擺平板；左手手指平伸、拇指往下收（curl −30）。
  - 右手用兩骨 IK（`Rig.reach`），手腕在平板右緣外、食指懸在螢幕上 4 cm（準備滑）。
  - `TABLET penetrating verts` 穿透檢查：只剩左拇指根 4–5 個頂點擦邊。
  - Zibo 改站在長椅上、側臉看平板；S17 結束人群拉近到 y=2.4。
  - `colab exec` 偶爾卡住：`colab()` 抓 TimeoutExpired、ping 重試 4 次再開新機。
- Colab：今天 42.52 → 40.34，用 2.18 單位（超過原估 1 單位：多次重渲平板手部）；已關機。
- 下一步：老師看圖 → Flow 影格模式試拍 S17（動作）＋素材模式試拍 S10（對話），送前報點數。

## 12/10 深夜：老師退件「腿穿過椅子」→ 已修，Zibo 手穿椅背待明早重渲

- 老師回饋：S10 Jay 的小腿穿過長椅座板。
- 已修（A100 渲過、側面檢查圖 `renders/blender/s10a_side.png`、`s10b_side.png` 確認）：
  - `bench(seat_z, front_y, back_y)` 依身體決定座板：前緣＝膝蓋後 10 cm、椅背在屁股後 13 cm。
  - 座高＝`seat_bottom()` 量屁股最低皮膚點。
  - 新增 `inside_count()`：所有人物頂點對板凳每塊零件的穿透檢查，log 以 `BENCH` 開頭（colab_run 的輸出過濾已加 BENCH）。
  - 結果：Jay 0。
- 待做：Zibo 右手插進椅背（開始畫面 55 點、結束畫面 179 點）。
  - 已寫自動往前移（每步 2 cm、最多到前緣 +6 cm）。
  - 還沒渲：Colab A100／G4／L4 整晚都是 Service Unavailable。
  - 目前 `renders/blender/s10a.png`、`s10b.png` 是腿已修好、但 Zibo 手還穿椅背的版本。
- 老師決定：**明天早上再跑**。
  - 指令：`CU=1 PYTHONIOENCODING=utf-8 GPU=A100 python -u scripts/colab_run.py s10a,s10b 64 100`，A100 拿不到就改 G4、L4，最後才考慮 T4。
  - 確認 BENCH 兩人都是 0、TABLET 只剩拇指根擦邊，自己看圖後傳給老師，再提 Flow 試拍（送前報點數）。
- Colab 今天合計：42.52 → 38.72，共 3.80 單位；已關機、無 active assignment。
