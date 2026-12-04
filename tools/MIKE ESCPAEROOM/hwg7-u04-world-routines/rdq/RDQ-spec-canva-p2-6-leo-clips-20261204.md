---
rdq_version: 1
edition: claude-code
task: Canva 副本第 2–6 頁改用 Leo 影片＋9 支 Leo 片段
domain: slides
date: 2026-12-04
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 3
  revisions: 0
downstream: self
---

# RDQ 需求規格：Canva 第 2–6 頁換成 Leo 片段

## 一句話任務
用〈Leo 的一天〉的 720p 鏡頭剪出 9 支句型片段，存到 `canva-shohei/clips/leo/`，再把 Canva 副本第 2–6 頁的網站片段換成 Leo 版，並插入一頁整支影片。

## 已確認
- 片段內容（1B）：Leo 動作畫面 4:3 全畫面，配 Leo（聲音 B）念主句 **I ___ at ___.**＋Comic Relief 卡拉 OK 字幕，每支 **8–10 秒**。
- 時間（2A）：用 Leo 的時間 6:15、6:40、7:25、12:15、4:30、5:45、7:10、8:00、9:30。
- 影片框（3A）：Canva 裡改成 4:3 橫框，放在動作片語上方，不裁畫面。
- 建議①：第 6 頁後插一頁，放〈Leo 的一天〉字幕版整支（4:16）。
- 建議②：第 2–6 頁的動作片語旁加上時間字（例如 get up　6:15）。
- 建議③：**9 支**片段都做，存在 `canva-shohei/clips/leo/`（Canva 只用其中 5 支）。

## 待確認假設
- 片段做法：先播動作約 2 秒，再念主句；鏡頭用慢動作＋最後一格慢推撐到 8–10 秒（跟全片同一套）；動作片語橘色、時間紅色，字幕下緣往上 56 px。1080p（1440×1080）MP4。
- go home、do homework 沿用全片的剪點（他背對鏡頭進門前、舉起筆記本前就停）。
- 時間字：和動作片語放同一行、在右邊，同字型、同紅色；字太長放不下時改放在下一行。
- 插頁後，原第 7 頁以後的頁碼都往後移一頁（What is missing? 會變成第 12–21 頁）。
- 整支影片上傳 1080p（106 MB）。
- 舊的網站片段留在 `clips/`，不刪除。

## 本次不納入
- 新的 KIE 鏡頭（0 點）；第 1、7、8 頁循環圖與 What is missing? 影片不動；原檔 DAG6EIM4DoA 不動。

## 一段式需求規格
用 `kie/clips720/` 的 9 段 Leo 鏡頭，以 `leo_film.py` 的語音（Brian +35Hz −15%）與字幕樣式，剪出 9 支 8–10 秒、4:3（1440×1080）的句型片段（動作＋念「I ___ at ___.」，Comic Relief 卡拉 OK，動作片語橘、時間紅），存到 `canva-shohei/clips/leo/`；接著在 Chrome 打開 Canva 副本 DAHcwQEnOQI，第 2–6 頁（get up、go to school、have lunch、do homework、go to bed）換成對應片段、改成 4:3 框放在動作片語上方，動作片語旁加時間字（6:15、7:25、12:15、5:45、9:30），第 6 頁後插一頁放〈Leo 的一天〉字幕版整支，最後讀回縮圖確認。

## 驗收條件
- [ ] `clips/leo/` 有 9 支，每支 8–10 秒，時間與台詞正確（語音辨識核對）。
- [ ] Canva 第 2–6 頁影片換成 Leo 版，4:3 沒被裁，時間字正確。
- [ ] 第 7 頁是整支〈Leo 的一天〉；其他頁內容沒變；原檔沒動。

## 確認紀錄
- 2026-12-04 老師：1B、2A、3A；採納①②③（③改成 9 支）。
- 2026-12-04 老師：「照這份開始」。
