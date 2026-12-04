---
rdq_version: 1
edition: chatgpt-app
task: HWG7 U04 Shohei 簡報第 1–17 頁換成世界作息之旅素材
domain: slides
date: 2026-12-04
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 5
  revisions: 0
downstream: self
---

# RDQ 需求規格：HWG7 U04 Shohei routines 簡報改版（第 1–17 頁）

## 一句話任務
用世界作息之旅網站的 3D 情境影片與畫面，重做 Canva 簡報〈HWG7 U04 SHohei routines〉第 1–8 頁的循環圖與作息影片，以及第 11–17 頁 7 段 What is missing? 遊戲影片。

## 已確認
- 簡報：https://www.canva.com/design/DAG6EIM4DoA （35 頁，16:9）。
- 1B：第 2–6 頁換成網站影片，各剪約 8–10 秒：做動作的片段＋那一句（get up 肯亞「I get up at 5:40.」、go to school 美國 7:35、have lunch 日本 12:15、do homework 英國 4:30、go to bed 新加坡 9:45），保留原影片的配音與燒字幕。
- 2A：第 1、7 頁 5 格循環圖、第 8 頁 9 格循環圖，用網站影片截圖當每格插圖，程式排成和原圖相同的循環版面（箭頭、中間時鐘、標籤）。
- 3C：第 11–17 頁 7 段 What is missing?：9 格循環圖少謎底那一格，其他 8 格播放網站影片的動作片段，另加輕微浮動、縮放與時鐘轉動。謎底依序：have lunch、go home、go to school、do my homework、take a shower、go to bed、have dinner。
- 9 種作息與網站影片：get up 肯亞、have breakfast 台灣、go to school 美國、have lunch 日本、go home 印度、do homework 英國、have dinner 西班牙、take a shower 澳洲、go to bed 新加坡（I 版）。
- 建議全採納：① 先複製一份 Canva 簡報再換素材，原檔不動（Chrome）；② 第 26 頁 take a shower 題目時間 10:00 改 8:00；③ 每段 What is missing? 結尾缺的那格亮起來公布答案（約 3 秒）；④ 標籤保留 MORNING／AFTERNOON／EVENING／NIGHT，字型 Comic Relief；⑤ 很小聲的配樂與翻牌音效。

## 待確認假設
- 標籤照原圖：get up、have breakfast、go to school 是 MORNING；have lunch、go home 是 AFTERNOON；do homework、have dinner、take a shower 是 EVENING；go to bed 是 NIGHT。
- 每段 What is missing? 約 10 秒＋公布 3 秒，沒有配音；答案字留在 Canva 頁面上。配樂 −18 dB 以下（沿用網站 voyage 或感恩節 holiday 純音樂）。
- 動作片段的影片裡有燒字幕與左上角國家時間，放進格子時裁掉，只留人物動作。
- 第 2–6 頁的影片會讓學生先聽到網站的 5 個謎底時間（老師選 1B，接受）。
- 第 7 頁（They are Daily Routines）用新的 5 格圖，文字框不動。
- 成品 1080p MP4＋PNG 存在 `hwg7-u04-world-routines/canva-shohei/`，不入庫；不花 Colab、Tripo、KIE、Codex。
- 先交 1 張 9 格圖＋1 段 What is missing? 試片給老師看，通過再做其餘。

## 本次不納入
- 第 18–35 頁（除第 26 頁時間修正）、新配音、重新渲染 3D、網站改動。

## 一段式需求規格
複製 Canva 簡報 **DAG6EIM4DoA** 成新副本後：第 **2–6** 頁換成世界作息之旅 I 版影片的 8–10 秒剪輯（肯亞 get up、美國 go to school、日本 have lunch、英國 do homework、新加坡 go to bed，保留配音與字幕）；第 **1、7** 頁換成 5 格、第 **8** 頁換成 9 格循環圖，每格是網站影片截圖，版面、箭頭、時鐘、MORNING 等標籤照原圖，英文用 Comic Relief；第 **11–17** 頁做 7 段 What is missing? 影片（缺 have lunch、go home、go to school、do my homework、take a shower、go to bed、have dinner），其他 8 格播放動作片段並輕微浮動，結尾缺的那格亮起來公布答案，配樂與翻牌音效很小聲；第 **26** 頁 take a shower 題目改成 8:00。先交 9 格圖與 1 段試片，老師通過後再做其餘並用 Chrome 換進 Canva 副本。

## 驗收條件
- [ ] 9 格圖與試片老師通過：每格動作和標籤正確、謎底那格真的沒有出現。
- [ ] 5 段剪輯、3 張循環圖、7 段遊戲影片全部完成並換進 Canva 副本；原簡報沒被改動。
- [ ] 7 段影片程式檢查：謎底作息的片段不在該段出現，其他 8 種都有。
