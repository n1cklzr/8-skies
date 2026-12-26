"""Seven wheels, drawn at radius 1 and scaled to each car."""
import math
from workshop import *
NAMES=['Five spoke','Ten spoke','Twin five','Split mesh','Turbine','Aero disc','Steel six']
def _spoke(p0,p1,w0,w1,d0,d1,t0=.10,t1=.13,m='rim',tw=0):
    """from (radius, angle) to (radius, angle); d: how far out the face stands (0 is the rim edge), t: depth"""
    n=4;rows=[]
    for i in range(n+1):
        t=i/n;r=p0[0]+(p1[0]-p0[0])*t;a=p0[1]+(p1[1]-p0[1])*t;w=w0+(w1-w0)*t;d=d0+(d1-d0)*t**1.6;h=t0+(t1-t0)*t;P=lambda e,x:V((x,math.cos(a)*r-math.sin(a)*e,math.sin(a)*r+math.cos(a)*e));rows.append([P(-w,d-h),P(-w,d-.012),P(-w*.72,d),P(w*.72,d),P(w,d-.012),P(w,d-h)])
    return creased(sweep(rows,m,True,name='spoke'),40)
def rim(k):
    """radius 1 across the rim edge; x=0 is the outer face"""
    o=[];P=2*math.pi;C=lathe
    o.append(C([(-.72,.97),(-.02,.97),(.0,1.0),(.012,.985),(.0,.945),(-.06,.915),(-.70,.90)],'rim',44))
    if k==0:
        for i in range(5):o.append(_spoke((.12,i/5*P+P/4),(.95,i/5*P+P/4),.15,.115,-.10,-.02,.16,.14))
    elif k==1:
        for i in range(10):o.append(_spoke((.14,i/10*P+P/4),(.95,i/10*P+P/4),.055,.045,-.12,-.015))
    elif k==2:
        for i in range(5):
            for s in(-1,1):o.append(_spoke((.16,i/5*P+P/4+s*.20),(.95,i/5*P+P/4+s*.17),.062,.050,-.12,-.015))
    elif k==3:
        for i in range(10):
            a=i/10*P+P/4;o.append(_spoke((.14,a),(.56,a),.05,.045,-.14,-.07))
            for s in(-1,1):o.append(_spoke((.54,a),(.95,a+s*.25),.036,.034,-.07,-.015))
    elif k==4:
        for i in range(9):a=i/9*P+P/4;o.append(_spoke((.14,a),(.95,a+.42),.045,.115,-.12,-.02))
    elif k==5:
        o.append(C([(-.05,.93),(-.01,.80),(-.02,.66),(-.05,.60)],'rim',44))
        for i in range(6):a=i/6*P+P/4;o.append(_spoke((.13,a),(.64,a+.10),.10,.17,-.09,-.03,.08,.06))
        for i in range(12):a=i/12*P;o.append(_spoke((.70,a),(.88,a),.02,.026,-.006,-.004,.02,.02,'dark'))
    else:
        for i in range(6):a=i/6*P+P/4;o.append(_spoke((.12,a),(.93,a),.17,.09,-.26,-.10,.12,.12))
    o.append(C([(-.20,.27),(-.10,.25),(-.075,.20),(-.07,.10)],'rim',20));o.append(C([(-.07,.10),(-.055,.085),(-.05,0)],'black',16))
    for i in range(5):a=(i+.5)/5*P+P/4;o.append(C([(-.11,.024),(-.068,.024),(-.062,.016),(-.062,0)],'nut',6,(0,math.cos(a)*.175,math.sin(a)*.175)))
    return o
def tyre(kind=0):
    """radius 1, width 1 centred on x=0; kind 1 is the chunky off-road tyre"""
    r=.77 if not kind else .64;P=2*math.pi
    if not kind:return [lathe([(-.44,r-.01),(-.495,r+.05),(-.5,.90),(-.47,.968),(-.40,.995),(-.17,1.0),(-.155,.982),(-.135,.982),(-.12,1.0),(.12,1.0),(.135,.982),(.155,.982),(.17,1.0),(.40,.995),(.47,.968),(.5,.90),(.495,r+.05),(.44,r-.01)],'tyre',48),lathe([(.502,.885),(.506,.872),(.502,.858)],'wall',48)]
    o=[lathe([(-.44,r-.01),(-.5,r+.06),(-.5,.88),(-.45,.955),(.45,.955),(.5,.88),(.5,r+.06),(.44,r-.01)],'tyre',44),lathe([(.502,.84),(.506,.82),(.502,.80)],'wall',44)]
    for i in range(20):
        a=i/20*P
        for s in(-1,1):
            b=a+(.5/20*P if s>0 else 0);rows=[]
            for t in(-.055,.055):c=b+t;rows.append([V((x*s,math.cos(c)*q,math.sin(c)*q)) for x,q in((.06,.95),(.06,1.0),(.44,1.0),(.515,.955),(.52,.86),(.44,.88))])
            o.append(creased(sweep(rows,'tyre',True,name='knob'),30))
    return o
def hub():
    """disc and caliper, radius 1 = rim"""
    P=2*math.pi;return [lathe([(-.42,.20),(-.42,.76),(-.36,.76),(-.36,.24)],'disc',40)],[lathe([(-.46,.60),(-.28,.62),(-.26,.66),(-.26,.84),(-.46,.84)],'cal',10,arc=(P*.42,P*.57))]
RK=lambda chunky:.64 if chunky else .775
def wheel(k,R,tw,at,sd,chunky=0):
    r=R*RK(chunky)
    for o in tyre(chunky):o.scale=(tw,R,R);o.location=at;o.rotation_euler=(0,0,0 if sd>0 else pi)
    d,c=hub()
    for o in rim(k)+d+c:
        p=o.location.copy();o.scale=(r,r,r);o.location=V(at)+V((sd*(tw/2-.004)+sd*p.x*r,p.y*r*sd,p.z*r));o.rotation_euler=(0,0,0 if sd>0 else pi)
