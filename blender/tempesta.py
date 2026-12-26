import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from kit import *
reset()
paint=mat('paint','#ff9100',.3,.0,1);black=mat('black','#101216',.42);gloss=mat('gloss','#07090c',.08,0,1);glass=mat('glass','#0b1118',.04,.0,1);carbon=mat('carbon','#1a1c20',.35,0,.6);tyre=mat('tyre','#141518',.75);rim=mat('rim','#2b2e34',.25,.9);dark=mat('dark','#050607',.8);steel=mat('steel','#8e959e',.3,1);red=mat('caliper','#d8202a',.3,0,.6);white=mat('led','#eef6ff',.2,0,0,7);tail=mat('tail','#ff1c14',.2,0,0,5);amb=mat('amb','#ff8a1c',.3,0,0,1.5);bulb=mat('bulb','#f2f7ff',.05,0,1,5);chrome=mat('chrome','#dfe4ea',.08,1);bezel=mat('bezel','#15181d',.22,.6);well=mat('well','#08090b',.9)
FY,RY,RF,RR=1.36,-1.29,.35,.37
# y, bottom, sill half width, widest, shoulder half width, height of the widest, shoulder height, top at 60%, centre
def S(y,b,s,w,t,zw,zs,zh,zc,k=.62):return (y,[(0,b),(s*.8,b),(s,b+.05),(w,zw),(w*.988,zs-(zs-zw)*.28),(t,zs),(t*k,zh),(0,zc)])
body=loft('body',[
 S(2.31,.19,.54,.60,.52,.34,.475,.50,.505),
 S(2.23,.15,.80,.865,.74,.36,.545,.56,.565),
 S(2.00,.135,.90,.965,.84,.41,.67,.635,.625),
 S(1.70,.13,.93,.99,.865,.47,.785,.70,.665),
 S(1.36,.13,.94,1.005,.86,.51,.825,.735,.67),
 S(1.00,.13,.92,.99,.85,.50,.805,.745,.72),
 S(.62,.13,.90,.955,.84,.47,.745,.775,.79),
 S(.05,.13,.90,.945,.85,.46,.76,.80,.82),
 S(-.45,.13,.915,.965,.875,.50,.80,.83,.85),
 S(-.90,.13,.94,.995,.90,.55,.875,.86,.86),
 S(-1.29,.14,.96,1.01,.89,.58,.915,.865,.86),
 S(-1.72,.17,.95,1.00,.88,.60,.90,.85,.845),
 S(-2.08,.24,.90,.965,.86,.62,.875,.85,.845),
 S(-2.26,.33,.82,.90,.82,.64,.86,.85,.845)],paint,creases=((5,.8),(3,.42),(2,.7),(6,.25)),endcrease=.85,sub=3)
# the cabin: glass all round with a painted roof on top
def C(y,xb,zb,xt,zt,zc):return (y,[(0,zb-.1),(xb*.7,zb-.1),(xb,zb-.02),(xb*.97,zb+.02),(xt,zt),(xt*.6,zt+(zc-zt)*.75),(0,zc)])
cab=loft('cabin',[C(1.10,.52,.70,.50,.73,.735),C(.98,.74,.735,.68,.765,.78),C(.55,.80,.76,.665,.93,.965),C(.12,.815,.775,.60,1.08,1.125),C(-.22,.82,.79,.575,1.115,1.165),C(-.62,.81,.82,.55,1.085,1.135),C(-1.05,.74,.845,.50,1.0,1.035),C(-1.50,.60,.85,.42,.905,.925),C(-1.80,.44,.84,.33,.865,.87)],glass,creases=((4,.72),),endcrease=.4,sub=3)
tb,tc=tree(body),tree(cab);whole=copy(body,'whole')
# wheel arches
for y,r in((FY,RF),(RY,RR)):
    for s in(-1,1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r+.042,depth=.62,location=(s*.93,y,r),rotation=(0,pi/2,0));c=bpy.context.object;c.data.materials.append(well);cut(body,c)
src=obj('src',*(lambda m:([v.co[:] for v in m.vertices],[tuple(p.vertices) for p in m.polygons]))(body.data)) if 0 else None
# side intake behind the door
def poly(*p):return [Vector(q) for q in p]
side=poly((-.36,.335),(-.80,.30),(-.90,.44),(-.84,.755),(-.74,.775),(-.50,.60))
P=rnd(side,.05)
cutter=prism('cut',P,'x',.80,1.2,well,0);apply(cutter);cut(body,cutter);cutter=prism('cut',P,'x',-1.2,-.80,well,0);apply(cutter);cut(body,cutter)
LAMP=poly((.500,.462),(.655,.492),(.838,.552),(.872,.632),(.800,.622),(.640,.562))
DRL=[(.522,.474),(.650,.500),(.822,.560),(.850,.618)]
for sd in(1,-1):pocket(body,whole,rnd([Vector((p[0]*sd,p[1])) for p in LAMP],.014),'y',1.3,2.7,.060,bezel)
# front openings and the bonnet duct
for q in(poly((.34,.205),(.80,.215),(.86,.40),(.74,.415),(.44,.30)),):
    for s in(1,-1):cutter=prism('cut',rnd([Vector((p[0]*s,p[1])) for p in q],.028),'y',1.86,2.6,well,0);apply(cutter);cut(body,cutter)
cutter=prism('cut',rnd(poly((-.27,.205),(.27,.205),(.36,.285),(-.36,.285)),.02),'y',2.05,2.6,well,0);apply(cutter);cut(body,cutter)
for s in(1,-1):
    cutter=prism('cut',rnd([Vector((p[0]*s,p[1])) for p in poly((.13,1.40),(.42,1.52),(.50,1.72),(.43,1.70),(.36,1.60),(.13,1.50))],.02),'z',.45,1.0,well,0);apply(cutter);cut(body,cutter)
# the back: a dark panel with the lights in it
cutter=prism('cut',rnd(poly((-.76,.60),(.76,.60),(.845,.71),(.80,.80),(-.80,.80),(-.845,.71)),.03),'y',-2.6,-2.17,well,0);apply(cutter);cut(body,cutter)
cutter=prism('cut',rnd(poly((-.60,.22),(.60,.22),(.76,.52),(-.76,.52)),.03),'y',-2.6,-2.05,well,0);apply(cutter);cut(body,cutter)
for sd in(1,-1):
    cutter=prism('cut',rnd([Vector(q) for q in((-1.80,.30),(-1.97,.33),(-2.06,.62),(-1.99,.62),(-1.90,.46))],.015),'x',sd*.80,sd*1.2,well,0);apply(cutter);cut(body,cutter)
# clean reflections: take the direction of the surface from the shape before it was cut
normals(body,whole,{paint});bpy.data.objects.remove(whole)
# painted roof, pillars and shoulders: a thin shell over the cabin with the windows cut out of it
shell=copy(cab,'shell');shell.data.materials.clear();shell.data.materials.append(paint)
bm=bmesh.new();bm.from_mesh(shell.data);bm.normal_update()
for v in bm.verts:v.co+=v.normal*.011
bm.to_mesh(shell.data);bm.free();sw=copy(shell,'sw')
def win(poly,ax,a,b):c=prism('cut',poly,ax,a,b,gloss,0);apply(c);cut(shell,c)
win(rnd(poly((.60,.70),(.60,.835),(.17,1.035),(-.22,1.078),(-.50,1.035),(-.76,.90),(-.66,.72),(.2,.60)),.05),'x',-1.3,1.3)
win(rnd(poly((-.66,1.4),(.66,1.4),(.655,.75),(.515,.06),(.40,.095),(0,.115),(-.40,.095),(-.515,.06),(-.655,.75)),.05),'z',.4,1.6)
win(rnd(poly((-.36,-.72),(.36,-.72),(.27,-1.70),(-.27,-1.70)),.06),'z',.88,1.6)
normals(shell,sw,{paint});bpy.data.objects.remove(sw)
# engine cover louvres
for i in range(5):
    y=-.86-i*.165;w=.325-i*.014;h=cast(tc,(0,y),'z+');box('slat',(0,y,h[0].z+.016),(w*2,.085,.012),gloss,.005,(math.radians(-6-i*1.5),0,0))
# head lights: sunk into the front corners, lenses facing forward, behind clear glass that follows the body
for sd in(1,-1):
    P=rnd([Vector((p[0]*sd,p[1])) for p in LAMP],.014)
    decal('cover',tb,P,'y+',clear('cover'),-.001,.012);line('seal',tb,P,'y+',dark,.0028,True,False,.012)
    # three lenses in a row, each on its own step of the housing
    for x,z,r in((.600,.513,.021),(.680,.541,.023),(.762,.571,.025)):
        h=cast(tb,(x*sd,z),'y+');y=h[0].y-.036
        for prof,m in(([(-.05,r+.007),(.004,r+.007),(.006,r+.003),(0,r+.001)],chrome),([(0,r+.001),(.007,r*.86),(.012,r*.62)],gloss),([(.012,r*.62),(.016,r*.4),(.017,0)],bulb)):
            o=lathe('lens',prof,m,32);o.rotation_euler=(0,0,pi/2+sd*-.10);o.location=(x*sd,y,z)
    # the running light: one thin line along the lower edge that hooks up at the outside
    G=[cast(tb,(p[0]*sd,p[1]),'y+') for p in dense(rnd([Vector(q) for q in DRL],.02)[0:0] or [Vector(q) for q in DRL],.012,False)]
    tube('drl',[h[0]-Vector((0,.012,0))-h[1]*.004 for h in G if h],.0052,white)
# tail lights
for s in(1,-1):
    tube('tl',[(s*.80,-2.185,.70),(s*.74,-2.215,.745),(s*.40,-2.235,.745)],.012,tail);tube('tl',[(s*.80,-2.185,.70),(s*.74,-2.215,.655),(s*.46,-2.235,.655)],.009,tail)
tube('tl',[(-.40,-2.235,.745),(.40,-2.235,.745)],.006,tail)
# shut lines
kw=dict(m=dark,r=.0035)
line('door',tb,smoothpoly(poly((.70,.76),(.76,.58),(.70,.30),(.62,.235),(-.20,.235),(-.33,.33),(-.47,.60),(-.44,.80)),1,False),'x+',mirror=True,**kw)
line('hood',tb,smoothpoly(poly((-.70,1.02),(-.73,1.40),(-.66,1.80),(-.42,2.12),(.42,2.12),(.66,1.80),(.73,1.40),(.70,1.02)),2,False),'z+',**kw)
line('deck',tb,smoothpoly(poly((-.72,-1.05),(-.76,-1.5),(-.72,-2.05),(.72,-2.05),(.76,-1.5),(.72,-1.05)),2,False),'z+',**kw)
decal('handle',tb,poly((-.16,.655),(-.33,.665),(-.33,.683),(-.16,.673)),'x+',dark,.002,.02,0,True)
# splitter, skirts, diffuser
sp=[(-.60,2.40),(.60,2.40),(.90,2.24),(.96,1.76),(.80,1.74),(-.80,1.74),(-.96,1.76),(-.90,2.24)];prism('split',smoothpoly(poly(*sp),2),'z',.115,.135,carbon)
for s in(1,-1):
    prism('skirt',smoothpoly([Vector((p[0]*s,p[1])) for p in((.80,.94),(.985,.90),(1.0,.0),(1.02,-.84),(.80,-.86))],1),'z',.105,.130,carbon)
    prism('fin',[Vector(q) for q in((.96,.13),(.90,.24),(.70,.13))],'x',s*.975,s*.99,carbon,.003)
prism('floor2',[Vector(q) for q in((-.93,2.0),(.93,2.0),(.9,-2.0),(-.9,-2.0))],'z',.13,.17,dark,0)
for x in(-.54,-.32,-.11,.11,.32,.54):prism('dif',poly((-1.85,.14),(-2.28,.25),(-2.30,.42),(-1.9,.42)),'x',x-.008,x+.008,carbon,.003)
prism('dfl',poly((-.72,-1.7),(.72,-1.7),(.66,-2.30),(-.66,-2.30)),'z',.20,.215,carbon)
for s in(1,-1):
    for x in(.09,.21):
        o=lathe('pipe',[(-.09,.050),(.05,.054),(.052,.046),(-.08,.044)],steel,40);o.rotation_euler=(0,0,-pi/2);o.location=(s*x,-2.24,.545)
# lip on the tail
prism('lip',poly((-2.06,.865),(-2.30,.905),(-2.315,.89),(-2.24,.845),(-2.06,.83)),'x',-.80,.80,gloss,.004)
# mirrors
for s in(1,-1):
    o=loft('mir',[(.115,[(0,-.035),(.03,-.03),(.045,0),(.03,.03),(0,.035)]),(.06,[(0,-.055),(.06,-.05),(.085,0),(.06,.045),(0,.05)]),(-.03,[(0,-.055),(.065,-.05),(.09,0),(.065,.045),(0,.05)])],paint,endcrease=.8,sub=2);o.location=(s*.98,.60,.90);o.rotation_euler=(0,0,s*-.1);box('mg',(s*.98,.566,.90),(.145,.006,.078),steel,.002);tube('arm',[(s*.80,.60,.80),(s*.88,.60,.855),(s*.95,.60,.88)],.012,black)
# wheels
def wheel(x,y,r,w,s):
    g=[];t=.105;R=r-t
    g.append(lathe('tyre',[(-w/2+.02,R-.01),(-w/2,R+.03),(-w/2+.004,r-.03),(-w/2+.03,r-.004),(0,r),(w/2-.03,r-.004),(w/2-.004,r-.03),(w/2,R+.03),(w/2-.02,R-.01)],tyre,72))
    g.append(lathe('barrel',[(-w/2+.02,R),(w/2-.02,R),(w/2-.004,R+.008),(w/2-.010,R-.014),(w/2-.05,R-.026),(-w/2+.02,R-.03)],rim,72))
    g.append(lathe('disc',[(0,.06),(0,R-.065),(.022,R-.065),(.022,.06)],steel,48));g.append(lathe('hub',[(w/2-.055,0),(w/2-.050,.030),(w/2-.075,.055),(.02,.07)],rim,32))
    n=5
    for i in range(n):
        for d in(-.17,.17):
            a=i/n*2*pi+pi/2;p0,p1=(.05,a+d*1.3),(R-.012,a+d);q=lambda p,wd,xx:[(xx,math.cos(p[1])*p[0]-math.sin(p[1])*e,math.sin(p[1])*p[0]+math.cos(p[1])*e) for e in(-wd,wd)]
            A=q(p0,.017,w/2-.050);B=q(p1,.013,w/2-.012);C2=q(p0,.020,w/2-.085);D=q(p1,.016,w/2-.055);o=obj('spoke',A+B+C2+D,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],rim);fixn(o);b=o.modifiers.new('b','BEVEL');b.width=.004;b.segments=2;g.append(o)
    cl=lathe('cal',[(-.03,R-.115),(.055,R-.115),(.055,R-.036),(-.03,R-.036)],red,72);bm=bmesh.new();bm.from_mesh(cl.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if not(-.55<math.atan2(f.calc_center_median().z,f.calc_center_median().y*(1 if y>0 else -1)*-1)<.55)],context='FACES');bm.to_mesh(cl.data);bm.free();g.append(cl)
    for o in g:
        o.location=(x*s,y,r)
        if s<0:o.rotation_euler=(0,0,pi)
for y,r,w,x in((FY,RF,.25,.865),(RY,RR,.31,.850)):
    for s in(1,-1):wheel(x,y,r,w,s)
# number plate and a rain light
box('plate',(0,-2.255,.375),(.34,.012,.09),mat('plate','#f3f4f2',.4),.004);box('rain',(0,-2.25,.255),(.10,.02,.035),tail,.004)
# badge
h=cast(tb,(0,2.12),'z+');bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.035,depth=.008,location=h[0]+h[1]*.003);o=bpy.context.object;o.rotation_euler=h[1].to_track_quat('Z','Y').to_euler();o.data.materials.append(steel)
V={'lamp':((2.1,4.4,.95),(.62,1.9,.50)),'face':((0,8.6,.95),(0,0,.52)),'top':((-2.6,-4.6,3.2),(0,-.7,.8)),'nose':((2.2,4.6,1.5),(.25,1.4,.5)),'front':((4.6,6.4,1.55),(0,.05,.50)),'back':((-4.3,-6.2,1.9),(0,-.1,.52)),'side':((8.2,.05,1.0),(0,.05,.52))}
if __name__=='__main__':
    if sys.argv[1]=='export':export('tempesta.json');sys.exit()
    v=sys.argv[1];n=int(sys.argv[2]);w=int(sys.argv[3]);e,l=V[v];studio(e,l,(w,int(w*.56)),n,os.path.abspath(f't_{v}.png'),62);bpy.ops.render.render(write_still=True);print('tris',sum(len(o.data.loop_triangles) if o.type=='MESH' and (o.data.calc_loop_triangles() or 1) else 0 for o in bpy.data.objects))
