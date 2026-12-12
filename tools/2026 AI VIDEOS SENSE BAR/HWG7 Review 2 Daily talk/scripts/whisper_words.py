"""whisper small.en word times + 0.1 s loudness of one or more clips:  python scripts/whisper_words.py a.mp4 [b.mp4 ...]"""
import subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8")
for f in sys.argv[1:]:
    pcm = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    segs, _ = m.transcribe(pcm, word_timestamps=True, vad_filter=False, temperature=0)
    print(f, " ".join(f"{w.word.strip()}[{w.start:.2f}-{w.end:.2f}]" for g in segs for w in g.words))
    print("  env", " ".join(f"{20 * np.log10(np.sqrt(np.mean(pcm[i:i + 1600] ** 2)) + 1e-6):.0f}" for i in range(0, len(pcm) - 1600, 1600)))
