"""英文單字／句子音檔的安全串接與雜音檢查（2026-12-19 背景嗡聲事件後建立，所有專案共用）。

事件：ffmpeg 的 lavfi `anullsrc`（插入空白用）預設是 8-bit（u8）。拿它和配音一起 concat／amix 時，
ffmpeg 會把整支音檔降成 8-bit，停頓時出現約 −46 dB 的低頻嗡聲（乾淨約 −65～−75 dB）。
領地爭奪戰題庫 547 支音檔中招，用原始錄音離線重做才修好。

用法一：在自己的程式裡 import（或整段複製）
    from audio_safe import silence_input, concat_safe, bit_guard
    concat_safe([0.5, "a.wav", 2.5, "a.wav", 0.8], "out.mp3", sr=24000, bitrate="64k")
    # 數字＝空白秒數（16-bit），字串／Path＝音檔；先出 16-bit WAV 驗位元深度，通過才轉 MP3

用法二：檢查現有檔案
    python audio_safe.py check <檔案或資料夾...>
    WAV：精確判斷是不是 8-bit（取樣幾乎都是 256 的倍數）。
    MP3：只能估計（停頓的小聲片段中位數落在 −50～−42 dB 判「疑似」），疑似的要用原始錄音重做比對才算數。
"""
import subprocess, sys, wave
from pathlib import Path


def silence_input(sec, sr=24000):
    """ffmpeg 輸入參數：sec 秒的 16-bit 單聲道空白。千萬不要只寫 anullsrc=r=..:cl=mono:d=..（那是 8-bit）。"""
    return ["-f", "lavfi", "-i", f"anullsrc=r={sr}:cl=mono:d={sec},aformat=sample_fmts=s16"]


def bit_guard(wav):
    """WAV 被降成 8-bit 就丟 SystemExit（8-bit 轉 16-bit 後每個取樣都是 256 的倍數）。"""
    import numpy as np
    with wave.open(str(wav), "rb") as w:
        if w.getsampwidth() == 1: raise SystemExit(f"音檔是 8-bit：{wav}")
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    nz = x[x != 0]
    if len(nz) > 1000 and float(np.mean(nz % 256 == 0)) > 0.99:
        raise SystemExit(f"音檔被降成 8-bit（會有背景嗡聲）：{wav}，先停下來檢查")


def concat_safe(seq, dst, sr=24000, bitrate="64k"):
    """seq：數字（空白秒數）或音檔路徑。輸出 MP3（或 .wav）；中途先出 16-bit WAV 驗位元深度。"""
    dst = Path(dst); inputs, labels = [], []
    for k, s in enumerate(seq):
        inputs += silence_input(s, sr) if isinstance(s, (int, float)) else ["-i", str(s)]
        labels.append(f"[{k}:a]")
    chk = dst.with_suffix(".check.wav")
    flt = "".join(labels) + f"concat=n={len(seq)}:v=0:a=1,aresample={sr}[o]"
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *inputs, "-filter_complex", flt,
                    "-map", "[o]", "-ac", "1", "-c:a", "pcm_s16le", str(chk)], check=True)
    bit_guard(chk)
    if dst.suffix.lower() == ".wav": chk.replace(dst); return dst
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(chk), "-c:a", "libmp3lame", "-b:a", bitrate, str(dst)], check=True)
    chk.unlink(); return dst


def pause_floor(p):
    """停頓的小聲片段（非數位靜音、低於 −35 dB）中位數；講話很密沒停頓的檔回 None（量不準）。"""
    import numpy as np
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", "24000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    y = np.frombuffer(b, np.float32); n = 480
    if len(y) < n * 20: return None
    d = 20 * np.log10(np.maximum(np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1)), 1e-9))
    q = d[(d > -90) & (d < -35)]
    return float(np.median(q)) if len(q) >= 50 else None


def check(paths):
    files = [f for p in map(Path, paths) for f in ([p] if p.is_file() else sorted(p.rglob("*"))) if f.suffix.lower() in (".wav", ".mp3", ".m4a")]
    bad = 0
    for f in files:
        if f.suffix.lower() == ".wav":
            try: bit_guard(f); print(f"✔ 16-bit  {f}")
            except SystemExit as e: bad += 1; print(f"✖ {e}")
        else:
            v = pause_floor(f)
            if v is None: print(f"・ 停頓太少量不準  {f}")
            elif -50 < v < -42: bad += 1; print(f"⚠ 疑似 8-bit 嗡聲（停頓 {v:.1f} dB）  {f}")
            else: print(f"✔ 停頓 {v:.1f} dB  {f}")
    print(f"共 {len(files)} 個，有問題／疑似 {bad} 個"); return bad


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] != "check": print(__doc__); sys.exit(1)
    sys.exit(1 if check(sys.argv[2:]) else 0)
