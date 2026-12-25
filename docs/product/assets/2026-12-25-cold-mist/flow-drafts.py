from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, math, subprocess
ROOT=Path(__file__).parent
W,H=1440,820
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
BOLD='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def font(size,bold=False):return ImageFont.truetype(BOLD if bold else FONT,size)
fonts={(n,b):font(n,b) for n in [13,14,15,16,17,18,20,21,22,26,30,35] for b in [0,1]}
def T(d,xy,s,n=16,c='#202431',b=False,anchor=None):d.text(xy,s,font=fonts[n,b],fill=c,anchor=anchor)
def RR(d,b,c,r=12,outline=None,width=1):d.rounded_rectangle(b,r,fill=c,outline=outline,width=width)
def rgb(h):return np.array([int(h[i:i+2],16) for i in (1,3,5)],dtype=np.float32)
variants=[
 ('01','单色冷雾','蓝灰 → 雾蓝 → 淡蓝',['#627FCD','#A8BCF5','#D3DEFF','#829CE0']),
 ('02','蓝紫微光','雾蓝 → 淡紫 → 冰蓝',['#6E8BE0','#A69BE7','#CDD8FF','#8EA9EE']),
 ('03','冰雾极光','雾蓝 → 薰衣草 → 冰青',['#6D8EE3','#A69CE6','#91C9D4','#CEDDFF'])
]
# The same simulated window on both themes, with a gradient overlay following its real perimeter.
def base(settled=False):
 im=Image.new('RGB',(W,H),'#E5E7EE');d=ImageDraw.Draw(im)
 T(d,(32,21),'AppLingo / 冷雾流彩',30,b=True)
 T(d,(W-32,35),'整窗边缘动效 · 概念稿',17,'#526079',anchor='rm')
 T(d,(32,65),'识别时明亮流动，成功后逐渐减速、渐淡；仍保持描边，直至退出。',17,'#566079')
 boxes=[]
 for i,(n,title,desc,colors) in enumerate(variants):
  x=32+472*i
  T(d,(x,100),n+'  '+title,22,b=True)
  T(d,(x,130),desc,15,'#566079')
  for j,dark in enumerate([False,True]):
   y=169+j*294
   outer='#F8F9FF' if not dark else '#141824'
   skin='#F8F9FF' if not dark else '#1B2130'
   bar='#EDF0F8' if not dark else '#252E42'
   text='#202431' if not dark else '#E5E8F1'
   muted='#565E72' if not dark else '#B4BCCE'
   border='#C7CEDF' if not dark else '#424E68'
   accent='#5267B8' if not dark else '#B8C8FF'
   RR(d,(x,y,x+432,y+266),outer,18)
   T(d,(x+18,y+10),'浅色目标窗口' if not dark else '深色目标窗口',14,muted)
   b=(x+24,y+43,x+408,y+240);RR(d,b,skin,14,border)
   RR(d,(b[0]+1,b[1]+1,b[2]-1,b[1]+35),bar,13);d.rectangle((b[0]+1,b[1]+19,b[2]-1,b[1]+35),fill=bar)
   for k in range(3):d.ellipse((b[0]+12+k*13,b[1]+13,b[0]+18+k*13,b[1]+19),fill='#9AA4BB' if not dark else '#647089')
   T(d,(x+216,b[1]+17),'Preferences',14,muted,anchor='mm')
   T(d,(b[0]+18,b[1]+48),'Appearance',21,text,True)
   T(d,(b[0]+18,b[1]+89),'Follow system theme',16,text)
   T(d,(b[0]+18,b[1]+137),'Keyboard shortcuts',16,text)
   # native-looking toggle/shortcut, without affecting original text.
   RR(d,(b[2]-58,b[1]+88,b[2]-17,b[1]+111),accent,12)
   d.ellipse((b[2]-39,b[1]+91,b[2]-20,b[1]+108),fill='#FFFFFF' if not dark else '#233465')
   RR(d,(b[2]-58,b[1]+135,b[2]-17,b[1]+158),bar,6)
   T(d,(b[2]-37,b[1]+146),'⌘ K',13,muted,anchor='mm')
   if settled:
    T(d,(b[0]+18,b[1]+112),'跟随系统主题',13,accent)
    T(d,(b[0]+18,b[1]+160),'键盘快捷键',13,accent)
   boxes.append((i,dark,b))
  for k,col in enumerate(colors):
   RR(d,(x+k*104,766,x+k*104+20,786),col,6)
   T(d,(x+k*104+25,768),col,13,'#47516A')
 return im,boxes
bg,boxes=base(False);done,_=base(True)
# Precompute a thin rounded edge and its subtle halo at each window's actual bounds.
masks=[]
for i,dark,b in boxes:
 x1,y1,x2,y2=b;lx,ly=x1-12,y1-12;rx,ry=x2+13,y2+13
 w,h=rx-lx,ry-ly
 mask=Image.new('L',(w,h),0)
 dd=ImageDraw.Draw(mask); dd.rounded_rectangle((9,9,w-10,h-10),radius=17,outline=255,width=4)
 edge=np.asarray(mask).astype(np.float32)/255
 halo=np.asarray(mask.filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255
 yy,xx=np.mgrid[:h,:w]
 theta=(np.arctan2((yy-h/2)/(h/2),(xx-w/2)/(w/2))/(2*np.pi)+.5)%1
 masks.append((i,dark,lx,ly,rx,ry,edge,halo,theta))
def render(t):
 # smoothstep of speed and opacity starts when recognition succeeds.
 v=max(0,min(1,(t-3.0)/2.6));v=v*v*(3-2*v)
 # Integral-like phase transition; rate 0.28 loops/s -> 0.055 loops/s.
 u=max(0,min(2.6,t-3))
 progress=.28*min(t,3)+.28*u-(.28-.055)*(u**3/2.6**2-u**4/(2*2.6**3))+.055*max(0,t-5.6)
 level=1-.59*v
 if t>9:level*=max(0,1-(t-9)/.45)
 im=(done if t>=3 else bg).copy();d=ImageDraw.Draw(im)
 status='识别中 · 较明亮' if t<3 else ('识别成功 · 正在渐淡减速' if t<5.6 else ('Esc · 退出' if t>=9 else '识别成功 · 低亮慢速保持'))
 RR(d,(W-344,57,W-32,92),'#D4DEF7' if t<3 else '#F4F6FC',14)
 T(d,(W-188,74),status,16,'#4056A2',True,anchor='mm')
 arr=np.asarray(im).copy()
 for i,dark,lx,ly,rx,ry,edge,halo,theta in masks:
  colors=np.stack([rgb(c) for c in variants[i][3]])
  colors=np.vstack([colors,colors[0]])
  q=((theta-progress)%1)*4;ii=q.astype(int);frac=(q-ii)[...,None]
  col=colors[ii]*(1-frac)+colors[ii+1]*frac
  if not dark:col*=.93
  else:col=col+(255-col)*.09
  a=np.minimum(.96,level*(edge*.97+halo*.36))[...,None]
  region=arr[ly:ry,lx:rx].astype(np.float32);arr[ly:ry,lx:rx]=np.round(region*(1-a)+col*a).astype(np.uint8)
 return Image.fromarray(arr)
render(1.4).save(ROOT/'AppLingo-Flow-Comparisons.png')
render(7).save(ROOT/'AppLingo-Flow-Steady.png')
out=ROOT/'AppLingo-Flow-Motion.mp4'
p=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','20','-i','-','-c:v','libx264','-crf','18','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],stdin=subprocess.PIPE)
for i in range(196):p.stdin.write(render(i/20).tobytes())
p.stdin.close();assert p.wait()==0
print('Exported 3 visual options, motion and stills')
