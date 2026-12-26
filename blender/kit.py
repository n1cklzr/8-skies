import bpy,bmesh,math,sys
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
pi=math.pi
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
MATS={}
def mat(name,col,rough=.4,metal=0,coat=0,emit=0,alpha=1,spec=.5):
    if name in MATS:return MATS[name]
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');h=col.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)];c=[(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c]
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.03
    if emit:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=emit
    if alpha<1:b.inputs['Alpha'].default_value=alpha
    MATS[name]=m;return m
def obj(name,verts,faces,m=None,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in verts],[],faces);me.validate();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    if m:me.materials.append(m)
    if smooth:me.shade_smooth()
    return o
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get();dg.update();e=o.evaluated_get(dg);me=bpy.data.meshes.new_from_object(e,preserve_all_data_layers=True,depsgraph=dg);o.modifiers.clear();old=o.data;o.data=me;bpy.data.meshes.remove(old);return o
def fixn(o):
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free()
def loft(name,stations,m,creases=(),endcrease=.6,sub=3,cap=True):
    """stations: list of (y,[(x,z)...]) half sections from bottom centre to top centre, all with the same number of points"""
    n=len(stations[0][1]);V=[];ring=2*n-2
    for y,sec in stations:
        assert len(sec)==n
        ys=y if callable(y) else (lambda i,y=y:y)
        row=[(p[0],p[2] if len(p)>2 else ys(i),p[1]) for i,p in enumerate(sec)]
        V+=row+[(-row[i][0],row[i][1],row[i][2]) for i in range(n-2,0,-1)]
    F=[]
    for s in range(len(stations)-1):
        for i in range(ring):a=s*ring+i;b=s*ring+(i+1)%ring;F.append((a,b,b+ring,a+ring))
    if cap:
        for s,rev in((0,0),(len(stations)-1,1)):
            r=[s*ring+i for i in range(ring)]
            for i in range(n-1):
                a,b=i,i+1;c,d=(ring-b)%ring,(ring-a)%ring
                q=[r[a],r[b],r[c],r[d]];q=[x for k,x in enumerate(q) if x not in q[:k]]
                if len(q)>2:F.append(tuple(q))
    o=obj(name,V,F,m);fixn(o);me=o.data;at=me.attributes.new('crease_edge','FLOAT','EDGE')
    for e in me.edges:
        a,b=e.vertices;sa,sb=a//ring,b//ring;ia,ib=a%ring,b%ring;k=0
        if sa!=sb:
            q=min(ia,ring-ia) if ia else 0
            for c,w in creases:
                if q==c:k=w
        elif sa in(0,len(stations)-1):k=endcrease
        at.data[e.index].value=k
    if sub:
        s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub;apply(o)
    o.data.shade_smooth();return o
def tree(o):
    bm=bmesh.new();bm.from_mesh(o.data);t=BVHTree.FromBMesh(bm);return t
def dense(poly,step,closed=True):
    out=[]
    for i in range(len(poly) if closed else len(poly)-1):
        a=Vector(poly[i]);b=Vector(poly[(i+1)%len(poly)]);n=max(1,int((b-a).length/step));out+=[a.lerp(b,k/n) for k in range(n)]
    if not closed:out.append(Vector(poly[-1]))
    return out
def smoothpoly(p,it=2,closed=True):
    p=[Vector(q) for q in p]
    for _ in range(it):
        o=[];n=len(p)
        for i in range(n if closed else n-1):a,b=p[i],p[(i+1)%n];o+=[a.lerp(b,.25),a.lerp(b,.75)]
        p=o if closed else [p[0]]+o+[p[-1]]
    return p
def rnd(p,r=.03,n=4):
    """rounds the corners of an outline by a small radius, so that its sides stay straight"""
    p=[Vector(q) for q in p];o=[];N=len(p)
    for i in range(N):
        a,b,c=p[i-1],p[i],p[(i+1)%N];d=min(r,(a-b).length*.45,(c-b).length*.45);u=b+(a-b).normalized()*d;w=b+(c-b).normalized()*d
        for k in range(n+1):t=k/n;o.append(u.lerp(b,t).lerp(b.lerp(w,t),t))
    return o
def cast(t,p,axis,far=4):
    """p: 2d point; axis: 'x+','x-','y+','y-','z+' the side it is seen from"""
    s=1 if axis[1]=='+' else -1
    o,d={'x':(Vector((s*far,p[0],p[1])),Vector((-s,0,0))),'y':(Vector((p[0],s*far,p[1])),Vector((0,-s,0))),'z':(Vector((p[0],p[1],s*far)),Vector((0,0,-s)))}[axis[0]]
    h=t.ray_cast(o,d);return h if h[0] else None
def decal(name,t,poly,axis,m,lift=.004,step=.03,thick=0,mirror=False):
    b=dense(poly,step);xs=[p[0] for p in b];ys=[p[1] for p in b];pts=list(b);edges=[(i,(i+1)%len(b)) for i in range(len(b))]
    x=min(xs)+step/2
    from mathutils.geometry import intersect_point_line
    def inside(q):
        c=False
        for i in range(len(b)):
            a,d=b[i],b[i-1]
            if (a[1]>q[1])!=(d[1]>q[1]) and q[0]<(d[0]-a[0])*(q[1]-a[1])/(d[1]-a[1])+a[0]:c=not c
        return c
    while x<max(xs):
        y=min(ys)+step/2
        while y<max(ys):
            q=Vector((x,y))
            if inside(q) and min((q-e).length for e in b)>step*.45:pts.append(q)
            y+=step
        x+=step
    v,e,f,*_=delaunay_2d_cdt([Vector((p[0],p[1])) for p in pts],edges,[],1,1e-6)
    V=[];miss=set()
    for i,p in enumerate(v):
        h=cast(t,p,axis)
        if not h:miss.add(i);V.append((0,0,0));continue
        V.append(h[0]+h[1]*lift)
    f=[q for q in f if not any(i in miss for i in q)]
    used=sorted({i for q in f for i in q});ix={u:k for k,u in enumerate(used)};V=[V[u] for u in used];f=[tuple(ix[i] for i in q) for q in f]
    outs=[]
    for sx in((1,-1) if mirror else (1,)):
        o=obj(name,[(p[0]*sx,p[1],p[2]) for p in V],f if sx==1 else [q[::-1] for q in f],m);fix_out(o,t)
        if thick:s=o.modifiers.new('t','SOLIDIFY');s.thickness=thick;s.offset=-1;b2=o.modifiers.new('b','BEVEL');b2.width=min(.004,thick*.4);b2.segments=2;b2.limit_method='ANGLE'
        outs.append(o)
    return outs
def fix_out(o,t):
    me=o.data
    if not me.polygons:return
    p=me.polygons[len(me.polygons)//2];h=t.find_nearest(p.center)
    if h[0] and h[1].dot(p.normal)<0:me.flip_normals()
    me.shade_smooth()
def line(name,t,poly,axis,m,r=.0035,closed=False,mirror=False,step=.02,sink=0):
    pts=[]
    for p in dense(poly,step,closed):
        h=cast(t,p,axis)
        if h:pts.append(h[0]+h[1]*sink)
    for sx in((1,-1) if mirror else (1,)):tube(name,[(p[0]*sx,p[1],p[2]) for p in pts],r,m,closed)
def tube(name,pts,r,m,closed=False,res=3):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for i,p in enumerate(pts):s.points[i].co=(*p,1)
    s.use_cyclic_u=closed;o=bpy.data.objects.new(name,c);bpy.context.scene.collection.objects.link(o);c.materials.append(m);return o
def lathe(name,prof,m,seg=64,axis='x'):
    """prof: (across, radius) turned around the x axis"""
    V=[];F=[];n=len(prof)
    for s in range(seg):
        a=s/seg*2*pi
        for x,r in prof:V.append((x,math.cos(a)*r,math.sin(a)*r))
    for s in range(seg):
        for i in range(n-1):a=s*n+i;b=((s+1)%seg)*n+i;F.append((a,a+1,b+1,b))
    o=obj(name,V,F,m);fixn(o);return o
def box(name,c,s,m,bev=.01,rot=None):
    x,y,z=[q/2 for q in s];V=[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)];F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];o=obj(name,V,F,m);fixn(o);o.location=c
    if rot:o.rotation_euler=rot
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3
    return o
def prism(name,poly,axis,a,b,m,bev=.006):
    """a flat outline pulled from a to b along an axis"""
    n=len(poly);mk={'x':lambda p,t:(t,p[0],p[1]),'y':lambda p,t:(p[0],t,p[1]),'z':lambda p,t:(p[0],p[1],t)}[axis];V=[mk(p,a) for p in poly]+[mk(p,b) for p in poly];F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    o=obj(name,V,F,m,False);fixn(o)
    if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3;q.limit_method='ANGLE'
    o.data.shade_smooth();q=o.modifiers.new('w','WEIGHTED_NORMAL');return o
def normals(o,src,keep):
    """clean reflections after cutting: painted faces take the direction of the uncut surface"""
    me=o.data;s=src.data;bm=bmesh.new();bm.from_mesh(s);bmesh.ops.triangulate(bm,faces=bm.faces);bm.verts.ensure_lookup_table();bm.faces.ensure_lookup_table();bm.normal_update();t=BVHTree.FromBMesh(bm);out=[None]*len(me.loops)
    from mathutils.interpolate import poly_3d_calc
    for p in me.polygons:
        k=me.materials[p.material_index] in keep
        for li in p.loop_indices:
            n=p.normal
            if k:
                c=me.vertices[me.loops[li].vertex_index].co;h=t.find_nearest(c.lerp(p.center,.02))
                f=bm.faces[h[2]];w=poly_3d_calc([v.co for v in f.verts],h[0]);m=sum((v.normal*q for v,q in zip(f.verts,w)),Vector());n=m.normalized() if m.length and h[3]<.03 else n
            out[li]=n[:]
    me.shade_smooth();me.normals_split_custom_set(out);bm.free()
def copy(o,name='copy'):
    c=bpy.data.objects.new(name,o.data.copy());bpy.context.scene.collection.objects.link(c);c.matrix_world=o.matrix_world;return c
def cut(o,cutter):
    b=o.modifiers.new('c','BOOLEAN');b.object=cutter;b.operation='DIFFERENCE';b.solver='EXACT';b.material_mode='TRANSFER';apply(o);bpy.data.objects.remove(cutter)
def clear(name):
    if name in MATS:return MATS[name]
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');x=t.nodes.new('ShaderNodeMixShader');a=t.nodes.new('ShaderNodeBsdfTransparent');g=t.nodes.new('ShaderNodeBsdfGlossy');f=t.nodes.new('ShaderNodeFresnel');g.inputs['Roughness'].default_value=.02;f.inputs['IOR'].default_value=1.45;a.inputs[0].default_value=(.93,.95,.97,1)
    t.links.new(f.outputs[0],x.inputs[0]);t.links.new(a.outputs[0],x.inputs[1]);t.links.new(g.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0]);MATS[name]=m;return m
def inset(o,d):
    """the same shape, d metres smaller all round"""
    c=copy(o,'inset');bm=bmesh.new();bm.from_mesh(c.data);bm.normal_update();n={v:v.normal.copy() for v in bm.verts}
    for v in bm.verts:v.co-=n[v]*d
    bm.to_mesh(c.data);bm.free();return c
def pocket(o,skin,poly,axis,a,b,depth,m):
    """presses an outline into the body: the floor of the pocket follows the surface"""
    c=prism('cut',poly,axis,a,b,m,0);apply(c);i=inset(skin,depth);i.data.materials.clear();i.data.materials.append(m);cut(c,i);cut(o,c)
def studio(eye,look,res=(1000,560),samples=48,out='x.png',lens=50,sky='#dfe6ee',ground='#c9d0d8'):
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.render.resolution_x,sc.render.resolution_y=res;sc.view_settings.view_transform='Khronos PBR Neutral';sc.render.threads_mode='FIXED';sc.render.threads=4;sc.cycles.max_bounces=6
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.7,.8,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
    def soft(p,t,size,e,col=(1,1,1)):
        l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size,l.size_y=size;l.energy=e;l.color=col;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();return o
    soft((0,0,5.2),(0,0,0),(3.2,7.5),230).visible_glossy=False;soft((0,-1.5,4.2),(0,0,.4),(.5,6),50);soft((5,3.5,2.6),(0,.4,.5),(1.4,5),260,(1,.96,.9));soft((-5.5,1,2.4),(0,0,.5),(1.2,6),200,(.85,.92,1));soft((1,7,1.6),(0,0,.5),(5,.8),120)
    g=obj('floor',[(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[(0,1,2,3)],mat('floor',ground,.35))
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);sc.camera=o;o.location=eye;o.rotation_euler=(Vector(look)-Vector(eye)).to_track_quat('-Z','Y').to_euler();sc.render.filepath=out;return o

def export(path,wheels=()):
    """all shapes by material, in the game's directions: x right, y up, z backwards"""
    import json
    dg=bpy.context.evaluated_depsgraph_get();dg.update();out={};n=0
    for o in bpy.data.objects:
        if o.type not in('MESH','CURVE') or o.name.startswith('floor.'):continue
        e=o.evaluated_get(dg);me=e.to_mesh()
        if not me or not me.polygons:continue
        me.calc_loop_triangles();M=o.matrix_world;N=M.to_3x3().inverted().transposed();cn=me.corner_normals;flip=M.determinant()<0
        for t in me.loop_triangles:
            m=me.materials[t.material_index].name if me.materials else 'dark';b=out.setdefault(m,({},[],[],[]))
            for l in t.loops:
                p=M@me.vertices[me.loops[l].vertex_index].co;q=(N@cn[l].vector).normalized();k=(round(p.x,4),round(p.z,4),round(-p.y,4),round(q.x,2),round(q.z,2),round(-q.y,2));i=b[0].get(k)
                if i is None:i=b[0][k]=len(b[0]);b[1].extend(k[:3]);b[2].extend(k[3:])
                b[3].append(i)
            n+=1
        e.to_mesh_clear()
    json.dump({m:{'p':b[1],'n':b[2],'i':b[3]} for m,b in out.items()},open(path,'w'),separators=(',',':'));print('exported',n,'triangles',{m:len(b[3])//3 for m,b in out.items()})
