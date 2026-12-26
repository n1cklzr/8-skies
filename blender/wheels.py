"""Writes the wheels for the game: seven rims, two tyres, brake disc and caliper. One wheel, right-hand side, x pointing out."""
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from workshop import *
import rims
bpy.ops.wm.read_factory_settings(use_empty=True);MATS.clear()
def grab(os_):
    r={}
    for o in os_:
        me=o.data;me.calc_loop_triangles();cn=me.corner_normals;M=o.matrix_basis;M3=M.to_3x3()
        for t in me.loop_triangles:
            a=[M@me.vertices[me.loops[l].vertex_index].co for l in t.loops];b=[(M3@cn[l].vector).normalized() for l in t.loops]
            if (a[1]-a[0]).cross(a[2]-a[0]).length<1e-9:continue
            d=r.setdefault(me.materials[t.material_index].name,dict(k={},p=[],n=[],a=[],i=[]));q=[]
            for p,n in zip(a,b):
                key=tuple(round(v*3000) for v in p)+tuple(round(v*30) for v in n);i=d['k'].get(key)
                if i is None:i=d['k'][key]=len(d['a']);d['p']+=[round(p.x,4),round(p.z,4),round(-p.y,4)];d['n']+=[round(n.x,3),round(n.z,3),round(-n.y,3)];d['a'].append(round(lim(.45+.55*(1+p.x/.3)) if me.materials[t.material_index].name in('rim','black','nut','dark') else 1,2))
                q.append(i)
            if len(set(q))==3:d['i']+=q
    for d in r.values():del d['k']
    return r
parts={}
for k in range(7):parts[f'rim{k}']=grab(rims.rim(k))
parts['tyre0']=grab(rims.tyre(0));parts['tyre1']=grab(rims.tyre(1));d,c=rims.hub();parts['hub']=grab(d+c)
f=os.path.join(os.environ.get('CARS_OUT','out'),'wheels.json');json.dump(dict(meta=dict(id='wheels'),parts=parts),open(f,'w'),separators=(',',':'));print({k:sum(len(b['i'])//3 for b in v.values()) for k,v in parts.items()})
