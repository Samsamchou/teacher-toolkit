---
rdq_version: 1
edition: claude-code
task: HWG5 Review 2 Daily Talk（B5 3D 短片，動物大逃跑）
domain: video
date: 2026-12-12
status: confirmed
telemetry:
  mode: full
  rounds: 1
  questions: 4
  q4_adopted: 5
  revisions: 0
downstream: self（照 B5_DailyTalk_3D短片_製作流程.md）
---

# RDQ 需求規格：HWG5 Review 2 Daily Talk

## 一句話任務
照 B5 流程，做一支五年級用的 3D 短片：Zibo 帶一船動物回二水，動物全跑光，大家邊找邊說出 4 句 Daily Talk 和第 3、4 課句型。

## 已確認（老師 2026-12-12：1A、2C、4A，建議五項全採納）
- 1A 故事：動物大逃跑。角色沿用 Jay、Nina、Zibo。
- 2C 句子：**最重要的是 4 句 Daily Talk：Excuse me.／Say cheese!／Take care!／Calm down.**，再加第 3、4 課句型。
- 4A Flow 上限 **350 點**，現在開始（12/12 餘額 397，12/22 21:19 重設）。
- 建議①：動物數量由程式疊 1、2、3，念到才出現；隻數逐格核對。
- 建議②：Blue Street 是藍色路牌，文字用程式貼。
- 建議③：喜歡＝大笑比讚＋愛心；不喜歡＝搖頭後退＋✗。
- 建議④：片尾 Let's Review! 所有句子再播一次。
- 建議⑤：不再試拍 2 鏡；動物跑出艙門那一鏡先用免費的 Muse 試。

## 故事與句子（★＝Daily Talk；台詞順序在劇本階段可微調）
| 鏡 | 說話者 | 台詞 | 畫面動作 | 工具 |
|---|---|---|---|---|
| S01 | — | — | 太空船降落車站廣場，艙門一開，猴子、馬、獅子、無尾熊全跑出來，Zibo 慌張追 | Muse |
| S02 | Zibo | Where are you going? | Jay 已經往一邊跑，Zibo 追著問 | Flow |
| S03 | Jay | I'm going to the library. | Jay 指向獅子跑走的方向 | Flow |
| S04 | Nina | We're going to the supermarket. | Nina 牽著 Zibo，指另一邊的猴子 | Flow |
| S05 | Zibo | How many monkeys are there? | 超市前一排猴子在吃香蕉 | Flow |
| S06 | Nina | There are five monkeys. | Nina 一隻一隻點，程式疊 1–5 | Flow |
| S07 | Nina | ★ Excuse me. | 猴子擋住超市門口，Nina 禮貌請牠們讓路，猴子往兩邊退 | Flow |
| S08 | Jay | There's one lion. | 獅子坐在圖書館前，程式疊 1 | Flow |
| S09 | Jay | ★ Calm down. | 獅子緊張吼叫，Jay 雙手往下壓安撫，獅子慢慢趴下 | Flow |
| S10 | Zibo | Where's the park? | Zibo 轉頭東張西望 | Flow |
| S11 | Nina | It's on Blue Street. | Nina 指著藍色路牌，馬的影子跑過 | Flow |
| S12 | Zibo／Nina | Does he like horses? — Yes, he does. | 公園裡 Jay 摸馬、大笑比讚，愛心 | Flow（兩句同一鏡） |
| S13 | Zibo | Does she like lions? | 獅子走近 Nina，Nina 搖頭後退，✗ | Flow |
| S14 | Jay | No, she doesn't. She likes koalas. | Nina 抱起無尾熊大笑，愛心 | Flow |
| S15 | Nina | ★ Say cheese! | 大家和動物排好合照，閃光 | Flow |
| S16 | Jay | ★ Take care! | 動物回到太空船，Jay、Nina 揮手，Zibo 也揮手 | Flow |
| S17 | — | — | 太空船飛走，兩人揮手 | Muse |

## 待確認假設
- 第 3 題沒有選，依 2C 推定為 3A：4 句 Daily Talk 都放，全部用新情境重拍，不剪上一支片段。
- 4 句 Daily Talk 因為最重要，各自獨占一鏡；片尾 Review 先播這 4 句，每句兩次，第二次後停 3 秒讓學生跟著說，再接其他句子快播。不增加點數。
- 時間與費用：Flow 15 鏡 × 18 ＝ 270 點，留 80 點重拍。RunPod 約 US$1.5–2（目前餘額約 US$2.13，可能不夠，到時先報告）。Tripo 先估 0 點。
- 動物數量：猴子 5、獅子 1、馬 1、無尾熊 1。一鏡主要角色最多 3 個，動物另計；動物太多拍不準時，用鏡位減少入鏡隻數。
- 動物與建築用現成 3D 模型，先檢查近拍品質和能不能換姿勢；不夠用再報 Tripo 價。
- 獅子不兇不咬人，畫面不嚇人；獅子和人保持距離。
- 片名暫定 **Where Are the Animals?**。
- 片長約 2 分半到 3 分鐘；配樂沿用 SF3 主題曲；Comic Relief 卡拉 OK 字幕、上移 56 px；−16 LUFS、配樂低 18 dB；1080p＋720p，字幕版＋無字幕版。
- 超市用原創招牌 SUPERMARKET，不露出真實商標；圖書館沿用二水圖書館外觀。

## 本次不納入
- 課本角色 Iron Boy、Spider Cat 仿作。
- 簡報、字卡、學習單、Kahoot（影片定案後再問）。

## 一段式需求規格
在 **tools/2026 AI VIDEOS SENSE BAR/HWG5 Review 2 Daily talk/** 照 **B5 流程**製作五年級 HWG5 Review 2 短片〈Where Are the Animals?〉：沿用 Jay、Nina、Zibo、太空船與二水場景，演「動物大逃跑」17 鏡；以 **Excuse me.／Say cheese!／Take care!／Calm down.** 四句 Daily Talk 為主，各占一鏡、用新情境，再帶出第 3 課（Where are you going?／Where's the park?）與第 4 課（How many ___ are there?／Does he/she like ___?）句型。Blender（RunPod）渲首尾幀並做穿透與方向檢查，對話鏡用 Flow 影格模式（每鏡 18 點，**上限 350 點**，每批先報點數），動作鏡用 Muse。數字 1–5、藍色路牌、愛心與 ✗ 由程式疊；片尾 Review 先練 4 句 Daily Talk，再快播其他句子。輸出 1080p＋720p、字幕版＋無字幕版。

## 驗收條件
- [ ] 4 句 Daily Talk 各有獨立鏡頭，動作看得出意思。
- [ ] 第 3、4 課句型齊全，台詞逐字正確。
- [ ] 猴子從頭到尾 5 隻、獅子 1 隻，程式數字和畫面一致。
- [ ] 走路方向、穿透、手的數量、角色長相檢查通過。
- [ ] Flow ≤ 350 點；RunPod 機器全部刪除。
- [ ] 4 個輸出檔完整播放，音量與字幕規格符合。

## 紀錄
- 2026-12-12：老師說「可以，照這份開始」→ confirmed。第 3 題依 3A（四句 Daily Talk 全部重拍）執行。
- 2026-12-12：現成動物太寫實不搭 → 老師選 **A 款卡通動物**，同意 Tripo 建模（估 330 點，上限 400 點），取代原假設「Tripo 0 點」。
