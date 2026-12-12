"""python scripts/muse_sheet.py <mp4> <out.jpg> [fps=2]  → 每 0.5 秒一格，左上角印秒數"""
import sys,subprocess
v,o=sys.argv[1:3]; f=float(sys.argv[3]) if len(sys.argv)>3 else 2
subprocess.run(["ffmpeg","-v","error","-y","-i",v,"-vf",f"fps={f},scale=640:-1,drawtext=text='%{{pts\\:hms}}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6:fontfile='C\\:/Windows/Fonts/arial.ttf',tile=4x5","-frames:v","1","-q:v","3",o],check=True)
