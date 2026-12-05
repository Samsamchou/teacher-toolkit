---
rdq_version: 1
edition: claude-code
task: Leo 默劇修改：5 支提示欄拿掉時鐘、go home 重拍
domain: video
date: 2026-12-05
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
downstream: self
---

# RDQ 需求規格：Leo 默劇提示欄去時鐘＋go home 重拍

## 一句話任務
have breakfast、go to school、have lunch、go home、have dinner 這 5 支的右側提示欄拿掉時鐘、只留提示圖樣；go home 重拍（其他 4 支不重拍），重拍後也只留提示圖樣。

## 已確認（老師 12/05 關機前）
- 5 支都拿掉時鐘，只留提示圖樣（日出／學校／正午太陽／夕陽房子／月亮）。
- 只有 go home 要重拍；have breakfast、go to school、have lunch、have dinner 不重拍。
- 等老師開機後再動工。

## 老師回答（12/05：1C、2B、3A）
1. go home 哪裡要改？ A 看不出是回家（跟 go to school 太像）→換手勢　B 畫面瑕疵（呼出白氣、隱約背帶）→同手勢重拍　C 兩個都有　D 其他
2. 新手勢（1 選 A／C 時）： A 轉鑰匙開門→推門進去→放下書包、鬆口氣伸懶腰　B 開門→彎腰脫鞋→放下書包、累癱鬆口氣　C 沿用原手勢、動作做大
3. 拍法： A 直接 720p 兩段約 82 點　B 先 480p 試拍約 38 點，看過再 720p 約 82 點

## 待確認假設
- 提示欄拿掉時鐘後，提示圖放大到約 300 px，放在右上角同一欄；抽格確認不擋 Leo 的手。
- go home 首幀仍用同一張 mime_stage_M43.png（9 支開頭同站姿）。
- 重拍完重建 5_go_home.mp4 與合輯；合輯順序、號碼、answers.txt 不變。
- 舊的 go home 片段移到 kie/mime/take3/ 保留，不刪。

## 本次不納入
- 其他 4 支重拍、新增文字或答案卡、換提示圖樣。

## 驗收條件
- [ ] 5 支提示欄只有圖、沒有時鐘，不擋到 Leo。
- [ ] 新 go home 沒有道具、看得出是回家、和 go to school 分得出來。
- [ ] KIE 花費記在 kie/ledger.json（film='leo-mime'）並回報。

## 確認紀錄
- 2026-12-05 老師：「這 5 支都把時鐘拿掉，只留下提示圖樣；要再重拍的是 Go Home，其他四支不用重拍」。
- 2026-12-05 老師：1C（看不出回家＋畫面瑕疵）、2B（開門→彎腰脫鞋→放下書包、累癱鬆口氣）、3A（直接 720p 兩段約 82 點）；建議①②③④全部採納（③不適用：換手勢兩段都要重拍）。
- 2026-12-05 老師：「不用加，就定案」——9 支（提示圖只在 5 支，無時鐘）＋合輯定案。
