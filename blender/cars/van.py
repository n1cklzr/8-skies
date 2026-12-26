import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));from workshop import *
c=Car('van',4.5,1.90,2.32,2.65,.88,.35,.23,paint='#7fd6cf',rim='#fff1dc',gc=.17);c.meta.update(rim=5,wing='none',bright=1,side=.56)
c.body(top=[(-2.25,1.10),(-1.0,1.12),(1.6,1.12),(2.05,1.09),(2.25,1.04)],sh=[(-2.25,1.06),(-1.0,1.08),(1.6,1.08),(2.05,1.05),(2.25,1.0)],hw=[(-2.25,.90),(-1.6,.94),(1.6,.94),(2.25,.88)],bot=[(-2.25,.30),(-1.7,.20),(1.7,.20),(2.25,.28)],mid=.52,inn=.975,sill=.95,low=.99,crease={6:.6,5:.4,2:.6},crown=.75,end=.62,nose=(.13,.03,.05,1.0),tail=(.08,.0,.03,.8),flare=(.012,.012))
c.arches()
c.cabin([(-2.12,1.07),(-2.10,1.7),(-2.02,2.14),(-1.80,2.25),(-.9,2.31),(.6,2.31),(1.35,2.25),(1.66,2.05),(1.92,1.55),(2.10,1.06)],[(-2.12,.86),(-1.7,.905),(1.5,.905),(2.10,.83)],gt=.93,drop=.055,bow=(.10,.05),crease=.45,side=.995)
x=View('x+');Y=View('y+');y_=View('y-');F,B=c.F,c.B
c.hood([([(-.045,1.18),(-.76,1.18),(-.70,1.92),(-.045,1.97)],Y,.06,.4),([(.045,1.18),(.76,1.18),(.70,1.92),(.045,1.97)],Y,.06,.4),([(1.56,1.20),(1.42,1.86),(.95,1.90),(.95,1.20)],x,.05),([(.48,1.30),(.48,2.02),(-1.12,2.02),(-1.12,1.30)],x,.05),([(-.55,1.93),(.55,1.93),(.58,1.36),(-.58,1.36)],y_,.07,1.9)],m='cream')
# a chrome belt between the two colours, and a happy face: round lamps, a badge like a scoop, a smile
E1=c.edge(1.0,F,-1.25,1.25,30);rod([p+V((0,.004,0)) for p in E1],.017,'chrome',sides=8);c.line([(1.72,1.0),(1.2,1.03),(0,1.04),(-1.2,1.035),(-2.0,1.02)],x,.017,'chrome',lift=.005)
rod([p-V((0,.004,0)) for p in c.edge(1.02,B,-1.25,1.25,30)],.017,'chrome',sides=8)
c.light(.60,.735,.135,'ring',True,-.022);c.lights+=[dict(back=False,x=.60,y=2.2,z=.735)]
for q in(-1,1):
    h=c.skin.ray(V((q*.60,5,.50)),V((0,-1,0)));lathe([(-.02,.055),(.010,.055),(.016,.045),(.018,.03),(.02,0)],'amber',20,h[0],(0,0,pi/2))
h=c.skin.ray(V((0,5,.76)),V((0,-1,0)));e=h[1].to_track_quat('X','Z').to_euler();lathe([(-.02,.135),(.012,.135),(.018,.122),(.012,.112)],'chrome',32,h[0],e);lathe([(-.02,.113),(.010,.113),(.022,.07),(.026,0)],'candy',32,h[0],e)
c.tube([(-.34,.60),(-.27,.545),(-.15,.51),(0,.498),(.15,.51),(.27,.545),(.34,.60)],Y,.016,'chrome',.0,both=False,rr=.03,sides=8)
c.hollow([(-.40,.43),(.40,.43),(.36,.375),(-.36,.375)],Y,.03,'mesh','black',.02,False)
slab(curved([(-.90,1.95),(-.88,2.18),(-.70,2.30),(.70,2.30),(.88,2.18),(.90,1.95)],.06),'z',.255,.355,'chrome',.03,'bump')
slab(curved([(-.88,-2.02),(-.86,-2.24),(-.76,-2.30),(.76,-2.30),(.86,-2.24),(.88,-2.02)],.05),'z',.27,.37,'chrome',.03,'bump')
# back
for z,m in((.88,'amber'),(.74,'tail')):
    c.panel([(.70+math.cos(a/16*2*pi)*.05,z+math.sin(a/16*2*pi)*.055) for a in range(16)],y_,m,.012,.02,.0)
c.lights+=[dict(back=True,x=.70,y=-2.2,z=.74)]
c.plate(.62,w=.44,h=.11)
# sprinkles on the paint
import random;R=random.Random(7);P=[];k=0
while len(P)<15 and k<900:
    k+=1;yy=R.uniform(-2.0,1.85);z=R.uniform(.48,.94)
    if min(math.hypot(yy-c.FY,z-.35),math.hypot(yy-c.RY,z-.35))<.50 or any(math.hypot(yy-a,z-b)<.21 for a,b in P):continue
    P.append((yy,z));a=R.uniform(0,pi);u,w=math.cos(a)*.052,math.sin(a)*.052;n,m=-math.sin(a)*.016,math.cos(a)*.016
    c.panel([(yy+u+n,z+w+m),(yy+u-n,z+w-m),(yy-u-n,z-w-m),(yy-u+n,z-w+m)],x,('candy','cream','accent')[len(P)%3],.003,.004,.014)
c.done()
c.doors([[(1.62,1.04),(1.62,.60),(1.55,.36)],[(.90,1.04),(.90,.30)]],[(1.13,.93)])
# the serving hatch: counter, striped awning, menu, three cones in the window
for sg in(1,-1):
    box((sg*.97,-.32,1.275),(.26,1.72,.035),'cream',.012)
    for i in range(9):
        a,b=.50-i*.184,.50-(i+1)*.184;w=.0;m='candy' if i%2==0 else 'cream'
        creased(sweep([[(sg*.86,q,2.07),(sg*1.02,q,2.035),(sg*1.17,q,1.955),(sg*1.18,q,1.895),(sg*1.165,q,1.895),(sg*1.155,q,1.945),(sg*1.01,q,2.015),(sg*.86,q,2.045)] for q in(a,b)],m,True,name='awn'),40)
    for q,m in((.18,'candy'),(-.32,'cream'),(-.82,'candy')):
        lathe([(0,.008),(.13,.042),(.135,.036)],'waffle',10,(sg*1.0,q,1.295),(0,-pi/2,0));lathe([(.115,.0),(.12,.045),(.155,.054),(.195,.042),(.215,0)],m,12,(sg*1.0,q,1.295),(0,-pi/2,0))
c.mirror(1.52,1.38,size=(.13,.09,.20),m='chrome',out_=.07)
# the giant cone on the roof
up=(0,-pi/2,0);Z=2.29;A=(0,-.35,Z)
with part('one'):
    lathe([(-.03,.24),(.05,.235),(.08,.20),(.08,.10)],'chrome',28,A,up)
    lathe([(.04,.075),(.50,.235),(.53,.262),(.60,.268),(.60,.22)],'waffle',28,A,up)
    for i in range(7):
        for d in(1,-1):rod([V((math.cos(t0)*r,-.35+math.sin(t0)*r,Z+h)) for h,r,t0 in((.09+.41*q/5,.094+.146*q/5,i/7*2*pi+d*q*.20) for q in range(6))],.007,'seat',sides=4)
    lathe([(.56,.24),(.585,.285),(.66,.30),(.74,.27),(.79,.21),(.80,.0)],'candy',28,A,up);lathe([(.75,.0),(.765,.225),(.82,.245),(.89,.215),(.935,.15),(.94,0)],'cream',28,A,up);lathe([(.90,.0),(.91,.155),(.96,.165),(1.02,.12),(1.07,.04),(1.075,0)],'candy',24,A,up);lathe([(1.03,0),(1.045,.045),(1.085,.06),(1.125,.045),(1.14,0)],'accent',16,A,up)
    for q in(0,1):rod([V((0,.55-q*1.75-.0,2.27)),V((0,.55-q*1.75,2.36))],.02,'chrome');lathe([(-.09,.035),(.05,.05),(.12,.10),(.125,.09),(.05,.0)],'chrome',18,(0,.55-q*1.75,2.40),(0,0,pi/2 if not q else -pi/2))
c.floor(.23)
c.wings(-2.05,.70,True,c.rskin,.03,(.045,.14),(.09,.20),stand=.35,yw=-1.95)
c.aero();run(c)
