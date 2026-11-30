"""Run ON THE COLAB VM:  /content/AI/Voice/venv/bin/python vm_voices.py /content/kenya [only ids...]
voices.json (lines with parts) -> voices/<id>.wav + picks.json. Each part is generated on its own (best dictation match wins)
and the parts are joined with the line's gap, so the start time of every number / sentence is known (parts t).
Prints [voices] progress and VOICES_DONE.
"""
import json, re, sys, difflib
from pathlib import Path
sys.path.insert(0, "/content/repo/tools")
from stt import _add_cuda_dll_dirs

ROOT = Path(sys.argv[1])
OUT = ROOT / "voices"; OUT.mkdir(parents=True, exist_ok=True)
V = json.loads((ROOT / "voices.json").read_text(encoding="utf-8"))
MODEL = "/content/AI/Voice/models/VoxCPM2"
DIG = {"1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six"}


def norm(t):
    t = t.lower().replace("'", "").replace("’", "")
    return " ".join(DIG.get(w, w) for w in re.sub(r"[^a-z0-9 ]", " ", t).split())


def main():
    import numpy as np, soundfile as sf, torch, parselmouth
    from voxcpm import VoxCPM
    _add_cuda_dll_dirs()
    from faster_whisper import WhisperModel
    tts = VoxCPM.from_pretrained(MODEL, load_denoiser=False, optimize=False, device="cuda")
    sr = tts.tts_model.sample_rate
    asr = WhisperModel("large-v3", device="cuda", compute_type="float16", download_root="/content/AI/Voice/models/whisper")

    def gen(text, seed, ref=None, control=None):
        torch.manual_seed(seed)
        kw = dict(text=(f"({control}){text}" if control else text), cfg_value=2.0, inference_timesteps=10,
                  normalize=False, denoise=False)
        if ref:
            kw["reference_wav_path"] = str(ref)
        return np.asarray(tts.generate(**kw), dtype=np.float32)

    def trim(w, thr=0.01, pad=0.06):
        idx = np.where(np.abs(w) > thr)[0]
        if len(idx) == 0:
            return w
        return w[max(0, idx[0] - int(pad * sr)):min(len(w), idx[-1] + int(pad * sr))]

    def f0(path):
        p = parselmouth.Sound(str(path)).to_pitch(pitch_floor=60, pitch_ceiling=700).selected_array["frequency"]
        p = p[p > 0]
        return round(float(np.median(p)), 1) if len(p) else 0.0

    refs = {}
    for who, desc in V["voices"].items():
        ref = OUT / f"ref_{who}.wav"
        if not ref.exists():
            if who in V["reuse_ref"]:
                raise SystemExit(f"Traceback: approved reference voice missing: {who}")
            tries = []
            for sd in V["amani_seeds"]:
                t = OUT / f"_ref_{who}_{sd}.wav"
                sf.write(t, trim(gen(V["design_text"], sd, control=desc)), sr, subtype="PCM_16")
                tries.append((f0(t), t))
                print(f"[voices] ref {who} seed {sd} f0={tries[-1][0]}Hz", flush=True)
            tries.sort(key=lambda x: x[0])
            sf.write(ref, sf.read(tries[len(tries) // 2][1])[0], sr, subtype="PCM_16")  # middle pitch
        refs[who] = f0(ref)
        print(f"[voices] ref {who} f0={refs[who]}Hz", flush=True)
    (OUT / "refs_f0.json").write_text(json.dumps(refs, indent=1), encoding="utf-8")

    only = sys.argv[2:]
    pf = OUT / "picks.json"
    picks = json.loads(pf.read_text(encoding="utf-8")) if (only and pf.exists()) else {}
    jobs = []
    for l in V["lines"]:
        if only and l["id"] not in only:
            continue
        jobs.append(l)
        if len(l["parts"]) >= 4:  # spare: the whole count in one breath
            jobs.append(dict(l, id=l["id"] + "w", parts=[l["text"]]))
    for l in jobs:
        who = l["who"]
        control = (f"{V['voices'][who]}; {l['tone']}; {V['pace']}" if V["line_control"].get(who, True) else None)
        ws, info, t = [], [], 0.0
        for pi, part in enumerate(l["parts"]):
            best = None
            for k in range(V["takes"]):
                f = OUT / f"{l['id']}_p{pi}_t{k}.wav"
                w = trim(gen(part, 2000 + k, ref=OUT / f"ref_{who}.wav", control=control))
                sf.write(f, w, sr, subtype="PCM_16")
                segs, _ = asr.transcribe(str(f), language="en", beam_size=5)
                heard = " ".join(s.text.strip() for s in segs)
                m = round(difflib.SequenceMatcher(None, norm(part), norm(heard)).ratio(), 3)
                c = dict(take=k, heard=heard, match=m, secs=round(len(w) / sr, 2), f0=f0(f))
                if best is None or m > best["match"] or (m == best["match"] and c["secs"] < best["secs"]):
                    best = c
            w = sf.read(OUT / f"{l['id']}_p{pi}_t{best['take']}.wav", dtype="float32")[0]
            info.append(dict(text=part, t=round(t, 3), **best))
            ws.append(w); t += len(w) / sr
            if pi < len(l["parts"]) - 1:
                g = np.zeros(int(l["gap"] * sr), dtype=np.float32)
                ws.append(g); t += len(g) / sr
        full = np.concatenate(ws)
        sf.write(OUT / f"{l['id']}.wav", full, sr, subtype="PCM_16")
        picks[l["id"]] = dict(who=who, text=l["text"], secs=round(len(full) / sr, 2),
                              match=min(i["match"] for i in info), parts=info)
        print(f"[voices] {l['id']} {who} match={picks[l['id']]['match']} secs={picks[l['id']]['secs']} "
              f"heard={[i['heard'] for i in info]}", flush=True)
        pf.write_text(json.dumps(picks, ensure_ascii=False, indent=1), encoding="utf-8")
    print("VOICES_DONE", flush=True)


if __name__ == "__main__":
    main()
