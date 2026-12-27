"""What the bus, the truck and the van share: they are only traffic, so their wheels are part of the model."""
from workshop import *
import workshop
def heavy(id,L,W,H,axles,R,tw,**k):
    """axles: (y, how many tyres side by side). The first is the front axle, the last one the rear axle"""
    workshop.FAR[0]=L/2+3;c=Car(id,L,W,H,axles[0][0]-axles[-1][0],L/2-axles[0][0],R,tw,**k);c.meta.update(own=1,wing='none',bright=1);c.gap=lambda r:r*1.10+.03;c.axles=axles;return c
def shell(c,sec,ys,nose,tail,crease=(),end=.7,m='paint',sub=2):
    """sec(y): half a section from the bottom middle to the top middle. nose, tail: (corners sweep back, lean from which height, roundness, over which length)"""
    h=c.hL;o=loft([[(x,y,z) for x,z in sec(y)] for y in ys],m,crease,end,sub,'shell');zf=c.H*.45
    def bend(p,_):
        f=lim((p.y-h+nose[3])/nose[3])**2;b=lim((-p.y-h+tail[3])/tail[3])**2;k=min(1.1,abs(p.x)/(c.W/2))**2.8
        return (0,-f*(nose[0]*k+nose[1]*max(0,p.z-1.0)+nose[2]*((p.z-zf)/zf)**2)+b*(tail[0]*k+tail[1]*max(0,p.z-1.0)+tail[2]*((p.z-zf)/zf)**2),0)
    move(o,bend);c.shell=o;c.whole=dup(o,'whole');c.skin=tree(c.whole);kill(c.whole);c.paintm=m;return o
def stations(h,step=.3,ends=(.035,.12,.28,.5)):
    a=[-h]+[-h+e for e in ends];b=[h-e for e in ends[::-1]]+[h];n=max(3,round((b[0]-a[-1])/step));return a+[a[-1]+(b[0]-a[-1])*i/n for i in range(1,n)]+b
def wells(c,x,depth=.42):
    """holes for the wheels, straight through the side"""
    c.meta['wx']={}
    for i,(y,n) in enumerate(c.axles):
        g=c.gap(c.RR)
        for sg in(1,-1):cut(c.shell,lathe([(0,0),(0,g),(1.2,g),(1.2,0)],'well',48,(sg*(x-depth*n),y,c.RR),(0,0,0 if sg>0 else pi),'cut'))
        c.meta['wx']['f' if not i else 'r']=x
def wheels(c,x,m='rim'):
    """steel wheels with ten nuts; the front ones bulge, the rear ones are deep dishes"""
    for i,(y,n) in enumerate(c.axles):
        R=c.RR;t=c.tw
        for sg in(1,-1):
            for k in range(n):
                X=sg*(x-t/2-k*(t+.03));e=(0,0,0 if sg>0 else pi);lathe([(-t*.44,R*.60),(-t*.5,R*.68),(-t*.5,R*.9),(-t*.42,R*.985),(-t*.14,R),(-t*.12,R*.965),(-t*.08,R*.965),(-t*.06,R),(t*.06,R),(t*.08,R*.965),(t*.12,R*.965),(t*.14,R),(t*.42,R*.985),(t*.5,R*.9),(t*.5,R*.68),(t*.44,R*.60)],'tyre',34,(X,y,R),e,'tyre')
            X=sg*(x-t/2);f=t*.5
            if n==1:lathe([(f*.2,R*.60),(f*.92,R*.61),(f*.94,R*.565),(f*.55,R*.53),(f*.62,R*.42),(f*.95,R*.36),(f*1.02,R*.24),(f*1.02,R*.2)],m,30,(X,y,R),e,'dish')
            else:lathe([(f*.2,R*.60),(f*.92,R*.61),(f*.94,R*.565),(f*.1,R*.53),(-f*.35,R*.46),(-f*.4,R*.30),(f*.5,R*.25),(f*.62,R*.2)],m,30,(X,y,R),e,'dish')
            q=f*(1.02 if n==1 else .62);lathe([(q-.02,R*.2),(q+.03,R*.19),(q+.045,R*.14),(q+.05,0)],'steel',18,(X,y,R),e,'cap')
            for j in range(10):
                a=j/10*2*pi;r=R*(.31 if n==1 else .385);u=f*(.98 if n==1 else -.37);lathe([(u-.01,.020),(u+.022,.020),(u+.03,.012),(u+.03,0)],'nut',6,(X,y+math.cos(a)*r,R+math.sin(a)*r),e,'nut')
def words(t,at,size,m,face='F',ext=.004,wide=1.0,name='text'):
    """letters that stand on a flat face. face: F front, B back, R right side, L left side, U on top"""
    cu=bpy.data.curves.new(name,'FONT');cu.body=t;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=ext;cu.resolution_u=2;o=bpy.data.objects.new(name,cu);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
    rot={'F':(pi/2,0,pi),'B':(pi/2,0,0),'R':(pi/2,0,pi/2),'L':(pi/2,0,-pi/2),'U':(0,0,0)}[face];M=Matrix.Translation(V(at))@__import__('mathutils').Euler(rot).to_matrix().to_4x4()@Matrix.Diagonal((wide,1,1,1))
    me.transform(M);me.materials.clear();q=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(q);me.materials.append(mat(m))
    for p in me.polygons:p.material_index=0
    q['part']=workshop.PART[-1];return q
def ears(c,at,reach,drop,size=(.20,.10,.42)):
    """the big mirrors of a bus or truck hang from arms"""
    x,y,z=at
    for sg in(1,-1):
        P=[V((sg*x,y,z)),V((sg*(x+reach*.55),y+.10,z+.02)),V((sg*(x+reach),y+.14,z-.06)),V((sg*(x+reach),y+.14,z-drop))];rod(curved(P,.10,5,False),.022,'black',sides=8)
        w,d,h=size;q=(sg*(x+reach),y+.14,z-drop-h/2+.03);box(q,(w,d,h),'black',.035,(0,0,sg*-.12),3);box((q[0],q[1]-d/2-.002,q[2]+.05),(w*.80,.006,h*.60),'chrome',.004,(0,0,sg*-.12),1);box((q[0],q[1]-d/2-.002,q[2]-h*.34),(w*.80,.006,h*.18),'chrome',.004,(0,0,sg*-.12),1)
