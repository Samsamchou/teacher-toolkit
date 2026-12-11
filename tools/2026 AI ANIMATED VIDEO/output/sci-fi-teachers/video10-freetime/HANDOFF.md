# 科幻雙老師影片 10（HWG7 U03 Free Time）交接

## 狀態（2026-12-11 更新）
- 10A 片語＋課本紅線母音（10:37）、10B 句型 I ___ in my free time.＋剪影練習＋默劇四選一（9:28）
- 全片 **v1.3（Charon 爆音＋嘴型修正）等老師定案**：`renders/video10A-v1.3.mp4`、`renders/video10B-v1.3.mp4`（＋`-720p.mp4`）。
- 舊檔（pilot、v1、v1.1、配音試聽 mp3，都有爆音）移到 `renders/archive-gemini-pop-20261211/` 與 `archive-gemini-pop-20261211/`（另有 v1.1 的 voice wav、timeline、run.json；v1.2 只換聲音版；v1.1 的分段 `renders/archive-gemini-pop-20261211/segs-10X/seg-XX.v1.1.mp4`）。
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

## v1.1 → v1.2：Gemini Charon 爆音（12/11）
- 根因：Gemini TTS 回傳的 `inline_data.data` 是**完整 WAV 檔**（RIFF 標頭＋PCM＋C2PA／SynthID 尾巴），舊程式當裸 PCM 再包一層 → 每句 Charon 開頭「啪」、結尾 0.16 秒雜訊（削波，峰值 1.26–1.41）。10A 7 句、10B 2 句。
- `build_voice_v1.py` 已修（`gemini_pcm()` 只取音框、`check_gemini_wav()` 擋住沒剝乾淨的快取）。
- `strip_gemini_riff.py`：把 `segs/*.wav` 剝成乾淨音框（原檔在 `segs/archive-riff-20261211/`），沒有重叫 Gemini。
- `patch_voice_v1_2.py A B`：只把配音軌裡那 9 句換成乾淨聲音，**時間軸、timeline、全片長度都不動**（10A 10:36.967、10B 9:27.900），再 `--assemble-only` 接回。
- **注意**：現在重跑 `build_voice_v1.py` 會得到不同時間軸（trim 會剪掉句尾靜音，每句 Charon 短 0.3–0.6 秒，後面全部前移）→ 要整支重渲。只改某段時，用現在的 voice wav／timeline，不要重跑 build_voice。
- v1.2：只換聲音，畫面和 v1.1 相同。
- v1.3（老師 12/11 同意重渲嘴型）：`patch_voice_v1_2.py A B --mouth` 用乾淨聲音重算 9 句的嘴型有聲段寫回 timeline（只動這 9 句的 words），`rerender_mouth_v1_3.sh` 重渲 10A seg 01、04、05、09、10、11 與 10B seg 00、06（8 段平行約 20 分鐘），`--assemble-only` 接成 v1.3，720p 照 pipeline 指令重壓。畫面只在這 9 句附近不同（之後到下一個關鍵格只有壓縮雜訊）；句中原本閉嘴的地方會張嘴、句尾多張的那一下沒了。

## v1 → v1.1 修正（12/05）
接力長字幕縮字級到三行、+3 卡標籤縮到卡寬、Comic Relief 沒有 → 改畫箭頭、Now you 句型列蓋住第二排標籤、片尾空的 Commons 作者行。

## 下一步
老師看 v1.3 → 定案或回饋（只重渲有問題的段）。
