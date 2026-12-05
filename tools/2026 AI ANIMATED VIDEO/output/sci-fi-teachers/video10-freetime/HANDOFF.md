# 科幻雙老師影片 10（HWG7 U03 Free Time）交接

## 狀態（2026-12-05 收工）
- 10A 片語＋課本紅線母音（10:37）、10B 句型 I ___ in my free time.＋剪影練習＋默劇四選一（9:28）
- 全片 **v1.1 已交，等老師定案**：`renders/video10A-v1.1.mp4`、`renders/video10B-v1.1.mp4`（＋`-720p.mp4`）。v1 檔保留在 renders/。
- 規格卡 `../rdq/RDQ-spec-video10-free-time-20261204.md`；腳本 Google 文件 `1ZmFAa6HKCB1GnM3I1TmvOadR3npmqMHRUHSOsFnh5qk`。

## 聲音
- Nova：edge-tts。Cosmo 中文：**Gemini TTS Charon**（`gemini-3.8-flash-tts`，取代故障的雲哲；系列之後都用）。
- `build_voice_v1.py`（`V10_PART=A|B`）：Gemini 提示分 AUDIO PROFILE／DIRECTOR'S NOTES／TRANSCRIPT 三段；每句 whisper small 比字數，不合重做（最多 4 次）；快取 `segs/`，用量 `segs/gemini_usage.jsonl`。金鑰只從環境變數讀。
- `check_voice_v1.py A|B`：英文 whisper 核對（不一致多為聽寫問題，見 check_voice_v1A/B.json）。

## 畫面
- `render_v1.py`（`V10_PART=A|B`，`RENDER_FROM`／`RENDER_UNTIL` 做試片，`--still 秒數` 抽單張）＋ `free_board.py`（片語卡、例字卡、發音鈕、剪影大畫面＋3、2、1、默劇、四選一、總覽接力、+3 卡）。
- 素材：`extract_frames.py` → `frames/clip-*`、`frames/mime-*`（不入庫，來源 free-time-guess 與 3D planet/資料/freetime）；`gen_art10.py` → `art/`（Codex 例字圖，不入庫）。
- 全片：在本資料夾執行
  `V10_PART=A python -I ../pilot-nova/run_segments.py --jobs 12 --renderer "$PWD/render_v1.py" --audio "$PWD/voice_v1A.wav" --out "$PWD/renders/video10A-v1.mp4" --segdir "$PWD/renders/segs-10A"`（B 同理）。
- **只改某段**：`V10_PART=A python -I render_v1.py --segment g0 g1 renders/segs-10A/seg-XX.mp4`（格數看 `renders/segs-10A/run.json`），再用 `--assemble-only` 接回。

## v1 → v1.1 修正（12/05）
接力長字幕縮字級到三行、+3 卡標籤縮到卡寬、Comic Relief 沒有 → 改畫箭頭、Now you 句型列蓋住第二排標籤、片尾空的 Commons 作者行。

## 下一步
老師看 v1.1 → 定案或回饋（只重渲有問題的段）。
