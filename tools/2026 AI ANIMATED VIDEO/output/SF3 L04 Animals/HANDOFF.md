# SF3 L04 Animals：雙手動物剪影秀（交接）

- 規格卡：`rdq/RDQ-spec-hand-shadow-animals-20261207.md`（2026-12-07 confirmed）
- **v2 規格卡**：`rdq/RDQ-spec-hand-shadow-animals-v2-20261208.md`（2026-12-08 confirmed，段落結構取代 v1）
- 參考片：`資料/hand shadow/剪輯/`（Hand Shadow FUN 的 B／D／R、The Dad Lab 的 turtle、frog）。只當參考，畫面與商標不進成品。
- 8 種動物：dog、cat、rabbit、bird、frog、pig、fish、turtle；每支單獨 MP4＋1 支合輯。

## 目前進度

- ❌ dog v1（12/07，Codex 靜態圖＋程式轉部件）老師 12/08 退件：要真手**連續慢動作**、剪影同步（皮影戲感）。
- ✅ **dog v2 定案（2026-12-08）**：`renders/dog/dog_hand_shadow_v2_1080p.mp4`／`_720p.mp4`（67.2 秒、2017 格、−16.5 LUFS、峰值 −1.0 dB）。KIE 285 點（Kling 4.0 Keyframe 10 秒 720p，1 次成功）。
- ✅ 12/08 老師選手勢：**cat B**（一手當頭、食指小指勾起當耳朵、拇指當鼻子；另一手豎在下面當脖子）、**fish A**（兩手疊平、上手拇指朝上當背鰭、下手拇指朝下當腹鰭）、**turtle A**（Dad Lab：一手拱成殼，下面那隻手食指當頭、其他手指當腳）。圖：`assets/gen/opt_cat_B.png`、`opt_fish_A.png`、`opt_turtle_A.png`（只是選項圖，正式關鍵影格要重生並逐張數手指）。
- ✅ **pig E**（12/08 老師選；後手手背拱起當身體、四指朝下當腳，前手握拳當頭、拇指豎起當耳朵；正式版兩隻前臂都要從右邊進來）。前面 pig A／B／C 老師都不要；12/08 重新設計 D（平拳鼻子＋食指垂耳）、E（整隻豬：手背拱成身體、四指當腳、拳頭當頭、拇指當耳）、F（正面：兩手 OK 圈當兩個鼻孔、三指當耳朵；剪影要保留圈裡的洞，不能用只認邊緣連通背景的 mask.py）。總表 `qa/pig_options_2.jpg`，等老師選。E 的選項圖拳頭沒有自己的前臂，正式版要修。

- ⏳ 12/08 **cat 關鍵影格**做好（`assets/gen/cat_s0_open/s1/s2/final/ears`，總表 `qa/cat_keyframes.jpg`），`kling.py cat` 已加好（285 點），**等老師同意花 KIE 再 `--go`**。KIE 餘額 8,202.9（12/08）。
- ✅ 12/08 老師說「先拍 cat」，再「拍 pig fish turtle，四支組好一起看」→ 四支都花 KIE（各 285 點，1 次成功）。
  - cat v2：66.7 秒、2002 格、−16.4 LUFS。
  - pig v2：66.2 秒、1987 格、−16.6 LUFS。Kling 跳過了「雙手張開」第一格（0 秒腳已經放下），所以 Step 1 是靜止的；要重拍會超過 300 點上限，要老師同意。豬叫聲是人模仿（BigSoundBank #1659）。pig 剪影比較寬，`ClipRig` 加了依寬度縮小（`self.k`＝1116／裁切寬）。
  - turtle v2：66.7 秒、2002 格、−16.5 LUFS。叫聲用 pop＋「Peek-a-boo!」，對在頭伸出來那一刻（`mouth` 第三個值＝8.6 秒）。
  - fish v2：66.7 秒、2002 格、−16.5 LUFS。Kling 也跳過張開那一格（0 秒兩手已經疊好），Step 1 靜止。聲音「Blub, blub!」（泡泡聲）。
  - ✅ 四支 12/08 老師說「可以通過」。
- ✅ 12/08 老師要「接著拍 rabbit、bird、frog」→ 照參考片做法自己出手勢（沒有另外給選項）；三支 v2 渲好，**等回饋**。
  - rabbit：兩手臂從右下斜上；食指中指當耳朵、拇指碰無名指圈出眼睛洞、下面那隻手彎成前腳；動作＝耳朵往前折；「Hop, hop!」＋卡通彈跳聲（BigSoundBank #2278）。Kling 跳過張開那一格。67.2 秒、−16.4 LUFS。
  - bird：一手直立捏成鳥頭（嘴朝左）、另一手從右邊橫在前面張開五指當翅膀；動作＝翅膀往下拍一次；「Tweet, tweet!」＋知更鳥叫（#1667）。67.2 秒、−16.4 LUFS。
  - frog：正面、兩手從下面進來；食指尖碰、拇指尖碰圍成大嘴洞，上面兩個凸起當眼睛；動作＝嘴巴張大；「Ribbit!」＋青蛙叫（#0819 的 2.62–3.02 秒）。Kling 沒把嘴巴合上，8 秒後程式倒著播（`mirror_after`）。66.7 秒、−16.6 LUFS。
  - 照片：rabbit Alexis Lours（CC BY 4.0）、bird Francis C. Franklin（CC BY-SA 3.0）、frog Benny Trapp（CC BY-SA 3.0）。
  - render_v2 新增 `anchor`：`br`（手臂從右下進來）、`bottom`（正面從下面進來）；這兩種剪影貼底邊、步驟字卡移到上方。`seg_video.py --holes N` 保留眼睛、嘴巴的洞。
  - KIE 餘額 6,207.9（8 支共 2,280 點，每支 285，都一次成功）。
- ✅ 12/08 老師說 rabbit／bird／frog「三支可以通過」→ 8 支全部定案。
- ✅ 12/08 合輯：`renders/compilation/hand_shadow_animals_8_v2_1080p.mp4`／`_720p.mp4`，順序 dog → cat → rabbit → bird → frog → pig → fish → turtle，直接接起來（每支開頭淡入、結尾淡出，不另加轉場），8:54.9、16,046 格、−16.5 LUFS、峰值 −0.9 dB。✅ **12/08 老師通過合輯 → 8 支＋合輯全部定案**。
  - `ANIMALS[...]["mouth"]` 格式＝（動作開始, 動作結束, 出聲那一刻）；`steps` 每項＝（片段開始, 停住秒數, 這一步播幾秒）。
- 參考片做法（12/08 抽格 `qa/ref/`）：rabbit＝手臂從右下斜上，食指中指當耳朵、無名指和拇指圈成眼睛洞，另一手在下面彎成前腳；bird＝一手直立握拳捏尖當頭，另一手橫放五指張開當翅膀拍動；frog＝**正面**、兩手從下方進來，上面兩個圓眼、中間張嘴的洞。rabbit／bird／frog 的手臂不是從正右邊進來，render_v2 要加「右下／底邊對齊」，去背要保留眼睛、嘴巴的洞（同 pig F 的做法）。

## v2 做法（dog 定案流程，其他 7 支照做）

1. Codex 生關鍵影格（全部對齊同一張最終手勢）：空手張開 → 拳頭＋小指（後手仍張開）→ 手放上去 → 最終手勢 → 張嘴 → 最終手勢。**每張都要兩隻手**，少一隻手 Kling 會讓手憑空消失再出現。
2. `_work/kling.py <animal>`（先不加 `--go` 看估價）→ `--go`：KIE Kling 4.0 keyframe-to-video，10 秒 720p＝285 點；每隻上限 300 點，超過先問老師。帳本 `assets/kling/ledger.json`。
3. 抽格：`ffmpeg -i assets/kling/<a>_kling_1.mp4 C:/Users/User/hand-shadow-work/kling/<a>/f%04d.png`；`qa_frames.py` 每 0.25 秒一格檢查手指數，並記下各手勢與張嘴的秒數，填進 `render_v2.py` 的 `ANIMALS[<a>]`（`mouth`、`steps`）。
4. `_work/seg_video.py <animal>`：逐格去背＋前後格加權平滑（0.25／0.5／0.25）→ `masks.npy`，`qa/<a>_v2/seg_check.jpg`。
5. `_work/render_v2.py <animal> [--frames …]`：A 慢動作（左剪影右真手同步）→ B What animal do you have?＋3 秒倒數 → C 張嘴片段 2 倍速播兩次、各一聲叫＋I have a ___.＋照片 → How can I make it? → 4 步驟（片段播到該手勢停住）→ Real World 1 張照片／剪影交替 3 輪 → 片尾（出處註明手部影片 AI 生成）。Kling 原聲不用。
6. 配音 `q2.wav`（What animal do you have?）＋`a2_<a>.wav`（I have a ___.）；叫聲剪成單聲（狗＝`dog_woof1.wav`）。
7. 渲染只跑一次、前景執行：背景跑時工具可能提早回報「完成」但 python 還在跑，再開一次會兩個程序寫同一個檔。

## v1 做法（已被 v2 取代，程式 render.py 保留）

1. `_work/gen.py <job> <prompt.txt> [ref.png]`：Codex CLI 生圖（在 `C:/Users/User/hand-shadow-work/gen/` 生，再複製到 `assets/gen/`）。prompt 在 `_work/prompts/`。
   - **先生「最終手勢」**，再用它當參考圖（`-i`）生前面幾步：例如「拿掉後面那隻手」「拇指放平」。這樣各步驟能對齊到像素，換步驟時直接淡入淡出就好。
   - 背景一律純白，這樣剪影用門檻值就能去背，不用下載 rembg 模型。
2. `_work/mask.py`：白底 → 手的遮罩、去背圖、剪影預覽（`assets/masks/`）。
3. `_work/render.py <animal>`：PIL 逐格畫 → ffmpeg；`--frames 3,7.6,…` 只輸出檢查格到 `qa/<animal>/`。
   - 結構：猜謎 9 秒（What animal is it? 配音＋最後 3 秒倒數＋滴答聲）→ 揭曉 5.5 秒（叫聲＋It's a dog!）→ How can I make it? → 4 步驟（左剪影右真手，Step 字卡）→ Real World 3 張照片 → 剪影表演 7 秒 → 片尾單字＋出處。
   - 會動的部位（狗＝小指下巴）：`ANIMALS[...]["part"]` 用多邊形和支點旋轉，照片和剪影一起動；叫聲出現的時間點就是張嘴的時間點。
   - `YOUR_TURN = False`：建議②老師沒有採納，要的話改 True。
   - 配樂：維也納片用過的 Mozart K545（全球公有領域）。說話時比人聲低 18 dB、沒說話時 1/4，整片 −16 LUFS（量最後輸出的檔）。
4. `_work/commons.py <animal> "File:..."`：下載 Commons 照片並記到 `assets/photos/sources.json`（作者、授權）。片尾自動列出。
5. 配音：edge-tts en-US-AvaNeural、rate −15%（`assets/voice/`）。叫聲：BigSoundBank（CC0 1.0，`assets/sfx/`）；狗叫聲取 #0916 的 3.75–5.0 秒。

## 手勢查證（2026-12-07）

- **dog**：參考片 D。前手握拳朝左、小指伸出當下巴；後手搭在手腕上，拇指豎起當耳朵。✅ 已做。
- **rabbit**、**bird**、**frog**、**turtle**：參考片裡都有做法（turtle 在 Dad Lab：一手當殼蓋在上面，另一手的食指當頭、其他手指當腳）。
- **cat**：MadeForMums 有雙手版：左手握拳，食指和小指微微翹起當耳朵，拇指壓在食指上；左手肘放在右手掌上，右手食指伸出當尾巴。Shadow Pals 有單手版：拳頭當頭，食指和小指勾起當耳朵。
- **pig**、**fish**：查不到可靠的步驟來源，要自己設計 2–3 種方案，畫示意圖給老師選。
- 來源：madeformums.com/school-and-family/hand-shadow-puppets/、shadowpals.com/explore（cat、turtle 頁）。

## 踩坑

- Comic Relief 字型在使用者字型資料夾 `C:/Users/User/AppData/Local/Microsoft/Windows/Fonts/`，不在 `C:/Windows/Fonts/`。
- Commons 上標 CC0 的「Bark (avk).wav」其實是人念 Kotava 語的單字，「Dog.ogg」是舔毛、搖尾巴的聲音，都不是狗叫。動物叫聲改用 BigSoundBank（全站 CC0）。
- 剪影放在畫面中間時，手臂截斷處會變成一條垂直邊。剪影一律從畫面右緣伸進來，照片放左邊。
- 下巴轉動時只擦掉手指本身（`erase_xmax`），指根後面的手掌要保留，不然會露出縫。

## 下一步

1. 老師選 cat、pig、fish、turtle 手勢（A／B）。
2. 其他 7 支照 v2 做法：關鍵影格 → Kling（每隻約 285 點，先報）→ 去背 → render_v2 → 抽格 → 交片。
3. 合輯（dog → turtle 直接接起來）。
