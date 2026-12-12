# 效果小圖示：裁掉透明邊、輸出遊戲用 webp，並把 15 種道具疊好做總覽
import numpy as np, glob, sys, os
from PIL import Image, ImageDraw, ImageFont
sys.stdout.reconfigure(encoding="utf-8")
R=sys.argv[1]; D="../app/site/public/items/"; OUT=D+"badges/"; os.makedirs(OUT,exist_ok=True); B={}
for f in sorted(glob.glob("badges/*.png")):
    n=os.path.basename(f)[:-4]; im=Image.open(f); m=im.mode; im=im.convert("RGBA"); a=np.asarray(im).copy()
    a[...,3][a[...,3]<24]=0; im=Image.fromarray(a); im=im.crop(im.getchannel("A").getbbox()); B[n]=im
    o=im.copy(); o.thumbnail((192,192),Image.LANCZOS); o.save(OUT+n+".webp",quality=90,method=6)
    print(n,m,im.size,"→",o.size,os.path.getsize(OUT+n+".webp")//1024,"KB","透明",round(float((a[...,3]==0).mean()),2))
B["chest"]=Image.open(D+"chest-closed.webp").convert("RGBA")
def icon(item,badge,txt,S=320):
    o=Image.open(D+item+".webp").convert("RGBA").resize((S,S),Image.LANCZOS); b=B[badge]; h=S*.35; s=min(h/b.height,S*.42/b.width)
    b=b.resize((round(b.width*s),round(b.height*s)),Image.LANCZOS); f=ImageFont.truetype(R,round(S*.18)); d=ImageDraw.Draw(o); tw=d.textlength(txt,font=f) if txt else 0
    x=S-b.width-(tw+S*.035 if txt else 0); o.alpha_composite(b,(max(0,round(x)),S-b.height))
    if txt: d.text((S-tw-S*.035,S-h*.48),txt,font=f,fill="white",stroke_width=round(S*.028),stroke_fill="#14233f",anchor="lm")
    return o
L=[("guava","bolt","+30","珍珠芭樂","能量 +30",0),("pomelo","bolt","+60","白柚","能量 +60",0),("eggplant","cross","","麻糬茄","刪掉一個錯誤選項",0),("rice","bolt","0","濁水米","下一題不扣能量",0),("bittermelon","bolt-back","","白玉苦瓜","答錯時能量全部退回",0),
("bucket","heart","","圳水桶","一塊地體力補滿",0),("monkeycard","swap","","獼猴換題卡","換一題，不另外扣能量",0),("shield","lock","24h","圳水護盾","一塊地 24 小時不會被搶",1),("ticket","pin","","集集線火車票","挑戰一塊不相鄰的地",1),("inkstone","retry","","螺溪石硯","答錯時可以再選一次",1),
("petals","chest","+1","花旗木花瓣","佔領時多開一個寶箱",1),("scarf","star","×2","跑水紅頭巾","3 題，答對的星星加倍",1),("honey","hit","×2","龍眼蜜","下一次答對，傷害加倍",2),("blessing","lock","2h","水鈴的祝福","全部的地 2 小時不會被搶",2),("sluice","land","+1","八堡圳開閘","佔領時多得一塊空地",2)]
C=["#4c9a5b","#2f78c4","#b0762a"]; Z=ImageFont.truetype("C:/Windows/Fonts/msjhbd.ttc",30); Z2=ImageFont.truetype("C:/Windows/Fonts/msjh.ttc",21)
W,H=340,400; s=Image.new("RGB",(5*W+20,3*H+16),"#eef4fb"); d=ImageDraw.Draw(s)
for k,(i,b,t,z,e,r) in enumerate(L):
    x=10+k%5*W; y=8+k//5*H; d.rounded_rectangle((x+6,y+6,x+W-6,y+H-6),20,fill="white",outline=C[r],width=4)
    o=icon(i,b,t,270); s.paste(o,(x+35,y+20),o); d.text((x+W/2,y+322),z,font=Z,fill="#223",anchor="mm"); d.text((x+W/2,y+360),e,font=Z2,fill="#445",anchor="mm")
s.save("badge_all.png")
