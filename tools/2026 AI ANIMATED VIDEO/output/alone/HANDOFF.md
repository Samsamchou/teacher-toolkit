# 〈Alone〉課堂 3D 歌曲動畫交接

- RDQ（confirmed）：`rdq/RDQ-spec-alone-mv-20261128.md` — 畫風 E＋C（Three.js 3D 夜色＋發光連線）、五種「分開」、Tripo 有表情人物（先報價）、呈現方式同〈Birds〉V04、先交試片。
- 流程：skill `mv-to-2d-animation`；引擎沿用 `output/birds/3d/`（字幕、圖卡、跳字要整理成共用引擎）。
- 原始資料：`資料/Alan Walker - Alone/`（MV 1080p 25 fps 2:43、歌詞 Word 檔）。

## 2026-11-28 已完成
- 歌詞 32 句 `sources/lyrics.txt`、Word 檔中譯 `sources/lyrics-zh.json`。
- Whisper 兩次 `data/asr-*.json`（`src/asr.py`）；句首表 `src/timing.py` → `data/lines.json`；逐句抽原 MV 畫面 `frames/contact-1.jpg`、`contact-2.jpg`。
- 逐句分析表 `planning/01-逐句分析表.md`（`src/build_table.py` 產生，同時出 .html）＋ Google 文件
  https://docs.google.com/document/d/1yB1lfVffI9Fnee6YhUg8NhKpEB5o8uzMzS4yMn3a8t8/edit（v2；舊版檔名已標「舊版」）
- 越南時差已查：越南 UTC+7、台灣 UTC+8，越南慢 1 小時（第 16 句的兩個時鐘）。

## 等老師確認（分析表最後一節）
1. ✅ 11/28 老師確認：Kai（生病）、Angela（搬家）、Mandy（回越南）、Luke（轉學）；五個情境配法照分析表。
2. 五個情境配到哪幾句（情境 4、5 各只有約 20 秒）。
3. 中文句意用我改寫的短句還是 Word 檔翻譯。
4. 副歌 2 圖卡：縮小重播或不出。
5. 試片範圍：0:00–0:44（s01＋s02）或只到副歌前半。

## 下一步
老師確認分析表 → 角色定裝圖（Codex）→ 查 Tripo 餘額並報價（預估 15–18 個模型、約 825–990 點）→ 老師同意才生成 → 試片。

## 注意
- 時間標 est 的句子（第 2、3、4、10、12、16、18、23、30、32 句）是推估，做試片時聽校。
- 版權：原曲音訊、歌詞、抽格、分析表都不入庫（本資料夾 `.gitignore`）；不用 Alan Walker 商標與帽兜蒙面造型。

## 11/28 下午：定裝圖＋試片 7 個 Tripo 模型
- 名字定案：Kai、Angela、Mandy、Luke（分析表 v2：https://docs.google.com/document/d/1yB1lfVffI9Fnee6YhUg8NhKpEB5o8uzMzS4yMn3a8t8/edit）。
- 定裝圖 `characters/`：kai.png、angela.png（v2，拿 Kai 當參考圖重生；v1 太小另存）、classmates.png、adults.png。`src/gen_chars.py`。
- 姿勢圖 7 張 `characters/poses/`（`src/gen_poses.py`、`characters/poses.txt`），總表 `characters/poses-7.jpg`。
- Tripo：單價變成 **60 點**（黑五價，Ultra Mesh 開；關掉 45）。老師同意 420 點。7 個生成＋匯出，餘額 1,390 → **970**。帳本 `models/tripo-ledger.json`。
- GLB `models/K1–K3、A1–A2、M1、L1.glb`，面數都和 Tripo 頁面一致（`src/check_glb.py`）；抓檔 `src/grab_glb.py`（補上 .tmp 被改名時重試）。
- 排排站 `characters/models-lineup.png`（Three.js：`src/lineup.html`＋`src/shot.py`，本機不開 Blender）。
- 待處理：K1 躺姿模型身體是斜的（頭比腳高約 25°），放進場景要整個轉平或靠在枕頭上；坐姿 K2／K3 的縮放要照頭的大小對齊站姿（目前 0.78 m 偏小）。
- 下一步：老師看模型 → 試片 s01＋s02（0:00–0:44）：Kai 房間、教室、手機訊息、第一條連線、alone 圖卡；引擎從 `output/birds/3d/` 複製。

## 11/28 傍晚：試片 v1（0:00–0:46.5，等老師回饋）
- 成片 `3d/renders/Alone-3D-pilot-v1.mp4`（1080p，441 MB，crf 17）＋`-720p.mp4`（65 MB）；總表 `3d/renders/qa/pilot-v1-sheet.jpg`。
- 3D 專案 `3d/`：引擎從 Birds 複製（`engine/world.js、player.html、render.py、cards.js`）；Alone 專用 `engine/cards-alone.js`（A01–A09 程式圖卡）、`scenes/sets.js`（Kai 房間、教室、夜晚小鎮、發光連線網 lightNet、alignModel）、`scenes/s01.js`（0–22.8）、`scenes/s02.js`（22.8–46.5）。
- 資料：`src/gen_song.py` → `engine/song-data.js`；`src/meaning.py` → `engine/cards-data.js`（#9、#10 是小卡）。
- 渲染：`cd 3d/engine && python -I render.py player.html --query scene=s01 --fps 24`（每段約 10 分鐘，可兩段同時跑）；抽格 `--stills 1,2,3`；合併用 concat＋原曲（不用 -shortest）。
- 句首時間 11/28 重校：#1 4.0、#4 20.5、#5 22.8、#10 36.7（`src/timing.py`）。
- 踩坑：① Box3.setFromObject 預設外框偏大，轉過的躺姿模型會浮起來 → 用 `setFromObject(obj, true)`；② 手機補光太強臉會全白 → PointLight 0.4；③ Bash heredoc 裡有單引號的 JS 會壞 → 用 Write 寫檔；④ 分割畫面＝先渲染左半存到 2D canvas，`S.under` 畫在字幕底下，右半用 `setViewOffset(-480)`。
- 還沒做／待老師決定：字幕字型在渲染時有檢查載入（Comic Relief 沒載到會報錯）；我沒辦法聽聲音，歌詞對時只靠語音辨識；1080p 檔很大（暗場顆粒），全片時考慮 crf 20。

## 11/28 傍晚：試片 v2（老師看 v1 後退 4 點，全部修掉）
- 老師的 4 點：① 門口那一鏡看不到 Kai 的家 ② 第 12 句要有 Kai 穿上學服的站姿模型 ③ Mandy、Luke 背後的窗太亮 ④ Kai 的下半身插進棉被。
- ④ 棉被：`sets.js` 的盒子棉被改成 `room.drape(key, 模型, 上緣z)`——用模型頂點量高度場，布披在腿上面 1.5 公分、上緣有淺色反摺；每個姿勢算一次並快取。上緣 z：K1 −.93、K2／K3 −1.24（`Z0`）。s02 用 `lay(姿勢)` 一起換姿勢和棉被。
- ③ 亮窗：`house()` 的窗戶加四格窗框貼圖（`winTex`）；s02 `glow(房子, 亮度)`，#8a 把 Mandy 家的窗降到 .22（每格開頭還原 1.4）。
- ① 門口鏡頭（#11a，38.56–40.0）：鏡頭改到房子側前方，畫面左邊是 Kai 家（亮著的窗、門、門階），三個同學面向窗戶揮手，三條線連到窗裡 Kai 的藍色光點。Kai 家加了門（`doorG` 可開）、門階、室內暖光板 `hall`。
- ② K4（上學服、背書包、揮手、張開手）：姿勢圖 `characters/poses/K4.png`（v1 鞋側有像勾勾的紋路，重生成素面鞋；v1 留著）；Tripo 60 點（H3.5 Preview，設定同前 7 個），餘額 970 → **910**；`models/K4.glb` 28,184 面和頁面一致。
- 第 12 句重排：41.1–42.5 月曆打勾 → 42.5–44.3 天亮，門打開，Kai（K4）站在門階上揮手，三個同學在門外（背對鏡頭）→ 44.3–46.5 天亮空拍 6 顆光點。連線時間表 `GROW` 跟著往後移。
- 成片 `3d/renders/Alone-3D-pilot-v2.mp4`＋`-720p.mp4`；總表 `3d/renders/qa/pilot-v2-sheet.jpg`。
- 共用踩坑規則第 2 類補一條（布類用高度場披上去，不用盒子）。
- 注意：pose-plan.md 原本的 K4 是「擊掌」，現在的 K4 是「背書包揮手」；全片要擊掌再另外報價。全片還要約 14 個模型（× 60 ＝ 840 點，餘額 910）。
- 踩坑：新棉被第一次渲染時有幾格出現黑色方塊（s01 約 4.1–4.6 秒、s02 3 格）→ 布的邊角頂點塌成一條線，法線是 0，光照算出 NaN，光暈把它擴成方塊 → 邊角改成稍微外張、法線為 0 的補成朝上。出片前跑 `python -I 3d/engine/blackcheck.py <影片>`（片頭淡入的前 10 格是正常的），兩段重渲後 0 格。
- v2 成片 46.5 秒：1080p 438 MB、720p 64 MB（超過 30 MB，手機看不到）。等老師回饋。

## 11/28 晚上：全片 15 個模型（老師同意 900 點）
- 老師看試片 v2 後同意報價，並加 Kai 擊掌（K7）。姿勢圖 15 張 `characters/poses/`（K5–K7、A3–A6、M2–M3、L2、C1–C2、T1、G1、MO1），總表 `characters/poses-15a.jpg`、`poses-15b.jpg`；描述在 `characters/poses.txt`。Mandy 的睡衣（淡黃小白花）是我設計的，老師看過同意。
- Tripo：15 × 60 ＝ 900 點，餘額 910 → **10**。設定同前（HD Model、Ultra Mesh、4K PBR、30000 面、Private、H3.5 Preview）。帳本 `models/tripo-ledger.json`（含每個 task id）。
- GLB 15 個都在 `models/`，面數逐個和頁面核對一致。排排站 `characters/models-lineup-2a.png`（Kai、Angela）、`-2b.png`（其他）；`src/lineup.html` 可用 `?m=名字:身高:軸` 指定。
- 做法：上傳 → Generate → 按垃圾桶清掉圖 → 再上傳下一張，可以連續排隊（同時 3–4 個在跑）。匯出：開 `workspace/generate/<task id>` 等 30 秒 → Esc 關廣告 → Export → Export。
- 踩坑：① 一次只能有一個 `grab_glb.py` 在等；上一個還沒抓到就開下一個，會兩個都抓到同一個檔（L2 抓成 C1）→ 抓完一定用 `check_glb.py` 對面數。② Chrome 視窗高度中途會變（下載列出現），按鈕座標要從最新截圖取。③ heredoc 內容太長會壞 → 長文字用 Write 寫到檔案再 append。
- 現在共 23 個模型（K1–K7、A1–A6、M1–M3、L1–L2、C1–C2、T1、G1、MO1）。下一步：全片 s03–s08（0:46.5–2:43）。M2 是躺姿（像 K1 一樣要用 `alignModel` 量主軸轉平）；K6／A6 是單腳跑姿。

## 11/28 晚上：全片 v1（2:43，等老師回饋）
- 成片 `3d/renders/Alone-3D-full-v1.mp4`（1080p，1.24 GB，crf 17）＋`-720p.mp4`（123 MB，手機看不到）；總表 `3d/renders/qa/full-v1-sheet-a.jpg`（0:46–1:43）、`-b.jpg`（1:44–2:43）；前 46 秒同試片 v2。
- 場景邊界（全曲秒）：s01 0–22.8｜s02 22.8–46.5｜s03 46.5–68.5｜s04 68.5–94.5｜s05 94.5–116.5｜s06 116.5–136.0｜s07 136.0–155.5｜s08 155.5–163.25。合併 `3d/renders/concat-full.txt`，共 3,918 格。
- s03–s08 由 5 個子代理照 `3d/scenes/BRIEF-fullfilm.md` 寫（每段自己抽格檢查），我看總表後渲染；各段的檢查圖 `3d/renders/qa/sNN-check-*.jpg`。
- 圖卡：第 15–18 句新增 A10–A13（`cards-alone.js`）；副歌 2 第 19、20、23、24 句重播小卡（`src/meaning.py`）。
- 黑塊檢查六段都是 0 格（s08 最後 8 格是淡出）。
- **拍子是 97 BPM（一拍 0.6186 秒）**：s03、s06 兩個子代理各自用 librosa 量到；s04、s05 的閃爍用 0.5 秒估，沒對拍。
- 還沒做：聽力版（nosub，全部要重渲一次，約 1 小時）；和分析表不同的地方見給老師的回報（第 14 句只有一人比 YA、校門口只有 7 人、新同學是換衣服顏色的分身、外婆沒有摸頭、Kai 沒有追車、重逢沒有擁抱）。
- s04 子代理提醒：投影到畫面座標前要先 `cam.updateMatrixWorld()`；s02 的訊息泡泡（26.8 秒第一格）可能有同樣問題，沒改。


## 2026-11-28 全片 v1 回饋 → v2 人物改骨架
- 老師：人物只是擺姿勢、表情不自然、動作僵硬（最重要）。原因：23 個模型是無骨架的固定姿勢雕像。
- RDQ 已確認：`rdq/RDQ-spec-alone-rigged-characters-20261128.md`（11 套 T-pose 骨架模型＋Mixamo 動作＋表情貼片＋對嘴原曲；先做 0:46–1:08 三人試片；KIE 補 3–5 個情緒鏡頭；小問題與聽力版等人物定案後）。
- 老師已儲值 Tripo；每批仍要先報實際點數。
- 進度：T-pose 定裝圖 KT／LT／MT（`characters/poses/`，prompt 在 `characters/poses.txt` 最後三行）生成中 → 給老師看 → Tripo 模型＋Auto Rig。
- 11/28 晚：T-pose 定裝圖老師通過 → 老師同意 240 點 → `models/KT.glb`、`LT.glb`、`MT.glb`（Tripo HD Model 60＋Auto Rig 20，Mixamo 骨架 65 根含手指，skins=1，無動畫；面數 29,764／29,202／27,534 與頁面一致）。餘額 1,010 → 770，匯出 0 點。帳在 `models/tripo-ledger.json` 的 `batch_rigged_20261128`。排排站 `characters/models-lineup-rig1.png`。
- Tripo 骨架流程：開模型 → 左側 Rig → Humanoid＋Mixamo → Auto Rig（約 1–2 分鐘，可同時排多個）→ Export（GLB、2k、Export Skeleton 開）。
- 下一步：Mixamo 動作檔（要老師的 Adobe 帳號登入 mixamo.com，下載前先問）→ Three.js 播放測試 → 每個動作檢查圖 → 表情貼片 → 試片 0:46–1:08。
- 11/28 晚：Mixamo 動作（老師帳號登入，X Bot、FBX Binary、With Skin、30 fps；走路勾 In Place）4 個在 `models/anim/`：idle（Breathing Idle）、wave（Waving）、walk（Walking）、jump（Joyful Jump）。Mixamo 沒有擊掌動作 → 用 `rig.js` 的 `aim()` 疊在站姿上。
- `3d/engine/rig.js`：`loadAnim(fbx)`＋`loadRigged(glb, 身高)`→`bake(名, src, {extra})`→`play(名, t, {loop, mix})`。動作用「世界空間旋轉差」轉套（Tripo 骨頭靜止方向和 Mixamo 不同，不能直接套 track）；FBX 裡有兩個 clip，要挑 tracks×duration 最大的（挑錯會整段 T-pose）。
- Q 版頭大手短：Mixamo 揮手的手會蓋住臉 → bake 時 `extra: {RightArm: 繞 Y 轉 −50°}`，手就在臉旁邊。之後每個手靠近頭的動作都要查。
- 測試：`src/rigtest.html`（手擺姿勢看蒙皮）、`src/animtest.html?m=KT&a=idle,wave`（每個動作抽 6 格）、`3d/scenes/rigdemo.js`（12 秒三人動作測試，`3d/renders/rigdemo-v1-720p.mp4`）。
- 下一步：等老師看動作測試 → 表情貼片（眨眼、換表情、張嘴）→ 0:46–1:08 試片。
- 11/28 晚：表情貼片完成（老師看過動作測試後說「可以，做表情」）。流程：
  1. `src/facecap.html?m=KT`＋`src/shot.py` → `characters/faces/<代號>-base.png`（頭部正面、正交、不打光）＋`-base.json`（頭部方框，綁定姿勢座標）。
  2. `src/gen_faces.py` → Codex 以底圖改 5 個表情（blink／happy／sad／singA／singO）；這次 15 張都沒有位移（對齊結果 scale 1.0、dx dy 0）。
  3. `src/face_patches.py` → 對齊、調色、羽化，只切眼睛（含眉毛）和嘴巴兩塊：`characters/faces/patch/<代號>-<表情>-eyes|mouth.png`；檢查圖 `patch/all-sheet.jpg`。
  4. `rig.js` 的 `ch.loadFace(dir, 代號)` → `ch.face.set(眼, 嘴)`；`ch.blinkAt(t, seed)` 每 3–5 秒眨一次。貼片用蒙皮前的座標正面投影（shader），頭怎麼轉都跟著。
- 踩坑：眼球表面法線很斜又是亮面，門檻用 `vBindNz > .05` 會透出原本的眼睛；改成只排除背面，並把貼片區的 roughness 拉到 .85、法線貼圖壓平，閉眼才乾淨。Python heredoc 裡寫 `\n` 進 JS 字串會變成真的換行 → 用 `chr(92)+'n'`，寫完 `node --check`。
- 測試：`src/facetest.html?m=KT`、`3d/scenes/facedemo.js` → `3d/renders/facedemo-v1-720p.mp4`。
- 下一步：等老師看表情 → 擊掌（程式疊手臂）→ 對嘴（原曲逐字時間 → singA／singO／base）→ 0:46–1:08 試片。
- 11/28 深夜：骨架版試片 `3d/scenes/s03r.js`（由 `src/mk_s03r.py` 從 s03.js 產生；s03.js 沒動）。Kai、Luke、Mandy 是骨架人物，Angela、C1、C2、老師仍是固定姿勢（還沒有骨架模型）。
  - 校門口：Kai 用 walk 動作走到定位（移動速度＝`walkSpeed()` 量出來的步幅速度，腳不滑）→ 0.35 秒淡接 wave＋大笑。
  - 擊掌：不再用跳的。`rig.js` 的 `armIK()`＋`orientHand()`＋`palmPos()`：兩人面對面偏向鏡頭（±0.6 弧度），裡側的手伸到同一點、掌心對掌心、手指朝上；`slap()` 先用完整 IK 修三次找手腕位置，再重放動作照 k 過渡。兩人站太遠（0.96 m）手構不到會差 20 公分 → 0.70 m；接觸點太靠近臉會擋臉 → 往鏡頭方向移 0.33 m。
  - 對嘴：`mouthAt(SONG.cues, st, [50.5, 60.3])`，每個字前 55% 張嘴（know／alone 等用圓嘴）；第 13 句 Kai 唱，第 14 句三人一起唱；唱完 64.55 起三人 jump 一次。
  - 抽格檢查 `3d/renders/qa/s03r-check-b.jpg`、擊掌特寫 `s03r-hf-zoom.jpg`。
  - 成品：`3d/renders/Alone-3D-rig-pilot-v1.mp4`（1080p，22 秒，含原曲）＋`-720p.mp4`（9.4 MB）；總表 `qa/rig-pilot-v1-sheet.jpg`；blackcheck 528 格 0 格壞。**已交老師，等回饋。**
  - 之後：老師通過 → 報價其餘 8 套（約 640 點，餘額 770）→ 全片各段改骨架版 → KIE 情緒鏡頭 → 小問題 → 聽力版。

## 2026-11-28 收工
- 老師 11/28 晚：「這支試片可以」（骨架版 0:46–1:08）。明天繼續。
- 下一步：其餘 8 套 T-pose 定裝圖（Kai 睡衣、Angela、Mandy 睡衣、C1、C2、老師、外婆、媽媽）→ 給老師看 → Tripo 報實際點數（估 640，餘額 770）→ 同意才生 → 新動作（坐、躺、跑、擁抱、摸頭）→ 全片逐段改骨架版。
- `.gitignore` 加了 `characters/faces/`、`planning/01-逐句分析表.html`。含歌詞註解的檔：`3d/scenes/s01.js`、`s02.js`、`s04.js`、`s05.js`、`rdq/RDQ-spec-alone-mv-20261128.md`。**整個 alone 資料夾還沒 commit**，等老師確認入庫範圍。
- 本機沒有還在跑的渲染或背景工作；Chrome 的 Tripo、Mixamo 分頁都已關。

## 2026-11-29
- 其餘 8 套 T-pose 定裝圖（`characters/poses-tpose-8.jpg`）老師通過 → 老師同意 640 點 → `models/KPT、AT、MPT、C1T、C2T、TT、MOT、GT.glb`（Kai 睡衣、Angela、Mandy 睡衣、紫衣女同學、紅衣男同學、老師、媽媽、外婆），面數都和頁面一致、skins=1。餘額 770 → 130。帳在 ledger 的 `batch_rigged_20261129`。**11 套骨架模型到齊。**
- Tripo 快速做法：生完後直接開 `workspace/rigging/<task id>` → Auto Rig；匯出也開同一個網址。頁面要等約 28 秒才載完；按鈕用 find 找（ref_108 → 對話框 ref_333），不要用座標（Chrome 下載列出現後視窗高度會變）。
- 骨架測試圖 `3d/renders/qa/rigtest-8a.jpg`、`-8b.jpg`：8 套手放下、揮手、擊掌、走路都正常；坐下時 Angela 牛仔裙和紫衣女同學百褶裙會被腿撐開（坐的鏡頭要另外處理或避開）。
- 進行中：8 套的正面臉底圖已截（`characters/faces/*-base.png`），表情圖用 `gen_faces.py` 分兩批生（先 KPT AT MPT C1T，再 C2T TT MOT GT）→ `face_patches.py`。
- 11/29：8 套表情貼片完成（40 張，`characters/faces/patch/all-sheet-2a.jpg`、`-2b.jpg`；3D 檢查 `3d/renders/qa/facetest-8a.jpg`、`-8b.jpg`）。**新角色臉在底圖裡的位置各不相同，`face_patches.py` 的 `BOX_BY` 要每個角色量**（自動用差異找框試過，被頭髮、衣領帶偏，不準）；KT／LT／MT 仍用固定框。
- 11/29：Mixamo 新動作 `models/anim/`：sit（Sitting Idle，坐椅子）、lie（Laying Sleeping，仰躺）、run（Running，In Place）、sad（Sad Idle）、cheer（Cheering）。Chrome 下載常停在 `*.tmp` 不改名 → `src/grab_fbx.py <名>` 看檔頭 `Kaydara FBX Binary` 抓最新的。Mixamo **沒有擁抱、摸頭、坐著難過** → 用 IK／貼片表情／KIE。
- 動作修正（`animtest.html` 已示範，正式場景照用）：cheer 兩臂各往外 35 度（左臂 Euler Y +35°、右臂 −35°）手才不擋臉；sad 單用頭太低看不到臉 → `play('idle', t, {mix:{name:'sad', w:.5}})`。測試圖 `3d/renders/qa/animtest-new.jpg`、`animtest-AT2.jpg`。
- 骨架動作總表：idle、wave、walk、jump、sit、lie、run、sad、cheer（9 個），11 套角色共用。
- 11/29：共用工具加進 `3d/engine/rig.js`：`loadCast(scene, 代號, 動作)`、`CAST_H`、`ANIM_FIX`（wave、cheer 外張）、`playSad`、`posedProxy`（骨架人物蓋被）、`skinnedWorld`。**踩坑：`getVertexPosition` 後不能再乘 `matrixWorld`**（bindMatrixInverse 要到算繪才更新，會多算一次縮放位移）→ 乘目前 bindMatrixInverse 的反矩陣。躺床蓋被範例 `3d/scenes/_rigcheck.js`。
- 11/29：全片骨架版說明 `3d/scenes/BRIEF-rig.md`；5 個子代理平行改 s01r＋s02r、s04r、s05r、s06r、s07r（s03r 已有；s08 沒有人物不用改）。等回報 → 主程式看各段總表 → 統一渲染 → 組全片 v2。
- 11/29：s05r 回報並由主程式看過總表 `3d/renders/qa/s05r-check-final.jpg`，可用。114.1 那格發白是地圖→校門口的白色轉場（約 0.4 秒），故意的。和分析表不同：#26 抱在一起 → 擊掌＋跳；合照 7 人；「阿嬤家」那格改 Kai（全片只有一位外婆）。**待統一：s05r 用 librosa 量到拍點 50.704＋n×0.6186，s03r 用 50.5**，全部回來後重量一次全片統一。
- 11/29：s06r 回報並由主程式看過總表 `3d/renders/qa/s06r-check-final.jpg`，可用。簽名卡有人握筆寫（armIK）、Luke 坐矮椅（椅面照 sit 量）、新同學是 C1T／C2T／AT 換色（髮型臉一樣，可能被認出）、空拍降飽和偏暖。弱點：Kai 寫到名字尾巴手臂幾乎打直；Luke 手上紙條看到背面。
- 11/29：s04r 回報並由主程式看過總表 `3d/renders/qa/s04r-check-final-a.jpg`、`-b.jpg`，可用（85.1 附近發白是夜→白天的淡入淡出約 0.7 秒）。補回：外婆遞牛奶＋摸頭、跳繩真的甩真的跳、Mandy 睡不著翻手機、閃光減弱、Day 5 教室調亮。改動：換鏡 88.6→88.85、91.0→91.33（對拍點，拍點從 50.5 起算）；牛奶那鏡 Mandy 改坐床邊（sit 是椅子坐姿）。弱點：Mixamo 手指不會彎，握杯、握行李箱只有掌心接觸。
- 11/29：s01r、s02r 回報並由主程式看過總表 `3d/renders/qa/s01r-check-b.jpg`、`s02r-check-c.jpg`，可用。Kai 坐床上＝lie＋脊椎 aim（sit 是椅子坐姿，用在床上小腿會插進床墊）；被子坐姿只量腿。弱點：坐起來後膝蓋處被子隆起擋到相框下緣；20.5–20.7 躺著舉相框；Angela 坐課桌椅腳懸空 6 公分（桌子擋板擋住）；#11 改成 Angela 對窗舉卡片（沒有按門鈴）。
- 11/29：s07r 回報並由主程式看過總表 `3d/renders/qa/s07r-check-final.jpg`，可用；主程式另把平板螢幕壓暗（#b8b8b8）、房間兩鏡光暈 threshold .95，Angela 胸口不再一團白（`qa/s07r-tablet-fix.jpg`）。補回：Kai 追貨車、Angela 坐紙箱→拿平板→站起來、視訊格子是骨架角色、月台跑向對方擁抱（錯開 0.24 m、臉頰相鄰）。
- **11/29 全片拍點統一**：librosa 大鼓量出 **50.675＋n×0.6186**（46–156 秒五段都一致）。s03r／s04r 原本 50.5（早 0.17 秒）→ 只改光點閃爍用的 `PULSE0`，換鏡頭和擊掌仍照 50.5 的格子；s05r 50.704→50.675；s06r 116.55 剛好錯半拍 → 116.865；s08 原本 sin 每 0.5 秒 → 改照拍點。
- 全片 v2 渲染：`3d/renders/render_v2.sh`（8 段無聲渲染＋blackcheck → concat → 配原曲 apad → 720p）；`bash render_v2.sh nosub` 出聽力版。
- **11/29 全片 v2 完成**：`3d/renders/Alone-3D-full-v2.mp4`（1080p，1.23 GB，163.25 秒）、`-720p.mp4`（86 MB，超過 30 MB，只能桌面版看）；總表 `qa/full-v2-sheet-1.jpg`、`-2.jpg`。8 段渲染只花約 16 分鐘。blackcheck 除片頭淡入、片尾淡出外 0 格。render_v2.sh 第一次跑在 s08 黑格檢查後停住（片尾淡出），已加 `|| true`。**已交老師，等回饋**；聽力版未做（`bash render_v2.sh nosub`）。

## 2026-11-29 全片 v2 老師回饋 → v3
- 老師：(1) 人物肢體接觸時手穿進別人身體，不合常理，要一一檢視；(2) 搬家不會坐貨車，應該是家人轎車在前、搬家貨車在後。RDQ `rdq/RDQ-spec-alone-v3-contact-car-20261129.md`（老師說「先這樣，直接開始」＝1A 程式調、2A 駕駛不露臉、3A Kai 追轎車＋建議全採納）。
- 穿透檢查：`rig.js` 加 `window.__RIG` 名冊＋`contactReport()`（同 Scene、這格有 play 的骨架角色兩兩比，A 的頂點在 B 最近頂點法線以下多深）；`src/contact_scan.py <scene> [起] [止] [fps] [門檻]` → `3d/renders/qa/contact/*.txt`、`contact-<scene>.json`。**踩坑：`Object.assign(self, { get face() {} })` 會把當下的 null 複製過去，getter 要用 defineProperty。**
- s07r 搬家改車隊：`makeCar()`（淺藍方塊休旅車，右後窗搖下、其他深色玻璃）、轎車 carX 在前、貨車 truckX 在後晚 0.25 秒起步；貨車副駕窗改深色玻璃、駕駛艙燈關掉；Angela 坐右後座（sit＋armIK 右手在窗邊揮＋轉頭看 Kai）。改前備份 `3d/scenes/s07r-v2.js.bak`。檢查圖 `3d/renders/qa/s07r-car-a.jpg`。
- **11/29 全片 v3 完成**：`3d/renders/Alone-3D-full-v3.mp4`（1.23 GB）、`-720p.mp4`（87 MB）；接觸放大圖 `qa/v3-contact-sheet.jpg`。重渲 s03r、s04r、s05r、s07r（其餘沿用 v2 的段落）。
- 穿透修正（contact_scan 每秒 6–12 格量）：s03r 擊掌掌心各退 2.2 cm＋伸手途中多隔 8 cm（0 處）；s04r 外婆退 26 cm、摸頭手放頭頂靠外婆側、抬高 3.5 cm、手指翹 0.7（剩遞杯兩手 2 cm）；s05r 擊掌同上、一起跳時各往外 14 cm、外婆搭肩放高（剩 1.5 cm）；s06r 0 處；s07r **擁抱改面對面雙手掌心相貼一起跳、搭背改牽手**（Q 版手短，抱背一定穿身體），合照間隔 0.75 m，兩人站 0.72 m、鏡頭拉遠、那鏡不對嘴（0.44 m 時側面看像要親到）。
- contact_scan 踩坑：t1 超過片長會一直重掃最後一格；多個同時跑時 b.close()／shutdown 會卡 → 印完 flush 再 os._exit；法線判斷離表面遠會誤判 → 加三方向射線奇偶確認。
- **已交老師，等回饋**；聽力版未做（`render_v2.sh` 改 concat 成 v3 段落再加 nosub）。
- **11/29 聽力版 v3 完成**（老師說「直接做聽力版」）：`3d/renders/Alone-3D-full-v3-listening.mp4`（1.35 GB）、`-720p.mp4`（93 MB）；總表 `qa/v3-listening-sheet.jpg`。player.html 的 nosub 會同時拿掉字幕、跳字、**詞義圖卡**（沿用〈Birds〉V04，本片規格卡寫「呈現同 Birds V04」），但共用規則寫「聽力版只拿掉卡拉 OK 字幕」→ 已問老師要不要把圖卡加回去（要的話改 player.html 第 76 行讓 nosub 仍畫 drawCards，再 `bash 3d/renders/render_v2.sh nosub`，約 20 分鐘）。
- 11/29：老師決定**聽力版維持不放詞義圖卡**（同〈Birds〉V04）。聽力版 v3 即定稿候選，等老師看完字幕版／聽力版 v3 回饋。
