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
SIZE = 188
SUPERSAMPLE = 2
DIRECTIONS = 12
POSES = {
    "idle": 4, "ready": 4, "walk": 6, "run": 8, "dribble": 6, "kick": 7,
    "receive": 4, "dummy": 4, "hop": 5, "tackle": 5, "stumble": 5,
    "fall": 5, "rise": 5, "celebrate": 6, "disappointed": 4,
    "keeper": 3, "save": 5, "dive": 6,
}
PAGE_GROUPS = (
    ("idle", "ready", "keeper"),
    ("walk", "run"), ("dribble", "kick", "receive"),
    ("dummy", "hop", "tackle"), ("stumble", "fall", "rise"),
    ("celebrate", "disappointed", "save"), ("dive",),
)
# R stores the light, G stores the material ID, B stores the shirt stripe mask.
SHIRT, SHORTS, SOCKS, SKIN, HAIR, BOOT, TRIM, GLOVE, DETAIL = range(1, 10)
LIGHT = np.array((-.48, -.51, .71))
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

    def limb(self, start, end, radii, material, flatten=.87, n=14):
        a,b = np.array(start),np.array(end)
        axis=unit(b-a)
        x=unit(np.cross(np.array((0,1,0)) if abs(axis[1])<.9 else np.array((1,0,0)),axis))
        y=np.cross(axis,x)
        rings=[]
        cloth=material in (SHIRT,SHORTS)
        for t,r in zip((-.02,.15,.51,.86,1.02),radii):
            ring=[]
            for i in range(n):
                angle=i*tau/n
                pleat=1+(.048*sin(angle*5+t*13)+.026*sin(angle*8-t*8) if cloth else 0)
                ring.append(a+(b-a)*t+r*pleat*(cos(angle)*x+sin(angle)*y*flatten))
            rings.append(ring)
        self.surface(rings,material)


def anatomy(pose, t):
    m=Mesh()
    moving=pose in ("walk","run","dribble")
    poised=pose in ("idle","ready")
    stride={"walk":.25,"run":.49,"dribble":.36}.get(pose,0)
    wave=sin(t*tau)
    pulse=sin(t*pi)
    keeper=pose in ("keeper","save","dive")
    down=pose in ("tackle","stumble","fall","rise","dive")
    tilt={"kick":-.13*pulse,"run":.14,"dribble":.20,"receive":.18*pulse,"keeper":.20,
          "ready":.19+.035*wave,"idle":.052+.035*wave,"disappointed":.16*pulse,"stumble":.43*pulse,"fall":.62*t,"rise":.60*(1-t),
          "tackle":-.46*pulse,"dive":.46*pulse}.get(pose,0)
    hip= .91+(.025*abs(wave) if moving else .009*wave)
    hip-=.23*pulse if pose in ("tackle","dive") else .33*t if pose=="fall" else .33*(1-t) if pose=="rise" else 0
    hip+=.20*pulse if pose=="hop" else 0
    hip-= .105 if keeper else .065 if pose=="ready" else 0
    shoulder_y=tilt
    twist=(.032*wave if poised else -.09*wave if moving else .09*pulse if pose=="kick" else 0)
    torso_rows=(
        (-.038,.163,.105,0),(.016,.16,.108,tilt*.10),(.092,.16,.115,tilt*.24),
        (.175,.172,.12,tilt*.49),(.245,.184,.128,tilt*.64),(.307,.198,.126,tilt*.75),
        (.378,.218,.120,tilt*.90),(.429,.178,.105,tilt*.97),(.48,.088,.071,tilt*1.04),
    )
    jersey=[]
    for h,rx,ry,cy in torso_rows:
        ring=[]
        for i in range(24):
            a=i*tau/24
            fold=.006*sin(a*7+h*21)+.004*sin(a*11-h*52)
            ring.append(((rx+fold)*cos(a)+twist*h,cy+(ry+fold)*sin(a),hip+h+.009*sin(3*a+h*6)))
        jersey.append(ring)
    m.surface(jersey,SHIRT,True)

    collar=(twist*.42,tilt*1.045,hip+.47)
    m.ellipsoid(collar,(.083,.076,.022),TRIM,n=16)
    m.ellipsoid((collar[0],tilt*1.06,hip+.502),(.053,.056,.061),SKIN,n=12)
    head=(twist*.60,tilt*1.16+.018,hip+.642)
    m.ellipsoid(head,(.079,.089,.111),SKIN,n=18)
    m.ellipsoid((head[0],head[1]+.067,head[2]-.050),(.058,.034,.056),SKIN,n=12)
    m.ellipsoid((head[0],head[1]+.085,head[2]-.018),(.016,.025,.031),SKIN,n=10)
    for side in (-1,1):
        m.ellipsoid((head[0]+side*.073,head[1]-.009,head[2]-.009),(.016,.025,.033),SKIN,n=10)
        m.ellipsoid((head[0]+side*.030,head[1]+.083,head[2]+.006),(.012,.006,.007),DETAIL,n=6)
        m.ellipsoid((head[0]+side*.029,head[1]+.080,head[2]+.021),(.018,.007,.006),HAIR,n=6)
    m.ellipsoid((head[0]-.009,head[1]-.012,head[2]+.063),(.082,.083,.061),HAIR,n=18)
    m.ellipsoid((head[0],head[1]-.040,head[2]+.016),(.075,.055,.076),HAIR,n=14)
    # Layered seams and cuff details are part of the geometry, so they turn
    # and deform with the shirt and remain visible in every club's colours.
    for side in (-1,1):
        m.limb((side*.175,tilt*.65,hip+.28),(side*.199,tilt*.93,hip+.41),
               (.009,.012,.013,.013,.009),TRIM,flatten=.38,n=8)
    m.ellipsoid((twist*.28-.072,tilt*.73+.119,hip+.319),(.032,.009,.040),TRIM,n=10)
    m.ellipsoid((twist*.28-.072,tilt*.73+.125,hip+.319),(.017,.007,.024),DETAIL,n=8)
    m.ellipsoid((0,0,hip-.026),(.167,.112,.12),SHORTS)

    for side in (-1,1):
        s=side
        stride_y=stride*wave*s+(s*(.12 if pose=="ready" else .062) if poised else 0)
        lift=max(0,cos(t*tau+(.0 if s==1 else pi)))*stride*.58
        foot_x=s*(.122+(.105 if keeper else .031 if pose=="ready" else 0))
        ankle=[foot_x,stride_y,.082+lift]
        knee=[s*(.113+(.052 if keeper else 0)),stride_y*.48+(.10 if keeper or pose=="ready" else .035),hip*.53+lift*.71]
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
        m.limb(thigh,cuff,(.081,.105,.099,.085,.084),SHORTS)
        hem=thigh+(cuff-thigh)*.92
        m.limb(hem,cuff,(.085,.087,.089,.087,.085),SHORTS)
        outer=thigh+np.array((s*.092,-.005,0))
        outer_hem=cuff+np.array((s*.080,-.006,.010))
        m.limb(outer,outer_hem,(.009,.010,.009,.010,.008),TRIM,flatten=.45,n=8)
        m.limb(cuff,knee,(.078,.081,.075,.065,.061),SKIN)
        sock_top=knee+(np.array(ankle)-knee)*.20
        m.limb(knee,sock_top,(.065,.070,.069,.069,.067),SKIN)
        m.limb(sock_top,ankle,(.067,.074,.065,.051,.041),SOCKS)
        m.limb(sock_top,sock_top+(np.array(ankle)-sock_top)*.12,(.069,.076,.076,.072,.072),TRIM)
        m.ellipsoid((ankle[0],ankle[1]+.060,ankle[2]-.028),(.055,.122,.047),BOOT,n=12)
        m.ellipsoid((ankle[0],ankle[1]+.070,ankle[2]-.055),(.052,.119,.016),DETAIL,n=10)
        for lace in (.040,.068,.096):
            m.ellipsoid((ankle[0],ankle[1]+lace,ankle[2]+.017),(.027,.008,.006),TRIM,n=6)

        shoulder=np.array((s*.198,shoulder_y,hip+.396))
        swing=-stride_y*.73
        bend=(.083 if pose=="ready" else .02+.026*wave*s if pose=="idle" else 0)
        elbow=np.array((s*(.257+.065*abs(wave)*moving+bend*.49),shoulder_y+swing-.034,hip+.216+bend*.22))
        hand=np.array((s*(.252+bend*.40),shoulder_y+swing+.052+bend,hip+.018+bend*.55))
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
        m.ellipsoid(hand,(.044,.049,.058) if keeper else (.032,.037,.058),GLOVE if keeper else SKIN,n=10)
        if keeper:
            m.limb(hand+(elbow-hand)*.23,hand,(.040,.041,.045,.045,.043),TRIM,n=8)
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
    # Fixed directional key, weaker stadium bounce, and a narrow rim highlight.
    light=np.clip(normals@LIGHT,0,1)
    fill=np.clip(normals@np.array((.38,.54,.73)),0,1)
    rim=np.clip(normals@np.array((-.12,.92,.37)),0,1)**4
    shade=(.29+.54*light+.19*fill+.15*rim)*(0.84+.16*np.minimum(1,z))
    px=SIZE*SUPERSAMPLE
    filmbox=px/80
    screen=np.column_stack(((40+xx*34)*filmbox,(65-(z*.78+depth*.63)*34)*filmbox,depth*.78-z*.63))
    img=np.zeros((px,px,4),dtype=np.uint8)
    depths=np.full((px,px),np.inf)
    surface=np.zeros((px,px,3),dtype=np.float32)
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
        coords=surface[ay:by+1,ax:bx+1]
        coords[mask]=d[mask,None]*points[f[0]]+u[mask,None]*points[f[1]]+w[mask,None]*points[f[2]]
    # Bake fabric weave, soft folds, short-hair grain and skin tone into
    # each on-model texel. The texture travels with the posed geometry.
    seen=img[:,:,3]>0
    code=img[:,:,1][seen]//28
    x,y,z=surface[seen].T
    warp=np.sin(x*118+y*111+z*28)*np.cos(z*156-y*50)
    yarn=np.sin(z*315+x*202)*np.sin(x*301-y*187)
    cloth=np.isin(code,(SHIRT,SHORTS,SOCKS))
    fine=np.where(code==SKIN,2.1*yarn,np.where(code==HAIR,9*warp+8*yarn,0))
    folds=np.sin(z*48+x*20+3*np.cos(y*25+z*14))
    fine+=np.where(cloth,5*warp+4*yarn+4*folds,0)
    fine+=np.where((code==SHIRT)&(abs(x)>.13),-8*np.maximum(0,np.cos(z*32-y*13)),0)
    fine+=np.where(code==BOOT,8*np.sin(z*39+x*45),0)
    img[:,:,0][seen]=np.clip(np.round((img[:,:,0][seen]+fine)/3)*3,0,255)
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
    loop=name in ("idle","ready","walk","run","dribble","celebrate","keeper")
    t=index/(count if loop else max(1,count-1))
    mesh,points=anatomy(name,t)
    output=[]
    for direction in range(DIRECTIONS):
        frame=render(mesh,points,direction*tau/DIRECTIONS)
        box=frame.getbbox()
        output.append((frame.crop(box),box[:2]))
    return output


def pack(page,frames,regions):
    width=1748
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
    name=f"athletes-detail-{page}.webp"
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
    (ROOT/"athletes-detail.json").write_text(json.dumps({
        "size":SIZE,"directions":DIRECTIONS,"pages":pages,"frames":regions,"poses":layout,
    },separators=(",",":"))+"\n")


if __name__=="__main__":
    main()
