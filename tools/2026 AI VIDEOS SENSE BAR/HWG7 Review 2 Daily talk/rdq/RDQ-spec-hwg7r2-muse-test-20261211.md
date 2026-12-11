---
rdq_version: 1
edition: chatgpt-app
task: S17、S10 改用 Meta AI 影片功能試拍
domain: video
date: 2026-12-11
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 5
  revisions: 0
downstream: self（Chrome 操作 Meta AI＋flow-video 對照）
---

# RDQ 需求規格：HWG7 Review 2 試拍改用 muse（Meta AI）

## 一句話任務
用 Meta AI 網站／App 內建的影片功能（muse），以 Blender 靜幀當首幀試拍 S17、S10；同時用 Flow 拍同兩鏡對照，過了就整部改用 muse。

## 已確認
- 工具＝Meta AI App／網站內建影片功能（1C）。
- S10 聲音：muse 只做畫面（嘴巴動），台詞用 Flow @語音另外配，再合成（2B）。
- 範圍：兩鏡試過就整部改用 muse；原 Flow 450 點上限改成 muse 預算，數字之後再定（3B）。
- 首幀來源：S17＝`renders/blender/s17a.png`（結束幀 s17b）；S10＝今天重渲、Jay／Zibo 碰椅子 0 的 s10a（結束幀 s10b）。
- 我開 Chrome 操作，老師遠端；字幕 Comic Relief、往上 56 px，配樂 −18 dB。

## 待確認假設
- Meta AI 若要登入 Meta／Facebook 帳號 → 由老師在 Chrome 自己登入，我不碰密碼。
- muse 若是免費額度 → 照用；若要付費或扣點 → 停下報價。
- 片長 → 先用最短秒數（約 4–5 秒）。
- S10 對嘴：Flow 語音套在 muse 畫面上，嘴型只求「說話中」不求逐字對齊 → 對不準再討論。
- muse 的預算上限 → 兩鏡試完、看到實際扣點後再定。

## 已採納建議
- ① 同兩鏡也用 Flow 拍對照（約 30–40 Flow 點，送前報點）。
- ② muse 若只吃首幀：S17 只放 s17a，提示詞寫人群跑近停在三人面前；結束位置不保證，可能多抽。
- ③ Jay、Zibo 定裝圖一起上傳（若支援多張參考圖）。
- ④ 先最短秒數、最低畫質，過了再升級。
- ⑤ 任何付款、儲值、扣點畫面一律停下報價，等老師說好。

## 本次不納入
- 整部片的 muse 正式拍攝（等兩鏡比較結果）。
- S10 以外鏡頭的配音。

## 一段式需求規格
在 **HWG7 Review 2 Daily talk** 專案，等 S10 重渲通過（BENCH Jay 0、Zibo 0）後，用 Chrome 開 **Meta AI 影片功能（muse）**，以 **s17a.png** 試拍 **S17**（三人轉身、一群小朋友舉著手機從廣場另一頭衝過來停在三人面前，無對白），以 **s10a.png** 試拍 **S10**（Jay 坐長椅滑平板、螢幕光照在臉上，Zibo 站椅上湊近看；只有 Jay 開口）；能放結束幀就放 s17b／s10b，可上傳參考圖就附 Jay、Zibo 定裝圖；最短秒數、低畫質先試。同兩鏡用 **Google Flow** 各拍一次當對照（送前報點）。S10 台詞 *I surf the Internet in my free time.*（Jay，劇本 v1）用 **Flow @語音**配，疊到 muse 畫面合成。兩邊成品並排給老師比較，老師選定後整部改用 muse，再訂 muse 預算。

## 驗收條件
- [ ] muse S17、S10 各 1 支，角色臉、服裝與 Blender 首幀一致，沒有多出人物、肢體穿透或變形。
- [ ] Flow 對照 S17、S10 各 1 支，送出前已報點數。
- [ ] S10 合成版：Jay 的 Flow 語音疊在 muse 畫面上，台詞清楚可聽、說話時嘴巴在動。
- [ ] 並排比較檔交給老師，並回報 muse 實際扣點或是否免費、能否放結束幀。
