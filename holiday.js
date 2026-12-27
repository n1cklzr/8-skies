/* HOLIDAYS: by the date on the phone, the road, the menu and the island get dressed up. Everything here is only looks, plus one present per holiday. */
'use strict';
const Holiday=(()=>{
  const {sqrt}=Math;
  const KINDS={
    xmas:{name:'Merry Christmas',gift:1500,snow:.34,tune:'xmas',bulbs:['#ff3b30','#ffd21f','#34c759','#3aa0ff'],bg:'#b3202a'},
    love:{name:'Happy Valentine’s Day',gift:1000,bulbs:['#ff4f7b','#ff9ab5','#ffffff','#ff2f55'],bg:'#c22a55'},
    egg:{name:'Happy Easter',gift:1000,bulbs:['#ffd86b','#8fd3f5','#f7a8c9','#a5e08a'],bg:'#6a4fb3'},
    spook:{name:'Happy Halloween',gift:1000,tune:'spook',bulbs:['#ff8a1f','#a855ff','#ff8a1f','#6dff5a'],bg:'#5a2a8c'}
  };
  /* Easter Sunday: the western one, and the Greek and eastern one */
  function west(y){const a=y%19,b=y/100|0,c=y%100,d=b>>2,e=b%4,f=(b+8)/25|0,g=(b-f+1)/3|0,h=(19*a+b-d-g+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;return new Date(y,(n/31|0)-1,n%31+1)}
  function east(y){const a=y%4,b=y%7,c=y%19,d=(19*c+15)%30,e=(2*a+4*b-d+34)%7,n=d+e+114;return new Date(y,(n/31|0)-1,n%31+1+13)}
  /* which holiday it is on a day. Answers [kind, year it belongs to, fireworks too?] */
  function on(d){
    const m=d.getMonth()+1,n=d.getDate(),y=d.getFullYear(),k=m*100+n;
    if(k>=1210||k<=106)return ['xmas',m==1?y-1:y,k>=1230||k<=102];if(k>=210&&k<=214)return ['love',y,false];if(k>=1024&&k<=1101)return ['spook',y,false];
    for(const e of[west(y),east(y)]){const t=(new Date(y,m-1,n)-e)/864e5;if(t>-5.5&&t<1.5)return ['egg',y,false]}
    return null;
  }
  let now=null,read=-1e9;const day=()=>{const t=performance.now();if(t-read>30000){read=t;const f=on(new Date());if((f&&f[0])!=(now&&now[0])){now=f;setTimeout(dress)}now=f}return now};
  const id=()=>Save.set.holi===0||!day()?'':now[0],K=()=>KINDS[id()];

  /* ---------- beside the road. o is the painter's tools for one spot, in metres ---------- */
  const heart=(o,c,x,y,r)=>{const p=[];for(let i=0;i<14;i++){const t=i/14*PI*2;p.push([x+r*sin(t)**3,y+r*(.81*cos(t)-.31*cos(2*t)-.12*cos(3*t)-.06*cos(4*t))])}o.m(c,...p)};
  const bulb=(o,c,x,y,r=.15)=>{o.e(c,x,y,r,r*1.25);if(NITE>.25)o.glow(c,x,y,r*5,r*5,.55)};
  function fir(o,x,h){
    const y=o.y(x)-.25,w=h*.33,B=K().bulbs;o.r(o.hx('#5b3f33'),x-.2,y,.4,h*.2);
    for(let k=0;k<4;k++){const b=y+h*(.12+k*.2),t=b+h*(.36-k*.02),r=w*(1-k*.21);o.m(o.hx('#2c7a4b'),[x-r,b],[x,t],[x+r,b]);o.m(o.hx('#1d5c39'),[x+r*.12,b],[x,t],[x+r,b]);o.m(o.hx('#ffffff'),[x-r,b],[x-r*.82,b+.2],[x+r*.82,b+.2],[x+r,b])}
    for(let q=0;q<3;q++)blinker(q,()=>{for(let k=0;k<4;k++){const b=y+h*(.16+k*.2),r=w*(1-k*.21)*.82;for(let j=0;j<5;j++)if((j+k)%3==q)bulb(o,B[(j+k*2)%4],x-r+j*r/2,b+.2+.3*sin(j*2.1),.17)}});
    const Y=y+h*1.1;o.m('#ffe14a',...Array.from({length:10},(_,i)=>{const a=i*PI/5+PI/2,k=i%2?.26:.62;return [x+cos(a)*k,Y+sin(a)*k]}));o.glow('#ffe58a',x,Y,2,2,.6);
  }
  function snowman(o,x){
    const y=o.y(x)-.1,w=o.hx('#ffffff'),s=o.hx('#d5e3ee'),k=o.hx('#23262b');for(const [c,r] of[[.75,.85],[1.95,.62],[2.85,.44]]){o.e(s,x+.06,y+c,r,r);o.e(w,x-.04,y+c+.04,r*.92,r*.92)}
    o.r(k,x-.5,y+3.16,1,.1);o.r(k,x-.32,y+3.2,.64,.55);o.r(o.hx('#d8262b'),x-.32,y+3.24,.64,.13);o.r(o.hx('#d8262b'),x-.44,y+2.4,.88,.17);o.r(o.hx('#d8262b'),x+.16,y+1.95,.19,.5);
    for(const e of[-.15,.15])o.e(k,x+e,y+2.95,.06,.07);o.m(o.hx('#ff8a1f'),[x,y+2.9],[x-.42,y+2.8],[x,y+2.78]);for(const j of[1.6,1.95,2.2])o.e(k,x,y+j,.06,.06);o.m(o.hx('#6b4a33'),[x-.55,y+2.1],[x-1.25,y+2.65],[x-1.2,y+2.7],[x-.5,y+2.2]);o.m(o.hx('#6b4a33'),[x+.55,y+2.1],[x+1.25,y+2.65],[x+1.2,y+2.7],[x+.5,y+2.2]);
  }
  function present(o,x,j){const y=o.y(x)-.05,B=K().bulbs,w=.8+hash(j)*.7,h=.6+hash(j+1)*.7,c=o.hx(B[j%4]),r=o.hx(B[(j+1)%4]);o.r(c,x-w/2,y,w,h);o.r(r,x-.09,y,.18,h);o.r(r,x-w/2,y+h*.45,w,.15);o.e(r,x-.17,y+h+.1,.19,.12);o.e(r,x+.17,y+h+.1,.19,.12)}
  function pumpkin(o,x,s){
    const y=o.y(x)-.05,Y=y+.72*s,c=o.hx('#ef7d17'),d=o.hx('#c95f0e');o.e(d,x,Y,1*s,.74*s);o.e(c,x-.38*s,Y,.52*s,.7*s);o.e(c,x+.38*s,Y,.52*s,.7*s);o.e(o.hx('#ff952e'),x,Y,.42*s,.73*s);o.r(o.hx('#4d7a35'),x-.1*s,Y+.66*s,.2*s,.32*s);
    const f='#ffe36b';blinker(1+round(s*7),()=>{for(const e of[-1,1])o.m(f,[x+e*.42*s-.17*s,Y+.1*s],[x+e*.42*s+.17*s,Y+.1*s],[x+e*.38*s,Y+.38*s]);o.m(f,[x-.58*s,Y-.1*s],[x-.3*s,Y-.22*s],[x-.18*s,Y-.1*s],[x,Y-.24*s],[x+.18*s,Y-.1*s],[x+.3*s,Y-.22*s],[x+.58*s,Y-.1*s],[x+.34*s,Y-.42*s],[x-.34*s,Y-.42*s])});o.glow('#ffab3d',x,Y,2.1*s,1.6*s,.35);
  }
  function tomb(o,x,j){const y=o.y(x)-.1,c=o.hx('#8b919c'),d=o.hx('#6b717d'),h=1.2+hash(j)*.5;o.r(d,x-.5,y,1.12,h);o.r(c,x-.56,y,1.05,h);o.e(c,x-.035,y+h,.525,.42);o.r(d,x-.3,y+h*.72,.5,.09);o.r(d,x-.12,y+h*.5,.13,.52)}
  function ghosts(o,x){
    if(calm)return;o.live(o=>{const t=CLOCK*1.4+o.i,y=max(o.y(x),-1)+2.6+sin(t)*.7,X=x+sin(t*.6)*1.2,c='rgba(240,246,255,.86)',k='#1d2030',f=[];for(let j=0;j<=8;j++)f.push([X-.75+j*.1875,y-1.35+(j%2?.24:0)+sin(t*3+j)*.07]);o.m(c,[X-.75,y],...f,[X+.75,y]);o.e(c,X,y,.76,.95);for(const e of[-.27,.27])o.e(k,X+e,y+.18,.12,.2);o.e(k,X,y-.26,.13,.2);o.glow('#cfe0ff',X,y,2.6,2.6,.22)});
  }
  function bats(o,x){
    if(calm)return;o.live(o=>{for(let j=0;j<4;j++){const t=CLOCK*(1.1+j*.13)+j*2+o.i,X=x+sin(t)*9+j*3,y=11+j*2.2+sin(t*1.7)*2,f=sin(CLOCK*13+j*2)*.55;o.m('#1b1626',[X-1.3,y+f],[X-.6,y+.22],[X-.16,y+.1],[X,y+.32],[X+.16,y+.1],[X+.6,y+.22],[X+1.3,y+f],[X+.75,y-.12+f*.4],[X+.4,y-.05],[X,y-.32],[X-.4,y-.05],[X-.75,y-.12+f*.4])}});
  }
  function balloons(o,x,j){
    const y=o.y(x),B=K().bulbs;for(let k=0;k<3;k++){const X=x+(k-1)*.95,Y=y+4.4+hash(j+k)*2.2+(k==1?1.1:0);o.m(o.hx('#e8e8ee'),[x-.03,y],[x+.03,y],[X+.03,Y-.9],[X-.03,Y-.9]);heart(o,o.hx(B[(j+k)%4],-.18),X+.05,Y-.05,1);heart(o,o.hx(B[(j+k)%4]),X,Y,.93);o.e('rgba(255,255,255,.6)',X-.38,Y+.32,.13,.2)}
  }
  function egg(o,x,j){
    const s=1+hash(j)*.6,y=o.y(x)-.12,rx=.78*s,ry=1.08*s,Y=y+ry,B=K().bulbs,at=t=>rx*sqrt(max(0,1-t*t))*(t>0?1-t*.13:1),slab=(c,a,b)=>o.m(c,[x-at(a),Y+a*ry],[x-at((a+b)/2),Y+(a+b)/2*ry],[x-at(b),Y+b*ry],[x+at(b),Y+b*ry],[x+at((a+b)/2),Y+(a+b)/2*ry],[x+at(a),Y+a*ry]);
    for(let k=0;k<10;k++){const a=-1+k*.2;slab(o.hx(B[(j+[0,0,1,1,2,2,3,3,0,0][k])%4]),a,a+.2)}
    for(let k=0;k<5;k++)o.e(o.hx('#ffffff'),x+(k-2)*rx*.36,Y+.1*ry,.1*s,.1*s);for(let k=0;k<4;k++)o.e(o.hx('#ffffff'),x+(k-1.5)*rx*.4,Y-.5*ry,.08*s,.08*s);
  }
  function bunny(o,x,j){
    const y=o.y(x)-.05,c=o.hx(j%2?'#ffffff':'#c79a6b'),p=o.hx('#f7a8c9'),k=o.hx('#23262b');o.e(c,x,y+.62,.6,.66);for(const e of[-1,1]){o.e(c,x+e*.22,y+2.25,.15,.55);o.e(p,x+e*.22,y+2.22,.07,.4);o.e(c,x+e*.34,y+.12,.28,.15)}o.e(c,x,y+1.5,.46,.42);for(const e of[-1,1])o.e(k,x+e*.17,y+1.58,.055,.075);o.e(p,x,y+1.42,.075,.05);
  }
  /* a string of lights right across the road, on two poles */
  function string(o){
    const c=o.hx('#4a4f58'),B=K().bulbs,who=id();for(const m of[-1,1]){o.r(c,m*9.7-.11,0,.22,8.6);o.e('#ffe9a8',m*9.7,8.75,.24,.24)}
    const n=22,at=k=>{const u=k/n*2-1;return [u*9.7,6.7+1.8*u*u]};for(let k=0;k<n;k++){const a=at(k),b=at(k+1);o.m(c,[a[0],a[1]-.03],[a[0],a[1]+.04],[b[0],b[1]+.04],[b[0],b[1]-.03])}
    for(let q=0;q<3;q++)blinker(q,()=>{for(let k=1;k<n;k++)if(k%3==q){const [x,y]=at(k);if(who=='love')heart(o,B[k%4],x,y-.35,.3);else bulb(o,B[k%4],x,y-.25,who=='egg'?.24:.17)}});
  }
  function side(o){
    const k=id();if(!k)return;const {i}=o,m=hash(i+5)>.5?1:-1,x=m*(10.7+hash(i+2)*2.6),free=x=>{const y=o.y(x);return !o.off(x,5)&&y>-3&&y<6};
    if(i%42==19)string(o);
    if(k=='xmas'){if(i%19==7&&free(x))fir(o,x,5+hash(i)*3.4);if(i%19==8&&free(x))for(let j=0;j<3;j++)present(o,x+(j-1)*1.3,i+j);if(i%37==14&&free(-x))snowman(o,-x)}
    else if(k=='spook'){if(i%11==4&&free(x))pumpkin(o,x,.7+hash(i)*.7);if(i%11==5&&free(x))pumpkin(o,x+m*1.6,.5+hash(i+1)*.4);if(i%17==9&&free(-x))tomb(o,-x,i);if(i%34==12)ghosts(o,m*(11+hash(i)*3));if(i%46==30)bats(o,m*6)}
    else if(k=='love'){if(i%13==6&&free(x))balloons(o,x,i)}
    else if(k=='egg'){if(i%10==3&&free(x))egg(o,x,i);if(i%10==4&&free(x))egg(o,x+m*1.9,i+1);if(i%31==16&&free(-x))bunny(o,-x,i)}
  }

  /* ---------- New Year: fireworks in the sky, painted on the screen ---------- */
  let shows=[],next=0;const COL=['#ff5a4d','#ffd21f','#5fe04a','#4fc3ff','#ff6fc8','#ffffff','#b065ff'];
  function sky(dt){
    if(!id()||!now[2]||calm)return;next-=dt;if(next<0&&shows.length<(ECO>2?2:4)){next=.45+random()*1.5;shows.push({x:W*(.08+random()*.84),y:HOR*(.1+random()*.5),t:0,c:pick(COL),c2:pick(COL),n:ECO>2?14:ECO?20:28,r:min(W,H)*(.1+random()*.12),a:random()*6})}
    for(const s of shows){s.t+=dt;const u=s.t/1.5,k=1-(1-min(1,u))**3,al=max(0,1-u*u);if(s.t<.14)glowAt([s.x,s.y],s.r*.9,'#ffffff',.6);for(let j=0;j<s.n;j++){const a=s.a+j/s.n*PI*2,q=s.r*(j%2?1:.62),x=s.x+cos(a)*q*k,y=s.y+sin(a)*q*k+s.r*.28*u*u;const c=j%2?s.c:s.c2,b=max(1.1,s.r*.022*(1.2-u*.6));glowAt([x,y],s.r*.11*(1.3-u*.5),c,al*.8);g.globalAlpha=al;g.fillStyle=u<.35?'#ffffff':c;g.fillRect(x-b/2,y-b/2,b,b);g.globalAlpha=1}}
    shows=shows.filter(s=>s.t<1.5);
  }

  /* ---------- on the island: snow in the air, and something beside the roads ---------- */
  let snow=null,props=null,boom=null,dot=null;
  /* a round thing from rings: rx and ry are its size, ribs dents it like a pumpkin, paint(v) gives the colour from foot (0) to top (1) */
  function orb(S,x,y,z,rx,ry,m,n,paint,ribs=0,tip=0){const q=(i,j)=>{const a=i/m*PI*2,v=j/n*PI-PI/2,k=cos(v)*rx*(1-ribs*(.5+.5*cos(a*7)))*(1-tip*max(0,sin(v)));return [x+cos(a)*k,y+sin(v)*ry,z+sin(a)*k]};for(let j=0;j<n;j++)for(let i=0;i<m;i++){const c=paint((j+.5)/n);if(j)S.tri(q(i+1,j),q(i,j),q(i,j+1),c);if(j<n-1)S.tri(q(i+1,j),q(i,j+1),q(i+1,j+1),c)}}
  const face=(S,x,y,z,s,f)=>{const q=(a,h)=>{const c=cos(h/.9);return [x+cos(f+a)*s*c*1.03,y+s*.78*sin(h/.9)*1.03,z+sin(f+a)*s*c*1.03]};S.k=1;for(const e of[-1,1]){S.tri(q(e*.2,.18),q(e*.58,.18),q(e*.4,.52),'#ffe36b');S.tri(q(e*.58,.18),q(e*.2,.18),q(e*.4,.52),'#ffe36b')}for(let i=0;i<5;i++){const a=-.55+i*.22,b=a+.22,t=i%2?-.02:-.14;for(const r of[0,1]){const p=[q(a,t),q(b,i%2?-.14:-.02),q(b*.8,-.42),q(a*.8,-.42)];if(r)p.reverse();S.quad(...p,'#ffe36b')}}S.k=0};
  const soft=T=>dot||(dot=new T.CanvasTexture((c=>{c.width=c.height=32;const q=c.getContext('2d'),l=q.createRadialGradient(16,16,0,16,16,16);l.addColorStop(0,'#fff');l.addColorStop(.35,'#ffffffdd');l.addColorStop(1,'#ffffff00');q.fillStyle=l;q.fillRect(0,0,32,32);return c})(document.createElement('canvas'))));
  function island(w,dt,cam){
    const k=id();if(!k)return;const T=w.T;
    if(!props){
      const S=w.Shape(9000),B=KINDS[k].bulbs,put=(x,y,z,n,f)=>{
        if(k=='xmas'){const h=n%4?5:11,r=h*.34;S.cone(x,y-.5,z,.3,.25,h*.3,5,'#5b3f33');for(let q=0;q<3;q++)S.cone(x,y+h*(.16+q*.24),z,r*(1-q*.27),.02,h*.42,9,q%2?'#2c7a4b':'#256b41');S.k=1;for(let q=0;q<18;q++){const a=q*2.4,e=q/18,R=r*(1-e*.86);S.ball(x+cos(a)*R,y+h*(.2+e*.7),z+sin(a)*R,.17+h*.012,1,B[q%4],B[q%4],5)}S.ball(x,y+h*1.08,z,.42+h*.02,1,'#ffe14a','#ffc62e',5);S.k=0}
        else if(k=='spook'){const s=n%4?1.1:2.6;orb(S,x,y+s*.72,z,s,s*.78,21,6,v=>v<.4?'#e0720f':'#ff952e',.14);S.cone(x,y+s*1.4,z,s*.12,s*.08,s*.45,5,'#4d7a35');face(S,x,y+s*.72,z,s,f)}
        else if(k=='egg'){const s=n%4?1.2:2.8;orb(S,x,y+s*1.12,z,s*.86,s*1.2,12,9,v=>v>.42&&v<.58?'#ffffff':B[(n+floor(v*4.5))%4],0,.16)}
        else{const s=n%4?1:2.2;for(let q=0;q<3;q++){const X=x+(q-1)*s*1.3,Y=y+s*(4+q%2);S.cone(x,y,z,.03,.03,Y-y,3,'#e8e8ee',X-x);S.ball(X,Y,z,s,1.05,B[(n+q)%4],B[(n+q)%4],9)}}};
      /* in squares of 600 metres, so only what is near gets drawn */
      const cells=new Map(),keep=(x,...a)=>{const k=floor(x/600)+','+floor(a[1]/600);(cells.get(k)||cells.set(k,[]).get(k)).push([x,...a])};
      let n=0;for(const r of w.roads){if(r.kind=='runway')continue;const step=r.street?24:44,off=r.w/2+(r.street?1.9:3.1);for(let i=r.street?n%2?4:8:9+n%7;i<r.x.length-4;i+=step){const e=n%2?1:-1,x=r.x[i]-r.tz[i]*off*e,z=r.z[i]+r.tx[i]*off*e,y=w.floorAt(x,z).y;const q=Land.push(x,z,y+.6,1.4,()=>{},()=>true);if(y>.3&&abs(y-r.y[i])<3&&q[0]==x&&q[1]==z)keep(x,y,z,n,Math.atan2(-r.tz[i]*.8+r.tx[i]*-e,-r.tx[i]*.8+r.tz[i]*e));n++}}
      props=new T.Group();props.mat=w.surface();props.mat.side=2;for(const l of cells.values()){S.clear();for(const a of l)put(...a);props.add(new T.Mesh(S.done(),props.mat))}w.scene.add(props);
    }
    for(const m of props.children){const b=m.geometry.boundingSphere;m.visible=(b.center.x-cam.position.x)**2+(b.center.z-cam.position.z)**2<(b.radius+[900,800,600,450][ECO])**2}
    if(KINDS[k].snow&&!calm){
      const N=ECO>1?260:520,R=34;if(!snow){const p=new Float32Array(N*3);for(let i=0;i<N*3;i++)p[i]=(random()-.5)*2*R;const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(p,3));snow=new T.Points(q,new T.PointsMaterial({color:'#ffffff',map:soft(T),size:.24,transparent:true,opacity:.9,depthWrite:false}));snow.frustumCulled=false;w.scene.add(snow)}
      const p=snow.geometry.attributes.position,a=p.array,c=cam.position,wrap=(v,m)=>m+((v-m+R)%(2*R)+2*R)%(2*R)-R;for(let i=0;i<a.length;i+=3){a[i]=wrap(a[i]+sin(w.clock+i)*.5*dt,c.x);a[i+1]=wrap(a[i+1]-(1.7+i%5*.25)*dt,c.y);a[i+2]=wrap(a[i+2]+cos(w.clock+i)*.5*dt,c.z)}p.needsUpdate=true;
    }
    if(now[2]&&!calm){
      const N=90;if(!boom){const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));boom={m:new T.Points(q,new T.PointsMaterial({map:soft(T),blending:T.AdditiveBlending,size:5.5,transparent:true,depthWrite:false,sizeAttenuation:true,fog:false})),t:9,d:[],at:[0,0,0]};boom.m.frustumCulled=false;w.scene.add(boom.m)}
      const b=boom;b.t+=dt;if(b.t>2.1){b.t=0;const a=random()*7,r=150+random()*160;b.at=[w.me.x+cos(a)*r,w.me.y+70+random()*50,w.me.z+sin(a)*r];b.d=Array.from({length:N},()=>{const u=random()*2-1,q=random()*7,s=sqrt(1-u*u);return [cos(q)*s,u,sin(q)*s]});b.m.material.color.set(pick(COL))}
      const e=1-(1-min(1,b.t/1.5))**3,p=b.m.geometry.attributes.position;b.d.forEach((v,i)=>p.setXYZ(i,b.at[0]+v[0]*34*e,b.at[1]+v[1]*34*e-9*b.t*b.t,b.at[2]+v[2]*34*e));p.needsUpdate=true;b.m.material.opacity=clamp(2-b.t,0,1);
    }
  }
  function clearIsland(){if(props){props.removeFromParent();for(const m of props.children)m.geometry.dispose();props.mat.dispose()}for(const m of[snow,boom?.m])if(m){m.parent?.remove(m);m.geometry.dispose();m.material.dispose()}dot?.dispose();snow=props=boom=dot=null}

  /* ---------- the menu: a string of lights under the sign, and the present ---------- */
  function dress(){
    const k=id(),r=document.documentElement;if(k)r.dataset.holi=k;else delete r.dataset.holi;$('garland')?.remove();if(!k)return;const B=KINDS[k].bulbs,P=[];let line='M0 4';
    for(let s=0;s<4;s++){line+=`Q${s*100+50} 34 ${s*100+100} 4`;for(let j=0;j<5;j++){const u=(j+.5)/5;P.push([s*100+u*100,4+60*u*(1-u),B[(j+s*5)%4]])}}
    const shape=(x,y,c,i)=>k=='love'?`<path transform="translate(${x} ${y+7})" d="M0 6C-11-2-6-9 0-4C6-9 11-2 0 6z" fill="${c}"/>`:k=='egg'?`<ellipse cx="${x}" cy="${y+7}" rx="5.500" ry="7.500" fill="${c}"/><path d="M${x-5} ${y+7}l2.500-2 2.500 2 2.500-2 2.500 2" stroke="#fff" fill="none" stroke-width="1.500"/>`:k=='spook'&&i%2?`<ellipse cx="${x}" cy="${y+7}" rx="7.500" ry="6" fill="#ff8a1f"/><path d="M${x-4} ${y+6}l2-3 2 3zM${x+4} ${y+6}l-2-3-2 3zM${x-4} ${y+8.5}h8l-2 2h-4z" fill="#3a1a00"/>`:`<path d="M${x-2} ${y}h4v3h-4z" fill="#2b303a"/><ellipse cx="${x}" cy="${y+8}" rx="4.600" ry="6.500" fill="${c}"/>`;
    const d=h('div',{id:'garland','aria-hidden':'true'});d.innerHTML=`<svg viewBox="-8 0 416 40"><path d="${line}" fill="none" stroke="#2b303a" stroke-width="2.500"/>${[0,1,2].map(q=>`<g class="b${q}">${P.map((p,i)=>i%3==q?shape(...p,i):'').join('')}</g>`).join('')}</svg>`;$('hall').append(d);
  }
  const key=()=>day()&&now[0]+now[1],ready=()=>!!id()&&Save.hol!=key();
  function card(){
    if(!id())return null;const k=K(),got=!ready();
    return h('section',{class:'sign holi',style:`--c:${k.bg};--k:#fff`},h('h2',{},now[2]?'Happy New Year':k.name),h('p',{},got?'You opened your present. Have fun!':'There is a present for you.'),got?null:h('button',{class:'cta',onclick:press(()=>{if(!ready())return;Save.hol=key();addCoins(k.gift);keep(1);paint();cheer(`${num(k.gift)} coins added`);Sound.cash()})},'Open it ',coin(),num(k.gift)));
  }
  return {side,sky,island,clearIsland,dress,card,on,get id(){return id()},get ready(){return ready()},get snow(){return K()?.snow||0},get tune(){return K()?.tune||'menu'},test:{west,east,force(k,fire){read=1e12;now=k?[k,2026,!!fire]:null;dress()}}};
})();
