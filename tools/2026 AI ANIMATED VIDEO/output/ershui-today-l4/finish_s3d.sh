#!/bin/sh
# RunPod 渲完的 3D 沙盤逐格（art/3d/raw/A_####.jpg、B_####.jpg）搬到 C 槽暫存（大量影格不放 G 槽），
# 只留幾張代表格在 G 槽給簡報用，並寫 engine/s3d.js（S3D = {A: 格數, B: 格數}）。
R=/c/Users/User/AppData/Local/Temp/ershui-l4-render
mkdir -p $R/art/3d/s
NA=$(ls art/3d/raw/A_*.jpg 2>/dev/null | wc -l); NB=$(ls art/3d/raw/B_*.jpg 2>/dev/null | wc -l)
[ "$NA" -gt 0 ] || { echo "沒有逐格"; exit 1; }
for f in A_0001 A_0150 A_0300 B_0100 B_0222; do [ -f art/3d/raw/$f.jpg ] && cp art/3d/raw/$f.jpg art/3d/$f.jpg; done
mv art/3d/raw/A_*.jpg art/3d/raw/B_*.jpg $R/art/3d/s/
echo "const S3D = {A: $NA, B: $NB};   // 3D 沙盤逐格數（finish_s3d.sh 產生；影格在 C 槽 $R/art/3d/s）" > engine/s3d.js
echo "A=$NA B=$NB → $R/art/3d/s"
