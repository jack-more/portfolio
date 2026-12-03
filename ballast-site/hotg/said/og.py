from PIL import Image, ImageDraw, ImageFont
import sys
H='/Users/jackmorello/Desktop/jackmorellodotcom/ballast-site/hotg'
W,Hh=1200,630; im=Image.new('RGB',(W,Hh),'#14120f'); d=ImageDraw.Draw(im)
def font(p,size,w=900,wd=62):
    f=ImageFont.truetype(p,size)
    ax=f.get_variation_axes(); f.set_variation_by_axes([wd if 'idth' in str(a.get('name','')) else w for a in ax])
    return f
A='fonts/Archivo.ttf'; G='fonts/Geist.ttf'
d.text((66,40),'WHO SAID',font=font(A,176,900,62),fill='#f2ecdf')
d.text((66,215),'IT?',font=font(A,176,900,62),fill='#ff4d1f')
d.text((74,404),'Real quotes from NBA players\u2019',font=font(G,34,600),fill='#f2ecdf')
d.text((74,450),'own podcasts. Five a day.',font=font(G,34,600),fill='#8c8477')
d.text((74,548),'HOTG · HISTORY OF THE GAME',font=font(G,24,700),fill='#ff4d1f')
ks=['shaquille-o-neal','nick','jason-williams','charles-barkley']
for i,k in enumerate(ks):
    h=Image.open(f'{H}/room/img/h25/{k}.webp').convert('RGBA'); s=210; w,hh=h.size
    c=min(w,hh); h=h.crop(((w-c)//2,0,(w-c)//2+c,c)).resize((s,s))
    bg=Image.new('RGBA',(s,s),'#2e2a25'); bg.alpha_composite(h)
    m=Image.new('L',(s,s),0); ImageDraw.Draw(m).ellipse((0,0,s,s),fill=255)
    x=730+(i%2)*232; y=90+(i//2)*232
    im.paste(bg.convert('RGB'),(x,y),m)
    if i==0: ImageDraw.Draw(im).ellipse((x-6,y-6,x+s+6,y+s+6),outline='#ff4d1f',width=8)
im.save(f'{H}/said/og.png'); print('ok')
