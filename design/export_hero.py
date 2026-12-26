import sys,os
from PIL import Image
src,out=sys.argv[1],sys.argv[2]
def save(im,name,w,qa,qw):
    im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(f'{out}/{name}.avif',quality=qa,speed=4); im.save(f'{out}/{name}.webp',quality=qw,method=6)
    print(name,im.size,*[os.path.getsize(f'{out}/{name}.{e}')//1024 for e in('avif','webp')])
for n in sys.argv[3:]:
    im=Image.open(f'{src}/{n}.png').convert('RGBA')
    if n=='wide': save(im,'prague-2560',2560,58,78); save(im,'prague-1600',1600,58,78)
    elif n=='mobile':
        b=im.getbbox(); im=im.crop((0,b[1],im.width,im.height)); save(im,'prague-mobile',1080,56,76)
    else:
        im=im.crop(im.getbbox()); save(im,{'b1':'balloon-blue','b2':'balloon-teal','c1':'cloud'}[n],260 if n!='c1' else 420,60,80)
