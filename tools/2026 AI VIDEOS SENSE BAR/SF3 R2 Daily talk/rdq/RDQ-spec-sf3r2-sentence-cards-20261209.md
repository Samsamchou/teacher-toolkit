---
rdq_version: 1
edition: claude-code
task: SF3 R2 九張圖句子卡（黑板大卡＋學生小卡）
domain: lesson
date: 2026-12-09
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 3
  revisions: 0
downstream: self
---

# RDQ 需求規格：SF3 R2 圖句子卡

## 一句話任務
依定案影片〈Tea Time at Shuiling's〉做 9 句圖句子卡，配圖先交草稿給老師審，再排成 pptx＋pdf。

## 已確認
- 9 句：Good job.／Try again.／Welcome.／It's tea time.／Please help yourself.／Good afternoon.／Hurry up.／Come here.／Let's play.（兩組 How are you 不做）。
- 1A：黑板大卡（A4 橫式，一張一句）＋學生小卡（A4 一頁 6 格，可剪；9 句共 2 頁）。
- 2B：英文句子（Comic Relief）＋下方小字中文句意。
- 3C：9 張全部用 Codex CLI 依影片角色與場景重畫成乾淨單張插圖（0 點）。
- 先交配圖草稿給老師審，審過才排版。

## 已採納建議
- ① 每句 2 張候選圖（不同構圖），老師挑一張。
- ② Good afternoon 卡角落加下午 3 點小時鐘（開場同款程式畫）。
- ④ 草稿每張附一行「為什麼看得懂」。

## 本次不納入
- ③ 說話者頭上的空白對話框。

## 待確認假設
- 中文句意預設：做得好。／再試一次。／歡迎。／下午茶時間到了。／請自己拿（別客氣）。／午安。／快一點。／過來這裡。／我們來玩吧。
- 插圖 4:3、主體 ≥60%、圖上無字無箭頭；角色用影片定妝照（chars/）當參考，3D 公仔風。

## 一段式需求規格
在 **G:\我的雲端硬碟\teacher-toolkit\tools\2026 AI VIDEOS SENSE BAR\SF3 R2 Daily talk\cards\** 製作 **9 句**圖句子卡。每句用 Codex CLI（`codex exec -s workspace-write`，0 點）參考 `chars/` 定妝照與影片場景畫 **2 張 4:3 候選插圖**，做成一張草稿總表（每格附句子與「為什麼看得懂」一行說明）交老師挑選；Good afternoon 卡角落加程式畫的下午 3 點時鐘。老師選定後用 python-pptx 排版：黑板大卡 A4 橫式一句一張（插圖＋Comic Relief 英文句子＋小字中文句意）、學生小卡 A4 一頁 6 格，輸出可編輯 **.pptx＋.pdf**。

## 驗收條件
- [ ] 每句草稿 2 張候選，遮住句子 5 秒內看得出句意；老師選定。
- [ ] 黑板大卡 9 張＋學生小卡 2 頁，英文 Comic Relief、中文小字，圖上無字。
- [ ] pptx 可編輯，pdf 與 pptx 一致，用 PowerPoint 轉出並逐頁檢查。
