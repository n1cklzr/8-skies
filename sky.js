/* THE SKIES: each world's sky is painted once, a little at a time, onto wide sheets: the sky itself, the clouds that drift
   across it, and the horizon in front. They slide sideways together as the road turns. */
'use strict';
const Sky=(()=>{
  /* ---------- noise that repeats sideways, so a cloud sheet can loop for ever ---------- */
  const PERM=new Uint8Array(512),LAT=new Float32Array(256);{let s=90210;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<256;i++){PERM[i]=i;LAT[i]=r()}for(let i=255;i>0;i--){const j=r()*(i+1)|0,t=PERM[i];PERM[i]=PERM[j];PERM[j]=t}for(let i=0;i<256;i++)PERM[i+256]=PERM[i]}
  function noise(x,y,px){
    const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),X0=((xi%px)+px)%px,X1=(X0+1)%px,A=PERM[yi&255],B=PERM[(yi+1)&255];
    const a=LAT[PERM[(X0+A)&255]],b=LAT[PERM[(X1+A)&255]],c=LAT[PERM[(X0+B)&255]],d=LAT[PERM[(X1+B)&255]];return a+(b-a)*u+(c-a+(a-b-c+d)*u)*v;
  }
  function fbm(x,y,px,n){let s=0,a=.5;for(let i=0;i<n;i++){s+=a*noise(x+i*17,y+i*31,px);x*=2;y*=2;px*=2;a*=.5}return s/(1-a*2+.0001)}
  const sm=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)},rgb=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`,H_=hex;
  const paper=(w,h)=>{const c=document.createElement('canvas');c.width=max(1,round(w));c.height=max(1,round(h));return c};

  /* paints a layer pixel by pixel at reduced size, pausing now and then so the game never stutters */
  function* pixels(w,h,s,f){
    const c=paper(w/s,h/s),q=c.getContext('2d'),im=q.createImageData(c.width,c.height),D=im.data,o=[0,0,0,0];
    for(let y=0,i=0;y<c.height;y++){for(let x=0;x<c.width;x++,i+=4){f((x+.5)/c.width,(y+.5)/c.height,o);D[i]=o[0];D[i+1]=o[1];D[i+2]=o[2];D[i+3]=o[3]*255}yield}
    q.putImageData(im,0,0);return c;
  }
  /* a layer of cloud seen from below. o: size (how many across), stretch, lo/hi (how much sky it covers), from/to (heights, 0 at the horizon), lit/dark colours, light direction */
  const veil=(w,h,o)=>pixels(w,h,o.s||2.4,(x,y,c)=>{
    const e=1-y,m=sm(o.from??0,(o.from??0)+(o.soft||.12),e)*(1-sm((o.to??1)-(o.soft2||.2),o.to??1,e));if(m<=0){c[3]=0;return}
    const v=o.stretch*Math.log(.1+e),u=x*o.size,wob=noise(u*.7+9,v*.7,round(o.size*.7)||1)*1.1,d=fbm(u+wob,v+wob*.5,o.size,o.n||5),k=sm(o.lo,o.hi,d);if(k<=0){c[3]=0;return}
    const d2=fbm(u+wob+(o.lx||0),v+wob*.5+(o.ly||.35),o.size,4),l=clamp(.5+(d-d2)*(o.gain||3.4),0,1),q=o.shade?o.shade(e,x):null,A=q?q[0]:o.dark,B=q?q[1]:o.lit;
    c[0]=A[0]+(B[0]-A[0])*l;c[1]=A[1]+(B[1]-A[1])*l;c[2]=A[2]+(B[2]-A[2])*l;c[3]=k*m*(o.a||1);
  });
  /* a round puff with a fairly crisp edge, tinted and kept */
  const PUFF=new Map();
  function puff(c){const id=c.map(v=>v|0).join();if(PUFF.has(id))return PUFF.get(id);const k=paper(96,96),q=k.getContext('2d'),r=q.createRadialGradient(48,48,0,48,48,48);r.addColorStop(0,rgb(c));r.addColorStop(.66,rgb(c));r.addColorStop(.84,rgb(c,.72));r.addColorStop(1,rgb(c,0));q.fillStyle=r;q.fillRect(0,0,96,96);if(PUFF.size>40)PUFF.clear();PUFF.set(id,k);return k}
  /* round bumps: how near a point is to the closest of many scattered dots */
  function bumps(x,y){
    const xi=Math.floor(x),yi=Math.floor(y);let m=4;
    for(let j=-1;j<2;j++){const A=PERM[(yi+j)&255];for(let i=-1;i<2;i++){const k=PERM[((xi+i)&255)+A],dx=xi+i+LAT[k]-x,dy=yi+j+LAT[(k+97)&255]-y,d=dx*dx+dy*dy;if(d<m)m=d}}
    return 1-Math.sqrt(m);
  }
  /* a heap cloud: flat shaded base, bright rounded heads on the side that faces the sun. Returns a small canvas */
  function* heap(w,h,pal,seed,lx=-.5,o={}){
    const lumps=[],n=o.n||5;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1+(hash(seed+i*3.3)-.5)*.34;lumps.push([u*.82,(.4+.6*hash(seed+i*7.7))*(1-.62*u*u),(.2+.16*hash(seed+i*5.1))*(o.fat||1)])}
    const big=max(...lumps.map(l=>l[1])),c1=h*(o.cell||.5),ox=seed*3.7,A=o.a||1,ly=.75,step=h*.16;
    const top=u=>{let t=0;for(const l of lumps){const k=l[1]/big*Math.exp(-(((u-l[0])/l[2])**2));if(k>t)t+=(k-t)*.9;else t+=k*.08}return t*clamp((1.06-abs(u))*4,0,1)};
    const field=(X,Y,T)=>{const v=Y/h,e=clamp((T-v)*2.3,-1,.75);if(e<-.62)return -1;const x=X/c1+ox,y=Y/c1+seed;return e+.62*(bumps(x,y)-.5)+.34*(bumps(x*2.1+5,y*2.1)-.5)+.17*(bumps(x*4.3,y*4.3+9)-.5)-max(0,.1-v)*5};
    const CW=w*2.24,CH=h*1.6;
    return yield*pixels(CW,CH,o.s||1.7,(px,py,c)=>{
      const X=(px-.5)*CW,Y=(1-py)*CH-h*.14,u=X/w;if(abs(u)>1.1){c[3]=0;return}const T=top(u),D=field(X,Y,T),k=sm(0,.17,D);if(k<=0){c[3]=0;return}
      const L=field(X+lx*step,Y+ly*step,top(u+lx*step/w)),v=clamp(Y/h/(T+.12),0,1),l=clamp(.46+(D-L)*.72+(v-.45)*.5,0,1),rim=(1-sm(.1,.34,D))*sm(.35,.75,l)*.5;
      const t=clamp(l+rim,0,1),P0=t<.5?pal[0]:pal[1],P1=t<.5?pal[1]:pal[2],q=t<.5?t*2:t*2-1;c[0]=P0[0]+(P1[0]-P0[0])*q;c[1]=P0[1]+(P1[1]-P0[1])*q;c[2]=P0[2]+(P1[2]-P0[2])*q;c[3]=k*A;
    });
  }
  /* puts a cloud canvas so that its base sits at y; loop: repeat it at both ends of a drifting sheet */
  const place=(q,im,x,y,w,h,loop)=>{for(const d of loop?[-loop,0,loop]:[0])q.drawImage(im,x+d-w*1.12,y-h*1.46,w*2.24,h*1.6)};
  /* glow round the sun or moon */
  function halo(q,x,y,r,c,steps){for(const [k,a] of steps){const v=q.createRadialGradient(x,y,0,x,y,r*k);v.addColorStop(0,rgb(c,a));v.addColorStop(.4,rgb(c,a*.4));v.addColorStop(1,rgb(c,0));q.fillStyle=v;q.fillRect(x-r*k,y-r*k,r*k*2,r*k*2)}}
  function moon(q,x,y,r,c,phase){
    q.save();q.beginPath();q.arc(x,y,r,0,7);q.clip();q.fillStyle=rgb(c);q.fillRect(x-r,y-r,r*2,r*2);
    for(let i=0;i<9;i++){const a=hash(i+3)*6.3,d=hash(i+13)**.6*r*.85,s=r*(.1+.2*hash(i+23));q.fillStyle=rgb(mix(c,[120,124,140],.4),.4);q.beginPath();q.arc(x+cos(a)*d,y+sin(a)*d,s,0,7);q.fill();q.fillStyle=rgb([255,255,255],.12);q.beginPath();q.arc(x+cos(a)*d-s*.2,y+sin(a)*d-s*.2,s*.7,0,7);q.fill()}
    if(phase){const v=q.createRadialGradient(x-r*phase,y-r*.25,r*.75,x-r*phase,y-r*.25,r*1.75);v.addColorStop(0,'rgba(8,12,30,0)');v.addColorStop(.6,'rgba(8,12,30,.72)');v.addColorStop(1,'rgba(8,12,30,.92)');q.fillStyle=v;q.fillRect(x-r,y-r,r*2,r*2)}
    q.restore();
  }
  function* stars(q,w,h,n,o={}){for(let i=0;i<n;i++){if(i%60==59)yield;const x=hash(i+o.seed)*w,y=hash(i*1.3+90+(o.seed||0))**(o.pow||1.15)*h*(o.to||.86),m=hash(i+31)**5,r=.45+m*1.25;q.globalAlpha=(.3+.7*hash(i+77))*(1-sm(.6,1,y/h))*(o.a||1);q.fillStyle=['#ffffff','#cfdcff','#ffe6c4','#dff3ff'][floor(hash(i+5)*4)];q.beginPath();q.arc(x,y,r,0,7);q.fill();if(m>.72){q.globalAlpha*=.5;q.fillRect(x-r*4,y-.3,r*8,.6);q.fillRect(x-.3,y-r*4,.6,r*8)}}q.globalAlpha=1}
  /* light falling through gaps in the cloud */
  function* rays(q,x,y,len,c,n,a,spread,dir=PI/2){for(let i=0;i<n;i++){if(i%3==2)yield;const t=dir+(hash(i*3.1+n)-.5)*spread,k=.02+hash(i*5.3+n)*.05,v=q.createRadialGradient(x,y,len*.05,x,y,len);v.addColorStop(0,rgb(c,a*(.4+.6*hash(i+n))));v.addColorStop(1,rgb(c,0));q.fillStyle=v;q.beginPath();q.moveTo(x,y);q.lineTo(x+cos(t-k)*len,y+sin(t-k)*len);q.lineTo(x+cos(t+k)*len,y+sin(t+k)*len);q.fill()}}

  /* ---------- things on the horizon ---------- */
  const shape=(q,c,pts)=>{q.fillStyle=typeof c=='string'?c:rgb(c);q.beginPath();pts.forEach((v,i)=>i?q.lineTo(v[0],v[1]):q.moveTo(v[0],v[1]));q.closePath();q.fill()};
  /* rolling land: ht high, features about `wide` apart, rough adds small detail; shade lights the slopes that face the sun */
  function* land(q,w,h,ht,wide,seed,c,o={}){
    const f=x=>h-ht*(o.lift?o.lift(x/w):1)*(.2+.8*fbm(x/wide+seed*13,seed*3.7,997,o.n||4)**(o.sharp||1.2)*1.5),st=o.step||2,run=(dx,dy)=>{q.beginPath();q.moveTo(-12,h+40);for(let x=-12;x<=w+12;x+=st)q.lineTo(x,f(x+dx)+dy);q.lineTo(w+12,h+40);q.closePath()};
    const v=q.createLinearGradient(0,h-ht*1.05,0,h);v.addColorStop(0,rgb(c));v.addColorStop(1,rgb(o.foot||c));
    if(!o.lit){run(0,0);q.fillStyle=v;q.fill()}
    else{q.save();run(0,0);q.clip();yield;const side=o.side||1,l=q.createLinearGradient(0,h-ht*1.05,0,h);l.addColorStop(0,rgb(mix(c,o.lit,o.bright||.5)));l.addColorStop(1,rgb(mix(o.foot||c,o.lit,.12)));q.fillStyle=l;q.fillRect(0,0,w,h+40);run(side*ht*.2,ht*.035);q.fillStyle=v;q.fill();yield;
      /* folds running down the slopes */
      q.globalAlpha=.07;q.fillStyle=rgb(mix(c,[20,30,50],.55));for(let i=0,x=0;x<w;i++){if(i%12==11)yield;const y=f(x),d=ht*(.22+.4*hash(i+seed*7)),k=ht*(.05+.09*hash(i+seed*3));q.beginPath();q.moveTo(x,y+ht*.03);q.quadraticCurveTo(x+side*k*1.4,y+d*.5,x+side*k*.5,y+d);q.quadraticCurveTo(x+side*k*3.2,y+d*.62,x,y+ht*.03);q.fill();x+=ht*(.16+.3*hash(i+seed))}
      q.globalAlpha=1;q.restore()}
    /* a forest: rows of crowns below the ridge, each lit from above */
    if(o.trees)for(let k=0;k<(o.rows||3);k++)for(let i=0,x=-8;x<w+8;i++){if(i%16==15)yield;const n=i*3.1+k*77+seed*5,r=o.trees*(.55+.75*hash(n)),y=f(x)+k*o.trees*1.5+(hash(n+2)-.35)*o.trees*1.1,b=mix(c,o.foot||c,k*.16+.1*hash(n+4));q.fillStyle=rgb(mix(b,[16,46,40],.18));q.beginPath();q.ellipse(x,y+r*.3,r*1.25,r,0,0,7);q.fill();q.fillStyle=rgb(mix(b,o.lit||[255,255,255],.1+.2*hash(n+6)));q.beginPath();q.ellipse(x-r*.16,y-r*.06,r*.92,r*.66,0,0,7);q.fill();x+=r*(1.1+.7*hash(n+3))}
    return f;
  }
  /* snowy or bare peaks with a lit side and a shaded side */
  function* peaks(q,w,h,ht,sp,seed,c){
    for(let j=0,x=-sp;x<w+sp;j++,x+=sp*(.5+hash(j+seed)*.62)){
      yield;const t=ht*(.42+.58*hash(j+seed+20)),b=t*(.95+.35*hash(j+seed+8)),top=[x,h-t],L=[x-b,h],R=[x+b*1.05,h],spine=[[x,h-t]];
      for(let k=1;k<=6;k++)spine.push([x+b*(.05*k*(k%2?1:-.4)+.02*(hash(j*7+k)-.5)*6),h-t*(1-k/6)]);
      const jag=(a,z,n,s)=>{const o=[];for(let k=0;k<=n;k++){const u=k/n;o.push([a[0]+(z[0]-a[0])*u+(k&&k<n?(hash(j*13+k*3.1+s)-.5)*b*.09:0),a[1]+(z[1]-a[1])*u+(k&&k<n?(hash(j*17+k*2.3+s)-.5)*t*.085:0)])}return o};
      const le=jag(top,L,9,1),re=jag(top,R,9,2);shape(q,c.lit,[...le,...spine.slice().reverse()]);shape(q,c.dark,[...re,...spine.slice().reverse()]);
      /* gullies */
      for(let k=0;k<7;k++){const u=.18+k*.11,a=le[min(8,1+k)],s=spine[min(5,1+(k>>1))];shape(q,rgb(c.dark,.34),[[a[0]*.45+s[0]*.55,a[1]*.45+s[1]*.55],[a[0]*.5+s[0]*.5+b*.02,a[1]*.5+s[1]*.5+t*.02],[a[0]*.72+s[0]*.28-b*.05,a[1]*.7+s[1]*.3+t*.2*u]])}
      if(c.snow){const cut=(e,f)=>{const n=floor(e.length*f),o=e.slice(0,n+1);for(let k=n;k>0;k--){const p=e[k],s=spine[min(5,max(1,round(k*.62)))];o.push([p[0]*.62+s[0]*.38,p[1]*.62+s[1]*.38+t*(k%2?.07:-.035)])}return o};
        shape(q,c.snow,[...cut(le,.62),spine[0]]);shape(q,c.snowDark,[...cut(re,.56),spine[0]]);shape(q,c.snow,[top,le[2],[le[2][0]*.4+spine[2][0]*.6,le[2][1]*.4+spine[2][1]*.6+t*.05],spine[2],spine[1]]);shape(q,c.snowDark,[top,re[2],[re[2][0]*.4+spine[2][0]*.6,re[2][1]*.4+spine[2][1]*.6+t*.05],spine[2],spine[1]])}
    }
    if(c.mist){const v=q.createLinearGradient(0,h-ht*.42,0,h);v.addColorStop(0,rgb(c.mist,0));v.addColorStop(1,rgb(c.mist,.9));q.fillStyle=v;q.fillRect(0,h-ht*.42,w,ht*.42+30)}
  }
  function* mesas(q,w,h,ht,sp,seed,c,lo,o={}){
    const block=(x,B,t,j)=>{
      const wall=(s,y)=>x+s*(B*.5-(y-.36)*t*.09+(hash(floor(y*9)+j*5+s*3)-.5)*t*.022);
      shape(q,mix(c,[70,30,24],.14),[[x-B*.62-t*.42,h+2],[x-B*.5,h-t*.36],[x+B*.5,h-t*.36],[x+B*.62+t*.42,h+2]]);shape(q,rgb([40,16,40],o.flat?.08:.14),[[x+B*.1,h+2],[x+B*.14,h-t*.36],[x+B*.5,h-t*.36],[x+B*.62+t*.42,h+2]]);
      const rows=[.35,.44,.51,.58,.67,.74,.81,.9,1];for(let i=0;i<8;i++){const a=rows[i],e=rows[i+1],k=[-.05,.1,-.12,.05,.13,-.09,.05,-.12][(i+j)%8]*(o.flat?.4:1);shape(q,c.map(v=>v*(1+k)),[[wall(-1,a),h-t*a+.7],[wall(-1,e),h-t*e],[wall(1,e),h-t*e],[wall(1,a),h-t*a+.7]])}
      if(!o.flat)for(let i=0,n=round(B/t*7);i<n;i++){const u=x-B*.44+B*.88*(i+hash(j*3+i)*.8)/n,d=t*(.012+.014*hash(i+j));shape(q,rgb([50,18,36],.13+.12*hash(i*3+j)),[[u,h-t*.985],[u+d,h-t*.985],[u+d*1.5,h-t*.36],[u-d*.4,h-t*.36]])}
      shape(q,rgb([44,18,44],o.flat?.14:.24),[[x+B*.14,h-t*.35],[x+B*.2,h-t],[wall(1,1),h-t],[wall(1,.35),h-t*.35]]);
      if(o.rim)shape(q,o.rim,[[wall(-1,1)-.5,h-t],[wall(1,1)+.5,h-t],[wall(1,.98),h-t*.974],[wall(-1,.98),h-t*.974]]);
    };
    for(let j=0,x=-sp*.4;x<w+sp*.4;j++,x+=sp*(.6+hash(j+seed)*.8)){yield;const t=ht*(.45+.55*hash(j+seed+7)),b=sp*(.26+.4*hash(j+seed+3)),kind=hash(j+seed+5);
      if(kind>.8){block(x,t*.2,t*1.05,j);block(x+t*.34,t*.13,t*.78,j+3)}else{if(kind<.5)block(x+b*(kind<.25?.5:-.5),b*.62,t*.66,j+1);block(x,b,t,j);if(kind>.4)block(x-b*.12,b*.34,t*1.16,j+2)}}
    if(lo){const v=q.createLinearGradient(0,h-ht*.5,0,h);v.addColorStop(0,rgb(lo,0));v.addColorStop(1,rgb(lo,.72));q.fillStyle=v;q.fillRect(0,h-ht*.5,w,ht*.5+30)}
  }
  /* a city: bodies, set-backs, crowns, masts and lit windows */
  function* city(q,w,h,ht,bw,seed,c,o={}){
    const tips=[];for(let x=-bw,j=seed;x<w;j++){yield;const b=bw*(.55+hash(j)*.95),mid=o.mid??.5,t=ht*(.22+.78*hash(j+50)**1.7)*(1-.5*min(1,abs(x/w-mid)*2)**1.3),y=h-t,col=mix(c,[0,0,0],hash(j+4)*.18),kind=floor(hash(j+60)*6);
      const v=q.createLinearGradient(x,0,x+b,0);v.addColorStop(0,rgb(mix(col,o.edge||[255,255,255],o.edge?.22:.05)));v.addColorStop(.22,rgb(col));v.addColorStop(1,rgb(mix(col,[0,0,0],.25)));q.fillStyle=v;q.fillRect(x,y,b,t+30);
      let top=y;if(kind==1){q.fillRect(x+b*.18,y-t*.1,b*.64,t*.1);top=y-t*.1}if(kind==2){shape(q,rgb(col),[[x,y+.5],[x+b*.5,y-b*.7],[x+b,y+.5]]);top=y-b*.7}if(kind==3){shape(q,rgb(col),[[x,y+.5],[x,y-b*.45],[x+b,y+.5]])}if(kind==4){q.fillStyle=rgb(col);q.fillRect(x+b*.3,y-t*.07,b*.4,t*.07);q.fillRect(x+b*.42,y-t*.13,b*.16,t*.08);top=y-t*.13}
      if(hash(j+9)>.66&&t>ht*.45){q.fillStyle=rgb(col);q.fillRect(x+b/2-.8,top-t*.16,1.6,t*.17);tips.push([x+b/2,top-t*.16])}
      if(o.lit){const cols=max(2,floor((b-3)/4.4)),sx=(b-2)/cols,sy=o.sy||5.4,style=hash(j+12);for(let r=0;y+4+r*sy<h-2;r++)for(let k=0;k<cols;k++){const on=style>.75?hash(j*31+r*1.7)>.45:hash(j*7.7+r*13.1+k*3.3)>.6;if(!on)continue;q.globalAlpha=.45+.55*hash(j+r+k*5);q.fillStyle=pick2(j*3+floor(r/5)+k,o.lit);q.fillRect(x+1.6+k*sx,y+4+r*sy,sx*.62,sy*.52)}q.globalAlpha=1}
      if(o.neon&&hash(j+21)>.55){const n=pick2(j,o.neon);q.globalAlpha=.95;q.fillStyle=n;if(hash(j+22)>.5)q.fillRect(x+b*.36,y+t*.08,max(1.6,b*.12),t*.5);else for(const e of[0,b-1.6])q.fillRect(x+e,y,1.6,t*.92);q.globalAlpha=.2;q.fillRect(x-3,y-3,b+6,t*.6);q.globalAlpha=1}
      x+=b+hash(j+4)*bw*.12}
    if(o.mist){const v=q.createLinearGradient(0,h-ht*(o.mistH||.5),0,h);v.addColorStop(0,rgb(o.mist,0));v.addColorStop(1,rgb(o.mist,o.mistA||.8));q.fillStyle=v;q.fillRect(0,h-ht*(o.mistH||.5),w,ht*(o.mistH||.5)+30)}
    return tips;
  }
  function gradient(q,w,h,stops){const v=q.createLinearGradient(0,0,0,h);for(const [t,c] of stops)v.addColorStop(t,rgb(c));q.fillStyle=v;q.fillRect(0,0,w,h)}

  /* ---------- the eight paintings ----------
     Each gives: back (opaque sky), drift (looping cloud), front (horizon). w,h are the size of the sheet; the horizon is its bottom edge.
     sx,sy: where the sun or moon stands, in the same place that the reflections on the road use. */
  const PAINT={
    *[COAST](w,h,sx,sy,W0,mk){
      const b=mk(),q=b.q,top=H_('#1468b4'),lo=W0.low;gradient(q,w,h,[[0,top],[.34,H_('#2f94d0')],[.64,H_('#7cc9e2')],[.86,H_('#cfe9e6')],[1,lo]]);halo(q,sx,sy,h*.16,[255,252,226],[[6.5,.34],[3,.4],[1.3,.6]]);yield;
      q.drawImage(yield*veil(w,h,{size:3,stretch:2.6,n:5,lo:.5,hi:.86,from:.42,to:1.1,lit:[255,255,255],dark:[214,234,246],lx:-.1,a:.62}),0,0,w,h);
      q.fillStyle='#fffef4';q.beginPath();q.arc(sx,sy,h*.075,0,7);q.fill();yield;
      const pal=[[134,178,208],[214,233,244],[255,255,255]],far=pal.map(c=>mix(c,lo,.36));for(let i=0;i<6;i++){const cw=h*(.3+.22*hash(i+8)),ch=h*(.17+.15*hash(i+2));place(q,yield*heap(cw,ch,far,i*9+2,-.5,{s:2,n:4}),(i+.2+hash(i+4)*.6)*w/5.6,h*.985,cw,ch)}yield;
      const d=mk(1);for(const [x,y,s,e] of[[.1,.64,.6,1],[.36,.42,1,2],[.62,.68,.5,3],[.84,.5,.8,4]]){const cw=h*.4*s,ch=h*.27*s;place(d.q,yield*heap(cw,ch,pal,e*31+6,-.55),x*w,h*y,cw,ch,w)}
      const f=mk(1),g2=f.q;yield*land(g2,w,h,h*.2,w*.17,3,mix(H_('#4f8fae'),lo,.45),{lift:x=>.35+.8*sm(.1,.4,x)*(1-sm(.5,.62,x)),foot:mix(H_('#8fbecb'),lo,.5),lit:[255,250,226],n:3});
      yield*land(g2,w,h,h*.36,w*.12,7,mix(H_('#6d9a72'),lo,.3),{lift:x=>sm(.46,.85,x),foot:mix(H_('#9db889'),lo,.4),lit:[255,240,190],n:4});const y=yield*land(g2,w,h,h*.19,w*.07,2,mix(H_('#8b9a55'),lo,.16),{lift:x=>sm(.55,.8,x),lit:[255,236,170],n:3,foot:mix(H_('#a9ad6c'),lo,.2)});
      /* a white village spilling down the hill */
      yield;for(let i=0;i<70;i++){const x=w*(.66+.3*hash(i+3)**.8),v=y(x)+hash(i+40)*h*.07,s=1.8+hash(i)*2.6;g2.fillStyle=hash(i+9)>.5?'#ffffff':'#e6f0f4';g2.fillRect(x,v,s*1.2,s);if(hash(i+17)>.86){g2.fillStyle='#2b7fc0';g2.beginPath();g2.arc(x+s*.6,v,s*.55,PI,0);g2.fill()}}
      return {back:b.c,drift:d.c,front:f.c,speed:1.6};
    },
    *[BRIDGE](w,h,sx,sy,W0,mk){
      const b=mk(),q=b.q,lo=W0.low;gradient(q,w,h,[[0,H_('#2b2a6b')],[.26,H_('#6a4590')],[.5,H_('#c4567e')],[.7,H_('#ee7760')],[.87,H_('#ffa95c')],[1,lo]]);halo(q,sx,sy,h*.2,[255,214,130],[[5.5,.55],[2.4,.6],[1.2,.8]]);yield;yield*stars(q,w,h*.5,60,{seed:4,a:.6});
      /* ripples of cloud lit from underneath */
      q.drawImage(yield*veil(w,h,{s:2,size:7,stretch:5.2,n:5,lo:.45,hi:.68,from:.1,to:1.15,soft:.16,ly:-.55,gain:4.2,shade:e=>{const t=clamp(e*1.15,0,1);return [mix([176,70,96],[62,48,112],t),mix([255,206,120],[255,128,120],t)]},a:.94}),0,0,w,h);
      const v=q.createRadialGradient(sx,sy,0,sx,sy,h*.125);v.addColorStop(0,'#fffbe0');v.addColorStop(.86,'#ffe894');v.addColorStop(1,'#ffc65e');q.fillStyle=v;q.beginPath();q.arc(sx,sy,h*.12,0,7);q.fill();
      for(const [y,k,a] of[[-.055,1.6,.62],[.01,2.4,.7],[.055,1.9,.8]]){q.fillStyle=`rgba(224,98,84,${a})`;q.beginPath();q.ellipse(sx+h*y*1.4,sy+h*y,h*.12*k,h*.0085,0,0,7);q.fill()}yield;
      const d=mk(1),pal=[[255,186,120],[206,96,112],[112,58,112]];for(const [x,y,s,e] of[[.12,.62,.6,1],[.5,.5,.8,2],[.82,.6,.55,3]]){const cw=h*.5*s,ch=h*.16*s;place(d.q,yield*heap(cw,ch,pal,e*17,.1,{a:.9}),x*w,h*y,cw,ch,w)}
      const f=mk(1),g2=f.q;yield*land(g2,w,h,h*.22,w*.2,5,mix(H_('#8d4a7c'),lo,.42),{foot:mix(H_('#d9786c'),lo,.55)});yield*land(g2,w,h,h*.13,w*.1,9,mix(H_('#6f3866'),lo,.22),{foot:mix(H_('#b85a62'),lo,.4)});
      yield*city(g2,w,h,h*.26,h*.045,5,mix(H_('#6b3763'),lo,.16),{mid:.68,lit:['#ffd78a','#ffc06a'],sy:4.6,edge:[255,170,110],mist:lo,mistA:.55});
      return {back:b.c,drift:d.c,front:f.c,speed:1};
    },
    *[CITY](w,h,sx,sy,W0,mk){
      const b=mk(),q=b.q,lo=W0.low;gradient(q,w,h,[[0,H_('#050b1c')],[.38,H_('#0d2140')],[.66,H_('#2a3c5c')],[.86,H_('#7a5358')],[1,lo]]);yield*stars(q,w,h*.72,170,{seed:7,a:.85});halo(q,sx,sy,h*.09,[214,224,255],[[7,.26],[3,.3]]);moon(q,sx,sy,h*.058,[244,241,222],.55);yield;
      q.drawImage(yield*veil(w,h,{size:4,stretch:3.4,n:5,lo:.4,hi:.74,from:.02,to:.95,ly:-.5,shade:e=>[[14,24,48],mix([214,122,84],[52,70,110],sm(0,.55,e))],a:.8}),0,0,w,h);yield;
      const d=paper(8,8),f=mk(1),g2=f.q,L=['#ffd58a','#ffe9b8','#a9dff0','#ffc271'];
      yield*city(g2,w,h,h*.66,h*.075,3,mix(H_('#2b4360'),lo,.3),{mist:lo,mistA:.75,mistH:.62,lit:['#d9a878','#b9927c'],sy:6.5});yield;
      const tips=yield*city(g2,w,h,h*.56,h*.09,31,H_('#142338'),{lit:L,edge:[120,150,190],mist:[196,112,84],mistA:.5,mistH:.3});yield;
      return {back:b.c,drift:null,front:f.c,speed:0,tips};
    },
    *[SNOW](w,h,sx,sy,W0,mk){
      const b=mk(),q=b.q,lo=W0.low;gradient(q,w,h,[[0,H_('#2a5c9e')],[.3,H_('#6ea2d6')],[.56,H_('#b9cfe8')],[.78,H_('#f1cdd4')],[1,lo]]);halo(q,sx,sy,h*.17,[255,236,206],[[6,.5],[2.6,.6],[1.2,.7]]);yield*rays(q,sx,sy,h*1.4,[255,240,214],20,.1,4.6,-PI/2);yield;
      q.drawImage(yield*veil(w,h,{size:3,stretch:4.6,n:4,lo:.5,hi:.72,from:.3,to:1.1,lit:[255,232,226],dark:[170,190,222],lx:-.2,ly:-.2,a:.8}),0,0,w,h);
      /* lens-shaped clouds that sit over high mountains */
      for(const [x,y,s] of[[.2,.36,.75],[.63,.25,1],[.9,.42,.6]])for(let k=0;k<3;k++){const r=h*(.3-.05*k)*s,Y=h*y-k*h*.034*s,X=w*x+k*h*.02;for(const [c,dy,a,e] of[[[132,158,206],.013,.8,1],[[214,206,226],0,.85,.97],[[255,232,222],-.011,.9,.8]]){q.globalAlpha=a;q.drawImage(puff(c),X-r*e,Y+dy*h*s-h*.036*s,r*2*e,h*.072*s)}q.globalAlpha=1}
      q.fillStyle='#fffaf0';q.beginPath();q.arc(sx,sy,h*.07,0,7);q.fill();yield;
      const f=mk(1),g2=f.q,far=k=>c=>mix(c,lo,k),A=far(.5),B=far(.2);
      yield*peaks(g2,w,h,h*.6,h*.62,3,{lit:A([206,170,190]),dark:A([128,150,196]),snow:A([255,226,222]),snowDark:A([176,196,228]),mist:lo});yield;yield*peaks(g2,w,h,h*.5,h*.5,14,{lit:B([190,150,166]),dark:B([92,118,166]),snow:B([255,230,220]),snowDark:B([158,184,222]),mist:mix(lo,[255,255,255],.25)});yield;
      for(const [ht,c,seed] of[[.11,mix(H_('#7d9aae'),lo,.4),1],[.075,H_('#4f7280'),6]])for(let x=-4;x<w+4;x+=h*.017){const t=h*ht*(.5+.5*hash(x*1.7+seed))*(.65+.5*fbm(x/w*9+seed,2,99,3)),r=t*.2;shape(g2,c,[[x-r,h+2],[x-r*.55,h-t*.42],[x-r*.62,h-t*.4],[x,h-t],[x+r*.62,h-t*.4],[x+r*.55,h-t*.42],[x+r,h+2]])}
      return {back:b.c,drift:null,front:f.c,speed:0};
    },
    *[CANYON](w,h,sx,sy,W0,mk){
      const b=mk(),q=b.q,lo=W0.low;gradient(q,w,h,[[0,H_('#0d5fae')],[.4,H_('#2f93cf')],[.7,H_('#86cbe3')],[.9,H_('#dfe9d6')],[1,lo]]);halo(q,sx,sy,h*.15,[255,250,224],[[6,.36],[2.6,.45],[1.2,.6]]);yield;
      q.drawImage(yield*veil(w,h,{size:3,stretch:2.2,n:5,lo:.54,hi:.9,from:.5,to:1.1,lit:[255,255,255],dark:[206,230,246],a:.5}),0,0,w,h);
      /* aeroplane trails */
      for(const [x0,y0,x1,y1] of[[.1,.5,.42,.08],[.55,.3,.86,.2]]){for(let k=0;k<170;k++){if(k%30==29)yield;const u=k/170,r=h*(.003+.014*(1-u)**1.4),n=fbm(u*22,x0*9,997,3);q.globalAlpha=(.1+.42*u)*(.4+n);q.drawImage(puff([255,255,255]),w*(x0+(x1-x0)*u)-r,h*(y0+(y1-y0)*u)-r+(n-.5)*r*1.6,r*2,r*2)}q.globalAlpha=1;q.fillStyle='#fff';q.fillRect(w*x1,h*y1-1,3,1.6)}
      q.fillStyle='#fffdf0';q.beginPath();q.arc(sx,sy,h*.07,0,7);q.fill();yield;
      /* thunderheads building over the desert */
      const pal=[[138,166,200],[222,232,240],[255,255,255]],far=pal.map(c=>mix(c,lo,.26));for(let i=0;i<5;i++){const cw=h*(.42+.24*hash(i+3)),ch=h*(.3+.24*hash(i+6));place(q,yield*heap(cw,ch,far,i*13+5,.45,{s:2.1,n:6,cell:.42,fat:1.25}),(i+.3+hash(i+14)*.5)*w/4.6,h*.95,cw,ch)}
      const d=mk(1);for(const [x,y,s,e] of[[.14,.44,.7,1],[.5,.3,.9,2],[.84,.46,.6,3]]){const cw=h*.4*s,ch=h*.2*s;place(d.q,yield*heap(cw,ch,pal,e*23+9,.5),x*w,h*y,cw,ch,w)}
      const f=mk(1),g2=f.q;yield*mesas(g2,w,h,h*.42,h*.8,2,mix(H_('#cf8a68'),lo,.5),lo,{flat:1});yield;yield*mesas(g2,w,h,h*.34,h*.72,12,mix(H_('#c4613a'),lo,.12),mix(lo,H_('#d98a5c'),.4),{rim:mix(H_('#f0a878'),lo,.2)});yield*land(g2,w,h,h*.06,w*.06,4,mix(H_('#b9603c'),lo,.15),{n:3});
      return {back:b.c,drift:d.c,front:f.c,speed:1.3};
    },
    *[JUNGLE](w,h,sx,sy,W0,mk){
      const b=mk(),q=b.q,lo=W0.low;gradient(q,w,h,[[0,H_('#1f7f8c')],[.36,H_('#5cb3ac')],[.68,H_('#b9dcae')],[1,lo]]);halo(q,sx,sy,h*.18,[255,250,204],[[6,.5],[2.6,.55],[1.2,.6]]);yield;
      q.drawImage(yield*veil(w,h,{size:4,stretch:3,n:5,lo:.44,hi:.8,from:.16,to:1.15,lit:[255,253,228],dark:[122,178,166],lx:-.2,a:.86}),0,0,w,h);yield*rays(q,sx,sy-h*.05,h*1.7,[255,250,214],15,.3,2.5,PI*.42);q.fillStyle='#fffce4';q.beginPath();q.arc(sx,sy,h*.072,0,7);q.fill();yield;
      const d=mk(1),pal=[[118,166,152],[214,232,204],[255,255,238]];for(const [x,y,s,e] of[[.2,.62,.65,1],[.55,.5,.85,2],[.88,.66,.55,3]]){const cw=h*.44*s,ch=h*.2*s;place(d.q,yield*heap(cw,ch,pal,e*19+4,-.5,{a:.92}),x*w,h*y,cw,ch,w)}yield;
      const f=mk(1),g2=f.q,x=w*.6,B=h*.92,t=h*.66,far=(a,k)=>mix(H_(a),lo,k);
      /* the volcano and its plume */
      for(let i=0;i<34;i++){const u=i/33,r=h*(.03+.12*u**.8)*(.75+.5*hash(i+2));g2.globalAlpha=.62*(1-u)**.8;g2.drawImage(puff(mix([198,190,170],[248,246,226],hash(i+9))),x+u**1.3*h*.95+(hash(i)-.5)*h*.05-r,h-t-h*.03-u**.6*h*.26+(hash(i+5)-.5)*h*.06-r,r*2,r*2)}g2.globalAlpha=1;
      yield;const cone=[[-1,0],[-.7,.13],[-.42,.44],[-.24,.76],[-.125,1],[-.06,.955],[.02,.975],[.075,.95],[.13,1],[.26,.73],[.46,.4],[.74,.11],[1,0]].map(([a,e])=>[x+a*B,h-e*t]);shape(g2,far('#5d918a',.42),cone);shape(g2,far('#3f7470',.36),[[x+B*.02,h-t*.975],[x+B*.075,h-t*.95],...cone.slice(8),[x+B*.24,h],[x+B*.12,h-t*.5]]);
      for(let i=0;i<9;i++){const a=(i/8-.5)*.8;shape(g2,far('#3f7470',.5),[[x+a*B*.3,h-t*(.9-abs(a)*.5)],[x+a*B*.36,h-t*(.9-abs(a)*.5)],[x+a*B*1.1,h-t*.12],[x+a*B*.98,h-t*.12]])}
      for(const [ht,wd,s,c,k,m] of[[.36,.16,3,'#5b9c7c',.46,.75],[.26,.1,7,'#3f8560',.3,.6],[.16,.055,1,'#2c6a48',.12,.3]]){yield*land(g2,w,h,h*ht,w*wd,s,far(c,k),{n:3,foot:mix(far(c,k),lo,.4),lit:[255,250,190],bright:.42,side:1,trees:h*(s==3?0:s==7?.011:.02),rows:s==1?5:3});const v=g2.createLinearGradient(0,h-h*ht*.55,0,h);v.addColorStop(0,rgb(lo,0));v.addColorStop(1,rgb(lo,m));g2.fillStyle=v;g2.fillRect(0,h-h*ht*.55,w,h);yield}
      return {back:b.c,drift:d.c,front:f.c,speed:.9};
    },
    *[DESERT](w,h,sx,sy,W0,mk){
      const b=mk(),q=b.q,lo=W0.low;gradient(q,w,h,[[0,H_('#03061a')],[.4,H_('#0b1a48')],[.7,H_('#26407e')],[.88,H_('#476798')],[1,lo]]);yield*stars(q,w,h,620,{seed:11,pow:1.05,to:.95});yield;
      /* the Milky Way */
      const A=-.52,cx=w*.56,cy=h*.34;q.globalCompositeOperation='lighter';q.drawImage(yield*pixels(w,h,2.6,(x,y,c)=>{const X=x*w-cx,Y=y*h-cy,a=X*cos(A)+Y*sin(A),n=-X*sin(A)+Y*cos(A),k=fbm(a/h*2.4+20,n/h*3.4+9,997,5),band=Math.exp(-((n/h/.19+(k-.5)*1.1)**2)),dust=sm(.44,.64,fbm(a/h*3.1+60,n/h*6+4,997,5))*Math.exp(-((n/h/.085)**2)),core=Math.exp(-((a/h/.75)**2)),l=band*(.22+.62*core)*(1-.85*dust)*(1-sm(.72,1,y));
        c[0]=l*(190+80*core);c[1]=l*(176+34*core);c[2]=l*(228-20*core);c[3]=1}),0,0,w,h);
      for(let i=0;i<900;i++){if(i%90==89)yield;const a=(hash(i+3)-.5)*w*1.3,n=(hash(i+600)+hash(i+900)+hash(i+1300)-1.5)*h*.24,x=cx+a*cos(A)-n*sin(A),y=cy+a*sin(A)+n*cos(A);if(y<0||y>h*.86)continue;q.globalAlpha=.18+.6*hash(i+31)**2;q.fillStyle=hash(i+5)>.7?'#ffdcb8':'#dfe8ff';const r=.35+hash(i+77)*.6;q.fillRect(x,y,r*1.6,r*1.6)}q.globalAlpha=1;q.globalCompositeOperation='source-over';yield;
      /* if you know where to look, one constellation is a figure of eight */
      const E=[];for(let i=0;i<8;i++){const p=eightAt(i*PI/4+.2);E.push([w*.8+(p[0]-50)*h*.0034,h*.3+(p[1]-58)*h*.0034])}q.strokeStyle='rgba(190,210,255,.16)';q.lineWidth=.8;q.beginPath();E.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p));q.closePath();q.stroke();for(const p of E){halo(q,p[0],p[1],3,[200,220,255],[[2.6,.5]]);q.fillStyle='#fff';q.beginPath();q.arc(p[0],p[1],1.35,0,7);q.fill()}
      halo(q,sx,sy,h*.1,[226,234,255],[[6,.24],[2.4,.36]]);moon(q,sx,sy,h*.082,[255,247,224],.5);yield;
      const f=mk(1),g2=f.q;yield*mesas(g2,w,h,h*.32,h*.85,5,mix(H_('#27376c'),lo,.24),lo,{flat:1,rim:mix(H_('#7d93cf'),lo,.2)});yield*land(g2,w,h,h*.15,w*.16,3,H_('#2a3a72'),{lit:[150,176,240],bright:.36,n:2,foot:mix(H_('#2a3a72'),lo,.35)});yield*land(g2,w,h,h*.08,w*.09,6,H_('#324377'),{lit:[160,186,240],bright:.34,n:2});
      for(let i=0;i<16;i++){g2.fillStyle=i%5?'#ffd99a':'#ff9a7a';g2.globalAlpha=.9;g2.fillRect(w*(.62+.1*hash(i+2)),h-h*.03-hash(i)*h*.012,1.5,1.5)}g2.globalAlpha=1;
      return {back:b.c,drift:null,front:f.c,speed:0};
    },
    *[HARBOUR](w,h,sx,sy,W0,mk){
      const b=mk(),q=b.q,lo=W0.low;gradient(q,w,h,[[0,H_('#070a1e')],[.4,H_('#1a1c46')],[.7,H_('#4a2c68')],[.9,H_('#86407a')],[1,lo]]);yield*stars(q,w,h*.5,50,{seed:21,a:.5});halo(q,sx,sy,h*.09,[206,214,255],[[7,.34],[3,.4]]);moon(q,sx,sy,h*.05,[222,228,255],0);yield;
      /* low cloud, coloured from below by the signs */
      const neon=(e,x)=>{const m=.5+.5*sin(x*9.4+1.2),low=mix([255,86,164],[70,190,235],m*m*(3-2*m));return [[20,18,46],mix(low,[70,62,118],sm(.02,.75,e))]};
      q.drawImage(yield*veil(w,h,{s:2.2,size:5,stretch:3.2,n:5,lo:.36,hi:.66,from:-.05,to:1.3,ly:-.6,gain:4,shade:neon,a:.93}),0,0,w,h);yield;
      const d=mk(1);d.q.drawImage(yield*veil(w,h,{size:6,stretch:2.6,n:4,lo:.52,hi:.78,from:.12,to:.95,ly:-.5,shade:e=>[[26,24,54],[104,72,132]],a:.6}),0,0,w,h);yield;
      const f=mk(1),g2=f.q;yield*city(g2,w,h,h*.6,h*.08,13,mix(H_('#3a2f66'),lo,.32),{mist:lo,mistA:.7,mistH:.6,lit:['#c98ab8','#8f8fd0'],sy:6.4});yield;
      const tips=yield*city(g2,w,h,h*.46,h*.085,43,H_('#16193a'),{lit:['#ff9fcb','#9fe2ff','#ffe2a4','#c9b4ff'],neon:['#ff5fa8','#45d0ff','#ffd35c','#8f7bff'],edge:[190,110,200],mist:[150,70,140],mistA:.5,mistH:.35});
      return {back:b.c,drift:d.c,front:f.c,speed:2.4,tips};
    }
  };
  /* one heavy sheet of storm cloud, shared by every world and tinted when it is drawn */
  function* gloom(w,h){return yield*veil(w,h,{s:2.6,size:5,stretch:2.6,n:5,lo:.26,hi:.56,from:-.2,to:1.6,ly:-.45,gain:4.4,lit:[196,204,218],dark:[62,70,88],a:1})}

  /* ---------- keeping the right sheets ready ---------- */
  /* the menus, the race and each camera need different sizes; the last few sizes are kept so that going back is instant */
  const PAD=24,sizes=new Map();let sets=new Map(),jobs=new Map(),w=0,h=0,mg=0,W1=0,scale=1,dark=null,cur=null;
  function fit(W,HOR,F,sharp,wide=1){
    const nw=round(W+F*1.2*wide),nh=round(HOR+PAD),s=min(sharp,nw*nh*sharp*sharp>2.6e6?1.25:2),id=[nw,nh].join();mg=(nw-W)/2;W1=W;if(cur===id&&s<=scale){scale=s;return}      /* a softer picture can keep using the sharper sheets, so slowing phones never stop to repaint */
   
    if(cur&&cur!==id){const keep=[...sets].pop();sizes.set(cur,{sets:new Map(keep?[keep]:[]),dark:null})}const old=sizes.get(id);sizes.delete(id);while(sizes.size>4)sizes.delete(sizes.keys().next().value);
    if(cur===id)sizes.clear();cur=id;w=nw;h=nh;scale=s;sets=old?.sets||new Map();jobs=new Map();dark=old?.dark||null;
  }
  const sunAt=k=>{const s=WORLDS[k];return [mg+W1*s.sx,PAD+(h-PAD)*s.sy]};
  function job(k){
    if(!jobs.has(k)){const mk=soft=>{const c=paper(w*(soft?min(scale,1.6):scale),h*(soft?min(scale,1.6):scale)),q=c.getContext('2d');q.scale(c.width/w,c.height/h);return {c,q}},[sx,sy]=k=='storm'?[0,0]:sunAt(k);jobs.set(k,k=='storm'?gloom(w,h):PAINT[k](w,h,sx,sy,WORLDS[k],mk))}
    return jobs.get(k);
  }
  /* does a few milliseconds of painting. true while there is more to do */
  function work(list,ms=4){
    const end=performance.now()+ms;for(const k of list){if(k=='storm'?dark:sets.has(k))continue;const j=job(k);
      do{const r=j.next();if(r.done){jobs.delete(k);if(k=='storm')dark=r.value;else{sets.set(k,r.value);for(const o of sets.keys())if(sets.size>3&&!list.includes(o)&&o!=k)sets.delete(o)}break}}while(performance.now()<end);
      if(performance.now()>=end)return true}
    return false;
  }
  const get=k=>{if(!sets.has(k))work([k],1e6);return sets.get(k)};
  const ready=k=>sets.has(k);

  /* ---------- small moving things ---------- */
  const at=(x,pan)=>-mg+pan+x*w;
  function bag(g,r,c,c2){
    g.save();g.beginPath();g.moveTo(-r*.2,r*1.36);g.bezierCurveTo(-r*.62,r*.86,-r,r*.5,-r,-.02*r);g.arc(0,0,r,PI,0);g.bezierCurveTo(r,r*.5,r*.62,r*.86,r*.2,r*1.36);g.closePath();g.fillStyle=c;g.fill();g.save();g.clip();
    g.fillStyle=c2;for(const [a,b] of[[-.78,-.45],[-.16,.16],[.45,.78]]){g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(a*r*1.5,0,a*r*.3,r*1.4);g.lineTo(b*r*.3,r*1.4);g.quadraticCurveTo(b*r*1.5,0,0,-r);g.fill()}
    const v=g.createLinearGradient(-r,0,r,0);v.addColorStop(0,'rgba(255,255,255,.3)');v.addColorStop(.45,'rgba(255,255,255,0)');v.addColorStop(1,'rgba(40,20,50,.34)');g.fillStyle=v;g.fillRect(-r,-r,r*2,r*2.5);g.restore();
    g.strokeStyle='rgba(60,40,30,.8)';g.lineWidth=max(.5,r*.03);g.beginPath();for(const m of[-1,1]){g.moveTo(m*r*.19,r*1.36);g.lineTo(m*r*.15,r*1.66)}g.stroke();g.fillStyle='#7a4f30';g.fillRect(-r*.17,r*1.64,r*.34,r*.26);g.fillStyle='#5b3820';g.fillRect(-r*.17,r*1.64,r*.34,r*.06);g.restore();
  }
  /* painted once and then moved about as a picture: cutting its stripes out afresh every time was more work than the whole road */
  const bags=new Map();
  function balloon(x,y,r,c,c2){
    const k=[c,round(r*8),sharp].join();let s=bags.get(k);
    if(!s){const z=lim(sharp,1,3),p=paper((r*2+4)*z,(r*2.95+4)*z),q=p.getContext('2d');q.scale(z,z);q.translate(r+2,r+2);bag(q,r,c,c2);if(bags.size>11)bags.clear();bags.set(k,s={p,w:p.width/z,h:p.height/z})}
    g.drawImage(s.p,x-r-2,y-r-2,s.w,s.h);
  }
  function flock(x,y,s,n,c){g.strokeStyle=c;g.lineWidth=max(.8,s*.16);g.lineCap='round';for(let k=0;k<n;k++){const a=(k%2?1:-1)*ceil_(k/2),X=x+a*s*2.3,Y=y+abs(a)*s*1.15,f=calm?.5:sin(CLOCK*6+k)*.5+.35;g.beginPath();g.moveTo(X-s,Y-f*s*.8);g.quadraticCurveTo(X-s*.4,Y-f*s*.5,X,Y);g.quadraticCurveTo(X+s*.4,Y-f*s*.5,X+s,Y-f*s*.8);g.stroke()}}
  const ceil_=Math.ceil;
  function extras(k,a,pan){
    if(a<.05)return;g.save();g.globalAlpha=a;const HZ=h-PAD,blink=calm||sin(CLOCK*2.6)>0,s=sets.get(k);
    if(s?.tips&&blink)for(const [x,y] of s.tips){const X=at(0,pan)+x;if(X>-9&&X<W+9){glowAt([X,y-PAD],6,'#ff4a3c',.8);g.fillStyle='#ff6a58';g.fillRect(X-1,y-PAD-1,2,2)}}
    if(k==CANYON)for(const [x,y,r,c,c2,p] of[[.34,.56,.062,'#e2362b','#ffd35c',0],[.47,.36,.04,'#1f6fb5','#f4f1e8',2],[.6,.5,.05,'#f4b821','#c2452f',4],[.72,.3,.032,'#2c8f6f','#f6efd8',1]])balloon(at(x,pan)+(calm?0:sin(CLOCK*.11+p)*9),HZ*y+(calm?0:sin(CLOCK*.37+p)*4),HZ*r,c,c2);
    if(k==JUNGLE){flock(at(.42,pan)+(calm?0:CLOCK*5%(w*.5)),HZ*.42,HZ*.014,7,'rgba(40,76,70,.75)');flock(at(.2,pan)+(calm?0:CLOCK*3.4%(w*.6)),HZ*.6,HZ*.009,5,'rgba(50,90,84,.6)')}
    if(k==COAST)flock(at(.5,pan)-(calm?0:CLOCK*3%(w*.5)),HZ*.5,HZ*.012,5,'rgba(255,255,255,.9)');
    if(k==CITY||k==HARBOUR){
      if(ECO<3){g.globalCompositeOperation='lighter';for(const [x,p,c] of k==CITY?[[.36,0,'150,180,255'],[.74,2,'150,180,255']]:[[.3,1,'255,95,168'],[.66,3,'69,208,255']]){const t=-PI/2+(calm?.25:sin(CLOCK*.23+p)*.55),X=at(x,pan),v=g.createRadialGradient(X,HZ,0,X,HZ,HZ*1.05);v.addColorStop(0,`rgba(${c},.34)`);v.addColorStop(1,`rgba(${c},0)`);g.fillStyle=v;g.beginPath();g.moveTo(X,HZ);g.lineTo(X+cos(t-.035)*HZ*1.1,HZ+sin(t-.035)*HZ*1.1);g.lineTo(X+cos(t+.035)*HZ*1.1,HZ+sin(t+.035)*HZ*1.1);g.fill()}g.globalCompositeOperation='source-over'}
      /* an airship with the name of the game on its side */
      if(k==CITY){const X=at(.46,pan)+(calm?0:sin(CLOCK*.05)*w*.09),Y=HZ*.3+(calm?0:sin(CLOCK*.4)*2),r=HZ*.13;g.fillStyle='#2f3d55';g.beginPath();g.ellipse(X,Y,r,r*.27,0,0,7);g.fill();g.fillStyle='rgba(160,185,225,.35)';g.beginPath();g.ellipse(X,Y-r*.09,r*.93,r*.14,0,0,7);g.fill();g.fillStyle='#263349';for(const m of[-1,1]){g.beginPath();g.moveTo(X+r*.72,Y+m*r*.1);g.lineTo(X+r*1.06,Y+m*r*.34);g.lineTo(X+r*1.06,Y+m*r*.1);g.fill()}g.fillRect(X-r*.18,Y+r*.25,r*.36,r*.09);g.fillStyle='#ffe2a0';g.font=`900 ${max(6,r*.27)}px Overpass,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('8 SKIES',X-r*.06,Y+r*.03);if(blink){glowAt([X-r,Y],5,'#ff4a3c',.9);glowAt([X+r*1.06,Y-r*.34],4,'#9fd9ff',.9)}}
      const u=(CLOCK*.012+.2)%1,X=at(1.05-u*1.1,pan),Y=HZ*(.12+u*.1);if(!calm){g.fillStyle=floor(CLOCK*1.6)%2?'#ff5a4a':'#ffffff';g.beginPath();g.arc(X,Y,1.4,0,7);g.fill();g.fillStyle='#fff';g.globalAlpha=a*.5;g.fillRect(X+3,Y-.5,2,1)}
    }
    if(k==DESERT&&!calm){const n=floor(CLOCK/6.5),u=(CLOCK/6.5-n)*9;if(u<1){const X=at(.15+.7*hash(n+2),pan),Y=HZ*(.06+.35*hash(n+7)),l=HZ*.34,d=.35+hash(n)*.35,x1=X+u*l*1.7,y1=Y+u*l*1.7*d,v=g.createLinearGradient(x1,y1,x1-l*.7,y1-l*.7*d);v.addColorStop(0,`rgba(255,255,255,${sin(u*PI)})`);v.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=v;g.lineWidth=1.7;g.beginPath();g.moveTo(x1,y1);g.lineTo(x1-l*.7,y1-l*.7*d);g.stroke()}}
    g.restore();
  }

  /* slower phones: sky and clouds are laid together on one sheet, twice a second, so each frame only has one picture to draw */
  let sheet=null,sheetKey='';
  function flat(A,B,f,x){
    const day=1-wx.dark*.85,k=[cur,A===B,round(f*40),round(day*30),calm?0:floor(CLOCK*2)].join()+[...sets.keys()].join('/');
    if(k!==sheetKey||!sheet||sheet.of!==A){
      const s=min(scale,sharp*1.1),W2=round(w*s),H2=round(h*s);if(!sheet)sheet=document.createElement('canvas');if(sheet.width!=W2||sheet.height!=H2){sheet.width=W2;sheet.height=H2}
      const q=sheet.getContext('2d',{alpha:false}),lay=(im,o,dx=0)=>{if(im&&o>.01){q.globalAlpha=min(1,o);q.drawImage(im,dx,0,W2,H2)}},drift=(s,o)=>{if(!s.drift||o<.01)return;const d=calm?0:(CLOCK*s.speed)%w*W2/w;lay(s.drift,o,d);lay(s.drift,o,d-W2)};
      lay(A.back,1);if(B)lay(B.back,f);drift(A,(1-f)*day);if(B)drift(B,f*day);sheetKey=k;sheet.of=A}
    g.globalAlpha=1;g.drawImage(sheet,x,-PAD,w,h);
  }

  /* ---------- painting it behind the road ----------
     a,b: neighbouring worlds; f: how far a has faded into b */
  function draw(a,b,f,pan){
    const x=-mg+pan,A=get(a),B=f>.004?get(b):null,HZ=h-PAD,put=(im,o,dx=0,dy=0)=>{if(im&&o>.01){g.globalAlpha=min(1,o);g.drawImage(im,x+dx,-PAD+dy,w,h)}};
    if(lite)flat(A,B,f,x);else{
    put(A.back,1);if(B)put(B.back,f);
    const drift=(s,o)=>{if(!s.drift||o<.01)return;const d=calm?0:(CLOCK*s.speed)%w;put(s.drift,o,d);put(s.drift,o,d-w)};
    const day=1-wx.dark*.85;drift(A,(1-f)*day);if(B)drift(B,f*day)}
    /* storm cloud rolls over whatever sky was there */
    if(wx.dark>.02&&dark){const d=calm?0:(CLOCK*9)%w,o=min(1,wx.dark*1.5),n=S.night,snow=S.snow,sand=where(cz+6,SKYEASE).id==DESERT&&wx.kind!='rain';g.globalAlpha=o;g.drawImage(dark,x+d,-PAD,w+1,h);g.drawImage(dark,x+d-w,-PAD,w+1,h);
      const v=g.createLinearGradient(0,0,0,HZ),t=sand?[150,104,66]:mix([48,58,76],[214,224,238],snow*.6),k=(sand?.72:.3)+n*.42;v.addColorStop(0,rgb(mix(t,[8,10,24],n*.82),o*min(.9,k)));v.addColorStop(1,rgb(S.low,o*.86));g.fillStyle=v;g.globalAlpha=1;g.fillRect(-20,-PAD,W+40,h)}
    else if(wx.dark>.02){g.globalAlpha=min(.8,wx.dark);g.fillStyle=css(S.mid);g.fillRect(-20,-PAD,W+40,h)}
    g.globalAlpha=1;
    if(wx.flash>.05){g.fillStyle=`rgba(225,232,255,${wx.flash*.5})`;g.fillRect(-20,-PAD,W+40,h);
      if(wx.flash>.45&&!calm){const n=floor(CLOCK*2),bolt=(x0,y0,l,wd,q)=>{let X=x0,Y=y0;g.lineWidth=wd;g.beginPath();g.moveTo(X,Y);for(let i=0;i<l;i++){X+=(hash(n*7+i*3.3+q)-.5)*HZ*.13;Y+=HZ*.085;g.lineTo(X,Y);if(i==3&&wd>2)bolt2.push([X,Y])}g.stroke()},bolt2=[];g.strokeStyle='#f4f7ff';g.lineJoin='round';const X=W*(.12+.76*hash(n));glowAt([X,HZ*.3],HZ*.5,'#cfdcff',.7);bolt(X,-4,9,2.6,0);for(const p of bolt2)bolt(p[0],p[1],4,1.2,5)}}
    /* the horizon itself: the next one rises as the last one sinks */
    const show=(s,o)=>{if(o<.02)return;g.globalAlpha=min(1,o*1.6);g.drawImage(s.front,x,-PAD+3+(1-o)*HZ*.35,w,h)};
    const clearSky=(1-wx.dark*.9)*(1-wx.fog*.8);extras(a,(1-f)*clearSky,pan);if(B)extras(b,f*clearSky,pan);
    show(A,1-f);if(B)show(B,f);g.globalAlpha=1;
    if(wx.fog>.03||wx.dark>.1){const q=g.createLinearGradient(0,HZ*.2,0,HZ),k=min(1,wx.fog*.98+wx.dark*.34);q.addColorStop(0,rgb(S.low,k*.35));q.addColorStop(1,rgb(S.low,k));g.fillStyle=q;g.fillRect(-20,-PAD,W+40,h+28)}
  }
  return {fit,work,ready,draw,PAD,get size(){return [w,h]},get sets(){return sets}};
})();
