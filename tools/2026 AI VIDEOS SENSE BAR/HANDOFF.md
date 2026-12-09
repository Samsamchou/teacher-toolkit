# HANDOFF — 2026 AI VIDEOS SENSE BAR

最後更新：2026-10-23

## 目前狀態

- 2026-10-26：〈SF3 R1 Daily Talk — A Sunday with Grandma〉驗收通過，交接看 `SF3 R1 Daily talk/HANDOFF.md`。

- 範本片〈被狗吃掉的作業〉全雲端完成並驗收（1080p、39.4 秒、−15.8 LUFS，自審全過）。
  成片：`shanshiba-workflow-32gvram-64gram/pipeline/template_local/out/cut/film_1080p.mp4`
  （另有 `film_720p_phone.mp4`）。設定與自審結果備份在 `films/被狗吃掉的作業/`。
- Colab CLI 0.7.5 已用 uv 安裝並登入；G4 已關機。餘額 391.53 單元（開工前 399.68）。
- 上游 repo commit：`5cfcda0`（2026-10-23）。

## 2026-12-08 新增：純 Google Flow 路線（不用 Colab H3）

- 原因：Colab 開不了 H3。改裝山獅霸「純雲端 Google Flow」版：`shanshiba-workflow-pure-flow/`
  （上游 commit 6dda281，自己的 .git，不入庫）。圖片、影片、聲音都在 flow.google.com 生成，本機只跑 ffmpeg 剪接。
- 已裝：Chrome DevTools MCP（`~/.claude.json` 的 `chrome-devtools`，chrome-devtools-mcp@1.15.0 `--autoConnect`，已預先下載）、
  skill `flow-video`（`~/.claude/skills/flow-video/`，開頭加了本機路徑與本專案字幕規則）。
- 自檢：`flow_stage.py check-lines` 範例 4 鏡 OK、`assemble_flow.py --help` OK、`dub` 回 paused（正常）。Python 3.14 可用。
- 帳號：Google AI Pro，12/08 有 1,050 點（12/22 重設）。生圖 0 點；影片每支要扣點，**每次送影片前先報點數等老師同意**。
- 第一次用之前老師要做兩件事：①重開 Claude 應用程式（新 MCP 才會載入）；②在 Chrome 打開 `chrome://inspect/#remote-debugging`
  勾選「Allow remote debugging for this browser instance」，第一次連線時 Chrome 跳出提示要按允許。
  建議用只登入製片帳號的專用 Chrome 設定檔。若不想開遠端偵錯，也可以用 Claude in Chrome 操作 Flow（skill 有寫）。
- 指令（在 `shanshiba-workflow-pure-flow/` 下，PowerShell 先 `$env:PYTHONUTF8=1`）：
  - 上傳本機圖：`python flow/flow_stage.py stage <圖>`（chrome-devtools 只能從 TEMP 上傳）
  - 歸檔下載：`python flow/flow_stage.py collect --file <Downloads 裡的 mp4> --out <work>/S01/flow_raw.mp4`
  - 組裝：`python pipeline/template_flow/assemble_flow.py <shots.json> --work-dir work --out-dir cut`
    （預設中文字幕字體源石黑體；英文片要改 Comic Relief、字幕上移 56 px，尚未改）
- 注意：Flow 講話鏡用 Omni 1.2 Flash「素材」模式＋@語音，4 秒鏡中文 ≤12 字；控首尾畫面用「影格」模式（不能掛語音）。
  英文台詞的字數上限上游沒測過，第一支片要先試。

## 環境

- Colab CLI：`uv tool install google-colab-cli`，登入用 `colab usage`（瀏覽器按允許、授權碼貼回終端機）。
  0.7.5 在 Windows 不用跑 repo 的 `colab_cli_windows_patch.py` 就能用。
- 本機 Python 3.14，只用來跑 `cloud/colab_h3.py`（只用標準函式庫）。
- 在 PowerShell 執行前先 `$env:PYTHONUTF8=1`。

## 做一支片的順序（三個人工關卡）

在 `shanshiba-workflow-32gvram-64gram/` 底下執行；新片先把 `pipeline/template_local/` 複製成 `pipeline/<片名>/` 再改 `film.json`。

1. `colab usage` 查餘額、說明費用與 H3 授權地區，由老師決定。
2. `python cloud/colab_h3.py start`：開 G4、完整安裝（約 9–10 分鐘、約 1.5 單元）。
3. `python cloud/colab_h3.py film pipeline/<片名> chars masters frames`
   → 看 `out/first/_sheet.jpg`。**關卡 1。**
4. `python cloud/colab_h3.py film pipeline/<片名> voices h3`
   → 看 `out/voice_picks.json`（聽到的與原文比對）、`out/review/clips_*.jpg`。**關卡 2。**
   念錯：`film.json` 的 `seeds` 加 `"h3_<鏡>": 新數字`，刪掉該鏡 `clip.mp4`（本機和 VM 都要刪），`$env:ONLY="<鏡>"` 再跑 `h3`。
5. `python cloud/colab_h3.py film pipeline/<片名> amb edl music ending cut review`
   → 看 `out/review/*_review.json`、`*_asr.json`、`*_pass1.jpg`。
6. `python cloud/colab_h3.py stop`，再 `colab usage` 記下用掉的單元。成片給老師看。**關卡 3。**

等老師審的時候用 `python cloud/colab_h3.py keepalive --minutes 20` 保住機器（閒置約 20 分鐘會被收回），下一段開跑前先停掉 keepalive。

## 這次改過的設定（範本片）

- `seeds` 加 `"h3_S1": 4242`：S1 第一次抽的 seed 聽寫不符，換 4242。
- S1 聽寫一直是「好，左右交上來」（0.67），老師親耳聽過確認念的是「作業」，用 `ALLOW_REVIEW=1` 放行。

## 踩坑

| 問題 | 原因 | 做法 |
|---|---|---|
| BreezyVoice 固定配音在 Colab 失敗（`BadZipFile`） | g2pW 讀音模型的官方網址 `storage.googleapis.com/esun-ai/g2pW/G2PWModel-v2-onnx.zip` 已 404，repo 沒附檔 | 只有個人上傳的鏡像，且模型裡的 `config.py` 會被執行，沒有可信來源前不用；改抽 H3 seed，或老師聽過放行 |
| 聽寫把 H3 念的「作業」聽成「左右」 | faster-whisper 誤聽 | 先把片段給老師聽，不直接判定念錯 |
| 重抽某一鏡沒有重做 | `film` 只會上傳、覆蓋，不會刪 VM 上的舊檔 | 本機和 VM 都要刪 `out/h3/<鏡>/clip.mp4` |
| `colab exec` 執行 `pkill -f make_film` 沒反應 | 樣式比對到 exec 自己，把自己砍掉 | 用 PID `kill`，再對 ComfyUI 送 `/queue {"clear": true}`、`/interrupt` |
| `colab exec` 報 `U+FEFF` 語法錯誤 | PowerShell 管線會加 BOM | 用 Bash 的 `printf ... \| colab exec` |
| VM 輸出的中文變亂碼 | Windows 主控台編碼 | 下載回本機後再用 UTF-8 讀 JSON |
| clone 下來的 repo `git status` 全部顯示刪除 | 在 Google 雲端硬碟上 clone，最後一步 `index.lock` → `index` 沒改名成功 | 確認沒有 git 在跑後把 `.git/index.lock` 改名成 `.git/index`（2026-10-23 已修好） |

## 待辦

- 下一支片：照上面的順序，從 `template_local` 複製成新片資料夾。
- 若要用 BreezyVoice 備案，先找到可信的 g2pW 模型來源。
