---
rdq_version: 1
edition: claude-code
task: HWG5 U04 肯亞 safari 句型情境短片
domain: video
date: 2026-11-30
status: confirmed
telemetry:
  mode: full
  rounds: 1
  questions: 4
  q4_adopted: 5
  revisions: 0
downstream: hybrid-ai-film
---

# RDQ 需求規格：HWG5 U04 肯亞 safari 句型情境短片

## 一句話任務
照 HWG7 U04〈A Day with the Elves〉的做法，做一支約 2.5 分鐘、有開場和結尾的肯亞 safari 英語句型短片。

## 已確認
- 1C：兩支都要，**毛氈版先做完**。毛氈版由另一個工作階段「數字解謎英語學習遊戲」製作，這支不動 `kenya-film/`。
- 2A：日系動漫畫風，沿用 Teddy、Amber、Abu（換 safari 裝），加 Amani 當導遊。
- 3A：**6 隻斑馬在跑**（Teddy：Yes）、**4 隻犀牛在喝水**（Amber：No）、**1 隻獅子在睡覺**（Amani：No，喜歡猴子）。
- 4B：劇情演一輪，每個問句後停 3 秒倒數。
- 加開場（說明我們要去 safari）與結尾句。
- 句型以老師 11/30 指定的三段為準，另加 They're running. / They're ___.；動物都要會動；yes／no 要演清楚。

## 台詞草稿（★＝老師指定句型；⏱＝之後停 3 秒）
| 段 | 說話者 | 台詞 |
|---|---|---|
| 開場 | 旁白 | Teddy, Amber and Abu are in Kenya. |
| | Amani | Hello! I'm Amani. Welcome to Nairobi National Park! |
| | Amani | Let's go on a safari! |
| | Abu | Let's find animals. Let's count! |
| 斑馬 | Amani | ★How many zebras are there? ⏱ |
| | Abu | ★Let's count. ★There are six zebras. |
| | Amber | ★They're running. |
| | Amani | ★Does he like zebras? ⏱（Teddy 大笑、雙手比讚） |
| | Abu | ★Yes, he does. |
| 犀牛 | Amani | ★How many rhinos are there? ★Can you count? ⏱ |
| | Teddy | ★They're drinking water. |
| | Abu | ★There are four rhinos. |
| | Amani | ★Does she like rhinos? ⏱（Amber 搖頭、雙手交叉、後退） |
| | Teddy | ★No, she doesn't. |
| 獅子 | Teddy | ★Look! How many lions are there? ⏱ |
| | Amber | ★It's sleeping. |
| | Abu | ★There is one lion. |
| | Teddy | ★Does she like lions? ⏱（Amani 搖頭、雙手交叉、後退） |
| | Abu | ★No, she doesn't. She likes monkeys.（樹上猴子擺盪，Amani 笑） |
| | Amber | （對獅子揮手）Bye, lion. ★Take care. |
| 結尾 | Amani | Six zebras, four rhinos and one lion! |
| | Teddy | What a great safari! Thank you, Amani! |
| | Amani | See you next time in Kenya! |
| | 旁白 | Goodbye, Kenya! |

- 11/30 文字稿核准；S06、S11 數字由 Abu 唸出（One, two, three…），答句用畫外音、畫面留在動物或反應上。最終台詞以 `文字稿_v1.html`／`shots.json` 為準。

## 已採納建議
- ① 首幀鎖隻數、動物不出畫面，程式疊 1、2、3，生成後逐格數。
- ② Yes 大笑比讚＋綠勾愛心；No 搖頭交叉後退＋紅叉。
- ③ Colab 要不到機器就全片改 KIE。
- ④ 先交斑馬段試片；KIE 上限 **1,200 點**（11/30 餘額 2,219.3），每批回報。
- ⑤ 字幕版＋聽力版，Comic Relief 卡拉 OK 大字、字幕上移，1080p＋720p；文字稿先放 Google 文件核准再生圖。

## 待確認假設
- 標 ★ 以外的句子是 Claude 起草，老師可改。
- 數數鏡頭的答案數字在倒數之後才出現，倒數時不疊數字。
- 睡覺的獅子用呼吸起伏、尾巴輕甩、耳朵抖動表現「會動」。
- 一鏡一位說話者；配音 VoxCPM2 0.8 倍，沿用原片三人的聲音，Amani 用新的女孩聲；要不到 Colab 時改 KIE 配音。
- 網路查證：獅子、斑馬、犀牛在 Nairobi National Park 有資料支持；猴子畫成長尾猴（vervet monkey），資料說牠們多在公園河邊的樹林，所以畫在樹上。
- 專案資料夾 `tools/2026 AI VIDEOS SENSE BAR/HWG5 U04 KENYA SAFARI FILM/`。

## 本次不納入
- 跟讀一輪、學習單、Kahoot、網站變更、手機版。

## 一段式需求規格
在 **tools/2026 AI VIDEOS SENSE BAR/HWG5 U04 KENYA SAFARI FILM** 做一支約 **2.5 分鐘**、16:9 的日系動漫英語短片：Teddy、Amber、Abu 穿 safari 裝，由肯亞同學 **Amani** 帶去 **Nairobi National Park**；開場介紹 safari，接 **6 隻斑馬在跑**、**4 隻犀牛在喝水**、**1 隻獅子在睡覺** 三段，每個問句後停 **3 秒**倒數，Yes／No 用角色動作與圖示演清楚，最後有結尾句；動作鏡用 KIE Seedance，對話鏡用 Colab H3（要不到就 KIE），KIE 上限 **1,200 點**；先交文字稿核准，再交斑馬段試片，再做全片；輸出字幕版＋聽力版、1080p＋720p。

## 驗收條件
- [ ] 文字稿 Google 文件核准，★句型一句不少。
- [ ] 斑馬段試片：逐格都是 6 隻、都在跑，Yes 看得清楚。
- [ ] 全片三段隻數正確、動物都在動、No 看得清楚。
- [ ] 字幕版＋聽力版老師定案。
