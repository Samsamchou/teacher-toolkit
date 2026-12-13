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

## 2026-12-11 Muse4AI 試拍＋RunPod 重渲
- Blender 渲染改 RunPod（老師：不用 Colab）：`scripts/runpod_run.py s10a,s10b 64 100`（CU=1 出檢查圖）。4090 社群 $0.34/時，沒空機自動改 5090；runpodctl send 傳檔；跑完一定刪機器。當天 6 次共約 US$0.22。
- S10 重渲通過：BENCH jay 0／zibo 0、平板穿透 0（Zibo 半轉身、碰椅背自動抬手；Jay 手指上托、平板放在手指＋拇指根部最高點）。renders/blender/s10a、s10b（＋_cu／_cu2／_side）。
- Muse4AI（本機 app，API 127.0.0.1:47821，金鑰 MUSE4AI_KEY，免費方案）：`scripts/muse.py <shot> <prompt.txt> <ref.jpg>`。必須用 reference_ids；10 秒 720p 含聲音；會自己運鏡／跳鏡，提示詞寫「One continuous take, single unbroken wide shot…same lighting」S10 有照做。
- 選定：S17 = muse/s17/s17_selected.mp4（v3 剪掉 1.75–2.46 s 跳鏡，9.3 s）；S10 = muse/s10/s10_selected.mp4（v2 一鏡到底，Zibo 最後自己坐下）。
- 待辦：Flow 對照組（約 30–40 點，要老師同意）、Jay 台詞 Flow 配音疊到 S10、Muse vs Flow 並排、3B 決定全片是否改 Muse。

## 2026-12-11 上午：Flow 對照組完成（36 點）
- Flow 專案「HWG7 Review 2 Daily Talk」（flow.google.com/project/46b1a116-…）。Omni 1.2 Flash、影格模式（開始＋結束＝Blender 靜幀）、720p、6 秒、x1，每支 18 點，共 36 點。
- 成品：`flow/s17_flow_raw.mp4`、`flow/s10_flow_raw.mp4`（都 1280×720、有音軌）。
  - S10：影格模式也能開口，Jay 原生說出正確台詞（whisper：1.32–3.86 s「I surf the internet in my free time.」），一鏡到底、Zibo 沒說話。
  - S17：小朋友從後方跑進來拍照、只有歡呼聲、沒跳鏡；三人轉身幅度很小。
- 下載踩坑：Flow 的影片網址轉到 googlevideo，用 fetch／curl 抓會被擋（CORS／0 bytes）；改點「下載媒體 → 720p 原始大小」，檔案落在 Downloads 是 `.tmp` 名稱，複製改名成 mp4 即可。
- Muse S10 的 Jay 自己亂講「Hey! Look at this cool game I found!」（3.00–6.08 s）→ `compare/s10_muse_flowvoice.mp4`：把 Muse 原聲 2.85–6.25 s 靜音，疊 Flow 台詞（1.25–3.95 s、atempo 0.83、從 2.92 s 開始），whisper 驗證只剩正確台詞 3.02–5.88 s。
- 並排對照：`scripts/compare_muse_flow.py` → `compare/muse_vs_flow_s17_s10.mp4`（38.6 s；每鏡播兩遍，先 Muse 聲音再 Flow 聲音；Flow 6 秒後停在最後一格）。
- 待老師：看對照片決定 3B（全片改 Muse、續用 Flow、或混用）。
- **12/11 老師決定 3B＝混用**：有台詞的鏡頭用 Flow 影格模式（Blender 開始＋結束），沒台詞／大動作／人群用 Muse。逐鏡分配與費用見 `分鏡分配_v1.md`（S10 用 Flow 版、S17 用 Muse 版，都已拍好）。等老師確認分配表與點數後開始第一批 S03–S09。

## 2026-12-11 下午：RunPod 第一批靜幀＋Flow 第一批 S03–S09 完成（126 點）
- RunPod 改良（`scripts/runpod_run.py`）：
  - 上傳改用 exec 通道 base64 分塊、8 條平行（croc／runpodctl 中繼不穩，常卡在 28%／98%），20 MB 約 44–88 秒。
  - 下載也是平行 dd＋base64 分塊。
  - 機器 4 分鐘還沒就緒就刪掉換一台（最多 3 次）。
  - 一個 Blender 程序渲全部鏡（小鎮只建一次），每鏡約 55 秒；`JPG=1` 出 q95 JPEG。
  - 包檔只在有 s17／check 時才帶人群道具，包檔 20 MB。
- 穿透檢查門檻改 1.5 cm 深（3 mm 會把垂手誤判）；Zibo 不做軀幹檢查（蛋形身體，手臂根本來就在身體裡）。
  另外要看特寫：說話的人有沒有入鏡、臉有沒有背對鏡頭（S05 Zibo 被切、S07 Zibo 背對、S04 Nina 被 Jay 擋都是看圖才發現）。
- 靜幀：`renders/blender/s03a…s09b.jpg`，總表 `compare/batch1_S03-S09_frames.jpg`（老師看過才送 Flow）。
- Flow 第一批：提示詞 `flow/prompts_batch1.json`；每鏡影格模式、Omni 1.2 Flash、720p、6 秒、x1、18 點，一次一鏡，共 126 點。
  - `scripts/flow_collect.py <shot> [秒]`：把 Downloads 最新 .tmp 存成 `flow/<shot>_flow_raw.mp4`，報尺寸／長度／音軌，faster-whisper 聽台詞。
  - whisper 結果：S03「Hi, I'm Zebo」（Zibo 自創名、辨識拼錯，聽起來對）；S04–S09 台詞全對、只有說話的人開口。
  - 注意：S05 Zibo 湊近看 Jay 時約 1–2 秒背對鏡頭；S06 最後 2 秒有一聲「Hmm」，組片剪在 4 秒。
  - 預覽：`compare/batch1_S03-S09_flow_preview.mp4`（42 秒，標鏡號）。
- Flow 操作技巧：選開始／結束畫面用 evaluate_script 點「開始」→ 選項名稱結尾比對檔名 → 「新增至提示詞」；
  再用素材縮圖網址比對圖庫順序，確認沒選錯；送出前打開設定面板讀「生成內容會使用 18 點」。
- 點數：本片 Flow 已用 162／450（試拍 36＋第一批 126）；剩 S11–S16、S18–S20 共 9 鏡＝162 點，預計總計 324。
- RunPod 今天合計約 US$0.37，機器都已刪。
- 下一步：等老師看預覽 → 第二批 S11–S16（長椅，沿用 S10 設定）Blender 靜幀 → Flow。

## 2026-12-11 傍晚：S05 重拍＋第二批 S11–S16 首尾幀完成

- Flow：S05 重拍（Zibo 全程臉朝鏡頭）18 點通過 → 本片已用 **180／450 點**，預計總計 342。
- 第二批 Blender 首尾幀 S11a–S16b 完成（renders/blender/，總表 compare/batch2_S11-S16_frames.jpg；舊版存 renders/blender/b2_v1/）。
  跑了 3 次 RunPod：v1 檢查出問題、v2 膝上高度量錯（量到胸口）中途停機、v3 全部通過。第二批 RunPod 共約 US$0.28（餘額 3.48→3.20）。
- scene.py 第二批修正（都有 log 檢查）：
  - 長椅椅背依 Nina 背部／帽兜實際後緣擺（SEAT back reach），穿椅 0。
  - 書／筆記本改放膝上（lap_book：只量臀部以上 15 cm 內的大腿皮膚），雙手按書角離紙 2 mm（BOOK hand gap）。舉書（show_book）書在掌上方、露出手腕。
  - 鉛筆長度依筆尖落在紙面算（PENCIL tip-page）。
  - S11b Zibo 改左手指 Nina、面向鏡頭；S13a Zibo 面向鏡頭。
  - S15b Zibo 捏鼻子手太短 → 改往後仰搧風；Jay 手扶大腿會陷腿 → 改彎腰喘氣雙手垂下。
  - S16b Nina 搧風手移到下巴旁（不遮眼）；鏡頭拉遠、Jay 往後（帽子不切到）。
- runpod_run.py：上傳逾時多試 8 次並換連線；4090／5090 都租光時輪流等約 8 分鐘。
- scripts/frames_sheet.py：一鍵做首尾幀總表（Comic Relief 台詞＋msjhbd 標題）。
- 下一步：老師看總表 → 送 Flow 第二批 6 鏡（108 點，送前再確認）→ 第三批 S18–S20＋Muse S01/S02/S21 → 組裝。

## 2026-12-11 晚：老師問三個動作看不出來 → RDQ 規格卡 confirmed（開機後照做）

- 規格卡：`rdq/RDQ-spec-hwg7r2-three-actions-20261211.md`（1C 道具暗示＋想像畫面、2A Flow 影格、3A 浴簾洗澡、建議①–⑤全採納）。
- Flow 第二批**還沒送**（0 點），本片累計仍 180／450。12 張 s11a–s16b_720.jpg 已上傳到 Flow 專案；S11–S13 重渲後要重新上傳（檔名相同，選圖時認最新的那張）。
- 提示詞已寫：`flow/prompts_batch2.json`（長椅 6 鏡；S14 唸 seven o'clock、S16 唸 eight thirty）。
- 開機後順序：
  1. scene.py：藍色書封面貼程式字「ENGLISH ABC」（Comic Relief）→ 重渲 S11a–S13b。
  2. 新做 Blender 場景：Nina 房間書桌（I1 白天讀英文、I2 晚上寫功課）、浴室（I3 Jay 浴簾拉到下巴、浴帽、滿頭泡泡、牆上蓮蓬頭）。
  3. RunPod 一次渲完（約 US$0.3）→ 自己看特寫 → 總表給老師。
  4. 先報點數、試拍 I3（18 點）給老師看 → 通過再送長椅 S11–S16（108）＋I1、I2（36）→ 累計 342／450。
  5. 組裝：想像畫面剪 3–4 秒、淡入淡出、只有音效；I2 角落時鐘 7:00、I3 8:30（程式疊）。
- 目前沒有背景程式、RunPod 沒有機器在跑。全部未 commit（等老師說收工）。

## 2026-12-11 晚（開機後）：書封 ENGLISH ABC＋想像畫面 I1–I3 首尾幀完成

- scene.py：`label()`（Comic Relief 程式字，字型加進 colab_run.PROPS）；藍書封面 ENGLISH／ABC、內頁 ABC／abc；`surface_book()` 書桌／腿上共用。
- 新場景（遠離小鎮 x=150／175，有天花板）：`nina_room(night)` 椅子＋書桌依身體量測（CHAIR／DESK 穿透 0）；I1 白天書立在閱讀架、I2 晚上檯燈寫筆記本；
  I3 浴室：浴簾桿在下巴高度（外套 0 露出），Jay 正面；棒球帽（反戴、帽簷在後）以「傾斜平面以上的頭部面全部透明」藏起，浴帽依頭部截面做（帽緣貼頭、上方鼓 20%）。
- 踩坑：室內燈 W 數要比照戶外 sun 3.2（v1 300W 全白）；共面重疊方塊在 Cycles 變黑塊；浴帽 v2–v4 太大（用包住棒球帽／帽簷去擬合）→ v5 只用截面；
  透明面要「全部頂點」在線上才藏（any 會挖洞到眼睛上方）；RunPod exec 8 路上傳撞 429 → 4 路＋錯開重試。
- 總表 compare/batch2_S11-S16_I1-I3_frames.jpg 已傳老師。RunPod 今晚 US$3.20 → 2.49。Flow 仍 180/450，未送。
- 下一步：老師看總表 → Flow 試拍 I3（18 點，提示詞加滿頭泡泡、水聲、不說話）→ 通過後 S11–S16（108）＋I1、I2（36）。
- 12/11 20:52 Flow 試拍 I3（18 點，累計 198/450）：flow/i3_flow_raw.mp4（6.04 秒，水聲＋泡泡聲、無人聲；whisper 的 "Thanks for watching" 是幻聽）。
  泡沫在 2–5 秒長滿浴帽、閉眼笑、搖頭；結尾回到乾淨浴帽（貼合結束幀）。等老師看。
- 12/11 21:00–21:12 Flow 第二批 8 鏡（S11–S16、I1、I2，各 18 點＝144，累計 342/450）全部收進 flow/<鏡>_flow_raw.mp4。
  S11–S14a 首幀用含 ENGLISH ABC 書封的新圖（Flow 檔名 *_eng_720.jpg）。台詞 whisper 全對，**只有 S12 說成「She studies studies English」**（small／base／medium 三模型一致）→ 待老師決定重拍。
  預覽 compare/batch2_S11-S16_I1-I2_flow_preview.mp4、抽格表 compare/batch2_S11-S16_I1-I2_flow_sheet.jpg。
  Flow 選圖踩坑：素材清單只列最近 14 張，舊圖要用「搜尋素材資源」；搜尋到唯一一張會自動選取，再點一次會取消→「新增至提示詞」消失；點已放好的首尾幀縮圖會把它清掉。
  下載踩坑：720p 下載偶爾 1 分鐘後才落地（先 .tmp 後 .mp4），flow_collect 前先等 Downloads 出現新檔。腳本 work/flowjs/setup_<鏡>.js＋gen_dl.js。
- 12/11 21:2x S12 重拍（18 點，累計 360/450）：台詞正確（medium／base 一致），舊版留 flow/s12_flow_raw_take1.mp4。預覽已換新版。
  下一步：剪接（I1／I2／I3 3–4 秒＋淡入淡出、時鐘 7:00／8:30、卡拉 OK 字幕上移 56 px、配樂、S06 修 4 秒）；第三批 S18–S20（54 點→414/450）；Muse S01/S02/S21。
- 12/11 21:30–21:45 第三批改「接 S17 人群」（老師選）：S18 開始幀＝S17 Muse 最後一格（flow/s18a_s17end_720.jpg），只給開始幀。
  S18 ✅ 台詞「Excuse me! Excuse me!」（到 3.86 s），Jay 抱 Zibo 往右走；帽子變正戴、遠處多小路人。
  S19 用 S18 最後一格 → 兩次「為保護第三方內容供應商的利益」被擋（退點；換提示詞沒用＝是畫面）；改用 S18 4.0 s 那格（flow/s19a_s18at4_720.jpg，S18 剪到 4.0 s）才成功。
  S19 台詞對，但 Nina 變牛仔褲、只舉一手、機器人走掉。點數 396/450（S18、S19 各 18）。S20 未送，等老師。
  預覽 compare/batch3_S17-S19_preview.mp4、抽格 compare/batch3_S18-S19_sheet.jpg。gen_dl.js 已改：失敗卡片會回報 FAILED，不再誤抓舊影片。
- 12/11 21:50 S20（照 A：開始幀＝S17 最後一格，18 點，累計 414/450）：台詞「Say cheese!」「Cheese!」對、閃光有、Nina 紫褲對，
  **但 Zibo 1.5 s 起變成單眼綠怪（像大眼仔）**＋多一個淺藍背心男孩 → 等老師決定重拍。預覽 compare/batch3_S17-S20_preview.mp4、compare/batch3_S20_sheet.jpg。
- 12/11 22:0x S20 重拍（18 點，累計 432/450）：開始幀改 S18 2.2 s（Zibo 正臉，flow/s20a_s18at22_720.jpg）＋提示詞寫明 TWO big eyes → Zibo 全程正確、台詞對、閃光 4.04 s。舊版 flow/s20_flow_raw_take1.mp4（單眼怪，不用）。
  踩坑：Flow「上傳」選單項目與選幀視窗「上傳媒體」都會叫不出選檔視窗 → 用 JS 把 input[type=file] 顯示出來、加 aria-label，snapshot 拿 uid 直接 upload_file。
  第三批完成：S18（剪到 4.0 s）、S19、S20。Flow 剩 18 點。下一步：剪接全片；Muse S01/S02/S21。

## 12/11 全片剪接 v1（S01、S02、S21 尚缺）
- 程式：`scripts/assemble.py`（改自 SF3 R2）。剪接點都寫在檔內 SHOTS（S04 0–5.4、S06 0–4.0、S18 0–4.0、I1／I2 1.0–4.5、I3 1.5–5.0 等）；缺檔的鏡頭自動跳過，Muse 補好 S01／S02／S21 後重跑即可。
- `python scripts/assemble.py --words` 只重量台詞時間（work/word_times.json）：whisper 先加提示、再不加提示，取字數對得上的那次；第一個字常被拉到 0 秒，改用音量起點校正；S20「Cheese!」whisper 聽不到，手量 3.6–4.5 s。
- 時鐘：S06 6:30、S08 7:30、S14 7:00、S16 8:30 在說到時間詞時跳出；I2 7:00、I3 8:30 小時鐘。想像畫面加白色暈邊與白色淡入淡出。
- Review 快播：Let's Review! 卡＋11 句原片段（左上 Review 標籤）。片尾 `ending/config.json`（4 張名單卡＋A New Friend in Ershui）。
- 輸出 final/HWG7R2_{1080p,720p}_{sub,nosub}.mp4，2:32，−16.1 LUFS，配樂比語音低 18.3 dB。抽格表 compare/HWG7R2_v1_sheet.jpg；12/11 已傳 720p 字幕版給老師，等回饋。

## 2026-12-12：Muse 補拍 S01、S02、S21（Flow 沒用，仍 432／450）
- scene.py 新增 scene_s01／s02／s21（稻田、太空船飛行位置、夕陽、Zibo 坐艙罩內；`run_clear` 自動把跑步手臂張開）。RunPod 今天 3 次，首幀 renders/blender/s01a、s02a、s21a.jpg；機器都已刪除。
  檢查：手臂／前臂穿軀幹 0；手臂對頭仍報 S02 18 點、S21 30 點左右（數字不隨手臂張開而減少，畫面上手臂和頭分開，推測是肩頸交界的皮膚）。
- Muse 提示詞 muse/<鏡>/prompt.txt。S01：旁白在 5.85–9.2 秒、一次過；S02：一次過，6.5 秒後多出驚呼聲（剪掉）。
- S21 第一次：Zibo 在畫面上只有 30 px 寬 → Muse 把他換成細脖子大黑眼的灰外星人。第二次：太空船拉近、提示詞寫明蛋形圓臉＋Not a grey alien → Zibo 正確，但 Nina 多出髮箍、車站外觀變了。
  → 成品＝第二次 0–1.7 秒（裁掉小孩、放慢 80 %，Zibo 說 See you!）接第一次 3.1 秒起（Zibo 已看不見，小孩揮手、飛船飛遠）。
- `scripts/build_muse.py` 一鍵剪出 muse/<鏡>/<鏡>_selected.mp4；`scripts/whisper_words.py` 量任何片段的字時間＋音量。
- 踩坑：Muse 對太小的角色會自己換長相 → 首幀裡角色臉至少約 100 px 寬，送出後一定放大檢查臉。

## 2026-12-12：全片 v2（2:43）已傳老師，等回饋
- 輸出 final/HWG7R2_{1080p,720p}_{sub,nosub}.mp4，−16.0 LUFS、峰值 −1.5、配樂低 17.8 dB；v1 留在 final/v1/。
- 5 位檢查員分段看＋1 位覆核，找到並用剪接修好：S06 開頭 Zibo 三隻手（改 1.4–4.25 s）、S07 結尾多一隻手（剪到 4.17 s）、S06 時鐘蓋住 Nina 的臉（`clock_at`）、
  9 句第一個字太早變色（`ONSET` 手量起點）、S20 開頭像倒帶（從 1.75 s 起）、S16 放大 1.15 倍遮跳接（`zoom`）、S17 歡呼聲降 4 dB 並延續到 S18（`db`、`tail`）、
  S21 艙罩消失前切開、Review 最後一句避開閃光（`rev_end`）、片尾 AI 說明改兩行。
- 剪接修不掉、留著的：S18／S20 的 Zibo 沒有腮紅和銀靴、S20 金髮女孩換成背心裙子和 Jay 換鞋、S03 太空船艙罩和 S02 不同、I3 浴簾上方露出一點外套領子、
  S17 人群有 What's that?／Hey! Over here!／Hi! 沒上字幕。
- 踩坑：剪切點剛好落在某一格時，ffmpeg -ss 四捨五入會少一格 → 一律提早 10 ms。背景指令後面接 echo 會把失敗藏起來，要保留原本的結束碼。
- 全部未 commit（等老師說收工）。

## 2026-12-12：S10 加想像畫面 I4（Jay 上網看海豚）→ 全片 v3
- 規格卡 rdq/RDQ-spec-hwg7r2-i4-surf-internet-20261212.md（confirmed）；靜止畫面老師已通過。
- `scene.py` 新增 `laptop`／`mouse_hand`／`jay_room`／`scene_i4`（i4a、i4b、i4c 三個角度，用 i4b）。穿透檢查：椅子、桌子、筆電 0，手在滑鼠外面；SCREEN 行印出螢幕四角像素。
- `scripts/i4_base.py` 修 Jay 臉頰灰白塊（Tripo 貼圖本來就有，側臉近景才明顯）→ renders/blender/i4b_fix.jpg；螢幕留白給 Muse。
- `scripts/i4_screen.py` 畫網頁（搜尋列 dolphins＋Codex 生的 4 張海豚圖 i4/img/）；`scripts/build_i4.py` 取 Muse take 1 的 2.10–5.68 秒，疊「往下捲→點影片→放大播放」＋滾輪、點按聲。
- 踩坑：Muse 這次鏡頭真的不動（提示詞寫 Locked-off static camera on a tripod＋The laptop does not move at all），所以螢幕可以用固定四角直接貼，不用追蹤。
- 踩坑：RunPod 遇到慢主機，Blender 15 分鐘還沒裝好 → `runpod_run.py` 改成 6 分鐘就放棄，重跑會換一台。今天 I4 的 RunPod 共約 US$0.2；Flow 0 點（仍 432／450）。
- 全片 v3 輸出 final/（2:46.75，−16.0 LUFS、峰值 −1.4、配樂低 17.7 dB）；I4 在 50.8–54.4 秒。v2 留在 final/v2/。跟 v2 逐格比對：除了 I4 的 86 格，其他畫面都沒變。12/12 已傳 720p 字幕版給老師，等回饋；未 commit。

## 2026-12-12：S09 走路方向重拍 → 全片 v4
- 老師指出 v3 的 44–46 秒三個人「倒退走」。原因：`scene_s09` 的角度寫成 −90（面向畫面左邊），人物卻往右移。規格卡 rdq/RDQ-spec-hwg7r2-s09-walk-direction-20261212.md（confirmed）；靜止畫面老師已通過。
- `scene.py` 重寫 `scene_s09`（Jay－Zibo－Nina 往右走，停在公園入口，Zibo 轉身問 Jay；開始與結束用同一台固定鏡頭），新增 `dir_check`：身體和腳尖跟移動方向夾角太大就停止、不渲染（log `DIR`）。舊圖在 renders/blender/old_s09/。
- Muse 拍 6 次（免費），用 take 4（muse/s09/prompt_v3.txt，只給開始幀）。take 1 畫風被改成寫實草地＋紫髮、take 2 鏡頭自己拉近、take 3 只走一步、take 5 Jay 走過頭換位置、take 6 停太久。
- `scripts/build_s09.py`（需要 opencv）取 0.70–7.65 秒：走路 1 倍、停下轉身 1.4 倍、問句 1 倍；Nina 停下後髮尾偏綠 → 跟空背景比對後只把頭髮調回灰黑；腳步聲加大。成品 muse/s09/s09_selected.mp4（6.46 秒）。台詞是 Muse 原聲，音高跟 Zibo 其他鏡頭在同一範圍。
- S08 剪到 4.0 秒（Jay 往左跑的部分只留一小段）；`ONSET` S09 改 3.72。
- 全片 v4 在 final/（2:48.4），v3 留在 final/v3/。Flow 0 點（仍 432／450），RunPod 約 US$0.03–0.05。未 commit。

## ✅ 2026-12-12 老師定案：全片 v4
- 定案檔 `final/HWG7R2_{1080p,720p}_{sub,nosub}.mp4`（2:48.4）。完整流程文件：`../B5_DailyTalk_3D短片_製作流程.md`（總覽 B5 已連結）。
- 下一部：HWG5 Review 2 Daily Talk，共用 Jay、Nina、Zibo 和場景；Excuse me／Calm down／Say cheese 是否重複到時再定。v4 的程式與文件 12/12 收工時已 commit。

## 2026-12-13：字幕條重壓版
- 配合 HWG5 R2 v2，字幕版改成「畫面縮到 84%＋下方 170 px 字幕條」：`scripts/band_resub.py` 用 `final/HWG7R2_1080p_nosub.mp4`＋v4 字幕檔（改寫成 `work/assemble/subs_band.ass`）重壓 1080p／720p 字幕版。無字幕版不變。
- 原本 v4 字幕版移到 `final/v4/`。老師 12/13 隨 HWG5 v2 一起看過。未 commit。
