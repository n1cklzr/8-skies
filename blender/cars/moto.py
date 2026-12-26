import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));from workshop import *
c=Car('moto',2.16,.80,1.50,1.44,.36,.325,.19,paint='#e2231a',rim='#1c1f25',accent='#e2231a',gc=.20);c.meta.update(rim=5,wing='none',bright=1,side=.62);c.gap=lambda r:r*1.10+.035
# fairing, tank, seat and tail in one piece; the wheels cut their own room out of it
c.body(top=[(-1.08,.955),(-.85,.945),(-.62,.88),(-.36,.815),(-.16,.86),(.02,1.0),(.22,1.045),(.45,.99),(.72,.985),(.95,.90),(1.08,.80)],sh=[(-1.08,.915),(-.85,.90),(-.62,.83),(-.36,.755),(-.16,.79),(.02,.90),(.22,.945),(.45,.92),(.72,.91),(.95,.83),(1.08,.755)],
 hw=[(-1.08,.055),(-.85,.10),(-.55,.135),(-.30,.135),(-.05,.17),(.20,.205),(.45,.245),(.70,.235),(.92,.165),(1.08,.07)],bot=[(-1.08,.885),(-.85,.82),(-.62,.70),(-.42,.42),(-.25,.27),(.10,.23),(.35,.27),(.50,.46),(.70,.66),(.95,.70),(1.08,.72)],mid=.62,inn=.72,sill=.72,low=.95,crown=.55,nose=(.0,.05,.0,.3),tail=(0,0,0,.2),flare=(0,0))
c.arches();c.wx=dict(f=.095,r=.095);c.meta['wx']=c.wx
x=View('x+');Y=View('y+');y_=View('y-');z_=View('z+');F,B=c.F,c.B
def limb(rows,m,n=14,name='limb'):
    """rows: (centre, half width, half depth, direction)"""
    R=[]
    for i,(p,a,b) in enumerate(rows):
        p=V(p);q=V(rows[min(i+1,len(rows)-1)][0])-V(rows[max(i-1,0)][0]);t=q.normalized();u=V((1,0,0));u=(u-t*u.dot(t)).normalized();w=t.cross(u);R.append([p+u*math.cos(k/n*2*pi)*a+w*math.sin(k/n*2*pi)*b for k in range(n)])
    return sweep(R,m,True,True,name)
def smooth(pts,k=4):
    """more rows between the given ones"""
    o=[]
    for i in range(len(pts)-1):
        p0,p1,p2,p3=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
        f=lambda a,b,c_,d,t:.5*((2*b)+(-a+c_)*t+(2*a-5*b+4*c_-d)*t*t+(-a+3*b-3*c_+d)*t**3)
        for j in range(k):
            t=j/k;o.append((tuple(f(p0[0][e],p1[0][e],p2[0][e],p3[0][e],t) for e in range(3)),f(p0[1],p1[1],p2[1],p3[1],t),f(p0[2],p1[2],p2[2],p3[2],t)))
    return o+[pts[-1]]
# seat, a dark belly, white flash
c.panel([(-.09,-.18),(.09,-.18),(.115,-.42),(.085,-.70),(-.085,-.70),(-.115,-.42)],z_,'black',.006,.03,.012,both=False)
c.panel([(.43,.70),(.08,.60),(-.20,.62),(-.26,.40),(-.12,.30),(.22,.28),(.40,.42)],x,'black',.003,.03)
c.panel([(.66,.80),(.30,.745),(-.02,.735),(-.12,.77),(.26,.80),(.62,.86)],x,'cream',.004,.012)
for i in range(3):c.panel([(.36-i*.075,.86),(.33-i*.075,.86),(.29-i*.075,.825),(.32-i*.075,.825)],x,'black',.003,.004)
# face: two narrow lamps that look down a little, an air duct between them
c.panel([(.028,.835),(.125,.885),(.150,.855),(.120,.800),(.040,.775)],Y,'gloss',.004,.012,.004)
c.panel([(.044,.822),(.122,.862),(.132,.846),(.110,.812),(.052,.795)],Y,'led',.012,.006,.004)
c.lights+=[dict(back=False,x=.09,y=1.0,z=.83)]
c.panel([(-.05,.765),(.05,.765),(.035,.735),(-.035,.735)],Y,'mesh',.004,.008,both=False)
# windscreen
rows=[]
for y,z,w in((.80,.955,.150),(.70,1.045,.160),(.58,1.125,.150),(.47,1.175,.125)):rows.append([(math.sin(a/8*1.35)*w/ math.sin(1.35),y-abs(a/8)**2*.17,z-abs(a/8)**2*.035) for a in range(-8,9)])
o=sweep(rows,'glass',False,False,'screen');dup(o,'screen2');rod([V(p) for p in rows[-1]],.006,'black')
# fork, axles, swinging arm, engine
for sg in(1,-1):
    rod([V((sg*.125,.72,.325)),V((sg*.125,.56,.80)),V((sg*.12,.50,.96))],[.028,.030,.026],'chrome',sides=10);rod([V((sg*.125,.725,.31)),V((sg*.125,.64,.56))],.036,'steel',sides=10)
    rod([V((sg*.13,-.72,.325)),V((sg*.135,-.48,.40)),V((sg*.12,-.22,.46))],[.030,.036,.042],'steel',sides=8);lathe([(0,.045),(.03,.045),(.035,.03),(.035,0)],'chrome',16,(sg*.125,-.72,.325),(0,0,0 if sg>0 else pi));lathe([(0,.045),(.03,.045),(.035,.03),(.035,0)],'chrome',16,(sg*.13,.72,.325),(0,0,0 if sg>0 else pi))
    # mudguard feet and handlebars
    rod([V((sg*.10,.50,.985)),V((sg*.21,.47,.995)),V((sg*.33,.40,.985))],[.016,.016,.020],'black',sides=8)
    # mirrors
    rod([V((sg*.17,.62,1.0)),V((sg*.27,.60,1.09))],.010,'black',sides=6);limb([((sg*.24,.60,1.105),.012,.012),((sg*.26,.60,1.108),.030,.034),((sg*.33,.59,1.112),.030,.036),((sg*.365,.585,1.112),.012,.014)],'paint',10) if 0 else box((sg*.315,.60,1.11),(.125,.030,.060),'paint',.014)
    box((sg*.315,.583,1.11),(.105,.004,.044),'chrome',.0)
    # foot rests
    rod([V((sg*.12,-.28,.40)),V((sg*.22,-.28,.40))],.014,'steel',sides=6)
G=c.gap(.325)
for y0,a0,a1 in((.72,38,128),):
    A=[]
    for i in range(12):
        a=math.radians(a0+(a1-a0)*i/11);r=.352;A.append([(q*.105,y0+math.cos(a)*(r-abs(q)**3*.03),.325+math.sin(a)*(r-abs(q)**3*.03)) for q in(-1,-.6,0,.6,1)])
    g=sweep(A,'paint',False,False,'guard');c_=dup(g,'guard2');move(c_,lambda p,n:n*-.006)
# exhaust: one short pipe on each side
for sg in(1,-1):
    lathe([(0,.030),(.05,.048),(.30,.056),(.31,.050),(.312,.040),(.24,.034),(.24,0)],'steel',20,(sg*.165,-.42,.50),(0,0,0),'can').rotation_euler=(V((sg*.10,-1,.42)).to_track_quat('X','Z')).to_euler()
    rod([V((sg*.10,.05,.32)),V((sg*.13,-.18,.34)),V((sg*.165,-.42,.50))],.026,'steel',sides=8)
c.meta['ex']=[[.195,.63,.045]]
# tail
c.panel([(.0,.938),(.040,.930),(.036,.902),(.0,.898),(-.036,.902),(-.040,.930)],y_,'tail',.006,.008,.004,both=False);c.lights+=[dict(back=True,x=.03,y=-1.07,z=.92)]
with part('one'):
    box((0,-1.00,.78),(.05,.05,.18),'black',.008,(.35,0,0));box((0,-1.06,.70),(.20,.012,.13),'black',.003,(.25,0,0));box((0,-1.068,.70),(.18,.006,.11),'plate',.0,(.25,0,0))
for sg in(1,-1):rod([V((sg*.03,-1.02,.76)),V((sg*.12,-1.05,.76))],.007,'black',sides=5);box((sg*.13,-1.055,.76),(.05,.03,.028),'amber',.008)
c.meta['plate']=[0,-1.07,.70,.18,.11];c.meta['screen']=[.60,.74]
c.done()
# ---- the rider
suit,trim='dark','accent'
limb(smooth([((0,-.50,.88),.10,.08),((0,-.42,.95),.158,.115),((0,-.28,1.06),.150,.108),((0,-.12,1.17),.172,.115),((0,.02,1.245),.195,.112),((0,.10,1.285),.135,.085),((0,.15,1.31),.06,.06)],4),suit,20)
limb(smooth([((0,-.22,1.205),.03,.02),((0,-.10,1.285),.062,.045),((0,.02,1.345),.05,.03),((0,.05,1.355),.02,.01)],3),trim,12)      # the hump on the back of a racing suit
for sg in(1,-1):
    limb(smooth([((sg*.15,.045,1.265),.065,.062),((sg*.235,.05,1.215),.066,.066),((sg*.30,.16,1.10),.052,.052),((sg*.325,.26,1.02),.050,.050),((sg*.31,.35,.995),.040,.040),((sg*.295,.41,.99),.036,.036)],3),suit,12)
    limb(smooth([((sg*.30,.375,.995),.042,.040),((sg*.293,.43,1.0),.046,.044),((sg*.285,.475,.995),.030,.030)],2),'black',10)
    limb([((sg*.205,.045,1.262),.074,.070),((sg*.245,.065,1.215),.077,.073),((sg*.262,.09,1.185),.070,.068)],trim,14)
    limb(smooth([((sg*.075,-.44,.90),.085,.085),((sg*.135,-.32,.90),.092,.090),((sg*.215,-.08,.855),.078,.078),((sg*.245,.06,.79),.066,.070),((sg*.235,.05,.70),.060,.062),((sg*.215,-.08,.58),.062,.060),((sg*.195,-.22,.46),.046,.046)],3),suit,14)
    limb([((sg*.262,.115,.805),.030,.040),((sg*.268,.10,.765),.050,.055),((sg*.262,.075,.72),.030,.040)],trim,10)
    limb(smooth([((sg*.200,-.18,.50),.052,.052),((sg*.193,-.26,.43),.050,.050),((sg*.190,-.23,.385),.045,.036),((sg*.188,-.13,.375),.042,.026)],2),'black',10)
    limb([((sg*.300,.372,.996),.046,.044),((sg*.297,.395,.998),.050,.048),((sg*.294,.418,1.0),.049,.047)],trim,10);limb([((sg*.202,-.165,.52),.054,.054),((sg*.199,-.195,.49),.060,.060),((sg*.196,-.225,.46),.057,.057)],trim,12)
# helmet
C=V((0,.235,1.375));tilt=Matrix.Rotation(-.18,3,'X')
def ball(k,a0,a1,b0,b1,m,na,nb,name):
    v=[];f=[]
    for j in range(nb+1):
        b=math.radians(b0+(b1-b0)*j/nb)
        for i in range(na+1):
            a=math.radians(a0+(a1-a0)*i/na);p=V((math.sin(a)*math.cos(b)*.118*k,math.cos(a)*math.cos(b)*(.150 if math.cos(a)>0 else .140)*k,math.sin(b)*.135*k));v.append(C+tilt@p)
    for j in range(nb):
        for i in range(na):q=j*(na+1)+i;f.append((q,q+na+2-1,q+na+2,q+1))
    return obj(name,v,f,m)
ball(1,-180,180,-62,90,'paint',36,18,'helmet');ball(1.018,-72,72,-14,30,'glass',18,8,'visor');ball(1.012,-78,78,-19,-14,'black',18,1,'seal');ball(1.012,-78,78,30,34,'black',18,1,'seal')
for sg in(1,-1):ball(1.014,sg*92,sg*168,34,44,'cream',10,2,'band')
c.W=.80;run(c)
