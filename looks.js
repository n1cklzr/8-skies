/* LOOKS: patterns, horns, coloured smoke and light trails; what each car is especially good at; the lucky wheel, the season of the month and prestige stars. */
'use strict';
/* ================= WHAT EACH CAR CAN DO: name, what it does, picture, effect ================= */
const PERKS={
  pip:['Lucky charm','Power-ups appear more often.','magnet',{luck:.7}],dart:['Long breath','The multiplier lasts longer.','mult',{chain:1.6}],nami:['Coin magnet','Picks up coins from further away.','magnet',{reach:1}],
  yoru:['Tailwind','Slipstreams fill the nitro twice as fast.','draft',{draft:2}],meister:['Rain tyres','Never slides in the rain.','rain',{wet:1}],bison:['Full tank','Every run starts with a full nitro bar.','nos',{start:1}],
  mesa:['Off-road','The edge of the road does not slow it down.','shoulder',{edge:1}],konsul:['Diplomat','The police notice you much later.','cop',{quiet:.6}],arc:['Self-charging','The boost fills up by itself.','bat',{regen:.02}],
  regent:['First class','Power-ups last longer.','double',{long:1.5}],fjell:['Snow plough','Police cars bounce off and are gone.','cop',{ram:1}],brezza:['Show-off','Close passes fill more nitro.','close',{fill:1.5}],
  blitz:['Getaway','Loses the police faster.','escape',{lose:1.5}],tempesta:['Slow burner','Nitro lasts a quarter longer.','nos',{burn:.8}],stiletto:['Razor','Razor passes pay double.','razor',{razor:2}],
  halo:['Recovery','Braking charges the boost twice as fast.','bat',{brake:2}],jotunn:['Winter armour','Starts with a shield when you have lives.','shield',{shield:1}],lm1:['Le Mans','Slingshots are twice as strong.','sling',{sling:2}],
  aphelion:['Beyond','The nitro fills by itself, and it starts with a shield.','star',{regen:.02,shield:1}],monster:['Giant tyres','Spikes cannot hurt it.','spikes',{spikes:1}],titan:['Bulldozer','Police cars bounce off, and it starts with a shield when you have lives.','shield',{ram:1,shield:1}],moto:['Slim','Fits through every gap. Razor passes pay double.','razor',{razor:2}],van:['Free ice cream','Picks up coins from further away.','coin',{reach:1}],
  patrol:['Colleague','The police notice you much later.','cop',{quiet:.6}],volt:['Siren','Loses the police faster.','escape',{lose:1.5}],swat:['Battering ram','Police cars bounce off, and spikes do nothing.','spikes',{ram:1,spikes:1}],
  sakura:['Petal pull','Picks up coins from further away.','magnet',{reach:1}],inferno:['Hot start','Every run starts with a full nitro bar.','nos',{start:1}],midnight:['Shadow','The police notice you much later.','cop',{quiet:.6}],heritage:['Classic rhythm','The multiplier lasts longer.','mult',{chain:1.6}]
};
const perk=k=>PERKS[MINE.id]?.[3][k]||0;

/* ================= THINGS TO COLLECT ================= */
const PATS=[['none','None',0],['dots','Dots',2000],['duo','Two-tone',2500],['fade','Fade',3000],['check','Checkers',3500],['camo','Camouflage',4500],['zebra','Zebra',4500],['stars','Stars',5000],['splash','Paint splash',5000],['bolt','Lightning',6000],['flames','Flames',7500]];
/* notes: [key on a piano, when, how long, slides to]. w: kind of wave, k: loudness, lp: how muffled */
const HORNS={
  beep:['Classic',0,{w:'sawtooth',lp:1500,n:[[67,0,.42],[71,0,.42]]}],truck:['Big truck',1500,{w:'sawtooth',lp:700,k:1.8,n:[[46,0,.9],[50,0,.9],[53,0,.9]]}],duck:['Duck',2000,{w:'sawtooth',lp:1900,k:1.4,n:[[65,0,.13,58],[65,.2,.15,57]]}],
  clown:['Clown',2000,{w:'square',lp:1700,n:[[62,0,.12,69],[69,.14,.2,59]]}],cow:['Cow',2500,{w:'sawtooth',lp:650,k:2.2,n:[[45,0,.35,50],[50,.33,.85,43]]}],train:['Train',3500,{w:'sawtooth',lp:1300,n:[[63,0,1.1],[66,0,1.1],[70,0,1.1],[73,0,1.1]]}],
  cucaracha:['La Cucaracha',5000,{w:'sawtooth',lp:1800,n:[[60,0,.1],[60,.13,.1],[60,.26,.1],[65,.39,.3],[69,.75,.2],[60,1,.1],[60,1.13,.1],[60,1.26,.1],[65,1.39,.3],[69,1.75,.35]]}],
  ode:['Ode to Joy',5000,{w:'square',lp:1800,n:[[64,0,.2],[64,.22,.2],[65,.44,.2],[67,.66,.2],[67,.88,.2],[65,1.1,.2],[64,1.32,.2],[62,1.54,.3]]}],laser:['Laser',3000,{w:'square',lp:4000,k:.7,n:[[96,0,.16,60],[96,.17,.16,60],[96,.34,.22,55]]}],
  /* these are only for seasons, the wheel and prestige */
  bells:['Ice bells',-1,{w:'sine',k:1.8,n:[[88,0,.8],[91,.14,.8],[95,.28,.9],[100,.42,1.1]]}],elise:['For Elise',-1,{w:'triangle',k:1.7,n:[[76,0,.2],[75,.16,.2],[76,.32,.2],[75,.48,.2],[76,.64,.2],[71,.8,.2],[74,.96,.2],[72,1.12,.2],[69,1.28,.5]]}],
  whistle:['Whistle',-1,{w:'sine',k:1.6,n:[[79,0,.22,91],[91,.24,.4,76]]}],bird:['Cuckoo',-1,{w:'triangle',k:1.8,n:[[79,0,.28],[75,.32,.45],[79,.95,.28],[75,1.27,.45]]}],tell:['William Tell',-1,{w:'square',lp:1900,n:[[64,0,.07],[64,.11,.07],[64,.22,.12],[64,.44,.07],[64,.55,.07],[64,.66,.12],[64,.88,.07],[64,.99,.07],[69,1.1,.16],[71,1.32,.16],[73,1.54,.3]]}],
  air:['Air horn',-1,{w:'sawtooth',lp:2600,k:1.2,n:[[70,0,.1],[74,0,.1],[70,.15,.1],[74,.15,.1],[70,.3,.6,69],[74,.3,.6,73]]}],ship:['Ship',-1,{w:'sawtooth',lp:420,k:3,n:[[34,0,1.5],[41,0,1.5]]}],samba:['Samba whistle',-1,{w:'triangle',k:1.5,n:[[93,0,.07],[93,.12,.07],[93,.24,.18],[93,.48,.07],[93,.6,.18],[93,.84,.25]]}],
  school:['School bell',-1,{w:'square',lp:5000,k:.55,n:Array.from({length:14},(_,i)=>[i%2?93:89,i*.07,.09])}],ghost:['Ghost',-1,{w:'sine',k:2,n:[[62,0,.7,74],[74,.65,1,57]]}],owl:['Owl',-1,{w:'sine',k:2.4,n:[[58,0,.22],[58,.42,.2],[58,.68,.6,55]]}],
  jingle:['Jingle Bells',-1,{w:'triangle',k:1.8,n:[[76,0,.18],[76,.22,.18],[76,.44,.36],[76,.88,.18],[76,1.1,.18],[76,1.32,.36],[76,1.76,.18],[79,1.98,.18],[72,2.2,.26],[74,2.5,.12],[76,2.64,.5]]}],
  fanfare:['Fanfare',-1,{w:'sawtooth',lp:2400,n:[[67,0,.12],[67,.15,.12],[67,.3,.12],[72,.45,.35],[76,.45,.35],[74,.85,.16],[72,1.03,.16],[76,1.2,.6],[79,1.2,.6]]}]
};
const SMOKES=[['','White',0],['#ff3b3b','Red',2500],['#ff8a1f','Orange',2500],['#ffd21f','Yellow',2500],['#4be04b','Green',2500],['#2f9dff','Blue',2500],['#a855ff','Violet',2500],['#ff5fb4','Pink',2500],['#1c1e24','Black',4000],['rainbow','Rainbow',-1]];
const TRAILS=[['','None',0],['#4fd2ff','Ice',4000],['#ff3d5a','Red',4000],['#ffc93c','Gold',4000],['#6dff5a','Lime',4000],['#b065ff','Violet',4000],['#ff6fc8','Pink',4000],['rainbow','Rainbow',-1]];
/* one theme for every month. The colour and the pattern can only be had in that month */
const SEASONS=[['Deep Freeze','ice','#8fdcff','bells'],['Heartbeat','heart','#ff4f7b','elise'],['Green Light','clover','#36c25a','whistle'],['Cherry Blossom','petal','#ffa6cb','bird'],['Fast Lane','arrows','#ff5a3c','tell'],['High Summer','sun','#ffbe2e','air'],
  ['Big Wave','wave','#23b5e8','ship'],['Palm Beach','palm','#23c99a','samba'],['Old School','retro','#ff7a45','school'],['Fright Night','bat','#ff7a00','ghost'],['Falling Leaves','leaf','#d9602b','owl'],['Snow Drift','snow','#dff1ff','jingle']].map(([name,pat,col,horn])=>({name,pat,col,horn}));
/* what you own and what you use, for all cars together */
const owned=k=>!!Save.got[k],gearOf=o=>({horn:HORNS[o?.horn]?o.horn:'beep',smoke:/^(#[0-9a-f]{6}|rainbow)$/i.test(o?.smoke)?o.smoke:'',trail:/^(#[0-9a-f]{6}|rainbow)$/i.test(o?.trail)?o.trail:''});
/* the rainbow is 24 colours, one after the other */
const RAINBOW=Array.from({length:24},(_,i)=>'#'+[0,8,4].map(n=>{const k=(n+i/2)%12;return Math.round(255*(.6-.38*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join(''));
const shimmer=(c,t=performance.now()/1000)=>c=='rainbow'?RAINBOW[Math.floor(t*9)%24]:c;

/* ================= PATTERNS: drawn once, as a white shape on black. One picture is the whole car, unrolled: 7.2 metres long, 2.35 high ================= */
const Pattern=(()=>{
  const W=922,H=301,M=128,kept=new Map(),tex=new Map();
  const shapes={
    heart:(q,r)=>{q.moveTo(0,r*.9);q.bezierCurveTo(-r*1.5,-r*.2,-r*.75,-r*1.25,0,-r*.4);q.bezierCurveTo(r*.75,-r*1.25,r*1.5,-r*.2,0,r*.9)},
    star:(q,r)=>{for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,k=i%2?r*.42:r;q.lineTo(Math.cos(a)*k,Math.sin(a)*k)}},
    clover:(q,r)=>{for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;q.moveTo(0,0);q.arc(Math.cos(a)*r*.55,Math.sin(a)*r*.55,r*.48,0,7)}q.moveTo(-r*.07,0);q.lineTo(r*.25,r*1.35);q.lineTo(r*.42,r*1.25);q.lineTo(r*.1,0)},
    petal:(q,r)=>{for(let i=0;i<5;i++){const a=i*1.2566-Math.PI/2,x=Math.cos(a)*r*.58,y=Math.sin(a)*r*.58;q.moveTo(x+r*.4,y);q.arc(x,y,r*.4,0,7)}},
    sun:(q,r)=>{q.arc(0,0,r*.55,0,7);for(let i=0;i<10;i++){const a=i*.6283,b=.16;q.moveTo(Math.cos(a-b)*r*.66,Math.sin(a-b)*r*.66);q.lineTo(Math.cos(a)*r*1.15,Math.sin(a)*r*1.15);q.lineTo(Math.cos(a+b)*r*.66,Math.sin(a+b)*r*.66)}},
    palm:(q,r)=>{q.moveTo(-r*.12,r*1.2);q.quadraticCurveTo(-r*.2,0,r*.02,-r*.3);q.lineTo(r*.16,-r*.25);q.quadraticCurveTo(r*.02,r*.2,r*.12,r*1.2);for(let i=0;i<6;i++){const a=-Math.PI+i*Math.PI/5,x=Math.cos(a)*r*1.05,y=-r*.3+Math.sin(a)*r*.6+r*.25;q.moveTo(0,-r*.3);q.quadraticCurveTo(x*.55,y-r*.5,x,y);q.quadraticCurveTo(x*.5,y-r*.15,0,-r*.3)}},
    bat:(q,r)=>{q.moveTo(0,-r*.25);q.lineTo(r*.12,-r*.5);q.lineTo(r*.2,-r*.2);q.quadraticCurveTo(r*.6,-r*.75,r*1.4,-r*.45);q.quadraticCurveTo(r*1.05,-r*.1,r*1.05,r*.3);q.quadraticCurveTo(r*.75,0,r*.5,r*.35);q.quadraticCurveTo(r*.25,r*.1,0,r*.6);q.quadraticCurveTo(-r*.25,r*.1,-r*.5,r*.35);q.quadraticCurveTo(-r*.75,0,-r*1.05,r*.3);q.quadraticCurveTo(-r*1.05,-r*.1,-r*1.4,-r*.45);q.quadraticCurveTo(-r*.6,-r*.75,-r*.2,-r*.2);q.lineTo(-r*.12,-r*.5)},
    leaf:(q,r)=>{const p=[[0,-1.1],[.22,-.62],[.5,-.8],[.42,-.3],[1,-.38],[.8,-.05],[1,.1],[.45,.5],[.5,.68],[.06,.6],[.06,1.15],[-.06,1.15],[-.06,.6],[-.5,.68],[-.45,.5],[-1,.1],[-.8,-.05],[-1,-.38],[-.42,-.3],[-.5,-.8],[-.22,-.62]];for(const [x,y] of p)q.lineTo(x*r,y*r)},
    flake:(q,r)=>{const w=r*.09;for(let i=0;i<3;i++){const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a),box=(x0,y0,x1,y1)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),nx=-dy/l*w,ny=dx/l*w,P=(x,y)=>[x*c-y*s,x*s+y*c];q.moveTo(...P(x0+nx,y0+ny));q.lineTo(...P(x1+nx,y1+ny));q.lineTo(...P(x1-nx,y1-ny));q.lineTo(...P(x0-nx,y0-ny));q.closePath()};box(-r,0,r,0);for(const e of[-1,1])for(const f of[-1,1])box(e*r*.55,0,e*r*.88,f*r*.32)}},
    dot:(q,r)=>q.arc(0,0,r,0,7),
    ice:(q,r)=>{for(let i=0;i<5;i++){const a=i*1.2566+.3,k=r*(.7+.5*(i*37%10)/10),w=.16;q.moveTo(0,0);q.lineTo(Math.cos(a-w)*k*.8,Math.sin(a-w)*k*.8);q.lineTo(Math.cos(a)*k*1.2,Math.sin(a)*k*1.2);q.lineTo(Math.cos(a+w)*k*.8,Math.sin(a+w)*k*.8)}}
  };
  const put=(q,k,x,y,r,a)=>{q.save();q.translate(x,y);q.rotate(a);q.beginPath();shapes[k](q,r);q.fill();q.restore()};
  /* evenly spread: on a grid, moved a little at random */
  const spread=(q,k,size,step,turn,seed='a')=>{const r=dice(k+seed);for(let y=0,row=0;y<H+step;y+=step*.86,row++)for(let x=-step+row%2*step/2;x<W+step;x+=step)put(q,k,x+(r()-.5)*step*.4,y+(r()-.5)*step*.4,size*(.65+r()*.6),(r()-.5)*turn)};
  const X=m=>(m+1.3)*M,Yy=m=>H-m*M;     /* metres behind the nose, metres above the road */
  const draw={
    dots:q=>{for(let y=0,k=0;y<H+30;y+=34,k++)for(let x=k%2*20;x<W+30;x+=40){q.beginPath();q.arc(x,y,9.5,0,7);q.fill()}},duo:q=>{q.beginPath();q.moveTo(-9,Yy(.62));q.bezierCurveTo(X(.6),Yy(.66),X(1.6),Yy(.5),X(2.4),Yy(.56));q.bezierCurveTo(X(3.4),Yy(.64),X(4),Yy(.7),W+9,Yy(.72));q.lineTo(W+9,H+9);q.lineTo(-9,H+9);q.fill()},
    fade:q=>{const l=q.createLinearGradient(X(.7),0,X(4.4),0);l.addColorStop(0,'#000');l.addColorStop(.5,'#808080');l.addColorStop(1,'#fff');q.fillStyle=l;q.fillRect(0,0,W,H)},
    check:q=>{const s=30;for(let y=0;y*s<H;y++)for(let x=0;x*s<W;x++)if((x+y)%2&&x*s>X(1.9)+(y*37%5)*14)q.fillRect(x*s,y*s,s,s)},
    camo:q=>{const r=dice('camo5');for(let i=0;i<46;i++){const x=r()*W,y=r()*H,s=26+r()*34;q.fillStyle=i%3?'#fff':'#7c7c7c';q.beginPath();for(let e=0;e<9;e++){const a=e/9*6.283,k=s*(.55+r()*.75);q.lineTo(x+Math.cos(a)*k*1.5,y+Math.sin(a)*k*.75)}q.closePath();q.lineJoin='round';q.lineWidth=14;q.strokeStyle=q.fillStyle;q.stroke();q.fill()}},
    zebra:q=>{const r=dice('zebra2');for(let i=0;i<24;i++){const x=i*41-20,w=9+r()*7,b=(r()-.5)*50;q.beginPath();q.moveTo(x-w*.3,-6);q.bezierCurveTo(x+b,H*.3,x-b*.7+w,H*.6,x+18,H+6);q.lineTo(x+18+w*1.4,H+6);q.bezierCurveTo(x-b*.7+w*3,H*.6,x+b+w*2,H*.3,x+w*.6,-6);q.fill()}},
    stars:q=>spread(q,'star',21,74,1.2),splash:q=>{const r=dice('splash7');for(const [cx,cy,s] of[[X(.5),Yy(.9),70],[X(3.6),Yy(.7),88],[X(2),Yy(1.9),60],[X(4.6),Yy(1.7),70],[X(5.4),Yy(.6),50]]){q.beginPath();for(let i=0,n=26;i<n;i++){const a=i/n*6.283,k=i%2?s*(.45+r()*.15):s*(.65+r()*.75);q.lineTo(cx+Math.cos(a)*k,cy+Math.sin(a)*k)}q.closePath();q.lineJoin='round';q.lineWidth=16;q.strokeStyle='#fff';q.stroke();q.fill();for(let i=0;i<12;i++){const a=r()*6.283,k=s*(1.3+r()*.8);q.beginPath();q.arc(cx+Math.cos(a)*k,cy+Math.sin(a)*k,3+r()*8,0,7);q.fill()}}},
    bolt:q=>{for(const [y0,d,w] of[[.55,0,.2],[1.25,.5,.16],[1.95,.2,.14]]){const p=[];for(let i=0;i<=9;i++)p.push([X(d+i*.62),Yy(y0+(i%2?.17:-.13))]);q.beginPath();p.forEach(([x,y],i)=>q.lineTo(x,y-w*M*.5*(1-i/12)));p.reverse().forEach(([x,y],i)=>q.lineTo(x+16,y+w*M*.5*(1-(9-i)/12)));q.fill()}},
    flames:q=>{for(let k=0;k<7;k++){const y=Yy(.12+k*.36),l=[2.6,3.3,2.2,3,2.4,3.2,2][k],w=.21*M;q.beginPath();q.moveTo(-9,y-w);q.bezierCurveTo(X(.5),y-w*1.25,X(l*.45),y-w*1.5,X(l*.62),y-w*.45);q.bezierCurveTo(X(l*.75),y-w*.1,X(l*.86),y-w*.65,X(l),y-w*1.1);q.bezierCurveTo(X(l*.92),y+w*.45,X(l*.7),y+w*.8,X(l*.5),y+w*.55);q.bezierCurveTo(X(l*.35),y+w*.4,X(.4),y+w*1.1,-9,y+w);q.fill()}q.fillRect(0,0,X(.12),H)},
    ice:q=>spread(q,'ice',44,96,6),heart:q=>spread(q,'heart',19,70,.7),clover:q=>spread(q,'clover',22,78,1),petal:q=>spread(q,'petal',23,76,3),sun:q=>spread(q,'sun',23,84,1),palm:q=>spread(q,'palm',28,92,.3),bat:q=>spread(q,'bat',20,84,.7),leaf:q=>spread(q,'leaf',24,76,4),
    snow:q=>{spread(q,'flake',25,86,2);const r=dice('snow');for(let i=0;i<70;i++){q.beginPath();q.arc(r()*W,r()*H,2+r()*3.5,0,7);q.fill()}},
    arrows:q=>{for(let i=0;i<12;i++){const x=X(-.9+i*.62),w=26;q.beginPath();q.moveTo(x,H/2);q.lineTo(x+H*.42,-8);q.lineTo(x+H*.42+w,-8);q.lineTo(x+w,H/2);q.lineTo(x+H*.42+w,H+8);q.lineTo(x+H*.42,H+8);q.fill()}},
    wave:q=>{for(let k=0;k<6;k++){const y=26+k*54;q.beginPath();q.moveTo(-9,y+14);for(let x=-9;x<=W+9;x+=6)q.lineTo(x,y+Math.sin(x*.05+k*1.7)*11);for(let x=W+9;x>=-9;x-=6)q.lineTo(x,y+18+Math.sin(x*.05+k*1.7+.5)*8);q.fill()}},
    retro:q=>{[[.42,.13],[.6,.1],[.75,.075],[.88,.05],[1.7,.13],[1.88,.1],[2.03,.075]].forEach(([y,w])=>{q.beginPath();q.moveTo(-9,Yy(y));q.lineTo(X(2.1),Yy(y));q.lineTo(X(2.7),Yy(y+.2));q.lineTo(W+9,Yy(y+.2));q.lineTo(W+9,Yy(y+.2-w));q.lineTo(X(2.72),Yy(y+.2-w));q.lineTo(X(2.12),Yy(y-w));q.lineTo(-9,Yy(y-w));q.fill()})}
  };
  const mask=id=>{if(kept.has(id))return kept.get(id);const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.fillStyle='#000';q.fillRect(0,0,W,H);q.fillStyle='#fff';draw[id](q);kept.set(id,c);return c};
  /* the picture for the graphics chip. One for each part of the game that draws in 3D, because they do not share */
  const texture=(T,id,who)=>{const k=who+id;if(!tex.has(k)){const t=new T.CanvasTexture(mask(id));t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;tex.set(k,t)}return tex.get(k)};
  const GLSL='vec2 onCar(vec3 p,vec3 n,vec2 s){float u=(p.z/s.y+.5)*4.6,a=max(0.,s.x-abs(p.x)),v=p.y;if(abs(n.z)>.74)u+=p.z<0.?-a:a;else v+=a*.9;return vec2((u+1.3)/7.2,v/2.35);}';
  const has=id=>!!draw[id];
  return {mask,texture,GLSL,has,forget:who=>{for(const k of[...tex.keys()])if(k.startsWith(who)){tex.get(k).dispose();tex.delete(k)}}};
})();

/* ================= THE SEASON: one every month, thirty free rewards, and points for whatever you do ================= */
const Season=(()=>{
  const STEP=700,COINS=[150,0,200,0,0,250,0,300,300,0,350,0,400,400,0,450,0,500,500,0,600,600,0,700,1000,800,0,900,1000,2500];
  const month=()=>new Date().getMonth(),theme=()=>SEASONS[month()],id=()=>today().slice(0,7),mine=()=>{if(Save.sea?.id!=id())Save.sea={id:id(),p:0,got:0};return Save.sea},reached=()=>Math.min(30,Math.floor(mine().p/STEP));
  const left=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth()+1,0).getDate()-d.getDate()+1};
  /* what step n (1 to 30) gives */
  function prize(n){const t=theme();return n==5?{k:'smoke',v:t.col,name:`${t.name} smoke`,ic:'smoke'}:n==10?{k:'trail',v:t.col,name:`${t.name} trail`,ic:'trail'}:n==15?{k:'horn',v:t.horn,name:`Horn: ${HORNS[t.horn][0]}`,ic:'horn'}:n==30?{k:'pat',v:t.pat,name:`${t.name} pattern`,ic:'paint',c:COINS[29]}:COINS[n-1]?{c:COINS[n-1],name:`${num(COINS[n-1])} coins`,ic:'coin'}:{spin:1,name:'A spin of the wheel',ic:'wheel'}}
  function add(p){const m=mine(),was=reached();m.p=Math.round((m.p+p)*10)/10;const at=reached();if(at>was&&m.got<at)tell(`Season step ${at} reached`,'star')}
  const tell=(t,ic)=>{if(mode=='play'&&U.view=='race')feed(t,0,1,0,ic);else if(U.view=='open')Island.note(t);else cheer(t)};
  function collect(){const m=mine(),to=reached();let c=0,got=[];while(m.got<to){const p=prize(++m.got);if(p.c)c+=p.c;if(p.spin)Save.spin.n++;if(p.v)got.push(give(p.k,p.v)?p.name:'');if(p.spin)got.push('')}
    addCoins(c);keep(1);paint();Sound.cash();cheer([...got.filter(Boolean),c?`${num(c)} coins`:''].filter(Boolean).join(', ')||'A free spin of the wheel!')}
  const WORTH={km:10,missions:80,rival:100,escape:20,cop:3,close:.4,needle:2,chest:100,drift:.004,jump:.05,upg:20,friend:60};
  const old=onTally;onTally=(ev,n)=>{old(ev,n);if(WORTH[ev])add(WORTH[ev]*n)};
  function page(){
    const m=mine(),t=theme(),at=reached(),ready=at-m.got,p=at<30?(m.p%STEP)/STEP:1;
    return [h('div',{class:'body'},h('section',{class:'sign season',style:`--c:${t.col}`},h('div',{class:'weekhead'},h('h2',{},t.name),h('small',{},left()==1?'Last day':`${left()} days left`)),h('p',{},'Everything you do gives points: driving, missions, rivals, drifting and games with friends.'),
        h('div',{class:'way-bar'},h('i',{style:`width:${p*100}%`})),h('div',{class:'num weeknum'},h('span',{},`Step ${at} of 30`),h('span',{},at<30?`${num(STEP-m.p%STEP)} points to go`:'All done!'))),
      h('ol',{class:'track'},Array.from({length:30},(_,i)=>{const n=i+1,q=prize(n),big=!!q.v;return h('li',{class:(n<=m.got?'got':n<=at?'now':'')+(big?' big':''),style:big&&(q.k=='smoke'||q.k=='trail')?`--d:${q.v}`:''},h('b',{},String(n)),n<=m.got?picto('check'):q.ic=='coin'?coin():picto(q.ic),h('span',{},q.c&&!q.v?num(q.c):q.name))}))),
      h('div',{class:'foot'},h('button',{class:'cta',disabled:!ready,onclick:collect},ready?`Collect ${ready} reward${ready>1?'s':''}`:'Nothing to collect yet'))];
  }
  /* metres driven on the island */
  let far=0;const drove=m=>{far+=m;if(far>200){add(far/100);far=0}};
  return {page,add,drove,prize,theme,mine,get ready(){return reached()-mine().got}};
})();
/* gives something to keep. Answers whether it was new, and puts it on if it is */
function give(k,v){const key=k+':'+v;if(Save.got[key])return false;Save.got[key]=1;if(k=='pat')myCfg().pat=v;else Save.gear[k]=v;return true}

/* ================= THE LUCKY WHEEL: one free spin a day ================= */
const Wheel=(()=>{
  /* what is on it, its colour, and how likely it is */
  const S=[['100',100,'#2a6fe0',20],['250',250,'#e4572e',18],['Smoke','smoke','#7bd94a',6],['150',150,'#ffcb05',20],['500',500,'#9a5bff',12],['Spin again','again','#1fb7d6',10],['200',200,'#e2489b',18],['1,000',1000,'#2a6fe0',5],['Trail','trail','#e4572e',4],['300',300,'#7bd94a',16],['5,000',5000,'#ffcb05',1],['Horn','horn','#9a5bff',5]];
  let turn=0,busy=false,last='';const free=()=>daysSince(Save.spin.last)>=1,can=()=>free()||Save.spin.n>0;
  const pool=k=>k=='horn'?Object.keys(HORNS).filter(i=>i!='beep'&&!owned('horn:'+i)&&(HORNS[i][1]>0||i=='fanfare')):(k=='smoke'?SMOKES:TRAILS).filter(([v,,p])=>v&&!owned(k+':'+v)).map(e=>e[0]);
  const nameOf=(k,v)=>k=='horn'?`Horn: ${HORNS[v][0]}`:`${(k=='smoke'?SMOKES:TRAILS).find(e=>e[0]==v)?.[1]} ${k}`;
  function spin(){
    if(busy||!can())return;if(free())Save.spin.last=today();else Save.spin.n--;
    let r=Math.random()*S.reduce((n,s)=>n+s[3],0),i=0;while((r-=S[i][3])>0)i++;const [,what]=S[i];let msg;
    if(typeof what=='number'){addCoins(what);msg=`${num(what)} coins!`}else if(what=='again'){Save.spin.n++;msg='Spin again!'}
    else{const l=pool(what);if(l.length){const v=oneOf(l);give(what,v);msg=`${nameOf(what,v)}!`}else{addCoins(500);msg='500 coins!'}}
    keep(1);Save.st.spins=(Save.st.spins||0)+1;busy=true;last='';const seg=360/S.length,to=360-(i+.5)*seg+(Math.random()-.5)*seg*.7,was=turn;turn+=(calm?0:360*5)+((to-turn)%360+360)%360;paint();
    const e=document.querySelector('.wheel svg');if(e){e.style.transition='none';e.style.transform=`rotate(${was}deg)`;void e.getBoundingClientRect();e.style.transition=calm?'':'';e.style.transform=`rotate(${turn}deg)`}
    const t0=performance.now(),long=calm?300:4300;let hit=Math.floor(was/seg);const tick=()=>{const k=Math.min(1,(performance.now()-t0)/long),a=was+(turn-was)*(1-(1-k)**3.2),n=Math.floor(a/seg);if(n!=hit){hit=n;if(U.view=='daily')Sound.tap()}if(k<1)return requestAnimationFrame(tick);busy=false;last=msg;if(typeof what=='number'&&what<1000)Sound.cash();else Sound.good();cheer(msg);if(U.view=='daily')paint()};tick();
  }
  function page(){
    const n=S.length,at=(a,r)=>[50+Math.sin(a)*r,50-Math.cos(a)*r].map(v=>v.toFixed(2)).join(' '),a=6.2832/n;
    const svg=S.map(([t,,c],i)=>`<path d="M50 50L${at(i*a,47)}A47 47 0 0 1 ${at((i+1)*a,47)}Z" fill="${c}" stroke="#14171c" stroke-width=".8"/><text transform="translate(50 50) rotate(${(i+.5)*360/n}) translate(0 -30) rotate(-90)" text-anchor="middle" dominant-baseline="central" font-size="${t.length>6?5.4:7.4}" font-weight="900" fill="${c=='#ffcb05'||c=='#7bd94a'?'#14171c':'#fff'}">${t}</text>`).join('')+'<circle cx="50" cy="50" r="47" fill="none" stroke="#fbfaf6" stroke-width="2.4"/>'+S.map((_,i)=>{const [x,y]=at(i*a,47).split(' ');return `<circle cx="${x}" cy="${y}" r="1.3" fill="#ffd84a" stroke="#14171c" stroke-width=".4"/>`}).join('');
    const e=h('div',{class:'wheel'});e.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true" style="transform:rotate(${turn}deg)">${svg}</svg><i class="pin"></i><b class="hub"></b>`;
    return [h('div',{class:'body wheelpage'},e,h('p',{class:'note wheelsay',role:'status'},busy?'':last||(can()?'One free spin every day':'Come back tomorrow for a free spin'))),
      h('div',{class:'foot'},h('button',{class:'cta',disabled:busy||!can(),onclick:press(spin)},picto('wheel'),busy?'Good luck…':free()?'Spin for free':Save.spin.n?`Spin (${Save.spin.n} left)`:'Next spin tomorrow'))];
  }
  return {page,get ready(){return can()}};
})();

/* ================= PRESTIGE: from level 30 you may begin again at level 1, with a star to your name ================= */
const Star=(()=>{
  const AT=30,MOST=10,GIFT={1:['horn','fanfare'],2:['trail','rainbow'],3:['smoke','rainbow']};let sure=false;
  const pay=()=>1+.03*Math.min(MOST,Save.star||0),text=n=>n>0?` ${'★'.repeat(Math.min(3,n))}${n>3?n:''}`:'';
  function rise(){if(level()<AT||Save.star>=MOST)return;if(!sure){sure=true;return paint()}sure=false;Save.star++;Save.xp=0;const g=GIFT[Save.star];if(g)give(...g);addCoins(5000);keep(1);Sound.good();paint();cheer(`Star ${Save.star} is yours!`);buzz(200)}
  const card=()=>{const l=level(),n=Save.star,ok=l>=AT&&n<MOST,g=GIFT[n+1];return h('section',{class:`sign ${ok?'y':'t'} prestige`},h('div',{class:'weekhead'},h('h2',{},'Prestige'),h('span',{class:'stars'},Array.from({length:Math.min(MOST,Math.max(3,n+1))},(_,i)=>h('i',{class:i<n?'on':''},picto('star'))))),
    h('p',{},n>=MOST?'All ten stars. There is nothing above you.':sure?'Are you sure? You go back to level 1. Your cars, parts, coins and beaten rivals all stay.':`From level ${AT} you can start again at level 1 and get a star next to your name. You keep all cars, parts and coins. Every star pays 3% more coins for stunts, forever.${g?` This one also gives you ${g[0]=='horn'?'the Fanfare horn':g[0]=='trail'?'the rainbow trail':'rainbow smoke'}.`:''}`),
    n>=MOST?null:h('div',{class:sure?'pair':''},h('button',{class:'cta',disabled:!ok,onclick:rise},ok?sure?'Yes, start again':`Get star ${n+1}`:`Opens at level ${AT}`),sure?h('button',{class:'cta quiet',onclick:press(()=>{sure=false;paint()})},'No'):null))};
  return {card,pay,text,calmDown:()=>sure=false};
})();

/* ================= THE GARAGE: horn, smoke and trail ================= */
function wearOptions(k,list,title){
  const cur=U.try&&k in U.try?U.try[k]:Save.gear[k],t=Season.theme();
  /* what cannot be bought is only shown once it is yours, or while it can be won */
  const all=[...list];for(const key in Save.got){const [a,v]=[key.slice(0,key.indexOf(':')),key.slice(key.indexOf(':')+1)];if(a==k&&!all.some(e=>e[0]==v))all.push([v,SEASONS.find(s=>s.col==v)?.name||'Special',-1])}
  return h('section',{},h('h3',{},title),h('div',{class:'opts'},all.map(([v,name,price])=>{const own=!price||owned(k+':'+v),on=cur==v;
    return h('button',{class:'opt'+(on?' on':''),'aria-pressed':String(on),onclick:()=>{if(k=='horn')Sound.honk(v);else Sound.tap();if(own){Save.gear[k]=v;U.try=U.item=null;keep(1);Net.refresh()}else if(price>0){U.try={[k]:v};U.item={k,v,name,price,key:k+':'+v,gear:1}}paint()}},
      k=='horn'?h('i',{class:'dot horn'},picto('horn')):h('i',{class:'dot'+(v=='rainbow'?' rain':''),style:v=='rainbow'?'':`--d:${v||(k=='smoke'?'#eef1f3':'#1b1d21')}`}),h('b',{},name),h('small',{},Save.gear[k]==v?'Fitted':own?(price?'Yours':'Free'):price>0?[coin(),' ',num(price)]:'Win it'))})));
}
const hornList=()=>Object.entries(HORNS).filter(([id,[,p]])=>p>=0||owned('horn:'+id)||id==Season.theme().horn).map(([id,[n,p]])=>[id,n,p]);
const patList=()=>[...PATS,...SEASONS.filter(s=>owned('pat:'+s.pat)||s==Season.theme()).map(s=>[s.pat,s.name,-1])];

/* ================= LIGHT TRAILS AND SMOKE ================= */
/* on the road: where the car was, so that the ribbon bends with it */
const Ribbon=(()=>{
  const past=new Map();
  function road(id,x,z,w,y,col,burn){
    let l=past.get(id);if(!l||l.length&&(z<l[0].z-1||z-l[0].z>30))past.set(id,l=[]);l.unshift({x,z});while(l.length>2&&l[l.length-1].z<z-16)l.pop();if(!col||calm)return;
    const k=burn?1:clamp((G.v-22)/60,0,.55);if(k<=.02)return;const c=shimmer(col),long=burn?13:8;
    for(const e of[-1,1]){let prev=null;for(let i=0,j=0;i<=9;i++){const at=z-i/9*long;while(j<l.length-2&&l[j+1].z>at)j++;const a=l[j],b=l[Math.min(l.length-1,j+1)],u=a.z>b.z?clamp((a.z-at)/(a.z-b.z),0,1):0,px=a.x+(b.x-a.x)*u;if(at<cz+1.1)break;
      const p=P(px+e*w,y,at),q=P(px+e*w,y+.13,at);if(prev){g.globalAlpha=k*(1-i/10)*.85;g.fillStyle=c;g.beginPath();g.moveTo(prev[0][0]-p[2]*.03,prev[0][1]);g.lineTo(prev[1][0]+p[2]*.03,prev[1][1]);g.lineTo(q[0]+p[2]*.03,q[1]);g.lineTo(p[0]-p[2]*.03,p[1]);g.fill()}prev=[p,q]}}
    g.globalAlpha=1;
  }
  /* on the island: a real ribbon behind every car that has one */
  const N=26;
  function make(T,scene){const geo=new T.BufferGeometry(),pos=new Float32Array(N*4*3),col=new Float32Array(N*4*3),idx=[];for(let s=0;s<2;s++)for(let i=0;i<N-1;i++){const a=(s*N+i)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}geo.setIndex(idx);geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:2,forceSinglePass:true,toneMapped:false}));m.frustumCulled=false;m.renderOrder=5;scene.add(m);return {m,pos,col,pts:[],c:new T.Color,k:0}}
  function island(o,color,dt,T,scene){
    if(!color||calm||!o.car){if(o.rib)drop(o);return}const r=o.rib||(o.rib=make(T,scene)),v=Math.abs(o.v||0),k=o.burn||(o.flags&1)?1:clamp((v-14)/50,0,.6);r.k+=(k-r.k)*Math.min(1,dt*4);r.m.visible=r.k>.02&&(o.far??0)<350;if(!r.m.visible){r.pts.length=0;return}
    const sn=-Math.sin(o.yaw),cs=-Math.cos(o.yaw),L=o.car.c.L/2,w=o.car.c.W*.4,x=o.x-sn*L,z=o.z-cs*L,y=o.y+o.car.c.H*.52,p=[x+cs*w,y,z-sn*w,x-cs*w,y,z+sn*w],f=r.pts[1];if(r.pts.length&&Math.hypot(x-r.pts[0][6],z-r.pts[0][7])>25)r.pts.length=0;p.push(x,z);
    if(!f||Math.hypot(x-f[6],z-f[7])>.75)r.pts.unshift(p);else r.pts[0]=p;if(r.pts.length>N)r.pts.pop();r.c.set(shimmer(color));
    for(let s=0;s<2;s++)for(let i=0;i<N;i++){const q=r.pts[Math.min(i,r.pts.length-1)],a=(s*N+i)*6,b=(1-i/(N-1))*r.k;r.pos[a]=r.pos[a+3]=q[s*3];r.pos[a+1]=q[s*3+1];r.pos[a+4]=q[s*3+1]+.14;r.pos[a+2]=r.pos[a+5]=q[s*3+2];for(let e=0;e<2;e++){r.col[a+e*3]=r.c.r*b;r.col[a+e*3+1]=r.c.g*b;r.col[a+e*3+2]=r.c.b*b}}
    r.m.geometry.attributes.position.needsUpdate=r.m.geometry.attributes.color.needsUpdate=true;
  }
  function drop(o){const r=o?.rib;if(!r)return;r.m.removeFromParent();r.m.geometry.dispose();r.m.material.dispose();o.rib=null}
  return {road,island,drop,clear:()=>past.clear()};
})();
