---
rdq_version: 1
edition: claude-code
task: 肯亞 safari 動漫短片 v3：S11、S15 句子互調
domain: video
date: 2026-11-30
status: confirmed
telemetry:
  mode: lite
  rounds: 0
  questions: 0
  q4_adopted: 5
  revisions: 1
downstream: self
---

# RDQ 需求規格：全片 v3 句子順序

## 一句話任務
照老師改過的 Google 文字稿，把 **S11、S15** 的句子順序互調，重組全片 **v3**。

## 已確認
- **S11**（4 隻犀牛）：倒數 3 秒 → Abu：One, two, three, four! → Abu：There are four rhinos. → Teddy：They're drinking water.
- **S15**（1 隻獅子）：倒數 3 秒 → Abu：There is one lion. → Amber：It's sleeping.
- 道理：先數、先答數量，再說動物在做什麼，和斑馬段（S06 → S07）一致。
- 其他 21 鏡的台詞和文字稿相同（逐鏡對過）。
- 說話的人要開口：S11、S15 說話的人不在畫面裡，維持畫外音。
- 畫面、配音都沿用，不重生，**KIE 0 點、Colab 0 單位**。

## 待確認假設
- 數字 1 到 4、獅子的 1 跳出的時間跟著新順序走。
- S11、S15 長度不變（10.75 秒、8.15 秒），全片仍約 2 分 8.8 秒。
- Amber 的 It's sleeping. 照文字稿用小聲的配音（現有配音）。

## 已採納建議（老師 11/30 貼回 ①–⑤）
- ① S22 畫面放慢，嘴型和配音一起結束（0 點）。
- ② S20 斑馬圖卡重新裁切（0 點）。
- ③ S06、S07、S11、S15 用程式調亮，接近有人的鏡頭（0 點）。
- ④ 加蹄聲、喝水聲、風聲，只用可用授權的音效（0 點）。
- ⑤ S18 重抽 1 次（41 點），KIE 上限 **1,310**。

## 本次不納入
- 重新配音；網站與學習單。

## 一段式需求規格
在 **tools/2026 AI VIDEOS SENSE BAR/HWG5 U04 KENYA SAFARI FILM** 修改 `edit.json`：**S11** 改為倒數 3 秒後依序 **S11_2（數 1–4）→ S11_3（There are four rhinos.）→ S11_1（They're drinking water.）**，**S15** 改為倒數 3 秒後依序 **S15_2（There is one lion.）→ S15_1（It's sleeping.）**，字幕、數字徽章與音效跟著新時間；只重做這兩鏡並重組全片 **v3** 字幕版＋聽力版（1080p＋720p），v2 移到 `final/_v2/`，同步 `shots.json` 與 `文字稿_v1.html`；不花 KIE 與 Colab。

## 驗收條件
- [x] S11、S15 的字幕與聲音順序和 Google 文字稿一致。
- [x] 數字徽章跟著聲音跳出，倒數期間沒有數字。
- [x] 響度 −16 LUFS；除了 S11、S15 和採納的 ①–⑤（S06、S07、S18、S20、S22 與環境音）以外，其他鏡頭沿用 v2。
