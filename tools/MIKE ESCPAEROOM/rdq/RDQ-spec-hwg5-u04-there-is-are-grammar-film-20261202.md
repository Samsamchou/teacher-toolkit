---
rdq_version: 1
edition: chatgpt-app
task: HWG5 U04 There is／There are 文法教學動畫
domain: video
date: 2026-12-02
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 5
  revisions: 0
downstream: self（照總覽 A7 畫風 H＋kenya-film 引擎）
---

# RDQ 需求規格：HWG5 U04 There is／There are 文法教學動畫

> 2026-12-02 老師確認（1A、2A、3A，QUIZ 4 題由老師指定，建議 ①–⑤ 全部採納）。**12/03 起才正式動工。**

## 一句話任務
用 Safari Count 已建好的動物模型與桌上微縮場景，做一支 There is／There are 文法教學動畫：三個情境鏡頭 → 三句放大對照 → 動態文法教學（數數決定 are／is）→ There's 合體 → 跟讀 → QUIZ TIME 4 題。

## 已確認
### 內容（老師參考圖 4 張，`There are there is grammar/`）
- **目標句**：There are five koalas.／There's one lion. ＝ There is one ___.
- **① 三個鏡頭依序出現**
  1. Ken 和同學玩棒球傳接球，Ken 把球投向同學。Ken：Look! The ball is over **there**.
  2. 5 隻無尾熊**分別**在 2 棵樹上爬。Ken：Look! **There are** five koala**s**.（-s 圈起來）
  3. 大樹下 1 隻獅子在睡覺。Ken：Be quiet. **There is** one lion.
- **② 三句放大**：over there＝「那裡」；There are…＝「有…」；There is…＝「有…」（紅字）。
- **③ 動態文法教學**：先出 five koalas、one lion 靜態圖 → 數 5 隻，「5＞1 複數」→ There ___ five koalas. 箭頭填 **are** → 要說 There are five koalas.；數出 1 隻 lion，「單數＝1」→ There ___ one lion. 箭頭填 **is**。

### 老師的選擇
- **1A 動畫類型**：畫風 H 桌上微縮毛氈（Blender 只在 Colab）；情境鏡頭用 3D，放大句、填空、箭頭、計數用程式文法板疊在 3D 畫格上。
- **2A 人物**：新做毛氈風 **Ken**（Codex 參考圖，以二水小行星 Ken 外觀為準 → Tripo H3.1＋Auto Rig，約 75 點）；同學沿用 `traveler_boy`（0 點）。嘴巴用 kenya-film 的 face_proj 貼片法（不程式畫嘴）。
- **3A QUIZ TIME**：每題先播定案動物鏡頭 → 出現 There ___ ___ ___. → 倒數 5 秒 → 揭曉整句（紅字 are／is、's）。
- **QUIZ 4 題（老師指定）**
  1. There are six horses. → `japan_horses`（v1，6 匹白色迷你馬）
  2. There are seven monkeys. → `india_monkeys`（v1，7 隻葉猴）
  3. There is one rhino. → `kenya_rhino`（v1）
  4. There's one tiger. → `v2_japan_tiger`（v2）

### 已採納建議
- ① **There is → There's 合體動畫**（is 縮成撇號），放在文法教學後。
- ② **QUIZ 用定案畫格重新合成**（`tabletop/qa/<run>/tout`），不重渲，0 Colab；不帶原本的答句旁白，揭曉時才配音。
- ③ **跟讀一輪**：三句（The ball is over there.／There are five koalas.／There is one lion.）各一次，每句留停頓。
- ④ **先交無尾熊段試片**（含 are 填空動畫），老師核准再做全片。
- ⑤ **保留逐句時間軸** `timeline.json`（以後切 Kahoot／簡報）。

## 片子結構（預估約 2:45–3:15）
開場 → ①三鏡頭（傳接球、無尾熊、獅子）→ ②三句放大 → ③are 文法動畫 → is 文法動畫 → There's 合體 → 跟讀一輪 → QUIZ TIME 4 題 → 結尾。

## 待確認假設（老師沒改就照這樣）
- ⚠️ 獅子句參考圖①寫 **Be quiet.**、②寫 **Look!** → 全片統一用 Be quiet.（獅子在睡覺）。
- 字幕版＋聽力版；英文 Comic Relief、字幕往上 56 px；只交 1080p＋720p。
- 配音 edge-tts：Ken＝Christopher（+50Hz、−12%，同網站男生）；文法講解與 QUIZ 揭曉＝Jenny（−12%）；中文只出字卡（那裡、有…、複數、單數），不配中文語音。
- 傳接球場景在同一張桌上世界的草地（Safari 公園入口旁）。球用程式做；手套若需要再報 Tripo 點數；手指不穿球（踩坑規則 §23）。
- 無尾熊沿用 `australia_koala_a／b` 停格爬樹，2 棵樹分 2＋3 隻；獅子用 `australia_lion_rest` 或 kenya-film `kf_lion_sleep`，加呼吸起伏。
- 文字稿放 Google 文件給老師核准後才配音。

## 本次不納入
- 簡報、Kahoot、學習單、圖字卡（教材規則 v2 其他教材另開任務）。
- 網站變更、新動物模型。

## 花費預估（開工時每批再報）
- Tripo：Ken 約 75 點（手套另計 55，視需要）。
- Colab：新拍 3D 鏡頭約 25–35 秒 → 約 3–5 單位（試片約 1–1.5）；文法板、放大段、QUIZ 0 單位。
- KIE、OpenAI：0。

## 一段式需求規格
做一支約 **3 分鐘**、畫風 H 桌上微縮毛氈的 HWG5 U04 There is／There are 文法教學動畫：新做毛氈 Ken（Tripo 骨架、貼片對嘴）＋同學 traveler_boy；三個 3D 情境鏡頭——傳接球（Look! The ball is over there.）、5 隻無尾熊分在 2 棵樹上爬（Look! There are five koalas.）、大樹下 1 隻獅子睡覺（Be quiet. There is one lion.）；接著三句放大（there＝那裡、There are／There is＝有…）、程式文法板數數填空（5＞1 複數 → are；1 單數 → is）、There is → There's 合體、三句跟讀；最後 QUIZ TIME 4 題用定案 Safari 鏡頭重新合成（six horses、seven monkeys、one rhino、There's one tiger），每題 There ___ ___ ___. 倒數 5 秒再揭曉；字幕版＋聽力版、Comic Relief、字幕上移 56 px、1080p＋720p、保留 timeline.json；先交無尾熊段試片，核准後做全片。

## 驗收條件
- [ ] 文字稿（Google 文件）老師核准。
- [ ] 毛氈 Ken T-pose 參考圖與骨架檢查（雙手張開、十指、手會動）通過。
- [ ] 試片（無尾熊段＋are 文法動畫）老師核准：5 隻分在 2 棵樹、手不穿樹幹、填空動畫清楚。
- [ ] 全片字幕版＋聽力版老師定案。
