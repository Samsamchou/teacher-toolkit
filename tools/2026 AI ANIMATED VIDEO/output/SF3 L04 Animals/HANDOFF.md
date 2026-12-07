# SF3 L04 Animals：雙手動物剪影秀（交接）

- 規格卡：`rdq/RDQ-spec-hand-shadow-animals-20261207.md`（2026-12-07 confirmed）
- 參考片：`資料/hand shadow/剪輯/`（Hand Shadow FUN 的 B／D／R、The Dad Lab 的 turtle、frog）。只當參考，畫面與商標不進成品。
- 8 種動物：dog、cat、rabbit、bird、frog、pig、fish、turtle；每支單獨 MP4＋1 支合輯。

## 目前進度（2026-12-07 收工）

- ✅ **dog 試片 v1**：`renders/dog/dog_hand_shadow_v1_1080p.mp4`／`_720p.mp4`（69.8 秒、2094 格、−16.3 LUFS、峰值 −1.0 dB）。**等老師看**，核准後才做其他 7 支。
- ⏳ cat、pig、fish、turtle 手勢要先給老師選（見下方查證結果），還沒畫示意圖。

## 做法（老師選 2B：Codex 生真手 → 程式轉剪影 → 程式組裝）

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

1. 老師看 dog v1 → 依回饋修改。
2. cat、pig、fish、turtle 手勢示意圖給老師選。
3. 其他 7 支：每種動物先生最終手勢 2 張，選 1 張，再生前面幾步 → 去背 → 設定會動的部位 → 抽格檢查 → 渲染。
4. 合輯（dog → turtle 直接接起來）。
