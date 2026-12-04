---
rdq_version: 1
edition: chatgpt-app
task: What is missing? 增加 get up、have breakfast 兩題＋挑戰題
domain: video
date: 2026-12-04
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 4
  revisions: 0
downstream: self
---

# RDQ 需求規格：Shohei 簡報 What is missing? 加題

## 一句話任務
用已做好的 9 格 KIE 大動作，再做 Get up、Have breakfast 兩題 What is missing? 和 1 題「What are missing?」挑戰題，接在 Canva 第 17 頁後面。

## 已確認
- 1A：Get up、Have breakfast 兩題都加，9 個作息都當過謎底。
- 2A：接在第 17 頁後面（新增第 18、19 頁；挑戰題第 20 頁；原第 18 頁以後往後移 3 頁）。
- 3A：原本 7 題順序不動，新題排在最後。
- 建議全採納：① 8 格從循環中間某一格開始排，不讓「起點不對」洩題；② 加 1 支挑戰題 What are missing?（9 格少 2 個，公布 2 張答案卡）；③ 答案卡加時鐘時間；④ 全部做完一起抽格檢查，再一次換進 Canva。
- 沿用：8 格無空位、時段小字在上／作息大字在下、7–10 秒 3·2·1 倒數加滴答、10 秒公布答案、配樂與翻牌音效、Comic Relief。

## 待確認假設
- ①、③ 為了 9 題一致，**原本 7 題也一起重新輸出**（起點錯開＋答案卡時間），0 點。
- ③ 時間取自 Canva 簡報裡 Shohei 的作息時間（例：take a shower 8:00）；簡報沒有寫到的作息，先列出時間表給老師確認，再輸出。
- ② 挑戰題缺 **Have breakfast＋Take a shower**（一早一晚、不相鄰）；倒數一樣 3·2·1，兩張答案卡左右並排。
- 檔名：p18_missing_get_up、p19_missing_have_breakfast、p20_missing_two。

## 本次不納入
- 新 KIE／Tripo 動作（沿用現有 9 格，0 點）、新配音、改第 2–6 頁影片。

## 一段式需求規格
用 cells/ 現有的 9 格 KIE 大動作，新增第 18 頁（缺 Get up）、第 19 頁（缺 Have breakfast）、第 20 頁挑戰題 What are missing?（缺 Have breakfast＋Take a shower，兩張答案卡）；9 題的 8 格都改成從循環中間某格開始排（每題起點不同），答案卡加 Shohei 的時鐘時間（時間先和老師確認），原本第 11–17 頁 7 題一起重新輸出；全部抽格檢查後，用 Chrome 在 Canva 副本第 17 頁後插入 3 頁。

## 驗收條件
- [ ] 時間表老師確認過。
- [ ] 10 支影片程式檢查：謎底不在格子裡、7–10 秒有 3·2·1 倒數、10 秒公布答案（挑戰題 2 張）。
- [ ] 每題第一格不是 Get up（缺 Get up 那題不靠起點洩題）。
- [ ] Canva 副本第 18–20 頁是新題，後面頁數順延，原檔不動。
