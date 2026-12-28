/* THE WORLD: road shape, eight worlds, weather, cameras, scenery, and how every car is drawn. */
'use strict';
const cv=GPU.init(el('c'));let g=GPU.on?GPU.pen:cv.getContext('2d',{alpha:false});      /* g is where things are drawn: the screen, or for a moment a small picture (see lite.js) */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const {sin,cos,abs,min,max,floor,round,random,sign,PI}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)), pick=a=>a[floor(random()*a.length)];
const hash=n=>{const s=sin(n*127.1+11.7)*43758.5453;return s-floor(s)};
const LANES=[-4.3,0,4.3], EDGE=8.2, SEG=4, VIEW=80;

/* ================= THE WORLDS =================
   L and R are the ground beside the road, from far to near.
   Each point is [distance from road centre, height, sea-level lock, wobble sideways, wobble in height] */
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const world=(name,tag,c,n)=>({name,tag,...n,...Object.fromEntries(Object.entries(c).map(([k,v])=>[k,hex(v)]))});
const FLAT={stars:0,snow:0,strata:0,sl:0,sr:0,rl:0,rr:0};
const WORLDS=[
 world('White village coast','#4fb9d3',{top:'#1f86c2',mid:'#7cc9dc',low:'#fdebc8',sun:'#fffdf0',cloud:'#ffffff',mist:'#dfe8ea',l0:'#1c8fb0',l1:'#f7e6bd',l2:'#f1d49b',r0:'#a3a860',r1:'#bfb266',r2:'#dcc68e',road:'#6b6670',line:'#fffaf0',rail:'#eee9df'},
  {...FLAT,L:[[900,-9,1,0,0],[26,-9,1,3,0],[16,-3,.3,1.5,.4]],R:[[500,34,0,0,3],[62,13,0,6,4],[12,.3,0,.5,.2]],light:1,night:0,sl:1,rl:1,sx:.3,sy:.5,sz:.075}),
 world('Red span bridge','#f0703e',{top:'#46407f',mid:'#d9606a',low:'#ffcb78',sun:'#fff2c0',cloud:'#ffb59a',mist:'#e7b9a6',l0:'#a1566f',l1:'#7a3f55',l2:'#a83226',r0:'#a1566f',r1:'#7a3f55',r2:'#a83226',road:'#574d60',line:'#ffe9cf',rail:'#d8432e'},
  {...FLAT,L:[[900,-26,1,0,0],[10.6,-26,1,0,0],[10.5,-1.6,0,0,0]],R:[[900,-26,1,0,0],[10.6,-26,1,0,0],[10.5,-1.6,0,0,0]],light:.95,night:.3,stars:.15,sl:1,sr:1,rl:1,rr:1,sx:.5,sy:.84,sz:.12}),
 world('Midnight city','#3d6fae',{top:'#07101f',mid:'#15324a',low:'#b56a52',sun:'#f4f1de',cloud:'#33435c',mist:'#6d6a76',l0:'#1a2430',l1:'#222c38',l2:'#4a4e58',r0:'#1a2430',r1:'#222c38',r2:'#4a4e58',road:'#2e323d',line:'#e9e2cf',rail:'#7d8794'},
  {...FLAT,L:[[500,0,0,0,0],[70,0,0,0,0],[13.5,.2,0,0,0]],R:[[500,0,0,0,0],[70,0,0,0,0],[13.5,.2,0,0,0]],light:.62,night:1,stars:1,sx:.62,sy:.34,sz:.05}),
 world('Snow pass','#e6eefb',{top:'#2f67a8',mid:'#9cc6e8',low:'#ffdccb',sun:'#fff6e6',cloud:'#ffffff',mist:'#eef3fa',l0:'#b9cce6',l1:'#d5e2f3',l2:'#f3f7fc',r0:'#dfe9f6',r1:'#a3b3cd',r2:'#f3f7fc',road:'#565d6c',line:'#ffffff',rail:'#8b5a3c'},
  {...FLAT,L:[[900,-34,0,0,0],[44,-24,0,5,5],[12.5,-.6,0,.8,.4]],R:[[400,62,0,0,8],[36,24,0,5,9],[13,2.2,0,1,1]],light:1,night:0,snow:1,rl:1,sx:.36,sy:.66,sz:.07}),
 world('Red canyon','#c2542e',{top:'#1878bd',mid:'#79c4e2',low:'#ffe3b5',sun:'#fffbe8',cloud:'#ffffff',mist:'#e9c9a4',l0:'#c9683c',l1:'#c2542e',l2:'#dc9657',r0:'#c9683c',r1:'#bd4f2b',r2:'#dc9657',road:'#6d5c5a',line:'#fff3d6',rail:'#b98a5e'},
  {...FLAT,L:[[400,40,0,0,10],[31,17,0,4,14],[17,.8,0,2,.6]],R:[[400,44,0,0,8],[26,20,0,4,15],[14.5,1,0,1.5,.7]],light:1,night:0,strata:1,sx:.6,sy:.42,sz:.07}),
 world('Deep jungle','#3f9a4c',{top:'#2f8c86',mid:'#97d0ac',low:'#f3efc0',sun:'#fffbe0',cloud:'#f6fbe6',mist:'#d9e6cc',l0:'#2c6446',l1:'#3d7c42',l2:'#a5673a',r0:'#2a5f45',r1:'#3b7640',r2:'#a5673a',road:'#5f5b58',line:'#f6f0d0',rail:'#7a5a3a'},
  {...FLAT,L:[[500,16,0,0,6],[42,5,0,6,4],[13,.3,0,1,.4]],R:[[500,48,0,0,9],[46,18,0,6,8],[13,.9,0,1,.6]],light:1,night:0,sx:.34,sy:.44,sz:.075}),
 world('Desert at night','#5a6fc0',{top:'#040819',mid:'#142a5c',low:'#5b78a6',sun:'#fff6dc',cloud:'#2c4272',mist:'#6a6f80',l0:'#33426a',l1:'#46578a',l2:'#5d6b98',r0:'#33426a',r1:'#46578a',r2:'#5d6b98',road:'#2a3047',line:'#e3e8f6',rail:'#8e9ab5'},
  {...FLAT,L:[[600,15,0,0,9],[52,5,0,8,4],[12.5,.2,0,1,.4]],R:[[600,13,0,0,9],[48,5,0,8,5],[12.5,.2,0,1,.4]],light:.66,night:.9,stars:1.4,sx:.3,sy:.3,sz:.085}),
 world('Neon harbour','#e0569f',{top:'#090d22',mid:'#2b2352',low:'#96437c',sun:'#cfd6ff',cloud:'#343a66',mist:'#6a5880',l0:'#141c3e',l1:'#2a2f45',l2:'#4a4c5e',r0:'#191c2d',r1:'#242638',r2:'#4a4c5e',road:'#2a2b3a',line:'#dfe2f4',rail:'#7f88ab'},
  {...FLAT,L:[[900,-9,1,0,0],[14.3,-9,1,0,0],[14.2,-.3,0,0,0]],R:[[500,0,0,0,0],[80,0,0,0,0],[13.5,.2,0,0,0]],light:.62,night:1,sl:1,sx:.7,sy:.3,sz:.035})
];

/* ================= THE ROUTE: the worlds you have unlocked, joined into a loop ================= */
let ROUTE=[],START=[0],LAP=1,EASE=[],SKYEASE=[],TUBES=[];
const LENGTH=[1110,900,1200,1100,990,1050,1050,1050],mixed=new Map();
const needTunnel=(a,b)=>b==SNOW||a==CANYON||a==SNOW&&b==JUNGLE;
function buildRoute(open){
  ROUTE=ORDER.filter(w=>open.includes(w));START=[0];for(const w of ROUTE)START.push(START[START.length-1]+LENGTH[w]);LAP=START[START.length-1];
  const next=i=>ROUTE[(i+1)%ROUTE.length];TUBES=[];mixed.clear();
  EASE=ROUTE.map((w,i)=>needTunnel(w,next(i))?100:w==SNOW||w==JUNGLE?160:120);SKYEASE=ROUTE.map((w,i)=>needTunnel(w,next(i))?100:420);
  ROUTE.forEach((w,i)=>{if(needTunnel(w,next(i)))TUBES.push(START[i+1])});
}
const lapPos=z=>(((z+110)%LAP)+LAP)%LAP;
let LONG=null;                                           /* an extra tunnel for a police chase: from here to there */
const inTunnel=z=>{if(LONG&&z>=LONG[0]&&z<LONG[1])return true;const u=lapPos(z);for(const b of TUBES)if(u>=b-100&&u<b+100||b==LAP&&u<100)return true;return false};
const worldStart=w=>START[max(0,ROUTE.indexOf(w))];
const blend=(a,b,f)=>typeof a=='number'?a+(b-a)*f:Array.isArray(a)?a.map((v,i)=>blend(v,b[i],f)):typeof a=='string'?(f<.5?a:b):Object.fromEntries(Object.keys(a).map(k=>[k,blend(a[k],b[k],f)]));
/* what the land looks like at a point: a and b are neighbouring worlds, f how far one has faded into the other */
function where(z,ease){
  const u=lapPos(z);let k=0;while(u>=START[k+1])k++;
  let f=clamp((u-START[k+1]+ease[k])/ease[k],0,1);f=round(f*f*(3-2*f)*24)/24;
  const a=ROUTE[k],b=ROUTE[(k+1)%ROUTE.length],id=(a*10+b)*100+f*24;
  if(!mixed.has(id))mixed.set(id,f==0?WORLDS[a]:blend(WORLDS[a],WORLDS[b],f));
  return {a,b,f,d:mixed.get(id),id:f<.5?a:b,loc:f<.5?u-START[k]:u-START[k+1],u};
}
buildRoute(openWorlds());

/* ================= WEATHER ================= */
const SKIES={clear:{rain:0,fog:0,dark:0,grip:1,pay:0},rain:{rain:.65,fog:.22,dark:.42,grip:.84,pay:.2},fog:{rain:0,fog:1,dark:.12,grip:.96,pay:.2},storm:{rain:1,fog:.4,dark:.72,grip:.72,pay:.5}};
const wx={kind:'clear',rain:0,fog:0,dark:0,grip:1,pay:0,flash:0,boom:0};
function skyName(w,k=wx.kind){return k=='clear'?'Clear':w==SNOW?{rain:'Heavy snow',fog:'Freezing fog',storm:'Blizzard'}[k]:w==DESERT?{rain:'Desert rain',fog:'Dust haze',storm:'Sandstorm'}[k]:{rain:'Rain',fog:'Fog',storm:'Storm'}[k]}
function weather(dt,w){
  let k=wx.kind;if(w==HARBOUR&&(k=='clear'||k=='fog'))k='rain';
  const t=SKIES[k],e=dt?min(1,dt*.55):1;for(const p of['rain','fog','dark','grip','pay'])wx[p]+=(t[p]-wx[p])*e;
  wx.flash=max(0,wx.flash-dt*3.2);
  if(k=='storm'&&w!=SNOW&&w!=DESERT&&dt&&random()<dt*.16){wx.flash=calm?.25:1;wx.boom=.3+random()*.9}
  if(wx.boom>0&&(wx.boom-=dt)<=0)Sound.thunder();
}

/* ================= ROAD SHAPE: smooth waves, so it never ends ================= */
const bend=z=>60*sin(z/220)+22*sin(z/97), dBend=z=>60/220*cos(z/220)+22/97*cos(z/97);
const curve=z=>-60/48400*sin(z/220)-22/9409*sin(z/97);
const hill=z=>4*sin(z/150)+1.5*sin(z/70), dHill=z=>4/150*cos(z/150)+1.5/70*cos(z/70);

/* ================= CAMERA: turns a 3D point into a screen point ================= */
const CAMS={far:{name:'Far',back:10,hor:.385,at:.7,lag:.78,lo:3.6,hi:8,f:.95},close:{name:'Close',back:6.4,hor:.41,at:.75,lag:.9,lo:2.4,hi:4.6,f:.95},hood:{name:'Bonnet',hood:1,hor:.45,lag:1,f:.92}};
const ECHO=document.createElement('canvas');let TONGUES=null,F0=300,BACK=10,FAST=0,BURN=0,LENS=0;                   /* how fast it looks: 0 to 1, nitro 0 to 1, and how far the lens has opened */
let W,H,F,HOR,CAMH,CAM=CAMS.far,NOSE={},sharp=1,lite=false;
/* how much is left out for slower phones. 0: nothing, 1: softer picture and less far away, 2: fewer effects too, 3: fewer still, 4: as light as it gets */
let ECO=0,SIGHT=VIEW;
/* points drawn for each point of the page: on the graphics chip, and when painting on a plain canvas */
const SHARPS={low:d=>min(d,2)*.9,medium:d=>min(d,2),high:d=>min(d,2.5),ultra:d=>min(d,4)},PLAIN={low:[3,.9],medium:[2,1.15],high:[1,1.5],ultra:[0,2]};
function setEco(v){const d=devicePixelRatio||1,n=ECO=GPU.on?GRADE[v]:PLAIN[v][0];lite=!GPU.on&&n>1;SIGHT=GPU.on?VIEW:[VIEW,VIEW,64,56,46][n];sharp=GPU.on?SHARPS[v](d):min(d,PLAIN[v][1]);document.documentElement.classList.toggle('lite',lite)}
/* the size of the screen, taken from the picture itself: right after a phone is turned the browser can still name the old one */
const glassW=()=>cv.clientWidth||innerWidth,glassH=()=>cv.clientHeight||innerHeight;
function size(w=glassW(),h=glassH()){
  W=w;H=h;if(GPU.on)GPU.size(W,H,sharp);else{cv.width=W*sharp;cv.height=H*sharp;g.setTransform(sharp,0,0,sharp,0,0)}
  F=F0=min(W,H)*CAM.f;HOR=H*CAM.hor;BACK=CAM.back||0;
  if(CAM.hood){NOSE.dist??=1.2;CAMH=NOSE.y??=1.3}else CAMH=clamp((H*CAM.at-HOR)*CAM.back/F,CAM.lo,CAM.hi);
  Sky.fit(W,HOR,F,sharp);forget();
}
/* tells the studio how the road is being filmed, so your car is photographed from the same place */
function filmCar(c,cfg){
  if(!CAM.show)F=F0;
  const plain={...cfg,glow:''};
  if(CAM.hood){
    /* The eye sits low over the bonnet, as close behind the nose as it can while the crest of the bonnet still lies on `edge`.
       A steep bonnet would hide its own nose, so it is laid flatter first (tilt). */
    if(c.bike)NOSE={dist:.97,y:1.41,near:.25,dash:H,bike:1};   /* the eyes of the rider */
    const deck=curveOf(c.deck),edge=H-(H>560?.31:.27)*H,k=(edge-HOR)/F,K=(H-HOR)/F,len=c.L*(1-c.gh.z[3])-.1,at=s=>deck(1-s/c.L),
      a0=min(.3,len*.3),tilt=c.bike?0:max(0,(at(len)-at(a0))/(len-a0)-.2),top=s=>at(s)-tilt*s,S0=[...Array(25)].map((_,i)=>len*i/24);let best=c.bike?NOSE:null;
    if(!c.bike)for(let drop=.7;drop>=.2;drop-=.025){const y=top(len)+drop,dist=min(...S0.map(s=>s+(y-top(s))/k)),near=max(drop/K*.62,dist-len),dash=HOR+(y-top(min(len,dist-near)))/near*F-2;if(!best||dash>best.dash+1)best={dist,y,near,dash};if(dash>=H)break}
    NOSE=best;CAMH=NOSE.y;
    Studio.prepare(c,plain,{hood:1,dist:NOSE.dist,y:NOSE.y,W,F,up:H*.06,down:H-HOR,near:NOSE.near,tilt,sharp});
  }else Studio.prepare(c,plain,{back:CAM.back,y:CAMH,scale:F/CAM.back*sharp});
}
let cz=0,cx=0,camY=5,b0,b1,h0,h1;
function aim(x,z,l){cz=CAM.hood?z+l-NOSE.dist:z-BACK;cx=x*CAM.lag+(CAM.side||0);camY=CAMH*(CAM.hood?1:1-.3*LENS);b0=bend(cz);b1=dBend(cz);h0=hill(cz);h1=dHill(cz)}
function P(x,y,z){
  const R=GPU.rec;if(R)return [x*R.S+R.K*(z-R.z0),-y*R.S,R.S];                 /* being watched by roadmesh.js: plain metres */
  const r=max(z-cz,1.2),s=F/r;
  return [W/2+(bend(z)-b0-b1*r+x-cx)*s, HOR+(camY-(hill(z)-h0-h1*.7*r)-y)*s, s];
}
function poly(c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i++)i?g.lineTo(p[i][0],p[i][1]):g.moveTo(p[i][0],p[i][1]);g.closePath();g.fill()}
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const css=a=>`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`;
/* soft light: each colour is painted once as a small glow and then stamped wherever it is needed */
const GLOWS_={};
function glowOf(c){if(GLOWS_[c])return GLOWS_[c];const k=document.createElement('canvas');k.width=k.height=64;const q=k.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,c);r.addColorStop(.22,c+'a8');r.addColorStop(.55,c+'38');r.addColorStop(1,c+'00');q.fillStyle=r;q.fillRect(0,0,64,64);return GLOWS_[c]=k}
function glowAt(p,rx,c,a=.7,ry=rx){if(rx<.8)return;if(GPU.on)return g.glow(p[0],p[1],rx,ry,c,a);const o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(glowOf(c),p[0]-rx,p[1]-ry,rx*2,ry*2);g.globalAlpha=o}
/* how clearly something can be seen at a distance, given the weather */
const clear=z=>{if(CLEAR1)return 1;const r=z-cz;return clamp((1-r/(SIGHT*SEG))*7,0,1)*(1-wx.fog*.92*clamp((r-22)/150,0,1))};
let CLOCK=0;                                             /* seconds, for anything that moves by itself */

/* ================= SKY AND HORIZON (painted in sky.js) ================= */
/* clouds drain the colour out of the sky */
function weathered(d){
  if(wx.dark<.02&&wx.fog<.02)return d;
  const k=min(.92,wx.dark*1.25),dull=c=>{const l=(c[0]*.3+c[1]*.59+c[2]*.11)*.82;return mix(c,[l*.93,l,l*1.13],k)},m=mix(d.mist,dull(d.mist),wx.dark*.6),fogged=(c,f)=>mix(dull(c),m,wx.fog*f);
  return {...d,top:fogged(d.top,.35),mid:fogged(d.mid,.65),low:fogged(d.low,.9),cloud:dull(d.cloud),stars:d.stars*(1-wx.dark)*(1-wx.fog*.8)};
}
let S;
function backdrop(z,pan=-b1*F){const w=where(z+6,SKYEASE);S=weathered(w.d);Sky.draw(w.a,w.b,w.f,pan)}

/* ================= ONE SLICE OF THE WORLD ================= */
const ROAD={two:false,marks:new Map()};                  /* two: oncoming traffic on the left. marks: signs that a race puts over the road */
function slice(z){
  const w=where(z,EASE),d=w.d,p=P(0,0,max(z,cz+1.2)),n=.27*sin(z/23)+.18*sin(z/9.1+2)+.55*sin(z/170),hz=hill(z);
  const side=(a,m)=>a.map(([x,y,k,ax,ay])=>{const X=m*(x+ax*n),Y=y-k*hz+ay*n;return [p[0]+X*p[2],p[1]-Y*p[2],X,Y]});
  const L=side(d.L,-1),R=side(d.R,1);
  /* the land runs on for hundreds of metres; stop it just past the edge of the screen, which is far quicker to paint */
  for(const [q,e,m] of[[L,-40,-1],[R,W+40,1]])for(let i=0;i<2;i++){const a=q[i],b=q[i+1];if((a[0]-e)*m>0){const t=(b[0]-e)*m<0?(e-b[0])/(a[0]-b[0]):0;q[i]=[e,b[1]+(a[1]-b[1])*t,a[2],a[3]]}}
  return {w,p,z,L,R};
}
function heightAt(sec,x){
  const a=x<0?sec.L:sec.R,v=abs(x);let x0=EDGE,y0=0;
  for(let i=2;i>=0;i--){const X=abs(a[i][2]),Y=a[i][3];if(v<=X)return y0+(Y-y0)*clamp((v-x0)/(X-x0||1),0,1);x0=X;y0=Y}
  return y0;
}
const TUBE=[[-9.4,0],[-9.4,7.6],[-6,11.6],[6,11.6],[9.4,7.6],[9.4,0]], NEON=['#ff5fa8','#45d0ff','#ffd35c'];
const dashes=(i,quad,col,d)=>{if(i%3==0)for(const x of ROAD.two?[2.15]:[-2.15,2.15])quad(col(d.line),x-.1,x+.1)};
function ground(i,A,B,wide){
  const z=i*SEG,{w,p:a}=A,b=B.p,d=w.d,tun=inTunnel(z),r0=z-cz,t=clamp(r0/(VIEW*SEG),0,1),thick=tun?0:wx.fog*.97*clamp((r0-12)/165,0,1)**.75,fog=1-(1-t*t)*(1-thick);
  const haze=tun?[74,58,50]:S.low, up1=(c,k)=>[min(255,c[0]*(1+k)),min(255,c[1]*(1+k)),min(255,c[2]*(1+k))], col=(c,k=0)=>css(mix(k?up1(c,k):c,haze,fog));
  const hx=(h,k)=>col(hex(h),k);
  const at=x=>[a[0]+x*a[2],a[1]], up=x=>[b[0]+x*b[2],b[1]-1], quad=(c,l,r)=>poly(c,at(l),at(r),up(r),up(l));
  const sea1=1-(1-t*t*.5)*(1-thick),water=(c,k)=>css(mix(c.map(v=>v*(1+k)),haze,sea1)), alt=wide?.5:(i>>1)&1, lift=q=>[q[0],q[1]-1];
  if(tun){
    const A2=TUBE.map(([x,y])=>[a[0]+x*a[2],a[1]-y*a[2]]),B2=TUBE.map(([x,y])=>[b[0]+x*b[2],b[1]-y*b[2]]);
    ['#8b8f95','#5f636c','#42454f','#575b64','#7d8187'].forEach((c,j)=>poly(hx(c,(alt*2-1)*.05),A2[j],A2[j+1],B2[j+1],B2[j]));
    for(const m of[-1,1]){const v=(q,x,y)=>[q[0]+m*x*q[2],q[1]-y*q[2]];
      poly(hx('#c9ccd0'),v(a,9.35,1.1),v(a,9.35,1.7),v(b,9.35,1.7),v(b,9.35,1.1));
      if(i%3==0)poly(hx('#ffd79a',.1),v(a,8.4,8.9),v(a,7.2,10.3),v(b,7.2,10.3),v(b,8.4,8.9))}
    quad(hx('#6f7278'),-9.4,9.4);
  }else{
    const band=(M,N,j,c,k)=>poly(col(c,k),M[j],M[j+1],lift(N[j+1]),lift(N[j]));
    const rough=(hash(i*1.7)-.5)*.12;
    for(const [M,N,c0,c1,c2,sea,m] of[[A.L,B.L,d.l0,d.l1,d.l2,d.sl,-1],[A.R,B.R,d.r0,d.r1,d.r2,d.sr,1]]){
      if(sea>.5)poly(water(c0,alt*.025),M[0],M[1],lift(N[1]),lift(N[0]));else band(M,N,0,c0,rough*.6);
      if(sea>.6&&w.f==0&&fog<.8&&!(lite&&i&1))for(let j=0;j<3;j++){const u=hash(i*3.3+j*17);if(sin(CLOCK*1.6+u*40)>-.2){const x=m*(24+u*u*240),l=2+u*7,y=M[0][3],k=w.id==HARBOUR?4:1;
        poly(w.id==HARBOUR?hx(NEON[(i+j)%3],-.1):col(d.line,-.02),[a[0]+x*a[2],a[1]-y*a[2]],[a[0]+(x+l/k)*a[2],a[1]-y*a[2]],[a[0]+(x+l*.8/k)*a[2],a[1]-y*a[2]-max(.8,.3*a[2]*(b[2]/a[2])*.6*k)],[a[0]+(x+l*.2/k)*a[2],a[1]-y*a[2]-max(.8,.18*a[2]*k)])}}
      if(sea>.6&&w.f<.5&&!wx.rain&&t>.06){const X=W*WORLDS[w.id].sx-b1*F,k=w.id==BRIDGE?1:w.id==COAST?.75:.5,sp=(8+46*(1-t))*k*(W/390)**.5,y=M[0][1],lo=min(M[0][0],M[1][0]),hi=max(M[0][0],M[1][0]);
        for(let j=0;j<4;j++){const u=(hash(i*7.7+j*3.1+floor(CLOCK*3+j*.4)*(calm?0:.37))-.5)*2,x=X+u*sp,l=(2+7*(1-t))*(1-abs(u)*.6)*k*1.6;if(x-l<lo||x+l>hi)continue;g.globalAlpha=(.75-.45*abs(u))*(1-wx.fog)*(1-wx.dark);g.fillStyle=css(w.id==BRIDGE?[255,226,150]:d.sun);g.fillRect(x-l,y-max(.7,1.6*(1-t)),l*2,max(.9,1.9*(1-t)))}g.globalAlpha=1}
      if(d.strata>.5){
        const S2=(q,u)=>[q[1][0]+(q[2][0]-q[1][0])*u,q[1][1]+(q[2][1]-q[1][1])*u],T=[0,.16,.3,.52,.68,1],K=[.12,-.14,.05,-.2,.02];
        for(let j=0;j<5;j++)poly(col(c1,K[j]+rough),S2(M,T[j]),S2(M,T[j+1]),lift(S2(N,T[j+1])),lift(S2(N,T[j])));
      }else band(M,N,1,c1,sea>.5?0:rough);
      poly(col(c2,alt*.03),M[2],at(m*EDGE),up(m*EDGE),lift(N[2]));
      if(w.id==COAST&&w.f==0&&m<0){const o=1.2+sin(CLOCK*1.3+z/14)*.8,e=(q,x)=>[q[1][0]+x*(q===M?a[2]:b[2]),q[1][1]];
        poly('rgba(255,255,255,.75)',e(M,-o),e(M,.7),lift(e(N,.7)),lift(e(N,-o)));poly('rgba(130,215,210,.45)',e(M,-o-5),e(M,-o),lift(e(N,-o)),lift(e(N,-o-5)))}
    }
  }
  /* tarmac and markings; rain turns it into a dull mirror of the sky */
  const wetness=tun?0:wx.rain,rd=wetness>.04?mix(mix(d.road,[18,22,32],.2*wetness),S.mid,wetness*(.06+.36*t)):d.road,lit=1-fog;
  quad(col(rd,.2),-EDGE,EDGE);quad(col(rd,alt*.035),-6.95,6.95);
  if(r0<130){for(const l of LANES)for(const m of[-.92,.92])quad(col(rd,-.06),l+m-.3,l+m+.3);
    const p=hash(i*.37+3);if(!tun&&p>.93){const x=LANES[floor(p*997)%3]+(hash(i)-.5);quad(col(rd,-.13),x-.9,x+.9)}
    if(i%3==1&&r0<90){const c=d.night>.5||tun?'#fff3c4':'#dfe3e8';for(const x of ROAD.two?[-2.15,2.15]:[-2.15,2.15]){const q=at(x),k=max(.7,.07*a[2]);g.fillStyle=ROAD.two&&x<0?'#ffcf4a':c;g.fillRect(q[0]-k,q[1]-k*.7,k*2,k*.9)}}}

  /* lamps and neon light the road; each slice blends smoothly into the next */
  if(tun||d.night>.6&&w.id!=DESERT){
    const wash=(c,f2)=>{const p=f2(z)*lit,q=f2(z+SEG)*lit;if(p<.012&&q<.012)return;const v=g.createLinearGradient(0,a[1],0,b[1]-1);v.addColorStop(0,`rgba(${c},${p})`);v.addColorStop(1,`rgba(${c},${q})`);quad(v,-EDGE,EDGE)};
    if(tun)wash('255,205,130',v=>.05+.13*(.5+.5*cos(v/12*2*PI)));
    else{wash('255,205,130',v=>.17*(.5+.5*cos((v-(w.id==HARBOUR?16:0))/32*2*PI))**2);
      if(w.id==HARBOUR&&w.f<.5)for(const [c,n] of[['255,95,168',1],['69,208,255',-1]])wash(c,v=>{const u=(((v-START[ROUTE.indexOf(HARBOUR)]+100)%200)+200)%200-100,k=u*n;return k<0&&k>-60?.24*(1+k/60)**2:k>=0&&k<16?.24*(1-k/16)**2:0})}
  }
  if(!wide)dashes(i,quad,col,d);
  if(ROAD.two)for(const x of[-2.33,-1.97])quad(hx('#ffc72e'),x-.09,x+.09);
  for(const x of[-6.6,6.6])quad(col(d.line),x-.08,x+.08);
  if(!tun)for(const [on,m] of[[d.rl,-1],[d.rr,1]])if(on>.5){
    const r=(q,y)=>[q[0]+m*EDGE*q[2],q[1]-y*q[2]];
    if(i%2==0&&!wide)poly(col(d.rail,-.35),at(m*(EDGE+.12)),at(m*(EDGE-.04)),[a[0]+m*(EDGE-.04)*a[2],a[1]-.75*a[2]],[a[0]+m*(EDGE+.12)*a[2],a[1]-.75*a[2]]);
    poly(col(d.rail),r(a,.5),r(a,.92),r(b,.92),r(b,.5));
  }
}
/* the tools a painter gets for one spot beside the road, measured in metres. rec: set while the shapes are being kept instead of drawn.
   live(f) is for parts that move: f is asked again for every picture */
function easel(i,z,a,A,w,hx,col,seen,rec){
  const fat=rec?0:.5,o={i,z,X:a[0],Y:a[1],s:a[2],sec:A,col,hx,w,
    r(c,x,y,ww,h){g.fillStyle=c;g.fillRect(a[0]+x*a[2],a[1]-(y+h)*a[2],ww*a[2]+fat,h*a[2]+fat)},
    m(c,...p){poly(c,...p.map(q=>[a[0]+q[0]*a[2],a[1]-q[1]*a[2]]))},
    e(c,x,y,rx,ry){g.fillStyle=c;g.beginPath();g.ellipse(a[0]+x*a[2],a[1]-y*a[2],max(.1,rx*a[2]),max(.1,ry*a[2]),0,0,7);g.fill()},
    glow(c,x,y,rx,ry=rx,k=.7){glowAt([a[0]+x*a[2],a[1]-y*a[2]],rx*a[2],c,k,ry*a[2])},
    text(t,c,x,y,size,wide){if(size*a[2]<5)return;g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font=`900 ${size*a[2]}px Overpass,"Trebuchet MS",sans-serif`;g.fillText(t,a[0]+x*a[2],a[1]-y*a[2],wide?wide*a[2]:undefined)},
    y:x=>heightAt(A,x), off:(x,k)=>{if(rec)return false;const sx=a[0]+x*a[2];return sx<-k*a[2]-MARGIN||sx>W+k*a[2]+MARGIN},get b(){DEEP=true;return P(0,0,z+SEG)},live:rec?f=>rec.live.push(f):f=>f(o),seen};return o;
}
function easelAt(i,z){
  const seen=clear(z);if(seen<.02)return null;const A=slice(z),tun=inTunnel(z),r0=z-cz,t=clamp(r0/(VIEW*SEG),0,1),thick=tun?0:wx.fog*.97*clamp((r0-12)/165,0,1)**.75,fog=1-(1-t*t)*(1-thick),haze=tun?[74,58,50]:S.low;
  const col=(c,k=0)=>css(mix(k?c.map(v=>min(255,v*(1+k))):c,haze,fog));g.globalAlpha=seen;return easel(i,z,A.p,A,A.w,(h,k)=>col(hex(h),k),col,seen);
}
/* everything that stands beside one slice of the road */
function roadside(o,tun){
  const {i,z,w}=o;
  if(tun){if(!inTunnel(z-SEG))portal(o)}
  else{SCENE[w.id](o,w.loc,v=>w.loc>=v&&w.loc<v+SEG);
    if(w.loc>=140&&w.loc<140+SEG)gantry(o,'#6b3c1f','#ffffff',WORLDS[w.id].name,false,false,'w'+w.id);
    if(((z-560)%800+800)%800<SEG&&z>0)gantry(o,'#ffcb05','#14171c','Speed camera',true,false,'cam')
    Holiday.side(o)}
  /* marker posts: small, close and regular, so you feel every metre go by */
  if(!tun&&i%5==0&&w.id!=SNOW&&(GPU.on||z-cz<150))for(const m of[-1,1]){const x=m*8.55;o.r(o.hx('#f1f0ea'),x-.07,0,.14,.95);o.r(o.hx('#23262b'),x-.07,.66,.14,.2);o.r(m<0?'#ffffff':'#ff7a3c',x-.035,.7,.07,.11)}
}
/* far: the slice where a longer piece of ground ends, or null when this one is already covered by such a piece */
function strip(i,A,B,far=B){
  if(far)ground(i,A,B===far?B:far,far!==B);
  const z=i*SEG,{w,p:a}=A,b=B.p,d=w.d,tun=inTunnel(z),r0=z-cz,t=clamp(r0/(VIEW*SEG),0,1),thick=tun?0:wx.fog*.97*clamp((r0-12)/165,0,1)**.75,fog=1-(1-t*t)*(1-thick);
  const haze=tun?[74,58,50]:S.low, up1=(c,k)=>[min(255,c[0]*(1+k)),min(255,c[1]*(1+k)),min(255,c[2]*(1+k))], col=(c,k=0)=>css(mix(k?up1(c,k):c,haze,fog));
  const hx=(h,k)=>col(hex(h),k);
  const at=x=>[a[0]+x*a[2],a[1]], up=x=>[b[0]+x*b[2],b[1]-1], quad=(c,l,r)=>poly(c,at(l),at(r),up(r),up(l));
  if(far!==B&&!lite)dashes(i,quad,col,d);
  if(r0<(CAM.hood?1.6:3))return;
  const seen=clear(z);if(seen<.02)return;g.globalAlpha=seen;
  const o=easel(i,z,a,A,w,hx,col,seen);
  const scenery=()=>roadside(o,tun);
  if(lite&&!tun&&r0>[0,0,40,32,26][ECO]){o.seen=1;stamp(o,seen,scenery);g.globalAlpha=seen}else scenery();
  const mark=ROAD.marks.get(i);if(mark)gantry(o,mark.bg,mark.ink,mark.text,false,mark.flag,mark.ic);
  g.globalAlpha=1;
}

/* a pictogram drawn at any size on the road; the same shapes as on every menu sign */
const inks=new Map();
function ink(name,x,y,r,c,hole='#fff'){
  if(r<1.6)return;if(GPU.on)return g.icon(name,x,y,r,c,hole);let p=inks.get(name);if(!p)inks.set(name,p=(PICTO[name]||[]).map(q=>typeof q=='string'?[new Path2D(q)]:[new Path2D(q[0]),q[1],q[2],q[3]]));
  g.save();g.translate(x-r,y-r);g.scale(r/16,r/16);for(const [d,w,cut,round2] of p){if(w){g.strokeStyle=cut?hole:c;g.lineWidth=w;g.lineCap=round2?'round':'butt';g.stroke(d)}else{g.fillStyle=c;g.fill(d,'evenodd')}}g.restore();
}

/* ================= SCENERY ================= */
function gantry(o,bg,c1,text,cam,flag,ic){
  if(CAM.show)return;const c=o.hx('#c9ced4'),dk=o.hx('#8e959e'),s=o.s,near=s>2.6;
  for(const m of[-1,1]){o.r(c,m*9-.22,0,.44,13.4);o.r(dk,m*9+.05,0,.17,13.4)}
  o.r(c,-9.2,12.75,18.4,.32);o.r(c,-9.2,11.2,18.4,.32);if(near){g.strokeStyle=dk;g.lineWidth=max(.6,.16*s);g.beginPath();for(let k=0;k<12;k++){const x=-9+k*1.5;g.moveTo(o.X+x*s,o.Y-11.4*s);g.lineTo(o.X+(x+.75)*s,o.Y-12.8*s);g.lineTo(o.X+(x+1.5)*s,o.Y-11.4*s)}g.stroke()}
  /* the plate: colour, a thin border set in from the edge, pictogram and words */
  const W2=6.1,y0=9.1,h=3.9,R=(x,y,w,q,r2,cc)=>{g.fillStyle=cc;g.beginPath();g.roundRect(o.X+x*s,o.Y-(y+q)*s,w*s,q*s,r2*s);g.fill()};
  R(-W2,y0,W2*2,h,.35,o.hx(bg));if(near){R(-W2+.16,y0+.16,W2*2-.32,h-.32,.26,o.hx(c1));R(-W2+.3,y0+.3,W2*2-.6,h-.6,.2,o.hx(bg))}
  if(cam)for(const x of LANES){o.r('#1d2430',x-.45,8.2,.9,.7);o.e('#bfe6ff',x,8.55,.22,.22)}
  if(flag)for(let k=0;k<18;k++)for(let j=0;j<2;j++)o.r((k+j)%2?'#14181f':'#ffffff',-9+k,7.6+j*.7,1,.7);
  if(near){const x=ic?1.15:0;if(ic)ink(ic,o.X-4.35*s,o.Y-(y0+h/2)*s,1.05*s,o.hx(c1),o.hx(bg));o.text(text,o.hx(c1),x,y0+h/2-.06,1.5,ic?7.6:10.6)}
}
function portal(o){
  const c=o.w.d.r1,X=x=>o.X+x*o.s,Y=y=>o.Y-y*o.s,snow=o.w.id==SNOW;
  const shape=k=>[[-900,-40],[-900,16],[-130,24],[-74,44],[-30,36],[-8,50],[24,64],[58,46],[96,52],[150,26],[900,18],[900,-40]].map(([x,y])=>[x,y>0?y*k:y]);
  const hole=n=>{g.moveTo(X(-n),Y(-.2));g.lineTo(X(-n),Y(7.6));g.quadraticCurveTo(X(-n),Y(n+2.6),X(0),Y(n+2.6));g.quadraticCurveTo(X(n),Y(n+2.6),X(n),Y(7.6));g.lineTo(X(n),Y(-.2));g.closePath()};
  const cut=(col,f)=>{g.fillStyle=col;g.beginPath();f();hole(9.4);g.fill('evenodd')};
  cut(o.col(c,-.1),()=>shape(1).forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y))));
  o.m(o.col(c,-.28),[24,64],[58,46],[96,52],[150,26],[900,18],[900,-40],[14,-40],[30,14],[18,30]);
  g.save();g.beginPath();shape(1).forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.closePath();hole(9.4);g.clip('evenodd');
  for(let k=0;k<5;k++){const y=17+k*9;o.m(k%2?'rgba(0,0,0,.1)':'rgba(255,255,255,.1)',[-150,y-5],[-60,y+1],[0,y-2],[60,y+2],[150,y-4],[150,y-1],[60,y+5],[0,y+2],[-60,y+4],[-150,y-2])}
  g.restore();
  if(snow)o.m('#fff',[24,64],[4,50],[14,48],[26,52],[40,55]);
  cut(o.hx('#b9b4ac'),()=>hole(11.6));
  cut(o.hx('#8f8a84'),()=>hole(10.1));
  for(const m of[-1,1]){o.r(o.hx('#ffcf7d'),m*10.8-.3,5,.6,1.1)}
}
/* a light that goes on and off; the chip does the blinking for whatever it keeps */
function blinker(n,f){const R=GPU.rec;if(R){R.ch=1+abs(n)%3;f();R.ch=0}else if(calm||sin(CLOCK*3+abs(n)%3*2.1)>0)f()}
function palm(o,x){
  if(o.off(x,5))return;
  const {i,s,col}=o,Y=o.Y-o.y(x)*s,X=o.X+x*s,h=(6.4+hash(i)*2.6)*s,lean=(hash(i+3)-.5)*2*s,tx=X+lean,ty=Y-h,R=GPU.rec,sway=calm||R?0:sin(CLOCK*1.6+i)*.04;
  g.fillStyle='rgba(40,20,40,.18)';g.beginPath();g.ellipse(X+1.2*s,Y,2*s,.25*s,0,0,7);g.fill();
  g.fillStyle=o.hx('#8a5f45');g.beginPath();g.moveTo(X-.24*s,Y);g.quadraticCurveTo(X,Y-h*.5,tx-.11*s,ty);g.lineTo(tx+.11*s,ty);g.quadraticCurveTo(X+.4*s,Y-h*.5,X+.24*s,Y);g.fill();
  const lo=o.hx('#5da352'),hi=o.hx('#357545');if(R)R.sway=[1,((i%6.283)+6.283)%6.283,.07];
  for(let k=0;k<8;k++){const a=PI+k*PI/7+sway,L=2.8*s,ex=tx+cos(a)*L,ey=ty+sin(a)*L*.55+L*.38;
    g.fillStyle=k<4?lo:hi;g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(tx+cos(a)*L*.55,ty+sin(a)*L*.9-.35*s,ex,ey);g.quadraticCurveTo(tx+cos(a)*L*.5,ty+sin(a)*L*.5+.25*s,tx,ty);g.fill()}
  if(R)R.sway=null;
}
/* a solid block standing beside the road; paints roof, the side facing the road, then the front */
function block(o,x0,x1,y0,h,dep,front,side,roof){DEEP=true;
  const z=o.z,Q=(x,y,k)=>P(x,y,z+k),inner=abs(x0)<abs(x1)?x0:x1;
  poly(roof,Q(x0,y0+h,0),Q(x1,y0+h,0),Q(x1,y0+h,dep),Q(x0,y0+h,dep));
  poly(side,Q(inner,y0,0),Q(inner,y0+h,0),Q(inner,y0+h,dep),Q(inner,y0,dep));
  o.r(front,min(x0,x1),y0,abs(x1-x0),h);
  return (ya,yb,ka,kb,c)=>poly(c,Q(inner,ya,ka),Q(inner,yb,ka),Q(inner,yb,kb),Q(inner,ya,kb));
}
function house(o,x,j){
  if(o.off(x,14))return;
  const w=5+hash(j)*4,h=3.4+hash(j+1)*3.4,y=o.y(x)-1,d=6;
  const f=block(o,x,x+w,y,h+1,d,o.hx('#ffffff'),o.hx('#c8dcea'),o.hx('#eef3f5')),blue=o.hx(hash(j+7)>.5?'#1f6fb5':'#2b8fc4');
  o.r(blue,x+w*.42,y+1,1,2.1);for(const u of[.14,.72])o.r(blue,x+w*u,y+h*.62+.3,.9,1.1);
  f(y+h*.5,y+h*.5+1.2,2,3.2,blue);
  if(hash(j+2)>.55){const cxx=x+w/2,cy=y+h+1,r=w*.3;o.r(o.hx('#ffffff'),cxx-r,cy,r*2,.7);
    g.fillStyle=blue;g.beginPath();g.ellipse(o.X+cxx*o.s,o.Y-(cy+.7)*o.s,r*o.s,r*o.s,0,PI,0);g.fill();
    g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(o.X+(cxx-r*.35)*o.s,o.Y-(cy+.75)*o.s,r*.25*o.s,r*.7*o.s,0,PI,0);g.fill();o.r(o.hx('#ffffff'),cxx-.08,cy+.7+r,.16,.9)}
  else if(hash(j+4)>.5){o.e(o.hx('#d9437f'),x+w*.9,y+2.6,1.1,1.3);o.e(o.hx('#ee6d9e'),x+w*.8,y+3.2,.7,.7)}
}
function windmill(o,x){
  const y=o.y(x)-1,X=o.X+(x+2.5)*o.s,Y=o.Y-(y+7.6)*o.s,s=o.s;
  o.m(o.hx('#ffffff'),[x,y],[x+.7,y+7],[x+4.3,y+7],[x+5,y]);o.m(o.hx('#c8dcea'),[x,y],[x+.7,y+7],[x+1.8,y+7],[x+1.5,y]);
  o.m(o.hx('#a9754a'),[x+.2,y+7],[x+2.5,y+10],[x+4.8,y+7]);o.r(o.hx('#1f6fb5'),x+2.1,y+1,1,2.2);
  o.live(o=>{const s=o.s,X=o.X+(x+2.5)*s,Y=o.Y-(y+7.6)*s;g.strokeStyle=o.hx('#6d4a33');g.lineWidth=max(.6,.13*s);
  for(let k=0;k<8;k++){const a=k*PI/4+(calm?0:CLOCK*.7),c=cos(a)*4*s,e=sin(a)*4*s;g.beginPath();g.moveTo(X,Y);g.lineTo(X+c,Y+e);g.stroke();
    poly(o.hx('#fff6e4'),[X+c*.3,Y+e*.3],[X+c,Y+e],[X+c*.95-e*.28,Y+e*.95+c*.28])}});
}
function lamp(o,m,c){
  o.r(c,m*9.6-.1,0,.2,8.4);o.r(c,m>0?6.9:-9.6,8.3,2.7,.16);
  o.glow('#ffd68c',m*7,8.05,2.6,1.9,.8);o.r('#fff1c9',m*7-.5,8,1,.24);
}
const NIGHT=['#22384a','#3a2c3f','#40322c','#1f3a3c','#2d3148','#47363a'], LIT=['#ffd98a','#ffeabf','#8fd8e8','#ffb469','#f7e08c'];
const SIGNS=[['HOTEL','#ff4f5e'],['CINEMA','#ffc93c'],['NOODLES','#38d3c4'],['ARCADE','#ff7fc0'],['RADIO','#7fc8ff'],['PIZZA','#ff8a3c']];
function tower(o,m){
  const j=floor(o.i/6)*2+(m>0?1:0),big=n=>12+hash(n+1)**2*62,h=big(j),w=11+hash(j)*9,x0=m*14,x1=m*(14+w),base=hex(NIGHT[j%6]),s=o.s;
  const before=big(j-2),lit=o.hx(LIT[j%5]),side=o.col(base,-.05),front=o.col(base,.22);
  const f=block(o,x0,x1,0,h,21,front,side,o.col(base,.4));
  const near=s>1.9,n=near?min(9,floor(h/4.4)):min(4,floor(h/9)),dy=(h-5)/n;
  for(let k=0;k<n;k++){const y=5+k*dy,u=hash(j*9+k);if(u<.16)continue;const a=.8+floor(u*4)*2.6,b=20-floor(hash(j*5+k)*4)*2.6;f(y+dy*.22,y+dy*.72,a,b,k%3==1&&u>.6?o.hx(LIT[(j+2)%5]):lit)}
  if(near)for(let k=1;k<8;k++)f(4.4,h-.4,k*2.6-.35,k*2.6+.35,side);
  f(.3,3.5,.8,9.8,o.hx(LIT[(j+1)%5],.1));f(.3,3.5,11,20,o.hx(SIGNS[j%6][1],-.12));f(3.5,4.2,.4,20.6,o.hx(SIGNS[(j+3)%6][1]));
  if(near)for(let y=5;y<h-2;y+=dy)if(y>before*.72)for(let k=0;k<4;k++)if(hash(j*7+y+k*3)>.35)o.r(lit,min(x0,x1)+w*(.1+k*.23),y+dy*.22,w*.12,dy*.45);
  if(h>42){const c=(x0+x1)/2;o.r(front,c-.2,h,.4,8);blinker(j,()=>o.e('#ff4a3c',c,h+8,.5,.5))}
  if(hash(j+8)>.35){const [t,c]=SIGNS[(j*5)%6],y=6.5,q=t.length*1.35+.6,x=m*12.6;
    o.r(o.hx(c),x-.95,y,1.9,q);o.r(o.hx('#141a24'),x-.75,y+.2,1.5,q-.4);
    if(s>4.6){g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font=`900 ${1.25*s}px Overpass,sans-serif`;for(let k=0;k<t.length;k++)g.fillText(t[k],o.X+x*s,o.Y-(y+q-.95-k*1.35)*s)}}
}
function overpass(o,seed){
  DEEP=true;const c=o.hx('#59606c'),z=o.z;
  for(const m of[-1,1]){o.r(c,m*11-.9,0,1.8,11);o.r(o.hx('#3c424d'),m*11+.2,0,.7,11)}
  o.live(o=>{const sp=170,x=((CLOCK*20+seed*60)%sp)-sp/2;for(let k=0;k<4;k++){const l=x+k*15.4;o.r(o.hx('#d6dbe0'),l,13,15,3.6);o.r(o.hx('#c8372d'),l,13.2,15,.7);for(let u=0;u<5;u++)o.r('#ffe7a6',l+.9+u*2.8,14.6,2,1.3)}});
  poly(o.hx('#2b303a'),P(-90,11,z+7),P(90,11,z+7),P(90,11,z),P(-90,11,z));
  o.r(c,-90,11,180,2.1);o.r(o.hx('#7b8491'),-90,12.8,180,.35);
}
function pine(o,x,j){
  if(o.off(x,4))return;
  const y=o.y(x)-.3,h=6+hash(j)*7,w=h*.3;
  o.r(o.hx('#5b3f33'),x-.2,y,.4,h*.2);
  for(let k=0;k<3;k++){const b=y+h*(.14+k*.25),t=b+h*(.44-k*.03),r=w*(1-k*.26);
    o.m(o.hx('#2f6257'),[x-r,b],[x,t],[x+r,b]);o.m(o.hx('#1f4a47'),[x+r*.1,b],[x,t],[x+r,b]);
    o.m(o.hx('#ffffff'),[x-r*.52,b+(t-b)*.48],[x,t],[x+r*.4,b+(t-b)*.6],[x+r*.1,b+(t-b)*.5],[x-r*.15,b+(t-b)*.62])}
}
function cabin(o,x){
  const y=o.y(x+(x>0?0:7))-.8,f=block(o,x,x+7,y,4,7,o.hx('#8f5a3a'),o.hx('#6b422c'),o.hx('#ffffff'));
  o.m(o.hx('#8f5a3a'),[x,y+4],[x+3.5,y+6.6],[x+7,y+4]);o.m('#fff',[x-.7,y+3.8],[x+3.5,y+7.2],[x+7.7,y+3.8],[x+7.3,y+4.7],[x+3.5,y+7.9],[x-.3,y+4.7]);
  o.r('#ffd27a',x+1,y+1.8,1.3,1.3);o.r('#ffd27a',x+4.7,y+1.8,1.3,1.3);o.r(o.hx('#4a2d20'),x+3,y,1.1,2.4);
  if(!calm)o.live(o=>{for(let k=0;k<3;k++){const u=(CLOCK*.3+k/3)%1;o.e(`rgba(255,255,255,${.5*(1-u)})`,x+5.6+u*2,y+7.4+u*5,.4+u,.4+u)}});
}
function cactus(o,x,c0='#4e7d46',d0='#3a6239'){
  if(o.off(x,3))return;const y=o.y(x)-.2,c=o.hx(c0),d=o.hx(d0);
  o.r(c,x-.32,y,.64,4.4);o.e(c,x,y+4.4,.32,.4);o.r(d,x+.08,y,.24,4.4);
  o.r(c,x-1.5,y+1.8,1.3,.45);o.r(c,x-1.5,y+1.8,.45,1.5);o.e(c,x-1.27,y+3.3,.23,.3);o.r(d,x+.2,y+2.5,1.2,.42);o.r(d,x+1,y+2.5,.42,1.4);o.e(d,x+1.21,y+3.9,.21,.28);
}
function boulder(o,x,k,c){const y=o.y(x)-.2;o.m(o.col(c,-.22),[x-k,y],[x-k*.6,y+k*.7],[x+k*.1,y+k],[x+k*.8,y+k*.5],[x+k*1.1,y]);o.m(o.col(c,.12),[x-k,y],[x-k*.6,y+k*.7],[x+k*.1,y+k],[x-k*.2,y+k*.35],[x-k*.3,y])}
function arch(o){
  const c=hex('#c2542e'),X=q=>o.X+q*o.s,Y=q=>o.Y-q*o.s;
  const draw=(col,k,dx)=>{g.fillStyle=col;g.beginPath();[[-36,-3],[-31,10],[-22,21],[-9,26*k],[8,28*k],[21,23],[30,12],[37,-3]].forEach(([x,y],i)=>i?g.lineTo(X(x+dx),Y(y)):g.moveTo(X(x+dx),Y(y)));g.closePath();
    g.moveTo(X(-12+dx),Y(-3));g.lineTo(X(-12.5+dx),Y(7));g.quadraticCurveTo(X(-10+dx),Y(16.5),X(1+dx),Y(17));g.quadraticCurveTo(X(12+dx),Y(16),X(13+dx),Y(6));g.lineTo(X(12+dx),Y(-3));g.closePath();g.fill('evenodd')};
  draw(o.col(c,-.4),.96,-1.2);draw(o.col(c,.04),1,0);
  o.m(o.col(c,-.14),[-29,14],[-24,19],[24,20.4],[28,15.5],[22,17.6],[-22,16.6]);o.m(o.col(c,.2),[-22,21],[-9,26],[8,28],[21,23],[8,25.6],[-9,23.8]);
}
/* ---- jungle ---- */
function jtree(o,x,j){
  if(o.off(x,8))return;const y=o.y(x)-.6,t=9+hash(j)*9,w=.32+hash(j+1)*.3,l=hash(j+2)*1.6-.8,X=x+l,Y=y+t,c=['#2f7046','#3c8048','#27634a'][floor(hash(j+3)*3)];
  o.m(o.hx('#5d4834'),[x-w*1.9,y],[X-w*.6,Y],[X+w*.6,Y],[x+w*1.9,y]);
  if(o.s<2.1){o.e(o.hx(c,-.14),X,Y,5,2.5);o.e(o.hx(c,.16),X-.8,Y+.9,3.2,1.4);return}
  o.m(o.hx('#44352a'),[x+w*.3,y],[X+w*.1,Y],[X+w*.6,Y],[x+w*1.9,y]);
  for(const [dx,dy,r] of[[-2.7,-.7,2.5],[2.6,-.5,2.6],[.1,1.1,3.1]]){o.e(o.hx(c,-.24),X+dx+.35,Y+dy-.5,r*1.15,r*.72);o.e(o.hx(c,.02),X+dx,Y+dy,r*1.1,r*.66);o.e(o.hx(c,.3),X+dx-r*.32,Y+dy+r*.24,r*.58,r*.28)}
  for(let k=0;k<3;k++){const q=1.6+hash(j+k*3)*3.4;o.r(o.hx('#4f7d3f'),X-2.6+k*2.3,Y-1.2-q,.09,q)}
}
function fern(o,x,j){
  if(o.off(x,3)||o.s<1.7)return;const X=o.X+x*o.s,Y=o.Y-(o.y(x)-.2)*o.s,L=(1.9+hash(j)*1.5)*o.s,lo=o.hx('#2f7d43'),hi=o.hx('#5cae52');
  for(let k=0;k<7;k++){const a=(k/6-.5)*2.4,nx=cos(a)*L*.17,ny=sin(a)*L*.17;g.fillStyle=k%2?lo:hi;g.beginPath();g.moveTo(X,Y);
    g.quadraticCurveTo(X+sin(a)*L*.42-nx,Y-cos(a)*L*.75-ny,X+sin(a)*L,Y-cos(a)*L*.85+abs(a)*L*.1);g.quadraticCurveTo(X+sin(a)*L*.42+nx,Y-cos(a)*L*.5+ny,X,Y);g.fill()}
}
function canopy(o,j){                                    /* two giants whose crowns meet over the road */
  for(const m of[-1,1]){const x=m*11.4,y=o.y(x)-.6;o.m(o.hx('#5d4834'),[x-1.2,y],[x-m*.2-.6,y+14],[x-m*.2+.6,y+14],[x+1.2,y]);o.m(o.hx('#44352a'),[x+.2,y],[x+.1-m*.2,y+14],[x-m*.2+.6,y+14],[x+1.2,y])}
  for(let k=0;k<9;k++){const x=-13+k*3.25,y=15+sin(k*1.7+j)*.9,r=2.9;o.e(o.hx('#24583a'),x+.4,y-.5,r*1.2,r*.62);o.e(o.hx('#357a45'),x,y,r*1.15,r*.6);o.e(o.hx('#5aa552'),x-.8,y+.7,r*.6,r*.24)}
  for(let k=0;k<11;k++){const q=1.4+hash(j+k)*2.8,x=-12+k*2.4;o.r(o.hx('#4f7d3f'),x,13.6-q,.1,q);o.e(o.hx('#6bb457'),x,13.6-q,.22,.3)}
}
function temple(o,x){
  const y=o.y(x+15)-6,C='#a89f82';
  for(let k=0;k<5;k++){const a=x+k*3.1,b=x+30-k*3.1,yy=y+k*4.5;block(o,a,b,yy,4.5,24-k*4,o.hx(C,k%2?-.04:.04),o.hx('#7f7a62'),o.hx('#8fa06a'));o.r(o.hx('#6f8f52'),a+1+k,yy+4.1,3.4,.5);o.r(o.hx('#7e775f'),a,yy,b-a,.35)}
  const m=x+15;o.m(o.hx('#c4bb9c'),[m-3.4,y],[m-2,y+22.5],[m+2,y+22.5],[m+3.4,y]);
  if(o.s>1.2)for(let k=1;k<18;k++){const w=3.4-1.4*k/18;o.r(o.hx('#8d8569'),m-w,y+k*1.25,w*2,.28)}
  block(o,m-4,m+4,y+22.5,5,8,o.hx(C,.06),o.hx('#7f7a62'),o.hx('#8fa06a'));o.r(o.hx('#2b2a24'),m-1.3,y+22.5,2.6,3.4);o.r(o.hx('#8a8268'),m-4.6,y+27.3,9.2,.8);
}
function falls(o,x){
  const y=o.y(x+6)-4,t=28;o.m(o.hx('#5f6b54'),[x-3,y],[x-1,y+t*.6],[x+2,y+t+2],[x+16,y+t+4],[x+34,y+t-4],[x+44,y]);o.m(o.hx('#465243'),[x+12,y],[x+14,y+t+3.8],[x+16,y+t+4],[x+34,y+t-4],[x+44,y]);
  for(let k=0;k<6;k++)o.r(o.hx(k%2?'#dcf4f4':'#b3dfe6'),x+3+k*1.35,y,1.4,t+1.5+sin(k)*.5);
  o.live(o=>{for(let k=0;k<9;k++){const u=calm?hash(k):(CLOCK*(.7+hash(k)*.5)+hash(k+3))%1;o.r('rgba(255,255,255,.75)',x+3.2+k*.9,y+(1-u)*t*.88,.28,3.2)}});
  for(let k=0;k<5;k++)o.e('rgba(240,250,248,.32)',x+1+k*2.7,y+4+hash(k)*1.4,3.2,1.7);
}
function ropeBridge(o){
  const c=o.hx('#6d4d33'),r=o.hx('#a88a5c'),y=x=>12.6+(x/34)**2*5+(calm?0:sin(CLOCK*1.2)*.12);
  for(let k=0;k<20;k++){const a=-34+k*3.4,b=a+3.4;o.m(c,[a,y(a)],[b,y(b)],[b,y(b)-.3],[a,y(a)-.3]);o.m(r,[a,y(a)+1.4],[b,y(b)+1.4],[b,y(b)+1.28],[a,y(a)+1.28]);o.r(r,a,y(a),.09,1.4)}
}
function birds(o,j){o.live(o=>{for(let k=0;k<5;k++){const x=((CLOCK*7+j*13+k*5.4)%90)-45,y=13.5+hash(j+k)*7+sin(CLOCK*3+k)*.5,f=sin(CLOCK*9+k*2)*.7;o.m(o.hx(pick2(j+k,['#e2362b','#2f7fb5','#f4b821'])),[x-1.2,y+f],[x,y],[x+1.2,y+f],[x+.1,y+.36],[x-.5,y+.3])}})}

/* ---- desert at night ---- */
function pole(o){DEEP=true;
  const x=13,y=o.y(x)-.3,c=o.hx('#3a2f38'),z=o.z;o.r(c,x-.14,y,.28,9);o.r(c,x-1.3,y+8,2.6,.2);o.r(c,x-1,y+7.1,2,.16);
  g.strokeStyle=o.hx('#20273f');g.lineWidth=max(.5,.045*o.s);
  for(const d of[-1.2,1.2]){const a=P(x+d,y+8.3,z),m=P(x+d,y+7,z+20),b=P(x+d,y+8.3,z+40);g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(2*m[0]-(a[0]+b[0])/2,2*m[1]-(a[1]+b[1])/2,b[0],b[1]);g.stroke()}
}
/* a glowing sign on a dark panel */
function neon(o,t,c,x,y,w,q,size){
  const R=GPU.rec,on=R||calm||hash(floor(CLOCK*7)+x)>.04;o.glow(c,x,y+q/2,w*.95,q*1.7,.6);o.r(o.hx(c),x-w/2,y,w,q);o.r(o.hx('#10131f'),x-w/2+.14,y+.14,w-.28,q-.28);if(R)R.ch=4+(floor(abs(x))&1);if(on)o.text(t,c,x,y+q/2,size,w*.9);if(R)R.ch=0;
}
function motel(o){
  const y=o.y(26)-.6,f=block(o,17.5,43,y,4.2,10,o.hx('#7c5a76'),o.hx('#5b4260'),o.hx('#40385c'));
  for(let k=0;k<5;k++){const x=19+k*4.8;o.r(o.hx(k%2?'#2c8f94':'#c2543e'),x,y+.3,1.4,2.6);o.r(k==3?o.hx('#3a3550'):'#ffdc92',x+1.8,y+1.3,1.9,1.4)}
  f(y+1.2,y+2.8,2,4,'#ffdc92');f(y+1.2,y+2.8,6,8,'#ffdc92');o.r('#ff6fae',17.3,y+4.15,26,.22);
  const s=o.y(12)-.3;o.r(o.hx('#4a4a62'),11.4,s,.5,12.6);o.r(o.hx('#4a4a62'),15.8,s,.5,10);neon(o,'MOTEL','#ff5f7e',13.8,s+9.4,6.8,2.7,2.1);neon(o,'VACANCY','#4fe0c0',13.8,s+7.4,4.6,1.4,.9);
  o.live(o=>{for(let k=0;k<9;k++){const a=k/8*2.4;if(calm||(floor(CLOCK*6)+k)%3)o.e('#ffd35c',10+sin(a)*3.6-1.4,s+13.4+cos(a)*1.4,.22,.22)}});
}
function station(o){
  DEEP=true;const z=o.z;block(o,-31,-48,o.y(-36)-.4,4.6,10,o.hx('#cfd6e6'),o.hx('#aab4cc'),o.hx('#8a94b4'));o.r('#ffeab5',-46,o.y(-36)+.7,13,2.3);
  o.glow('#ffecb4',-20,1.6,17,6,.55);for(const x of[-13.4,-26])o.r(o.hx('#dfe4ee'),x-.3,0,.6,5.6);
  for(const x of[-17,-22]){o.r(o.hx('#d8432e'),x-.6,.2,1.2,2.1);o.r('#e8f4ff',x-.42,1.35,.84,.6)}
  poly('rgba(255,246,214,.95)',P(-28,5.5,z),P(-12,5.5,z),P(-12,5.5,z+10),P(-28,5.5,z+10));block(o,-12,-28,5.5,1.1,10,o.hx('#f1f3f7'),o.hx('#d8432e'),o.hx('#aeb8d2'));o.r(o.hx('#d8432e'),-28,5.5,16,.45);
  o.r(o.hx('#4a4a62'),-11.2,0,.4,9);neon(o,'FUEL','#ffc93c',-11,8.4,4.2,2,1.5);
}
function dish(o){
  const x=40,y=o.y(x)-1,s=o.s,X=o.X+x*s,Y=o.Y-(y+17)*s;o.m(o.hx('#7f8bb0'),[x-4,y],[x-1.2,y+13],[x+1.2,y+13],[x+4,y]);o.m(o.hx('#5c6890'),[x+.4,y],[x+.2,y+13],[x+1.2,y+13],[x+4,y]);
  g.save();g.translate(X,Y);g.rotate(-.5);g.fillStyle=o.hx('#cdd7f0');g.beginPath();g.ellipse(0,0,11*s,6*s,0,0,7);g.fill();g.fillStyle=o.hx('#8492bd');g.beginPath();g.ellipse(0,-.8*s,9.8*s,4.8*s,0,0,7);g.fill();
  g.strokeStyle=o.hx('#dfe6fa');g.lineWidth=max(.6,.22*s);g.beginPath();g.moveTo(-6*s,-1*s);g.lineTo(0,-10*s);g.lineTo(6*s,-1*s);g.stroke();g.fillStyle=o.hx('#e8eefc');g.beginPath();g.arc(0,-10*s,.8*s,0,7);g.fill();g.restore();
  blinker(0,()=>{o.glow('#ff463c',x-4.8,y+26,2.6);o.e('#ff5a4a',x-4.8,y+26,.5,.5)});
}
function ufo(o){o.live(ufoNow)}
function ufoNow(o){
  const x=-27+(calm?0:sin(CLOCK*.5)*3),y=19+(calm?0:sin(CLOCK*1.3)*1.1),k=6+(calm?0:sin(CLOCK*.9)*4);
  o.m('rgba(150,255,214,.16)',[x-2.4,y],[x+2.4,y],[x+8,-1],[x-8,-1]);o.m('rgba(190,255,230,.16)',[x-1.3,y],[x+1.3,y],[x+4.4,-1],[x-4.4,-1]);
  o.r(o.hx('#5aa06c'),x-.3,k,.6,2.6);o.r(o.hx('#5aa06c'),x-1.1,k+1,.8,.4);o.r(o.hx('#5aa06c'),x-1.1,k+1,.35,1);
  o.e(o.hx('#bff2e2'),x,y+1,2.4,1.9);o.e(o.hx('#6f7fae'),x,y-.15,6,1.15);o.e(o.hx('#aebbe0'),x,y+.3,6,1.05);
  for(let n=0;n<7;n++)o.e((floor(CLOCK*5)+n)%3||calm?'#ffe27a':'#ff6fae',x-4.6+n*1.53,y+.15-(1-((n-3)/3)**2)*.5,.32,.26);
}
function camp(o){
  const y=o.y(-17)-.2;for(const [x,c,d] of[[-24,'#c2643e','#8a4330'],[-17.5,'#3f8a90','#2b6068']]){o.m(o.hx(c),[x-3,y],[x,y+3.4],[x+1.6,y]);o.m(o.hx(d),[x+1.6,y],[x,y+3.4],[x+3.4,y+.3]);o.m(o.hx('#1d2036'),[x-1.1,y],[x-.1,y+2.2],[x+.6,y])}
  o.live(o=>{const f=calm?1:.8+random()*.4;o.glow('#ff963c',-13.2,y+1,6,4.4,.8);o.m('#ff8a2c',[-13.8,y],[-13.2,y+1.7*f],[-12.6,y]);o.m('#ffe08a',[-13.5,y],[-13.2,y+1*f],[-12.9,y])});
}

/* ---- neon harbour ---- */
const CRATES=['#c8473a','#2f7fb5','#e0a03c','#4f9a86','#8a5aa8','#d9d2c4'];
function containers(o,x,j){
  if(o.off(x,14))return;const n=floor(hash(j)*3.6);
  for(let c=1;c>=0;c--)for(let k=0;k<=n;k++){if(c&&k==n&&n)continue;const q=hex(pick2(j+k*3+c*7,CRATES)),a=x+c*2.9,y=k*2.72,f=block(o,a,a+2.7,y,2.66,11.4,o.col(q,-.42),o.col(q,-.22),o.col(q,-.05));
    if(!c&&o.s>3.6)for(let u=1;u<11;u+=1.4)f(y+.2,y+2.45,u,u+.2,o.col(q,-.4));if(o.s>3)o.r(o.col(q,-.55),a+1.28,y+.15,.12,2.36)}
}
function freighter(o,j){
  const x=-(58+hash(j)*70),y=-9-hill(o.z);if(o.off(x,40))return;
  o.m(o.hx('#242a4c'),[x-26,y+6.4],[x+27,y+6.4],[x+23,y],[x-22,y]);o.r(o.hx('#8a2f45'),x-22,y,44,1.2);
  for(let k=0;k<8;k++)o.r(o.hx(pick2(j+k,CRATES),-.25),x-11+k*4.4,y+6.4,4.1,2.6+floor(hash(j+k)*3)*2.4);
  o.r(o.hx('#c9cfe4'),x-22,y+6.4,7.5,10);for(let k=0;k<3;k++)o.r('#ffe3a0',x-21.2,y+9+k*2.5,5.8,.9);o.e('#ff5a4a',x-18,y+17.4,.4,.4);
  for(let k=0;k<5;k++)o.r('rgba(255,227,160,.14)',x-20+k*9,y-3.4,1.2,3.2);
}
function crane(o){
  const c=o.hx('#d9803c'),d=o.hx('#8f4f2a');
  for(const x of[-11.8,-27]){o.r(c,x-.6,x<-20?-9:0,1.2,x<-20?33:24);o.r(d,x+.2,x<-20?-9:0,.4,x<-20?33:24)}
  o.r(c,-27.6,15,16.4,1);o.m(d,[-27,15.8],[-12,23.4],[-11.4,22.8],[-26.4,15.2]);o.r(c,-56,24,66,1.7);o.r(d,-56,24,66,.5);o.m(c,[-20,34],[-19.2,34],[8,25.6],[7,25.6]);o.m(c,[-20,34],[-19.2,34],[-52,25.6],[-53,25.6]);o.r(c,-20.4,25,1.4,9.4);
  o.r(o.hx('#cfd6ea'),-15,21,3.2,3);o.r('#ffe3a0',-14.7,21.6,2.6,1.3);o.live(o=>{const k=-36+(calm?0:sin(CLOCK*.25)*9);o.r(o.hx('#222639'),k-.06,14,.12,10);o.r(o.hx('#2f7fb5'),k-3,11.2,6,2.8)});
  for(const x of[-55.5,9.5,-19.7])blinker(floor(x),()=>{const y=x==-19.7?34.8:26.2;o.glow('#ff463c',x,y,2.6);o.e('#ff5a4a',x,y,.45,.45)});
}
const DOCKS=['RAMEN','DOCK 7','KARAOKE','ICE','OYSTERS','NIGHT MARKET','JAZZ','TEA'];
function warehouse(o,j){
  const w=13+hash(j)*7,t=8+hash(j+1)*9,base=hex(['#2b2f4a','#3a2c48','#263a48'][floor(hash(j+2)*3)]),c=pick2(j,NEON.concat('#8f7bff')),f=block(o,17,17+w,0,t,20,o.col(base,.2),o.col(base,-.06),o.col(base,.35));
  for(let k=0;k<4;k++)f(.4,3.4,1.2+k*4.7,4.6+k*4.7,k%2?o.hx('#ffcf7a',-.05):o.hx('#1a1d30'));f(3.7,4.1,.6,19.4,o.hx(c));if(t>11)for(let k=0;k<5;k++)if(hash(j*3+k)>.35)f(7,8.8,1.4+k*3.8,3.6+k*3.8,o.hx('#ffe3a0'));
  neon(o,pick2(j*5+1,DOCKS),c,17+w/2,t+.7,min(w,11),2.9,1.9);for(const x of[17+w*.2,17+w*.8])o.r(o.hx('#20243c'),x-.12,t,.24,.8);
  if(hash(j+6)>.4){const x=15.2;o.r(o.hx(c),x-.9,4.6,1.8,4.4);o.r(o.hx('#10131f'),x-.7,4.8,1.4,4);o.text(['酒','麺','茶','魚','夜'][j%5],c,x,7.6,1.3);o.text(['港','歌','灯','市','波'][(j*3)%5],c,x,5.9,1.3)}
}
function stall(o,j){
  const x=10.4,c=pick2(j,['#ff6a4d','#38b8c9','#ffc93c','#d95fa0']);if(o.off(x,5))return;if(o.s<1.8){o.r('#ffdc92',x+.2,.9,2.9,1.5);o.r(o.hx(c),x-.2,2.5,3.6,.8);return}
  o.glow('#ffcd78',x+1.6,1.7,4.6,3.4,.6);o.r('#ffdc92',x+.2,.9,2.9,1.5);o.r(o.hx('#6a4a3a'),x,0,3.3,1);for(const u of[0,3.1])o.r(o.hx('#8a7a6a'),x+u,0,.16,2.9);
  for(let k=0;k<5;k++)o.m(k%2?'#fff4e0':o.hx(c),[x-.3+k*.78,2.5],[x-.1+k*.74,3.3],[x+.64+k*.74,3.3],[x+.48+k*.78,2.5]);for(let k=0;k<3;k++)o.e(['#ff6a4d','#ffc93c'][k%2],x+.6+k*1.1,2.2,.2,.24);
}
function lanterns(o,j){
  g.strokeStyle=o.hx('#20243c');g.lineWidth=max(.5,.05*o.s);const y=x=>11.8-1.7*(1-(x/9.6)**2);g.beginPath();for(let k=0;k<=12;k++){const x=-9.6+k*1.6,X=o.X+x*o.s,Y=o.Y-(y(x)+.4)*o.s;k?g.lineTo(X,Y):g.moveTo(X,Y)}g.stroke();
  for(const m of[-1,1])o.r(o.hx('#4a4f6a'),m*9.6-.1,0,.2,12.2);
  for(let k=1;k<12;k++){const x=-9.6+k*1.6,c=['#ff6a4d','#ffc93c','#ff5fa8'][k%3];o.glow(c,x,y(x),1.7,1.7,.7);o.e(c,x,y(x),.42,.46);o.e('rgba(255,255,255,.5)',x-.1,y(x)+.08,.14,.2)}
}
function neonArch(o){
  const X=o.X,Y=o.Y-1.6*o.s,s=o.s;for(const m of[-1,1])o.r(o.hx('#363b58'),m*10.3-.8,0,1.6,1.9);
  NEON.forEach((c,k)=>{const r=(10.9-k*.75)*s;for(const [w,a] of[[1.5,.16],[.75,.28],[.24,1]]){g.globalAlpha=a*o.seen;g.strokeStyle=c;g.lineWidth=max(.8,w*s);g.beginPath();g.ellipse(X,Y,r*.95,r*1.02,0,PI,0);g.stroke()}});g.globalAlpha=o.seen;
}
function ferris(o){o.live(ferrisNow)}
function ferrisNow(o){
  const x=52,y=27,r=21,s=o.s,X=o.X+x*s,Y=o.Y-y*s,t=calm?0:CLOCK*.12;o.m(o.hx('#3b4062'),[x-10,0],[x-.8,y],[x+.8,y],[x-8,0]);o.m(o.hx('#3b4062'),[x+10,0],[x+.8,y],[x-.8,y],[x+8,0]);
  g.strokeStyle=o.hx('#7a6fc0');g.lineWidth=max(.8,.5*s);for(const q of[r,r*.86]){g.beginPath();g.arc(X,Y,q*s,0,7);g.stroke()}
  g.lineWidth=max(.5,.2*s);g.beginPath();for(let k=0;k<14;k++){const a=t+k*PI/7;g.moveTo(X,Y);g.lineTo(X+cos(a)*r*s,Y+sin(a)*r*s)}g.stroke();
  for(let k=0;k<14;k++){const a=t+k*PI/7,c=NEON[k%3],u=x+cos(a)*r,v=y-sin(a)*r;o.glow(c,u,v,3.2,3.2,.7);o.e(c,u,v,.6,.6);o.r(o.hx(c,-.15),u-1.1,v-2.6,2.2,1.9)}o.e('#fff0c8',x,y,1.3,1.3);
}
const SCENE=[
 /* coast */(o,loc,at)=>{
  const {i,z}=o,sea=-9-hill(z);
  if(i%15==4){const x=-(52+hash(i)*120),y=sea;o.m(o.hx('#ffffff'),[x-2.6,y+1],[x+3,y+1],[x+2.2,y],[x-1.8,y]);o.m(o.hx(pick2(i,['#ffffff','#e2362b','#f4b821'])),[x+.2,y+1.4],[x+.2,y+10],[x+4,y+1.6]);o.m(o.hx('#e8eef0'),[x-.2,y+1.4],[x-.2,y+8.6],[x-2.6,y+1.6])}
  if(at(622)){const x=-44,y=sea;boulder({...o,y:()=>y},x,9,hex('#8d7a6a'));for(let k=0;k<6;k++)o.m(o.hx(k%2?'#e2362b':'#ffffff'),[x-2.4+k*.2,y+6+k*3],[x-2.2+k*.2,y+9+k*3],[x+2.2-k*.2,y+9+k*3],[x+2.4-k*.2,y+6+k*3]);o.r(o.hx('#33414d'),x-1.7,y+24,3.4,.5);o.r('#fff3b0',x-1,y+24.5,2,2);o.m(o.hx('#e2362b'),[x-1.6,y+26.5],[x,y+28.6],[x+1.6,y+26.5])}
  if(i%4==1){const x=-(11.8+hash(i)*3.4),y=o.y(x),c=o.hx(pick2(i,['#e2362b','#1f8fb0','#f4b821','#ffffff'])),X=o.X+x*o.s,Y=o.Y-(y+2.1)*o.s;
    o.r(o.hx('#f4f1e8'),x-.05,y,.1,2.3);o.m(o.hx('#ffffff'),[x+.5,y],[x+2.2,y],[x+2.4,y+.4],[x+.7,y+.4]);
    g.fillStyle=c;g.beginPath();g.ellipse(X,Y,1.5*o.s,.85*o.s,0,PI,0);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(X,Y,.5*o.s,.85*o.s,0,PI,0);g.fill()}
  if(i%9==5)house(o,38+hash(i)*14,i);if(i%5==2)house(o,25+hash(i+2)*9,i+400);if(i%6==0)house(o,14.5+hash(i+6)*4,i+800);
  if(i%38==20)windmill(o,21);
  if(i%5==3){const x=12.6+hash(i)*22,y=o.y(x)-.2,h=4+hash(i+1)*4;o.m(o.hx('#3e6e47'),[x-.7,y+.4],[x-.5,y+h*.6],[x,y+h],[x+.5,y+h*.6],[x+.7,y+.4]);o.m(o.hx('#2f5a3e'),[x+.1,y+.4],[x,y+h],[x+.5,y+h*.6],[x+.7,y+.4])}
  if(i%8==0)palm(o,-10);if(i%8==4)palm(o,10.2);
 },
 /* bridge */(o,loc,at)=>{
  const {i,z,hx,s,b}=o,red='#d8432e',sea=-26-hill(z);
  if(i%17==6){const m=hash(i)>.5?1:-1,x=m*(60+hash(i+1)*110),y=sea;o.m(hx('#3c3f56'),[x-17,y+4.6],[x+18,y+4.6],[x+15,y],[x-14,y]);o.r(hx('#b23a2f'),x-14,y,29,1);
    for(let k=0;k<5;k++)o.r(hx(pick2(i+k,['#e08a3c','#2f7fb5','#d9d2c4','#c2452f','#4f9a86'])),x-9+k*4.6,y+4.6,4.3,2.4+hash(i+k)*4);o.r(hx('#f4efe6'),x-15,y+4.6,4.4,7.4)}
  const cy=l=>{const u=(((l-202)%300)+300)%300/300;return 5+38*(2*u-1)**2},y0=cy(loc),y1=cy(loc+SEG);
  if(at(202)||at(502)||at(802)){
    for(const m of[-1,1]){o.r(hx(red),m*10-1,-26,2,71);o.r(hx(red,-.32),m*10+(m>0?-1:.35),-26,.65,71);o.r(hx(red,.15),m*10-1.3,44.6,2.6,1.2)}
    for(const [y,h] of[[14,2.4],[27,2],[40,2]]){o.r(hx(red),-9.2,y,18.4,h);o.r(hx(red,-.32),-9.2,y,18.4,.6)}
    blinker(0,()=>{for(const m of[-1,1])o.e('#fff2b8',m*10,46.4,.5,.5)});
  }
  for(const m of[-1,1]){const x=m*9.6;
    if(i%2==0)o.r(hx(red,-.12),x-.06,0,.12,y0);
    poly(hx(red),[o.X+x*s-.2*s,o.Y-y0*s],[o.X+x*s+.2*s,o.Y-y0*s],[b[0]+x*b[2]+.2*b[2],b[1]-y1*b[2]],[b[0]+x*b[2]-.2*b[2],b[1]-y1*b[2]]);
    const t=max(1,.45*s);poly(hx(red,.12),[o.X+x*s,o.Y-y0*s-t/2],[o.X+x*s,o.Y-y0*s+t/2],[b[0]+x*b[2],b[1]-y1*b[2]+t/2],[b[0]+x*b[2],b[1]-y1*b[2]-t/2]);
    if(i%12==5)lamp(o,m,hx('#8f3226'))}
 },
 /* city */(o,loc,at)=>{
  if(o.i%6==0){tower(o,-1);tower(o,1)}
  if(o.i%8==0)for(const m of[-1,1])lamp(o,m,o.hx('#6a7380'));
  if(o.i%8==4)for(const m of[-1,1]){const x=m*11.4;o.r(o.hx('#5b4334'),x-.12,0,.24,2.4);o.e(o.hx('#2f5a48'),x,3.4,1.3,1.5);o.e(o.hx('#417a5c'),x-.35,3.8,.7,.8)}
  if(at(330))overpass(o,0);if(at(810))overpass(o,1);
 },
 /* snow pass */(o,loc,at)=>{
  const {i}=o;
  if(i%2==0){pine(o,18+hash(i+5)*22,i+90);pine(o,-(22+hash(i+7)*26),i+300)}
  if(i%3==0)pine(o,-(12.5+hash(i)*7),i);if(i%3==1)pine(o,12.5+hash(i+1)*5,i+40);
  if(i%7==3)boulder(o,11.4+hash(i)*2,1.1+hash(i+1),hex('#c4d2e6'));
  if(at(280)||at(720))cabin(o,-24);if(at(420)||at(860))cabin(o,16);
  if(i%4==2)for(const m of[-1,1]){o.r(o.hx('#e2362b'),m*9-.07,0,.14,2.2);o.r('#fff',m*9-.07,1.1,.14,.4)}
  if(at(552)){for(const m of[-1,1]){o.r(o.hx('#6b7480'),m*34-.7,-20,1.4,50)}o.r(o.hx('#3a4350'),-200,29.6,400,.18);
    o.live(o=>{for(let k=0;k<5;k++){const x=((CLOCK*5+k*52)%260)-130;o.r(o.hx('#3a4350'),x-.1,27.4,.2,2.3);o.r(o.hx(k%2?'#e2362b':'#f4b821'),x-2,23.6,4,3.8);o.r(o.hx('#cfe6f4'),x-1.6,25.2,3.2,1.6)}})}
 },
 /* canyon */(o,loc,at)=>{
  const {i}=o;
  if(i%5==1)cactus(o,-(11+hash(i)*4));if(i%6==3)cactus(o,10.8+hash(i)*2.6);
  if(i%4==0)boulder(o,-(12+hash(i+2)*5),.7+hash(i)*1.6,hex('#b9502c'));if(i%7==2)boulder(o,11.5+hash(i)*3,.6+hash(i+4)*1.3,hex('#b9502c'));
  if(at(480)||at(760))arch(o);
  if(at(230)){const x=11.6,c=hash(1);o.r(o.hx('#7b4a33'),x,0,.35,8);o.r(o.hx('#7b4a33'),x+4.6,0,.35,8);o.r(o.hx('#fff3d6'),x-.8,5,6.6,3.8);o.r(o.hx('#e2362b'),x-.6,5.2,6.2,3.4);if(o.s>3.4){g.fillStyle='#fff3d6';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${1.7*o.s}px Overpass,sans-serif`;g.fillText('DINER',o.X+(x+2.5)*o.s,o.Y-6.8*o.s)}}
 },
 /* jungle */(o,loc,at)=>{
  const {i}=o;
  if(at(380))temple(o,24);if(at(700))falls(o,17);
  if(i%2==0&&(o.s>1.5||i%4==0)){jtree(o,20+hash(i+5)*26,i+90);jtree(o,-(19+hash(i+7)*24),i+300)}
  if(i%4==1)jtree(o,-(12.4+hash(i)*4),i);if(i%4==3)jtree(o,12.6+hash(i+1)*4,i+40);
  if(i%3==0)fern(o,-(10.2+hash(i)*2.4),i);if(i%3==1)fern(o,10.4+hash(i+2)*2.2,i+9);
  if(i%9==4)boulder(o,(hash(i)>.5?1:-1)*(10.8+hash(i+1)),.7+hash(i)*.8,hex('#6b7a5c'));
  if(((loc%176)+176)%176<SEG&&loc>150)canopy(o,i);if(at(552))ropeBridge(o);if(i%26==9)birds(o,i);
 },
 /* desert at night */(o,loc,at)=>{
  const {i}=o,a='#33504c',b='#243a3c';
  if(at(300))motel(o);if(at(620))station(o);if(at(820))dish(o);if(at(936))ufo(o);if(at(470))camp(o);
  if(i%7==1)cactus(o,-(11.4+hash(i)*6),a,b);if(i%8==3&&!(loc>280&&loc<340))cactus(o,15+hash(i)*6,a,b);
  if(i%5==0)boulder(o,(i%2?1:-1)*(11.6+hash(i+2)*8),.5+hash(i)*1.2,hex('#5a6796'));
  if(i%10==0)pole(o);
 },
 /* neon harbour */(o,loc,at)=>{
  const {i}=o,q=((loc%200)+200)%200;
  if(i%23==5)freighter(o,i);if(at(640))ferris(o);if(at(330)||at(760))crane(o);
  if(i%6==0){const j=i/6;if(j%3)warehouse(o,j);else containers(o,15.6+hash(j)*2,j)}
  if(i%6==3)containers(o,21+hash(i)*5,i);
  if(i%4==1)stall(o,i);if(i%3==0)o.r(o.hx('#20232f'),-13.4,-.2,.5,.9);
  if(i%8==4)for(const m of[-1,1])lamp(o,m,o.hx('#59607c'));
  if(q<SEG&&loc>60)neonArch(o);if(q>=100&&q<100+SEG)lanterns(o,i);
 }
];
const pick2=(i,a)=>a[floor(hash(i+77)*a.length)];

/* ================= CARS ================= */
let AMB=1,NITE=0;
function ambience(z){const tun=inTunnel(z),d=where(z,EASE).d;AMB=tun?.78:d.light*(1-wx.dark*.22);NITE=tun?.8:max(d.night,wx.dark*.8,wx.fog*.55);return tun}
const tone=(c,k)=>GPU.rec?Object.assign(hex(c),{k}):css(hex(c).map(v=>min(255,v*k*AMB)));
function box(x,z,w,l,y0,y1,c,o={}){
  const w2=o.w2??w,r=o.rake||0,f=o.nose||0;
  const A=P(x-w/2,y0,z),B=P(x+w/2,y0,z),C=P(x+w2/2,y1,z+r),D=P(x-w2/2,y1,z+r);
  const E=P(x-w/2,y0,z+l),Q=P(x+w/2,y0,z+l),I=P(x+w2/2,y1,z+l-f),J=P(x-w2/2,y1,z+l-f);
  const side=(p,q,s)=>(q[0]-p[0])*(s[1]-p[1])-(q[1]-p[1])*(s[0]-p[0]);
  const R=GPU.rec;if(R)R.cull=true;
  if(R||side(E,A,J)<0)poly(o.sideL||tone(c,.86),E,A,D,J);
  if(R||side(B,Q,C)<0)poly(o.side||tone(c,.62),B,Q,I,C);if(R)R.cull=false;
  if(f)poly(o.glass||tone(c,1),I,Q,E,J);
  poly(o.top||tone(c,1.12),D,C,I,J);poly(o.rear||tone(c,.8),A,B,C,D);
}
function rect(x,z,l,r,y0,y1,c){poly(c,P(x+l,y0,z),P(x+r,y0,z),P(x+r,y1,z),P(x+l,y1,z))}
/* soft round light */
function lightAt(p,r,c){if(GPU.on)return g.disc(p[0],p[1],r,r,c);g.fillStyle=c;g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill()}
/* the shadow under a car that may stand at an angle. al: how dark */
function castShade(x,z,w,l,turn=0,al=.62){
  const c=cos(turn),s=sin(turn),at=(u,v)=>P(x+.1+u*c+v*s,0,z+l/2-u*s+v*c),a=w/2,b=l/2;
  if(GPU.on)return g.soft(at(-a-.46,-b-.5),at(a+.46,-b-.5),at(a+.46,b+.42),at(-a-.46,b+.42),al);
  const k=.32,u=a+.06,v=b+.1;poly(`rgba(15,10,30,${al*.65})`,at(k-u,-v),at(u-k,-v),at(u,k-v),at(u,v-k),at(u-k,v),at(k-u,v),at(-u,v-k),at(-u,k-v));
}
/* tail lights and headlights stretch out across a wet road */
function reflect(p,s,c){if(wx.rain<.2||NITE<.3||s<9)return;const a=g.globalAlpha,l=2.6*s,w=.4*s,q=g.createLinearGradient(0,p[1],0,p[1]+l);q.addColorStop(0,c);q.addColorStop(1,c+'00');g.globalAlpha=a*.5*wx.rain;g.fillStyle=q;g.beginPath();g.moveTo(p[0]-w*.5,p[1]);g.lineTo(p[0]+w*.5,p[1]);g.lineTo(p[0]+w*.8,p[1]+l);g.lineTo(p[0]-w*.8,p[1]+l);g.fill();g.globalAlpha=a}
/* vans, trucks and buses */
function lorryBody(c,far){
  const {x,z,w,l}=c,Z=z-.02,R=GPU.rec;
  if(!R)castShade(x,z,w,l);
  const glass='#27384a';
  if(c.t=='truck'){
    box(x,z,w,l-2.4,.55,3.5,'#f4efe6',{top:tone(c.c,1.1)});
    rect(x,Z,-w/2+.12,w/2-.12,1,3.3,tone(c.c,.95));rect(x,Z,-.04,.04,1,3.3,tone(c.c,.6));
    for(const s of[-1,1])rect(x,Z,s*.55-.3,s*.55+.3,0,.6,'#1c1c22');
  }else if(c.t=='bus'){
    box(x,z,w,l,.4,3.2,c.c);const gl=NITE>.6?'#ffe2a0':glass;
    for(const m of[-1,1])if(R||m*(cx-x)>w/2)for(let k=0;k<5;k++){const X=x+m*(w/2+.01),a=z+.6+k*2,q=[P(X,1.6,a),P(X,2.7,a),P(X,2.7,a+1.6),P(X,1.6,a+1.6)];if(R)R.cull=true;poly(gl,...(m>0?q.reverse():q));if(R)R.cull=false}
    rect(x,Z,-w*.4,w*.4,1.7,2.7,gl);rect(x,Z,-w*.3,w*.3,2.8,3.08,'#1d2430');for(const s of[-1,1])rect(x,Z,s*.85-.2,s*.85+.2,0,.45,'#1c1c22');
  }else{
    const van=c.t=='van',hh=van?1.15:.88;if(!far)for(const s of[-1,1])rect(x,z,s*(w/2-.22)-.17,s*(w/2-.22)+.17,0,.5,'#17171d');
    box(x,z,w,l,.28,hh,c.c);
    if(van){box(x,z+.05,w*.98,l-1,hh,2.05,c.c,{w2:w*.9,rake:.1,nose:.5,glass});rect(x,z+.05,-w*.36,w*.36,1.35,1.85,glass)}
    else box(x,z+.55,w*.9,l*.6,hh,1.42,c.c,{w2:w*.68,rake:.5,nose:.8,side:'#1d2a38',sideL:glass,rear:'#2d4055',glass});
  }
}
/* what stands between the camera and your own car can be seen through, or a bus behind you would hide everything */
const veil=c=>{
  let v=1;if(!CAM.hood&&mode=='play'&&c.z<G.z-1){const l=c.l||4.5,t=clamp((c.z+l*.6-cz)/max(1,G.z-cz),0,1);if((l>9?3.5:CAR[c.model]?.H||1.6)>camY+(.8-camY)*t-.1)v=clamp(.3+(abs(c.x-cx-(G.x-cx)*t)-(c.w||1.9)/2-t*MINE.W/2)*1.6,.3,1)}
  c.vl=(c.vl??1)+(v-(c.vl??1))*.16;
  /* and nothing vanishes at once: it fades when it falls behind */
  return c.veil=c.vl*(CAM.hood||mode!='play'?1:max(clamp((c.z-cz-2.5)/2.2,0,1),GPU.on?clamp((c.z+(c.l||4.5)-G.z+.5)/2.5,0,1):0));
};
function drawCar(c){
  const {x,z,w,l}=c,far=z-cz>90,Z=z-.02,tun=ambience(z),tail=NITE>.4?'#ff4a3c':'#c3241d';g.globalAlpha=clear(z)*(CLEAR1?1:c.veil??1);
  const real=GPU.on&&Models.ready&&LORRY[c.t];
  if(real)Track.car(Track.model(real.id,0,false,false,F/max(z-cz,1.2)<8).mesh,x,z,l,g.globalAlpha,hex(c.c),c.skew,c.hop);else if(GPU.on)Track.car(Track.lorry(c).mesh,x,z,l,g.globalAlpha,[255,255,255],c.skew,c.hop);else lorryBody(c,far);
  const lx=real?real.tail[0]:w/2-.27,ty=real?real.tail[1]-.09:l>9?.7:.6,blink=c.blink>0||c.to!=c.lane&&c.to!=null;
  for(const s of[-1,1]){
    const amber=blink&&s==(LANES[c.to]>c.x?1:-1)&&CLOCK*5%2<1,q=P(x+s*lx,ty+.09,z);
    if(!real||amber)rect(x,Z,s*lx-.2,s*lx+.2,ty,ty+.18+(amber?.12:0),amber?'#ffc02e':tail);
    if(NITE>.4&&!far)glowAt(q,.85*q[2],'#ff4632',.6);if(!tun)reflect(P(x+s*lx,0,z),q[2],'#ff4a34');
  }
  if(!far&&!real)rect(x,Z,-.27,.27,.42,.6,'#f7f4e8');g.globalAlpha=1;
}
/* every other car: the same designs as the market, drawn with fewer panels */
const LOWCOL={white:'#f1f3f5',lit:'#22303f',sign:'#ffb13b',cream:'#fff1dc',candy:'#ff7fb2',waffle:'#c98a45',blue:'#2f7dff',rim:'#aab0b7',gloss:'#0d0f13',carbon:'#1c1e23',well:'#0a0b0d',redglass:'#5c0a0a',steel:'#9aa1aa',accent:'#d8202a',tyre:'#17181b',glass:'#22303f',black:'#111318',dark:'#1b1d22',trim:'#0f1116',tail:'#e0281e',red:'#c8201c',chrome:'#d3d8dd',mesh:'#15171b',slat:'#4a4f57',cross:'#4a4f57',slot:'#26292f',plate:'#f1f1ea',amber:'#e08a1e',seat:'#8a3b2a',head:'#fff6df',drl:'#ffffff'},shade=new Map();
function tint(col,k){const q=round(k*24),a=round(AMB*20),id=col+q+'/'+a;let v=shade.get(id);if(!v){if(shade.size>4000)shade.clear();shade.set(id,v=css(hex(col).map(n=>min(255,n*q/24*a/20))))}return v}
function drawLow(c,id,col){
  if(CAR[id]?.cop&&!c.cop&&!c.me)c=Object.assign(Object.create(c),{cop:1});
  const turn=c.on?180:c.turn||0,m=GPU.on&&Models.ready?turn==90?{L:CAR[id].W,W:CAR[id].L}:CAR[id]:lowCar(id,turn),{x,z}=c,w=m.W,tun=ambience(z);
  const r0=z-cz,s0=z+m.L,oA=bend(z)-b0-b1*r0+x-cx,oB=bend(s0)-b0-b1*(s0-cz)+x-cx,yA=camY-(hill(z)-h0-h1*.7*r0),yB=camY-(hill(s0)-h0-h1*.7*(s0-cz)),sc=F/max(r0,1.2);
  const Q=(px,py,pz)=>{const t=pz/m.L,s=F/max(r0+pz,1.2);return [W/2+(oA+(oB-oA)*t+px)*s,HOR+(yA+(yB-yA)*t-py)*s]};
  g.globalAlpha=clear(z)*(CLEAR1?1:c.veil??1);
  if(GPU.on)Track.car(Track.model(id,turn,c.cop,c.t=='taxi',sc<8).mesh,x,z,m.L,g.globalAlpha,hex(col||'#f4f6f8'),c.skew,c.hop);else{
  {const u=w/2+.06,k=.32,e=m.L+.08;poly('rgba(15,10,30,.4)',Q(k-u+.1,0,-.12),Q(u-k+.1,0,-.12),Q(u+.1,0,k),Q(u+.1,0,e-k),Q(u-k+.1,0,e),Q(k-u+.1,0,e),Q(.1-u,0,e-k),Q(.1-u,0,k))}
  if(turn==90)for(const [a,R] of[[m.zf,m.rf],[m.zr,m.rr]])for(const [k,cc] of[[1,'#141519'],[.66,tint('#aab0b7',.9)]]){const p=Q(a-w/2,R,-.01);g.fillStyle=cc;g.beginPath();g.ellipse(p[0],p[1],R*k*sc,R*k*sc,0,0,7);g.fill()}
  else{const seen=x<cx?1:-1;
    for(const [a,R] of[[m.zf,m.rf],[m.zr,m.rr]]){for(const e of[-1,1])poly('#121317',Q(e*(w/2-.02),0,a-R*.8),Q(e*(w/2-m.tw),0,a-R*.8),Q(e*(w/2-m.tw),R*1.5,a-R*.6),Q(e*(w/2-.02),R*1.5,a-R*.6));
      if(sc>6)for(const [k,cc] of[[1,'#141519'],[.66,tint('#aab0b7',.9)]]){const p=[];for(let i=0;i<10;i++){const t=i/10*PI*2;p.push(Q(seen*(w/2-.01),R+sin(t)*R*k,a+cos(t)*R*k))}poly(cc,...p)}}}
  g.lineWidth=.7;const tiny=[1.5,2.5,5,6,8][ECO]/(sc*sc);
  for(const f of m.faces){
    if(f.a<tiny)continue;
    const p=f.v,a=Q(p[0][0],p[0][1],p[0][2]),b=Q(p[1][0],p[1][1],p[1][2]),e=Q(p[2][0],p[2][1],p[2][2]),d=Q(p[3][0],p[3][1],p[3][2]);
    if((e[0]-a[0])*(d[1]-b[1])-(e[1]-a[1])*(d[0]-b[0])>-.02)continue;
    const paint=f.mat=='paint',l=paint?tint(c.cop?(f.mid?'#f4f6f8':'#20252e'):col,f.k):f.mat=='tail'?(NITE>.4?'#ff4336':LOWCOL.tail):f.mat=='drl'||f.mat=='head'&&NITE>.3?'#ffffff':tint(LOWCOL[f.mat]||'#222',f.k+.15);
    g.fillStyle=l;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(e[0],e[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();if(paint&&(!lite||sc>12)){g.strokeStyle=l;g.stroke()}}
  if(c.t=='taxi')box(x,z+m.L*.45,.8,.35,1.42,1.7,'#fff3c4')}
  const B=(e,y,cc,r)=>lightAt(Q(e*(w/2-.26),y,-.02),r*sc,cc),blink=c.blink>0||c.to!=c.lane&&c.to!=null;
  if(turn!=90)for(const e of[-1,1]){
    if(c.on){const y=min(.72,m.H*.46);glowAt(Q(e*(w/2-.26),y,-.02),(NITE>.4?2:1)*sc,'#fff6d6',.8);B(e,y,'rgba(255,252,240,.9)',.13);if(!tun)reflect(Q(e*(w/2-.26),0,0),sc,'#fff2cc');continue}
    if(blink&&e==(LANES[c.to]>c.x?1:-1)&&CLOCK*5%2<1){glowAt(Q(e*(w/2-.26),.8,-.02),.9*sc,'#ffb428',.8);B(e,.8,'#ffc02e',.15)}else if(NITE>.4)glowAt(Q(e*(w/2-.26),.8,-.02),.85*sc,'#ff4632',.55);
    if(!tun)reflect(Q(e*(w/2-.26),0,0),sc,'#ff4a34');
  }
  if(c.cop&&!c.dead){
    const y=m.H*(turn==90?.99:1),zz=m.L*.46,on=calm?2:floor(CLOCK*9)%2,wide=turn==90?.2:.56;poly('#20252e',Q(-wide,y,zz),Q(wide,y,zz),Q(wide,y+.17,zz),Q(-wide,y+.17,zz));
    for(const [e,cc] of[[-1,'#ff3b30'],[1,'#3d7bff']])if(on==2||(on?1:-1)==e){poly(cc,Q(e*.04,y+.02,zz-.02),Q(e*wide,y+.02,zz-.02),Q(e*wide,y+.16,zz-.02),Q(e*.04,y+.16,zz-.02));glowAt(Q(e*wide*.6,y+.1,zz),2.7*sc,cc,.9)}
  }
  if(c.tag&&r0>3){const p=Q(0,m.H+.55,m.L*.4),t=c.tag;g.font='900 15px Overpass,"Trebuchet MS",sans-serif';const tw=g.measureText(t).width+30,x=clamp(p[0],tw/2+6,W-tw/2-6)-tw/2,y=p[1]-28;g.fillStyle='#14171c';g.beginPath();g.roundRect(x-2,y-2,tw+4,29,5);g.fill();g.fillStyle='#fbfaf6';g.beginPath();g.roundRect(x,y,tw,25,3);g.fill();g.fillStyle='#0b4f9e';g.fillRect(x,y,12,25);g.fillStyle='#14171c';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+tw/2+6,y+14)}
  g.globalAlpha=1;
}
/* your car: a photograph of the real 3D model, taken from the matching angle */
function tails(c){if(c.tail&&Studio.ok)return c.tail[0]<.1?[0,c.tail[1]]:c.tail;const t=(c.rear||[]).filter(p=>p[1]=='tail');let x=0,y=0,n=0;for(const p of t)for(const q of p)if(Array.isArray(q)&&abs(q[0])<c.W/2){x+=abs(q[0]);y+=q[1];n++}return n?[x/n,y/n]:[0,c.rear.find(p=>p[1]=='tail')[2]]}
function beams(x,z,L,yaw){const u=P(x,0,z+L),v=P(x,0,z+38),q=g.createLinearGradient(0,u[1],0,v[1]),k=wx.fog>.4?.4:.28;q.addColorStop(0,`rgba(255,240,190,${k})`);q.addColorStop(1,'rgba(255,240,190,0)');poly(q,P(x-.8,.02,z+L),P(x+.8,.02,z+L),P(x+4.8+yaw*30,.02,z+38),P(x-4.8+yaw*30,.02,z+38))}
/* which photographs of your car to show, bottom one first: this world, the next one fading in, then the tunnel's lamps */
let TUN=0;
function moods(z){const w=where(z,SKYEASE),l=[[w.a,1]];if(w.f>.02)l.push([w.b,w.f]);if(w.f>.98)l.shift(),l[0][1]=1;if(TUN>.02)l.push(['tunnel',TUN]);if(TUN>.98)return [['tunnel',1]];return l}
const skiesAhead=z=>{const w=where(z+6,SKYEASE),l=[w.a],left=START[ROUTE.indexOf(w.a)+1]-w.u;if(w.b!=w.a&&left<800)l.push(w.b);if(wx.kind!='clear'||wx.dark>.02||left<800)l.push('storm');return l};
/* the photographs worth having ready */
function moodsAhead(z){const w=where(z+3,SKYEASE),l=[w.a],left=START[ROUTE.indexOf(w.a)+1]-w.u;if(left<620&&w.b!=w.a)l.push(w.b);if(TUBES.some(b=>{const d=((b-100-w.u)%LAP+LAP)%LAP;return d<520||d>LAP-205})||LONG&&z<LONG[1]+205)l.push('tunnel');return l}
/* the car turned by d more than its nearest photograph shows: the near end slides across as a whole, and from the boot up the picture slants towards the far end */
function between(im,X,Y,s,d,c){
  const B=Studio.BOX,Y0=c.H*.75,top=c.H*(.7+.2*clamp((c.H-1.35)/.4,0,1)),mid=camY-(camY-top)*BACK/(BACK+c.L/2),q=c.L*.46*d,m=q/max(.25,mid-Y0),cut=round((B.hi-Y0)/(B.hi-B.lo)*im.height),y=Y+cut/im.height*(B.hi-B.lo)*s,w=B.w*2*s;
  g.drawImage(im,0,cut,im.width,im.height-cut,X-q*s,y,w,(im.height-cut)/im.height*(B.hi-B.lo)*s);
  g.save();g.transform(1,0,-m,1,m*y-q*s,0);const n=min(im.height,cut+2);g.drawImage(im,0,0,im.width,n,X,Y,w,n/im.height*(B.hi-B.lo)*s);g.restore();
}
/* where a point of your car is on the screen, in exactly the picture that is shown: the picture is turned by a, leaning by roll, and pinned at X, Y, the ground under its rear bumper.
   x is to the right and y up from the middle of the car on the road, z towards you, all in metres. Answers [x, y, size of a metre] */
function onCar(X,Y,s,a,roll,up,x,y,z){
  const u=x*cos(roll)-y*sin(roll),v=x*sin(roll)+y*cos(roll),ex=u*cos(a)-z*sin(a),ez=u*sin(a)+z*cos(a),L=MINE.L/2,k=BACK/max(.8,BACK+L-ez),eye=(Y-HOR)/s;
  return [X+ex*s*k,Y-(eye+(v-eye)*k+up)*s,s*k];
}
function drawMine(){
  const c=MINE,x=G.x,z=G.z,yaw=heading(),L=c.L,w=c.W,tun=ambience(z+3);
  if(NITE>.45)beams(x,z,L,yaw);if(CAM.hood)return;
  const pose=G.spin||CAM.pose||(CAM.live?{yaw:0}:null),turned=pose?.yaw||0;
  castShade(x,z,w,L,pose?turned:yaw,.66/(1+(pose?.hop||0)));
  if(FIT.glow){const a=P(x,0,z+L/2),b=P(x,0,z-.7),t=P(x,0,z+L+.6),ry=(b[1]-t[1])/2,q=g.createRadialGradient(0,0,0,0,0,1),k=NITE>.4?'cc':'77';q.addColorStop(0,FIT.glow+k);q.addColorStop(.6,FIT.glow+k);q.addColorStop(1,FIT.glow+'00');g.save();g.translate(a[0],(b[1]+t[1])/2);g.scale(w*a[2],ry);g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()}
  const p=P(x,0,z),s=p[2],B=Studio.BOX;if(CAM.live)p[0]=P(x,0,z+L/2)[0];         /* seen from the side, the middle of the car has to be in its place, or it floats next to its shadow */
  const a=yaw+(dBend(z+L/2)-b1)-Math.atan((x-cx)/(BACK+L/2)),bob=(calm?0:sin(CLOCK*31)*.006*min(1,G.v/40))-SURGE*.022,lit=moods(z+3),[tx,ty]=tails(c),lamp=G.braking;
  const live=pose&&Smash.paint(p,a,lit),face=cos(a+turned),spot=(x,y,z=L/2)=>onCar(p[0],p[1],s,a+turned,live?pose.roll||0:0,live?pose.hop||0:bob,x,y,z);if(live&&face<.12)return;
  if(!tun)for(const e of tx?[-1,1]:[0])reflect(spot(e*tx,0,L/2+.1),s,'#ff4a34');
  /* a motorbike leans into the bend, a car rolls a little the other way */
  const lean=c.bike&&!pose&&abs(G.steer)>.01,tilt=pose||calm?0:c.bike?G.steer*.4:-G.steer*.021*min(1,G.v/40);if(tilt){g.save();g.translate(p[0],p[1]);g.rotate(tilt);g.translate(-p[0],-p[1])}
  if(live);else if(Studio.ok){const at=im=>{if(!im)return;const X=p[0]-B.w*s,Y=p[1]-(B.hi+bob+(pose?.hop||0))*s,d=im.at==null?0:clamp(a+turned-im.at,-.09,.09);if(abs(d)>.002)between(im,X,Y,s,d,c);else g.drawImage(im,X,Y,B.w*2*s,(B.hi-B.lo)*s)};for(const [m,o] of lit){g.globalAlpha=o;at(Studio.shot(a+turned,m))}if(wx.dark>.05&&TUN<.95){g.globalAlpha=wx.dark*.4*(1-TUN);at(Studio.flat(a+turned))}g.globalAlpha=1}
  else drawLow({x,z,lane:0},c.id,FIT.paint);
  if(tilt)g.restore();
  if(lamp||NITE>.4)for(const e of tx?[-1,1]:[0]){const q=spot(e*tx+(lean?G.steer*.4*ty:0),ty),r=(lamp?.62:.4)*s*(live?min(1,face*1.6):1);if(lite){glowAt(q,r*1.25,lamp?'#ff5a46':'#ff4632',lamp?1:.6);continue}const h2=g.createRadialGradient(q[0],q[1],0,q[0],q[1],r);h2.addColorStop(0,lamp?'rgba(255,90,70,.95)':'rgba(255,70,50,.45)');h2.addColorStop(1,'rgba(255,50,30,0)');g.fillStyle=h2;g.fillRect(q[0]-r,q[1]-r,r*2,r*2)}
  if(G.burn)TONGUES=()=>{const ex=(c.ex||[[.55,.3,.06]]).slice(0,lite?1:2),o=g.globalCompositeOperation,deep='#'+mix(hex(FIT.fire),[235,60,20],.5).map(v=>round(v).toString(16).padStart(2,'0')).join('');for(const [ex0,ey] of ex)for(const e of ex0?[-1,1]:[0]){
    const X=e*ex0,n=1.5+random()*.9,a=spot(X,ey,L/2+.02),s=a[2];
    /* a soft glow, then three tongues inside each other, each shorter and hotter */
    glowAt(a,s*.6,FIT.fire,.8,s*.48);
    for(const [r,k,cc,al] of[[.15,1,deep,.75],[.115,.74,FIT.fire,.85],[.065,.42,'#ffffff',.95]]){g.globalCompositeOperation=k<.5?'lighter':o;const t=spot(X+(random()-.5)*.08*k,ey-.16*k,L/2+n*k),w=r*s,q=g.createLinearGradient(0,a[1]-w,0,max(t[1],a[1]+1));q.addColorStop(0,cc);q.addColorStop(.45,cc);q.addColorStop(1,cc+'00');g.fillStyle=q;g.globalAlpha=al;g.beginPath();g.moveTo(a[0]-w,a[1]);g.bezierCurveTo(a[0]-w*1.3,a[1]+(t[1]-a[1])*.45,t[0]-w*.3,t[1]-(t[1]-a[1])*.2,t[0],t[1]);g.bezierCurveTo(t[0]+w*.3,t[1]-(t[1]-a[1])*.2,a[0]+w*1.3,a[1]+(t[1]-a[1])*.45,a[0]+w,a[1]);g.arc(a[0],a[1],w,0,PI,true);g.fill()}
    g.globalAlpha=1;g.globalCompositeOperation=o}}
  if(G.pow.shield>0){const q=P(x,.75,z+L*.4),r=2.5*s;g.strokeStyle='rgba(120,205,255,.85)';g.lineWidth=2.5;g.fillStyle='rgba(120,205,255,.16)';g.beginPath();g.ellipse(q[0],q[1],r*.82,r*.86,0,0,7);g.fill();g.stroke()}
}
function drawBonnet(){
  const lit=moods(cz+4),im=Studio.hood(lit[0][0]),tip=G.steer*-9,bob=calm?0:sin(CLOCK*29)*1.1*min(1,G.v/40);
  if(im){const y=HOR-H*.06+bob+3,t=H*1.06-HOR+8;for(const [m,o] of lit){const q=Studio.hood(m);if(q){g.globalAlpha=o;g.drawImage(q,tip-6,y,W+12,t)}}g.globalAlpha=1}
  else{const y=H*(H>560?.7:.74);g.fillStyle=tone(FIT.paint,.9);g.beginPath();g.moveTo(-10,H+10);g.lineTo(-10,y+40);g.quadraticCurveTo(W/2+tip,y-26,W+10,y+40);g.lineTo(W+10,H+10);g.fill()}
  /* the dashboard covers what is left below a short bonnet */
  if(NOSE.dash<H){const y=NOSE.dash+bob-4,q=g.createLinearGradient(0,y-10,0,H);q.addColorStop(0,'#2b2e36');q.addColorStop(.16,'#1b1d23');q.addColorStop(1,'#0f1014');g.fillStyle=q;g.beginPath();g.moveTo(-20,H+20);g.lineTo(-20,y+10);g.quadraticCurveTo(W/2,y-14,W+20,y+10);g.lineTo(W+20,H+20);g.fill();g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=1.5;g.stroke()}
}
function drawCoin(c){
  if(c.got)return;const p=P(c.x,1,c.z),s=p[2],t=calm?.8:abs(cos(CLOCK*3.4+c.z*.12)),q=P(c.x,0,c.z);
  if(lite)return coinPic(c,p,q,s,t);
  if(GPU.on){const w=max(t,.12);g.globalAlpha=clear(c.z);g.disc(q[0],q[1],.5*s*t+.1,.14*s,'rgba(20,10,30,.28)');g.disc(p[0]+.08*s,p[1],.68*s*w,.68*s,'#b8790a');g.disc(p[0],p[1],.68*s*w,.68*s,'#ffc62e');if(s>7)for(const [y,r] of[[-.2,.15],[.18,.2]]){g.disc(p[0],p[1]+y*s,(r+.06)*s*w,(r+.06)*s,'#a86a06');g.disc(p[0],p[1]+y*s,(r-.06)*s*w,(r-.06)*s,'#ffc62e')}else g.disc(p[0],p[1],.3*s*w,.3*s,'#e59a14');g.globalAlpha=1;return}
  g.globalAlpha=clear(c.z);g.fillStyle='rgba(20,10,30,.28)';g.beginPath();g.ellipse(q[0],q[1],.5*s*t+.1,.14*s,0,0,7);g.fill();
  const e=(c,r,x)=>{g.fillStyle=c;g.beginPath();g.ellipse(p[0]+x*s,p[1],r*s*max(t,.12),r*s,0,0,7);g.fill()};
  e('#b8790a',.68,.08);e('#ffc62e',.68,0);if(s>7){g.strokeStyle='#a86a06';g.lineWidth=max(.7,.12*s);for(const [y,r] of[[-.2,.15],[.18,.2]]){g.beginPath();g.ellipse(p[0],p[1]+y*s,r*s*max(t,.12),r*s,0,0,7);g.stroke()}}else e('#e59a14',.3,0);g.globalAlpha=1;
}

/* ================= POWER-UPS, POLICE GEAR ================= */
const POWER={magnet:['Coin magnet','#c8141d',10],shield:['Shield','#0b6fc4',25],slow:['Slow motion','#6a4bc4',5],double:['Double coins','#c46f08',12],clock:['+5 seconds','#00703c',0],bolt:['Shock','#1c8fd0',0],pack:['Box','#a8703a',0]};
function drawPower(c){
  const y=1.35+(calm?0:sin(CLOCK*3+c.z)*.16),p=P(c.x,y,c.z),q=P(c.x,0,c.z),s=p[2],col=POWER[c.k][1],r=1.05*s;g.globalAlpha=clear(c.z);
  const beam=g.createLinearGradient(0,q[1]-7*s,0,q[1]);beam.addColorStop(0,col+'00');beam.addColorStop(1,col+'88');g.fillStyle=beam;g.fillRect(q[0]-.8*s,q[1]-7*s,1.6*s,7*s);
  g.fillStyle=col+'66';g.beginPath();g.ellipse(q[0],q[1],1.3*s,.36*s,0,0,7);g.fill();
  const sq=(q,cc)=>{g.fillStyle=cc;g.beginPath();g.roundRect(-q,-q,q*2,q*2,q*.24);g.fill()};g.save();g.translate(p[0],p[1]);g.rotate(PI/4);sq(r*.92,col);sq(r*.83,'#fff');sq(r*.74,col);g.restore();ink(c.k,p[0],p[1],r*.64,'#fff',col);g.globalAlpha=1;
}
function drawBlock(b){
  g.globalAlpha=clear(b.z);
  for(let l=0;l<3;l++)if(l!=b.gap){const x=LANES[l];drawLow({x,z:b.z,turn:90,cop:1},l%2?'fjell':'meister');
    g.globalAlpha=clear(b.z);for(let k=0;k<6;k++)rect(x,b.z-2.2,-2+k*.68,-1.32+k*.68,.55,.95,k%2?'#ffffff':'#e2362b');for(const m of[-1.8,1.8])rect(x,b.z-2.2,m-.07,m+.07,0,.6,'#8e959e');
    if(calm||CLOCK*3%2<1){const p=P(x,1.15,b.z-2.2);glowAt(p,1.7*p[2],'#ffaa28',.8);lightAt(p,.17*p[2],'#ffc02e')}}
  g.globalAlpha=clear(b.z);const X=LANES[b.gap];for(const m of[-1,1])for(let k=0;k<4;k++){const z=b.z-3-k*5,x=X+m*(2.05+k*.18);poly('#f2643d',P(x-.26,0,z),P(x+.26,0,z),P(x+.05,.8,z),P(x-.05,.8,z));poly('#fff',P(x-.17,.28,z),P(x+.17,.28,z),P(x+.11,.5,z),P(x-.11,.5,z))}
  g.globalAlpha=1;
}
function drawSpikes(b){
  g.globalAlpha=clear(b.z);
  for(let l=0;l<3;l++)if(l!=b.gap){const x=LANES[l];poly('#1b1e25',P(x-2.05,.02,b.z),P(x+2.05,.02,b.z),P(x+2.05,.02,b.z+.9),P(x-2.05,.02,b.z+.9));for(let k=0;k<12;k++){const u=x-1.95+k*.35;poly('#dfe4ea',P(u-.1,.03,b.z+.4),P(u+.1,.03,b.z+.4),P(u,.42,b.z+.4))}
    for(const m of[-2.05,2.05])if(calm||CLOCK*4%2<1){const p=P(x+m,.25,b.z);glowAt(p,1.4*p[2],'#ff3c32',.8);lightAt(p,.14*p[2],'#ff4a3c')}}
  g.globalAlpha=1;
}
function drawHeli(c){
  const p=P(c.x,15.5+(calm?0:sin(CLOCK*2)*.5),G.z+30),s=p[2],X=p[0],Y=p[1],t=P(c.lx,0,c.lz),r=3.1*t[2];
  g.fillStyle='rgba(235,244,255,.13)';g.beginPath();g.moveTo(X-.3*s,Y+1*s);g.lineTo(X+.3*s,Y+1*s);g.lineTo(t[0]+r,t[1]);g.lineTo(t[0]-r,t[1]);g.fill();
  g.fillStyle='#1c2230';g.beginPath();g.ellipse(X,Y,1.9*s,1.25*s,0,0,7);g.fill();g.fillStyle='#4a6076';g.beginPath();g.ellipse(X,Y+.15*s,1.25*s,.8*s,0,0,7);g.fill();g.fillStyle='#1c2230';g.fillRect(X-.16*s,Y-1.75*s,.32*s,.7*s);
  for(const m of[-1,1]){g.fillRect(X+m*1.1*s-.06*s,Y+.9*s,.12*s,.7*s);g.fillRect(X+m*1.1*s-.6*s,Y+1.55*s,1.2*s,.13*s)}
  const a=calm?1:abs(cos(CLOCK*23));g.fillStyle='rgba(20,24,34,.75)';g.beginPath();g.ellipse(X,Y-1.8*s,5.4*s*max(.25,a),.13*s,0,0,7);g.fill();g.fillStyle='rgba(20,24,34,.16)';g.beginPath();g.ellipse(X,Y-1.8*s,5.4*s,.4*s,0,0,7);g.fill();
  const on=floor(CLOCK*6)%2;lightAt([X-1.5*s,Y+.4*s],.3*s,on?'#ff3b30':'#701a16');lightAt([X+1.5*s,Y+.4*s],.3*s,on?'#1c3570':'#3d7bff');lightAt([X,Y+1.1*s],.34*s,'#fff');
}
/* the pool of light on the road under the helicopter */
function drawPool(c){const p=P(c.lx,.02,c.lz),n=P(c.lx,.02,c.lz-3.4),f=P(c.lx,.02,c.lz+3.4),y=(n[1]+f[1])/2,ry=max(2,(n[1]-f[1])/2);g.fillStyle='rgba(240,247,255,.22)';g.beginPath();g.ellipse(p[0],y,3.1*p[2],ry,0,0,7);g.fill();glowAt([p[0],y],4.6*p[2],'#f0f7ff',.5,ry*1.5)}

/* ================= THE ROAD BEHIND THE MENUS =================
   The same road, filmed with a longer lens. Your car is parked in the middle lane and the traffic goes round it. */
const SPOT={[COAST]:392,[BRIDGE]:330,[CITY]:236,[SNOW]:300,[CANYON]:330,[JUNGLE]:262,[DESERT]:215,[HARBOUR]:246};
const SET={w:0,sky:'clear',box:null,passers:[],next:0,name:null,label:'',floor:1e4,run:0,v:0,ink:1};      /* run and v: how far and how fast the car is rolling, on the title. ink: how much of the painted name can be seen */
const SHOW={name:'',show:1,back:9.6,y:1.55};
/* box: cx, gy (where the car stands on screen) and s (pixels per metre there) */
function frameSet(box){
  W=glassW();H=glassH();if(GPU.on)GPU.size(W,H,sharp);else{const w=round(W*sharp),t=round(H*sharp);if(cv.width!=w||cv.height!=t){cv.width=w;cv.height=t}g.setTransform(sharp,0,0,sharp,0,0)}
  CAM=SHOW;SET.box=box;F=box.s*SHOW.back;HOR=box.gy-SHOW.y*box.s;Sky.fit(W,HOR,F,sharp,max(.22,abs(W/2-box.cx)*2/(1.2*F)+.04));
}
function setCamera(){const z=worldStart(SET.w)+SPOT[SET.w]+SET.run;cz=z-SHOW.back;cx=0;camY=SHOW.y;b0=bend(cz);b1=dBend(cz);h0=hill(cz);h1=dHill(cz);return z}
/* the car's name in road paint, stretched like the words on a real road */
function roadName(t){
  const c=document.createElement('canvas');c.width=640;c.height=150;const q=c.getContext('2d');q.font='900 170px Overpass,"Trebuchet MS",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#f5f4ef';q.fillText(t,320,88,628);
  q.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){q.globalAlpha=.25+.6*random();q.fillRect(random()*640,random()*150,1+random()*5,1+random()*2.4)}for(let i=0;i<26;i++){q.globalAlpha=.16;q.fillRect(random()*640,0,2+random()*9,150)}return c;
}
function drawSet(dt){
  const z=setCamera(),B=SET.box;wx.kind=SET.sky;weather(0,SET.w);TUN=0;if(GPU.on)GPU.begin();g.save();g.translate(B.cx-W/2,0);
  backdrop(z,0);Holiday.sky(dt);const n0=floor(cz/SEG);for(let j=GPU.on?VIEW:0;j<=VIEW;j++)secs[j]=slice((n0+j)*SEG);
  const e=secs[VIEW],ty=min(HOR+3,e.p[1]);g.fillStyle=css(S.low);g.fillRect(-W,ty,W*3,H-ty+20);seaFill(e,ty);
  /* a few cars come and go */
  if(dt&&!calm){SET.next-=dt;if(SET.next<0){SET.next=1.6+random()*3.4;const on=random()<.5,c=CAR[pick(STREET)];if(!SET.passers.some(p=>p.on==on&&abs(p.z-(on?z+290:z+11))<22))SET.passers.push({model:c.id,x:on?-4.3:4.3,z:on||SET.v?z+290:z+11,v:on?-24-random()*8:15+random()*8,on,w:c.W,l:c.L,c:pick(PAINT),lane:0})}
    for(const p of SET.passers)p.z+=p.v*dt;SET.passers=SET.passers.filter(p=>p.z>z+(SET.v?-6:8)&&p.z<z+300)}
  SET.ink=SET.v?0:min(1,SET.ink+dt*2.2);
  const all=Models.done||U.flat?SET.passers.slice().sort((a,b)=>b.z-a.z):[];let k=0;ROAD.two=false;      /* while the cars are still loading the road is empty: standing in for them would only make the loading longer */
  layRoad(n0,i=>{for(;k<all.length&&all[k].z-.55>=i*SEG;k++)drawLow(all[k],all[k].model,all[k].c)});
  if(U.flat){const c=shownCar();drawLow({x:0,z:z-c.L/2,on:1,lane:0,to:0},c.id,shownCfg().paint)}         /* no 3D here: the simple model stands in */
  Title.smoke();
  if(SET.name&&SET.ink>0){const far=SHOW.back-2.62,near=SHOW.back-4.72,x=P(0,0,z-2)[0],wide=2.9,y0=HOR+SHOW.y*F/far,y1=HOR+SHOW.y*F/near,st=1/sharp;g.globalAlpha=.9*SET.ink;if(y1<SET.floor+3)for(let y=y0;y<y1;y+=st){const d=SHOW.y*F/(y-HOR),v=(far-d)/(far-near),ww=wide*F/d;g.drawImage(SET.name,0,v*149,640,1,x-ww/2,y,ww,st*1.6)}g.globalAlpha=1}
  if(S.snow>.1||wx.rain>.05||Holiday.snow){TUN=0;falling(0,false)}
  if(wx.dark>.05){g.fillStyle=`rgba(18,26,46,${wx.dark*.3*(1-S.night*.6)})`;g.fillRect(-W,-20,W*3,H+40)}
  g.restore();if(GPU.on)GPU.run(true);
}
/* where the parked car stands, for the 3D view laid over the road */
function setPark(){const z=setCamera(),B=SET.box,p=P(0,0,z);return {W:B.w||W,y0:max(0,round(B.gy-B.s*2.75)),y1:min(H,round(B.gy+B.s*(B.low||.66))),F,HOR,back:SHOW.back,y:(p[1]-HOR)/B.s,cx:p[0]+B.cx-W/2,mood:SET.w}}

/* ================= PAINT ONE FRAME ================= */
const seaFill=(e,ty)=>{if(S.sl>.5||S.sr>.5){const q=g.createLinearGradient(0,ty,0,max(ty+2,(S.sl>.5?e.L:e.R)[0][1])),k=wx.fog;q.addColorStop(0,css(mix(S.l0,S.low,.8+.2*k)));q.addColorStop(1,css(mix(S.l0,S.low,.5+.5*k)));g.fillStyle=q;if(S.sl>.5)g.fillRect(-W,ty,max(0,e.p[0]+W),H);if(S.sr>.5)g.fillRect(e.p[0],ty,W*2-e.p[0],H)}};
const secs=[];
/* paints the road from the horizon towards you. On slower phones the far ground is laid in longer pieces, always cut at the same places so that it does not flicker */
function layRoad(n0,after){
  if(GPU.on)return Track.lay(n0,after);
  if(lite)return layRoadLite(n0,after);
  const a=ECO?40:99,c=99;
  for(let j=VIEW-1;j>=0;j--){
    const i=n0+j,span=j>=c?4:j>=a?2:1;let far=secs[j+1];
    if(span>1){
      const s0=i-((i%span)+span)%span,e=s0+span,js=s0-n0,je=e-n0;
      if(js>=a&&je<=VIEW&&(js>=c||span==2)&&inTunnel(s0*SEG)==inTunnel((e-1)*SEG)&&secs[js].w.id==secs[je].w.id){
        if(i==e-1)ground(s0,secs[js],secs[je],true);far=null}
    }
    strip(i,secs[j],secs[j+1],far);after(i);
  }
}
function falling(v,inside){
  if(inside)return;const w=where(cz+10,EASE).id,sand=w==DESERT?wx.rain*.8+wx.fog*.3:0,snow=max(S.snow*(.75+wx.rain*1.6),Holiday.snow*(1-min(1,wx.rain*4))),rain=wx.rain*(1-min(1,S.snow*1.2))*(w==DESERT&&wx.kind=='storm'?.1:1),less=ECO>1?.5:1;
  if(snow>.08){g.fillStyle='#fff';for(let i=0,n=round(90*snow*less);i<n;i++){const u=(hash(i)+(calm?0:CLOCK*(.35+v*.012)*(.6+hash(i+9)*.6)))%1,r=u*u*max(W,H)*.9,a=hash(i+30)*PI*2;g.globalAlpha=min(1,u*2)*.9;const q=.5+u*2.3;if(GPU.on){g.disc(W/2+cos(a)*r,HOR+sin(a)*r,q,q,'#fff');continue}g.beginPath();g.arc(W/2+cos(a)*r,HOR+sin(a)*r,q,0,7);g.fill()}}
  if(rain>.03){
    g.globalAlpha=1;g.strokeStyle='rgba(205,222,245,.36)';g.lineWidth=1.3;g.beginPath();
    for(let i=0,n=round(150*rain*less);i<n;i++){const x=calm?hash(i)*W:random()*W,y=calm?hash(i+300)*H:random()*H,l=13+random()*24*(.6+rain),k=(x-W/2)*.0011*v;g.moveTo(x,y);g.lineTo(x+k,y+l)}g.stroke();
    g.strokeStyle='rgba(225,235,250,.4)';g.lineWidth=1;g.beginPath();if(!calm)for(let i=0;i<16*rain;i++){const p=P(random()*15-7.5,0,cz+4+random()*34),r=.09*p[2];g.moveTo(p[0]+r,p[1]);g.ellipse(p[0],p[1],r,r*.4,0,0,7)}g.stroke()}
  if(sand>.08&&!calm){g.globalAlpha=1;g.strokeStyle='rgba(214,190,150,.3)';g.lineWidth=1.5;g.beginPath();for(let i=0;i<90*sand*less;i++){const x=random()*W*1.2,y=HOR*.6+random()*(H-HOR*.6),l=30+random()*70;g.moveTo(x,y);g.lineTo(x-l,y+4)}g.stroke()}
  g.globalAlpha=1;
}
/* ================= THE FEELING OF SPEED ================= */
/* the lens opens and the camera closes in as you speed up; nitro does it harder */
let CAMX=0,LEAN=0,SURGE=0,WASV=0;
function lens(dt){
  const go=mode=='play'||mode=='over'||mode=='replay';FAST+=((go?clamp((G.v-30)/42,0,1):0)-FAST)*min(1,dt*3);BURN+=((go&&G.burn?1:0)-BURN)*min(1,dt*(G.burn?7:3.2));
  LENS=calm||G.pow.slow>0?0:.16*max(0,FAST)**1.15+.13*BURN;F=F0*(1-LENS);
  /* the camera hangs a little behind the car in everything: it follows sideways a moment late, leans into the bend, and falls back when you pull away */
  if(calm||CAM.live||CAM.pose||mode=='replay'){CAMX=G.x;LEAN=SURGE=0}
  else if(go&&dt>0){const k=clamp((G.v-WASV)/dt/32,-1,1);CAMX=abs(G.x-CAMX)>6?G.x:CAMX+(G.x-CAMX)*min(1,dt*9);SURGE+=(k-SURGE)*min(1,dt*5);LEAN+=((Save.set.shake&&mode=='play'?clamp(G.steer,-1.2,1.2)*clamp(G.v/45,0,1)*(CAM.hood?.02:.014):0)-LEAN)*min(1,dt*4.5)}WASV=G.v;
  if(!CAM.hood)BACK=CAM.back*(1-LENS*.7+SURGE*.045);
}
const airHex=c=>'#'+mix(c,[255,255,255],.45).map(v=>round(v).toString(16).padStart(2,'0')).join(''),AIRS=[],DICE=Array.from({length:128},(_,i)=>hash(i));
/* a see-through colour. The graphics chip takes the numbers as they are, only a canvas needs them written out */
const sheer=(c,a)=>GPU.on?[c[0],c[1],c[2],a]:`rgba(${c[0]},${c[1]},${c[2]},${a})`;
/* mist, grit and wind that stand still in the world, so they rush past you */
function rushing(inside){
  const k=FAST*.75+BURN*.6;if(k<.06||calm)return;const id=where(cz+20,EASE).id,c=AIRS[id]||(AIRS[id]=airHex(WORLDS[id].mist)),D=DICE,wet=1+wx.rain*.7+wx.fog*.6,dim=1-.45*S.night,n=ECO>2?8:ECO?20:44,smoke=Save.gear.smoke&&shimmer(Save.gear.smoke);
  /* streaks of grit on the tarmac */
  g.lineCap='butt';g.strokeStyle='#fff';for(let i=0,m=ECO>2?6:ECO?16:30;i<m;i++){const L=70,z=cz+2.4+(((D[i+4]*L-cz)%L)+L)%L,x=(D[i+60]-.5)*15.6,a=P(x,.02,z),b=P(x,.02,z+1.2+G.v*.035);if(a[1]>H+60)continue;g.globalAlpha=(.05+.2*D[i+9])*k*dim;g.lineWidth=max(.6,.05*a[2]);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}g.globalAlpha=1;
  if(!inside)for(let i=0;i<n;i++){
    const L=120,z=cz+3+(((D[i]*L-cz*1.12)%L)+L)%L,r=z-cz,m=D[i+30]>.5?1:-1,x=m*(3.4+D[i+20]*8.5),p=P(x,.25+D[i+50]*1.5,z),fade=min(1,(r-2)/7)*min(1,(L-r)/50),w=(3.2+D[i+70]*5);
    glowAt(p,w*p[2],c,min(.95,.9*k*fade*wet)*dim,w*.3*p[2])}
  /* spray thrown up behind the wheels */
  if(!CAM.hood&&!inside)for(const e of[-1,1])for(let j=0;j<6;j++){const u=(CLOCK*4+j/6+(e>0?.09:0))%1,z=G.z-.2-u*3.4;if(z<cz+1.6)continue;const p=P(G.x+e*(.72+u*.5),.18+u*.4,z);glowAt(p,(.5+u*1.5)*p[2],smoke||(BURN>.4&&j%3==0?FIT.fire:c),(smoke?min(1,1.5*k):.8*k*wet*dim)*(1-u),(.3+u*.75)*p[2])}
}
/* smears the edges of the picture away from the point you are driving towards; the road ahead stays sharp */
function smear(){
  const k=FAST*.55+BURN*.75;if(calm||lite||k<.22||ECO)return;
  if(GPU.on){GPU.echo();for(let j=0;j<2;j++)GPU.smearOut(W/2,HOR,1+.02*(j+1)*k,W*(.3+.13*j),H*(.27+.08*j),HOR+(H-HOR)*.34,.42,W,H);return}
  /* one small copy of the picture, laid back twice: cheaper than copying the full one, and softer too */
  const w=round(W*.8),h=round(H*.8);if(ECHO.width!=w||ECHO.height!=h){ECHO.width=w;ECHO.height=h}ECHO.getContext('2d',{alpha:false}).drawImage(cv,0,0,w,h);
  for(let j=0;j<2;j++){const s=1+.02*(j+1)*k,x0=W/2-W/2*s,y0=HOR-HOR*s;g.save();g.beginPath();g.rect(-30,-30,W+60,H+60);g.ellipse(W/2,HOR+(H-HOR)*.34,W*(.3+.13*j),H*(.27+.08*j),0,0,7,true);g.clip('evenodd');g.globalAlpha=.42;g.drawImage(ECHO,x0,y0,W*s,H*s);g.restore()}
}
/* wind lines, and a tunnel of mist round the screen while the nitro burns */
const PURE=[255,255,255];
function windscreen(){
  const k=FAST*.5+BURN;if(calm||k<.12)return;const R=max(W,H)*.62,c=WORLDS[where(cz+20,EASE).id].mist,m=mix(c,[255,255,255],.5).map(v=>v|0);
  if(ECO<2){const q=g.createRadialGradient(W/2,HOR+(H-HOR)*.25,R*.42,W/2,HOR+(H-HOR)*.25,R*1.12);q.addColorStop(0,sheer(m,0));q.addColorStop(.6,sheer(m,.1*k*(1-.4*S.night)));q.addColorStop(1,sheer(m,.46*k*(1-.4*S.night)));g.fillStyle=q;g.fillRect(-20,-20,W+40,H+40);}
  for(let i=0,n=round((lite?7:16)*k);i<n;i++){const a=random()*PI*2,r=R*(.48+random()*.34),l=R*(.1+random()*.24)*k,w=.8+random()*2.4*k,x=cos(a),y=sin(a);g.fillStyle=BURN>.3&&i%3==0?FIT.fire+'99':sheer(PURE,.16+.3*random()*k);g.beginPath();g.moveTo(W/2+x*r,HOR+y*r);g.lineTo(W/2+x*(r+l)-y*w,HOR+y*(r+l)+x*w);g.lineTo(W/2+x*(r+l)+y*w,HOR+y*(r+l)-x*w);g.fill()}
}
function draw(dt){
  if(GPU.on)GPU.begin();
  lens(dt);
  aim(CAM.hood?G.x:G.x+(CAMX-G.x)*.65,G.z,D.l);TUN+=((inTunnel(G.z+3)?1:0)-TUN)*min(1,dt*5);
  g.save();const buzzing=calm||!Save.set.shake||mode!='play'?0:.5*FAST*FAST+1.5*BURN;if(shake||buzzing>.1)g.translate((random()-.5)*(16*shake+buzzing*2),(random()-.5)*(12*shake+buzzing*2));
  if(abs(LEAN)>2e-4){g.translate(W/2,HOR);g.rotate(-LEAN);g.translate(-W/2,-HOR)}
  backdrop(G.z);if(TUN<.5)Holiday.sky(dt);
  const n0=floor(cz/SEG);for(let j=GPU.on?VIEW:0;j<=VIEW;j++)secs[j]=slice((n0+j)*SEG);
  const e=secs[VIEW],ty=min(HOR+3,e.p[1]);
  g.fillStyle=css(S.low);g.fillRect(-20,ty,W+40,H-ty+20);
  seaFill(e,ty);
  const all=[...cars,...coins,...things,...G.cops,{x:G.x,z:G.z,me:true}];if(G.riv)all.push(G.riv);if(G.pals)all.push(...G.pals);if(G.ghost)all.push(G.ghost);if(G.rig)all.push(G.rig.c);if(G.tale?.car)all.push(G.tale.car);if(G.heli)all.push({z:G.heli.lz-3.4,draw:()=>drawPool(G.heli)});all.sort((a,b)=>b.z-a.z);
  const near=cz+(CAM.hood?1.3:2.5),one=c=>{
    if(c.me){Smash.draw(true);if(!(G.safe&&CLOCK*12%2<.8&&mode=='play'))drawMine();return Ribbon.road(0,G.x,G.z-.05,MINE.W*.4,MINE.H*.5,Save.gear.trail,G.burn)}
    if(c.id!=null&&c.tag){const t=Net.who(c.id)?.gear?.trail;if(t)Ribbon.road(c.id,c.x,c.z-.05,c.w*.4,.7,t,c.burn)}
    if((CAM.hood?c.z+(c.l||0):c.z)<near&&!(GPU.on&&!c.coin&&!c.draw&&c.l&&c.z+c.l>G.z-.5&&mode=='play')||c.z-cz>SIGHT*SEG)return;
    if(c.coin)drawCoin(c);else if(c.draw)c.draw(c);else{veil(c);const full=()=>c.model&&(c.tag||c.z-cz<125)?drawLow(c,c.model,c.c):drawCar(c);lite?drawCarPic(c,full):full()}
  };
  let k=0;while(k<all.length&&all[k].z>=(n0+VIEW)*SEG)k++;
  layRoad(n0,i=>{for(;k<all.length&&all[k].z-.55>=i*SEG;k++)one(all[k])});       /* .55: the shadow reaches that far behind a car, and the next piece of road would cut it off */
  if(CAM.hood||GPU.on)for(;k<all.length;k++)one(all[k]);
  if(TONGUES){TONGUES();TONGUES=null}                    /* after the road, or the strips nearer to you would cover the tips */
  Smash.draw();
  const inside=inTunnel(cz+4);if(G.heli&&!inside)drawHeli(G.heli);
  if(wx.dark>.05&&!inside){g.fillStyle=`rgba(18,26,46,${wx.dark*.3*(1-S.night*.6)})`;g.fillRect(-20,-20,W+40,H+40)}
  rushing(inside);smear();falling(G.v,inside);
  Wild.paint(dt,inside);if(!(G.pow.slow>0))windscreen();
  if(CAM.hood)drawBonnet();
  g.restore();
  if(G.pow.slow>0){const q=g.createRadialGradient(W/2,H*.5,min(W,H)*.35,W/2,H*.5,max(W,H)*.7);q.addColorStop(0,'rgba(110,80,220,0)');q.addColorStop(1,'rgba(110,80,220,.42)');g.fillStyle=q;g.fillRect(0,0,W,H)}
  if(G.star&&!calm){const k=.13+.08*G.star/5,on=floor(CLOCK*4)%2;for(const [x,c] of[[0,on?`rgba(255,40,40,${k*2})`:'rgba(255,40,40,0)'],[W,on?'rgba(50,110,255,0)':`rgba(50,110,255,${k*2})`]]){const q=g.createRadialGradient(x,H*.62,0,x,H*.62,W*.55);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,W,H)}}
  if(wx.flash>.05&&!inside){g.fillStyle=`rgba(230,238,255,${wx.flash*.22})`;g.fillRect(0,0,W,H)}
  if(flash>0){g.fillStyle=`rgba(255,255,255,${flash*.5})`;g.fillRect(0,0,W,H);flash-=dt*4}
  if(fade>0){g.fillStyle=`rgba(255,255,255,${min(1,fade)})`;g.fillRect(0,0,W,H);fade-=dt*2.5}
  if(GPU.on)GPU.run(true);
}
