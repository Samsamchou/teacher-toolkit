---
rdq_version: 1
edition: chatgpt-app
task: 2D 朗讀版放上 talktofriends，學生用 iPad 跟讀
domain: dev
date: 2026-12-04
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 5
  revisions: 0
downstream: self
---

# RDQ 需求規格：Christmas story read aloud（學生跟讀網頁）

## 一句話任務
把 2D 朗讀版 v1.1 播放器改成 iPad 能順利使用的學生版，放上 talktofriends-6b58d.web.app，首頁和 festivals 頁都加入口。

## 已確認
- 內容＝2D 朗讀版 v1.1 定案版（24 句，每句：第一次配音＋卡拉 OK → Your turn → 第二次無聲讓學生念）。
- 學生用 **iPad**（1A）。
- 入口放 **festivals 頁＋首頁 Class Activities 兩邊**（2C）。
- **不錄音**，只跟著念（3A）。
- 只部署 hosting；部署前先在 C 槽 build 未改版本、比對線上 assets 檔名，一致才部署。

## 已採納建議
- ① 一句一句下載：網頁＋素材資料夾，第一句下載約 2 MB 就能開始，播放時先抓下一句。
- ② 轉 iPad 一定能播的格式：影片 MP4（H.264、**720p**、短關鍵格間隔方便跳轉），聲音 AAC（m4a）。
- ③ 觸控按鈕：畫面上 ◀ 上一句、▶ 下一句、⏸ 暫停；手動模式點畫面＝下一步。鍵盤快捷鍵保留。
- ④ 學生版預設：手動模式、第二次「慢 ×2」、上方按鈕不自動隱藏。
- ⑤ 流量提醒：做了 ①② 後一台約 50 MB 以內；超過每月免費額度約 US$0.15／GB。

## 待確認假設
- 網址 → **/festivals/christmas-story-read-aloud/**。
- 入口卡片 → 🎄 **Christmas story read aloud**，小字「看故事、跟著念 / Watch and read along」。
- 不用登入、不記錄學生資料；有連結的人都能開。
- 配樂預設開（音量照定案版）；老師用的 1080p 單檔播放器 `player-full.html` 不動。

## 本次不納入
- 錄音、AI 評分、老師後台、學號登入。

## 一段式需求規格
從 **2026 Christmas/engine/player2d.html** 做學生網頁版，輸出到 **monster-in-my-mind-site/public/festivals/christmas-story-read-aloud/**（index.html＋assets/），素材來自 2D 朗讀版 **v1.1** 定案素材 `renders/2d/full/assets/`：影片片段轉 **720p H.264 MP4**、配音／配樂／音效轉 **AAC m4a**、字型與小圖照搬；播放器改成**一句一句載入**（當句＋下一句），加 **◀ ▶ ⏸ 觸控按鈕**與「點畫面＝下一步」，預設**手動、第二次慢 ×2、按鈕常駐**；首頁 Class Activities 與 festivals 頁各加 🎄 **Christmas story read aloud** 卡片連到該網址；firebase.json 為 mp4／m4a 加快取標頭；**只部署 hosting**，部署前比對線上版本；不錄音、不登入、不收學生資料。

## 驗收條件
- [x] 本機瀏覽器（平板尺寸、觸控模擬）用按鈕從頭跑完 24 句，沒有主控台錯誤；第一句開始前下載量 ≤ 3 MB；整個資料夾 ≤ 60 MB。（12/04：0 錯誤；開始前 2.47 MB；45.4 MB）
- [x] 正式站首頁和 festivals 頁都看得到卡片，點進去能播放；其他活動（Monster、Thankful Card、World Routines、Safari）照常開啟。（12/04 晚上部署 hosting 後讀回通過）
- [ ] 老師用 iPad 實機試一次：能開始、觸控換句、聲音和第二次跟讀正常（我無法代測）。
