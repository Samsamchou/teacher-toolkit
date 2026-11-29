---
rdq_version: 1
edition: chatgpt-app
task: Safari Count 課前示範 6 站（Wayground 簡報＋拖放題）
domain: lesson
date: 2026-11-29
status: confirmed
telemetry:
  mode: full
  rounds: 1
  questions: 4
  q4_adopted: 5
  revisions: 1
downstream: self
---

# RDQ 需求規格：Safari Count 課前示範 6 站

## 一句話任務
在學生登入 /safari-count、/safari-count-2 闖關的前一堂課，用一套 Wayground 示範課帶全班走一次 6 站流程，熟悉謎題類型。

## 已確認
- 6 站（台灣 → 日本 → 肯亞 → 印度 → 新加坡 → 澳洲），每站 1 隻動物，另外 2 站各多 1 隻，共 **8 題**，網站的 **8 種謎題題型各示範一次**：clues、addsub、mirror、grid、prints、algebra、shift、morse（1B）。
- 動物用網站同樣的 12 種，換數量、換謎題；謎題內容不可和 v1、v2 網站相同（2B）。
- **謎底是動物英文名稱，不是數量**（老師 11/29 再確認）。每題流程：① 情境問題（音檔用「嗶」聲代替動物名，文字 How many ___ are there?，情境圖動物躲著看不出種類與數量）② 謎題圖＋Hint 1／Hint 2 ③ What animals are they? ④ 揭曉圖（正確數量，不加數字）⑤ 拖放題 ⑥ 過關情境英文（音檔＋文字＋新畫的動作情境圖）；然後接下一站。每題 3 張圖，共 24 張＋地圖。
- 拖放兩句：How many ___ ___ ___? 和 There are ___ ___.（單數用 There is one ___.）（4A）。
- 不出口說題、不做動畫、不找新題型。
- 情境圖用 Codex 生圖，**不要插畫風**，風格由樣張挑選（3A）。
- 建置在 Wayground（wayground.com/explore/admin），老師用 Chrome 登入，我用 Claude in Chrome 建；不按「發布」。

## 已採納建議
- ① 先試建 1 站給老師看（確認 MP3 能上傳、拖放題能用），通過後再做其餘 5 站；音檔不能上傳就改插短影片（音檔＋字幕）。
- ② 每題謎題後加 Hint 1、Hint 2 兩頁，照網站提示步驟。
- ③ 開場加六國地圖頁。
- ④ 教師用 Google 文件：每站文字稿、謎題解法、答案。
- ⑤ 音檔用網站同樣的聲音與語速。

## 待確認假設
- ✅ 11/29 老師選 **B 桌上微縮模型（毛氈）** 風格（wayground-demo/style-samples/B_桌上微縮模型.jpg），「照這份開始」。
- 不做 like 題（Does he like …?），老師列的流程沒有。
- 一份 Wayground 課程放全部 6 站，約 50 頁＋8 題拖放。
- 8 題的動物、數量、題型分配表先給老師核准再做謎題卡。

## 本次不納入
- 口說題、情境動畫、Kahoot／學習單、網站變更。

## 一段式需求規格
為五年級 **HWG5 U4** 做 Safari Count 課前示範課：**6 站、8 題**（網站 **8 種謎題題型**各一次，動物沿用網站 **12 種**但數量與謎題全新），謎底是**動物英文名稱**；每題依序為情境問題（MP3 動物名用嗶聲＋文字 How many ___ are there?＋動物躲藏圖）、謎題圖、Hint 1／Hint 2、What animals are they?、揭曉圖（正確數量、不加數字）、拖放題（How many ___ ___ ___? ／ There are ___ ___.）、過關情境英文（MP3＋文字＋動作情境圖），共 **24 張圖**，開場加六國地圖；情境圖用 Codex 生圖（B 桌上微縮毛氈模型風），音檔用網站同聲音語速，謎題卡用網站 cards.html 產生；先做分配表給老師核准，再在 **Wayground** 用 Claude in Chrome 試建 1 站，通過後建完其餘 5 站，另交教師用 Google 文件；不按發布。

## 驗收條件
- [ ] 分配表：8 題、8 種題型、答案與網站 v1／v2 都不同，老師核准。
- [ ] 試建 1 站在 Wayground 預覽能播音檔、看圖、拖放判分正確。
- [ ] 6 站全部建好、老師預覽通過；教師 Google 文件連結交付。
