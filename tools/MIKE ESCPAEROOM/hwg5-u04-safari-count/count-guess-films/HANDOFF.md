# 猜數量影片（How many ___ are there?）交接

規格卡：`../rdq/RDQ-spec-count-guess-films-20261216.md`（12/16 老師確認）。HWG5 U04，Safari Count 同款毛氈桌上微縮 3D。

## 三支片（第 1–3 支）
| 片 | 動物 | 數量 | 場景 | 模型 |
|---|---|---|---|---|
| zebras_7 | zebras | 7 | 非洲大草原 | kenya_zebra_walk |
| horses_6 | horses | 6 | 非洲大草原 | australia_przewalski_walk＋japan_whitehorse_walk 交錯 |
| tigers_5 | tigers | 5 | 亞洲長草地 | india_tiger_walk |

21 秒一鏡到底：0–7 秒模糊＋上方問句 → 7–12 秒倒數 5→1＋There ___ ___ ___. → 12 秒 0.6 秒內變清楚＋答案句＋旁白念一次（12.5 秒）→ 到 21 秒。

## 資料夾
- `src/run_gait.py`：奔跑步態。gallop 給斑馬和馬（沿用 11/30 驗收的斑馬跑法）；bound 給老虎，是貓科的旋轉跑法，背會一彎一伸。MODELS 記錄每個模型的腿骨、朝向（馬的模型轉了 29°）、脖子和尾巴。`clean_weights()` 會清掉 Tripo 綁錯的權重：老虎左邊鬍鬚有 18% 綁在左前腳的腳趾骨上。
- `src/gait_preview.py`：在本機（不開 Blender）用 numpy 蒙皮，產出 8 格側面檢查圖、GIF，並量步幅 → `qa/gait_<model>.png/.gif`。
- `src/cg_scene.py`：Blender 場景。長版草原或草地；鏡頭跟著獸群跑；印出 DESK VIS（畫面裡有幾隻）；輸出 `timing.json`（每隻動物的步態週期、相位、跑道、螢幕 x），給配音效用。
- `src/runpod_cg.py`：RunPod 渲染，共用 HWG7 Review 2 的 `runpod_run.py` 工具。`POD=` 沿用機器；`KEEP=1` 渲完不刪（預設一定刪）。
- `src/sfx_bank.py`：把 CC0 錄音切成單一蹄聲、踩草聲、低吼 → `sfx/bank/`。
- `src/cg_voice.py`：答案旁白，edge-tts Jenny −12%，跟網站同一個聲音 → `audio/`。
- `src/compose.py`：合成 1080p＋720p。模糊、毛玻璃、問句、倒數、答案字卡、每隻動物各一層聲音、旁白時把蹄聲壓低、−16 LUFS。參數 `--blur`、`--glass`；`--sheet` 只出檢查圖；`--only-audio` 只做聲音。
- `sfx/來源與授權.md`：音效全是 CC0（BigSoundBank、Wikimedia Commons）。
- 不入庫：`renders/`、`out/`、`qa/`、`sfx/raw`、`sfx/bank`、`audio/`、`work/`。

## 一支片的做法
```
python count-guess-films/src/runpod_cg.py zebras:range:0:286:16:50 zebras:range:286:504:32:100
python count-guess-films/src/compose.py zebras --blur 26 --glass 70
```
模糊強度：老師 12/16 通過的斑馬試片用 `--blur 26 --glass 70`，三支都用這個。
模糊的段落（0–11.9 秒）用 50% 解析度、16 spp 就夠；清楚的段落用 100%、32 spp（32 和 64 spp 肉眼看不出差別）。

## 踩坑
- Tripo 模型的朝向不一定是 −x。馬的網格轉了 29°，要用網格主軸（PCA）量出來，再寫進 MODELS 的 yaw。
- Tripo 自動綁骨會把臉部的頂點綁到腳趾骨，跑起來鬍鬚會被腳拉下去。用 clean_weights 處理：腿骨只能帶動離那條腿 0.16（模型單位）以內的頂點。
- 前後腳的步幅（stride）要一樣，不然著地的腳會滑。用 gait_preview 量，馬的後腿比斑馬長，後腿 top 要乘 0.8。
- 只靠模糊數不清不了「分開跑的獸群」：分得夠開讓清楚時好數，模糊時也還是一團一團的。
- 長距離跟拍不能用固定位置的檯燈，要用 SUN 光；草地要做深，不然山丘後面會露出書桌。
- 1080p 32 spp 一格約 20 秒（4090）。

## 進度
- 12/16：規格確認；老虎跑法老師說可以；音效來源整理好。
- 12/16：✅ 斑馬試片 v1 通過（out/zebras_7.mp4＋_720，−16.2 LUFS；RunPod 56 分鐘約 US$0.32）。
- 12/16：馬、老虎檢查格 OK（6/6、5/5 全程在畫面裡）。
- 12/16 11:20：馬、老虎整支完成並傳給老師（out/horses_6、tigers_5＋_720；−16.2／−16.4 LUFS；RunPod 99 分鐘約 US$0.57，機器已刪）。等老師看三支是否定案。
- RunPod 這個案子合計約 US$1.0。
- 踩坑寫進 `tools/動畫共用踩坑規則.md` 第 32 類。

## 第 4–7 支（12/16 老師說「繼續」）
- 獅子 8（japan_lion_walk2）、狒狒 9（kenya_baboon_walk，當「猴子」）、大象 5（singapore_elephant_walk）都有現成骨架。步態已寫進 run_gait.py：獅子、狒狒用 BOUND_B（老虎跑法，但後腳抬起後更快收；腳趾在著地期保持平放）；大象用 AMBLE（大象不會飛奔，用側對步快走，任何時候至少兩隻腳著地）。側面檢查圖 qa/gait_*.png/.gif 12/16 已傳給老師，等老師看。
- 新坑：狒狒尾巴尖的骨頭（被錯取名為 1_Left_Limb_0/1）綁到了前手，尾巴一動就把手拉出尖刺。用 MODELS 的 clean 清掉；大象左後腿骨架只到腳踝，所以兩隻後腳都用腳踝骨當腳，apply() 改成照每隻腳的靜止高度放地面。
- 無尾熊 australia_koala_a／b 沒有骨架，要先問老師要不要用 Tripo Auto Rig（約 20 點）。

## 第 7 支無尾熊（12/16 下午）
- 舊 koala_a／b 是直立爬樹姿勢，不能四腳走 → Codex 從 koala_a_ref 生純側面四腳走路圖 `tabletop/refs/koala_walk_ref.png`（0 點）→ Chrome Tripo：H3.1 Image to Model 45 點（199 萬面，Auto Rig 拒絕「Polygon Limit」）→ Retopology 三角面 5 萬、**Smart Mesh 關掉＝5 點**（開著 55 點）→ Rig Other 20 點 ＝ 70 點（餘額 8,395，帳本已記）→ `tabletop/models/australia_koala_walk.glb`。
- 這次匯出的節點是 `matrix`（不是 TRS），網格節點轉 90 度：gait_preview 的 Lm 已支援 matrix，權重清理改用 rest pose 蒙皮後的座標（PW），不然會把整條腿的權重刪掉、腿縮成一點。
- 步態 WALK（側向序列走 HL、FL、HR、FR，ST 0.62，無騰空）；參考圖是走到一半的姿勢，四腿不對稱 → MODELS 新增 `bias`（每腿 top／mid 加角度，用 scratchpad 搜尋讓著地腳掌高度平）；amp F top 0.7、H top 1.0（前後步幅都約 0.23）；STRIDE 0.37；腳趾分支骨加進 clean（不然拉尖刺）。
- 場景 land="bush"：紅土、白樹幹尤加利 gum()（高 0.095–0.115，canopy 才入鏡）。h 0.045、v 0.035，4 隻。
- 聲音：老師說腳步太大聲 → compose `QUIET={"koalas": -16}`：旁白用標準混音的增益（和其他支一樣大聲），只有腳步再小 16 dB；整支 −23.0 LUFS（旁白 −12.7、腳步 −32.1）。✅ 老師 12/16「可以」。
- compose 另加：線性 loudnorm 被峰值卡住時先 alimiter（只在需要時啟用）。
- RunPod：無尾熊檢查格＋重拍 2 格＋全片 共約 US$0.37，機器已刪。

## 12/16 傍晚：重渲獅子／猴子／大象、完整版、猴子聲音（老師要關機，交接）
- 14:25 那次三支一起渲（一台機器 168 分鐘、US$1.30）**全部遺失**：下載時網路斷線 → `下載大小不符` → 程式照預設刪機器，渲好的格子跟著不見。
  已修 runpod_cg.py：下載失敗重試 6 次（每次隔 30 秒）；**已開始渲染**但沒下載成功的機器會保留（印出 `KEPT`，用 `POD=<id>` 重跑再刪）；機器開不起來就照常刪。上傳包改成每次一個檔（`work/cg_bundle_<片名>.zip`），三台可以平行跑。
  監看 log 改成依檔案時間排序（之前照字母排，大象排最前面，看起來像卡在猴子）。
- 15:2x 三台平行重渲：猴子 ✅ 完成（42 分鐘），合成 out/monkeys_9＋_720（−16.2 LUFS，9／9 全程在畫面裡）已傳給老師。獅子、大象見下方「狀態」。大象前兩台機器 4 分鐘都開不起來，第三台 15:40 才開始。
- **完整版**（RDQ 規格卡 `rdq/RDQ-spec-count-guess-compilation-20261216.md`，confirmed）：程式 `src/compile_full.py` 已寫好、卡片試排過（qa/full_cards_test.jpg）。
  順序 斑馬7→無尾熊4→獅子8→老虎5→猴子9→大象5→馬6；片頭 3 秒、每題前 Round N 2 秒、答案總表 6 秒（縮圖取 renders/<片>/r286*/f0400.png）、片尾 3 秒；卡片無聲、各支音量不重新正規化；輸出 out/count_animals_full.mp4、_720、_chapters.txt。
  七支都在 out/ 之後跑：`python count-guess-films/src/compile_full.py`（在 hwg5-u04-safari-count 目錄下）。缺片時它會拿斑馬頂替並印 MISSING，只能當測試。
- **猴子聲音重做**（老師覺得不像 9 隻猴子在跑）：RDQ 規格卡 `rdq/RDQ-spec-monkeys-sound-20261216.md`（confirmed，老師說**下次開機時照這份開始**）。
  重點：只重做聲音、不重渲；腳步改真實手掌拍乾沙土 CC0 錄音；2～3 聲狒狒咕嚕／吠叫＋一兩聲好認猴叫（只用 CC0）；11.5 秒後不放叫聲；−16 LUFS；先做 10 秒 A／B 試聽給老師選。
  做完猴子新版之後才合成完整版（完整版要用新版猴子）。
- **狀態（16:28）**：獅子 ✅ 完成並傳給老師（out/lions_8＋_720，−16.0 LUFS，8／8 全程在畫面裡；RunPod 68.5 分鐘）。猴子 ✅（見上）。
  大象：機器 8vc8s2pui2h2ei，16:30 左右渲完、16:36 左右下載完（log `work_elephants_full2.log`）。
  如果老師先關機、大象沒下載回來：機器上設了**自我刪除保險**（渲完後 45 分鐘自動 `runpodctl remove pod`，最多多花約 US$0.30），下次開機先 `list-pods` 確認沒有殘留機器，
  再重渲大象：`python count-guess-films/src/runpod_cg.py elephants:range:0:286:16:50 elephants:range:286:504:32:100`（約 40 分鐘），
  然後 `cp renders/elephants/r0_286_s16_50/timing.json renders/elephants/timing.json`、`compose.py elephants --blur 26 --glass 70`。
  如果 renders/elephants/r286_504_s32_100 已有 110 格，直接 compose 即可。
- RunPod 餘額 約 US$7.8（12/16 傍晚，含遺失那次 US$1.30）。
- 全部未 commit（收工時才 commit；mp4、renders、qa、sfx 不入庫）。

## 12/16 晚（重開機後）：大象救回、猴子聲音 B 版、完整版完成
- 大象機器 8vc8s2pui2h2ei 還在（自我刪除保險還沒到時間）→ 停掉保險、下載 254 格、刪機器（list-pods 空）。注意：`pkill -f 'run.done'` 會殺掉自己的 exec（指令字串裡也有 run.done），只 pkill `sleep 2700` 就好。
  out/elephants_5＋_720 −16.0 LUFS，5／5 在畫面裡，已傳。RunPod 餘額 US$7.53。
- 猴子聲音（RDQ 規格卡 monkeys-sound）：compose.py 新增 `palms()`（Fantozzi CC0 沙地／石地單步，剪短、調高 1.2–1.35 倍）、`CALL_SETS` A／B、`--calls`。
  A＝大猩猩咕嚕調高（狒狒咕嚕）＋吼聲剪短調高（吠叫）；B＝第 2 聲換 OpenGameArt CC0 monkey-2。叫聲 RMS −15 dBFS（比腳步大 4～5 dB），全部在 11.5 秒前結束。
  試聽 out/monkeys_sound_preview_A／B.mp4。✅ 老師選 **B**（預設已改 B）。正式 out/monkeys_9＋_720 −16.0 LUFS、旁白 −12.8。來源表已更新。
- ✅ 完整版 out/count_animals_full.mp4（173.0 秒，1080p 56 MB）、_720（24 MB）、_chapters.txt 完成並傳給老師；每題音量和單支差 ≤0.1 LU、卡片頁無聲、Round 1～7 與總表都對（qa/full_check.jpg）。等老師定案。
- 未 commit（收工時 commit：src/*.py、HANDOFF、rdq、sfx/來源與授權.md；mp4／renders／qa／sfx/raw 不入庫）。

## 12/16 晚：前後腳相碰修正（規格卡 rdq/RDQ-spec-leg-clash-fix-20261216.md，已確認）
- 做法：腳整隻繞身體前後軸「外張」（後腳往外、前腳略往內），讓收腿時後腳從前腳旁邊經過（真實奔跑也是這樣，馬的 forging 就是前後腳相碰）。
  `run_gait.py` 每個模型加 `splay`：斑馬 H10、馬 H6、老虎 H20/F−6、獅子 H22/F−2、狒狒 H18/F−6；`apply()` 多一個繞 fwd_a 的旋轉；
  `clean_weights()` 有 splay 時每個頂點只留一隻腳的權重。大象、無尾熊不動。
- 檢查：src/leg_clash.py（GIF：src/legfix_gif_frames.py＋legfix_gif_make.py）（每個週期 48 個瞬間，前後、交叉、左右腳最近距離＜身長 0.8% 算碰；腳對軀幹＜0.4%）。五種全部 0／48。
- 預覽程式兩個舊錯已修：靜止網格也套上外張（後爪權重被清光、出現尖角）；馬 yaw 29° 時骨頭和網格不同座標系（之前馬「量不到」的原因）。
- 慢動作比較圖 qa/legfix_<model>.gif（修正前／後、側面＋斜上方）已傳老師，等 OK 再到 RunPod 重渲 zebras、horses、tigers、lions、monkeys（約 1 小時、約 US$2），再 compose（--blur 26 --glass 70）＋compile_full.py。
- 12/16 晚老師說「可以，開始渲」→ 五台 RunPod 平行重渲完成（每支 144＋110 張）；馬、老虎、猴子三台撞到 RunPod 每分鐘 429 上限而監看中斷，用新寫的 `src/runpod_fetch.py <片>=<pod>` 接手下載、確認張數後刪機器。`runpod_cg.py` 監看改成遇 429 等待重試。機器全刪，費用約 US$2.00（餘額 7.52→5.52）。舊畫格在 `renders/_old_1216/`。
- 五支重新合成（猴子 B 版聲音）：都 21.000 秒、−16.0～−16.1 LUFS，抽格數量都對。完整版重組 173.0 秒，各回合 −16.0～−16.2（無尾熊 −22.9 照老師要求）。已傳老師，等定案；未 commit。
- ✅ 12/16 晚老師：「可以定案」——七支單支影片＋完整版 count_animals_full（2:53）定案。未 commit（收工時再 commit 程式與文件；影音、renders 不入庫）。
