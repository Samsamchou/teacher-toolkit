# HWG5 U04 There is／There are 文法教學動畫 交接

- 規格：`../../rdq/RDQ-spec-hwg5-u04-there-is-are-grammar-film-20261202.md`（confirmed 12/02）。
- 老師參考圖：`../../There are there is grammar/`（4 張手寫流程）。
- 引擎沿用 `../kenya-film/`（貼片對嘴 face_proj、compose）與 `../tabletop/src/`（Colab 渲染、animals.py）。

## 12/03 第一步
- 文字稿：`script.json`（台詞資料）、`文字稿_v1.html`；Google 文件 https://docs.google.com/document/d/1EgjuKXrVUlVxBEyKR_ocolALUj6gxijdckZMx88vdk0/edit
  - 聲音：Ken＝Christopher +50Hz −12%；同學＝Guy +40Hz −12%（和 Ken 分開）；講解＝Jenny −12%。
  - 開場／結尾句、「同學沒接到球」劇情、③ 講解句是我加的，等老師看。
- 毛氈 Ken T-pose 參考圖：`refs/tpose_ken.png`（Codex，-i 小行星 Ken 平面圖＋肯亞片 tpose_boy 毛氈風；提示詞 `refs/p_ken_tpose.txt`）；比較圖 `refs/ken_tpose_sheet.jpg`（原 Ken｜毛氈 Ken｜同學 traveler_boy）。生圖工作夾 `C:\Users\User\safari-grammar-work\gen\`。
- 圖片、模型不入庫（.gitignore 已加 grammar-film 的 png／jpg／glb）。

## 12/03 老師：「文字稿與 Ken 參考圖可以，建模型」（同意 Tripo 75 點）
- 尚未開始：用量上限到了，Tripo 還沒動、沒扣點。
- 做法（照 Alone／Amani）：Chrome 開 Tripo Studio → Image to Model 上傳 `refs/tpose_ken.png`，**H3.1**（55 點，下拉選，預設是 H3.5 60 點）、HD、30000 面、4K PBR、Private → 開 `workspace/rigging/<task id>` 按 Auto Rig（Humanoid、Mixamo，20 點）→ 匯出 GLB（按鈕用 find 找，不用座標）→ 存 `models/ken_felt.glb`，用面數對頁面 → `../kenya-film/rig_check.py` 查 65 骨、十指張開 → 記 `hwg7-u04-world-routines/tabletop/tripo-ledger.json`（上次記錄餘額 15,555，Alone 之後另有帳本，開工先看頁面餘額）。

## 12/03 ✅ 毛氈 Ken 模型完成
- `models/ken_felt.glb`（13.2 MB，不入庫）：Tripo H3.1 55＋Auto Rig Humanoid Mixamo 20＝75 點，餘額 10,515 → **10,440**（帳本 tripo-ledger.json 已記）。任務 4a6802b8-49a2-45c9-a78b-d095f1aee1ee；匯出 GLB 4k 貼圖、0 點。
- 檢查：29,414 面（和頁面一致）、skins=1、54 骨（比 Amani 少 11 根末端骨 *4／HeadTop_End，沒有權重，不影響）；雙手五指都有權重、手指張開、手臂幾乎水平（−3°）。骨架截圖 `refs/ken_felt_rig_check.png`。
- ⚠️ 模型朝向和 Amani 不同：size xyz＝[0.322, 0.98, 0.874]（手臂沿 z），擺進場景時要先轉 90°，用 `Char._aim` 前先確認正面方向。
- 工具：`src/grab_glb.py`、`src/check_glb.py`（複製自 Alone）。踩坑：第一次 Export 後 Chrome 分頁變 0×0、檔案沒下載 → 開新分頁重開 rigging 網址再 Export 一次才下載（0 點）。

## 12/03 老師同意無尾熊段試片（Colab 報 1.5–2.5 單位，全片 4–6）
- 配音（全片 23 句，0 元）：`make_voice.py`、`make_words.py`（複製肯亞片，V 嘴形字典換成本片單字）→ `audio/*.mp3`、`lines.json`、`words.json`、`cues.json`。
- Ken 嘴形：`face_proj.py` 加 `FACE_ROT=+x`（Ken 的 GLB 正面朝 +x）；`FACE_ROT=+x python face_proj.py front models/ken_felt.glb kenpx` → Codex（`C:\Users\User\safari-grammar-work\gen\p_ken_mouths.txt`，一次出四張）→ back（嘴 508 580 82 52；眼 404/612 469 58 50 分兩次）→ flat（嘴＋雙眼）→ `mouths/ken_{half,open,oh,blink,normal}.jpg`（貼圖 4096）。檢查圖 `mouths/kenpx/check.jpg`（`N=kenpx P=ken python proj_check.py`）。
- Ken 骨架：右手在 glTF +z。場景裡把模型在 root 內轉 −90°（`gf_film.py` person()），他的右手就在 −X、正面 −Y，和引擎習慣一致。
- 場景：`../tabletop/src/gf_film.py`（K1＝S2 無尾熊 5.5 秒；K2＝給文法板用的無尾熊靜態）；`colab_run.py` 加 `gf_` 分支（只傳無尾熊、Ken、traveler_boy、嘴形；同學嘴形用肯亞片 boy_* 改名 friend_*）。
- 無尾熊縮成 KA 0.045（AU1 是 0.064，旁邊沒人；真實無尾熊約小孩一半高）。

## 下一步
1. 檢查圖（Ken 抬頭方向、指的手不擋臉、無尾熊 2＋3 都在畫面內、沒穿樹）→ 給老師看 → 正式渲染 K1 全片＋K2。
2. are 文法動畫合成（本機，0 Colab）。

## 12/03 無尾熊段試片 v1 交老師
- `out/pilot_koala_{sub,listen}[_720].mp4`（19.4 秒）：K1 5.5 秒＋S5 are 文法板（數 1–5、5 > 1 = 複數、圈 -s、There ___ five koalas.、紅弧箭頭、are 掉進空格）。合成 `compose_pilot.py`（無尾熊數字位置 `koala_pos.json`，文法板在右邊 1120–1880，每行量寬置中）。
- Colab 共約 0.95 單位（light 檢查 3 批 0.26＋final 0.69）。渲染在 `tabletop/qa/1203-141249`。
- 檢查踩坑：① Ken 不用轉 90°（Blender 匯入後本來就朝 −Y；第一批側身）；② 樹太遠→無尾熊太小，改到 y −0.06/−0.04、KA 0.045；③ 最後鏡頭切到腳。
- 待老師看：Ken 抬頭幅度很小（目前主要轉頭＋指）；聽力版保留文法板、只拿掉字幕。
- 12/03 老師：文法板「5 > 1 = 複數」改成兩行「5 > 1」「複數 > 1」→ v1.1 已重新合成（0 Colab）。之後 S6 lion 的板子也照這個格式（單數 = 1 要不要改成「1 = 單數」等形式，先問老師）。

## 12/03 老師「可以，做全片」→ 全片 v1
- 配音補 S9_1「Your turn!」、S10_1–5 QUIZ 答句（script.json 已加；make_words V 字典加 your/turn）。
- 場景（`../tabletop/src/gf_film.py`）：O1 開場 7.0、B1 傳球 6.0、K1 無尾熊 5.5、L1 獅子 5.5、E1 結尾 4.5；靜態 K2（無尾熊）、L2（獅子）給文法板。
  - B1：Ken **左手（遠側）投球**、跨右腳（右手投時出手瞬間手＋球擋臉，12/03 檢查抓到）；同學雙手 V 字往兩側舉沒接到；球弧高 0.060；鏡頭固定不跟球（跟球會把 Ken 切出去）。
  - E1：同學掌心朝上托球——post hook 量掌心法線，朝下就把 RightHand 轉 180°（traveler_boy 的 twist 方向猜不準，用量的）。
  - 每格自動檢查「手在臉前」（DESK FACE），final 批 0 筆。
- 合成 `compose_film.py`（`--check --anyw` 先出排版檢查圖；影格直接 pipe 給 ffmpeg，不存暫存圖）→ `out/there_is_are_grammar_{sub,listen}[_720].mp4`、`out/timeline.json`。
  QUIZ 畫格用 Safari 已發布那版的 run：JP2 1125-160153、IN2 1125-212912、KE2 1125-192927、JV2 1127-194242（不帶原配音）。
- Colab 今天合計約 4.0 單位（試片 0.95＋全片 3.06），在報價 4–6 內。

## 12/03 晚 全片 v1 已交老師（720p 字幕版＋聽力版），老師暫停關機、半小時後回來
- 狀態：等老師驗收全片 v1；Colab 已確認沒有執行中的機器（`colab ls` 無 session）。
- 已告訴老師：B1 投球手被身體擋住，只重渲 B1 約 0.8 單位；is 板寫法「1」「單數 = 1」「one lion」可改。
- 定案後要做：同步 Google 文件文字稿（補 Your turn!、QUIZ 答句、左手投球）；文件裡待老師決定——同學名字、我加的開場／結尾句。
- 全部未 commit（收工時逐檔加入；圖片、影音、模型、npz 不入庫）。

## 12/03 晚 老師退 B1：「The ball is over there. 可是看不到球」→ RDQ 規格卡 confirmed
- 規格卡 `../../rdq/RDQ-spec-hwg5-u04-grammar-film-b1-ball-20261203.md`（1A 2A 3B＋建議①–④）。
- 原因：v1 球滾到 x 0.30，鏡頭只拍 x −0.58～−0.27 → 球一過同學就出畫面；S4／S9 底圖是 B1 最後一格，也看不到球。
- B1 v2（`gf_film.py`）：投球方向 TH 125°（往右後方＝畫面深處）；Ken 身體 110°（稍朝後）、**右手（近側）過肩投**、跨左腳，手往後拉到頭的後方（畫面左邊）不擋頭；同學站在投球線上 0.13、面向 Ken，舉手 V 字沒接到，球（弧高 0.065）飛過頭頂落在 0.22，滾到 0.40 停在新加的樹叢 `bush_landmark` 前；同學經鏡頭那側轉 180° 看球；Ken 轉到 98° 用右手指球。路徑上的草叢 tuft 會刪掉（球不穿草）。鏡頭 36mm (−0.44,−0.55,0.15)→(−0.415,−0.06,0.03)，Ken 約占畫面高 33%。B1 改 7.0 秒、台詞 2.9 秒。
- 新檢查：`DESK BALL out of the picture at ...`（要 never）、`DESK BALLXY x y r`（球最後畫面座標，合成用）。
- 合成 `compose_film.py`：`ball_xy()` 讀同一批 B1.log 的 BALLXY；`ball_ring()` 黃圈＋左上小箭頭（B1 3.3 秒後、S4、S9）；`sharp_spot()` S4 模糊底圖裡球那塊保持清楚；球在 y 330–560 時 S4 大句子移到 y 270。
- 備份：`C:\Users\User\safari-grammar-work\gf_film_v1_backup.py`、`compose_film_v1_backup.py`。
- light 檢查 `qa/1203-173707`（10 格）：投球姿勢 OK、球 never 出畫面、停在樹叢前（BALLXY 0.794 0.455）；但同學舉手時靠鏡頭的左手在臉旁（DESK FACE 6 筆）→ 左手改往外＋稍往後、舉手時身體朝鏡頭打開 15° → `qa/1203-174142` 0 筆。兩批合計約 0.0 單位。
- 合成檢查（`--check --anyw`）：黃圈＋箭頭在 B1／S4／S9 都對準球；S4 大句子自動移到 y 270。圈放大到 r+34、箭頭 150 px（後排看得到）。
- final `qa/1203-175833`（B1 85 格，0.91 單位）：DESK FACE 0 筆、BALL never 出畫面。合成踩坑：黃圈 pop 頭幾格 R 太小 → 內圈座標倒過來 ValueError → R < 14 不畫。
- **全片 v1.1（3:02.2，−16.1 LUFS）12/03 18:05 交老師**，四個檔同名覆蓋 v1。今天 Colab 合計約 4.9 單位（試片 0.95＋全片 3.06＋B1 v2 0.91）。等老師驗收。

## ✅ 12/03 老師：「可以，定案」→ 全片 v1.1 定案
- 正式版：`out/there_is_are_grammar_{sub,listen}[_720].mp4`（3:02.2，−16 LUFS）。
- 文字稿已同步定案版：`文字稿_v1.html`、`script.json`（S1 右手投、球到遠方樹叢前＋黃圈；S5 板兩行「5 > 1」「複數 > 1」；S9 老師說 Your turn!）、Google 文件同步改。
- 仍待老師決定（不影響定案）：同學要不要取名字、我加的開場／結尾句。
- 全部未 commit（收工時逐檔加入；圖片、影音、模型、npz 不入庫）。
