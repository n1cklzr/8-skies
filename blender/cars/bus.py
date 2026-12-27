import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));from big import *
c=heavy('bus',11.2,2.5,3.12,[(2.95,1),(-2.55,1)],.48,.30,paint='#c8372d',rim='#c9ced5',gc=.30)
def sec(y):
    e=ss(.55,0,c.hL-abs(y));t=3.04-.10*e;w=1-.02*e;b=.30+.05*e
    return [(x*w,z) for x,z in[(0,b),(.9,b),(1.18,b+.03),(1.235,b+.22),(1.25,1.25),(1.245,1.95),(1.22,2.50),(1.16,2.78),(.98,t-.055),(.52,t-.008),(0,t)]]
shell(c,sec,stations(c.hL),(.34,.10,.06,1.2),(.16,.02,.02,.9),{2:.5}.items(),.75)
wells(c,1.225)
x=View('x+');F,B=c.F,c.B
# the roof is white: cut the paint along a line and change what lies above it
def two_tone(z,m):
    me=c.shell.data;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,z),plane_no=(0,0,1));bm.to_mesh(me);bm.free()
    me.materials.append(mat(m));k=len(me.materials)-1;p0=[i for i,q in enumerate(me.materials) if q.name=='paint'][0]
    for p in me.polygons:
        if p.material_index==p0 and p.center.z>z:p.material_index=k
two_tone(2.70,'white')
# front: one tall pane that bends round the corners, the sign above it, lamps low in the corners
c.panel([(-1.17,1.08),(1.17,1.08),(1.185,1.30),(1.16,2.44),(-1.16,2.44),(-1.185,1.30)],F,'glass',.012,.10,both=False)
c.panel([(-1.10,2.50),(1.10,2.50),(1.02,2.86),(-1.02,2.86)],F,'gloss',.010,.06,both=False)
c.line([(0,1.10),(0,2.42)],F,.012,'dark',lift=.015,both=False)
c.panel([(-1.215,.36),(1.215,.36),(1.225,.64),(-1.225,.64)],F,'black',.010,.04,both=False)
c.hollow([(-.62,.96),(.62,.96),(.58,.74),(-.58,.74)],F,.035,'mesh','black',.03,False)
c.tube([(-.56,.85),(.56,.85)],F,.014,'chrome',.0,both=False)
c.lamp([(.74,.99),(1.17,1.02),(1.18,.74),(.74,.72)],F,.05,lens=[((.86,.855),.075,'proj'),((1.03,.86),.06,'proj')],strips=([(.77,.955),(.95,.965),(1.13,.985)],),r=.04)
c.light(.92,.50,.05,'disc',True,.0)
for sg in(1,-1):                                          # wipers
    h=[c.skin.ray(*F.ray(c.pt(q,F))) for q in((sg*.18,1.13),(sg*.40,1.22),(sg*.92,1.42))];rod([q[0]+q[1]*.03 for q in h],[.014,.010,.008],'black',sides=6)
words('8   HARBOUR',(0,c.skin.ray(V((0,9,2.68)),V((0,-1,0)))[0].y+.016,2.68),.27,'sign','F',.003,.95)
# sides: a dark band of windows with thin joints, somebody sits behind some of them
c.panel([(4.72,1.40),(-4.95,1.40),(-5.02,1.55),(-4.98,2.40),(-4.85,2.52),(4.62,2.52),(4.78,1.75)],x,'lit',.004,.08)
for y in(3.45,2.25,1.05,-.15,-1.35,-2.55,-3.75):c.line([(y,1.42),(y,2.50)],x,.045,'black',lift=.008)
for i,y in enumerate((2.75,1.75,.42,-.70,-1.95,-3.05,-4.25)):
    if i in(2,5):continue
    c.panel([(y+math.cos(a/12*2*pi)*.10,1.93+math.sin(a/12*2*pi)*.125) for a in range(12)],x,'dark',.007,0,.0);c.panel([(y-.21,1.42),(y+.21,1.42),(y+.20,1.68),(y+.12,1.77),(y-.12,1.77),(y-.20,1.68)],x,'dark',.007,.03)
c.panel([(4.95,1.16),(-5.12,1.16),(-5.12,1.28),(4.95,1.28)],x,'white',.004,.03)
c.panel([(2.30,.98),(-1.92,.98),(-1.92,1.06),(2.30,1.06)],x,'white',.004,.02)
c.cladding(.07,'black',.014,.09)
for y in(2.05,1.2,.35,-.5,-1.35):c.line([(y,.46),(y,.93)],x,.008,'dark')
c.line([(2.25,.93),(-1.85,.93)],x,.008,'dark');c.line([(-3.2,.95),(-5.1,.95)],x,.008,'dark')
# doors on the right: glass from top to bottom
with part('one'):
    for a,b in((4.86,3.62),(.92,-.42)):
        m=(a+b)/2;c.panel([(a,.40),(b,.40),(b,2.58),(a,2.58)],x,'black',.012,.05,.02,False)
        for p,q in((a-.06,m+.03),(m-.03,b+.06)):c.panel([(p,.56),(q,.56),(q,2.50),(p,2.50)],x,'lit',.018,.05,0,False)
        for s_ in(.07,-.07):h=c.skin.ray(V((5,m+s_,1.4)),V((-1,0,0)));rod([h[0]+V((.035,0,-.35)),h[0]+V((.035,0,.35))],.012,'chrome',sides=6)
# back: a high window, the engine behind slats, round lamps one above the other
c.panel([(-.88,1.72),(.88,1.72),(.90,2.36),(.80,2.44),(-.80,2.44),(-.90,2.36)],B,'lit',.004,.06,both=False)
c.panel([(-.42,2.52),(.42,2.52),(.40,2.76),(-.40,2.76)],B,'gloss',.004,.03,both=False);words('8',(0,c.skin.ray(V((0,-9,2.64)),V((0,1,0)))[0].y-.010,2.64),.24,'sign','B',.003)
c.hollow([(-.80,1.55),(.80,1.55),(.80,.98),(-.80,.98)],B,.05,'well','black',.05,False)
for i in range(7):
    z=1.045+i*.074;h=[c.skin.ray(*B.ray(c.pt((q,z),B)))[0] for q in(-.77,-.4,0,.4,.77)];rod([p+V((0,.012,0)) for p in h],.017,'black',sides=6)
c.panel([(-1.18,.36),(1.18,.36),(1.20,.70),(-1.20,.70)],B,'black',.012,.04,both=False)
c.plate(.80,w=.50,h=.12)
for z,m in((1.62,'tail'),(1.44,'amber'),(1.26,'tail'),(1.08,'white')):
    for sg in(1,-1):
        h=c.skin.ray(V((sg*1.02,-9,z)),V((0,1,0)));lathe([(-.03,.082),(.010,.082),(.014,.070)],'black',22,h[0],(0,0,-pi/2));lathe([(-.03,.070),(.012,.070),(.022,.050),(.026,0)],m,22,h[0],(0,0,-pi/2))
c.lights+=[dict(back=True,x=1.02,y=-5.55,z=1.62)]
c.done()
# roof: cooling units, a hatch, the seams of the panels
for y,l,h in((1.75,2.3,.24),(-2.7,2.7,.26)):
    slab(curved([(-.86,3.0),(-.84,3.0+h*.75),(-.70,3.0+h),(.70,3.0+h),(.84,3.0+h*.75),(.86,3.0)],.05),'y',y-l/2,y+l/2,'white',.04,'pod',2)
    for i in range(5):box((0,y+l*.5-.35-i*.12,3.0+h+.002),(1.0,.06,.012),'dark',.0)
    for e in(-.35,.35):lathe([(0,.26),(.02,.26),(.03,.22),(.02,.05)],'black',22,(e,y-l*.18,3.0+h-.005),(0,-pi/2,0))
box((0,-.35,3.06),(.72,.72,.07),'black',.02)
ears(c,(1.02,5.18,2.74),.34,.34)
wheels(c,1.225)
c.floor(.36,.80);c.meta['aero']=0;run(c)
