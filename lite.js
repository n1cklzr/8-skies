/* LITE: how the road is drawn on slower phones (levels 2 to 4). It looks the same as the full version, but takes a fraction of the work:
   far scenery and traffic are drawn once as small pictures and reused until they would look different, and the ground is laid in long pieces. */
'use strict';

/* ---------- measures how much room a drawing needs, by pretending to draw it ---------- */
const TAPE=(()=>{
  let x0,y0,x1,y1,m=[1,0,0,1,0,0],path=[],pile=[];
  const pt=(x,y)=>{const X=m[0]*x+m[2]*y+m[4],Y=m[1]*x+m[3]*y+m[5];path.push(X,Y)},box=(x,y,w,h)=>{pt(x,y);pt(x+w,y);pt(x,y+h);pt(x+w,y+h)};
  const keep=(pad=0)=>{for(let i=0;i<path.length;i+=2){const x=path[i],y=path[i+1];if(x-pad<x0)x0=x-pad;if(x+pad>x1)x1=x+pad;if(y-pad<y0)y0=y-pad;if(y+pad>y1)y1=y+pad}};
  const alone=(x,y,w,h,pad)=>{const p=path;path=[];box(x,y,w,h);keep(pad);path=p},blend={addColorStop(){}};
  const t={globalAlpha:1,lineWidth:1,fillStyle:'',strokeStyle:'',font:'',globalCompositeOperation:'source-over',
    reset(){x0=y0=1e9;x1=y1=-1e9;m=[1,0,0,1,0,0];path=[];pile=[]},get bounds(){return [x0,y0,x1,y1]},
    save(){pile.push(m.slice())},restore(){if(pile.length)m=pile.pop()},
    translate(x,y){m[4]+=m[0]*x+m[2]*y;m[5]+=m[1]*x+m[3]*y},scale(a,b){m[0]*=a;m[1]*=a;m[2]*=b;m[3]*=b},rotate(r){const c=cos(r),s=sin(r),[a,b,d,e]=m;m[0]=a*c+d*s;m[1]=b*c+e*s;m[2]=d*c-a*s;m[3]=e*c-b*s},
    beginPath(){path=[]},closePath(){},moveTo:pt,lineTo:pt,quadraticCurveTo(a,b,x,y){pt(a,b);pt(x,y)},bezierCurveTo(a,b,c,d,x,y){pt(a,b);pt(c,d);pt(x,y)},
    rect:box,roundRect:box,arc(x,y,r){box(x-r,y-r,r*2,r*2)},ellipse(x,y,a,b){const r=max(a,b);box(x-r,y-(b>a?b:a),r*2,r*2)},clip(){},
    fill(p){p instanceof Path2D?alone(0,0,32,32,0):keep()},stroke(p){p instanceof Path2D?alone(0,0,32,32,0):keep(t.lineWidth)},
    fillRect(x,y,w,h){alone(x,y,w,h,0)},drawImage(im,x,y,w=im.width,h=im.height){alone(x,y,w,h,0)},
    fillText(s,x,y){const z=parseFloat(t.font.split(' ')[1])||16;alone(x-s.length*z*.45,y-z*.7,s.length*z*.9,z*1.4,0)},measureText:s=>({width:s.length*8}),
    createLinearGradient:()=>blend,createRadialGradient:()=>blend,setLineDash(){}};
  return t;
})();

/* ---------- a picture of something, kept until it would look different ---------- */
const SPARE=[];let STAMPS=new Map(),BUDGET=0,MARGIN=0,DEEP=false,CARPICS=new WeakMap();
function forget(){for(const m of STAMPS.values())if(m.c&&SPARE.length<60)SPARE.push(m.c);STAMPS.clear();CARPICS=new WeakMap()}
/* paint is called with g pointing at the picture. X,Y: the point on the ground that the picture hangs from */
function snapPic(m,X,Y,s,paint,x0,y0,x1,y1){
  const real=g;
  if(x0===undefined){g=TAPE;TAPE.reset();try{paint()}finally{g=real}[x0,y0,x1,y1]=TAPE.bounds}
  x0=floor(max(x0,-W*.45))-1;y0=floor(max(y0,-H*.4))-1;x1=Math.ceil(min(x1,W*1.45))+1;y1=Math.ceil(min(y1,H*1.3))+1;
  m.s=s;m.none=x1-x0<3||y1-y0<3;if(m.none)return;
  const k=sharp*1.12,w=Math.ceil((x1-x0)*k),h=Math.ceil((y1-y0)*k);
  const c=m.c||(m.c=SPARE.pop()||document.createElement('canvas')),q=c.getContext('2d');
  /* the canvas only ever grows a little at a time, so it is seldom thrown away and made again */
  if(c.width<w||c.height<h||c.width>w*2+64||c.height>h*2+64){c.width=Math.ceil(w/32)*32;c.height=Math.ceil(h/32)*32}else{q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,c.width,c.height)}
  q.setTransform(k,0,0,k,-x0*k,-y0*k);q.globalAlpha=1;q.globalCompositeOperation='source-over';
  g=q;try{paint()}finally{g=real}
  m.x=(x0-X)/s;m.y=(y0-Y)/s;m.w=w/k/s;m.h=h/k/s;m.pw=w;m.ph=h;
}
const hang=(m,X,Y,s)=>{const x=X+m.x*s,w=m.w*s;if(x<W+20&&x+w>-20)g.drawImage(m.c,0,0,m.pw,m.ph,x,Y+m.y*s,w,m.h*s)};
/* the scenery of one slice of the road */
function stamp(o,seen,paint){
  let m=STAMPS.get(o.i);const s=o.s,e=P(0,0,o.z+16),dx=(e[0]-o.X)/s,dy=(e[1]-o.Y)/s,q=m?s/m.s:0,limit=[0,0,1.22,1.28,1.36][ECO];
  if(!m||m.id!=o.w.id||BUDGET>0&&(q>limit||q<.8||m.deep&&(abs(dx-m.dx)+abs(dy-m.dy))*s>2.5||abs(o.X-m.X)>90&&m.cut)){
    if(!m)STAMPS.set(o.i,m={});BUDGET--;DEEP=false;MARGIN=120;g.globalAlpha=1;
    try{snapPic(m,o.X,o.Y,s,paint)}finally{MARGIN=0}
    m.id=o.w.id;m.dx=dx;m.dy=dy;m.X=o.X;m.deep=DEEP;m.cut=true;
  }
  if(!m.none){g.globalAlpha=seen;hang(m,o.X,o.Y,s);g.globalAlpha=1}
}
function sweep(n0){for(const [i,m] of STAMPS)if(i<n0||i>n0+VIEW){if(m.c&&SPARE.length<60)SPARE.push(m.c);STAMPS.delete(i)}}

/* one car in the traffic. Most of it moves with you, so its picture lasts for many frames */
function drawCarPic(c,paint){
  const {x,z}=c,r=z-cz,l=c.l||4.4;if(c.on||c.cop||c.tag||r<4)return paint();
  const p=P(x,0,z),e=P(x,0,z+l),s=p[2],dx=(e[0]-p[0])/s,dy=(e[1]-p[1])/s,lean=(cx-x)/r;let m=CARPICS.get(c);
  const blink=(c.blink>0||c.to!=c.lane&&c.to!=null)&&CLOCK*5%2<1,tun=ambience(z),key=(blink?1:0)+(NITE>.4?2:0)+(tun?4:0)+(wx.rain>.2?8:0)+round(AMB*10)*16+(c.dead?4096:0);
  if(!m)CARPICS.set(c,m={rest:0});
  if(m.rest>0){m.rest--;return paint()}
  const q=m.s?s/m.s:0,off=m.s?(abs(dx-m.dx)+abs(dy-m.dy)+abs(lean-m.lean)*1.4)*s:99;
  if(!m.s||m.key!==key||q>(s>26?1.07:1.16)||q<.87||off>1.7){
    /* a car whose looks change every frame is quicker to draw directly for a while */
    if(m.s&&FRAME-m.at<4){m.rest=12;m.s=0;return paint()}
    const hw=c.w/2,night=NITE>.4?.9:.35,big=1.12;g.globalAlpha=1;
    CLEAR1=true;try{snapPic(m,p[0],p[1],s,paint,min(p[0],e[0])-(hw+night+.2)*s*big,min(p[1],e[1])-(l>9?4.4:2.5)*s,max(p[0],e[0])+(hw+night+.45)*s*big,p[1]+(NITE>.3&&wx.rain>.2?3:.7)*s)}finally{CLEAR1=false}
    m.key=key;m.dx=dx;m.dy=dy;m.lean=lean;m.at=FRAME;
  }
  if(!m.none){g.globalAlpha=clear(z)*(c.veil??1);hang(m,p[0],p[1],s);g.globalAlpha=1}
}
let FRAME=0,CLEAR1=false;

/* spinning coins: twelve pictures, made once */
let COINPICS=null;
function coinPic(c,p,q,s,t){
  if(!COINPICS){COINPICS=[];for(let n=0;n<=11;n++){const k=document.createElement('canvas');k.width=76;k.height=92;const real=g;g=k.getContext('2d');g.setTransform(44,0,0,44,38,34);const t=n/11;
    try{g.fillStyle='rgba(20,10,30,.28)';g.beginPath();g.ellipse(0,1,.5*t+.02,.14,0,0,7);g.fill();const e=(c,r,x)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,0,r*max(t,.12),r,0,0,7);g.fill()};
      e('#b8790a',.68,.08);e('#ffc62e',.68,0);g.strokeStyle='#a86a06';g.lineWidth=.12;for(const [y,r] of[[-.2,.15],[.18,.2]]){g.beginPath();g.ellipse(0,y,r*max(t,.12),r,0,0,7);g.stroke()}}finally{g=real}COINPICS.push(k)}}
  g.globalAlpha=clear(c.z);const k=s/44;g.drawImage(COINPICS[round(t*11)],p[0]-38*k,p[1]-34*k,76*k,92*k);g.globalAlpha=1;
}

/* ---------- the ground, laid in long pieces that follow every bend ---------- */
function groundLite(n0,j0,j1){
  const A=secs[j0],{w}=A,d=w.d,z0=(n0+j0)*SEG,tun=inTunnel(z0),r=max(0,(n0+(j0+j1)/2)*SEG-cz),t=clamp(r/(VIEW*SEG),0,1),thick=tun?0:wx.fog*.97*clamp((r-12)/165,0,1)**.75,fog=1-(1-t*t)*(1-thick);
  const haze=tun?[74,58,50]:S.low,up=(c,k)=>c.map(v=>min(255,v*(1+k))),col=(c,k=0)=>css(mix(k?up(c,k):c,haze,fog)),hx=(h,k)=>col(hex(h),k),near=r<76;
  const at=(k,x,y=0)=>{const p=secs[k].p;return [p[0]+x*p[2],p[1]-y*p[2]]},side=(k,m,n)=>(m<0?secs[k].L:secs[k].R)[n];
  /* a ribbon between two lines that run along the road */
  const trace=(f,h,a=j0,b=j1)=>{for(let k=a;k<=b;k++){const p=f(k),y=k==b?p[1]-1:p[1];k==a?g.moveTo(p[0],y):g.lineTo(p[0],y)}for(let k=b;k>=a;k--){const p=h(k);g.lineTo(p[0],k==b?p[1]-1:p[1])}g.closePath()};
  const ribbon=(c,f,h)=>{g.fillStyle=c;g.beginPath();trace(f,h);g.fill()},many=(c,f)=>{g.fillStyle=c;g.beginPath();f();g.fill()};
  if(tun){
    ['#8b8f95','#5f636c','#42454f','#575b64','#7d8187'].forEach((c,n)=>ribbon(hx(c),k=>at(k,...TUBE[n]),k=>at(k,...TUBE[n+1])));
    many(hx('#c9ccd0'),()=>{for(const m of[-1,1])trace(k=>at(k,m*9.35,1.1),k=>at(k,m*9.35,1.7))});
    many(hx('#ffd79a',.1),()=>{for(let k=j0;k<j1;k++)if((n0+k)%3==0)for(const m of[-1,1])trace(q=>at(q,m*8.4,8.9),q=>at(q,m*7.2,10.3),k,k+1)});
    ribbon(hx('#6f7278'),k=>at(k,-9.4),k=>at(k,9.4));
  }else for(const [c0,c1,c2,sea,m] of[[d.l0,d.l1,d.l2,d.sl,-1],[d.r0,d.r1,d.r2,d.sr,1]]){
    ribbon(sea>.5?css(mix(c0,haze,1-(1-t*t*.5)*(1-thick))):col(c0),k=>side(k,m,0),k=>side(k,m,1));
    if(sea>.6&&w.f<.5&&!wx.rain&&t>.06){                /* the sun on the water */
      const X=W*WORLDS[w.id].sx-b1*F,sp=(8+46*(1-t))*(w.id==BRIDGE?1:w.id==COAST?.75:.5)*(W/390)**.5;g.fillStyle=css(w.id==BRIDGE?[255,226,150]:d.sun);g.globalAlpha=.5*(1-wx.fog)*(1-wx.dark);
      for(let k=j0;k<j1;k+=2){const M=m<0?secs[k].L:secs[k].R,y=M[0][1],lo=min(M[0][0],M[1][0]),hi=max(M[0][0],M[1][0]);for(let j=0;j<2;j++){const u=(hash((n0+k)*7.7+j*3.1+floor(CLOCK*3+j*.4)*(calm?0:.37))-.5)*2,x=X+u*sp,l=(2+7*(1-t))*(1-abs(u)*.6)*1.4;if(x-l>lo&&x+l<hi)g.fillRect(x-l,y-1,l*2,max(1,2.1*(1-t)))}}g.globalAlpha=1}
    if(d.strata>.5){const T=[0,.16,.3,.52,.68,1],K=[.12,-.14,.05,-.2,.02],S2=(k,u)=>{const a=side(k,m,1),b=side(k,m,2);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]};for(let j=0;j<5;j++)ribbon(col(c1,K[j]),k=>S2(k,T[j]),k=>S2(k,T[j+1]))}
    else ribbon(col(c1),k=>side(k,m,1),k=>side(k,m,2));
    ribbon(col(c2,.015),k=>side(k,m,2),k=>at(k,m*EDGE));
    if(w.id==COAST&&w.f==0&&m<0){const o=k=>1.2+sin(CLOCK*1.3+(n0+k)*SEG/14)*.8,e=(k,x)=>{const q=side(k,m,1);return [q[0]+x*secs[k].p[2],q[1]]};if(near)ribbon('rgba(130,215,210,.45)',k=>e(k,-o(k)-5),k=>e(k,-o(k)));ribbon('rgba(255,255,255,.75)',k=>e(k,-o(k)),k=>e(k,.7))}
  }
  const wet=tun?0:wx.rain,rd=wet>.04?mix(mix(d.road,[18,22,32],.2*wet),S.mid,wet*(.06+.36*t)):d.road;
  ribbon(col(rd,.2),k=>at(k,-EDGE),k=>at(k,EDGE));ribbon(col(rd,.017),k=>at(k,-6.95),k=>at(k,6.95));
  if(near){
    many(col(rd,-.055),()=>{for(const l of LANES)for(const m of[-.92,.92])trace(k=>at(k,l+m-.3),k=>at(k,l+m+.3))});
    /* every other stretch is a touch lighter, so you feel the speed */
    many('rgba(255,255,255,.028)',()=>{for(let k=j0;k<j1;k++)if((n0+k>>1)&1){if(tun){trace(q=>at(q,-9.4),q=>at(q,9.4),k,k+1);continue}
      const a=secs[k],b=secs[k+1];g.moveTo(...a.L[1]);for(const p of[a.L[2],at(k,-EDGE),at(k,EDGE),a.R[2],a.R[1]])g.lineTo(p[0],p[1]);for(const p of[b.R[1],b.R[2],at(k+1,EDGE),at(k+1,-EDGE),b.L[2],b.L[1]])g.lineTo(p[0],p[1]);g.closePath()}});
    if(r<56)many(d.night>.5||tun?'#fff3c4':'#dfe3e8',()=>{for(let k=j0;k<j1;k++)if((n0+k)%3==1)for(const x of[-2.15,2.15]){const q=at(k,x),u=max(.7,.07*secs[k].p[2]);g.rect(q[0]-u,q[1]-u*.7,u*2,u*.9)}});
  }
  /* pools of light under the lamps */
  if((tun||d.night>.6&&w.id!=DESERT)&&fog<.8){
    const lit=1-fog,wash=(c,f)=>{const y0=secs[j0].p[1],y1=secs[j1].p[1];if(y0-y1<2)return;const v=g.createLinearGradient(0,y0,0,y1),n=near?4:2;for(let q=0;q<=n;q++){const k=j0+(j1-j0)*q/n,u=k|0,a=secs[u].p[1],b=secs[min(j1,u+1)].p[1];v.addColorStop(clamp((y0-(a+(b-a)*(k-u)))/(y0-y1),0,1),`rgba(${c},${(f((n0+k)*SEG)*lit).toFixed(3)})`)}ribbon(v,k=>at(k,-EDGE),k=>at(k,EDGE))};
    if(tun)wash('255,205,130',v=>.05+.13*(.5+.5*cos(v/12*2*PI)));
    else{wash('255,205,130',v=>r<130?.17*(.5+.5*cos((v-(w.id==HARBOUR?16:0))/32*2*PI))**2:.064);
      if(w.id==HARBOUR&&w.f<.5&&r<130)for(const [c,n] of[['255,95,168',1],['69,208,255',-1]])wash(c,v=>{const u=(((v-START[ROUTE.indexOf(HARBOUR)]+100)%200)+200)%200-100,k=u*n;return k<0&&k>-60?.24*(1+k/60)**2:k>=0&&k<16?.24*(1-k/16)**2:0})}
  }
  many(col(d.line),()=>{for(const x of[-6.6,6.6])trace(k=>at(k,x-.08),k=>at(k,x+.08));for(let k=j0;k<j1;k++)if((n0+k)%3==0)for(const x of ROAD.two?[2.15]:[-2.15,2.15])trace(q=>at(q,x-.1),q=>at(q,x+.1),k,k+1)});
  if(ROAD.two)many(hx('#ffc72e'),()=>{for(const x of[-2.33,-1.97])trace(k=>at(k,x-.09),k=>at(k,x+.09))});
  if(!tun)for(const [on,m] of[[d.rl,-1],[d.rr,1]])if(on>.5){
    if(near)many(col(d.rail,-.35),()=>{for(let k=j0;k<j1;k++)if((n0+k)%2==0){const p=secs[k].p,a=p[0]+m*(EDGE-.04)*p[2];g.rect(a,p[1]-.75*p[2],m*.16*p[2],.75*p[2])}});
    ribbon(col(d.rail),k=>at(k,m*EDGE,.92),k=>at(k,m*EDGE,.5))}
}
function layRoadLite(n0,after){
  FRAME++;BUDGET=ECO>3?2:3;if(FRAME%30==0)sweep(n0);
  const long=wx.fog>.15?4:8;let end=VIEW;
  for(let j=VIEW-1;j>=0;j--){
    const i=n0+j;
    if(j==end-1){
      const span=j>=(wx.fog>.15?40:18)?long:4;let a=max(0,floor(i/span)*span-n0);const T=inTunnel(i*SEG),w=secs[j].w.id;
      for(let k=a;k<j;k++)if(inTunnel((n0+k)*SEG)!=T||secs[k].w.id!=w){a=j;break}
      groundLite(n0,a,end);end=a;
    }
    strip(i,secs[j],secs[j+1],null);after(i);
  }
}
