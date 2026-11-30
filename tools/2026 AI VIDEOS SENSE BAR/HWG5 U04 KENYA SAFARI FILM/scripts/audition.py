"""Audition page: 配音試聽.html (every line, embedded mp3). Amani has A (as made) and B (4 semitones lower); counting has A/B."""
import base64, json, subprocess
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
V = json.loads((FILM / "voices.json").read_text(encoding="utf-8"))
T = V["tempo"]
TMP = FILM / "voices_final" / "_aud"; TMP.mkdir(parents=True, exist_ok=True)
ROBOT = "flanger=delay=1:depth=1:regen=8:width=40:speed=4,aecho=0.85:0.5:9:0.22"
NAME = {"narrator": "旁白", "teddy": "Teddy", "amber": "Amber", "abu": "Abu", "amani": "Amani"}


def b64(src, af=None):
    dst = TMP / (Path(src).stem + ("_x" if af else "") + ".mp3")
    cmd = ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(src)]
    if af:
        cmd += ["-af", af]
    subprocess.run(cmd + ["-ar", "44100", "-ac", "1", "-b:a", "128k", str(dst)], check=True)
    return base64.b64encode(dst.read_bytes()).decode()


def player(data):
    return f'<audio controls preload="none" src="data:audio/mpeg;base64,{data}"></audio>'


rows = []
for l in V["lines"]:
    sid = l["id"]
    a = player(b64(FILM / "voices_final" / f"{sid}.wav"))
    b = ""
    if l["who"] == "amani":
        b = player(b64(FILM / "voices" / f"{sid}.wav", f"rubberband=tempo={T}:pitch={2 ** (-4 / 12):.4f}:transients=smooth:formant=preserved,alimiter=limit=0.89:level=false"))
        out = FILM / "voices_final" / "_amani_B"; out.mkdir(exist_ok=True)
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(FILM / "voices" / f"{sid}.wav"), "-af",
                        f"rubberband=tempo={T}:pitch={2 ** (-4 / 12):.4f}:transients=smooth:formant=preserved,alimiter=limit=0.89:level=false",
                        "-ar", "48000", "-ac", "1", str(out / f"{sid}.wav")], check=True)
    elif (FILM / "voices" / f"{sid}w.wav").exists():
        b = player(b64(FILM / "voices" / f"{sid}w.wav", f"rubberband=tempo={T}:pitch=1:transients=smooth:formant=preserved,{ROBOT},alimiter=limit=0.89:level=false"))
    pilot = sid.startswith(("S05", "S06", "S07", "S08", "S09"))
    rows.append(f'<tr class="{"p" if pilot else ""}"><td>{sid}</td><td>{NAME[l["who"]]}</td><td>{l["text"]}</td><td>{a}</td><td>{b}</td></tr>')

html = f"""<!doctype html><meta charset="utf-8"><title>肯亞 Safari 配音試聽</title>
<style>body{{font-family:"Microsoft JhengHei",sans-serif;margin:20px;font-size:18px;color:#222;background:#fff}}
table{{border-collapse:collapse;width:100%}}td,th{{border-bottom:1px solid #ddd;padding:8px;text-align:left}}
tr.p{{background:#fff6d6}}audio{{width:230px;height:36px}}</style>
<h2>HWG5 U04 肯亞 Safari 配音試聽（28 句，0.8 倍）</h2>
<p>黃底＝斑馬段。Amani：A＝原聲（偏高），B＝降 4 半音。數數：A＝一個一個數（比較慢），B＝一口氣數。</p>
<table><tr><th>鏡</th><th>說話者</th><th>台詞</th><th>A</th><th>B</th></tr>{''.join(rows)}</table>"""
(FILM / "配音試聽.html").write_text(html, encoding="utf-8", newline="\n")
print(len(html) // 1024, "KB")
