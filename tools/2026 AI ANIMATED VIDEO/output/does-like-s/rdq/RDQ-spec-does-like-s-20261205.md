---
rdq_version: 1
edition: claude-code
task: 雪人國文法動畫：like 的小火苗 s＋Does 問句與 does／doesn't 回答
domain: video
date: 2026-12-05
status: confirmed
telemetry: { mode: lite, rounds: 1, questions: 3, q4_adopted: 4 }
downstream: self
---

# RDQ 需求規格：雪人國 Does 問句＋like 小火苗 s

## 一句話任務
沿用 -s／-es／-ies 片（11/21 定案）的雪人國比喻，做一支「講解＋剪紙人偶小故事＋三選一」的文法片：
He／She／一個名字（Tina） + like**s**（不教 it），I／You／We／They + like；問句用 **Does** 開頭，回答 Yes, ___ does.／No, ___ doesn't.

## 已確認（老師 12/05：1B、2C、3B、建議全採）
- **結構（1B）**：第一部分講解（畫風 I，雪人國引擎 `verb-s-es-ies/film.js`）＋第二部分剪紙人偶故事（畫風 J）＋每段故事後三選一（倒數 4 秒）。
- **只教 like 加 s**：不教 -es／-ies，不教 Do 問句。
- **例句來源**：課本兩張圖——I／You／We／They like lions.、He／She／It／Tina likes monkeys.、Does she like horses? Yes, she does.／No, she doesn't. She likes zebras.
- **Does 的說明（2C）**：換一個新的說法（不是「火苗從 likes 跳到 Does」），用簡單英文告訴學生：主詞是 she 時，問句要用 Does 開頭。提案見下方「Does 說明提案」，等老師確認。
- **花費（3B）**：動作鏡頭可用 KIE Seedance，**不設上限**（只限這支片）；仍記帳在 kie ledger、每批回報。
- **建議全採**：
  ① 名詞複數 s（lions、horses、zebras）用藍色小雪花標示，跟動詞的小火苗分開。
  ② 加「常見錯誤」卡：Does she likes? ✗（火苗只能有一團）。
  ③ 動物圖先找 Safari Count 現成素材，不夠再用 Codex 生圖，畫風統一成雪人國插畫。
  ④ 字幕版＋聽力版，各 1080p／720p。

## Does 說明提案（待老師確認）：雪人國的「Does 雪橇」
- 畫面：雪人國要「問問題」得坐上問題雪橇。只有一個人（he、she、一個名字如 Tina）坐的是 **Does 雪橇**，雪橇前面掛著燈籠，燈籠裡亮著 Does 的 s。坐上 Does 雪橇就暖了，所以後面的 like 不用再貼火苗。
- 簡單英文旁白（逐句卡拉 OK，中文字卡輔助）：
  1. She likes monkeys.（likes 貼小火苗）
  2. Now let's ask a question!
  3. She is one person. Take the Does sled!（Does 雪橇滑到句首）
  4. Does comes first.
  5. Does is warm. Like has no s.（like 的火苗熄掉、Does 燈籠亮）
  6. Does she like horses?
  7. Yes, she does.（does 燈籠亮）／No, she doesn't.（does 燈籠＋n't 小牌子）
  8. Two s? No! Does she likes? ✗（常見錯誤卡）
- 一大群雪人（I／You／We／They）只在直述句對照出現：They like lions.（不加 s），不講 Do 問句。

## 已確認假設
- 對象：翰林五年級動物單元（老師 12/05 確認）。
- 故事：**2 段**，每段 6–7 句（Shuiling、Zun-Bo 與一位朋友看動物，含 likes、Does … like …?、does／doesn't），故事稿先寫 Google 文件給老師刪修。
- 三選一題型：Does she ___ horses? like／likes／likies；___ he like lions? Does／Do／Is；錯誤選項可用拼錯的字。
- 片長：講解約 2.5–3 分鐘、每段故事約 1.5 分鐘，全片約 5–6 分鐘；另切 3 支單獨影片（講解＋故事 1＋故事 2）。
- 配音 edge-tts 沿用上一支（旁白 Jenny、Shuiling＝Ana、Zun-Bo＝Ana -25Hz）；英文卡拉 OK、不要中文字幕（講解段中文字卡照舊）；Comic Relief；字幕往上 56 px。

## 製作順序（每個 ▶ 等老師確認）
1. ▶ 講解段試片（含 Does 雪橇段）。
2. ▶ 故事稿（Google 文件）＋定裝圖（沿用上一支人偶，缺的才生）。
3. ▶ 故事 1 試片（動作鏡頭：先查姿勢 → 首幀 → 480p → 720p）。
4. ▶ 故事 2＋全片＋單獨影片。

## 本次不納入
- -es／-ies、Do 問句、-s 唸法、其他動詞。

## 驗收條件
- [x] 講解試片老師通過（v2，12/05）
- [x] 故事稿與定裝圖老師通過（12/06，朋友＝Ken，沿用剪紙人偶）
- [x] 故事 1 試片老師通過（v1 12/06；故事 1、2 動作加強 v2 12/06 通過）
- [x] 全片＋單獨影片（字幕版＋聽力版，各 1080p／720p）；KIE 花費回報（12/06 全片 v1 4:31 輸出，`renders/final/` 16 檔；KIE 0 點；✅ 12/06 老師「v1 定案」）

## 確認紀錄
- 2026-12-05 老師：「1b 2c 想出其他的說明方法，用簡單英文跟學生說明主詞 she，要造問句就要用 Does 當開頭 3b 沒有上限；建議全採」。
- 2026-12-05 老師：主詞只用 He、She、一個名字（Tina），不放 It；對象翰林五年級動物單元；故事 2 段、全片 5–6 分鐘＋3 支單獨影片；「照這份開始，先做講解段試片」。

## 修改：字幕縮小、下移（老師 12/05：1A、2A、3A；建議全採）
- 字幕字級 54 → 46 px（講者名牌 30 → 26 px）；底邊 84 → 60 px（**只這支片破例**，其他片仍照「字幕往上 56 px、底邊 ≥84 px」）；字幕框寬 1000 → 1400 px，長句改成兩行。
- 講解段與故事段都用這個設定。
- 改之前／改之後對照圖：`renders/cmp/subtitle_before_after_v1.jpg`；He likes horses 那段的三個雪人往上移，字幕不擋臉。

## 修改 2：故事 1、2 人物動作更明顯（老師 12/06：1A、2A、3C；建議全採；「照這份開始」）— status: confirmed
- **肯定回答（1A）**：主詞人物雙手在胸前比大愛心，頭上飄出 2–3 顆紅色小愛心，表情很開心。故事 1「Yes, he does.」→ 圳寶；故事 2「Yes, he does!」→ Ken。
- **否定回答（2A）**：主詞人物嘴角往下、皺眉，一邊搖頭，雙手在胸前交叉成 ✗。故事 1「No, she doesn't.」→ Shuiling；故事 2「No, he doesn't.」→ 圳寶。
- **範圍（3C）**：每一句都重新設計動作，說話的人和聽的人都有反應（轉頭看說話的人、點頭、驚訝、拍手等）。
- **建議全採**：① 否定後下一句「She likes … / He likes …」立刻轉回開心；② 字卡 does 旁加紅心、doesn't 旁加灰色 ✗；③ 測驗公布答案時 does／doesn't 也出現紅心／✗；④ 先上網查比愛心、搖頭、雙手交叉的真實姿勢 → 交 Shuiling、Ken、圳寶三人的姿勢檢查圖 → 老師通過才輸出 v2。
- 不變：剪紙人偶程式動畫、KIE 0 點、手不擋臉、嘴巴不用程式畫、字幕 46 px／底邊 60 px。
- 產出：故事 1、故事 2 試片 v2（1080p＋720p）。
