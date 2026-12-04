---
rdq_version: 1
edition: claude-code
task: 科幻雙老師影片 10：HWG7 U03 Free Time 片語與句型
domain: video
date: 2026-12-04
status: confirmed
telemetry:
  mode: full
  rounds: 1
  questions: 4
  q4_adopted: 4
  revisions: 1
downstream: 3d-teacher-lesson-video
---

# RDQ 需求規格：影片 10〈I ___ in my free time.〉

## 一句話任務
用 Nova／Cosmo 雙老師教 HWG7 U03 的 11 個 free time 片語與 I ___ in my free time.，最後以 7 段默劇做 quiz。

## 已確認
- 系列第 **10** 支，資料夾 `output/sci-fi-teachers/video10-freetime/`，程式以 **video9-goingto** 為底，本機渲染。
- 片語 11 個：課本 8 個（go jogging、listen to music、play baseball、play basketball、ride a bike、study English、surf the Internet、watch TV），加上補充 3 個（go camping、play online games、play the recorder）。六年級。
- 句型：**I ___ in my free time.**，標示 I＝我、my＝我的（照課本對話框截圖）。
- 1B：每教完一個片語，就播該段剪影猜句動畫的**動作部分**（剪掉原片的倒數與答案），改由 Nova／Cosmo 問 What do you do in your free time?，學生回答後再揭曉。素材 `output/free-time-guess/renders/final/Q01–Q11`；需要時用 `engine/build.py` 重新輸出不含答案的版本。
- 2A：quiz 用 7 段默劇：**jogging、baseball、basketball、bike、camping、recorder、tv**。
- 3B：看默劇 → 出四選一片語圖卡 → 揭曉 → Nova／Cosmo 說完整句 I ___ in my free time. → 全班跟唸。
- 4A：每個片語先標出課本紅線字母並帶唸，再唸整個片語（同影片 9 的單字發音段）。

## 已採納建議
- ① 默劇用高畫質版 `3D planet/資料/freetime/clues/video/final/`（1280×720），配上 `clues/video_sfx` 的默劇音效。
- ② 片尾加 **Now you!**：學生用 I ___ in my free time. 說自己的休閒活動。
- ④ 圖卡、四選一用剪影動畫截圖，**不用課本照片**。
- ⑤ 全片約 **10–11 分鐘**，分成四段：單字 → 句型 → 剪影練習 → 默劇 Quiz。

## 待確認假設
- 紅線字母依老師截圖判讀，在腳本（Google 文件）列出每個片語要標的字母，請老師核對 → 預設依截圖。
- 發音示範用老師錄音或 Commons 音檔，不用 TTS 唸單音 → 沿用影片 1–9 規則。
- 默劇四選一的誘答：每題三個誘答取自其餘 10 個片語，同一題不放兩個室內螢幕類 → 預設如此。
- 交付格式：1080p＋720p（720p 壓在 30 MB 以內）。不做手機版，不上傳 YouTube。
- 不另外生 AI 圖，不花錢。若中途需要新圖，先報張數再做。

## 本次不納入
- ③ Kahoot 與 11 張圖字卡（教材規則 v2 的其餘教材組合）。若需要，另開一次。
- 簡報、學習單。

## 一段式需求規格
製作科幻雙老師系列**影片 10**（`output/sci-fi-teachers/video10-freetime/`，以 **video9-goingto** 程式為底），教六年級 **HWG7 U03** 的 11 個 free time 片語：**go jogging、listen to music、play baseball、play basketball、ride a bike、study English、surf the Internet、watch TV、go camping、play online games、play the recorder**，以及句型 **I ___ in my free time.**（I＝我、my＝我的）。全片約 **10–11 分鐘**，分四段：
① 單字：每個片語先標出課本紅線字母並帶唸，再唸整個片語兩輪；
② 句型；
③ 剪影練習：每教完一個片語，播 `free-time-guess` 該段的動作部分（不含原片的倒數與答案），老師問 What do you do in your free time?，學生回答後揭曉；
④ 默劇 Quiz：用 **1280×720 默劇加音效版**，7 題依序為 **jogging、baseball、basketball、bike、camping、recorder、tv**，每題看默劇 → 四選一片語圖卡 → 揭曉 → 說完整句 → 全班跟唸。
片尾加 Now you!。圖卡用剪影截圖，不用課本照片。沿用系列規則：Comic Relief 字體、字幕上移 56 px、語速 0.8 倍、不用 TTS 唸單音、`run_segments.py --segdir`。交付 **1080p＋720p**。

## 驗收條件
- [ ] 11 個片語都有紅線字母帶唸，也都有剪影練習，而且練習畫面沒有提前露出答案。
- [ ] 7 題 quiz 都有默劇＋音效、四選一，以及完整句揭曉，選項沒有重複或歧義。
- [ ] 每個學生回答的時段，畫面上都有句子或提示，片長在 10–11 分鐘內。
- [ ] 逐段抽格檢查無誤，720p 版在 30 MB 以內。

## 修訂 1（2026-12-04，老師「拆成兩支」）
- 腳本初稿推估一支約 21 分鐘（光是 11 個片語的紅線母音帶唸就約 11 分鐘），遠超過 10–11 分鐘，所以拆成兩支：
  - **影片 10A 片語與母音**（約 11.6 分）：開場 → 11 個片語的紅線母音帶唸（新的音示範＋兩輪、學過的音播一次＋留白）→ 接力複習 → 結尾。
  - **影片 10B 句型與練習**（約 10.6 分）：開場 → 句型（I＝我、my＝我的）→ 11 段剪影練習（依序播，不再穿插在單字段）→ 默劇 Quiz 7 題 → Now you → 結尾。
- 1B 調整：剪影練習改在 10B 一段接一段播；其餘已確認事項不變。
- 程式：同一個資料夾 `video10-freetime/`，`script_v1.py` 用環境變數 `V10_PART=A|B` 選腳本。
- 腳本 v1（10A＋10B 同一份 Google 文件）：1ZmFAa6HKCB1GnM3I1TmvOadR3npmqMHRUHSOsFnh5qk（2026-12-04，等老師審）。
