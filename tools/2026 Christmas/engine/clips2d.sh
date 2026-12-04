#!/bin/bash
# clips2d.sh — 非 KIE 頁出無字動作片段 C:/tmp/xmas-2d/clips/Lxx.mp4，再出 4×4 抽格檢查圖
cd "G:/我的雲端硬碟/teacher-toolkit/tools/2026 Christmas/engine"
mkdir -p C:/tmp/xmas-2d/clips "../renders/2d/pages-check"
# 12/04 加 9 個原 KIE 頁（程式動畫版）和 L11；Lxx_mute＝第二次播放用的閉嘴版（說話頁 L06、L11、L23）
declare -A T0=([L04]=0.8 [L05]=9.3 [L07]=3.55 [L08]=7.4 [L14]=6.8 [L15]=12.0 [L16]=2.1 [L18]=10.4 [L19]=2.25 [L21]=11.5 [L06]=13.9 [L10]=0.6 [L11]=5.6 [L12]=11.3 [L13]=2.9 [L17]=5.4 [L20]=4.9 [L22]=0.4 [L23]=9.9 [L24]=17.9)
for p in "$@"; do
  pg=${p%_mute}; mq=""; [ "$pg" != "$p" ] && mq="&mute=1"
  python -X utf8 -I render.py read2d.html --query "page=$pg&clip=1$mq" --fps 24 --out "C:/tmp/xmas-2d/clips/$p.mp4" > "C:/tmp/xmas-2d/clips/$p.log" 2>&1
  python -X utf8 -I sheet2d.py "C:/tmp/xmas-2d/clips/$p.mp4" "../renders/2d/pages-check/$p-sheet.jpg" --t0 ${T0[$pg]} >> "C:/tmp/xmas-2d/clips/$p.log" 2>&1
  echo "$p $(tail -1 C:/tmp/xmas-2d/clips/$p.log)"
done
