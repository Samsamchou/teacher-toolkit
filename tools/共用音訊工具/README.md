# 共用音訊工具 / Shared audio tools

`audio_safe.py`：英文單字／句子音檔的安全串接與雜音檢查，所有專案共用（2026-12-19 建立）。

## 為什麼要有這個

2026-12-19 領地爭奪戰的題目音檔被老師聽出「都有背景雜音」。原因是 ffmpeg 插空白的 `anullsrc` 預設 8-bit，
和配音一起 concat 時把整支音檔降成 8-bit，停頓出現約 −46 dB 的低頻嗡聲（原始錄音約 −69 dB）。共 547 支中招，
用原始錄音離線重做修好。詳見 `tools/動畫共用踩坑規則.md` 第 33 類、`tools/2026 pagamo/rdq/RDQ-spec-audio-noise-fix-20261219.md`。

## 用法

```python
import sys; sys.path.insert(0, r"G:\我的雲端硬碟\teacher-toolkit\tools\共用音訊工具")
from audio_safe import concat_safe, silence_input, bit_guard
concat_safe([0.5, "word.wav", 1.5, "word.wav", 0.8], "word.mp3", sr=24000, bitrate="64k")
```

```powershell
python "G:\我的雲端硬碟\teacher-toolkit\tools\共用音訊工具\audio_safe.py" check <檔案或資料夾>
```

- WAV：精確判斷是不是 8-bit。
- MP3：只能估「疑似」（講話很密、沒停頓的檔量不準），確定要用原始錄音重做比對。

## 驗證紀錄（2026-12-19）

- `concat_safe()` 做出的 t339 和修正版逐位元相同（相關 1.00000，差異 −180 dB）。
- 用舊寫法做的 8-bit WAV 被 `bit_guard()` 擋下，16-bit WAV 通過。
- 舊的 8-bit MP3 被 `check` 標成疑似（停頓 −45.7 dB），修正版判定正常（−71.9 dB）。
