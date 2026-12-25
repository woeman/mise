"""Draws the textures in art/unlocks/ (needs numpy and Pillow): python3 scripts/bake-unlocks.py [NASA Blue Marble map, to redo earth.webp]"""
import os, sys
import numpy as np
from PIL import Image
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'unlocks', '')
if len(sys.argv) > 1: Image.open(sys.argv[1]).convert('RGB').resize((2048, 1024), Image.LANCZOS).save(out + 'earth.webp', quality=76)
r=np.random.default_rng(4)
def tiled(p): return np.concatenate([p+[i,j] for i in(-1,0,1) for j in(-1,0,1)])
def grid(n): a=(np.arange(n)+.5)/n; x,y=np.meshgrid(a,a); return np.stack([x,y],-1).reshape(-1,2)
# caustics: the seams between cells, sharpened
n=256; g=np.stack(np.meshgrid(np.arange(6),np.arange(6)),-1).reshape(-1,2); P=tiled((g+.1+.8*r.random((36,2)))/6); G=grid(n); t=2*np.pi; G=G+.028*np.stack([np.sin(t*(G[:,1]*2+.1))+np.sin(t*(G[:,1]*3+G[:,0])),np.sin(t*(G[:,0]*2+.3))+np.sin(t*(G[:,0]*3-G[:,1]))],-1); d=np.sort(np.hypot(G[:,None,0]-P[None,:,0],G[:,None,1]-P[None,:,1]),1)[:,:2]; e=(d[:,1]-d[:,0]).reshape(n,n)
c=np.exp(-e*42)+.35*np.exp(-e*12); c=(c/c.max())
Image.fromarray((c*255).astype('uint8')).save(out+'caustics.webp',quality=80)
# lunar dust: fractal noise and craters of all sizes as a height field, lit from one side; tiles every 14 m
n=1024; f=np.fft.fftfreq(n)*n; k=np.hypot(*np.meshgrid(f,f)); k[0,0]=1
h=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k**-1.75).real; h=h/h.std()*1.1
yy,xx=np.mgrid[0:n,0:n]
for _ in range(420):
    R=min(90,3.2*r.pareto(1.5)+3.2); cx,cy=r.random(2)*n; dx=(xx-cx+n/2)%n-n/2; dy=(yy-cy+n/2)%n-n/2
    q=np.hypot(dx,dy)/R; w=q<2.4
    age=r.uniform(.35,1); h[w]+=age*R*.34*np.where(q<1,(q**2-1)*.75+.25,.25*np.exp(-(q-1)*3.2))[w]
gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2; gy=(np.roll(h,-1,0)-np.roll(h,1,0))/2
s=.62+.55*(-gx*1.1-gy*.6); s=np.clip(s*(1+.03*r.standard_normal((n,n))),.1,1.25)/1.25
Image.fromarray((s*255).astype('uint8')).save(out+'dust.webp',quality=74)
