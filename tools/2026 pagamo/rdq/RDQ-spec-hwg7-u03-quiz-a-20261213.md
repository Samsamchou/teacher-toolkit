---
rdq_version: 1
edition: claude-code
task: HWG7 U03 線上小考 A（45 題，沿用 HWG5 U04 小考 A 的測驗模式）
domain: dev
date: 2026-12-13
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 5
  revisions: 0
downstream: self
---

# RDQ 需求規格：HWG7 U03 線上小考 A

## 一句話任務
在二水英語領地爭奪戰出第二份線上小考 **HWG7 U03 線上小考 A**（What Do You Do in Your Free Time?），沿用 HWG5 U04 小考 A 的系統和大題格式：45 題、100 分（聽力 27 題 54 分、讀寫 18 題 46 分）。先交 Word 審閱稿。

## 已確認（老師 2026-12-13）
- 範圍只有 HWG7 U03：
  - 8 個活動片語：go jogging、listen to music、play baseball、play basketball、ride a bike、study English、surf the Internet、watch TV。
  - 句型：What do you do in your free time? / I ___ in my free time.；What does he / she do in his / her free time? / He / She ___s in his / her free time.
  - 發音：oi、oy。
- 聽四 Spell the word 5 題：listen to music、play baseball、play basketball、study English、surf the Internet。
  - **1C**：整個片語用字母卡拼，空格依單字分組。例如 play basketball 顯示 □□□□　□□□□□□□□□□，學生不用拼空白。
- 讀一填充 3 題（鍵盤打字）：watch TV、ride a bike、go jogging。
  - 題幹改成一格一個字母，例如 watch TV → □□□□□　□□，七格都對才算全對；大小寫不計。
  - HWG5 小考 A 的讀一（lion、tiger、koala）和地圖上的單字填充題也改成這個格式（12/13 已在本機做好）。
- 韻文 2 題（**2B**），用〈The Noisy Toy Pig〉的句子，[ ] 是要拖的字：
  - The [boy] has some [soybeans] and [coins].
  - Mom [points] at the [toy] and [joins] the fun.
- 聽一、聽二發音（**3B**）：以 oi／oy 為主，混入學過的 ir／ur、ar／or 當誘答。

## 已採納建議（①～⑤ 全部）
- ① 圖片沿用 12/09 畫好的 9 張活動圖（`D:\115 上學期 備課\HWG7\U03\115檔案\infographic\U03_act_*.png`），其他需要的圖用 Flow Nano Banana 3 補（0 點）。
- ② 誘答針對本課文法：he/she 後面的 watches／watch、goes／go、studies／study、plays／play，以及 his／her／their；每個誘答只錯一處。
- ③ 避開 12/09 Wayground〈HWG7 U03 Quiz 單字文法〉的原題：換句子、換人名。
- ④ 發音題用 Toy Pig 影片片尾測驗的字組：coin／cone、boy／bay、point／paint。
- ⑤ 音檔用 Gemini：Leda（女）、Puck（男）、0.8 倍速、每題念兩遍；聽三排序整組念兩遍。先試聽，做完報總額。

## 大題與配分（和 HWG5 U04 小考 A 相同）
**聽力 27 題 54 分**
| 大題 | 內容 | 題數 × 分 |
|---|---|---|
| 一 | 選發音例字（oi／oy，誘答 ir／ur、ar／or、④ 字組） | 3 × 2 |
| 二 | 選音組 | 3 × 2 |
| 三 | 聽音排順序（整組念兩遍） | 2 × 2 |
| 韻文 | Toy Pig 拖放填字（每句 3 格，每格分開給分） | 2 × 2 |
| 四 | Spell the word（整個片語，按單字分組） | 5 × 2 |
| 五 | 看圖聽音 O／X | 4 × 2 |
| 六 | 選回應 | 3 × 2 |
| 七 | 聽對話選句子 | 5 × 2 |

**讀寫 18 題 46 分**
| 大題 | 內容 | 題數 × 分 |
|---|---|---|
| 一 | 填充：看圖打出片語（一格一個字母） | 3 × 2 |
| 二 | 文法選擇 | 5 × 2 |
| 三 | 選對應句 | 5 × 2 |
| 四 | Read and Label（4 張活動圖＋4 個句子，每格分開給分） | 1 題 8 分 |
| 五 | Read and Copy 拖放（3 格＋2 張多餘字卡，每格分開給分） | 1 題 6 分 |
| 六 | 排句子 | 3 × 2 |

## 待確認假設
- surf the Internet 有 15 個字母，超過目前 Spell the word 的上限 14 個。我會把上限放寬到 15 個，並確認 1366 螢幕放得下 19 張字母卡。放不下時，這一題的多餘字母改成 3 個。
- 測驗設定沿用小考 A：40 分鐘，可以重考取最高分，獎勵在第一次交卷時發一次。
- 小考題目同時放進地圖題庫（HWG7 Unit 3，已發布）。
- 審閱稿格式比照 HWG5 小考 A v2：每題附錄音稿、正解和出處，中文用標楷體。
- 音檔費用：上次 HWG5 小考 A 約 US$0.05，這次預估低於 US$0.20，上限 US$1。

## 本次不納入
- 口說題、AI 評分、正式站語音合成、檔案儲存。
- 小考 B（等小考 A 審定後再說）。
- 老師沒看過截圖、沒同意之前，不部署正式站。

## 一段式需求規格
依「五六年級英語線上小考命題原則與工作流程」和 HWG5 U04 小考 A 的大題格式，出 **HWG7 U03 線上小考 A**，共 45 題、100 分（聽力 27 題 54 分、讀寫 18 題 46 分）：
- 聽四 Spell the word 5 題，拼整個片語，字母卡按單字分組。
- 讀一填充 3 題（watch TV、ride a bike、go jogging），一格一個字母。
- 韻文 2 題用 Toy Pig 第 1、5 句。
- 發音以 oi／oy 為主，誘答混 ir／ur、ar／or。
- 誘答針對 he/she 動詞加 s 和所有格，避開 12/09 Wayground 原題。
- 圖片沿用 12/09 的活動圖，不夠的用 Flow 補。

先交 Word 審閱稿。老師審定後才做 Gemini 音檔（先試聽），用 build_bank.py 上系統，在本機測試、截圖給老師看，同意後才部署。

## 驗收條件
- [ ] 審閱稿：45 題、大題和配分照上表；每題附錄音稿、正解和出處；8 個片語都當過正解。
- [ ] 聽四 5 題的字母卡按單字分組；讀一 3 題一格一個字母，要空格的地方分開。
- [ ] 本機試考：1366 和 1920 螢幕都不用捲動；交卷、詳解、報表正常。
- [ ] 老師同意後才部署。
