"""THE WORKSHOP: tools for modelling the cars of 8 Skies in Blender.
Metres. x to the right, y forward, z up; the middle of the car is y=0 and the ground is z=0.
Outlines are drawn the way you look at the car: from the front or back as (x,z), from the side as ('s',y,z), from above as (x,y)."""
import bpy,bmesh,math,sys,os,json,time
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from mathutils.interpolate import poly_3d_calc
pi=math.pi;V=Vector
def lim(v,a=0,b=1):return a if v<a else b if v>b else v
def ss(a,b,v):t=lim((v-a)/(b-a));return t*t*(3-2*t)
def bell(v,c,w):return math.exp(-((v-c)/w)**2)
def curve(pts):
    """a smooth line through a few points that never overshoots them"""
    if not isinstance(pts,(list,tuple)):return lambda t:pts
    pts=sorted(pts);n=len(pts);d=[(pts[i+1][1]-pts[i][1])/(pts[i+1][0]-pts[i][0]) for i in range(n-1)];m=[d[0]]+[0 if d[i-1]*d[i]<=0 else 2/(1/d[i-1]+1/d[i]) for i in range(1,n-1)]+[d[-1]]
    def f(t):
        if t<=pts[0][0]:return pts[0][1]
        if t>=pts[-1][0]:return pts[-1][1]
        i=0
        while t>pts[i+1][0]:i+=1
        h=pts[i+1][0]-pts[i][0];u=(t-pts[i][0])/h;a=u*u;b=a*u;return pts[i][1]*(2*b-3*a+1)+m[i]*h*(b-2*a+u)+pts[i+1][1]*(3*a-2*b)+m[i+1]*h*(b-a)
    return f
# ---------------------------------------------------------------- materials (names are shared with the game)
LOOK=dict(black=('#14161a',.5,0,0),gloss=('#07080b',.08,0,1),glass=('#0b1118',.04,0,1),carbon=('#1c1e23',.35,0,.5),dark=('#0a0b0d',.8,0,0),well=('#060607',.95,0,0),mesh=('#0d0e11',.5,.3,0),steel=('#9aa1aa',.28,1,0),chrome=('#e2e6ea',.08,1,0),
 bezel=('#16191e',.25,.6,0),reflector=('#aeb6c0',.15,1,0),seat=('#7c3a28',.6,0,0),plate=('#f3f4f2',.4,0,0),accent=('#d8202a',.35,0,.6),tyre=('#141518',.8,0,0),wall=('#26282d',.6,0,0),rim=('#c6ccd4',.22,1,0),disc=('#8d9299',.35,.9,0),cal=('#d8202a',.35,0,.6),nut=('#3a3e45',.4,.7,0),redglass=('#5a0c0c',.08,0,1),number=('#ffffff',.5,0,0),
 white=('#f1f3f5',.35,0,.7),lit=('#131c26',.05,0,1),cream=('#fff1dc',.35,0,.7),candy=('#ff7fb2',.3,0,.8),waffle=('#c98a45',.7,0,0))
GLOW=dict(led=('#eef6ff',6),bulb=('#f2f7ff',5),tail=('#ff1c14',4),amber=('#ff8a1c',1.6),sign=('#ffb13b',3))
MATS={}
def lin(h):h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)];return [(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c]
def mat(n,col=None):
    if n in MATS:return MATS[n]
    if n.endswith('#f'):                                  # the floor of a pocket: looks the same, but keeps the curve of the body
        m=mat(n[:-2]).copy();m.name=n;MATS[n]=m;return m
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    if n=='cover':
        t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');x=t.nodes.new('ShaderNodeMixShader');a=t.nodes.new('ShaderNodeBsdfTransparent');g=t.nodes.new('ShaderNodeBsdfGlossy');f=t.nodes.new('ShaderNodeFresnel');g.inputs['Roughness'].default_value=.02;f.inputs['IOR'].default_value=1.45;a.inputs[0].default_value=(.95,.96,.98,1)
        t.links.new(f.outputs[0],x.inputs[0]);t.links.new(a.outputs[0],x.inputs[1]);t.links.new(g.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0]);MATS[n]=m;return m
    if n in GLOW:c,e=GLOW[n];r=.3;me=co=0
    elif n=='paint':c,r,me,co,e=col or '#ff9100',.3,0,1,0
    else:c,r,me,co=LOOK[n];e=0
    if n=='rim' and col:c=col
    b.inputs['Base Color'].default_value=(*lin(c),1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=me;b.inputs['Coat Weight'].default_value=co;b.inputs['Coat Roughness'].default_value=.03
    if e:b.inputs['Emission Color'].default_value=(*lin(c),1);b.inputs['Emission Strength'].default_value=e
    MATS[n]=m;return m
# ---------------------------------------------------------------- shapes
PART=['body']
class part:
    """with part('wing_lip'): everything made inside belongs to that part"""
    def __init__(s,n):s.n=n
    def __enter__(s):PART.append(s.n)
    def __exit__(s,*a):PART.pop()
def obj(name,v,f,m='dark',smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(p) for p in v],[],[tuple(q) for q in f]);me.validate();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    if m:me.materials.append(mat(m))
    if smooth:me.shade_smooth()
    o['part']=PART[-1];return o
def bake(o):
    dg=bpy.context.evaluated_depsgraph_get();dg.update();e=o.evaluated_get(dg);me=bpy.data.meshes.new_from_object(e,preserve_all_data_layers=True,depsgraph=dg);o.modifiers.clear();old=o.data;o.data=me;bpy.data.meshes.remove(old);return o
def out(o):
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();return o
def dup(o,name='copy'):
    c=bpy.data.objects.new(name,o.data.copy());bpy.context.scene.collection.objects.link(c);c.matrix_world=o.matrix_world;c['part']=o.get('part','body');return c
def kill(o):bpy.data.objects.remove(o)
def volume(me):
    bm=bmesh.new();bm.from_mesh(me);v=abs(bm.calc_volume(signed=True));bm.free();return v
def cut(o,c,op='DIFFERENCE'):
    """takes c out of o. Checks the result, and tries again a hair to the side if the cut went wrong"""
    keep=o.data.copy();v0,vc=volume(keep),volume(c.data)
    for t,(solver,d) in enumerate((('EXACT',0),('EXACT',.0004),('MANIFOLD',.0002),('EXACT',-.0011),('MANIFOLD',.0017))):
        if t:old=o.data;o.data=keep.copy();bpy.data.meshes.remove(old)
        c.location+=V((d*.7,d,d*1.3));b=o.modifiers.new('c','BOOLEAN');b.object=c;b.operation=op;b.solver=solver
        if solver=='EXACT':b.material_mode='TRANSFER'
        bake(o);v=volume(o.data)
        if v0-vc*1.25-1e-4<v<v0+1e-4 and len(o.data.polygons)>len(keep.polygons)*.5:break
    else:print('CUT FAILED',o.name,c.name,round(v0,3),'->',round(v,3),flush=True);old=o.data;o.data=keep.copy();bpy.data.meshes.remove(old)
    bpy.data.meshes.remove(keep);kill(c)
def tree(o):
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=bm.faces);bm.normal_update();bm.faces.ensure_lookup_table();t=BVHTree.FromBMesh(bm);t_={'t':t,'bm':bm};return Skin(t,bm)
class Skin:
    """a finished surface to lay things on"""
    def __init__(s,t,bm):s.t,s.bm=t,bm
    def smooth(s,hit,face):
        f=s.bm.faces[face];w=poly_3d_calc([v.co for v in f.verts],hit);n=sum((v.normal*q for v,q in zip(f.verts,w)),V());return n.normalized() if n.length else f.normal.copy()
    def ray(s,o,d):
        h=s.t.ray_cast(o,d)
        if not h[0]:return None
        n=s.smooth(h[0],h[2]);
        if n.dot(d)>0:n=-n
        return h[0],n
    def near(s,p):h=s.t.find_nearest(p);return h[0],s.smooth(h[0],h[2]),h[3]
def curved(p,r=.03,n=4,shut=True):
    """rounds the corners of an outline by a small radius, so that its sides stay straight"""
    p=[V(q) for q in p];o=[];N=len(p)
    for i in range(N):
        if not shut and i in(0,N-1):o.append(p[i]);continue
        a,b,c=p[i-1],p[i],p[(i+1)%N];d=min(r,(a-b).length*.45,(c-b).length*.45);u=b+(a-b).normalized()*d;w=b+(c-b).normalized()*d
        for k in range(n+1):t=k/n;o.append(u.lerp(b,t).lerp(b.lerp(w,t),t))
    return o
def dense(p,step,shut=True):
    o=[]
    for i in range(len(p) if shut else len(p)-1):
        a=V(p[i]);b=V(p[(i+1)%len(p)]);n=max(1,int(math.ceil((b-a).length/step)));o+=[a.lerp(b,k/n) for k in range(n)]
    if not shut:o.append(V(p[-1]))
    return o
def inside(b,q):
    c=False
    for i in range(len(b)):
        a,d=b[i],b[i-1]
        if (a[1]>q[1])!=(d[1]>q[1]) and q[0]<(d[0]-a[0])*(q[1]-a[1])/(d[1]-a[1])+a[0]:c=not c
    return c
def circle(x,z,r,n=24,rz=None):return [(x+math.cos(i/n*2*pi)*r,z+math.sin(i/n*2*pi)*(rz or r)) for i in range(n)]
def rod(pts,r,m,shut=False,sides=6,taper=False,name='rod'):
    pts=[V(p) for p in pts];q=[pts[0]]
    for p in pts[1:]:
        if (p-q[-1]).length>1e-4:q.append(p)
    pts=q;n=len(pts);W=[];F=[];pr=None
    if n<2:return None
    for i,p in enumerate(pts):
        d=(pts[(i+1)%n]-pts[i-1]) if shut else pts[min(n-1,i+1)]-pts[max(0,i-1)];d.normalize()
        a=pr-d*pr.dot(d) if pr else d.cross(V((1,0,0)) if abs(d.z)>.9 else V((0,0,1)));a.normalize();pr=a;b=d.cross(a);k=r[i] if isinstance(r,(list,tuple)) else r*(.35 if taper and i in(0,n-1) else 1)
        W+=[p+(a*math.cos(t/sides*2*pi)+b*math.sin(t/sides*2*pi))*k for t in range(sides)]
    for i in range(n if shut else n-1):
        for t in range(sides):a=i*sides+t;b=i*sides+(t+1)%sides;c=((i+1)%n)*sides;F.append((a,b,c+(t+1)%sides,c+t))
    if not shut:F+=[tuple(range(sides))[::-1],tuple((n-1)*sides+t for t in range(sides))]
    return out(obj(name,W,F,m))
def box(c,s,m,bev=.01,rot=None,seg=2,name='box'):
    x,y,z=[q/2 for q in s];o=out(obj(name,[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m));o.location=c
    if rot:o.rotation_euler=rot
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def slab(poly,axis,a,b,m,bev=.006,name='slab',seg=2):
    """a flat outline pulled from a to b along an axis"""
    n=len(poly);mk={'x':lambda p,t:(t,p[0],p[1]),'y':lambda p,t:(p[0],t,p[1]),'z':lambda p,t:(p[0],p[1],t)}[axis];o=out(obj(name,[mk(p,a) for p in poly]+[mk(p,b) for p in poly],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m))
    if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=seg;q.limit_method='ANGLE'
    o.modifiers.new('w','WEIGHTED_NORMAL');return o
def lathe(prof,m,seg=40,at=(0,0,0),rot=None,name='lathe',arc=None):
    """prof: (along, radius), turned around the x axis"""
    W=[];F=[];n=len(prof);a0,a1=arc or (0,2*pi);k=seg if not arc else seg+1
    for s in range(k):
        a=a0+(a1-a0)*s/seg
        for x,r in prof:W.append((x,math.cos(a)*r,math.sin(a)*r))
    for s in range(seg):
        for i in range(n-1):a=s*n+i;b=((s+1)%k)*n+i;F.append((a,a+1,b+1,b))
    o=out(obj(name,W,F,m));o.location=at
    if rot:o.rotation_euler=rot
    return o
def sweep(rows,m,shut=False,cap=True,name='sweep',smooth=True):
    """a surface through rows of points"""
    n=len(rows[0]);W=[p for r in rows for p in r];F=[];k=n if shut else n-1
    for i in range(len(rows)-1):
        for j in range(k):a=i*n+j;b=i*n+(j+1)%n;F.append((a,b,b+n,a+n))
    if cap and shut:F+=[tuple(range(n))[::-1],tuple((len(rows)-1)*n+j for j in range(n))]
    return out(obj(name,W,F,m,smooth))
def creased(o,ang=35):o.data.set_sharp_from_angle(angle=math.radians(ang));return o
def loft(secs,m,crease=(),end=.6,sub=2,name='loft',shut_top=True):
    """secs: half sections [(x,y,z)...] from the bottom middle to the top middle; mirrored and smoothed"""
    n=len(secs[0]);ring=2*n-2;W=[];F=[]
    for s in secs:W+=list(s)+[(-s[i][0],s[i][1],s[i][2]) for i in range(n-2,0,-1)]
    for s in range(len(secs)-1):
        for i in range(ring):a=s*ring+i;b=s*ring+(i+1)%ring;F.append((a,b,b+ring,a+ring))
    for s in(0,len(secs)-1):
        for i in range(n-1):
            q=[s*ring+k for k in(i,i+1,(ring-i-1)%ring,(ring-i)%ring)];q=[x for k,x in enumerate(q) if x not in q[:k]]
            if len(q)>2:F.append(tuple(q))
    o=out(obj(name,W,F,m));me=o.data;at=me.attributes.new('crease_edge','FLOAT','EDGE');cr=dict(crease)
    for e in me.edges:
        a,b=e.vertices;sa,sb=a//ring,b//ring;ia,ib=a%ring,b%ring;k=0
        if sa!=sb:
            q=min(ia,ring-ia) if ia else 0;k=cr.get(q,0)
            if callable(k):k=k((secs[sa][q][1]+secs[sb][q][1])/2)
        elif sa in(0,len(secs)-1):k=end if not isinstance(end,(tuple,list)) else end[0 if sa==0 else 1]
        at.data[e.index].value=k
    s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub;bake(o);o.data.shade_smooth();bm=bmesh.new();bm.from_mesh(o.data)
    if bm.calc_volume(signed=True)<0:o.data.flip_normals()     # the outside must look outwards
    bm.free();return o
def move(o,fn):
    """pushes every point of a finished surface by fn(point, normal)"""
    bm=bmesh.new();bm.from_mesh(o.data);bm.normal_update();d=[fn(v.co.copy(),v.normal.copy()) for v in bm.verts]
    for v,q in zip(bm.verts,d):
        if q:v.co+=V(q)
    bm.normal_update();bm.to_mesh(o.data);bm.free();return o
def normals(o,skin,keep=('paint',),limit=.03,soft=False):
    """clean reflections after cutting: these faces take the direction of the uncut surface"""
    me=o.data;res=[None]*len(me.loops);ks={i for i,m in enumerate(me.materials) if m.name in keep}
    near={}
    if soft:
        for p in me.polygons:
            if me.materials[p.material_index].name.endswith('#f'):near[p.index]=1
    for p in me.polygons:
        for li in p.loop_indices:
            n=p.normal
            if p.material_index in ks:
                q,m,d=skin.near(me.vertices[me.loops[li].vertex_index].co.lerp(p.center,.03))
                if d<limit and m.dot(p.normal)>.3:n=m
            elif soft and p.index in near:
                q,m,d=skin.near(me.vertices[me.loops[li].vertex_index].co.lerp(p.center,.03))
                if m.dot(p.normal)>.2:n=m
            res[li]=n[:]
    me.shade_smooth();me.normals_split_custom_set(res)
# ---------------------------------------------------------------- the ways of looking at a car
FAR=[5]                                                       # from how far away the views look: more than half the length of the longest thing
class View:
    """turns points of an outline into rays that hit the car from outside"""
    def __init__(s,kind,c=0):s.k,s.c=kind,c
    def ray(s,p,far=None):
        k=s.k;far=far or FAR[0]
        if k=='x+':return V((far,p[0],p[1])),V((-1,0,0))
        if k=='x-':return V((-far,p[0],p[1])),V((1,0,0))
        if k=='y+':return V((p[0],far,p[1])),V((0,-1,0))
        if k=='y-':return V((p[0],-far,p[1])),V((0,1,0))
        if k=='z+':return V((p[0],p[1],far)),V((0,0,-1))
        if k=='z-':return V((p[0],p[1],-far)),V((0,0,1))
        f=1 if k=='F' else -1;d=V((math.sin(p[0]),f*math.cos(p[0]),0));return V((0,s.c,p[1]))+d*far,-d
class Car:
    def __init__(s,id,L,W,H,wb,fo,R,tw,rf=None,paint='#ff9100',rim='#c6ccd4',gc=.12,accent=None):
        bpy.ops.wm.read_factory_settings(use_empty=True);MATS.clear();mat('paint',paint);mat('rim',rim);LOOK['accent']=(accent or '#d8202a',)+LOOK['accent'][1:];s.id,s.L,s.W,s.H,s.hL,s.tw,s.gc=id,L,W,H,L/2,tw,gc;s.FY=L/2-fo;s.RY=s.FY-wb;s.RR=R;s.RF=rf or R;s.gap=lambda r:r*1.045+.018;s.meta=dict(id=id);s.lights=[];s.t0=time.time()
        s.F=View('F',s.hL-1.0);s.B=View('B',-s.hL+1.0)
    # ---- body
    def body(s,top,sh,hw,bot=None,mid=.5,inn=.86,sill=.93,low=.985,crown=.62,crease=None,end=.8,nose=(.2,.12,.05,1.2),tail=(.15,.1,.03,1.1),flare=(.02,.03),sculpt=None,ys=None,sub=2,m='paint',ends=(.55,.8)):
        """top: height of the middle, sh: height of the shoulder, hw: half width, all along the car. nose/tail: how far the corners sweep back, lean, roundness, over which length"""
        h=s.hL;top,sh,hw=curve(top),curve(sh),curve(hw);bot=curve(bot or [(-h,s.gc+.1),(-h+.6,s.gc),(h-.5,s.gc),(h,s.gc+.05)]);mid,inn,sill,low,crown=[curve(q) for q in(mid,inn,sill,low,crown)]
        n=max(14,round((2*h-.7)/.19));ys=ys or [-h,-h+.035,-h+.11,-h+.22]+[-h+.36+(2*h-.72)*i/n for i in range(n+1)]+[h-.22,h-.11,h-.035,h]
        def sec(y):
            b,zs,zc,w=bot(y),sh(y),top(y),hw(y);e=min(h-y,y+h);r=ends[0 if y>0 else 1];q=1-(1-r)*max(0,1-e/.11)**2*.0;zm=b+(zs-b)*mid(y);t=w*inn(y);sl=w*sill(y)
            return [(x,y,z) for x,z in[(0,b),(sl*.8,b),(sl,b+.035),(w*low(y),b+(zm-b)*.55),(w,zm),(w-(w-t)*.3,zs-(zs-zm)*.3),(t,zs),(t*crown(y),zs+(zc-zs)*.8),(0,zc)]]
        o=loft([sec(y) for y in ys],m,(crease or {6:.7,5:.2,2:.6}).items(),end,sub,'shell')
        zf,zb=(bot(h)+sh(h))/2,(bot(-h)+sh(-h))/2
        def bend(p,_):
            f=lim((p.y-h+nose[3])/nose[3])**2;b=lim((-p.y-h+tail[3])/tail[3])**2;k=min(1.1,abs(p.x)/(s.W/2))**2.6
            return (0,-f*(nose[0]*k+nose[1]*(p.z-.3)+nose[2]*min(1.6,((p.z-zf)/.24)**2))+b*(tail[0]*k+tail[1]*(p.z-.3)+tail[2]*min(1.6,((p.z-zb)/.28)**2)),0)
        move(o,bend)
        def shape(p,n):
            d=V((0,0,0));sg=1 if p.x>0 else -1;a=ss(.25,.7,n.x*sg)
            if a:
                for y,r,f in((s.FY,s.RF,flare[0]),(s.RY,s.RR,flare[1])):
                    q=math.hypot(p.y-y,p.z-r)-s.gap(r)
                    if f and p.z>s.gc+.03:d.x+=sg*a*f*(math.exp(-(q/(.16))**2) if q>0 else 1)
            if sculpt:
                e=sculpt(p,n,a,sg)
                if e:d+=V(e)
            return d
        move(o,shape);s.shell=o;s.whole=dup(o,'whole');s.skin=tree(s.whole);kill(s.whole);s.paintm=m;return o
    def arches(s,inner=.06,round_=1):
        s.wx={}
        for nm,y,r in(('f',s.FY,s.RF),('r',s.RY,s.RR)):
            g=s.gap(r);xs=[]
            for k in range(2,11):
                a=k*pi/12;h=s.skin.ray(*View('x+').ray((y+math.cos(a)*g,r+math.sin(a)*g)))
                if h:xs.append(h[0].x)
            s.wx[nm]=min(xs)-.016;x0=s.wx[nm]-s.tw-inner
            for sg in(-1,1):c=lathe([(0,0),(0,g),(1.6,g),(1.6,0)],'well',56,(x0 if sg>0 else -x0,y,r),(0,0,0 if sg>0 else pi),'cut');cut(s.shell,c)
        s.meta['wx']=s.wx
        # nothing of a wheel well may show from above
        me=s.shell.data;t=BVHTree.FromPolygons([v.co for v in me.vertices],[tuple(p.vertices) for p in me.polygons]);bad=0;low=9
        for nm,y,r in(('f',s.FY,s.RF),('r',s.RY,s.RR)):
            for i in range(8):
                for j in range(-3,4):
                    x=s.wx[nm]-s.tw*(i+.5)/8;yy=y+j*.05;h=t.ray_cast(V((x,yy,3)),V((0,0,-1)))
                    if h[0]:
                        z=h[0].z-(r+math.sqrt(s.gap(r)**2-(yy-y)**2));low=min(low,z);bad+=me.materials[me.polygons[h[2]].material_index].name=='well'
        if bad or low<.008:print('note',s.id,'wheel well shows through the top at',bad,'spots, thinnest',round(low,3),flush=True)
    # ---- outlines
    def pt(s,p,v):
        """an authored point in the flat coordinates of a view"""
        if v.k in'FB' and len(v.k)==1:
            if p[0]=='s':h=s.skin.ray(*View('x+' if p[1:]else'x+').ray((p[1],p[2])))
            else:
                w=View('y+' if v.k=='F' else 'y-');x,z=abs(p[0]),p[1];h=None;lim_=s.hL-1.0
                for down in range(40):                      # a point just outside the body slides onto it
                    for k in range(14):
                        h=s.skin.ray(*w.ray((x*(1-.006*k),z-.005*down)))
                        if h and h[0].y*(1 if v.k=='F' else -1)>lim_:break
                        h=None
                    if h:break
                if h and down>3:print('note',s.id,'point',p,'lowered',round(.005*down,3),flush=True)
            if not h:raise ValueError(f'{s.id}: no surface at {p} seen from {v.k}')
            q=h[0];a=math.atan2(q.x,(q.y-v.c)*(1 if v.k=='F' else -1));return V((a if p[0]=='s' or p[0]>=0 else -a,q.z))
        return V((p[-2],p[-1]))
    def outline(s,poly,v,r=.012,n=3,flip=False):
        """round corners are measured in real metres, also where the outline bends round the car"""
        P=[s.pt(p,v) for p in poly];k=1
        if v.k in('F','B'):
            h=s.skin.ray(*v.ray(P[0]));k=max(.3,(h[0]-V((0,v.c,h[0].z))).length)
        P=[V((p[0]*k,p[1])) for p in P];P=curved(P,r,n) if r else P;P=[V((p[0]/k,p[1])) for p in P]
        return [V((-p[0],p[1])) for p in P] if flip else P
    def hit(s,p,v,skin=None):return (skin or s.skin).ray(*v.ray(p))
    def cutter(s,P,v,a,b,m):
        n=len(P);A=[];B=[]
        for p in P:o,d=v.ray(p);A.append(o+d*(FAR[0]-a));B.append(o+d*(FAR[0]-b))
        return out(obj('cut',A+B,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m))
    def reach(s,v):return {'F':(.35,1.9),'B':(.35,1.9),'x':(.05,2),'y':(s.hL-1.3,s.hL+.6),'z':(.3,2.2)}[v.k[0]]
    def inset(s,d,m):
        o=dup(s._base if hasattr(s,'_base') else s.shell,'inset');return o
    def hollow(s,poly,v,depth=.05,floor='dark',wall='dark',r=.012,both=True,target=None,skin=None,reach=None):
        """presses an outline into the body; the floor follows the surface. Returns the outlines"""
        t=target or s.shell;sk=skin or s.skin;res=[];two=both and v.k!='x';a,b=reach or s.reach(v)
        for f in((False,True) if two else(False,)):
            if v.k=='x+' and both:break
            P=s.outline(poly,v,r,flip=f);res.append(P);s._pocket(t,sk,P,v,depth,floor,wall,a,b)
        if v.k=='x+' and both:
            P=s.outline(poly,v,r);res.append(P)
            for q in('x+','x-'):s._pocket(t,sk,P,View(q),depth,floor,wall,a,b)
        return res
    def _pocket(s,t,sk,P,v,depth,floor,wall,a,b):
        """a plug whose inner end is the surface pushed in by the depth"""
        step=.06;bd=dense(P,step if v.k not in'FB' else step/1.0);pts=list(bd);E=[(i,(i+1)%len(bd)) for i in range(len(bd))];xs=[p[0] for p in bd];ys=[p[1] for p in bd];x=min(xs)+step/2
        while x<max(xs):
            y=min(ys)+step/2
            while y<max(ys):
                q=V((x,y))
                if inside(bd,q) and min((q-e).length for e in bd)>step*.5:pts.append(q)
                y+=step
            x+=step
        vv,_,f,*_=delaunay_2d_cdt([V((p[0],p[1])) for p in pts],E,[],1,1e-6);A=[];B=[]
        for p in vv:
            o,d=v.ray(p);h=sk.ray(o,d);A.append((h[0]+d*depth) if h else o+d*(FAR[0]-a));B.append((h[0]-d*.25) if h else o+d*(FAR[0]-b))
        n=len(vv);cnt={}
        for q in f:
            for i in range(len(q)):e=(q[i],q[(i+1)%len(q)]);cnt[e]=1
        rim=[e for e in cnt if (e[1],e[0]) not in cnt];F=[tuple(q) for q in f]+[tuple(i+n for i in q[::-1]) for q in f]+[(b_,a_,a_+n,b_+n) for a_,b_ in rim]
        c=obj('plug',A+B,F,floor+'#f');c.data.materials.append(mat(wall))
        for k,p in enumerate(c.data.polygons):p.material_index=0 if k<len(f) else 1
        out(c);cut(t,c)
    # ---- things laid on the surface
    def panel(s,poly,v,m,lift=.003,r=.012,thick=0,both=True,skin=None,step=.05,name='panel',raw=False):
        """a piece of material that follows the body"""
        sk=skin or s.skin;outs=[]
        for f in((False,True) if both and v.k not in('x+',) else (False,)):
            P=poly if raw else s.outline(poly,v,r,flip=f);outs.append(s._lay(P,v,m,lift,thick,sk,step,name))
        if v.k=='x+' and both:outs.append(s._lay(P,View('x-'),m,lift,thick,sk,step,name))
        return outs
    def _lay(s,P,v,m,lift,thick,sk,step,name):
        bd=dense(P,step);pts=list(bd);E=[(i,(i+1)%len(bd)) for i in range(len(bd))];xs=[p[0] for p in bd];ys=[p[1] for p in bd];x=min(xs)+step/2
        while x<max(xs):
            y=min(ys)+step/2
            while y<max(ys):
                q=V((x,y))
                if inside(bd,q) and min((q-e).length for e in bd)>step*.5:pts.append(q)
                y+=step
            x+=step
        vv,_,f,*_=delaunay_2d_cdt([V((p[0],p[1])) for p in pts],E,[],1,1e-6);W=[];N=[];miss=set()
        for i,p in enumerate(vv):
            h=sk.ray(*v.ray(p))
            if not h:miss.add(i);W.append(V((0,0,0)));N.append(V((0,0,1)));continue
            W.append(h[0]+h[1]*lift);N.append(h[1])
        f=[tuple(q) for q in f if not any(i in miss for i in q)];n=len(W);cnt={(q[i],q[(i+1)%len(q)]) for q in f for i in range(len(q))}
        F=list(f);X=list(W);NN=list(N)
        if thick:X+=[p-q*thick for p,q in zip(W,N)];F+=[(b,a,a+n,b+n) for a,b in cnt if (b,a) not in cnt]
        o=obj(name,X,F,m)
        if o.data.polygons:
            c=sum((o.data.polygons[i].normal.dot(N[f[i][0]]) for i in range(min(len(f),len(o.data.polygons)))),0)
            if c<0:o.data.flip_normals()
            me=o.data;res=[]
            for q in me.polygons:
                for li in q.loop_indices:
                    vi=me.loops[li].vertex_index;res.append(tuple(N[vi]) if q.index<len(f) and vi<n else tuple(q.normal))
            me.normals_split_custom_set(res)
        return o
    def line(s,poly,v,w=.008,m='dark',shut=False,both=True,r=.03,skin=None,lift=.0024,step=.05):
        """a fine joint between two panels"""
        sk=skin or s.skin;P=s.outline(poly,v,r) if shut else None
        if not shut:Q=[s.pt(p,v) for p in poly];P=curved(Q,r,4,False)
        for q,f in((v,False),(View('x-') if v.k=='x+' else v,True)) if both else((v,False),):
            H=[sk.ray(*q.ray((p[0] if not f or v.k=='x+' else -p[0],p[1]))) for p in dense(P,step,shut)];H=[h for h in H if h]
            if len(H)<2:continue
            rows=[];n=len(H)
            for i,(c,no) in enumerate(H):
                d=(H[(i+1)%n][0]-H[i-1][0]) if shut else H[min(n-1,i+1)][0]-H[max(0,i-1)][0];sd=d.cross(no).normalized()*w/2;rows.append([c+sd+no*lift,c-sd+no*lift])
            if shut:rows.append(rows[0])
            o=sweep(rows,m,name='line');me=o.data
            if me.polygons and me.polygons[0].normal.dot(H[0][1])<0:me.flip_normals()
    def tube(s,poly,v,r,m,sink=0,shut=False,both=True,rr=.012,skin=None,step=.04,sides=6,taper=False,out_=True):
        """a round strip that follows the surface, sunk in by a depth"""
        sk=skin or s.skin
        if shut:P=s.outline(poly,v,rr)
        else:P=curved([s.pt(p,v) for p in poly],rr,3,False)
        for f in((False,True) if both else(False,)):
            q=View('x-') if f and v.k=='x+' else v;pts=[]
            for p in dense(P,step,shut):
                o,d=q.ray((-p[0],p[1]) if f and v.k!='x+' else p);h=sk.ray(o,d)
                if h:pts.append(h[0]+d*sink)
            rod(pts,r,m,shut,sides,taper)
    def cladding(s,w=.05,m='black',lift=.012,sill=.10):
        """dark plastic round the wheel arches and along the sill"""
        x=View('x+')
        for y,r in((s.FY,s.RF),(s.RY,s.RR)):
            g=s.gap(r)-.004
            for sg in(1,-1):
                rows=[]
                for i in range(25):
                    a=pi*(i/24)*1.12-pi*.06;q=[]
                    for k,l in((0,-.02),(0,lift),(w*.8,lift),(w,-.004)):
                        h=s.skin.ray(V((sg*4,y+math.cos(a)*(g+k),max(s.gc+.02,r+math.sin(a)*(g+k)))),V((-sg,0,0)))
                        if h:q.append(h[0]+h[1]*l)
                    if len(q)==4:rows.append(q)
                creased(sweep(rows,m,name='clad'))
        if sill:s.sill(sill,m,lift)
    def sill(s,h=.06,m='black',lift=.006,grow=.0):
        y0,y1=s.RY+s.gap(s.RR)+.004,s.FY-s.gap(s.RF)-.004;zz=s.gc+.02
        for sg in(1,-1):
            rows=[]
            for i in range(15):
                y=y0+(y1-y0)*i/14;q=[]
                for z,l in((zz+h,-.004),(zz+h*.88,lift),(zz+h*.12,lift+grow),(zz-.012,lift+grow-.01)):
                    k=s.skin.ray(V((sg*4,y,z)),V((-sg,0,0)))
                    if k:q.append(k[0]+V((sg*l,0,0)))
                if len(q)==4:rows.append(q)
            if len(rows)>2:creased(sweep(rows,m,name='sill'))
    # ---- lamps
    def lamp(s,poly,v,depth=.055,lens=(),strips=(),floor='bezel',wall='bezel',r=.012,cover=True,seal=True,glow='led',w=.005,fill=(),lit=True,sink=None,both=True):
        """a lamp sunk into a corner of the car: housing, round lenses that face the road, light strips, clear glass on top.
        lens: (point, radius[, kind]) kind: proj, square, ring; strips: (points[, width]); fill: (outline, material)"""
        s.hollow(poly,v,depth,floor,wall,r,both);rear=v.k in('B','y-');sk=s.skin
        for f in((0,1) if both else(0,)):
            P=s.outline(poly,v,r,flip=bool(f))
            if cover:s._lay(P,v,'cover' if cover is True else cover,-.0015,0,sk,.05,'cover')
            if seal:
                H=[sk.ray(*v.ray(p)) for p in dense(P,.04)];H=[h for h in H if h];rows=[];n=len(H)
                for i,(c,no) in enumerate(H):d=H[(i+1)%n][0]-H[i-1][0];sd=d.cross(no).normalized()*.003;rows.append([c+sd+no*.0015,c-sd+no*.0015])
                rows.append(rows[0]);o=sweep(rows,'dark',name='seal')
                if o.data.polygons and o.data.polygons[0].normal.dot(H[0][1])<0:o.data.flip_normals()
            for q in lens:
                p=s.pt(q[0],v);p=V((-p[0] if f else p[0],p[1]));o,d=v.ray(p);h=sk.ray(o,d);k=q[2] if len(q)>2 else 'proj';fw=V((0,-1 if rear else 1,0));old=set(bpy.data.objects)
                for tl,dp in((.72,.62),(.6,.68),(.45,.74),(.3,.8),(.15,.84),(0,.86)):      # turned and pushed in until it sits behind the glass
                    dr=(fw*tl+h[1]*(1-tl)).normalized();s._lens(h[0]+d*depth*dp,dr,q[1],k,rear);far=0;new=[o2 for o2 in bpy.data.objects if o2 not in old]
                    for o2 in new:
                        M2=o2.matrix_basis if o2.matrix_basis!=Matrix() else o2.matrix_world
                        for vv in o2.data.vertices:w2=M2@vv.co;a2,n2,_=sk.near(w2);far=max(far,(w2-a2).dot(n2))
                    if far<.0012 or tl==0:break
                    for o2 in new:kill(o2)
                if far>.0012 and not f:print('note',s.id,'lens at',tuple(q[0]),'sticks out by',round(far*1000,1),'mm',flush=True)
            for q in strips:
                pts,wd=(q[0],q[1]) if isinstance(q[1],(int,float)) and not isinstance(q[0][0],(int,float,str)) else (q,w);C=curved([s.pt(p,v) for p in pts],.012,3,False);X=[]
                for p in dense(C,.03,False):
                    o,d=v.ray((-p[0] if f else p[0],p[1]));h=sk.ray(o,d)
                    if h:X.append(h[0]+d*(sink if sink is not None else depth*.3))
                rod(X,wd,glow,False,6)
            for q,m,*k in fill:s._lay(s.outline(q,v,k[1] if len(k)>1 else .008,flip=bool(f)),v,m,-(k[0] if k else depth*.45),depth*.5,sk,.05,'fill')
        if hasattr(s,'cskin'):
            n=0
            for p in s.outline(poly,v,0):
                o,d=v.ray(p);h=sk.ray(o,d);g=s.cskin.ray(o,d)
                if h and g and (g[0]-o).length<(h[0]-o).length:n+=1
            if n:print('note',s.id,'lamp',poly[0],'is covered by the cabin at',n,'corners',flush=True)
        if lit:
            q=[s.skin.ray(*v.ray(p))[0] for p in s.outline(poly,v,0)];c=sum(q,V())/len(q);s.lights.append(dict(back=rear,x=round(c.x,3),y=round(c.y,3),z=round(c.z,3)))
    def light(s,x,z,r,kind='proj',front=True,sink=.03,both=True,skin=None,tilt=0):
        """a single round or square light that faces straight ahead or back"""
        for sg in((1,-1) if both else(1,)):
            h=(skin or s.skin).ray(V((sg*x,FAR[0] if front else -FAR[0],z)),V((0,-1 if front else 1,0)));d=(V((0,1 if front else -1,0))*(1-tilt)+h[1]*tilt).normalized();s._lens(h[0]-d*sink,d,r,kind,not front)
    def _lens(s,c,dr,r,kind,rear):
        rot=dr.to_track_quat('X','Z').to_euler();a,b=('tail','redglass') if rear else('bulb','gloss')
        if kind=='proj':
            lathe([(-.05,r*1.22),(.003,r*1.22),(.006,r*1.12),(0,r*1.03)],'chrome' if not rear else 'black',20,c,rot,'cup');lathe([(0,r*1.03),(.35*r,r*.84),(.5*r,r*.6)],b,20,c,rot,'ball');lathe([(.5*r,r*.6),(.62*r,r*.35),(.66*r,0)],a,16,c,rot,'heart')
        elif kind=='ring':
            lathe([(-.05,r*1.08),(.004,r*1.08),(.006,r),(0,r*.94)],'chrome' if not rear else 'black',28,c,rot,'cup');lathe([(.002,r*.95),(.008,r*.9),(.008,r*.76),(.002,r*.71)],'led' if not rear else 'tail',32,c,rot,'halo');lathe([(-.012,r*.72),(.004,r*.55)],'reflector' if not rear else 'redglass',24,c,rot,'dish');lathe([(.004,r*.55),(.02,r*.4),(.026,0)],a if not rear else 'redglass',20,c,rot,'heart')
        elif kind=='bowl':
            lathe([(-.05,r*1.1),(.004,r*1.1),(.007,r*1.02),(0,r*.96)],'chrome',28,c,rot,'cup');lathe([(0,r*.96),(-.012,r*.6),(-.014,r*.34)],'reflector',28,c,rot,'dish');lathe([(-.014,r*.34),(0,r*.26),(.006,0)],a,18,c,rot,'heart')
        elif kind=='disc':
            lathe([(-.04,r*1.08),(.004,r*1.08),(.006,r),(0,r*.95)],'black',28,c,rot,'cup');lathe([(0,r*.95),(.006,r*.7),(.01,0)],a,26,c,rot,'heart')
        else:
            o=box(c,(.03,r*1.9,r*1.7),'chrome' if not rear else 'black',.004,rot,1);o2=box(c+dr*.006,(.03,r*1.55,r*1.35),a,.006,rot,1)
    # ---- cabin
    def cabin(s,roof,base,gt=.75,drop=.045,zb=None,bow=(.18,.08),m='glass',crease=.72,ys=None,side=.985,end=.35,wide=None,sub=2):
        """roof: the line over the car from windscreen to tail, base: half width where it meets the body"""
        rf=curve(roof);bs=curve(base);y0,y1=min(p[0] for p in roof),max(p[0] for p in roof);hm=max(p[1] for p in roof);n=max(11,round((y1-y0)/.16));ys=ys or [y0,y0+.05]+[y0+.12+(y1-y0-.24)*i/n for i in range(n+1)]+[y1-.05,y1];zb=curve(zb) if zb else None;gt=curve(gt);dr=curve(drop)
        def sec(y):
            hit=s.skin.ray(V((bs(y),y,3)),V((0,0,-1)));b=(zb(y) if zb else (hit[0].z if hit else .8))-.03;z=rf(y);w=bs(y);zc0=max(z,b+.004);k=lim((zc0-b)/(hm-b));t=w*(1-(1-gt(y))*k);zt=b+(zc0-b)*(1-dr(y)/max(.05,hm-b))-.0;zt=max(b+.002,zc0-dr(y)*(.35+.65*k))
            return [(x,y,q) for x,q in[(0,b-.12),(w*.7,b-.12),(w,b-.04),(w*side+(t-w*side)*.06,b+.05*k),(w*side+(t-w*side)*.62,b+(zt-b)*.62),(t,zt),(t*.6,zt+(zc0-zt)*.78),(0,zc0)]]
        o=loft([sec(y) for y in ys],m,{5:crease}.items(),end,sub,'cabin');yf,yb=y1,y0;ym=(y0+y1)/2;wm=max(bs(y) for y in ys)
        def bend(p,_):k=min(1.2,abs(p.x)/wm)**2;return (0,-bow[0]*k*ss(ym,yf,p.y)+bow[1]*k*ss(ym,yb,p.y),0)
        move(o,bend);s.cab=o;s.cskin=tree(o);return o
    def hood(s,windows,m='paint',thick=.011):
        """painted roof and pillars: a thin shell over the cabin with the windows cut out of it. windows: (outline, view[, corner])"""
        o=dup(s.cab,'roof');o.data.materials.clear();o.data.materials.append(mat(m));move(o,lambda p,n:n*thick);s.rskin=tree(o)
        for w in windows:
            poly,v=w[0],w[1];r=w[2] if len(w)>2 else .04;P=curved([V(p) for p in poly],r,4)
            if v.k=='x+':c=s.cutter(P,v,-1.4,1.4,'gloss')
            elif v.k=='z+':c=s.cutter(P,v,(w[3] if len(w)>3 else .5),2.4,'gloss')
            elif v.k=='y+':c=s.cutter(P,v,(w[3] if len(w)>3 else .1),3,'gloss')
            else:c=s.cutter(P,v,(w[3] if len(w)>3 else .3),3,'gloss')
            A=lambda:sum(p.area for p in o.data.polygons);b=A();cut(o,c)
            if A()<b*.45:print('note',s.id,'roof lost',round(1-A()/b,2),'of its paint to window',poly[0],flush=True)
        normals(o,s.rskin,(m,));s.roof=o;return o
    def done(s,light=.35):
        """fixes the reflections of the body once every opening is cut"""
        normals(s.shell,s.skin,(s.paintm,),soft=True)
    # ---- fittings
    def doors(s,lines,handle=None,flush=False,m='dark',w=.007):
        for l in lines:s.line(l,View('x+'),w,m)
        for h in handle or []:
            y,z=h
            if flush:s.panel([('s',y,z-.011),('s',y-.19,z-.008),('s',y-.19,z+.013),('s',y,z+.011)],View('x+'),'dark',.0018,.009)
            else:
                s.panel([('s',y+.01,z-.016),('s',y-.20,z-.013),('s',y-.20,z+.022),('s',y+.01,z+.02)],View('x+'),'dark',.0016,.014)
                for sg in(1,-1):
                    p=[s.skin.ray(V((sg*5,q,z+e)),V((-sg,0,0))) for q,e in((y,0),(y-.05,.002),(y-.14,.004),(y-.19,.003))];rod([a[0]+a[1]*k for a,k in zip(p,(.004,.024,.024,.004))],[.007,.010,.010,.007],'chrome' if handle_chrome(s) else 'paint',sides=6)
    def mirror(s,y,z,x=None,size=(.2,.125,.10),m='paint',arm='black',tilt=.12,out_=.07):
        for sg in(1,-1):
            h=(s.cskin.ray(V((sg*3,y,z-.03)),V((-sg,0,0))) if hasattr(s,'cskin') else None) or s.skin.ray(V((sg*3,y,z)),V((-sg,0,0)));bx=x if x is not None else abs(h[0].x)+out_;w,d,t=size;c=V((sg*(bx+w/2),y,z));rows=[]
            for k,(dy,q) in enumerate(((-d*.42,.86),(-d*.36,1),(0,1.0),(d*.32,.86),(d*.52,.52),(d*.58,.12))):
                r=[]
                for i in range(16):
                    a=i/16*2*pi;e=.62;u=math.copysign(abs(math.cos(a))**e,math.cos(a));v=math.copysign(abs(math.sin(a))**e,math.sin(a));r.append(c+V((u*w/2*q-sg*0,dy-abs(u*q)*0+(-sg*u)*0+(-.02*(u*sg+1)),v*t/2*q*(1-.12*u*sg))))
                rows.append(r)
            o=sweep(rows,m,True,True,'mirror');creased(o,50);g=[c+V((p.x-c.x,0,p.z-c.z))*.9+V((0,p.y-c.y-.0015,0)) for p in rows[0]];out(obj('glassm',g,[tuple(range(16))],'chrome',False))
            if h:rod([V((h[0].x-sg*.02,y+.01,z-.05)),V((c.x-sg*w*.42,y+.005,z-.035)),V((c.x-sg*w*.1,y,z-.02))],[.022,.017,.014],arm,sides=8)
            else:                                              # no cabin beside it: it stands on the wing
                g=s.skin.ray(V((c.x,y,3)),V((0,0,-1)));k=z
                while not g and k>.3:                          # it reaches out past the body: hold on to the side instead
                    k-=.02;g=s.skin.ray(V((sg*3,y+.06,k)),V((-sg,0,0)))
                if k<z:rod([g[0]-V((sg*.03,0,.02)),V(((g[0].x+c.x)/2,y+.03,(k+z)/2)),V((c.x-sg*w*.25,y,z-.02))],[.018,.014,.013],arm,sides=8)
                else:rod([g[0]-V((0,-.02,.02)),V((c.x,y+.012,(g[0].z+z-t/2)/2)),V((c.x,y,z-t*.3))],[.016,.011,.013],arm,sides=8)
    def plate(s,z,x=0,w=.36,h=.10,tilt=0):
        p=s.skin.ray(V((x,-FAR[0],z)),V((0,1,0)))[0]
        with part('one'):box(p+V((0,-.004,0)),(w+.02,.012,h+.016),'black',.003,(tilt,0,0),1);box(p+V((0,-.011,0)),(w,.008,h),'plate',.0,(tilt,0,0),1,name='plate')
        s.meta['plate']=[x,round(p.y-.015,4),z,w,h]
    def exhaust(s,pts,out_=.03,m='steel',single=False):
        s.meta['ex']=s.meta.get('ex',[])+[[p[0],p[1],p[2]] for p in pts]
        """pts: (x,z,r[,rz])"""
        for x,z,r,*q in pts:
            rz=q[0] if q else r
            for sg in((1,-1) if x else(1,)):
                h=s.skin.ray(V((sg*x,-FAR[0],z)),V((0,1,0)));y=(h[0].y if h else -s.hL)-out_;o=lathe([(-.16,r*.96),(0,r),(.006,r*.97),(.002,r*.86),(-.05,r*.83)],m,24,(0,0,0),(0,0,-pi/2),'pipe');o.scale=(1,1,rz/r);o.location=(sg*x,y,z);p=lathe([(-.05,r*.83),(-.05,0)],'well',20,(sg*x,y,z),(0,0,-pi/2),'pipe');p.scale=(1,1,rz/r)
    def badge(s,y,x=0,r=.032,m='chrome',v=None,z=None):
        h=s.skin.ray(V((x,y,3)),V((0,0,-1))) if z is None else s.skin.ray(V((x,FAR[0] if y>0 else -FAR[0],z)),V((0,-1 if y>0 else 1,0)));lathe([(-.004,r),(.003,r),(.005,r*.8),(.002,r*.72),(.002,0)],m,8,h[0],h[1].to_track_quat('X','Z').to_euler(),'badge')
    def floor(s,z=None,w=.8):
        """closes the car underneath"""
        z=z or s.gc+.045;h=s.hL;slab([(-s.W/2*w,h-.45),(s.W/2*w,h-.45),(s.W/2*w,-h+.4),(-s.W/2*w,-h+.4)],'z',z,z+.02,'well',0)
    def edge(s,z,v,a0,a1,n=24):
        """the outline of the car at one height, from angle a0 to a1"""
        r=[]
        for i in range(n+1):
            h=s.skin.ray(*v.ray((a0+(a1-a0)*i/n,z)))
            if h:r.append(h[0])
        return r
    # ---- extras the player can fit
    def aero(s,levels=(1,2,3),z=None):
        zz=z or s.gc+.045
        for n in levels:
            with part(f'aero{n}'):
                d=.03+.032*n;a=.95;P=s.edge(zz+.02,s.F,-a,a,30);c=V((0,s.F.c,0));rows=[]
                for i,p in enumerate(P):
                    t=abs(i/15-1);k=(1-t**6*.55);o=V((p.x,p.y-s.F.c,0)).normalized();q=V((p.x,p.y,0));rows.append([q-o*.10+V((0,0,zz-.004)),q+o*d*k+V((0,0,zz-.012)),q+o*d*k+V((0,0,zz-.028)),q-o*.10+V((0,0,zz-.03))])
                creased(sweep(rows,'carbon',True,name='split'))
                for sg in(1,-1):
                    rows=[];y0,y1=s.RY+s.gap(s.RR)+.02,s.FY-s.gap(s.RF)-.02
                    for i in range(13):
                        y=y0+(y1-y0)*i/12;h=s.skin.ray(V((sg*3,y,zz+.03)),V((-sg,0,0)));x=abs(h[0].x) if h else s.W/2*.92;o=(.015+.022*n)*(1-.55*(i/12)**3);rows.append([(sg*(x-.05),y,zz+.03),(sg*(x+o),y,zz-.002),(sg*(x+o),y,zz-.02),(sg*(x-.05),y,zz-.024)])
                    creased(sweep(rows,'carbon',True,name='skirt'))
                    if n>1:
                        y=y0+.02;slab([(y,zz),(y+.22,zz),(y+.02,zz+.06+.03*n),(y,zz+.06+.03*n)],'x',sg*(rows[0][1][0]*sg-.012),sg*(rows[0][1][0]*sg-.002),'carbon',0)
                h0=s.skin.ray(V((0,-FAR[0],zz+.05)),V((0,1,0)));yb=h0[0].y if h0 else -s.hL
                w=s.W*.33;k=3+n
                for i in range(k):
                    x=-w+2*w*i/(k-1);slab([(yb+.25,zz-.02),(yb-.02-.02*n,zz-.01),(yb-.03-.02*n,zz+.05+.02*n),(yb+.1,zz+.10)],'x',x-.006,x+.006,'carbon',0)
                if n>2:
                    for sg in(1,-1):
                        for zc,l in((s.gc+.17,.24),(s.gc+.27,.19)):
                            y1=s.FY+s.gap(s.RF)+.03;A=[s.skin.ray(V((sg*3,y1+l*t,zc-.05*t)),V((-sg,0,0))) for t in(0,.33,.66,1)];rows=[]
                            for t,h in zip((0,.33,.66,1),A):
                                if h:e=V((sg*.075*(1-t*.75),0,.02*(1-t)));rows.append([h[0]-V((sg*.01,0,0)),h[0]+e,h[0]+e-V((0,0,.008)),h[0]-V((sg*.01,0,.008))])
                            if len(rows)>1:creased(sweep(rows,'carbon',True,name='canard'))
    def wings(s,y,span,hatch=False,skin=None,curve_=.1,lip=(.035,.10),duck=(.09,.16),w=None,stand=None,mlip='gloss',yw=None,kinds=('lip','duck','wing','swan','race'),z=None):
        """every spoiler, standing on this car's own tail. y: the tail edge in the middle, span: half width there"""
        sk=skin or s.skin;top=lambda x,yy:(lambda h:h[0].z if h else (z or .9))(sk.ray(V((x,yy,3)),V((0,0,-1))));W=s.W/2
        def strip(h,l,m):
            rows=[]
            for i in range(25):
                u=-1+i/12;x=u*span;yy=y+curve_*abs(u)**2.4;k=1-abs(u)**8*.7;zz=top(x,yy+.03);zf=top(x,yy+l)
                rows.append([V((x,yy+l,zf-.004)),V((x,yy+l*.45,(zf*.45+zz*.55)+h*k*.36)),V((x,yy-.01,zz+h*k)),V((x,yy-.026,zz+h*k-.010)),V((x,yy-.012,zz+h*k*.25)),V((x,yy+.05,zz-.03))])
            creased(sweep(rows,m,True,name='lip'),40)
        if 'lip' in kinds:
            with part('wing_lip'):strip(lip[0],lip[1],mlip)
        if 'duck' in kinds:
            with part('wing_duck'):strip(duck[0],duck[1],'paint')
        def foil(sp,yc,zc,c,th,tilt,bowz=0,m='carbon'):
            pr=[(0,0),(.08,.5),(.3,.62),(.65,.35),(1,.05),(1,-.02),(.6,-.18),(.25,-.38),(.05,-.3)];rows=[]
            for i in range(13):x=-sp+2*sp*i/12;rows.append([V((x,yc-u*c,zc+v*th+u*c*tilt-bowz*(x/sp)**2)) for u,v in pr])
            creased(sweep(rows,m,True,name='foil'),50)
        zt=top(0,y+.1);yw=yw if yw is not None else y
        spec=dict(wing=(.24,.26,.88,.10),swan=(.32,.32,.93,.09),race=(.40,.38,.97,.11))
        for k in('wing','swan','race'):
            if k not in kinds:continue
            h,c,sp,tilt=spec[k];sp*=min(W,(w or W));zc=zt+h*(.72 if hatch else 1);yc=yw+c*.62
            with part('wing_'+k):
                foil(sp,yc,zc,c,.05,tilt,.03 if k=='swan' else 0)
                if k=='race':foil(sp,yc-c*.86,zc+.085,.17,.03,.28)
                for sg in(1,-1):
                    e={'wing':(.05,.06),'swan':(.05,.10),'race':(.14,.13)}[k];P=[(yc+.03,zc-e[0]*.6),(yc+.04,zc+e[1]*.3),(yc-c*.35,zc+e[1]),(yc-c-.03,zc+e[1]+.02),(yc-c-.03,zc-e[0]*.4),(yc-c*.6,zc-e[0])];slab(curved(P,.02,3),'x',sg*sp-.006,sg*sp+.006,'carbon' if k!='wing' else 'gloss',.002)
                    x=sg*(stand or sp*.5);yb=yc-c*.3;zb=top(x,yb)
                    if k=='wing':slab([(yb+.10,zb-.03),(yb+.02,zc+.012),(yb-.10,zc+.012),(yb-.06,zb-.03)],'x',x-.009,x+.009,'carbon',.003)
                    else:
                        f=yc+.05;zz=top(x,f+.10);Q=[(f+.16,zz-.03),(f+.10,(zz+zc)/2),(f+.055,zc+.05),(f-.02,zc+.085),(yc-c*.42,zc+.07),(yc-c*.42,zc+.028),(f-.05,zc+.045),(f-.005,zc+.01),(f+.02,(zz+zc)/2-.02),(f+.04,zz-.03)];slab(curved(Q,.02,2),'x',x-.009,x+.009,'carbon',.002)
        s.meta['tail']=[round(y,3),round(zt,3)]
    # ---- finishing: ambient shading, sizes, file
    def export(s,path):
        dg=bpy.context.evaluated_depsgraph_get();dg.update();res={};bv=[];bi=[];skip={'cut','inset','whole'}
        tris=[]
        for o in list(bpy.data.objects):
            if o.type!='MESH' or o.name.split('.')[0] in skip or o.get('part')=='preview':continue
            e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();M=o.matrix_world;N=M.to_3x3().inverted_safe().transposed();cn=me.corner_normals;p0=o.get('part','body');vs=[M@v.co for v in me.vertices]
            if M.determinant()<0:N=-N
            for t in me.loop_triangles:
                a=[vs[me.loops[l].vertex_index].copy() for l in t.loops];b=[(N@cn[l].vector).normalized() for l in t.loops]
                if (a[1]-a[0]).cross(a[2]-a[0]).length<1e-9:continue
                m=(me.materials[t.material_index].name if me.materials else 'dark').replace('#f','');tris.append((p0,m,a,b))
                if p0 in('body','one') and m!='cover':k=len(bv);bv+=a;bi.append((k,k+1,k+2))
            e.to_mesh_clear()
        k=len(bv);bv+=[V(q) for q in((-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0))];bi+=[(k,k+1,k+2),(k,k+2,k+3)];T=BVHTree.FromPolygons(bv,bi)
        import random;random.seed(4);H=[]
        for i in range(40):u=(i+.5)/40;a=i*2.39996;r=math.sqrt(u);H.append((r*math.cos(a),r*math.sin(a),math.sqrt(1-u)))
        cache={}
        def ao(p,n,key):
            if key in cache:return cache[key]
            t=n.orthogonal().normalized();b=n.cross(t);o=p+n*.004;c=0
            for x,y,z in H:
                h=T.ray_cast(o,t*x+b*y+n*z,.9)
                if h[0]:c+=1-min(1,h[3]/.9)**.6
            v=1-c/40;cache[key]=v;return v
        def clip(a,b):
            """only the right half is stored; the game mirrors it"""
            if all(p.x>=-1e-5 for p in a):return [(a,b)]
            if all(p.x<=1e-5 for p in a):return []
            P=[];Q=[]
            for i in range(3):
                j=(i+1)%3
                if a[i].x>=0:P.append(a[i]);Q.append(b[i])
                if (a[i].x>=0)!=(a[j].x>=0):t=a[i].x/(a[i].x-a[j].x);P.append(a[i].lerp(a[j],t));Q.append(b[i].lerp(b[j],t).normalized())
            return [([P[0],P[i],P[i+1]],[Q[0],Q[i],Q[i+1]]) for i in range(1,len(P)-1)]
        def seen(a,b):
            """can anybody outside the car ever see this triangle?"""
            c=(a[0]+a[1]+a[2])/3;n=(b[0]+b[1]+b[2]).normalized();t=n.orthogonal().normalized();u=n.cross(t)
            for q in(c,a[0].lerp(c,.12),a[1].lerp(c,.12),a[2].lerp(c,.12)):
                o=q+n*.0015
                for x,y,z in H[::2]:
                    if not T.ray_cast(o,t*x+u*y+n*z,7)[0]:return True
            return False
        count={}
        for p0,m,a,b in tris:
            for a2,b2 in(clip(a,b) if p0!='one' else [(a,b)]):
                if p0 in('body','one') and m!='cover' and not seen(a2,b2):continue
                d=res.setdefault(p0,{}).setdefault(m,dict(k={},p=[],n=[],a=[],i=[]))
                q=[]
                for p,n in zip(a2,b2):
                    key=(round(p.x*2000),round(p.y*2000),round(p.z*2000),round(n.x*30),round(n.y*30),round(n.z*30));i=d['k'].get(key)
                    if i is None:
                        i=d['k'][key]=len(d['a']);d['p']+=[round(p.x,4),round(p.z,4),round(-p.y,4)];d['n']+=[round(n.x,3),round(n.z,3),round(-n.y,3)];d['a'].append(round(ao(p,n,key),2) if m not in('led','bulb','tail','amber','sign','cover') else 1)
                    q.append(i)
                if len(set(q))==3:d['i']+=q;count[p0]=count.get(p0,0)+(1 if p0=='one' else 2)
        for P in res.values():
            for d in P.values():del d['k']
        # what the race needs to know: the line of the bonnet, where the windscreen is, the exhausts
        top=lambda sk,y:(lambda h:h[0].z if h else 0)(sk.ray(V((0,y,3)),V((0,0,-1))));N=28;ys=[-s.hL+.02+(s.L-.04)*i/N for i in range(N+1)];over=curve(s.over) if hasattr(s,'over') else None;s.meta['deck']=[[round((y+s.hL)/s.L,3),round(over(y) if over else top(s.skin,y),3)] for y in ys]
        if hasattr(s,'cskin'):
            y=s.hL-.2
            while y>-s.hL and top(s.cskin,y)<top(s.skin,y)+.01:y-=.02
            z=y
            while z>-s.hL and top(s.cskin,z)<s.H*.965:z-=.02
            s.meta['screen']=[round((z+s.hL)/s.L,3),round((y+s.hL)/s.L,3)]
        s.meta.update(L=s.L,W=s.W,H=s.H,FY=round(s.FY,4),RY=round(s.RY,4),RF=s.RF,RR=s.RR,tw=s.tw,lights=s.lights);json.dump(dict(meta=s.meta,parts=res),open(path,'w'),separators=(',',':'));print(s.id,'triangles',count,'seconds',round(time.time()-s.t0,1),flush=True)
    # ---- pictures to judge it by
    def preview(s,path,views='fbsnr',w=640,n=14,kit=None):
        import rims
        for sd in(() if s.meta.get('own') else (1,-1)):
            for y,r,k in((s.FY,s.RF,'f'),(s.RY,s.RR,'r')):
                with part('preview'):rims.wheel(s.meta.get('rim',2),r,s.tw,(sd*(s.wx[k]-s.tw/2),y,r),sd,s.meta.get('chunky',0))
        for o in bpy.data.objects:
            p=o.get('part','body')
            if p.startswith('wing_') and p!='wing_'+(kit or{}).get('wing',s.meta.get('wing','none')):o.hide_render=True
            if p.startswith('aero') and p!=f"aero{(kit or{}).get('aero',s.meta.get('aero',0))}":o.hide_render=True
        sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=n;sc.cycles.use_denoising=True;sc.view_settings.view_transform='Khronos PBR Neutral';sc.render.threads_mode='FIXED';sc.render.threads=4;sc.cycles.max_bounces=5;sc.render.use_persistent_data=True
        W=bpy.data.worlds.new('w');sc.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.62,.7,.8,1);W.node_tree.nodes['Background'].inputs[1].default_value=.6
        def soft(p,t,size,e,gl=True):
            l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size,l.size_y=size;l.energy=e;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=p;o.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler();o.visible_glossy=gl
        soft((0,0,5.2),(0,0,0),(3.2,7.5),230,False);soft((0,-1.5,4.2),(0,0,.4),(.5,6),50);soft((5,3.5,2.6),(0,.4,.5),(1.4,5),240);soft((-5.5,1,2.4),(0,0,.5),(1.2,6),200);soft((1,7,1.8),(0,0,.5),(5,.8),110);soft((0,-7,1.8),(0,0,.5),(5,.8),110)
        with part('preview'):g=obj('floor',[(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[(0,1,2,3)],None);fm=bpy.data.materials.new('fl');fm.use_nodes=True;fm.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.55,.6,.66,1);g.data.materials.append(fm)
        m=s.H*.42;k=s.L/4.6*float(os.environ.get('CARS_FAR',1))
        spots={'f':((4.5,6.3,1.75),(0,.05,m),62),'b':((-4.3,-6.2,1.95),(0,-.1,m),62),'s':((8.6,0,1.0),(0,0,m),62),'n':((0,9,1.0),(0,0,m),100),'r':((0,-9,1.15),(0,0,m),100),'c':((1.9,4.4,1.1),(s.W*.27,s.hL-.35,.55),62),'d':((-1.9,-4.4,1.3),(-s.W*.25,-s.hL+.3,.62),62),'t':((0.01,-.2,9),(0,0,0),52)}
        c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;fs=[]
        for v in views:
            e,l,f=spots[v];hh=int(w*(.52 if v!='t' else .5));sc.render.resolution_x,sc.render.resolution_y=w,hh;c.lens=f;co.location=V(l)+(V(e)-V(l))*(k if v not in'cd' else 1);co.rotation_euler=(V(l)-co.location).to_track_quat('-Z','Y').to_euler();sc.render.filepath=f'{path}_{v}.png';bpy.ops.render.render(write_still=True);fs.append(sc.render.filepath)
        from PIL import Image
        im=[Image.open(f).convert('RGB') for f in fs];cols=2 if len(im)>1 else 1;H=im[0].height;rows=(len(im)+cols-1)//cols;S=Image.new('RGB',(w*cols,H*rows))
        for i,x in enumerate(im):S.paste(x,((i%cols)*w,(i//cols)*H))
        S.save(path+'.png')
        for f in fs:os.remove(f)
        print('picture',path+'.png',round(time.time()-s.t0,1),flush=True)
def handle_chrome(s):return s.meta.get('bright')
def run(car):
    """called at the end of every car file: python cars/pip.py [views] [width] [samples]"""
    here=os.path.dirname(os.path.abspath(__file__));o=os.environ.get('CARS_OUT',os.path.join(here,'out'));os.makedirs(o,exist_ok=True);a=sys.argv[1:]
    if not a or a[0]!='pic':car.export(os.path.join(o,car.id+'.json'))
    if a:
        if a[0]=='pic':a=a[1:]
        car.preview(os.path.join(o,car.id),a[0] if a else 'fbsnr',int(a[1]) if len(a)>1 else 640,int(a[2]) if len(a)>2 else 14)
