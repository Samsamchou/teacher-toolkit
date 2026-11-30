"""Ambient sounds made by code (no downloads, no licence questions): work/sfx/hooves.wav, water.wav, wind.wav (48 kHz mono loops).
  python -X utf8 scripts/make_sfx.py
"""
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

OUT = Path(__file__).resolve().parents[1] / "work" / "sfx"; OUT.mkdir(parents=True, exist_ok=True)
SR = 48000
rng = np.random.default_rng(1130)


def bp(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], btype="band", fs=SR, output="sos"), x)


def save(name, x, fade=0.4):
    k = int(fade * SR); x = x.copy(); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)
    sf.write(OUT / name, (x / (np.abs(x).max() + 1e-9) * 0.8).astype(np.float32), SR); print("saved", name, round(len(x) / SR, 1), "s")


# hooves: six animals, four-beat gallop each, slightly different tempo and distance
n = SR * 9; h = np.zeros(n)
t = np.arange(int(0.16 * SR)) / SR
for z in range(6):
    T = rng.uniform(0.43, 0.50); amp = rng.uniform(0.45, 1.0); t0 = rng.uniform(0, T)
    while t0 < 9 - 0.6:
        for off in (0.0, 0.085, 0.165, 0.25):
            f = rng.uniform(80, 125)
            thump = np.sin(2 * np.pi * (f * t - 60 * t * t)) * np.exp(-t * 42)
            click = bp(rng.standard_normal(len(t)), 700, 2600) * np.exp(-t * 95) * 0.22
            a = int((t0 + off + rng.normal(0, 0.008)) * SR)
            if 0 <= a < n - len(t):
                h[a:a + len(t)] += (thump + click) * amp * rng.uniform(0.8, 1.0)
        t0 += T
h += bp(rng.standard_normal(n), 60, 220) * 0.05             # ground rumble
save("hooves.wav", h)

# water: animals drinking - small plips and soft lapping
n = SR * 9; w = np.zeros(n)
t0 = 0.1
while t0 < 9 - 0.2:
    d = rng.uniform(0.04, 0.08); tt = np.arange(int(d * SR)) / SR
    f0 = rng.uniform(450, 950)
    plip = np.sin(2 * np.pi * (f0 * tt + f0 * 0.6 / d * tt * tt / 2)) * np.exp(-tt * 55) * rng.uniform(0.3, 1.0)
    a = int(t0 * SR); w[a:a + len(tt)] += plip
    t0 += rng.exponential(0.19)
lap = bp(rng.standard_normal(n), 300, 1600) * (0.5 + 0.5 * np.sin(2 * np.pi * 2.7 * np.arange(n) / SR + rng.uniform(0, 6))) ** 2
save("water.wav", w + lap * 0.10)

# wind in dry grass
n = SR * 12
x = bp(rng.standard_normal(n), 180, 1100) + bp(rng.standard_normal(n), 2500, 6000) * 0.25
lfo = 0.55 + 0.45 * np.sin(np.linspace(0, 12 * 2 * np.pi / 3.1, n)) * np.sin(np.linspace(0, 12 * 2 * np.pi / 7.3, n))
save("wind.wav", x * lfo, fade=0.6)
