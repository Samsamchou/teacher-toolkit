# Project Baseline / 專案基線

- 我是國小英語老師 / I am an elementary English teacher.
- 所有檔案用繁體中文以及英文 / All project files use Traditional Chinese and English.
- 教學對象是國小 3–6 年級學生 / The teaching audience is Grade 3–6 elementary students.
- 專案名稱 / Project: `teacher-toolkit`。
- 工作根目錄 / Project root: `G:\我的雲端硬碟\teacher-toolkit\`。
- 每項工具都要保留可讀的來源、最小可運作版本與驗證紀錄 / Each tool keeps readable source, a minimal working version, and verification evidence.
- 不提交秘密資料 / Never commit secrets, credentials, tokens, cookies, or local agent settings.
- 英文單字／句子音檔（2026-12-19 起）/ Word and sentence audio: ffmpeg 插空白的 `anullsrc` 預設 8-bit，和配音 concat 會把整支降成 8-bit 而有背景嗡聲；空白一律加 `,aformat=sample_fmts=s16`，或用 `tools/共用音訊工具/audio_safe.py` 的 `concat_safe()`，串好先出 16-bit WAV 跑 `bit_guard()` 再轉 MP3，並保留原始錄音 / Always add `,aformat=sample_fmts=s16` to `anullsrc`, verify a 16-bit WAV before encoding MP3, and keep raw recordings. See `tools/動畫共用踩坑規則.md` §33.
