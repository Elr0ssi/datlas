"""Project Datlas's existing relief and city-light textures onto a decorative globe.
Not a live satellite view or a measure of local population or electricity.
Run from the root of the repository with Pillow + NumPy.
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
# One shared orthographic camera for both themes. The image includes space for
# an atmospheric rim and the CSS crops the lower part of the sphere.
W,H,R=1600,950,770
cx,cy=W/2,800
Y,X=np.mgrid[:H,:W].astype(np.float32)
x=(X-cx)/R;y=(cy-Y)/R
rho=np.sqrt(x*x+y*y);z=np.sqrt(np.clip(1-rho*rho,0,1))
lat0,lon0=np.radians(-9),np.radians(19)
lat=np.arcsin(np.clip(y*np.cos(lat0)+z*np.sin(lat0),-1,1))
lon=lon0+np.arctan2(x,z*np.cos(lat0)-y*np.sin(lat0))
u=(lon/(2*np.pi)+.5)%1; v=np.clip(.5-lat/np.pi,0,1)

def sample(path):
    im=np.asarray(Image.open(ROOT/path).convert('RGB'),dtype=np.float32)/255
    h,w,_=im.shape
    xx=u*w; yy=v*(h-1); i=xx.astype(int)%w;j=yy.astype(int);dx=xx-np.floor(xx);dy=yy-j
    return (im[j,i]*(1-dx[...,None])*(1-dy[...,None])+im[j,(i+1)%w]*dx[...,None]*(1-dy[...,None])+im[np.minimum(j+1,h-1),i]*(1-dx[...,None])*dy[...,None]+im[np.minimum(j+1,h-1),(i+1)%w]*dx[...,None]*dy[...,None])

night=sample('public/lab/datlas-home-v2/terre.webp')
day=sample('public/explorer/relief-4k.jpg')
# Preserve the geography and relative location of existing night lights, not
# invent random clusters. Use a decorative colour grade for the day/night pair.
light=np.clip((night[...,0]*.37+night[...,1]*.45+night[...,2]*.18-.17)/.73,0,1)**.78
land=np.clip((night[...,1]-night[...,0])*.9+night[...,1]*.65,0,1)
beam=np.clip(-.32*x+.52*y+.79*z,.0,1)
limb=np.clip((1-z)**3,0,1)
mask=np.clip((1-rho)*R+.75,0,1)
# Atmospheric scattering extends a few pixels into the background. The outer
# glow is alpha, so it remains clean over either of the site's native colours.
outer=np.exp(-np.maximum(rho-1,0)*R/8.5)*np.clip((rho-1)*R+1,0,1)*.52
outer=np.where(rho<1,0,outer)

for theme in ('jour','nuit'):
    if theme=='nuit':
        base=np.stack([.026+.20*land,.047+.32*land,.105+.48*land],axis=-1)
        base*= (.73+.37*beam[...,None])
        base+=limb[...,None]*np.array([.055,.10,.21])
        lights=light[...,None]*np.array([1.13,.91,.50]);rgb=np.clip(base+lights,0,1)
        rim=np.array([.32,.56,1.]); strength=.8
    else:
        # Keep the existing detailed terrestrial relief, with clear ocean blue
        # and a bright sunlight direction. Night light locations are faintly
        # highlighted as an editorial accent, not presented as daytime readings.
        ocean=np.clip((day[...,2]-day[...,0]) * 3.2,0,1)
        base=day*.79+np.stack([.13-.12*ocean,.15-.025*ocean,.19+.035*ocean],axis=-1)
        base*= (.74+.26*beam[...,None]);base+=limb[...,None]*np.array([.07,.12,.17])
        glow = (light*.54)[...,None]
        rgb=np.clip(base*(1-glow)+glow*np.array([1.,.88,.61]),0,1)
        rim=np.array([.52,.72,1.]);strength=.56
    inner_rim=np.exp(-np.maximum(1-rho,0)*R/3.)*mask*strength
    rgb=rgb*(1-inner_rim[...,None])+rim*inner_rim[...,None]
    rgb=rgb*mask[...,None]+rim*(1-mask[...,None]);alpha=np.clip(mask+outer,0,1)
    arr=np.concatenate([np.clip(rgb,0,1),alpha[...,None]],axis=-1)
    im=Image.fromarray(np.rint(arr*255).astype('uint8'),'RGBA')
    im.save(ROOT/f'public/accueil/horizon-{theme}.webp',format='WEBP',quality=84,method=6)
