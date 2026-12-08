---
rdq_version: 1
edition: chatgpt-app
task: SF3 L04 剪影秀 v2：真手慢動作＋皮影同步
domain: video
date: 2026-12-08
status: confirmed
confirmed: 2026-12-08
supersedes: RDQ-spec-hand-shadow-animals-20261207.md（片段結構與 2B 靜態圖做法；其餘仍有效）
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 5
  revisions: 0
downstream: self（Codex 關鍵圖＋KIE Kling 4.0 關鍵幀影片＋程式逐格剪影）
---

# RDQ 需求規格：SF3 L04 雙手動物剪影秀 v2（dog v1 退件後）

## 一句話任務
dog 改成「真手連續慢動作、左剪影同步」的皮影戲版，通過後照同一流程做其他 7 支＋合輯。

## 已確認
- dog v1 不通過（2026-12-08）。新順序：① 慢動作 9–11 秒 → ② "What animal do you have?" ＋倒數 3 秒 → ③ 汪汪＋"I have a dog." → ④ 4 步驟（左剪影右真手＋英文字卡）→ ⑤ Real World 1 張照片與剪影交替。
- 1A：先播完慢動作，學生邊看邊猜；播完才問 "What animal do you have?"＋倒數。
- 2A：從**兩手張開的空手**開始 → 第 1 步拳頭 → 第 2 步手放上去 → 最終手勢拇指豎起 → **最後做狗叫「汪汪」的手勢**（小指下巴張合）。
- 3A：KIE **Kling 4.0 Keyframe To Video**，關鍵幀依序：空手 → dog_s1 → dog_s2 → dog_final_a → 張嘴 → dog_final_a。
- 左剪影＝同一支影片逐格去背，右真手動、左剪影跟著動。

## 待確認假設
- 新生 2 張 Codex 關鍵圖：空手起始圖、張嘴圖（由 dog_final_a 改）。
- 慢動作約 11 秒（含最後汪汪手勢），影片本身不出聲；② 期間剪影停在最終手勢；③ 重播汪汪手勢那幾秒，配上叫聲。
- ④ 每一步先播到該姿勢再停住，約 6 秒；第 4 步播汪汪手勢。
- 片尾照舊：單字＋出處（照片、叫聲、配樂、手部影片為 AI 生成）。每支約 55–65 秒。
- Kling 單價還沒查；試拍前先報點數。

## 已採納建議
- ① 4 步驟也用慢動作影片的片段（停在各姿勢上）　② 先用最低解析度試拍 dog 一支、報點數，通過才拍正式版
- ③ 剪影逐格去背後再讓邊緣變穩　④ Real World 照片與剪影來回切換 3 輪，每次約 2 秒
- ⑤ 每種動物 KIE 點數上限 300 點，超過先問

## 本次不納入
- 「Your turn!」片尾倒數（維持 `YOUR_TURN=False`）；簡報、字卡、學習單、Kahoot；中文字幕、手機版。

## 一段式需求規格
重做 **SF3 L04 dog** 剪影秀。先用 Codex 補 **空手起始圖**和**張嘴圖**，再用 KIE **Kling 4.0 Keyframe To Video** 依序串 **空手 → 拳頭 → 手放上去 → 拇指豎起 → 張嘴 → 閉嘴**，生成約 **11 秒**白底真手連續動作；先用最低解析度試拍並報點數，老師通過才拍正式解析度。每種動物 KIE 上限 **300 點**。影片逐格去背成黑色剪影並讓邊緣變穩：左剪影右真手同步播放。成片順序：① 慢動作 → ② 配音 **"What animal do you have?"**＋倒數 3 秒 → ③ 汪汪手勢配 CC0 叫聲＋**"I have a dog."** → ④ 4 步驟片段＋英文字卡 → ⑤ Real World：1 張照片與剪影來回切換 3 輪 → 片尾單字＋出處。Comic Relief、字幕往上 56 px、配樂 −18 dB／−16 LUFS、1080p＋720p，存 **`output/SF3 L04 Animals/renders/dog/`**（v2）。dog v2 通過後，其他 7 支照同一流程做，最後做合輯。

## 驗收條件
- [ ] 慢動作中右手每 0.25 秒抽一格都是兩隻手、每隻 5 指，沒有變形；左剪影和右手同一格同步
- [ ] 前 11 秒和 ② 都不出現答案（字、聲音）；③ 的叫聲和張嘴同時
- [ ] Real World 只有 1 張照片，與剪影切換 3 輪
- [ ] KIE 試拍點數先報給老師；dog v2 通過才做其他 7 支
