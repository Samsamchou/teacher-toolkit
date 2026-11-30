#!/usr/bin/env bash
# Colab H3 run: G4 -> A100, H3-only install, batch of the given shots, download, ALWAYS stop the machine.
#   bash scripts/run_h3.sh S02 S03 ...
export PYTHONUTF8=1
HERE="$(cd "$(dirname "$0")/.." && pwd)"; cd "$HERE" || exit 1
SB="$(cd .. && pwd)"; H3="$SB/shanshiba-workflow-32gvram-64gram/cloud/colab_h3.py"
date
python -u scripts/colab_open.py > /tmp/kenya_open.log 2>&1; rc=$?
cat /tmp/kenya_open.log
if [ $rc -ne 0 ]; then echo "NO_MACHINE"; colab usage 2>&1 | tail -3; exit 2; fi
GPU=$(grep -o "OPENED .*" /tmp/kenya_open.log | awk '{print $2}')
stop() { python "$H3" --name kenya stop; colab usage 2>&1 | tail -3; date; }
trap stop EXIT
if [ "$GPU" = "G4" ]; then timeout 2400 python -u "$SB/colab_guard/colab_guard.py" start --name kenya --h3-only || exit 3
else timeout 2400 python -u "$H3" --name kenya start --h3-only --instances 1 || exit 3; fi
echo "INSTALLED $GPU"; date
SPECS=(); for s in "$@"; do SPECS+=("h3/$s/spec.json"); done
timeout 6000 python -u "$H3" --name kenya batch "${SPECS[@]}"; echo "BATCH rc $?"
