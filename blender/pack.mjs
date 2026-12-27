/* Packs the exported cars and wheels into the one file the game loads: cars.bin.
   node blender/pack.mjs <folder with the .json files> <cars.bin>      (needs: npm i meshoptimizer, in the folder named by MESHOPT)
   Three levels of detail. 0: garage, race photographs and your own car. 1: the island and slower phones. 2: traffic.
   Only the right half of each car is stored; the game mirrors it. */
import fs from 'fs';import zlib from 'zlib';import path from 'path';import {pathToFileURL} from 'url';
const [,,src,out]=process.argv,M=await import(pathToFileURL(path.join(process.env.MESHOPT||'.','node_modules/meshoptimizer/index.js'))),S=M.MeshoptSimplifier,E=M.MeshoptEncoder;await S.ready;await E.ready;
const IDS=['pip','dart','nami','yoru','meister','bison','mesa','konsul','arc','regent','fjell','brezza','blitz','tempesta','stiletto','halo','jotunn','lm1','aphelion','monster','van','titan','moto','bus','truck','boxvan'];
let UNIT=8000;   /* steps per metre. The long ones need bigger steps to fit in 16 bits */
const read=id=>JSON.parse(fs.readFileSync(path.join(src,id+'.json'))),head={mats:[],cars:{},wheels:{}},chunks=[];let at=0;const total=[0,0,0],verts=[0,0,0];
const mat=n=>{let i=head.mats.indexOf(n);if(i<0)i=head.mats.push(n)-1;return i};
/* one list of triangles, all materials together */
function gather(parts){const p=[],n=[],a=[],m=[],i=[];for(const P of parts)for(const k in P){const b=P[k],o=a.length;p.push(...b.p.map(v=>v));for(const v of b.n)n.push(v);for(const v of b.a)a.push(v),m.push(mat(k));for(const v of b.i)i.push(v+o)}return {p,n,a,m,i}}
function size(g,i){const q=[g.p[g.i[i]*3],0,0];return q}
/* fewer triangles, never moving anything further than err metres */
function thin(b,err,keep,wn=.25,flags=[]){
  const P=new Float32Array(b.p),N=new Float32Array(b.a.length*4);for(let i=0;i<b.a.length;i++){N[i*4]=b.n[i*3];N[i*4+1]=b.n[i*3+1];N[i*4+2]=b.n[i*3+2];N[i*4+3]=b.a[i]}
  const I=new Uint32Array(b.i);let r=I;[r]=S.simplifyWithAttributes(I,P,3,N,4,[wn,wn,wn,wn*.6],null,Math.max(3,Math.floor(I.length*keep/3)*3),err,['ErrorAbsolute',...flags]);return r;
}
/* pack: only the points that are used, in the order they are used */
function put(part,name,b,I,lev){
  if(!I.length)return null;let [re,n]=(()=>{const q=new Uint32Array(I);const r=E.reorderMesh(q,true,true);I=q;return r})();
  const p=new Int16Array(n*3),o=new Int8Array(n*2),a=new Uint8Array(n),cl=(v,l)=>Math.max(-l,Math.min(l,Math.round(v)));
  for(let i=0;i<b.a.length;i++){const j=re[i];if(j==0xffffffff)continue;for(let k=0;k<3;k++)p[j*3+k]=cl(b.p[i*3+k]*UNIT,32767);let [x,y,z]=[b.n[i*3],b.n[i*3+1],b.n[i*3+2]];const s=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=s;y/=s;z/=s;if(z<0)[x,y]=[(1-Math.abs(y))*(x<0?-1:1),(1-Math.abs(x))*(y<0?-1:1)];o[j*2]=cl(x*127,127);o[j*2+1]=cl(y*127,127);a[j]=Math.round(b.a[i]*255)}
  if(n>65535)throw Error('too many points');
  /* differences squeeze better than the values themselves; low and high bytes apart */
  const w=new Uint8Array(n*9+I.length*2);let c=0;const zz=v=>v<0?-2*v-1:2*v;
  for(let k=0;k<3;k++){let l=0;const lo=c,hi=c+n;for(let i=0;i<n;i++){const v=zz(((p[i*3+k]-l+32768)&65535)-32768);l=p[i*3+k];w[lo+i]=v&255;w[hi+i]=v>>8}c+=n*2}
  for(let k=0;k<2;k++){let l=0;for(let i=0;i<n;i++){w[c+i]=(o[i*2+k]-l)&255;l=o[i*2+k]}c+=n}
  for(let i=0;i<n;i++)w[c+i]=a[i];c+=n;
  let l=0;for(let i=0;i<I.length;i++){const v=zz(((I[i]-l+32768)&65535)-32768);l=I[i];w[c+i]=v&255;w[c+I.length+i]=v>>8}
  chunks.push(w);const r=[part,mat(name),n,I.length,at];at+=w.length;total[lev]+=I.length/3*(part=='one'?1:2);verts[lev]+=n;return r;
}
const LEV=[{err:.0006,keep:.02,wn:.004},{err:.006,keep:.02,wn:.012},{err:.028,keep:.01,wn:.03,flags:['Prune']}];
/* soft shading: every point takes some of its neighbours' shade, so no blotches show on smooth paint */
function soften(b,times=6){
  const id=new Map(),w=new Uint32Array(b.a.length);for(let i=0;i<w.length;i++){const k=[0,1,2].map(e=>Math.round(b.p[i*3+e]*2000)).join();let v=id.get(k);if(v===undefined){v=id.size;id.set(k,v)}w[i]=v}
  let s=new Float64Array(id.size),n=new Float64Array(id.size);b.a.forEach((v,i)=>{s[w[i]]+=v;n[w[i]]++});s=s.map((v,i)=>v/n[i]);
  for(let t=0;t<times;t++){const q=new Float64Array(id.size),m=new Float64Array(id.size);for(let i=0;i<b.i.length;i+=3)for(const [x,y] of[[0,1],[1,2],[2,0]]){const a=w[b.i[i+x]],c=w[b.i[i+y]],l=1/(.004+Math.hypot(...[0,1,2].map(e=>b.p[b.i[i+x]*3+e]-b.p[b.i[i+y]*3+e])));q[a]+=s[c]*l;m[a]+=l;q[c]+=s[a]*l;m[c]+=l}s=s.map((v,i)=>m[i]?v*.4+q[i]/m[i]*.6:v)}
  b.a=b.a.map((v,i)=>s[w[i]]);
}
const far=new Set(['white','lit','sign','paint','glass','black','gloss','dark','tail','led','bulb','mesh','carbon','well','chrome','plate','tyre','accent','redglass','steel','seat','amber','rim','cream','candy','waffle']);
const small={led:1,bulb:1,tail:1,cover:1,plate:1,chrome:1};
for(const id of IDS){
  const d=read(id),L=[[],[],[]],half=d.meta.L/2+.35;UNIT=8000;if(half>4.05)d.meta.u=UNIT=Math.floor(32700/half);for(const p in d.parts)if(d.parts[p].paint)soften(d.parts[p].paint);
  /* what only drives in traffic needs no closest look */
  for(const [lev,q] of LEV.entries())if(lev||!d.meta.own)for(const part in d.parts)for(const m in d.parts[part]){
    if(lev&&(m=='cover')||lev>1&&(!far.has(m)||part.startsWith('aero')))continue;const b=d.parts[part][m],w=part.startsWith('wing')||part.startsWith('aero'),I=thin(b,w&&lev<2?q.err*1.3:q.err,q.keep,q.wn,q.flags),r=put(part,m,b,I,lev);if(r)L[lev].push(r)}
  const t=k=>L[k].filter(r=>r[0]=='body').reduce((s,r)=>s+r[3]/3*2,0);if(d.meta.own)L[0]=L[1];console.log(id.padEnd(9),'body triangles, full car:',Object.values(d.parts.body).reduce((s,b)=>s+b.i.length/3*2,0),'->',t(0),t(1),t(2));
  head.cars[id]={meta:d.meta,L};
}
UNIT=8000;
{const d=read('wheels'),L=[[],[]];for(const [lev,q] of [{err:.004,wn:.01},{err:.03,wn:.03}].entries())for(const part in d.parts)for(const m in d.parts[part]){if(lev&&(m=='nut'||m=='wall'))continue;const b=d.parts[part][m],I=thin(b,q.err,.02,q.wn),r=put(part,m,b,I,lev);if(r)L[lev].push(r)}
 for(const l of[0,1]){const o={};for(const r of L[l])o[r[0]]=(o[r[0]]||0)+r[3]/3;console.log('wheels',l,JSON.stringify(o))}head.wheels=L}
const h=Buffer.from(JSON.stringify(head)),pre=Buffer.alloc(4);pre.writeUInt32LE(h.length);const raw=Buffer.concat([pre,h,...chunks]),gz=zlib.gzipSync(raw,{level:9});fs.writeFileSync(out,gz);
console.log('triangles in all',total,'points',verts,'unpacked',raw.length,'packed',gz.length);
