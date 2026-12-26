/* CREWS: your own club. A name, a logo, up to twenty people, and points that all of you win together by driving. The server counts
   the points from the experience in every save, see supabase/crews.sql. The page is one of the tabs on the Friends page. */
'use strict';
/* ================= THE LOGO: a shape, a sign on it, and two colours, written down as "0-3-d7263d-ffffff" ================= */
const Crest=(()=>{
  const SHAPES=['M16 1L29.500 4.800V15.500C29.500 23.500 23.500 28.800 16 31.300C8.500 28.800 2.500 23.500 2.500 15.500V4.800z',dot_(16,16,15),'M16 .5L29.400 8.200V23.800L16 31.500L2.600 23.800V8.200z','M16 .3L31.700 16L16 31.700L.3 16z'],SCALE=[.56,.62,.6,.5],LIFT=[-.8,0,0,0];
  const SIGNS=['bolt','star','flag','ghost','zombie','fire','w5','wave','w3','storm','nos','tyr','magnet','eye','bomb','lawstar'].filter(n=>PICTO[n]);
  const COLS=['#d7263d','#f2643d','#ffcb05','#7bd94a','#1f7a4d','#1fb7d6','#2c5fa8','#6336d6','#ff5fa2','#14171c','#ffffff'];
  const read=l=>{const m=/^([0-3])-(\d{1,2})-([0-9a-f]{6})-([0-9a-f]{6})$/.exec(l||'');return m?[+m[1],+m[2]%SIGNS.length,'#'+m[3],'#'+m[4]]:null},write=(a,b,c,d)=>`${a}-${b}-${c.slice(1)}-${d.slice(1)}`;
  const random=()=>{const a=Math.floor(Math.random()*9),b=Math.random()<.6?10:9;return write(Math.floor(Math.random()*4),Math.floor(Math.random()*SIGNS.length),COLS[a],COLS[b])};
  function draw(l,cls=''){
    const p=read(l);if(!p)return null;const [s,i,c,d]=p,k=SCALE[s];
    const e=svg(`<path d="${SHAPES[s]}" fill="${c}" stroke="#fff" stroke-width="1.6"/><g transform="translate(${16-16*k} ${16-16*k+LIFT[s]}) scale(${k})">${PICTO[SIGNS[i]].map(q=>typeof q=='string'?`<path fill="${d}" fill-rule="evenodd" d="${q}"/>`:`<path fill="none" stroke="${q[2]?c:d}" stroke-width="${q[1]}" stroke-linejoin="round" d="${q[0]}"/>`).join('')}</g>`,'-1 -1 34 34','crest '+cls);return e;
  }
  /* the same on a canvas, for the name above a car */
  function on(q,l,x,y,size){
    const p=read(l);if(!p)return;const [s,i,c,d]=p,k=SCALE[s];q.save();q.translate(x,y);q.scale(size/32,size/32);q.lineJoin='round';const f=new Path2D(SHAPES[s]);q.fillStyle=c;q.fill(f);q.translate(16-16*k,16-16*k+LIFT[s]);q.scale(k,k);
    for(const o of PICTO[SIGNS[i]])if(typeof o=='string'){q.fillStyle=d;q.fill(new Path2D(o),'evenodd')}else{q.strokeStyle=o[2]?c:d;q.lineWidth=o[1];q.stroke(new Path2D(o[0]))}q.restore();
  }
  return {draw,on,read,write,random,SHAPES,SIGNS,COLS,ok:l=>!!read(l)};
})();

const Crew=(()=>{
  const COST=5000,FULL=20,GOALS=[[30000,1000],[120000,3000],[360000,8000]],HELP=1000;   /* the same numbers are in supabase/crews.sql */
  let data=null,rows=null,last=0,wait=false,bad=false,say='',busy='',sure='',want='',find='',logo='',editing=false;
  const words=e=>({name:'A crew name has 3 to 16 letters or numbers. Single spaces are fine.',taken:'That is taken already.',poor:`Making a crew costs ${num(COST)} coins.`,full:'That crew is full.',many:'Too many open questions. Wait for an answer first.',nobody:'That is not there any more.',boss:'Only the boss can do that.',early:'Not yet!',wait:'Too many tries. Wait a while.',offline:'No internet right now. Try again.'}[e?.code]||'That did not work. Try again.');
  const here=()=>U.view=='room'&&!Net.on&&Room.tab=='crew',typing=()=>!!document.activeElement?.closest?.('#sheet')?.querySelector('input:focus'),redraw=()=>{if(here()&&!typing())paint()};
  const text=(t,n)=>String(t??'').replace(/[^A-Za-z0-9_ ]/g,'').slice(0,n),int=v=>Math.max(0,Math.floor(+v)||0);
  /* what comes back from the server, rebuilt from known parts */
  function set(r){
    const c=r.crew;data={crew:c?{n:text(c.n,16),l:Crest.ok(c.l)?c.l:'',boss:!!c.boss,p:int(c.p),t:int(c.t),got:Math.min(3,int(c.got)),place:int(c.place),mates:(c.mates||[]).slice(0,FULL).map(m=>({n:text(m.n,14),l:levelOf(int(m.x)).l,s:Math.min(10,int(m.s)),on:!!m.on,p:int(m.p),t:int(m.t),boss:!!m.boss,me:!!m.me}))}:null,
      asks:(r.asks||[]).slice(0,40).map(a=>({n:text(a.n,14),l:levelOf(int(a.x)).l})),invites:(r.invites||[]).slice(0,40).map(i=>({n:text(i.n,16),l:Crest.ok(i.l)?i.l:'',c:int(i.c)})),asked:(r.asked||[]).map(a=>text(a,16))};
    bad=false;last=performance.now();const was=Social.crew?.n+(Social.crew?.l||'');Social.crew=data.crew?{n:data.crew.n,l:data.crew.l}:null;Social.crewNews=news();if(was!=Social.crew?.n+(Social.crew?.l||''))Net.refresh();
  }
  const ready=()=>{const c=data?.crew;if(!c)return null;const g=GOALS[c.got];return g&&c.p>=g[0]&&(c.mates.find(m=>m.me)?.p||0)>=HELP?g:null};
  const news=()=>data?data.crew?data.asks.length+(ready()?1:0):data.invites.length:0;
  async function load(){
    if(wait||!Social.ready)return;wait=true;
    try{if(!data)await Account.push();set(await Account.call('crew',{p_do:'',p_a:'',p_b:''}));if(!data.crew)await list()}catch{bad=true;last=performance.now()}
    wait=false;redraw();
  }
  async function list(){try{const f=find.trim();rows=(await Account.call('crews',{p_find:f})).rows.map(clean)}catch{rows=rows||[]}}
  const clean=c=>({n:text(c.n,16),l:Crest.ok(c.l)?c.l:'',c:int(c.c),v:int(c.v),t:int(c.t),p:int(c.p),me:!!c.me});
  async function act(what,a='',b='',then){
    if(busy)return;busy=what+a;say='';sure='';paint();
    try{set(await Account.call('crew',{p_do:what,p_a:a,p_b:b}));then?.();if(!data.crew&&!rows)await list()}catch(e){say=words(e);last=0}
    busy='';if(here())paint();
  }
  setInterval(()=>{if(here()&&!document.hidden&&!typing()&&!sure&&!editing&&performance.now()-last>15000)load()},2000);

  const ask=(id,yes,label,doing,cls='cta quiet')=>h('button',{class:sure==id?'cta red':cls,disabled:!!busy,onclick:press(()=>{if(sure==id)return doing();sure=id;paint();setTimeout(()=>{if(sure==id){sure='';redraw()}},4000)})},sure==id?yes:label);
  /* choosing a logo: what it looks like, then shape, sign and two colours */
  function editor(){
    logo||=Crest.random();const [s,i,c,d]=Crest.read(logo),rows=()=>[...document.querySelectorAll('.crestrow')],put=(a,b,x,y)=>press(()=>{const at=rows().map(r=>r.scrollLeft);logo=Crest.write(a,b,x,y);paint();rows().forEach((r,k)=>r.scrollLeft=at[k]||0)}),row=(name,kids)=>h('div',{class:'crestrow',role:'group','aria-label':name},kids);
    return h('div',{class:'crestedit'},Crest.draw(logo,'big'),h('div',{},row('Shape',Crest.SHAPES.map((_,k)=>h('button',{type:'button',class:k==s?'on':'','aria-label':`Shape ${k+1}`,onclick:put(k,i,c,d)},Crest.draw(Crest.write(k,i,c,d))))),
      row('Sign',Crest.SIGNS.map((n,k)=>h('button',{type:'button',class:k==i?'on':'','aria-label':`Sign ${k+1}`,onclick:put(s,k,c,d)},picto(n)))),
      row('Colour',Crest.COLS.map(x=>h('button',{type:'button',class:'dab'+(x==c?' on':''),style:`--d:${x}`,'aria-label':`Colour ${x}`,onclick:put(s,i,x,x==d?(x=='#ffffff'?'#14171c':'#ffffff'):d)}))),
      row('Colour of the sign',Crest.COLS.filter(x=>x!=c).map(x=>h('button',{type:'button',class:'dab'+(x==d?' on':''),style:`--d:${x}`,'aria-label':`Sign colour ${x}`,onclick:put(s,i,c,x)})))));
  }
  const left=()=>{const d=new Date(),n=(8-(d.getUTCDay()||7))%7||7;return n==1?'Ends tonight':`${n} days left`};
  function goals(c){
    const top=GOALS[2][0],mine=c.mates.find(m=>m.me)?.p||0,g=ready(),next=GOALS[c.got],at=p=>`${Math.min(100,Math.sqrt(p/top)*100)}%`;
    return h('section',{class:'sign y crewgoal'},h('div',{class:'weekhead'},h('h2',{},'This week'),h('span',{},left())),h('b',{class:'num'},`${num(c.p)} points`),
      h('div',{class:'goalbar'},h('i',{style:`width:${at(c.p)}`}),GOALS.map(([p,r],k)=>h('span',{class:k<c.got?'got':c.p>=p?'done':'',style:`left:${at(p)}`},k<c.got?picto('check'):picto('pack'),h('small',{},p>=1000?`${p/1000}k`:p)))),
      g?h('button',{class:'cta',disabled:!!busy,onclick:press(()=>act('collect','','',()=>Account.sync()))},picto('pack'),'Collect ',coin(),num(g[1])):h('p',{},!next?'All three rewards are yours. Well done!':c.p>=next[0]?`The crew made it! Win ${num(HELP-mine)} points yourself to get ${num(next[1])} coins.`:`At ${num(next[0])} points everybody who helped gets ${num(next[1])} coins. All your driving counts, everywhere.`));
  }
  const head=(l,n,sub)=>h('div',{class:'crewhead'},l?Crest.draw(l,'big'):null,h('h2',{},n),h('p',{},sub));
  function page(){
    if(!Account.live)return h('p',{class:'dim'},'Crews need the internet. Try again in a moment.');
    if(!data||performance.now()-last>60000)load();
    if(!data)return h('p',{class:'dim'},bad?'No internet right now. Try again in a moment.':'Looking for your crew…');
    const note=say?h('p',{class:'note roomsay',role:'status'},say):null,c=data.crew;
    if(!c){
      const name=h('input',{maxlength:16,autocomplete:'off',spellcheck:'false',placeholder:'Crew name','aria-label':'Name of your crew',oninput:e=>{want=e.target.value}}),look=h('input',{maxlength:16,autocomplete:'off',spellcheck:'false',placeholder:'Crew name','aria-label':'Find a crew by its name',oninput:e=>{find=e.target.value}});name.value=want;look.value=find;
      return h('div',{class:'crewpage'},h('p',{class:'dim'},'A crew is your own club with a name and a logo, for up to 20 people. Everything you drive gives it points, and every week you win rewards together.'),note,
        data.invites.length?h('section',{},h('h3',{},'You are invited'),h('ul',{class:'people'},data.invites.map(i=>h('li',{class:'ask'},Crest.draw(i.l)||picto('friends'),h('b',{},i.n),h('span',{},`${i.c} of ${FULL} people`),h('div',{},h('button',{class:'cta',disabled:!!busy,onclick:press(()=>act('yes',i.n,'',()=>cheer(`Welcome to ${i.n}!`)))},'Join'),h('button',{class:'cta quiet',disabled:!!busy,onclick:press(()=>act('no',i.n))},'No')))))):null,
        h('section',{},h('h3',{},'Find a crew'),h('form',{class:'pairin',onsubmit:async e=>{e.preventDefault();Sound.tap();look.blur();await list();if(here())paint()}},h('div',{class:'plate-no'},h('i',{},'#'),look),h('button',{class:'cta'},'Find')),
          rows?.length?h('ul',{class:'people'},rows.map(r=>{const asked=data.asked.includes(r.n);return h('li',{class:'ask'},Crest.draw(r.l)||picto('friends'),h('b',{},r.n),h('span',{},`${r.c} of ${FULL} people, ${num(r.v)} points`),h('div',{},h('button',{class:'cta'+(asked?' quiet':''),disabled:!!busy||r.c>=FULL,onclick:press(()=>act(asked?'no':'ask',r.n))},r.c>=FULL?'Full':asked?'Asked':'Ask to join')))})):h('p',{class:'dim note'},rows?find.trim()?'No crew starts with that name.':'There are no crews yet. Make the first one!':'Looking…')),
        h('section',{},h('h3',{},'Make your own crew'),editor(),h('form',{class:'crewmake',onsubmit:e=>{e.preventDefault();Sound.tap();name.blur();const n=want.trim().replace(/\s+/g,' ');if(!/^[A-Za-z0-9]( ?[A-Za-z0-9]){2,15}$/.test(n)){say=words({code:'name'});return paint()}if(Save.coins<COST){say=words({code:'poor'});return paint()}act('make',n,logo,()=>{spend(COST);keep(1);want='';Sound.cash();cheer(`${n} is your crew!`)})}},h('div',{class:'plate-no'},h('i',{},'8'),name),h('button',{class:'cta',disabled:!!busy||Save.coins<COST},Save.coins<COST?[coin(),`${num(COST-Save.coins)} more to make one`]:['Make it for ',coin(),num(COST)]))));
    }
    const inside=c.mates.map(m=>m.n),free=Social.list.filter(f=>!inside.includes(f.n)),many=c.mates.length;
    return h('div',{class:'crewpage'},head(editing?'':c.l,c.n,[`${many} of ${FULL} people`,`${num(c.t)} points in total`,c.place?`number ${c.place} this week`:''].filter(Boolean).join(', ')),note,
      editing?[editor(),h('div',{class:'pair'},h('button',{class:'cta',disabled:!!busy,onclick:press(()=>{editing=false;act('logo','',logo)})},'Keep this logo'),h('button',{class:'cta quiet',onclick:press(()=>{editing=false;paint()})},'Undo'))]:null,
      goals(c),
      data.asks.length?h('section',{},h('h3',{},'They want to join'),h('ul',{class:'people'},data.asks.map(a=>h('li',{class:'ask'},picto('friends'),h('b',{},a.n),h('span',{},`Level ${a.l}`),h('div',{},h('button',{class:'cta',disabled:!!busy||many>=FULL,onclick:press(()=>act('in',a.n))},'Yes'),h('button',{class:'cta quiet',disabled:!!busy,onclick:press(()=>act('out',a.n))},'No')))))):null,
      h('section',{},h('h3',{},'The crew'),h('ul',{class:'people mates20'},c.mates.map(m=>h('li',{style:`--p:${m.on||m.me?'#45d06a':'#6c7680'}`},h('i'),h('b',{},m.n+(m.me?' (you)':'')),h('span',{},`${m.boss?'Boss, level':'Level'} ${m.l}${Star.text(m.s)}`),h('em',{class:'num'},num(m.p)),
        c.boss&&!m.me?sure=='out'+m.n?h('button',{class:'cta red',onclick:press(()=>act('out',m.n))},'Out?'):h('button',{class:'more','aria-label':`Take ${m.n} out of the crew`,onclick:press(()=>{sure='out'+m.n;paint();setTimeout(()=>{if(sure=='out'+m.n){sure='';redraw()}},4000)})},picto('cross')):null)))),
      many<FULL?h('section',{},h('h3',{},'Invite a friend'),free.length?h('ul',{class:'people'},free.map(f=>h('li',{class:f.on?'':'off',style:`--p:${f.on?'#45d06a':'#6c7680'}`},h('i'),h('b',{},f.n),h('span',{},`Level ${f.l}`),h('button',{class:'cta'+(invited.has(f.n)?' quiet':''),disabled:!!busy||invited.has(f.n),onclick:press(()=>act('invite',f.n,'',()=>invited.add(f.n)))},invited.has(f.n)?'Invited':'Invite')))):h('p',{class:'dim note'},Social.list.length?'All your friends are here.':'Only friends can be invited. Add them under Friends.')):null,
      h('section',{class:'pair crewfoot'},c.boss&&!editing?h('button',{class:'cta quiet',onclick:press(()=>{logo=c.l||Crest.random();editing=true;paint();$('sheet').querySelector('.body').scrollTop=0})},picto('paint'),'New logo'):null,ask('leave',many==1?'Really? The crew will be gone':'Really leave?','Leave the crew',()=>act('leave','','',()=>{invited.clear();editing=false;rows=null})))
    );
  }
  const invited=new Set;
  page.title='Crew';page.open=()=>{say='';last=0;load()};page.fresh=()=>Social.crewNews>0;Room.PAGES.crew=()=>page();Object.assign(Room.PAGES.crew,page);
  /* on the leaderboard */
  const board=l=>l.map(clean).map(r=>h('li',{class:(r.me?'me':'')+(r.p<4&&r.v?' top p'+r.p:'')},h('div',{class:'plate-no'},h('i',{},String(r.p)),Crest.draw(r.l),h('strong',{},r.n)),h('em',{},num(r.v),h('small',{},`${r.c} ${r.c==1?'person':'people'}`))));
  /* what other phones say about somebody's crew */
  const tag=o=>o&&typeof o=='object'&&Crest.ok(o.l)?{n:text(o.n,16),l:o.l}:null;
  return {board,tag,get data(){return data},test:{GOALS}};
})();
