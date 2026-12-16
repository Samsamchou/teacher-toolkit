"""Cut single footfalls out of the CC0 recordings (sfx/raw -> sfx/bank/<kind>_NN.wav, 48 kHz mono).
  python count-guess-films/src/sfx_bank.py
hoof  : bsb_0611 (one horse galloping on hard ground) - every hoof hit, 140 ms, fade out
grass : bsb_1843 / bsb_1844 (running in tall grass) - every step rustle, 220 ms (tiger paws)
growl : commons_angry_tiger - the loudest growl phrases, 1.2-2.0 s
Sources and licences: sfx/來源與授權.md. ASCII only."""
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
R = Path(__file__).resolve().parents[1] / "sfx"; RAW, BANK = R / "raw", R / "bank"
SR = 48000


def load(name):
    x, sr = sf.read(RAW / name, always_2d=True); x = x.mean(1)
    if sr != SR: x = resample_poly(x, SR, sr)
    return x


def onsets(x, win=0.01, min_gap=0.07, rise_db=12.0):
    """sample index of every sharp rise in energy"""
    n = int(SR * win); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, "same")) + 1e-6; db = 20 * np.log10(e)
    hop = n // 2; d = db[::hop]; out = []; floor = np.percentile(d, 30)
    for i in range(4, len(d)):
        if d[i] - d[i - 4] > rise_db and d[i] > floor + 18 and (not out or (i * hop - out[-1]) > min_gap * SR):
            j = i * hop - 4 * hop; out.append(j + int(np.argmax(np.abs(x[j:j + 5 * hop]))) - int(0.004 * SR))
    return out


def cut(x, at, dur, fade=0.4):
    a = max(0, at); y = x[a:a + int(dur * SR)].copy()
    k = int(len(y) * fade); y[-k:] *= np.linspace(1, 0, k) ** 2; y[:48] *= np.linspace(0, 1, 48)
    return y / (np.abs(y).max() + 1e-9) * 0.9


def write(kind, clips):
    for f in BANK.glob(kind + "_*.wav"): f.unlink()
    for i, y in enumerate(clips): sf.write(BANK / ("%s_%02d.wav" % (kind, i)), y.astype(np.float32), SR)
    print(kind, len(clips), "clips")


if __name__ == "__main__":
    BANK.mkdir(parents=True, exist_ok=True)
    x = load("bsb_0611.flac"); hp = sosfilt(butter(2, 60, "hp", fs=SR, output="sos"), x)
    on = onsets(hp, rise_db=14.0)
    # keep the hits that are clearly separated from the next one (a clean single hoof)
    hits = [a for a, b in zip(on, on[1:] + [len(x)]) if b - a > 0.09 * SR]
    write("hoof", [cut(hp, a, 0.14) for a in hits])
    g = []
    for f in ("bsb_1843.flac", "bsb_1844.flac"):
        y = load(f); g += [cut(y, a, 0.22, 0.6) for a in onsets(y, min_gap=0.18, rise_db=9.0)]
    write("grass", g)
    t = load("commons_angry_tiger.wav"); n = int(SR * 0.05); e = np.sqrt(np.convolve(t * t, np.ones(n) / n, "same"))
    peaks = []
    for i in np.argsort(-e[::n])[:400]:
        p = i * n
        if all(abs(p - q) > 2.5 * SR for q in peaks): peaks.append(p)
        if len(peaks) == 6: break
    write("growl", [cut(t, max(0, p - int(0.5 * SR)), 1.6, 0.5) for p in sorted(peaks)])
