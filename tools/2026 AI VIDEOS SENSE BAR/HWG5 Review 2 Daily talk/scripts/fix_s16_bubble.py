"""S16：Flow 自己畫出「Take care!」對話泡泡 → 用同一支影片前後的乾淨背景補掉（鏡頭固定、泡泡沒碰到人物）。0 點。"""
import subprocess, numpy as np
from pathlib import Path
from PIL import Image, ImageFilter
W,H=1280,720; raw=Path("flow/s16_flow_raw.mp4"); org=Path("flow/s16_flow_raw_bubble_original.mp4")
if not org.exists(): raw.rename(org)
d=subprocess.run(["ffmpeg","-v","error","-i",str(org),"-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
f=np.frombuffer(d,np.uint8).reshape(-1,H,W,3).astype(np.float32).copy()
X0,X1,Y0,Y1=842,1022,200,283                       # 泡泡範圍（帽子最高點在 y≈288）
pre=np.median(f[4:16],0); post=np.median(f[72:90],0)
box=lambda a:a[Y0:Y1,X0:X1]
dif=[float(np.abs(box(g)-box(pre if i<40 else post)).mean()) for i,g in enumerate(f)]
hit=[i for i,v in enumerate(dif) if v>3.0]; a,b=hit[0]-2,hit[-1]+3; print("補的範圍：第",a,"–",b,"格")
m=Image.new("L",(W,H),0); m.paste(255,(X0+4,Y0+4,X1-4,Y1-3)); m=np.asarray(m.filter(ImageFilter.GaussianBlur(2)),np.float32)[...,None]/255
for i in range(a,b+1):
    t=(i-a)/(b-a); plate=pre*(1-t)+post*t
    f[i]=f[i]*(1-m)+plate*m
p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r","24","-i","-","-i",str(org),"-map","0:v","-map","1:a","-c:v","libx264","-crf","12","-preset","slow","-pix_fmt","yuv420p","-c:a","copy",str(raw)],stdin=subprocess.PIPE)
p.stdin.write(f.round().clip(0,255).astype(np.uint8).tobytes()); p.stdin.close(); assert p.wait()==0
