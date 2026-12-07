---
rdq_version: 1
edition: chatgpt-app
task: SF3 L04 八支雙手動物剪影秀影片
domain: video
date: 2026-12-07
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 4
  confirmed: 2026-12-07
  revisions: 0
downstream: self（Codex 生圖＋程式剪影動畫）
---

# RDQ 需求規格：SF3 L04 雙手動物剪影秀

## 一句話任務
做 **8 支**單一動物的雙手剪影秀影片（猜謎開頭＋分步驟教手勢＋真實動物照片＋剪影動起來），外加一支合輯。

## 已確認
- 動物 **8 種**：dog、cat、rabbit、bird、frog、pig、fish、turtle（1C）。
- 真手示範：**Codex 生每一步的真手照片 → 程式去背轉成黑色剪影 → 程式組裝與動畫**（2B），不拍攝、不用 KIE。
- 英文：英文配音 "What animal is it?" → "It's a dog!" ＋ **CC0 動物叫聲**（3C）。
- 開頭猜謎：**前 8–9 秒只給剪影、不給答案**，每支多約 14 秒（建議①，老師修改）。
- 版面參考 Hand Shadow FUN：淺藍底、左剪影右真手、Real World 真實照片交替；參考片畫面與商標不放進成品。

## 待確認假設
- 每支長度約 **70–90 秒**（猜謎 9＋揭曉 5＋手勢 3–5 步約 30＋Real World 約 12＋剪影動作約 8＋片尾約 5）。
- AI 生圖約 **8 種 × 4 步 ≈ 32 張，含重生上限 60 張**；手指數與疊手方式逐張檢查，有錯就重生。
- 配音：英文用固定的女聲（edge-tts），語速 **0.85 倍**；叫聲只用 CC0（Freesound／Pixabay 標 CC0）。
- 真實動物照片：**Wikimedia Commons** CC 授權，片尾列出處。
- 輸出 **1080p＋720p**，字體 Comic Relief，字幕往上 56 px，配樂 −18 dB，不做手機版。
- 合輯 = 8 支依 dog→turtle 順序接起來，不另做開場。

## 已採納建議
- ① 猜謎開頭（8–9 秒）
- ③ 另做一支 8 隻合輯　④ **先交 dog 一支試片**，老師核准後才做其他 7 支
- ⑤ cat、pig、fish、turtle 手勢先上網查證，附示意圖給老師選

## 本次不納入
- ② 片尾「Your turn!」倒數（老師第一輪未採納；程式留開關 YOUR_TURN=False，要時一鍵打開）。
- 教材規則 v2 的簡報、單字圖字卡、學習單、Kahoot（本次只做影片；要的話另外開一份）。
- 中文字幕、手機版、上傳 YouTube。

## 一段式需求規格
為 **SF3 L04 Animals** 製作 **8 支**單一動物雙手剪影秀 MP4（**dog、cat、rabbit、bird、frog、pig、fish、turtle**）以及 **1 支合輯**，存到 **`tools/2026 AI ANIMATED VIDEO/output/SF3 L04 Animals/`**。每支結構：開頭 **8–9 秒**只顯示剪影並配音 "What animal is it?" 讓學生猜 → 揭曉 "It's a ___!" 加 CC0 叫聲 → 淺藍底左剪影右真手，分 3–5 步示範手勢 → Real World 真實動物照片（Wikimedia Commons）與剪影交替 → 剪影部件動畫（嘴巴、耳朵、翅膀等）→ 片尾單字卡。真手每一步用 **Codex CLI** 生成並逐張檢查手指，程式去背轉黑色剪影，整支用程式組裝。字體 Comic Relief、字幕往上 56 px、配樂 −18 dB，輸出 1080p＋720p。cat、pig、fish、turtle 手勢先上網查證並請老師選；**先交 dog 試片**，核准後才做其他 7 支與合輯。

## 驗收條件
- [ ] dog 試片經老師核准後才做其他 7 支
- [ ] 每張真手圖都是兩隻手、每隻手五根手指，手勢和查到的做法一致
- [ ] 前 8–9 秒畫面和聲音都沒有洩漏答案
- [ ] 8 支＋合輯都有 1080p 和 720p，照片和音效出處都列在片尾
