"""Export the original animated footballers for STARTELF's WebGL renderer.

Usage: python scripts/export-match-meshes.py
Requires NumPy and Pillow. Models are generated from the same original anatomy
as the software renderer. Coordinates and smooth normals are quantised per pose.
"""
import importlib.util
import json
from pathlib import Path
import zlib

import numpy as np

HERE = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location("startelf_anatomy", HERE / "render-match-athletes.py")
ART = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(ART)
FORMAT = np.dtype([("position", "<i2", (3,)), ("normal", "i1", (3,)), ("padding", "u1")])
LOOPS = {"idle", "ready", "walk", "run", "dribble", "keeper"}
VARIANTS = {
    "pass": ("kick", 7), "cross": ("kick", 7), "chip": ("kick", 7),
    "header": ("hop", 6), "jog": ("run", 8), "turn": ("ready", 5),
    "collect": ("save", 5), "footSave": ("keeper", 6), "recoverKeeper": ("dive", 6),
}


class MatchMesh(ART.Mesh):
    def ellipsoid(self, center, size, material, direction=(0,0,1), n=10):
        center=np.asarray(center)
        axis=ART.unit(np.asarray(direction,dtype=float))
        ref=np.asarray((0,1,0) if abs(axis[2])>.92 else (0,0,1))
        x=ART.unit(np.cross(ref,axis))
        y=np.cross(axis,x)
        rings=[]
        n=max(6,round(n*.78))
        for j in range(7):
            a=np.pi*(j/6-.5)
            rings.append([center+axis*np.sin(a)*size[2]+np.cos(a)*(
                x*np.cos(i*2*np.pi/n)*size[0]+y*np.sin(i*2*np.pi/n)*size[1]) for i in range(n)])
        self.surface(rings,material)

    def limb(self, start, end, radii, material, flatten=.87, n=14):
        super().limb(start,end,radii,material,flatten,min(n,10))


ART.Mesh=MatchMesh


def keyframe(name, source, t):
    mesh, verts = ART.anatomy(source, 1-t if name=="recoverKeeper" else t)
    verts[:, 2] *= 1.064
    if name in {"pass","cross","chip"}:
        leg = (verts[:, 2] < .93) & (verts[:, 1] > .11)
        reach = np.sin(np.pi*t)
        if name=="pass":
            verts[leg, 1] *= .66
            verts[leg, 2] *= .90
            verts[leg, 0] += .092*reach
        elif name=="cross":
            verts[leg, 0] += .13*reach
            verts[leg, 2] += .10*reach
        else:
            verts[leg, 1] *= .85
            verts[leg, 2] += .072*reach
    elif name=="jog":
        verts[:, 1] *= .77
    elif name=="turn":
        angle=.28*np.sin(np.pi*t)
        x,y=verts[:, 0].copy(),verts[:, 1].copy()
        verts[:, 0]=x*np.cos(angle)-y*np.sin(angle);verts[:, 1]=y*np.cos(angle)+x*np.sin(angle)
    elif name=="header":
        amount=np.sin(np.pi*t)
        upper=verts[:, 2]>.93
        verts[upper, 1]+=(verts[upper, 2]-.93)*(.37*amount)
        verts[:, 2]+=.19*amount
    elif name in {"footSave","collect"}:
        amount=np.sin(np.pi*t)
        if name=="footSave":
            leg=(verts[:, 2]<.92)&(verts[:, 0]>.04)
            verts[leg, 0]+=amount*(.95-verts[leg, 2])*.63
            verts[leg, 2]+=.059*amount
        else:
            arms=(abs(verts[:, 0])>.24)&(verts[:, 2]>.88)
            verts[arms, 0]*=1-.32*amount
            verts[arms, 1]+=.14*amount
    faces=np.asarray(mesh.faces)
    normals=np.zeros_like(verts)
    n=np.cross(verts[faces[:,1]]-verts[faces[:,0]],verts[faces[:,2]]-verts[faces[:,0]])
    for indices in faces.T:
        np.add.at(normals,indices,n)
    normals/=np.maximum(.00001,np.linalg.norm(normals,axis=1)[:,None])
    result=np.zeros(len(verts),FORMAT)
    result["position"]=np.round(verts*8192).astype("<i2")
    result["normal"]=np.round(normals*127).astype("i1")
    return mesh,result


def main():
    directory=HERE.parent/"match-art"
    groups=[
        ["idle","ready","walk","jog","run","turn","dribble","receive","dummy","hop","header"],
        ["kick","pass","cross","chip","tackle","stumble","fall","rise","celebrate","disappointed"],
        ["keeper","save","dive","collect","footSave","recoverKeeper"],
    ]
    manifest={}
    for group,names in enumerate(groups):
        block=bytearray()
        for name in names:
            source,count=VARIANTS.get(name,(name,ART.POSES.get(name)))
            frames=[]
            for frame in range(count):
                mesh,data=keyframe(name,source,frame/(count if name in LOOPS or name=="jog" else count-1))
                frames.append(data.tobytes())
            faces=np.asarray(mesh.faces,dtype="<u2")
            vertex_count=len(mesh.vertices)
            material=np.zeros(vertex_count,dtype="u1")
            material[faces]=np.asarray(mesh.materials,dtype="u1")[:,None]
            index=len(block)
            block+=faces.tobytes()
            colors=len(block)
            block+=material.tobytes()
            if len(block)%2:block+=b"\x00"
            animation=len(block)
            raw=np.asarray([np.frombuffer(frame,dtype=np.uint8) for frame in frames])
            delta=raw.copy()
            delta[1:]=np.bitwise_xor(raw[1:],raw[:-1])
            block+=delta.reshape(count,vertex_count,10).transpose(2,0,1).tobytes()
            manifest[name]=[group,index,int(faces.size),colors,animation,vertex_count,count,name in LOOPS or name=="jog"]
        path=directory/f"mesh-{group}.deflate"
        path.write_bytes(zlib.compress(block,9))
        print(path.name,path.stat().st_size)
    (directory/"mesh-motion.json").write_text(json.dumps(manifest,separators=(",",":"))+"\n")


if __name__=="__main__":
    main()
