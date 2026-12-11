#!/bin/bash
# 2026-12-11 v1.3：只重渲有 Charon 句的分段（嘴型改用乾淨聲音算），輸出 seg-XX.mouth.mp4，全部成功才換掉舊段（舊段備份到 renders/archive-gemini-pop-20261211/segs-10X/）
cd "$(dirname "$0")"
run() { P=$1; K=$2; read G0 G1 < <(python -c "import json;s=json.load(open('renders/segs-10$P/run.json'))['segments'][$K];print(s[1],s[2])")
  V10_PART=$P python -I render_v1.py --segment $G0 $G1 renders/segs-10$P/seg-$(printf %02d $K).mouth.mp4 > renders/segs-10$P/seg-$(printf %02d $K).mouth.log 2>&1 && echo "OK $P $K" || echo "FAIL $P $K"; }
for K in 1 4 5 9 10 11; do run A $K & done
for K in 0 6; do run B $K & done
wait; echo ALLDONE
