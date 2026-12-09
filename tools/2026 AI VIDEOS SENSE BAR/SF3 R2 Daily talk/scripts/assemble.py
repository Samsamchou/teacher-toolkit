"""Assemble SF3 R2 Daily Talk 〈Tea Time at Shuiling's〉: 19 Flow clips (voices + ambience baked in) + S01/S02 code overlays
+ karaoke subtitles + quiet series music + ending.  Adapted from SF3 R1 scripts/assemble.py.
  python scripts/assemble.py   -> final/SF3R2_{1080p,720p}_{sub,nosub}.mp4, final/timeline.json, work/assemble/subs.ass
Rules (tools/動畫共用踩坑規則.md 6.x / 13.x):
- Clips from clips/selected.json; S01/S02 picture = work/S0x_ov.mp4 (overlays.py), audio = the clip's own track.
- Every spoken clip is gained so its speech (word-time span) has the same RMS; silent action clips get the median gain.
- Music (episode 1 theme, Music 3 seed 23, instrumental) sits 18 dB under the speech RMS for the whole main film (no rise
  between lines), 1-4 kHz dipped while someone speaks; ending: music back up, 3.5 s fade.
- Loudness: measure the mix with ebur128, one fixed gain to -16 LUFS, alimiter level=false (no loudnorm on a ducked mix).
- Subtitles: Comic Relief 88 (lines) / 82 italic (narration), MarginV 130 (>= 84 px from the bottom), white then yellow
  karaoke, speaker names in their own colors; each line ends >= 0.2 s before the next starts.
- No -shortest: audio is built to the exact video length."""
import json, re, subprocess
from pathlib import Path
import numpy as np
import soundfile as sf

FILM = Path(__file__).resolve().parents[1]
CFG = json.loads((FILM / "shots.json").read_text(encoding="utf-8"))
SEL = json.loads((FILM / "clips" / "selected.json").read_text(encoding="utf-8"))
WT = json.loads((FILM / "work" / "word_times.json").read_text(encoding="utf-8"))
WORK = FILM / "work" / "assemble"; WORK.mkdir(parents=True, exist_ok=True)
OUT = FILM / "final"; OUT.mkdir(exist_ok=True)
SR, FPS = 48000, 24
OVERLAY = {"S01": FILM / "work" / "S01_ov.mp4", "S02": FILM / "work" / "S02_ov.mp4"}
ENDING = FILM / "ending" / "ending.mp4"
MUSIC = FILM / "music" / "sf3_theme_s23_instrumental.wav"
MUSIC_UNDER_DB = -18.0       # music RMS relative to speech RMS (teacher 11/20 standard)
ENDING_MUSIC_DB = -8.0       # ending: music level relative to speech RMS
TARGET_LUFS = -16.0
NAME = {"ken": "Ken", "allen": "Allen", "shuiling": "Shuiling", "zunbo": "Zun-Bo"}
COLOR = {"ken": "&H003C8CFF", "allen": "&H00FFD27A", "shuiling": "&H00C8A0FF", "zunbo": "&H008CE6A0"}  # &HAABBGGRR
P = "SF3R2"


def run(*a):
    subprocess.run([str(x) for x in a], check=True)


def nframes(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries",
                        "stream=nb_read_packets", "-of", "csv=p=0", str(f)], capture_output=True, text=True)
    return int(r.stdout.strip())


def load(f, ch=1):
    tmp = WORK / "_rs.wav"
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", f, "-vn", "-ar", SR, "-ac", ch, tmp)
    return sf.read(str(tmp), dtype="float32")[0]


def ts(t):
    h, r = divmod(max(t, 0), 3600); m, r = divmod(r, 60)
    return f"{int(h)}:{int(m):02d}:{r:05.2f}"


def lufs(wav):
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(wav), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    i = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]); tp = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
    return i, tp


# 1) normalized 1080p / 24 fps silent segments
segs, t = [], 0.0
for k, s in enumerate(CFG["shots"]):
    i = s["id"]; clip = FILM / "clips" / i / SEL[i]
    vsrc = OVERLAY.get(i, clip)
    v = WORK / f"{k:02d}_{i}.mp4"
    if not v.exists() or v.stat().st_mtime < vsrc.stat().st_mtime:
        run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", vsrc, "-an",
            "-vf", "scale=1920:1080:flags=lanczos,fps=24,setsar=1,format=yuv420p",
            "-c:v", "libx264", "-preset", "medium", "-crf", "17", v)
    d = nframes(v) / FPS
    segs.append(dict(id=i, start=t, dur=d, file=v, clip=clip, shot=s))
    t += d
main_len = t
end_v = WORK / "ending.mp4"
if not end_v.exists() or end_v.stat().st_mtime < ENDING.stat().st_mtime:
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", ENDING, "-an", "-vf", "fps=24,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", "17", end_v)
end_len = nframes(end_v) / FPS
total = main_len + end_len
N = int(round(total * SR))

# 2) clip audio track, per-clip gain so every spoken line has the same speech RMS
def rms(x):
    return float(np.sqrt(np.mean(x ** 2))) + 1e-9

clips_audio, speech_rms = [], {}
for g in segs:
    a = load(g["clip"])
    n = int(round(g["dur"] * SR)); a = np.pad(a, (0, max(0, n - len(a))))[:n]
    w = WT.get(g["id"])
    if w:
        speech_rms[g["id"]] = rms(a[int(w[0]["s"] * SR): max(int(w[-1]["e"] * SR), int(w[0]["s"] * SR) + SR // 4)])
    clips_audio.append(a)
ref = float(np.median(list(speech_rms.values())))
gains = {k: ref / v for k, v in speech_rms.items()}
g_med = float(np.median(list(gains.values())))
track = np.zeros(N, np.float32); mask = np.zeros(N, np.float32)
fade = int(0.02 * SR)
for g, a in zip(segs, clips_audio):
    a = a * gains.get(g["id"], g_med)
    a[:fade] *= np.linspace(0, 1, fade); a[-fade:] *= np.linspace(1, 0, fade)
    a0 = int(round(g["start"] * SR)); track[a0:a0 + len(a)] += a[: N - a0]
    w = WT.get(g["id"])
    if w:
        mask[a0 + int(w[0]["s"] * SR): a0 + int(w[-1]["e"] * SR)] = 1
print("clip gains (dB):", {k: round(20 * np.log10(v), 1) for k, v in gains.items()}, "silent clips:", round(20 * np.log10(g_med), 1))

# 3) music bed
mus = load(MUSIC)
eq = WORK / "_music_eq.wav"
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", MUSIC, "-ar", SR, "-ac", 1, "-af", "equalizer=f=2000:t=h:w=3000:g=-8", eq)
mus_eq = sf.read(str(eq), dtype="float32")[0]


def fit_len(x):
    xf = 3 * SR
    while len(x) < N:
        x = np.concatenate([x[:-xf], x[-xf:] * np.linspace(1, 0, xf) + x[:xf] * np.linspace(0, 1, xf), x[xf:]])
    return x[:N]


mus, mus_eq = fit_len(mus), fit_len(mus_eq)
m_rms = rms(mus[: int(main_len * SR)])
k = int(0.25 * SR)
c = np.concatenate([[0.0], np.cumsum(mask, dtype=np.float64)])
idx = np.arange(N); lo = np.clip(idx - k // 2, 0, N); hi = np.clip(idx + k // 2, 0, N)
duck = np.clip(((c[hi] - c[lo]) / k).astype(np.float32) * 1.5, 0, 1)
gain = np.full(N, ref * 10 ** (MUSIC_UNDER_DB / 20) / m_rms, np.float32)
m0, ramp = int(main_len * SR), int(2.0 * SR)
g_end = ref * 10 ** (ENDING_MUSIC_DB / 20) / m_rms
gain[m0:m0 + ramp] = np.linspace(gain[0], g_end, ramp); gain[m0 + ramp:] = g_end
gain[:int(0.8 * SR)] *= np.linspace(0, 1, int(0.8 * SR))           # soft music start
fo = int(3.5 * SR); gain[N - fo:] *= np.linspace(1, 0, fo)
music = mus * gain * (1 - duck) + mus_eq * gain * duck
mix = track + music

# master: one fixed gain to -16 LUFS, then a peak limiter
raw = WORK / "_raw.wav"
pk = float(np.abs(mix).max()); sf.write(str(raw), np.stack([mix, mix], 1) * (0.5 / pk), SR)
i0, _ = lufs(raw)
gdb = TARGET_LUFS - i0
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", raw, "-af", f"volume={gdb:.2f}dB,alimiter=limit=0.84:level=false",
    "-ar", SR, "-c:a", "pcm_s16le", WORK / "mix.wav")
print("mix:", lufs(WORK / "mix.wav"))

# per-second check: music 18 dB under speech
sp_s, mu_s = [], []
for sec in range(int(main_len)):
    a, b = sec * SR, (sec + 1) * SR
    if mask[a:b].mean() > 0.5:
        sp_s.append(rms(track[a:b])); mu_s.append(rms(music[a:b]))
print(f"speech seconds: music vs clip audio = {20 * np.log10(np.median(mu_s) / np.median(sp_s)):.1f} dB (clip audio incl. ambience)")

# 4) karaoke subtitles
head = ("[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\n\n[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, "
        "ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
        "Style: Line,Comic Relief,88,&H0000E6FF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,5,2,2,80,80,130,1\n"
        "Style: Narr,Comic Relief,82,&H0000E6FF,&H00F0F0FF,&H00402000,&H64000000,0,1,0,0,100,100,0,0,1,5,2,2,80,80,130,1\n\n"
        "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
ev = []
for g in segs:
    s = g["shot"]; w = WT.get(g["id"])
    if not w:
        continue
    st0 = g["start"]
    a = max(st0, st0 + w[0]["s"] - 0.25)
    b = min(st0 + w[-1]["e"] + 1.2, st0 + g["dur"]) if s["speaker"] != "narrator" else st0 + g["dur"]
    b = max(b, st0 + w[-1]["e"] + 0.5)
    ev.append([a, b, s, w, st0])
for j in range(len(ev) - 1):
    ev[j][1] = min(ev[j][1], ev[j + 1][0] - 0.2)
lines = []
for a, b, s, w, st0 in ev:
    lead = st0 + w[0]["s"] - a
    parts = [f"{{\\k{max(0, round(lead * 100))}}}"]
    for kk, x in enumerate(w):
        nxt = w[kk + 1]["s"] if kk + 1 < len(w) else x["e"]
        parts.append(f"{{\\k{max(1, round((nxt - x['s']) * 100))}}}{x['w']} ")
    who = s["speaker"]
    if who == "narrator":
        style, name = "Narr", ""
    else:
        style = "Line"
        name = f"{{\\1c{COLOR[who]}\\2c{COLOR[who]}}}{NAME[who]}: {{\\1c&H0000E6FF&\\2c&H00FFFFFF&}}"
    lines.append(f"Dialogue: 0,{ts(a)},{ts(b)},{style},,0,0,0,,{name}{''.join(parts).rstrip()}")
ass = WORK / "subs.ass"
ass.write_text(head + "\n".join(lines) + "\n", encoding="utf-8-sig")

# 5) video: concat silent segments (copy), mux full audio (apad -t, no -shortest), burn subtitles, 720p
lst = WORK / "list.txt"
lst.write_text("".join(f"file '{g['file'].name}'\n" for g in segs) + "file 'ending.mp4'\n", encoding="utf-8")
silent = WORK / "silent.mp4"
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c:v", "copy", silent)
nf = nframes(silent); T = nf / FPS
nosub = OUT / f"{P}_1080p_nosub.mp4"
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", silent, "-i", WORK / "mix.wav", "-map", "0:v", "-map", "1:a",
    "-c:v", "copy", "-af", f"apad", "-t", f"{T:.4f}", "-c:a", "aac", "-b:a", "192k", nosub)
assp = ass.as_posix().replace(":", "\\:"); fdir = (FILM / "fonts").as_posix().replace(":", "\\:")
sub = OUT / f"{P}_1080p_sub.mp4"
run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", nosub, "-vf", f"ass='{assp}':fontsdir='{fdir}'",
    "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-c:a", "copy", sub)
for src, tag in ((sub, "sub"), (nosub, "nosub")):
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", src, "-vf", "scale=1280:720:flags=lanczos",
        "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-c:a", "aac", "-b:a", "128k", OUT / f"{P}_720p_{tag}.mp4")
(OUT / "timeline.json").write_text(json.dumps([dict(id=g["id"], start=round(g["start"], 3), dur=round(g["dur"], 3),
                                                    src=str(g["clip"].relative_to(FILM))) for g in segs], indent=1), encoding="utf-8")
print(f"done: main {main_len:.2f}s + ending {end_len:.2f}s = {total:.2f}s, {nf} frames; {len(lines)} subtitle lines")
