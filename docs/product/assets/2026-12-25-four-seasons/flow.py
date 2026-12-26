from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,json,subprocess
R=Path(__file__).resolve().parent
tokens=json.loads((R/'design-tokens.json').read_text())
W,H=1440,610
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';B='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def T(d,x,y,s,n=20,c='#292724',bold=False,anchor=None):d.text((x,y),s,font=ImageFont.truetype(B if bold else F,n),fill=c,anchor=anchor)
def rr(d,b,c,rad=12,outline=None,width=1):d.rounded_rectangle(b,rad,fill=c,outline=outline,width=width)
def rgb(c):return np.array([int(c[i:i+2],16) for i in (1,3,5)],dtype=np.float32)
def base(active=False,exited=False):
 im=Image.new('RGB',(W,H),'#F7F4EF');d=ImageDraw.Draw(im);T(d,30,22,'AppLingo / 四季环绕流彩',31,bold=True)
 T(d,30,67,'春 → 夏 → 秋 → 冬 · 按目标窗口明暗适配；识别成功后减速、渐淡，连续环绕，无呼吸。',17,'#6C665D')
 boxes=[]
 for i,mode in enumerate(['light','dark']):
  x=32+i*714;th=tokens['themes'][mode]
  bg=th['background'];fg=th['foreground'];muted=th['secondary'];container=th['container']
  rr(d,(x,115,x+662,532),bg,23);T(d,x+22,126,'浅色目标窗口' if i==0 else '深色目标窗口',17,muted)
  b=(x+36,173,x+626,501);rr(d,b,bg,17,th['border'])
  rr(d,(b[0]+1,b[1]+1,b[2]-1,b[1]+43),container,16);d.rectangle((b[0]+1,b[1]+24,b[2]-1,b[1]+43),fill=container)
  for k in range(3):d.ellipse((b[0]+15+k*16,b[1]+16,b[0]+23+k*16,b[1]+24),fill=th['border'])
  T(d,(b[0]+b[2])/2,b[1]+22,'Preferences',17,muted,anchor='mm')
  T(d,b[0]+26,b[1]+63,'Appearance',28,fg,True)
  T(d,b[0]+26,b[1]+142,'Follow system theme',21,fg)
  T(d,b[0]+26,b[1]+228,'Keyboard shortcuts',21,fg)
  rr(d,(b[2]-88,b[1]+139,b[2]-30,b[1]+172),th['primary'],16);d.ellipse((b[2]-58,b[1]+143,b[2]-34,b[1]+168),fill=th['onPrimary'])
  rr(d,(b[2]-88,b[1]+225,b[2]-30,b[1]+255),container,8);T(d,b[2]-59,b[1]+240,'⌘ K',16,muted,anchor='mm')
  if active and not exited:
   ol=th['flow']['annotation']
   # Pure OCR boxes; do not add translations, click targets, or duplicated text.
   for ox,oy,ww,hh in [(22,60,166,43),(22,139,222,34),(22,225,222,34)]:
    rr(d,(b[0]+ox,b[1]+oy,b[0]+ox+ww,b[1]+oy+hh),None,5,ol,2)
  boxes.append((mode,b))
  for j,col in enumerate(th['flow']['stops']):
   sx=x+35+j*152;rr(d,(sx,550,sx+26,576),col,6);T(d,sx+37,552,col,14,'#6C665D')
 return im,boxes
scan,boxes=base()
done,_=base(True)
finished,_=base(False,True)
masks=[]
for mode,b in boxes:
 x,y,x2,y2=b;l,t,r,q=x-12,y-12,x2+13,y2+13;w,h=r-l,q-t
 mask=Image.new('L',(w,h),0);d=ImageDraw.Draw(mask);d.rounded_rectangle((11,11,w-12,h-12),17,outline=255,width=4)
 edge=np.asarray(mask,dtype=np.float32)/255
 halo=np.asarray(mask.filter(ImageFilter.GaussianBlur(5)),dtype=np.float32)/255
 yy,xx=np.mgrid[:h,:w];phase=(np.arctan2(yy-h/2,xx-w/2)/(2*np.pi)+.5)%1
 masks.append((mode,l,t,r,q,edge,halo,phase))
def frame(t):
 # Same 040 motion integrator; only color tokens change.
 success=3.4
 scan_time=min(t,success);active=max(0,t-success);u=min(1,active/2.4);smooth=u*u*(3-2*u)
 turns=.34*scan_time+2.4*(.34*u-(.34-.11)*(u**3*(1-.5*u)))+.11*max(0,active-2.4)
 level=1-.22*smooth
 exited=t>=11.3
 im=(finished if exited else done if t>=success else scan).copy();d=ImageDraw.Draw(im)
 stage='Esc · 已退出' if exited else '识别成功 · 低亮持续环绕' if active>=2.4 else '识别成功 · 渐淡减速' if active>0 else '识别中 · 明显流彩'
 rr(d,(1110,24,1410,67),'#E2DDD4',15);T(d,1260,44,stage,16,'#292724',True,'mm')
 if exited:return im
 arr=np.asarray(im).copy()
 for mode,l,t0,r,q,edge,halo,phase in masks:
  cols=np.stack([rgb(c) for c in tokens['themes'][mode]['flow']['stops']]);cols=np.vstack((cols,cols[0]));pos=((phase-turns)%1)*4;idx=pos.astype(int);frac=(pos-idx)[...,None];col=cols[idx]*(1-frac)+cols[idx+1]*frac
  a=np.minimum(.98,level*(edge*.97+halo*.44))[...,None];reg=arr[t0:q,l:r].astype(np.float32);arr[t0:q,l:r]=np.uint8(np.round(reg*(1-a)+col*a))
 return Image.fromarray(arr)
frame(1.5).save(R/'AppLingo-Season-Flow-Scanning.png')
frame(8).save(R/'AppLingo-Season-Flow-Active.png')
p=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','20','-i','-','-c:v','libx264','-crf','18','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',str(R/'AppLingo-Season-Flow.mp4')],stdin=subprocess.PIPE)
for i in range(244):p.stdin.write(frame(i/20).tobytes())
p.stdin.close();assert p.wait()==0
