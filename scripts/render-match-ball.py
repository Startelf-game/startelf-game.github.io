"""Bake the same rotating leather ball for the pitch and strike controls."""
from itertools import combinations
from pathlib import Path
import math

import numpy as np
from PIL import Image


ROOT=Path(__file__).resolve().parents[1]/"match-art"
SIZE=144
FRAMES=16
PHI=(1+math.sqrt(5))/2
vertices=np.array([(0,a,b*PHI) for a,b in ((1,1),(1,-1),(-1,1),(-1,-1))])
vertices=np.vstack((vertices,vertices[:,[1,2,0]],vertices[:,[2,0,1]]))
triangles=[]
for i,j,k in combinations(range(12),3):
    a,b,c=vertices[[i,j,k]]
    if np.allclose([np.linalg.norm(a-b),np.linalg.norm(a-c),np.linalg.norm(b-c)],2):
        triangles.append(a+b+c)
faces=np.vstack((vertices,triangles))
faces/=np.linalg.norm(faces,axis=1)[:,None]

uv=(np.arange(SIZE)+.5-SIZE/2)/(SIZE*.47)
x,y=np.meshgrid(uv,-uv)
rr=x*x+y*y
z=np.sqrt(np.maximum(0,1-rr))
normals=np.stack((x,y,z),axis=-1)
light=.55+.47*np.maximum(0,normals@np.array((-.40,.52,.75)))
reflection=np.maximum(0,normals@np.array((-.27,.34,.90)))**24*.14
alpha=np.clip((1-np.sqrt(rr))*SIZE*.48,0,1)

for winter in (False,True):
    atlas=Image.new("RGBA",(SIZE*4,SIZE*4))
    for f in range(FRAMES):
        a=f*math.tau/FRAMES
        rotation=np.array(((1,0,0),(0,math.cos(a),math.sin(a)),(0,-math.sin(a),math.cos(a))))
        scores=(normals@rotation)@faces.T
        nearest=scores.argmax(-1)
        top=np.partition(scores,-2,axis=-1)[:,:,-2:]
        seam=np.clip((top[:,:,1]-top[:,:,0])/.009,0,1)
        white=np.array((246,247,242) if not winter else (255,156,25))
        black=np.array((22,30,39) if not winter else (85,38,12))
        color=np.where((nearest<12)[:,:,None],black,white)
        tone=(light*(.74+.26*seam))[:,:,None]
        leather=(np.sin(x*449)*np.cos(y*379)*1.8)[:,:,None]
        pixels=np.dstack((np.clip(color*tone+reflection[:,:,None]*255+leather,0,255),alpha*255))
        img=Image.fromarray(pixels.astype(np.uint8))
        atlas.paste(img,((f%4)*SIZE,(f//4)*SIZE))
        if f==2:
            img.save(ROOT/("strike-winter.webp" if winter else "strike.webp"),quality=91,method=5)
    atlas.save(ROOT/("ball-winter.webp" if winter else "ball.webp"),quality=87,method=5)
