/* ACCOUNTS: a name and a password, kept by Firebase (Google). The game never stores the password. Progress is saved online and
   on the phone. One device at a time: opening an account somewhere takes it over there, and firebase/rules.json makes the database
   refuse saves from the old one. gifts/<name> in the database is how many coins the owner has given somebody in total.
   Without the two values below there are no accounts, and progress is kept on the phone alone. */
'use strict';
const CLOUD={key:'',db:''};
const Account=(()=>{
  const test=location.hostname=='localhost'&&new URLSearchParams(location.search).get('cloud'),[ta,td]=(test||'').split(',');
  const AUTH=test?`http://localhost:${ta}/identitytoolkit.googleapis.com/v1/accounts:`:'https://identitytoolkit.googleapis.com/v1/accounts:',TOKEN=test?`http://localhost:${ta}/securetoken.googleapis.com/v1/token`:'https://securetoken.googleapis.com/v1/token';
  const KEY=test?'demo':CLOUD.key,DB=test?`http://localhost:${td}`:CLOUD.db.replace(/\/+$/,''),NS=test?'&ns=demo-8skies-default-rtdb':'',active=!!(KEY&&DB),MAIL='@players.example.com';
  let me=null,tok='',tokEnd=0,live=false,busy=false,turn=0,sent=0,timer=0,lastPush=0,gate=null,taken=false,got=0,was='';
  try{me=JSON.parse(localStorage.getItem('skiesAccount')||'null');if(!me?.uid||!me.refresh)me=null}catch{}
  const note=()=>{try{me?localStorage.setItem('skiesAccount',JSON.stringify(me)):localStorage.removeItem('skiesAccount')}catch{}};
  const fail=(code,offline)=>Object.assign(new Error(code),{code,offline}),fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
  async function call(url,o={}){
    const c=new AbortController,t=setTimeout(()=>c.abort(),12000);let r,j;
    try{r=await fetch(url,{...o,signal:c.signal});j=await r.json()}catch{throw fail('offline',true)}finally{clearTimeout(t)}
    if(!r.ok){const m=String(j?.error?.message||j?.error||r.status).split(' ')[0];throw fail(m,r.status>=500||r.status==429)}return j;
  }
  const auth=(what,body)=>call(`${AUTH}${what}?key=${KEY}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({returnSecureToken:true,...body})});
  const holdToken=(id,sec)=>{tok=id;tokEnd=Date.now()+(+sec-120)*1000};
  async function token(){
    if(tok&&Date.now()<tokEnd)return tok;const r=await call(`${TOKEN}?key=${KEY}`,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:`grant_type=refresh_token&refresh_token=${encodeURIComponent(me.refresh)}`});
    holdToken(r.id_token,r.expires_in);if(r.refresh_token&&r.refresh_token!=me.refresh){me.refresh=r.refresh_token;note()}return tok;
  }
  const db=async(path,o)=>call(`${DB}/${path}.json?auth=${await token()}${NS}`,o);
  const gone=e=>['TOKEN_EXPIRED','USER_DISABLED','USER_NOT_FOUND','INVALID_REFRESH_TOKEN','INVALID_GRANT_TYPE'].includes(e.code),denied=e=>/denied|PERMISSION/i.test(e.code);

  /* ---- what is kept ---- */
  function record(ses){const {pending,...s}=Save;return {n:me.name,ses,was,at:{'.sv':'timestamp'},coins:Math.round(Save.coins),got,save:JSON.stringify(s)}}
  /* puts somebody's progress in place of what is on this phone. How the game looks and steers stays as it is on this phone */
  function adopt(rec,keepSet=true){
    let s={};try{s=JSON.parse(rec?.save||'{}')||{}}catch{}if(rec)s.coins=+rec.coins||0;if(keepSet)s.set=Save.set;s.nick=me.name;s.pending=0;
    saveOff=true;try{localStorage.setItem('skiesSave3',JSON.stringify(s));if(U.view=='room'&&Room.typed)sessionStorage.setItem('skiesRoom',Room.typed)}catch{}location.reload();
  }
  /* takes the account over on this device. True when the page is about to reload with other progress */
  async function claim(){
    const start=turn,[rec,gift]=await Promise.all([db('users/'+me.uid),db('gifts/'+me.name.toLowerCase()).catch(()=>null)]);
    const mine=rec&&rec.ses===me.ses;if(rec?.n)me.name=rec.n;
    was=rec?.ses||'';got=+rec?.got||0;const ses=fresh();let more=0;
    if(typeof gift=='number'&&gift>got){more=gift-got;got=gift}
    const put=body=>db('users/'+me.uid,{method:'PUT',body:JSON.stringify(body)});
    if(!mine){
      const next={...(rec||{save:'{}',coins:0}),n:me.name,ses,was,got,at:{'.sv':'timestamp'}};next.coins=(+next.coins||0)+more;await put(next);me.ses=ses;me.dirty=false;me.gift=more||0;note();adopt(next);return true;
    }
    if(more)addCoins(more);Save.nick=me.name;try{await put(record(ses))}catch(e){if(!denied(e))throw e;Save.coins=Math.min(Save.coins,(+rec.coins||0)+more);await put(record(ses))}
    me.ses=ses;sent=start;me.dirty=turn!=start;note();live=true;if(more||me.gift){thanks(more||me.gift);me.gift=0;note()}keep();return false;
  }
  const thanks=n=>setTimeout(()=>cheer(`A gift: ${num(n)} coins!`),700);
  async function push(){
    clearTimeout(timer);timer=0;if(!live||busy||taken||sent==turn)return;busy=true;const at=turn;lastPush=Date.now();
    try{await db('users/'+me.uid,{method:'PUT',keepalive:true,body:JSON.stringify(record(me.ses))});sent=at;if(turn==at){me.dirty=false;note()}}
    catch(e){if(denied(e))await check();else if(gone(e))out('Please log in again.')}
    busy=false;if(live&&sent!=turn)later();
  }
  const later=()=>{if(!timer)timer=setTimeout(push,Math.max(2500,lastPush+12000-Date.now()))};
  /* a save was refused, or a minute has passed: is the account still ours? */
  async function check(){
    try{const r=await db('users/'+me.uid);if(r&&r.ses!==me.ses)return elsewhere();if(!r){live=false;return adopt(null)}
      if(Save.coins>+r.coins+30000){Save.coins=+r.coins;store()}}catch(e){if(gone(e))out('Please log in again.')}
  }
  function changed(){if(!active||!me)return;turn++;if(!me.dirty){me.dirty=true;note()}if(live)later()}
  async function sync(){
    if(!active||!me||live||taken||busy)return;if(gate==null&&U.view!='home')return;busy=true;
    try{await claim()}catch(e){if(gone(e)){busy=false;return out('Please log in again.')}}busy=false;
  }

  /* ---- the way in ---- */
  const shut=()=>{gate?.remove();gate=null};
  function open(...kids){shut();gate=h('div',{id:'gate',class:'tapok'},h('div',{class:'gatebox'},h('img',{src:'icons/icon-192.png',alt:''}),...kids));document.body.append(gate)}
  function elsewhere(){
    if(taken)return;taken=true;live=false;if(mode=='play')pause();Net.on&&Net.leave();Island.leave();
    open(h('h1',{},'Open on another device'),h('p',{},`${me.name} is being used somewhere else. An account works on one device at a time.`),h('button',{class:'cta',onclick:press(async e=>{e.target.disabled=true;me.ses='';note();try{await claim()}catch(x){e.target.disabled=false;e.target.textContent=x.offline?'No internet. Try again':'Try again'}})},'Use it here'),h('button',{class:'cta quiet',onclick:press(()=>out())},'Log out'));
  }
  function out(why){me=null;live=false;note();saveOff=true;try{localStorage.setItem('skiesSave3',JSON.stringify({set:Save.set}));why?sessionStorage.setItem('skiesWhy',why):0}catch{}location.reload()}
  const WORDS={EMAIL_EXISTS:'That name is taken. Pick another one, or log in if it is yours.',INVALID_LOGIN_CREDENTIALS:'Wrong name or password.',EMAIL_NOT_FOUND:'Wrong name or password.',INVALID_PASSWORD:'Wrong name or password.',USER_DISABLED:'This account is closed.',WEAK_PASSWORD:'Use at least 6 characters for the password.',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a few minutes.',offline:'No internet, or the login service is not answering. Try again.'};
  const words=e=>WORDS[e.code]||`That did not work (${e.code}). Try again.`;
  function login(isNew=true,why=''){
    const name=h('input',{id:'who',name:'username',maxlength:14,autocomplete:'username',autocapitalize:'off',spellcheck:'false',placeholder:'Player name','aria-label':'Player name'}),pass=h('input',{id:'pass',name:'password',type:'password',maxlength:64,autocomplete:isNew?'new-password':'current-password',placeholder:'Password','aria-label':'Password'});
    const say=h('p',{class:'gatesay',role:'status'},why),eye=h('button',{type:'button',class:'eye',onclick:press(()=>{const s=pass.type=='password';pass.type=s?'text':'password';eye.textContent=s?'Hide':'Show'})},'Show'),go=h('button',{class:'cta',type:'submit'},isNew?'Start playing':'Log in');
    const tab=(v,t)=>h('button',{type:'button',class:v==isNew?'on':'','aria-pressed':String(v==isNew),onclick:press(()=>{if(v!=isNew){const n=name.value,p=pass.value;login(v);el('who').value=n;el('pass').value=p}})},t);
    const send=async e=>{
      e.preventDefault();const n=name.value.trim(),p=pass.value;if(!/^[A-Za-z0-9_]{3,14}$/.test(n)){say.textContent='The name needs 3 to 14 letters or numbers, without spaces.';return}if(p.length<6){say.textContent='The password needs at least 6 characters.';return}
      go.disabled=true;say.textContent=isNew?'Making your account…':'Logging in…';
      try{const r=await auth(isNew?'signUp':'signInWithPassword',{email:n.toLowerCase()+MAIL,password:p});me={uid:r.localId,name:n,refresh:r.refreshToken,ses:'',dirty:false};holdToken(r.idToken,r.expiresIn);note();
        try{await claim()}catch(x){if(!x.offline)throw x;adopt(null)}}
      catch(x){me=null;note();go.disabled=false;say.textContent=words(x)}
    };
    open(h('h1',{},'8 Skies'),h('form',{onsubmit:send},h('div',{class:'seg'},tab(true,'New player'),tab(false,'Log in')),h('div',{class:'plate-no'},h('i',{},'8'),name),h('div',{class:'plate-no'},h('i',{},'#'),pass,eye),say,go,
      h('p',{class:'fine'},isNew?'Remember your password: it cannot be reset. Do not use one you use elsewhere.':'Your cars, coins and level come with you.')));
  }

  /* ---- in the settings ---- */
  function settings(){
    if(!active||!me)return null;const say=h('p',{class:'dim note',role:'status'},live?'Your progress is saved online.':'No internet right now. Progress is kept on this phone and saved online later.');let form=null;
    const change=()=>{if(form)return;const a=h('input',{type:'password',autocomplete:'current-password',placeholder:'Old password','aria-label':'Old password'}),b=h('input',{type:'password',autocomplete:'new-password',maxlength:64,placeholder:'New password','aria-label':'New password'});
      form=h('form',{class:'newpass',onsubmit:async e=>{e.preventDefault();if(b.value.length<6){say.textContent='The new password needs at least 6 characters.';return}say.textContent='Changing…';
        try{const r=await auth('signInWithPassword',{email:me.name.toLowerCase()+MAIL,password:a.value}),n=await auth('update',{idToken:r.idToken,password:b.value});me.refresh=n.refreshToken||r.refreshToken;holdToken(n.idToken||r.idToken,n.expiresIn||r.expiresIn);note();form.remove();form=null;say.textContent='Your password is changed.'}catch(x){say.textContent=words(x)}}},h('div',{class:'plate-no'},h('i',{},'#'),a),h('div',{class:'plate-no'},h('i',{},'#'),b),h('button',{class:'cta quiet'},'Change it'));say.after(form)};
    let sure=false;const bye=async e=>{const b=e.currentTarget;if(turn!=sent||!live){await push();if((turn!=sent||!live)&&!sure){sure=true;say.textContent='Your latest progress is not saved online yet. Tap Log out again to lose it.';return}}b.disabled=true;out()};
    return h('section',{},h('h3',{},'Account: '+me.name),say,h('div',{class:'pair'},h('button',{class:'cta quiet',onclick:press(change)},'New password'),h('button',{class:'cta quiet',onclick:press(bye)},picto('exit'),'Log out')));
  }

  async function start(){
    if(!active)return;let why='';try{why=sessionStorage.getItem('skiesWhy')||'';sessionStorage.removeItem('skiesWhy')}catch{}
    if(!me)return login(!why,why);
    Save.nick=me.name;open(h('h1',{},'8 Skies'),h('p',{},`Opening ${me.name}'s garage…`));
    /* without a connection the game still opens, with what is on this phone */
    let reload=false;const wait=sync();await Promise.race([wait,new Promise(r=>setTimeout(r,5000))]);if(!saveOff&&!taken&&me)shut();
    addEventListener('online',sync);setInterval(()=>{if(document.hidden)return;if(live)sent==turn&&!busy&&check();else sync()},45000);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)push();else if(!live)sync()});addEventListener('pagehide',push);
  }
  return {start,changed,settings,get active(){return active},get name(){return active&&me?me.name:''},get live(){return live},push};
})();
