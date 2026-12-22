from PIL import Image,ImageDraw
import sys
o=sys.argv[1]; n=256; im=Image.new('RGBA',(n,n)); d=ImageDraw.Draw(im)
d.rounded_rectangle((12,30,244,226),34,fill='#22304a',outline='#5b9bff',width=9)
for x,a in ((74,(-14,-26)),(182,(16,-25))): d.ellipse((x-38,58,x+38,134),fill='#0e1218',outline='#c9d3e6',width=7); d.line((x,96,x+a[0],96+a[1]),fill='#5b9bff',width=9)
for i,c in enumerate(('#19b59b','#e08a1e','#d0357c')): d.rounded_rectangle((44+60*i,162,92+60*i,192),9,fill=c)
im.save(o+'/icon.png'); im.save(o+'/icon.ico',sizes=[(16,16),(32,32),(48,48),(64,64),(256,256)])
