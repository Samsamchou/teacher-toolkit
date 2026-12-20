#!/bin/sh
# 把引擎、背景、角色、時間軸複製到 C 槽暫存再渲染（G 槽直接開 player.html 會逾時）
R=/c/Users/User/AppData/Local/Temp/ershui-l4-render
mkdir -p $R/art $R/narration $R/renders
cp -r engine $R/
mkdir -p $R/art/bg $R/art/chars && cp art/bg/*.png $R/art/bg/ && cp art/chars/*.png $R/art/chars/
mkdir -p $R/art/3d && cp art/3d/*.jpg $R/art/3d/ 2>/dev/null   # 逐格影格本來就在 C 槽 $R/art/3d/s（finish_s3d.sh 搬過去），這裡不覆蓋
[ -f art/worksheet.png ] && cp art/worksheet.png art/worksheet2.png $R/art/
cp narration/timeline.json narration/mix.wav $R/narration/
echo synced $R
