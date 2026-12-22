"""Lightweight equirectangular textures for the animated homepage horizon.
Same sources and colour palette as horizon.py; not live satellite data.
Run from the repository root with Pillow and NumPy.
"""
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
SIZE=(2048,1024)
def read(name):
    return np.asarray(Image.open(ROOT/name).convert('RGB').resize(SIZE,Image.Resampling.LANCZOS),dtype=np.float32)/255
night=read('public/lab/datlas-home-v2/terre.webp')
day=read('public/explorer/relief-4k.jpg')
light=np.clip((night[...,0]*.37+night[...,1]*.45+night[...,2]*.18-.17)/.73,0,1)**.78
land=np.clip((night[...,1]-night[...,0])*.9+night[...,1]*.65,0,1)
ocean=np.clip((day[...,2]-day[...,0])*3.2,0,1)
base=day*.79+np.stack([.13-.12*ocean,.15-.025*ocean,.19+.035*ocean],axis=-1)
glow=(light*.54)[...,None]
jour=base*(1-glow)+glow*np.array([1.,.88,.61])
nuit=np.stack([.026+.20*land,.047+.32*land,.105+.48*land],axis=-1)+light[...,None]*np.array([1.13,.91,.50])
for theme,rgb in [('jour',jour),('nuit',nuit)]:
    img=Image.fromarray(np.rint(np.clip(rgb,0,1)*255).astype('uint8'),'RGB')
    img.save(ROOT/f'public/accueil/rotation-{theme}.webp',format='WEBP',quality=84,method=6)
