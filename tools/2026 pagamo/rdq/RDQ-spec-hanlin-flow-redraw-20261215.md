---
rdq_version: 1
edition: chatgpt-app
task: 翰林題庫剩下 65 組圖改由 Google Flow 重畫
domain: dev
date: 2026-12-15
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 5
  revisions: 0
downstream: flow-video（只用圖片模式）
parent: RDQ-spec-hanlin-media-rebuild-20261215.md
---

# RDQ 需求規格：翰林題庫剩餘圖改用 Flow 重畫

## 一句話任務
翰林光碟題庫 185 組要重畫的圖，Codex 已畫 120 組（17:10 用量到上限）；**剩下 65 組（涵蓋 82 題，全是 HWG7，其中 17 組有字）改在 Google Flow 圖片模式用 Nano Banana 3 畫**（老師 12/15）。

## 已確認
- 畫風、規則不變：黑白線稿、照原圖構圖、檔名不變；不改題目、答案、題型。
- 有中文或數字的地方留白，由程式疊字（Comic Relief／微軟正黑體粗體）。
- Codex 已停（19:07 自動續畫已取消）。
- **光碟題庫的題目、圖、音檔一律不推 GitHub**：`hanlin.js`、`qmedia/`、`題目草稿/` 都在 .gitignore（已用 git check-ignore 驗證），歷史上也從未提交過；`C:\Users\User\dev\hanlin115` 不是 git repo。

## 待確認假設
- Flow 一次 1 張、x 1、0 點；Flow 需要老師的專用 Chrome 開著（remote debugging）。
- 輸出裁成原圖比例、轉純黑白，縮到 800 px，和 Codex 那 120 張同規格。

## 已採納建議（老師 12/15：1A、2A、3A；①②③④⑤）
- **1A**：每張同時上傳光碟原圖（構圖）＋一張 Codex 已畫好的圖（畫風參考）。
- **2A**：重試 2 次仍失敗或被拒 → 19:07 Codex 額度恢復後改回 Codex 畫。
- **3A**：有字的 17 組照舊：Flow 只畫空白招牌，字由程式疊。
- ① 先畫 3 張樣張（普通、有字、多人）給老師看，通過再批次。
- ② Flow 圖一律裁原比例、轉純黑白、縮 800 px。
- ③ 每張記錄來源（codex／flow）到 `redraw/redraw_log.jsonl`。
- ④ 用老師專用 Chrome（remote debugging），畫圖期間不要關。
- ⑤ 洗澡圖 HWG7_040-rId7（Codex 被擋）也用 Flow 試。

## 本次不納入
- 用 Flow 重畫 Codex 已完成的 120 組（1C）。
- 讓 Flow 直接畫英文字（3B）。

## 一段式需求規格
在 **Google Flow 圖片模式（Nano Banana 3，x 1，0 點）** 逐張重畫 `redraw/todo_all.json` 裡尚未有 `redraw/new/<key>.png` 的 **65 組**：每張上傳光碟原圖當構圖參考，提示詞同 Codex 版（黑白線稿、不畫文字、有字處留白），下載後裁成原比例、轉黑白、存成 `redraw/new/<key>.png`；再跑 `overlay.py` 疊字、`redraw_review.py` 逐張對照檢查，畫錯的重畫；全部完成後重建題庫（**1,135 題**）並本機抽測，交老師對照頁與遊戲截圖。全程不 commit 任何光碟題庫內容。

## 驗收條件
- [ ] 65 組都有新圖，畫風和 Codex 那 120 張放在一起看不出明顯落差
- [ ] 逐張對照：人數、動物數、動作、物品和原圖一致；17 組有字的疊字正確
- [ ] `git status` 裡沒有任何 hanlin.js、qmedia、題目草稿的檔案
