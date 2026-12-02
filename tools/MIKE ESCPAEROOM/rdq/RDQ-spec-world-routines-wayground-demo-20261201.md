---
rdq_version: 1
edition: chatgpt-app
task: 世界作息之旅 I 版課前示範 6 站（Wayground 課程）
domain: lesson
date: 2026-12-01
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 0
  revisions: 0
downstream: self
---

# RDQ 需求規格：HWG7 U04 What time do you get up 示範版 6 站

## 一句話任務
六年級學生上 /world-routines 闖關的前一堂課，用一套 Wayground 課程帶全班走完 6 站，練 What time do you ___? I ___ at ___. 並熟悉 6 種謎題題型。

## 已確認
- 成品：Wayground 課程「HWG7 U04 What time do you get up 示範版 6 站」；老師按發布，我不按。
- 國家（2A）：I 版裡的 6 國，換另一位學生、另一個作息、另一個時間。
- 謎底是 4 個數字，題型同網站、謎底不同網站；Hint 1、Hint 2。
- 每站 4 部分：情境開場（音檔＋文字＋情境圖，照老師附圖）→ 解謎圖＋Hint 1／2 → 拖放題 → 過關情境英文（音檔＋文字＋情境圖）。不做動畫，只用圖片。
- 範本＝老師傳的「HWG5 U04 How many __ are there? 示範版 6 站」（74 張，每題 9 張）。

## 6 站分配
| 站 | 學生 | 問句 What time do you…? | 謎底 | 題型 | 過關英文（第一句音檔唸英文數字） |
|---|---|---|---|---|---|
| 1 | 澳洲女生 | get up | 0720 | 鏡像 | I get up at seven twenty. I eat toast with Vegemite. Then I ride my bike to school. |
| 2 | 日本女生 | have breakfast | 0650 | 物品形狀 | I have breakfast at six fifty. I eat rice and eggs. Then I walk to school with my friends. |
| 3 | 西班牙男生 | go to school | 0840 | 諧音 | I go to school at eight forty. I walk to school with my dad. School starts at 9:00. |
| 4 | 新加坡男生 | have lunch | 1345 | 電子鐘 | I have lunch at one forty-five. School ends at 1:30. I eat chicken rice with my grandma. |
| 5 | 英國女生 | take a shower | 1925 | 烏托邦 | I take a shower at seven twenty-five. I put on my pajamas. Then I drink warm milk. |
| 6 | 美國男生 | go to bed | 2050 | 手機九宮格 | I go to bed at eight fifty. My mom reads me a story. Good night! |

## 拖放題（每題 5 格＋4 個干擾字）
| 站 | 題目（括號為空格） | 干擾 |
|---|---|---|
| 1 | What (time) do you (get) (up)? I get up (at) (7:20). | color、go、in、7:02 |
| 2 | What (time) do you (have) (breakfast)? I have breakfast (at) (6:50). | color、get、on、6:15 |
| 3 | What (time) do you (go) (to school)? I go to school (at) (8:40). | day、do、in、8:14 |
| 4 | What (time) do you (have) (lunch)? I have lunch (at) (1:45). | color、go、on、3:45 |
| 5 | What (time) do you (take) (a shower)? I take a shower (at) (7:25). | day、have、in、9:25 |
| 6 | What (time) do you (go) (to bed)? I go to bed (at) (8:50). | color、get、on、10:50 |

## 待確認假設
- 謎底是 24 小時制時間的 4 碼，答句用 12 小時制（1345 → 1:45），和網站一樣。
- ✅ 12/1 老師確認「6 站都拖放」、「照著開始」；4 碼由全班口頭說出後翻答案卡核對（Wayground 沒有網站那種 4 碼鍵盤）；不另做口說題、不接 AI。
- 每站 8 張：① 開場 ② 謎題 ③ Hint 1 ④ Hint 2 ⑤ 開場圖再現「I ___ at ? ? : ? ?」請學生說答案 ⑥ 答案卡（電子鐘＋指針鐘）⑦ 拖放 ⑧ 過關。另加標題、6 國路線地圖，共 50 張（含 6 題拖放）。
- 開場圖照附圖：世界地圖背景＋米色大卡＋左探險帽男孩、右當地學生，文字 Comic Relief 直接排進圖裡；不放「Open the puzzle」按鈕，喇叭改成 Wayground 音檔播放鍵。開場音檔：Jenny 問句 → 學生「I ___ at（嗶）. Solve my puzzle!」
- 過關圖是毛氈桌上微縮風（和附圖角色同風格）；時鐘由程式疊上正確時間，不讓 AI 畫；文字在上方字條，Comic Relief 排進圖裡。洗澡圖畫「洗完、穿睡衣用毛巾擦頭髮」。
- 音檔 12 個：edge-tts 網站同聲音、−12%（女生 Ana、男生 Christopher、問句 Jenny），0 元。
- 新生圖約 13 張（當地學生揮手去背 6、過關 6、路線地圖 1 用程式），Codex CLI，不花點數；謎題卡 24 張用網站卡片程式，不生圖；Tripo、Colab 都不用。
- 素材放 `hwg7-u04-world-routines/wayground-demo/`；圖、音檔不入庫。
- 照 HWG5 做法：先試建第 1 站給老師看，再做其餘 5 站；最後交教師用 Google 文件（文字稿、解法、答案）。

## 本次不納入
- 動畫、Godot 遊戲、登入、AI 評分、4 碼鍵盤、Kahoot、學習單、教案、計分倒數、網站變更與部署。建議 ①～⑤ 未採納。

## 網路查核（2026-12-01）
| 項目 | 結果 | 來源 |
|---|---|---|
| 西班牙小學 9:00 上課 | 常見，各自治區與學校不同 | idealista.com/news/node/807882；Andalucía 校曆文件 |
| 新加坡小學 1:30 放學 | 常見（部分學校 P5–6 為 1:35，也有 1:00） | westspringpri.moe.edu.sg、ask.gov.sg/mfps |
| 日本小學生結伴走路上學 | 常見 | japansociety.org.uk 教師資料、nippon.com |
| 日本早餐吃飯 | 常見但近年也很多吃麵包；蛋是一般家常菜，**未另找到官方來源** | nippon.com/en/japan-topics/b11402 |
| 澳洲 Vegemite 吐司 | 常見早餐 | 1news.co.nz 2026-06-24 |
| 英國睡前洗澡、穿睡衣、喝溫牛奶 | 常見建議 | gosh.nhs.uk sleep hygiene；thesleepcharity.org.uk |
| 美國 11 歲 8:50 上床 | 合理（6–12 歲睡 9–12 小時、9 點前上床） | clevelandclinic.org；news.ubc.ca |
| 個人作息時間點 | 教材情境設定，不是官方數字；站 1、2、4、5 沒有逐點查證 | — |

## 一段式需求規格
為六年級 **HWG7 U4** 建 Wayground 課程 **「HWG7 U04 What time do you get up 示範版 6 站」**：標題、6 國路線地圖，加 6 站各 8 張，共 **50 張**、**6 題拖放**；站別與謎底依序為澳洲女生 get up **0720** 鏡像、日本女生 have breakfast **0650** 物品形狀、西班牙男生 go to school **0840** 諧音、新加坡男生 have lunch **1345** 電子鐘、英國女生 take a shower **1925** 烏托邦、美國男生 go to bed **2050** 手機九宮格；每站為開場、謎題、Hint 1、Hint 2、說答案、答案卡、拖放、過關，照老師 HWG5 示範版的格式；音檔 12 個用 edge-tts 網站同聲音，過關圖用 Codex 生毛氈微縮風、時鐘程式疊，圖先給老師審；用 Claude in Chrome 先試建第 1 站，老師通過再建其餘 5 站，不按發布。

## 驗收條件
- [ ] 6 個謎底用程式比對，與 I 版、he/she 版共 20 個謎底及 12 小時制鐘面都不同。
- [ ] 12 張情境圖老師審過：手不擋臉、不懸浮、動作合理、時鐘正確。
- [ ] 第 1 站 Wayground 預覽：音檔能播、圖清楚、拖放判分正確，老師通過。
- [ ] 6 站 50 張全部建好、老師預覽通過，教師 Google 文件交付；課程仍為草稿。

## 結案
- ✅ 2026-12-01 老師定案（Wayground 草稿 50 張、教師 Google 文件）。課程由老師自己發布；定案時學生端拖曳判分、人耳聽音檔沒有測試紀錄。
