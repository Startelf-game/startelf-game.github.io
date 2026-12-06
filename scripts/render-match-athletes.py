"""Render directional footballer frames with baked lighting and kit material IDs.

Usage: python scripts/render-match-athletes.py
Dependencies: Pillow and NumPy. Browser rendering does not need either.
"""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from math import cos, sin, tau, pi
import json
import os

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "match-art"
SIZE = 168
SUPERSAMPLE = 2
DIRECTIONS = 8
POSES = {
    "idle": 3, "walk": 6, "run": 8, "dribble": 6, "kick": 6,
    "receive": 4, "dummy": 4, "hop": 5, "tackle": 5, "stumble": 5,
    "fall": 5, "rise": 5, "celebrate": 6, "disappointed": 4,
    "keeper": 3, "save": 5, "dive": 6,
}
PAGE_GROUPS = (
    ("idle", "walk", "keeper"),
    ("run", "dribble", "kick", "receive"),
    ("dummy", "hop", "tackle", "stumble", "fall", "rise"),
    ("celebrate", "disappointed", "save", "dive"),
)
# R stores the light, G stores the material ID, B stores the shirt stripe mask.
SHIRT, SHORTS, SOCKS, SKIN, HAIR, BOOT, TRIM, GLOVE = range(1, 9)
LIGHT = np.array((-.54, -.37, .75))
LIGHT /= np.linalg.norm(LIGHT)


def unit(v):
    return v / max(np.linalg.norm(v), .00001)


class Mesh:
    def __init__(self):
        self.vertices, self.faces, self.materials, self.stripes = [], [], [], []

    def surface(self, rings, material, striped=False):
        start = len(self.vertices)
        n = len(rings[0])
        self.vertices.extend(v for ring in rings for v in ring)
        self.stripes.extend(
            255 if striped and abs(cos(tau * i / n)) < .27 else 0
            for _ in rings for i in range(n)
        )
        for j in range(len(rings)-1):
            for i in range(n):
                a, b = start+j*n+i, start+j*n+(i+1)%n
                self.faces.extend(((a,b,a+n), (b,b+n,a+n)))
                self.materials.extend((material, material))

    def ellipsoid(self, center, size, material, direction=(0,0,1), n=10):
        center, direction = np.array(center), unit(np.array(direction,dtype=float))
        ref = np.array((0,1,0) if abs(direction[2])>.92 else (0,0,1))
        x = unit(np.cross(ref, direction))
        y = np.cross(direction,x)
        rings = []
        for j in range(9):
            a = pi*(j/8-.5)
            rings.append([center+direction*sin(a)*size[2]+cos(a)*(
                x*cos(i*tau/n)*size[0]+y*sin(i*tau/n)*size[1]) for i in range(n)])
        self.surface(rings,material)

    def limb(self, start, end, radii, material, flatten=.87):
        a,b = np.array(start),np.array(end)
        axis=unit(b-a)
        x=unit(np.cross(np.array((0,1,0)) if abs(axis[1])<.9 else np.array((1,0,0)),axis))
        y=np.cross(axis,x)
        rings=[]
        for t,r in zip((-.02,.15,.51,.86,1.02),radii):
            rings.append([a+(b-a)*t+r*(cos(i*tau/12)*x+sin(i*tau/12)*y*flatten) for i in range(12)])
        self.surface(rings,material)


def anatomy(pose, t):
    m=Mesh()
    moving=pose in ("walk","run","dribble")
    stride={"walk":.25,"run":.49,"dribble":.36}.get(pose,0)
    wave=sin(t*tau)
    pulse=sin(t*pi)
    keeper=pose in ("keeper","save","dive")
    down=pose in ("tackle","stumble","fall","rise","dive")
    tilt={"kick":-.13*pulse,"run":.14,"dribble":.20,"receive":.18*pulse,"keeper":.20,
          "disappointed":.16*pulse,"stumble":.43*pulse,"fall":.62*t,"rise":.60*(1-t),
          "tackle":-.46*pulse,"dive":.46*pulse}.get(pose,0)
    hip= .91+(.025*abs(wave) if moving else .009*wave)
    hip-=.23*pulse if pose in ("tackle","dive") else .33*t if pose=="fall" else .33*(1-t) if pose=="rise" else 0
    hip+=.20*pulse if pose=="hop" else 0
    hip-= .085 if keeper else 0
    shoulder_y=tilt
    torso_rows=((-.03,.15,.107,0),(.09,.163,.113,tilt*.18),(.21,.183,.126,tilt*.45),(.28,.199,.139,tilt*.63),
                (.40,.224,.118,tilt*.91),(.46,.157,.102,tilt*.99),(.49,.089,.073,tilt*1.04))
    m.surface([[(rx*cos(i*tau/16),cy+ry*sin(i*tau/16),hip+h) for i in range(16)]
               for h,rx,ry,cy in torso_rows],SHIRT,True)

    collar = (0,tilt*1.055,hip+.473)
    m.ellipsoid(collar,(.086,.075,.026),TRIM,n=14)
    m.ellipsoid((0,tilt*1.06,hip+.493),(.059,.060,.074),SKIN,n=14)
    head=(0,tilt*1.16+.013,hip+.639)
    m.ellipsoid(head,(.088,.097,.116),SKIN,n=16)
    m.ellipsoid((0,head[1]+.085,head[2]-.011),(.021,.025,.029),SKIN,n=10)
    m.ellipsoid((0,head[1]+.049,head[2]-.061),(.071,.064,.043),SKIN,n=12)
    for side in (-1,1):
        m.ellipsoid((side*.086,head[1]-.014,head[2]-.014),(.021,.028,.040),SKIN,n=8)
    m.ellipsoid((0,head[1]-.019,head[2]+.052),(.093,.099,.063),HAIR,n=16)
    m.ellipsoid((0,head[1]-.052,head[2]+.013),(.084,.065,.078),HAIR,n=10)
    m.ellipsoid((0,0,hip-.026),(.167,.112,.12),SHORTS)

    for side in (-1,1):
        s=side
        stride_y=stride*wave*s
        lift=max(0,cos(t*tau+(.0 if s==1 else pi)))*stride*.58
        foot_x=s*(.133+(.08 if keeper else 0))
        ankle=[foot_x,stride_y,.082+lift]
        knee=[s*.117,stride_y*.48+.035,hip*.53+lift*.71]
        if pose=="kick" and s==1:
            kick=sin((t-.36)*pi)
            ankle=[.18,.36+kick*.65,.17+max(0,kick)*.36]
            knee=[.14,.20+kick*.34,hip*.61]
        if pose=="receive" and s==1:
            ankle[1]+=.22*pulse
            ankle[2]+=.08*pulse
        if pose=="dummy":
            ankle[0]+=s*.16*pulse
            knee[0]+=s*.085*pulse
        if pose=="hop":
            ankle[2]+=.15*pulse
            ankle[0]+=s*.075*pulse
        if down:
            ankle[1]+=s*.41*pulse
            knee[1]+=s*.21*pulse
            if pose=="tackle" and s==1:
                ankle[1]+=.56*pulse
                knee[1]+=.37*pulse
        thigh=np.array((s*.105,0,hip))
        knee=np.array(knee)
        cuff=thigh+(knee-thigh)*.55
        m.limb(thigh,cuff,(.081,.110,.104,.088,.087),SHORTS)
        m.limb(cuff,knee,(.078,.081,.075,.065,.061),SKIN)
        sock_top=knee+(np.array(ankle)-knee)*.20
        m.limb(knee,sock_top,(.065,.070,.069,.069,.067),SKIN)
        m.limb(sock_top,ankle,(.067,.074,.065,.051,.041),SOCKS)
        m.limb(sock_top,sock_top+(np.array(ankle)-sock_top)*.12,(.069,.076,.076,.072,.072),TRIM)
        m.ellipsoid((ankle[0],ankle[1]+.064,ankle[2]-.025),(.058,.142,.054),BOOT,n=10)
        m.ellipsoid((ankle[0],ankle[1]+.070,ankle[2]-.053),(.054,.131,.020),TRIM,n=8)

        shoulder=np.array((s*.198,shoulder_y,hip+.396))
        swing=-stride_y*.70
        elbow=np.array((s*(.263+.095*abs(wave)*moving),shoulder_y+swing-.022,hip+.218))
        hand=np.array((s*.266,shoulder_y+swing+.050,hip+.020))
        arms={"celebrate":(.27,.53),"save":(.43,.17),"dive":(.49,.08),"keeper":(.10,-.04),
              "disappointed":(.08,.46),"fall":(.29,.17),"rise":(.16,-.05),"tackle":(.16,.10)}
        if pose in arms:
            lateral,high=arms[pose]
            lift_factor=.75 if pose=="keeper" else pulse*.72+.28
            elbow+=np.array((s*lateral*.50,.06,high*.52))*lift_factor
            hand+=np.array((s*lateral,.10,high))*lift_factor
        cuff=shoulder+(elbow-shoulder)*.45
        m.limb(shoulder,cuff,(.088,.086,.080,.072,.068),SHIRT)
        sleeve=(shoulder+(cuff-shoulder)*.84)
        m.limb(sleeve,cuff,(.073,.073,.072,.071,.069),TRIM)
        m.limb(cuff,elbow,(.057,.059,.055,.051,.048),SKIN)
        m.limb(elbow,hand,(.048,.053,.048,.036,.034),SKIN)
        m.ellipsoid(hand,(.041,.051,.069),GLOVE if keeper else SKIN,n=8)
    vertices=np.array(m.vertices)
    roll={"dive":-1.18*pulse,"fall":-.95*t,"rise":-.95*(1-t),"tackle":-.64*pulse,
          "stumble":-.4*pulse}.get(pose,0)
    if roll:
        x,z=vertices[:,0].copy(),vertices[:,2].copy()-hip
        vertices[:,0]=x*cos(roll)-z*sin(roll)
        vertices[:,2]=np.maximum(.05,hip+x*sin(roll)+z*cos(roll))
    return m,vertices


def render(mesh, points, angle):
    faces=np.array(mesh.faces)
    normals=np.zeros_like(points)
    ab=points[faces[:,1]]-points[faces[:,0]]
    ac=points[faces[:,2]]-points[faces[:,0]]
    facen=np.cross(ab,ac)
    for col in faces.T:
        np.add.at(normals,col,facen)
    normals/=np.maximum(np.linalg.norm(normals,axis=1)[:,None],.00001)
    x,y,z=points.T
    xx=x*cos(angle)-y*sin(angle)
    depth=x*sin(angle)+y*cos(angle)
    # Diffuse key light, cool opposing fill and soft lower-body occlusion.
    light=np.clip(normals@LIGHT,0,1)
    fill=np.clip(normals@np.array((.46,.56,.63)),0,1)
    shade=(.47+.40*light+.19*fill)*(0.87+.13*np.minimum(1,z))
    px=SIZE*SUPERSAMPLE
    filmbox=px/80
    screen=np.column_stack(((40+xx*33)*filmbox,(65-(z*.91+depth*.55)*33)*filmbox,depth*.84-z*.54))
    img=np.zeros((px,px,4),dtype=np.uint8)
    depths=np.full((px,px),np.inf)
    stripes_by_vertex=np.asarray(mesh.stripes)
    for f,material in zip(faces,mesh.materials):
        v=screen[f]
        ax,ay=np.maximum(0,np.floor(v[:,:2].min(axis=0)).astype(int))
        bx,by=np.minimum(px-1,np.ceil(v[:,:2].max(axis=0)).astype(int))
        if bx<ax or by<ay:
            continue
        xg,yg=np.meshgrid(np.arange(ax,bx+1)+.5,np.arange(ay,by+1)+.5)
        dx1,dy1=v[1,:2]-v[0,:2]
        dx2,dy2=v[2,:2]-v[0,:2]
        det=dx1*dy2-dx2*dy1
        if abs(det)<.00001:
            continue
        u=((xg-v[0,0])*dy2-(yg-v[0,1])*dx2)/det
        w=(dx1*(yg-v[0,1])-dy1*(xg-v[0,0]))/det
        d=1-u-w
        zz=d*v[0,2]+u*v[1,2]+w*v[2,2]
        db=depths[ay:by+1,ax:bx+1]
        mask=(u>=0)&(w>=0)&(d>=0)&(zz<db)
        if not mask.any():
            continue
        db[mask]=zz[mask]
        pixels=img[ay:by+1,ax:bx+1]
        pixels[mask,0]=np.clip((d[mask]*shade[f[0]]+u[mask]*shade[f[1]]+w[mask]*shade[f[2]])*255,0,255)
        pixels[mask,1]=material*28
        stripes=stripes_by_vertex[f]
        pixels[mask,2]=(d[mask]*stripes[0]+u[mask]*stripes[1]+w[mask]*stripes[2]>.53*255)*255
        pixels[mask,3]=255
    # Resolve coverage separately from material identity. Averaging the
    # material IDs would turn edges between skin and kit into a third colour.
    cells=img.reshape(SIZE,SUPERSAMPLE,SIZE,SUPERSAMPLE,4).transpose(0,2,1,3,4).reshape(SIZE,SIZE,-1,4)
    present=cells[:,:,:,3]>0
    # Match the most common material in each pixel, breaking ties in raster order.
    votes=((cells[:,:,:,None,1]==cells[:,:,None,:,1])&present[:,:,:,None]&present[:,:,None,:]).sum(axis=3)
    winner=votes.argmax(axis=2)
    chosen=np.take_along_axis(cells,winner[:,:,None,None],axis=2)[:,:,0,:]
    same=present&(cells[:,:,:,1]==chosen[:,:,None,1])
    dst=chosen.copy()
    dst[:,:,0]=(cells[:,:,:,0]*same).sum(axis=2)//np.maximum(1,same.sum(axis=2))
    dst[:,:,2]=np.where((cells[:,:,:,2]*same).sum(axis=2)>127*same.sum(axis=2),255,0)
    dst[:,:,3]=np.round(present.mean(axis=2)*255).astype(np.uint8)
    return Image.fromarray(dst,"RGBA")


def render_pose(job):
    name,index=job
    count=POSES[name]
    loop=name in ("idle","walk","run","dribble","celebrate","keeper")
    t=index/(count if loop else max(1,count-1))
    mesh,points=anatomy(name,t)
    output=[]
    for direction in range(DIRECTIONS):
        frame=render(mesh,points,direction*tau/DIRECTIONS)
        box=frame.getbbox()
        output.append((frame.crop(box),box[:2]))
    return output


def pack(page,frames,regions):
    width=1512
    x=y=row=0
    placed=[]
    for index,(frame,(left,top)) in frames:
        fw,fh=frame.size
        if x+fw>width:
            y+=row
            x=row=0
        placed.append((frame,x,y))
        regions[index]=[page,x,y,fw,fh,left,top]
        x+=fw+1
        row=max(row,fh+1)
    atlas=Image.new("RGBA",(width,y+row))
    for frame,x,y in placed:
        atlas.paste(frame,(x,y))
    name=f"athletes-hd-{page}.webp"
    atlas.save(ROOT/name,lossless=True,method=4,exact=True)
    return name


def main():
    ROOT.mkdir(exist_ok=True)
    layout={}
    regions=[None]*(sum(POSES.values())*DIRECTIONS)
    offset=0
    for name,count in POSES.items():
        layout[name]=[offset,count]
        offset+=count
    pages=[]
    with ProcessPoolExecutor(max_workers=min(6,os.cpu_count() or 1)) as workers:
        for page,names in enumerate(PAGE_GROUPS):
            jobs=[(name,index) for name in names for index in range(POSES[name])]
            frames=[]
            for (name,frame),result in zip(jobs,workers.map(render_pose,jobs)):
                start=(layout[name][0]+frame)*DIRECTIONS
                frames.extend((start+i,bitmap) for i,bitmap in enumerate(result))
            pages.append(pack(page,frames,regions))
            print(pages[-1],flush=True)
    (ROOT/"athletes-hd.json").write_text(json.dumps({
        "size":SIZE,"directions":DIRECTIONS,"pages":pages,"frames":regions,"poses":layout,
    },separators=(",",":"))+"\n")


if __name__=="__main__":
    main()
