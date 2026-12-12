r"""build_i4.py：I4「Jay 上網看海豚」= Muse take 1 的 2.10-5.70 s（鏡頭與筆電固定不動）＋程式畫的網頁。
網頁時間軸：0.40-1.20 往下捲 → 游標移到海豚影片 → 1.75 點一下 → 影片放大播放 → Jay 笑。
聲音：Muse 的房間聲壓低＋程式做的滾輪聲、滑鼠點按聲（沒有人聲）。輸出 muse/i4/i4_selected.mp4（1920x1080、24 fps、48 kHz）。"""
import subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).resolve().parent)); import i4_screen as S

R = Path(__file__).resolve().parents[1]; M = R / "muse" / "i4"; T = R / "work" / "muse_build"; T.mkdir(parents=True, exist_ok=True)
W, H, FPS, SR = 1920, 1080, 24, 48000; A0, N = 2.10, 86; D = N / FPS
SC0, SC1, OFF = 0.40, 1.20, 400; CLICK = 1.75; TICKS = (0.42, 0.54, 0.66, 0.79, 0.93, 1.08)
ez = lambda x: (lambda u: u * u * (3 - 2 * u))(min(max(x, 0), 1))
PG, HD = S.page(), S.header(); TM = OFF / (PG.height - (S.H - S.HEAD)); CARD = (40, 494 - OFF + S.HEAD, 630, 894 - OFF + S.HEAD)     # 影片卡 d2 捲動後在螢幕上的位置
BIG = Image.open(R / "i4" / "img" / "d2.png").convert("RGB")


def player(w, h, u):
    """正在播放的影片：同一張海豚圖慢慢推近＋上下浮動，下方有進度條"""
    z = 1.04 + 0.16 * u; bw = BIG.width / z; bh = bw * h / w
    if bh > BIG.height / 1.03: bh = BIG.height / z; bw = bh * w / h
    cx = BIG.width * (0.46 + 0.05 * u); cy = BIG.height * 0.48 + 14 * np.sin(u * 7)
    x = min(max(cx - bw / 2, 0), BIG.width - bw); y = min(max(cy - bh / 2, 0), BIG.height - bh)
    im = BIG.transform((w, h), Image.EXTENT, (x, y, x + bw, y + bh), Image.BICUBIC); d = ImageDraw.Draw(im, "RGBA")
    d.rounded_rectangle((28, h - 40, w - 28, h - 26), 7, fill=(255, 255, 255, 170)); d.rounded_rectangle((28, h - 40, 28 + (w - 56) * (0.04 + 0.16 * u), h - 26), 7, fill=(235, 60, 60, 255)); return im


def arrow(im, x, y, k=1.0):
    p = [(0, 0), (0, 74), (17, 58), (29, 86), (43, 80), (31, 53), (54, 53)]; s = 2; b = Image.new("RGBA", (70 * s, 100 * s), (0, 0, 0, 0)); d = ImageDraw.Draw(b)
    q = [((4 + a * k) * s, (4 + c * k) * s) for a, c in p]; d.polygon(q, fill=(20, 24, 40, 255)); d.line(q + q[:2], fill=(255, 255, 255, 255), width=9, joint="curve")
    b = b.resize((70, 100), Image.LANCZOS); im.paste(b, (round(x) - 4, round(y) - 4), b)


def screen(t):
    im = S.view(PG, HD, TM * ez((t - SC0) / (SC1 - SC0))); px, py = (CARD[0] + CARD[2]) / 2, (CARD[1] + CARD[3]) / 2 + 10
    if t >= CLICK:
        e = ez((t - CLICK - 0.05) / 0.30); full = (0, S.HEAD, S.W, S.H); x0, y0, x1, y1 = [round(a + (b - a) * e) for a, b in zip(CARD, full)]
        im.paste(player(x1 - x0, y1 - y0, (t - CLICK) / 1.85), (x0, y0))
    u = ez((t - 1.10) / 0.50); cx = 820 + (px - 820) * u; cy = 560 + (py - 560) * u; k = 0.86 if abs(t - CLICK) < 0.07 else 1.0
    if t < CLICK + 0.45: arrow(im, cx, cy, k)
    return im


def noise(n, lo, hi, seed):
    x = np.random.default_rng(seed).standard_normal(n); F = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR); F[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(F, n); return y / np.abs(y).max()


def burst(dur, lo, hi, tau, amp, seed):
    n = int(dur * SR); return (noise(n, lo, hi, seed) * np.exp(-np.arange(n) / SR / tau) * amp).astype(np.float32)


def put(tr, y, at):
    i = int(at * SR); tr[i:i + len(y)] += y[:len(tr) - i]


if __name__ == "__main__":
    c = S.grow(S.CORNERS, 3)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{A0 - 0.01:.3f}", "-i", str(M / "take1.mp4"), "-frames:v", str(N), "-vf", f"fps={FPS},scale={W}:{H}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    V = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3); assert len(V) == N, len(V)
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-crf", "13", "-preset", "medium", "-pix_fmt", "yuv420p", str(T / "i4.mp4")], stdin=subprocess.PIPE)
    for i in range(N): p.stdin.write(S.overlay(Image.fromarray(V[i]), screen(i / FPS), c).tobytes())
    p.stdin.close(); assert p.wait() == 0
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(A0), "-t", f"{D:.4f}", "-i", str(M / "take1.mp4"), "-vn", "-ac", "1", "-ar", str(SR), str(T / "i4a.wav")], check=True)
    x = sf.read(T / "i4a.wav", dtype="float32")[0]; tr = np.zeros(int(D * SR), np.float32); tr[:len(x)] = x[:len(tr)] * 10 ** (-10 / 20)
    for k, a in enumerate(TICKS): put(tr, burst(0.05, 1200, 5200, 0.009, 0.34, 10 + k), a); put(tr, burst(0.04, 250, 900, 0.012, 0.16, 30 + k), a)
    for dt, am in ((0.0, 0.62), (0.085, 0.40)): put(tr, burst(0.06, 1500, 7500, 0.008, am, 50), CLICK + dt); put(tr, burst(0.06, 300, 1100, 0.010, am * 0.5, 60), CLICK + dt)
    sf.write(T / "i4o.wav", tr, SR)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(T / "i4.mp4"), "-i", str(T / "i4o.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(M / "i4_selected.mp4")], check=True); print("ok", N, f"{D:.3f}s", "peak", np.abs(tr).max())
