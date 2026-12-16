---
rdq_version: 1
edition: chatgpt-app
task: 7 支猜數量影片合成完整版
domain: video
date: 2026-12-16
status: done
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 3
  revisions: 0
downstream: self
---

# RDQ 需求規格：猜數量影片完整版

## 一句話任務
把 7 支「How many ___ are there?」猜數量影片接成一支有片頭、題號卡、答案總表與片尾的完整版。

## 已確認
- 順序（我決定，不照數量排）：**斑馬 7 → 無尾熊 4 → 獅子 8 → 老虎 5 → 猴子 9 → 大象 5 → 馬 6**
- 片頭 3 秒：大字「**How Many Animals are there?**」＋副標「**Let's listen, watch, and count!**」
- 每題前 2 秒題號卡「**Round 1**」～「**Round 7**」（1B）
- 片尾：7 題答案總表（每格放該支清楚畫面縮圖＋動物英文＋數字），接著 3 秒「**We're done! Great job!**」（2C）
- 每題開頭不加提示音，全片無配樂（3A）
- 英文字一律 Comic Relief；畫面下方文字離底邊 ≥ 84 px（1080p）
- 交付 1080p＋720p

## 待確認假設
- 答案總表停留 **6 秒** → 預設 6 秒（7 格縮圖，4＋3 排列）
- 題號卡、片頭、片尾卡底色 → 沿用影片的卡片風格（白底圓角卡、深藍字、橘色重點），背景用該題第一格模糊畫面
- 卡片頁沒有聲音（靜音），不加任何音效
- 全長約 **2 分 53 秒**（3＋7×23＋6＋3）

## 已採納建議
- ① 另附章節時間點文字檔（YouTube 章節格式）
- ② 答案總表每格放該支清楚畫面縮圖
- ③ 合成時不再統一調音量，保留各支定案音量（無尾熊那題較安靜）

## 本次不納入
- ④ 每題答案前多停 5 秒的課堂版

## 一段式需求規格
用已定案的 7 支 21 秒影片（`count-guess-films/out/` 的 **zebras_7、koalas_4、lions_8、tigers_5、monkeys_9、elephants_5、horses_6**，1080p 母檔）依 **斑馬 7 → 無尾熊 4 → 獅子 8 → 老虎 5 → 猴子 9 → 大象 5 → 馬 6** 的順序接成一支完整版：開頭 3 秒片名卡「**How Many Animals are there?**／**Let's listen, watch, and count!**」，每題前 2 秒「**Round N**」題號卡，7 題後接 6 秒答案總表（每格為該支答案畫面縮圖，標「**7 zebras**」等英文與數字），最後 3 秒「**We're done! Great job!**」；文字用 Comic Relief、白底圓角卡、深藍字、橘色重點，卡片頁靜音、全片無配樂，各支音量保持原定案值不重新正規化；輸出 **count_animals_full.mp4（1080p）** 與 **count_animals_full_720.mp4**，另附 **count_animals_full_chapters.txt** YouTube 章節時間點。

## 驗收條件
- [ ] 7 題順序正確，每題完整 21 秒，題號卡 Round 1～7 對應正確
- [ ] 答案總表 7 格縮圖、動物名與數字全部正確
- [ ] 各題音量與單支定案版一致（逐題量測差 ≤ 0.5 LU），卡片頁無聲
- [ ] 1080p 與 720p 兩支長度一致（約 2:53），章節檔時間點與影片對得上
