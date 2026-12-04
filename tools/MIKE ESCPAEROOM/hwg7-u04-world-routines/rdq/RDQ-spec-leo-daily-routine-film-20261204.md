---
rdq_version: 1
edition: claude-code
task: 探險背心男孩 Leo 的一天：I ___ at ___. 句型影片
domain: video
date: 2026-12-04
status: confirmed
telemetry:
  mode: full
  rounds: 1
  questions: 4
  q4_adopted: 4
  revisions: 1
downstream: self（B3 後製做法：KIE 鏡頭＋程式教學層）
---

# RDQ 需求規格：Leo 的一天（HWG7 U04 句型影片）

## 一句話任務
把探險背心男孩 **Leo** 的 9 段日常動作串成一支有開場、結尾的故事影片，教 **I ___ at ___.**；正片後接 Your turn 跟讀版與 3 題小測驗。

## 已確認
- 時間（1C）：get up **6:15**、have breakfast **6:40**、go to school **7:25**、have lunch **12:15**、go home **4:30**、do homework **5:45**、have dinner **7:10**、take a shower **8:00**、go to bed **9:30**。
- 名字（2A）：男孩叫 **Leo**（新角色，沿用 9 段 KIE 影片裡的長相）。
- 配音（3C）：先做 **2 種聲音試聽**，老師選定再全片配音。
- 開場／結尾（4B）：另用 KIE 拍 **2 個新鏡頭**（開場揮手打招呼、結尾晚安揮手）。
- 每段：情境句 → 主句 **I ___ at ___.** → 後續句；主句的**動作片語**與**時間**要特別標出。
- 畫風：沿用 9 段黏土微縮風 KIE 畫面＋程式教學層（總覽 **B3 後製做法**）；英文字一律 **Comic Relief**，字幕往上 56 px。
- 成品存 `canva-shohei/kie/clips/`；工作檔放 `canva-shohei/leo-day/`。

## 已採納建議
- ① 9 段改拍 **720p**（KIE 報價見下，老師同意報價才拍）。
- ② 時鐘指針轉動的轉場用程式做（免費）。
- ③ 先交 **have lunch 一段試片**，通過再做全片。
- ④ 正片播完接 **Your turn 版**（每段主句後停 **5 秒**跟讀），再接 **3 題「What time do you ___?」倒數小測驗**。

## 待確認假設
- 畫面比例：KIE 是 4:3 → 輸出 **1920×1080**，影片放左側、右側長欄放大時鐘＋數字時間（不裁掉畫面）。
- 標色：動作片語 **橘色**、時間 **紅色**，其餘白字黑邊；畫面上用數字（12:15），念成 twelve fifteen；8:00 念 eight o'clock。
- 每段約 11 秒（時間卡 1.5 秒＋三句話）；5 秒影片用慢動作、停在動作最明顯那格、慢慢推近撐長，不另拍長版。
- Your turn 版：每段只放主句（約 4 秒）＋「Your turn」倒數 5 秒，9 段約 **1 分 25 秒**（比原估的 30 秒長，因為停 5 秒×9）。
- 小測驗 3 題：**get up、go home、go to bed**（早／午／晚各一）；畫面播動作 → 問 "What time do you ___, Leo?" → 倒數 5 秒 → Leo 念答案＋時間卡。
- 晚餐段媽媽說一句 "Dinner's ready!"（女聲 edge-tts）。
- 配樂：用免費已授權伴奏、很小聲（−18 dB）；要新寫配樂另報價。
- 交件：**字幕版＋聽力版**（聽力版拿掉卡拉 OK 字幕，保留時間卡與題目字）；全長約 **4 分鐘**（正片約 2 分、Your turn 約 1 分 25 秒、測驗約 35 秒）。

## 本次不納入
- Colab（H3、VoxCPM2）、新 Tripo 模型、中文字幕。

## 費用（KIE，餘額 10,440.9 點）
- 9 段 720p 5 秒：9 × 約 41 ＝ **約 369 點**（先拍 have lunch 1 段給試片用）。
- 2 個新鏡頭：Codex 畫首幀（免費）→ 480p 試拍 2 × 19 ＝ 38 → 720p 2 × 41 ＝ 82。
- 重拍預留約 3 段 × 41 ＝ 123。**上限 620 點**，超過先停下來問。
- 注意：720p 是重新生成，動作會和現在 480p 版不完全一樣，每段都抽格檢查（手不擋臉、不懸浮）再用。

## 一段式需求規格
為 **HWG7 U04** 製作〈**Leo 的一天**〉句型影片：沿用 `canva-shohei/kie/` 的 9 段探險背心男孩動作，以 **KIE Seedance 2.0 Mini 參考模式 720p** 重拍（上限 **620 點**含 2 個新鏡頭與重拍），程式疊上時間卡、時鐘轉場、Comic Relief 卡拉 OK 字幕（動作片語橘、時間紅）與試聽選定的配音；結構為開場（Leo 揮手自我介紹）→ 9 段（每段情境句＋主句 **I ___ at ___.**＋後續句，時間依 **6:15／6:40／7:25／12:15／4:30／5:45／7:10／8:00／9:30**）→ 結尾晚安 → Your turn 版（主句後停 **5 秒**）→ 3 題倒數小測驗；先交 **have lunch** 試片，老師通過才做全片；輸出 1080p 字幕版＋聽力版到 `canva-shohei/kie/clips/`。

## 驗收條件
- [ ] have lunch 試片：時間卡、時鐘轉場、主句雙色標註、配音與動作對得上。
- [ ] 全片 9 段時間與老師給的時間完全一致；每段都有情境句與後續句。
- [ ] Your turn 每段停滿 5 秒；3 題測驗倒數後才出答案。
- [ ] KIE 實際花費 ≤ 620 點並寫進 `canva-shohei/kie/ledger.json`。

## 附：台詞草稿（請老師改）
- 開場：Hi! I'm Leo. This is my day. Let's go!
- 6:15：Ring, ring! It's six fifteen. → **I get up at six fifteen.** → I'm still sleepy.
- 6:40：I'm hungry. Time for breakfast! → **I have breakfast at six forty.** → I eat an egg pancake and drink soy milk.（12/04 改：畫面是蛋餅＋豆漿）
- 7:25：Time for school! → **I go to school at seven twenty-five.** → Good morning, school!
- 12:15：It's twelve fifteen. Time for lunch! → **I have lunch at twelve fifteen.** → Rice and vegetables. Yummy!
- 4:30：School is over. → **I go home at four thirty.** → I'm home!
- 5:45：I read and write. → **I do my homework at five forty-five.** → Done!
- 7:10：（媽媽）Dinner's ready! → **I have dinner at seven ten.** → I eat dinner with my mom.
- 8:00：Bubbles, bubbles! → **I take a shower at eight o'clock.** → I'm clean now.
- 9:30：I'm sleepy. → **I go to bed at nine thirty.** → Good night!
- 結尾：That's my day! What time do you get up? Your turn!

## 確認紀錄
- 2026-12-04 老師：「照這份規格卡開始」；台詞草稿存 Word：`canva-shohei/leo-day/Leo的一天_台詞草稿.docx`（台詞以 `src/leo_script.py` 為準）。
