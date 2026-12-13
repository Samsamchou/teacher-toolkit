---
rdq_version: 1
edition: claude-code
task: HWG5 Review 2 全片 v2：字幕不擋人＋加外星人降臨開頭
domain: video
date: 2026-12-13
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 4
  revisions: 0
downstream: self（照 B5_DailyTalk_3D短片_製作流程.md）
---

# RDQ 需求規格：HWG5 Review 2 全片 v2

## 一句話任務
把〈Where Are the Animals?〉v1 改成 v2：字幕不擋人物和動物，開頭加上外星人降臨，五年級沒看過上一部也看得懂。

## 已確認（老師 2026-12-13：1A 2A 3A，建議全加）
- 1A 字幕版畫面縮小到 **84%**，下方留一條深色專用字幕條；全片一起改。
- 2A 開頭放上一部（HWG7 R2 v4）的 **S01–S04**，約 **24 秒**：飛船飛來（旁白 One afternoon, a spaceship comes to Ershui.）→ 降落 → Hi! I'm Zibo! → Hi! I'm Jay. This is Nina.
- 3A 重拍動物跑出來那一鏡：Jay、Nina 站在旁邊，艙門打開，動物從飛船跑出來。先給老師看靜止畫面再拍（Muse 免費，RunPod 約 US$0.05–0.1）。
- 建議① Zibo 加一句 **Oh no! My animals!**（Flow **18 點**，累計 270 → 288／350）。
- 建議② S13 Nina 的兩聲「嗯嗯」換成環境音。
- 建議③ 上一部 HWG7 R2 換成同樣的字幕條，重新輸出，v4 保留。
- 建議④ 「建場景時先空出字幕位置」寫進 B5 流程和共用踩坑規則。

## v2 開頭順序
| 順序 | 畫面 | 台詞 | 來源 |
|---|---|---|---|
| 1 | 飛船飛過稻田 | One afternoon, a spaceship comes to Ershui. | 上一部 S01 |
| 2 | 飛船降落 | — | 上一部 S02 |
| 3 | Zibo 跳出來揮手 | Hi! I'm Zibo! | 上一部 S03 |
| 4 | Jay 介紹自己和 Nina | Hi! I'm Jay. This is Nina. | 上一部 S04 |
| 5 | 艙門打開，動物跑出來，三人嚇一跳 | — | 重拍（Muse） |
| 6 | Zibo 雙手抱頭，看著動物跑遠 | Oh no! My animals! | 新拍（Flow） |
| 7 | 接 v1 的 S02 | Where are you going? | 不變 |

## 待確認假設
- 馬和獅子比艙門大 → 猴子、無尾熊從艙門和斜板跑出來，馬和獅子一開始就在艙門前往外跑。
- 無字幕版維持滿版，不縮小；程式疊的數字、愛心、✗ 兩版都有。
- 自我介紹和 Oh no! My animals! 不放進 Let's Review!。
- 全片約 3 分 10 秒。片尾名單、配樂、音量規格不變。
- S02 之後的鏡頭除了字幕條和 S13 的聲音，畫面不動。

## 本次不納入
- 其他對話鏡重拍；簡報、字卡、學習單、Kahoot（影片定案後再問）。

## 一段式需求規格
在 **tools/2026 AI VIDEOS SENSE BAR/HWG5 Review 2 Daily talk/** 把 v1 改成 v2：開頭接上 **HWG7 Review 2 Daily talk** v4 的 S01–S04（約 24 秒），重拍動物從打開的艙門跑出來的鏡頭（Jay、Nina 在場；Blender 靜幀先給老師看，再用 Muse 拍），新拍 Zibo 說 **Oh no! My animals!**（Flow 18 點，上限 350），再接 v1 的 S02 以後。字幕版整個畫面縮成 84%，下方放專用字幕條，無字幕版維持滿版；S13 後段人聲換成環境音。輸出 1080p＋720p、字幕版＋無字幕版，v1 保留在 final/v1/。HWG7 R2 用同樣字幕條重新輸出，v4 保留。字幕位置規則寫進 B5 流程文件和共用踩坑規則。

## 驗收條件
- [ ] 每一句字幕都不碰到人物、動物和招牌。
- [ ] 開頭看得懂：Zibo 是外星人、動物是他帶來的、跑掉了；Jay 和 Nina 沒有突然消失。
- [ ] 猴子 5、獅子 1、馬 1、無尾熊 1；動物跑的方向和臉的方向一致。
- [ ] 四個檔完整播放、−16 LUFS、台詞逐字正確；Flow 累計 ≤ 288 點（重拍前先問）。
