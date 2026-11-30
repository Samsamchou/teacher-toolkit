---
rdq_version: 1
edition: chatgpt-app
task: 肯亞 There is／There are 句型桌上微縮影片
domain: video
date: 2026-11-29
status: confirmed
telemetry:
  mode: full
  rounds: 1
  questions: 4
  q4_adopted: 5
  revisions: 0
downstream: self
---

# RDQ 需求規格：肯亞 There is／There are 句型影片

## 一句話任務
以 Safari Count 肯亞站（Nairobi National Park）為情境，做一支約 2.5 分鐘的桌上微縮毛氈風句型影片，練 There are ___ ___. / There is ___ ___. / There's ___ ___.

## 已確認
- 畫風：網站情境動畫的毛氈桌上微縮（Blender 只在 Colab 渲染）。
- 三個角色：女生旅人、男生旅人、肯亞同學 Amani；**重做 T-pose 毛氈 3D 模型＋Tripo 綁骨架**，手會動作，嘴巴貼張閉嘴圖對嘴（〈Alone〉做法）（3A）。
- 三組動物各一種動作：**6 隻斑馬在跑**、**4 隻犀牛在喝水**、第三組吃東西（1A）。
- 固定句（老師指定）：
  - 女生：Look! There are six zebras. / They're running.
  - 男生：There are four rhinos over there. / They're drinking some water.
  - Amani：There is one lion. / It is sleeping. ＋ There's one monkey. / It's eating a banana.（2A，老師改成 monkey）
- 結構：開場情境引導 → 斑馬 → 犀牛 → 獅子 → 猴子 → 跟讀一輪（每句留停頓）→ 結尾句（4A）；可超過 2 分鐘。

## 已採納建議
- ① 字幕版＋聽力版；英文字 Comic Relief、字幕往上 56 px；1080p＋720p。
- ② 動物沿用現有肯亞模型（斑馬 Walk 加快成跑、犀牛／低頭喝水、獅子躺姿、狒狒坐姿＋程式香蕉）。
- ③ 文字稿放 Google 文件。
- ④ 正式渲染前先交 1 段試片（斑馬段）確認手與嘴；Colab 全片預估 3–5 單位，每批回報。
- ⑤ 角色分工如上，Amani 開場說 Welcome。

## 待確認假設
- 配音沿用網站聲音（edge-tts：女生 Jenny、男生 Christopher +50Hz、Amani Ana），速度 0.88 倍。
- ⚠️ 11/30 更正：3A 是依「現有模型沒有骨架」選的，這句話錯了（都有 65 骨），角色做法待老師重新決定；Shh!、Look up! 是 Claude 加的，不是老師的固定句。
- 「monkey」畫面用肯亞狒狒坐姿模型（狒狒是猴子的一種），手拿香蕉。
- 獅子用第 2 版躺著的母獅；「sleeping」用閉眼貼圖或頭低下＋呼吸起伏。
- Tripo 3 個角色約 240 點；目前餘額可能只有 130 點，**開始建模前要老師先補點**。
- 開場與結尾句照下方文字稿草稿，老師可改。

## 本次不納入
- 新動物、新地點、Kahoot／學習單、網站變更。

## 一段式需求規格
做一支約 **2.5 分鐘**、毛氈桌上微縮風的肯亞句型影片：場景 **Nairobi National Park**，三個 Tripo 骨架角色（女生旅人、男生旅人、**Amani**）手會動、嘴巴對嘴；依序為開場引導、**6 隻斑馬在跑**（女生：Look! There are six zebras. They're running.）、**4 隻犀牛在喝水**（男生：There are four rhinos over there. They're drinking some water.）、**1 隻獅子在睡覺**（Amani：There is one lion. It is sleeping.）、**1 隻猴子在吃香蕉**（Amani：There's one monkey. It's eating a banana.）、跟讀一輪（每句停頓）、結尾句；字幕版＋聽力版、Comic Relief 字幕上移 56 px、1080p＋720p；先交斑馬段試片確認，再渲染全片。

## 驗收條件
- [ ] Google 文件文字稿老師核准。
- [ ] 三個角色 T-pose 模型與骨架檢查圖通過（雙手張開、手會動）。
- [x] 斑馬段試片：手勢、對嘴、6 隻斑馬在跑都正確（2026-11-30 老師：可以，做全片）。
- [x] 全片字幕版＋聽力版老師定案（2026-11-30，片長 2:01）。
