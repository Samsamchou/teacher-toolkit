---
rdq_version: 1
edition: claude-code
task: HWG5 U04 小考 A 音檔改用 Gemini TTS
domain: dev
date: 2026-12-13
status: confirmed
telemetry:
  mode: lite
  rounds: 1
  questions: 3
  q4_adopted: 3
  revisions: 0
downstream: self
---

# RDQ 需求規格：小考 A 音檔改用 Gemini TTS

## 一句話任務
把 HWG5 U04 線上小考 A 的 27 個聽力音檔改用 Gemini TTS 重做，用 Gemini 逐題核對，在電腦上做好放進網站。

## 已確認（老師 2026-12-13）
- **1A**：全部 27 題改用 Gemini，女孩 Leda、男孩 Puck，單字用 Leda（同 Starter-U1 小考）。
- **2A**：做好後用 Gemini 逐題盲聽核對單字，有問題的片段重做。
- **3C**：不設費用上限，做完報帳；預估約 US$0.4～0.6，核對另約 US$0.1。
- **以後建立題庫，需要音檔都改用 Gemini**（已記進記憶）。

## 已採納建議
- ① 先做 2 題試聽（1 題單字、1 題對話），老師滿意再做全部。
- ② Gemini 限速超過 30 分鐘，先問老師，再改用 OpenAI TTS 備援。
- ③ 每一筆花費記在小考資料夾的帳本，做完報總額。

## 待確認假設
- 試聽題 → 聽四-3 turtle（單字）、聽七-4（男孩＋女孩的 There is／There are 對話）。
- 格式照命題原則：1× 生成，再單次降速成 0.8 倍、音高不變；每題念兩遍；聽三每字兩遍、不念題號；不裁開頭靜音。
- 免費 edge-tts 版保留在 `音檔_edge-tts舊版/`，不再使用。

## 本次不納入
- 正式站開 Gemini 或語音合成；人物圖（另一步，用 Flow）。

## 一段式需求規格
用 **Gemini TTS**（模型同 `HWG5_小考_Starter-U1_20261031/_紀錄/audio/tts_run.py`，女孩 **Leda**、男孩 **Puck**、單字 Leda），在電腦上重做 **HWG5 U04 線上小考 A** 的 **27** 個聽力音檔。
- 格式：1× 生成，再降速成 **0.8 倍**，音高不變；每題念兩遍；聽三依序念、每字兩遍；不裁開頭靜音。
- 存到 `題目草稿/HWG5-U4-小考A/音檔_0.8倍速_每題/`。
- 順序：先做 **聽四-3、聽七-4** 兩題給老師試聽，同意後做其餘 25 題。
- 核對：用 Gemini 逐題盲聽核對，有問題的重做。
- 記帳：每筆花費記在 `音檔_帳本.json`，做完報總額，不設上限。
- 限速：超過 30 分鐘先問老師，再改用 OpenAI TTS 備援。

## 驗收條件
- [x] 2 題試聽檔老師聽過、同意。
- [x] 27 題都有 0.8 倍音檔，Gemini 核對全部通過（或重做後通過）。
- [x] 帳本總額回報給老師。
