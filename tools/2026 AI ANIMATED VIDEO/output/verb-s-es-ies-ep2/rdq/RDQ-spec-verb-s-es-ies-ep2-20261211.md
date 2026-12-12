---
rdq_version: 1
edition: claude-code
task: 動詞 -s／-es 複習＋has 文法動畫第二集（講解＋一天作息故事）
domain: video
date: 2026-12-11
status: confirmed
telemetry: { mode: full, rounds: 1, questions: 4, q4_adopted: 5, revisions: 0 }
downstream: self
---

# RDQ 需求規格：動詞 -s／-es／has 文法動畫 第二集

> 2026-12-11 老師「照這份開始」→ confirmed。

## 已確認（老師 12/11：1B、2A、3A、4A；建議①②③④⑤全採）
- 依據：課本 p.59「What time does he do his homework? / He does his homework at five.」＋動詞表 get→gets、take→takes、go→goes、do→does、have→has。
- 7 個片語全部入片：**takes a shower、gets up、does his homework、goes to school、goes home、has lunch、has dinner**。
- 結構（1B）：①講解段（畫風 I 雪人國度）＋②一段「一天作息」故事（畫風 J 剪紙人偶，7 片語依時間串起）＋③最後 **5 題**三選一（倒數 4 秒、錯誤選項用拼錯字）。全片約 4 分鐘。
- 時間句型（2A）：每個動作配時鐘；旁白先問 **What time does he ___?**（does＋原形），角色再答 **He ___s at ___.**
- 動作鏡頭（3A）：**KIE Seedance**，先查真實姿勢 → Codex 側面首幀 → 姿勢檢查圖 → 480p 試拍 → 720p；估約 **450 點**，報價等老師同意才花。
- 範圍（4A）：只做影片；完整長片＋切 2 支單獨影片（講解、故事＋題目），字幕版＋聽力版，各 1080p／720p。
- 建議①：has 是「變身雪人」——have 不走 +s，整個字換成紅色 has，旁邊打叉 haves；三選一用 haves 當誘答。
- 建議②：開頭約 20 秒回顧第一集三團小火苗（+s、+es），讓第二集可單獨播。
- 建議③：片尾「一天時間軸」總整理，7 片語依時間排一條線，各配時鐘＋圖示。
- 建議④：he／she 都出現，she 句子同步改成 does **her** homework（呼應所有格片）。
- 建議⑤：段落之間加轉場（共用元件，之後第一集也能套）。
- 沿用：第一集引擎（`verb-s-es-ies/` 的 film.js、cutout/）、定裝 Ken／媽媽／爸爸／Shuiling／Zun-Bo；Comic Relief、字幕上移 56 px、英文卡拉 OK、無中文字幕、動畫共用踩坑規則。

## 待確認假設
- 單元與年級：翰林 **HWG7 U04**、國小六年級（同第一集）。
- 主角 **Ken（he）**；**Shuiling（she）**一起上學，並有一句「She does her homework at five, too.」對照。
- 時間（整點／半點）：gets up **6:30**、goes to school **7:30**、has lunch **12:00**、goes home **4:00**、does his homework **5:00**（課本）、has dinner **6:30**、takes a shower **8:00**。
- 問句由旁白（Jenny）念，答句由 Ken／Shuiling 念；配音沿用第一集 edge-tts 聲音。
- 不用 KIE 的部分（時鐘卡、時間軸、三選一、回顧）全用程式動畫＋Codex 生圖（0 元）。
- 專案資料夾：`tools/2026 AI ANIMATED VIDEO/output/verb-s-es-ies-ep2/`（新開，從第一集複製引擎）。

## 本次不納入
- 簡報、圖字卡、學習單、Kahoot（4A 只做影片）。
- 第一集的舊問題（丟球高拋、哭→趕來不連戲）不在這次修。
- -s 三種唸法。

## 製作順序（每個 ▶ 等老師確認）
1. ▶ 英文稿（講解台詞＋故事 7–9 句＋5 題三選一＋時間）
2. ▶ 講解段試片（含回顧、has 變身雪人）
3. ▶ 動作首幀＋姿勢檢查圖＋KIE 報價 → 480p 試拍 → 720p
4. ▶ 故事＋題目試片 → 全片＋切段＋聽力版

## 一段式需求規格
製作〈He／She／人名＋動詞〉文法動畫**第二集**（國小六年級、翰林 **HWG7 U04** p.59），複習 -s／-es、新教 **have→has**，並把 **takes a shower、gets up、does his homework、goes to school、goes home、has lunch、has dinner** 七個片語全放進片中。結構：開頭約 20 秒回顧第一集三團小火苗 → 畫風 I 雪人國度講解段（has 演成變身雪人，打叉 haves）→ 段落轉場 → 畫風 J 剪紙人偶「Ken 的一天」故事（Shuiling 一起上學並有 she／her 對照句），每個動作配時鐘，旁白問「What time does he ___?」、角色答「He ___s at ___.」→ 一天時間軸總整理 → 5 題三選一（倒數 4 秒、錯誤選項用拼錯字如 haves）。動作鏡頭用 **KIE Seedance**（查姿勢 → 首幀 → 檢查圖 → 480p → 720p，估約 **450 點**，花之前先報價）。沿用 `verb-s-es-ies/` 引擎與定裝，新專案放 `output/verb-s-es-ies-ep2/`。交付完整長片＋講解、故事兩支單獨影片，字幕版＋聽力版，各 1080p／720p；Comic Relief、字幕上移 56 px、英文卡拉 OK、不放中文字幕，約 4 分鐘。

## 驗收條件（✅ 2026-12-12 全部完成，KIE 實際 422 點）
- [x] 英文稿老師通過（7 片語全在、時間正確、he／she 與 his／her 一致）
- [x] 講解段試片老師通過
- [x] 動作鏡頭 720p 老師通過，KIE 實際用量已回報
- [x] 全片＋2 支單獨影片（字幕版＋聽力版，各 1080p／720p）老師定案
