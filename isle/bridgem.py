"""THE RED BRIDGE over the mouth of the bay, as one big model. x runs along it"""
from reg import *
mat('redp','#c8402f',SHINY);mat('redd','#9c2f24')
def dk(x):t=min(1,max(0,(470-abs(x))/410));return 12.5+15.5*t*t*(3-2*t)
@model('span',far=9000,ao=3)
def span(m):
    X0=470;P=250;top=112;n=(94,47,20)[m.L];xs_=[-X0+2*X0*i/n for i in range(n+1)];W=8.3
    for a,b in zip(xs_,xs_[1:]):
        ya,yb=dk(a),dk(b)
        for e in(-1,1):
            z=e*W;zz=e*(W+1.6);q=[(a,ya+.02,z),(b,yb+.02,z),(b,yb+.02,zz),(a,ya+.02,zz)];m.poly(q if e<0 else q[::-1],'concrete')
            o=[(a,ya+.02,zz),(b,yb+.02,zz),(b,yb-2.6,zz),(a,ya-2.6,zz)];m.poly(o if e<0 else o[::-1],'redd')
        m.quad((a,ya-2.6,-W-1.6),(b,yb-2.6,-W-1.6),(b,yb-2.6,W+1.6),(a,ya-2.6,W+1.6),'redd')
        if m.L<2:
            for e in(-1,1):
                m.tube([(a,ya+1.15,e*(W+1.3)),(b,yb+1.15,e*(W+1.3))],.07,'redp',4)
                if m.L==0:m.box(a,ya,e*(W+1.3),.12,1.15,.12,'redp',skip='tb');m.tube([(a,ya+.6,e*(W+1.3)),(b,yb+.6,e*(W+1.3))],.04,'redp',3)
    for p in(-P,P):
        y=dk(p)
        for e in(-1,1):
            z=e*(W+3.4);m.box(p,-14,z,9,17,8,'concrete');
            for i in range(4):h0=3+i*(top-3)/4;h1=3+(i+1)*(top-3)/4;s=1-.12*i;m.box(p,h0,z,5.4*s,h1-h0,3.8*s,'redp');m.box(p,h1-.6,z,6.0*s,.6,4.3*s,'redd',bottom=True) if m.L<2 else None
            m.ball(p,top+1.4,z,.8,'redl',6,4)
        for h,k in((y-6,3),(y+22,3.4),(y+50,3),(top-7,4.4)):m.box(p,h,0,2.6,k,(W+3.4)*2,'redp',bottom=True)
        if m.L<2:
            for h in(y+26,):
                for e in(-1,1):m.tube([(p,h,e*(W+3)),(p,h+24,-e*(W+3))],.5,'redp',4)
    def cable(x):
        ax=abs(x)
        if ax<=P:t=ax/P;return dk(0)+4+(top-dk(0)-4)*t*t
        t=(ax-P)/(X0-P);return top+(dk(X0)+2-top)*t-10*math.sin(t*pi)*.8
    k=(64,30,14)[m.L];cx=[-X0+2*X0*i/k for i in range(k+1)];cx=sorted(set(cx+[-P,P]))
    for e in(-1,1):
        for f in(-1,1):yy=dk(X0);m.box(f*(X0+5),yy-13,e*(W+3.2),17,14,4.6,'concrete');m.box(f*(X0+2.5),yy+1,e*(W+3.2),8,2.4,3.4,'concrete')      # what the cables hold on to
        z=e*(W+3.0);m.tube([(x,cable(x),z) for x in cx],(.42,.5,.7)[m.L],'redp',(6,4,3)[m.L]);h=(12,24,48)[m.L];x=-X0+h
        while x<X0:
            if abs(abs(x)-P)>4 and cable(x)-dk(x)>3:m.tube([(x,cable(x),z),(x,dk(x)-.4,z*.98)],(.10,.18,.3)[m.L],'steel' if m.L else 'redp',3)
            x+=h
        for x in range(-456,457,48):
            y=dk(x);m.tube([(x,y,e*(W+1.0)),(x,y+8,e*(W+1.0)),(x,y+8.6,e*(W-1.6))],.12,'redp',4) if m.L<2 else None;m.box(x,y+8.45,e*(W-2.0),.5,.14,1.3,'lamp',bottom=True) if m.L<2 else None;m.glows.append((x,y+8,e*(W-2),3,'#ffd9a0',15))
    for e in(-1,1):m.solid.append((0,e*(W+1.35),X0,.35,40))
