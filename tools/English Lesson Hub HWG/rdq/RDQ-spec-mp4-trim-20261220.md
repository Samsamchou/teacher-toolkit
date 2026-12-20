---
rdq_version: 1
edition: claude-code
task: 上傳的 MP4 影片也能修剪起訖時間
domain: dev
date: 2026-12-20
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 4
  revisions: 0
downstream: self
---

# RDQ 需求規格：上傳 MP4 影片修剪

## 一句話任務
投影片編輯器裡上傳的 MP4（本站影片）也能像 YouTube 一樣設定「從幾分幾秒播到幾分幾秒」，老師投影與學生端都只播這一段。

## 已確認
- 原因：修剪功能沒有壞，從 `88f2fdb` 起就只支援 YouTube（`video.mjs` 的 `validateVideoTrim`、`slide-canvas.mjs` 第 185–186 行、`SlideCanvas.jsx` 第 249、292 行）。12/08 影片預先載入後提示改用上傳 MP4，老師改上傳後就沒有修剪按鈕。
- 1A：播到結束時間自動停（同 YouTube）；重播從開始時間播。
- 2A：老師投影、學生平板題目影片、分配作答頁全部只播片段。
- 3B：修剪畫面＝YouTube 版（滑桿＋開始／結束時間欄位＋預覽片段），再加「設為開始」「設為結束」兩顆按鈕（影片播到哪裡按一下就設定）。
- 建議 ①：上傳 MP4 後自動跳出修剪視窗，可按「使用完整影片」略過。
- 建議 ②：已插入的 MP4（含 story01.mp4）選取後可按「✂ 修剪影片」，不用重新上傳。
- 建議 ③：只存起訖時間、不剪原檔；可隨時改回完整影片；預先載入照樣整支下載。
- 建議 ④：上課時進度列從片段開頭算（例：00:00 → 00:20），學生看不到片段前後。

## 待確認假設
- 片段至少 5 秒（同 YouTube 規則）。
- 只做本站上傳的 MP4／WebM；Google Drive 影片不在範圍內。
- 舊的 YouTube 修剪行為不變；沒設修剪的 MP4 行為不變。
- 部署需 Hosting＋liveV2（後端驗證要放寬到上傳影片），另行授權；commit 另行授權。

## 本次不納入
- 真的把影片檔剪短、重新轉檔。
- 一支影片設多個片段。

## 一段式需求規格
在 `tools/English Lesson Hub HWG/preview`（Vite＋React，Firebase hwg7teaching，Hosting lesson-hub-v03，後端 liveV2）讓投影片畫布上的上傳影片（`kind: 'video'` 的媒體元素）可帶 `trim: {start, end}`（整數秒、至少 5 秒）：前後端驗證同步放寬（`video.mjs`、`slide-canvas.mjs`，sync 到 `functions/generated/`）；上傳後自動跳出修剪視窗、選取既有影片有「✂ 修剪影片」；修剪視窗沿用 YouTube 版並加「設為開始／設為結束」；`UploadedVideo` 與一般 `<video>` 播放都從 start 開始、到 end 自動停、進度列顯示片段長度、教師同步（播放／暫停／進度）夾在片段內；學生題目影片與分配作答頁同樣只播片段；不剪原檔、預先載入不變。Temp 副本跑 Node 與 functions 測試、build，1366×768 實測截圖；更新 HANDOFF 與本卡。

## 驗收條件
- [ ] 上傳 MP4 後跳出修剪視窗；可略過；既有 MP4 可事後修剪、可改回完整影片。
- [ ] 「設為開始／結束」按鈕可用；預覽片段只播那一段。
- [ ] 老師投影：從開始時間播、到結束時間自動停、進度列只顯示片段長度；學生同步正確。
- [ ] 學生題目影片、分配作答頁也只播片段。
- [ ] YouTube 修剪與沒修剪的影片行為不變；新增測試通過、既有測試全過、build 成功。

## 實作結果（2026-12-20；同日 13:33 教師授權後已部署 liveV2 `livev2-00033-qay`＋Hosting `d13dd010a9470a81`，見 `rdq/DEPLOYMENT-mp4-trim-20261220.md`；未 commit）
- 程式：`video.mjs`（`validateTrimRange`、`blockVideoTrim` 支援 `syncVideoId`）、`slide-canvas.mjs`（`kind: 'video'` 可帶 trim）、`ClipVideo.jsx`（新）、`UploadedVideo.jsx`、`SlideCanvas.jsx`、`YouTubeTrim.jsx`（匯出 `VideoTrim`）、`slide-canvas.css`；`functions/generated/` 已同步。
- 驗證：Temp 副本 Node 380／380（新增 `tests/mp4-trim.test.mjs`）、functions 10／10、建置成功。本機 60 秒測試片：上傳後自動跳出修剪視窗；設為開始 12、設為結束 27；預覽片段停在 27；編輯器與老師開課都從 12 播到 27 自動停、重播回 12，進度列顯示 00:00 / 00:15；轉成選擇題後學生預覽也只播片段。截圖 `preview/qa/mp4-trim-20261220/`。
- 差異：老師播放影片時學生平板顯示「看前方」（原本設計），所以學生端的同步播放沒有畫面可看；學生自己播放的是題目影片與分配作答頁，已驗證。
- 「設為開始／結束」只做在上傳影片；YouTube 修剪維持原樣。
- 待做：正式站與實體 iPad 驗收、commit（另行授權）。
