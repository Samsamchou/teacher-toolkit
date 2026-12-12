---
rdq_version: 1
edition: chatgpt-app
task: 補 S10「I surf the Internet in my free time.」的想像畫面 I4
domain: video
date: 2026-12-12
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 4
  revisions: 0
downstream: self（Blender／RunPod＋Muse＋程式疊螢幕＋assemble.py）
---

# RDQ 需求規格：I4 上網的想像畫面

## 一句話任務
在 S10 答句後插入約 3.5 秒的想像畫面：Jay 在房間用筆電上網，學生看得到網頁在捲動。

## 已確認
- 1A：Jay 白天在房間書桌用筆電，鏡頭在他斜後方，看得到螢幕。
- 2A：先用 Muse 免費拍，拍不好再用 Flow 的 18 點（用前先問老師）。
- 3A：搜尋列打「dolphins」，往下滑出海豚圖片和影片。

## 已採納建議
- ① 螢幕內容用程式疊上去，鏡頭固定不推近。
- ② 不出現真實網站的名稱或商標。
- ③ 加滑鼠點擊和捲動音效。
- ④ 先給老師看一張靜止畫面，通過再拍。

## 待確認假設
- Jay 穿一樣的藍外套、反戴藍帽；房間用 Nina 房間的做法，換成藍色系布置和海報。
- 筆電旁有滑鼠，Jay 右手握滑鼠、左手放桌上。
- 螢幕上的字只有搜尋列的 dolphins，用 Comic Relief；海豚圖用 Codex 生成。
- 白色暈邊、淡入淡出同 I1–I3；沒有台詞、沒有字幕、沒有時鐘。
- S10 原本的長椅畫面不改；Review 快播也不加想像畫面（I1–I3 也沒有加）。

## 本次不納入
- 重拍 S10、衝浪搞笑版、二水地圖。
- 其他鏡頭的修改（v2 回饋若有，另外處理）。

## 一段式需求規格
HWG7 Review 2 Daily Talk 補一個想像畫面 **I4**，接在 **S10**「I surf the Internet in my free time.」後面，約 **3.5 秒**，樣式同 I1–I3（白色暈邊、淡入淡出、只有音效）。Blender 新做 **Jay 的房間**（白天、書桌、筆電、滑鼠），鏡頭固定在 Jay 斜後方，看得到側臉和整個螢幕；過穿透檢查後，**先給老師看一張靜止畫面**。通過後用 **Muse**（免費）拍 Jay 移動滑鼠、看螢幕微笑，拍不好才用 **Flow 18 點**（用前先問）。螢幕內容用程式疊上：搜尋列打 **dolphins**，頁面往下捲出海豚圖片和影片，不出現真實網站或商標。加滑鼠點擊、捲動音效。最後重跑 assemble.py 輸出全片 **v3**（約 2:47）。RunPod 約 **US$0.1**。

## 驗收條件
- [ ] 不看字幕也看得出 Jay 在上網：搜尋列的 dolphins 清楚可讀，頁面有捲動。
- [ ] 螢幕內容貼合筆電螢幕、不飄動，沒有亂碼字、沒有真實商標，手不穿過滑鼠和桌子。
- [ ] I4 沒有人說話，有滑鼠聲；Jay 的外型和前後鏡一致。
- [ ] 老師先看過靜止畫面才拍動作。
- [ ] 全片 v3 的字幕、Review、片尾都正常。
