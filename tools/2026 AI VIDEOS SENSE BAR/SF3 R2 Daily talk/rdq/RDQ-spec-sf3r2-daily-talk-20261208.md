---
rdq_version: 1
edition: claude-code
task: SF3 Daily talk 第二集影片＋配套教材
domain: video
date: 2026-12-08
status: confirmed
telemetry:
  mode: full
  rounds: 1
  questions: 4
  q4_adopted: 5
  revisions: 1
downstream: flow-video（影片）→ 9 張圖句子卡
---

# RDQ 需求規格：SF3 R2 Daily Talk（第二集）

## 一句話任務
接續〈A Sunday with Grandma〉，做第二集「到水鈴家喝下午茶、玩遊戲」英語短片，影片定案後做 9 張圖句子卡。

## 已確認
- 2026-12-08 老師確認規格卡（confirmed）。
- 11 句必含台詞：How are you? I'm fine.／How are you? I'm OK.／Good job.／Try again.／Welcome.／It's tea time.／Please help yourself.／Good afternoon.／Hurry up.／Come here.／Let's play.
- 路線 **1C**：Codex CLI 生定妝照與首幀，Google Flow 拍影片和原生配音；不用 Colab H3。
- 角色 **2A**：Ken、Allen、**圳寶**、**水鈴**（第一次出場）。
- 場景 **3A**：到水鈴家作客，順序是 Good afternoon → Welcome → How are you ×2 → It's tea time／Please help yourself → Let's play → 院子遊戲（Try again／Good job）→ Hurry up／Come here。
- 畫風 **4B**：全部 **3D 公仔風**；Ken、Allen 也依原角色重做成 3D 公仔版。
- 沿用第一集偏好：英文字幕 Comic Relief 卡拉 OK 大字、字幕上移、配樂很小聲（第一集 MUSIC_DB −10）、片尾範本；字幕版＋無字幕版，1080p＋720p。

## 已採納建議
- ① Good afternoon 開場：程式疊時鐘（下午 3 點）＋afternoon 字卡（改 `day_weather.py`）。
- ② 兩組 How are you 分給不同人回答（I'm fine. 和 I'm OK. 是不同角色）。
- ③ 遊戲是丟沙包或丟球進籃子：沒進說 Try again，進了說 Good job。
- ④ 先做 **2 鏡試片**（約 50 點）確認語音、咬字、角色一致，再拍全片。
- ⑤（老師 12/08 修改）影片定案後**只做 9 張圖句子卡**：Good job.／Try again.／Welcome.／It's tea time.／Please help yourself.／Good afternoon.／Hurry up.／Come here.／Let's play.（兩組 How are you 不做卡）。

## 待確認假設
- Flow 原生語音沒辦法像 VoxCPM2 一樣調成 0.7 倍 → 預設提示詞要求慢慢說；試片太快時，整段影片連聲音一起放慢到約 0.85 倍，嘴型才不會脫節。
- Allen 是男孩聲 → 預設在 Flow 挑最年輕的男聲；不夠像就試片時換音色。
- Flow 的 @語音 只能用在「素材」模式（Omni 1.2 Flash）→ 有台詞的鏡頭用素材模式，沒台詞的動作鏡用影格模式。
- Flow 點數 → 約 20 鏡 × 約 24 點 ≈ 500 點，加重抽上限 **700 點**（目前 1,050 點，12/22 重設）；超過要先問老師。
- 片名預設為 **Tea Time at Shuiling's**，劇本關卡時再確認。

## 本次不納入
- Colab H3、VoxCPM2 配音、KIE Seedance。
- 阿嬤、爸爸出場。
- 上傳 YouTube、commit（影音一律不入庫）。
- 學習單、Kahoot、簡報、教案（老師 12/08 決定只做圖句子卡）。

## 一段式需求規格
在 **G:\我的雲端硬碟\teacher-toolkit\tools\2026 AI VIDEOS SENSE BAR\SF3 R2 Daily talk\** 製作 SF3 Daily talk 第二集英語短片。角色是 **Ken、Allen、圳寶、水鈴**，全部 3D 公仔風（Ken、Allen 依第一集 `characters/` 重做成 3D 公仔版，圳寶、水鈴依原 3D 版）。故事：下午到水鈴家作客，依序是 Good afternoon（程式疊下午 3 點時鐘）→ Welcome → 兩組 How are you（分別由不同角色回答 I'm fine. 和 I'm OK.）→ It's tea time／Please help yourself → Let's play → 院子丟沙包進籃子（沒進 Try again、進了 Good job）→ Hurry up／Come here。11 句必含台詞一字不改。流程：劇本表給老師確認 → Codex CLI 生 3D 公仔定妝照和首幀，逐張給老師看 → Flow 先拍 **2 鏡試片**（約 50 點）→ 老師同意後再拍全片（上限 **700 點**，每次送影片前報點數）→ ffmpeg 組裝（Comic Relief 卡拉 OK 字幕、上移 56 px、配樂 −18 dB／−16 LUFS 且說話時壓低、片尾範本）→ 交字幕版＋無字幕版 1080p＋720p。影片定案後只做 **9 張圖句子卡**（Good job.／Try again.／Welcome.／It's tea time.／Please help yourself.／Good afternoon.／Hurry up.／Come here.／Let's play.），圖用影片裡的 3D 公仔畫面，交可編輯 .pptx＋.pdf；不做學習單、Kahoot、簡報、教案。

## 驗收條件
- [ ] 11 句台詞全部出現且念對，字幕與聲音同步，男孩聲不成熟。
- [ ] 四個角色在每一鏡都是同一個 3D 公仔造型，沒有多出來的人。
- [ ] Flow 點數總用量 ≤ 700，每批都回報過。
- [ ] 1080p＋720p（字幕版、無字幕版）＋9 張圖句子卡（.pptx＋.pdf）交到 R2 資料夾。
