---
rdq_version: 1
edition: chatgpt-app
task: 3D 賽車做兩版：Godot 回原網站、Three.js 進 Lesson Hub
domain: dev
date: 2026-12-10
status: confirmed
telemetry:
  mode: full
  rounds: 1
  questions: 3
  q4_adopted: 5
  revisions: 0
downstream: self（godot-games skill 供 Godot 版參考）
---

# RDQ 需求規格：3D 賽車兩個正式版

## 一句話任務
用已完成的 13 個 Tripo 模型做兩個 3D 賽車正式版：先做 Godot 版放回原英聽賽車網站，再做 Three.js 版放進 Lesson Hub 當新的答題後小遊戲。

## 已確認
- 順序：**先 Godot 版，再 Three.js 版**。
- **Godot 版** → **remediallsiteingracer.web.app**（網址不變）。保留姓名輸入、四種題庫模式、**答對 5 題玩一回合**、Firebase 成績、教師後台。每回合 **90 秒**（1A）。
- **Three.js 版** → **lesson-hub-v03.web.app/lab**，和 Bowling、Basketball、Baseball、Soccer、Slot Machine 並列，老師可選。**答對 1 題玩一回合，每回合 25 秒**。
- Three.js 版計分（2A）：iPad 回報吃到的星星數，伺服器設每回合上限。
- 課堂進行（3B）：**全班開完才能出下一題，老師可以強制結束**。
- 教師 iPad 試玩同意前，不替換任何正式網站；每次正式部署都另外請教師同意。

## 待確認假設
- Three.js 版每回合上限 → 預設 **30 分**，一顆星 1 分；遊戲分不影響英語成績（同現有遊戲）。
- Three.js 版開放範圍 → 課堂與分配作業都可選（同現有遊戲）。
- 兩版都可選黃車或藍車 → 預設黃車；男孩／女孩賽車手用在開始與結算畫面。
- Godot 版賽道 → 沿用試玩版賽道加長到適合 90 秒；撞障礙物只減速不扣分（同試玩版）。
- 強制結束時 → 已吃到的星星照算。
- 不再花 Tripo 點數；若要改模型（女孩髮色、拱門格子旗）另外報價。

## 已採納建議
- ① Godot 只負責賽車畫面；姓名、題目、Firebase、教師後台沿用原網站程式，成績由 Godot 傳回網頁。
- ② Godot 引擎（約 7 MB）在學生輸入姓名、答題時背景下載，答滿 5 題馬上開跑。
- ③ Lesson Hub 版沿用現有 3D 機制：一堂課只下載一次、太慢自動降畫質，並做簡單 2D 備用版。
- ④ Lesson Hub 版在複本開發，先放測試網址給教師 iPad 試；不動 Lesson Hub 尚未 commit 的修改。
- ⑤ 每回合星星與障礙物排法由伺服器隨機給（需部署 Lesson Hub 伺服器程式 liveV2）。

## 本次不納入
- 改題庫內容、新增題型；彈珠台與單字網站。
- 多人同場競速、排行榜。
- Lesson Hub 其他遊戲的修改。

## 一段式需求規格
用 **sites\racer-proto** 已完成的 **13 個 Tripo 模型**與試玩版手感做兩個正式版。第一個是 **Godot 4 Web** 版：只做賽車畫面，嵌入原網站 **remediallsiteingracer.web.app** 的既有程式（**sites\racer**），保留姓名輸入、四種題庫模式、**答對 5 題玩一回合 90 秒**、Firebase **practiceRecords** 紀錄與教師後台；Godot 引擎在答題時背景預載；先部署測試網址，教師 iPad 試玩同意後才部署到原網址。第二個是 **Three.js** 版：加進 **Lesson Hub（lesson-hub-v03.web.app/lab，專案 hwg7teaching）** 成為新的單人獎勵遊戲，**答對 1 題玩一回合 25 秒**，星星與障礙物排法由伺服器給種子，iPad 回報星星數、伺服器限每回合最多 **30 分**；課堂上全班開完才出下一題、老師可強制結束；沿用 Lesson Hub 的一堂課只下載一次、自動降畫質與 2D 備用；在複本開發、先上測試網址，正式部署（Hosting＋liveV2）另請教師同意。

## 驗收條件
- [ ] Godot 版：測試網址上走完「姓名 → 答對 5 題 → 90 秒賽車 → 成績寫入 Firebase → 教師後台看得到」，教師 iPad 試玩同意後上線原網址。
- [ ] Three.js 版：測試網址上課堂與分配各走一次，答對 1 題玩 25 秒、分數不超過上限、第二回合起不再下載、老師可強制結束。
- [ ] 兩版在教師 iPad 上順暢（平均 50 FPS 以上或自動降畫質後不卡），紀錄寫入 WORK_LOG。
- [ ] 每次正式部署前都有教師明確同意。
