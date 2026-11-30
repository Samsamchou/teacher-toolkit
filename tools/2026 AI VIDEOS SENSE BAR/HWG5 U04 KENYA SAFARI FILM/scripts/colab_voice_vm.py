"""Voice-only Colab machine (VoxCPM2 + faster-whisper; no H3, no image models): small GPU, short install.
  python -X utf8 scripts/colab_voice_vm.py start [--gpu L4]
  python -X utf8 scripts/colab_voice_vm.py stop
"""
import argparse, sys, tempfile
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM.parent / "shanshiba-workflow-32gvram-64gram" / "cloud"))
import colab_h3 as C  # noqa: E402

SETUP = r"""set -u
AI=/content/AI; REPO=/content/repo; export UV_HTTP_TIMEOUT=300
command -v uv >/dev/null || pip install -q uv
filt() { grep -viE '^(torch|torchaudio|torchvision|triton|triton-windows|nvidia-vfx|pywin32|pypiwin32|wmi)==' "$1"; }
(cd $REPO/setup && AI_ROOT=$AI python download.py downloads_voxcpm2.json > /content/dl_vox.log 2>&1 && echo "[voice] model OK" || echo "[voice] model FAILED") &
DL=$!
uv venv -q -p 3.12 $AI/Voice/venv; VP=$AI/Voice/venv/bin/python
uv pip install -q --python $VP torch==2.14.0 torchaudio==2.11.0 torchvision==0.29.0 --index-url https://download.pytorch.org/whl/cu130 \
  && filt $REPO/setup/env/requirements_voice_venv.txt > /content/req_voice.txt \
  && uv pip install -q --python $VP --no-deps -r /content/req_voice.txt --index-strategy unsafe-best-match \
  && $VP -c "import voxcpm, faster_whisper, parselmouth" && echo "[voice] env OK" || echo "[voice] env FAILED"
$VP -c "from huggingface_hub import snapshot_download as s; s('openbmb/VoxCPM2', revision='32279effe8c19989596f05d353d1447f51d9e915', local_dir='$AI/Voice/models/VoxCPM2')" >/dev/null 2>&1 && echo "[voice] small files OK" || echo "[voice] small files FAILED"
$VP -c "from faster_whisper import WhisperModel; WhisperModel('large-v3', device='cpu', download_root='$AI/Voice/models/whisper')" >/dev/null 2>&1 && echo "[voice] whisper OK" || echo "[voice] whisper FAILED"
wait $DL
echo VOICE_SETUP_DONE
"""

ap = argparse.ArgumentParser()
ap.add_argument("cmd", choices=["start", "stop"])
ap.add_argument("--name", default="kenya")
ap.add_argument("--gpu", default="L4")
a = ap.parse_args()
if a.cmd == "stop":
    print(C.cx(["stop", "-s", a.name], check=False)[-300:])
    print("balance", C.balance())
    sys.exit()
C.new_session(a.name, a.gpu)
C.upload(a.name, C.repo_bundle(), "/content/repo.tgz")
C.vm_sh(a.name, "cd /content/repo && tar xzf /content/repo.tgz && echo ok")
sh = Path(tempfile.mkdtemp()) / "voice_setup.sh"
sh.write_text(SETUP, encoding="utf-8", newline="\n")
C.upload(a.name, sh, "/content/voice_setup.sh")
C.vm_sh(a.name, "cd /content && nohup bash voice_setup.sh > voice_setup.log 2>&1 &")
C.poll(a.name, "/content/voice_setup.log", "VOICE_SETUP_DONE", fail=("FAILED",), every=30, limit=1200, show=r"^\[voice\]")
print("ready; balance", C.balance(), flush=True)
