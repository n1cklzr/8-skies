/* ACCOUNTS: a name and a password. They live in a small Supabase database that belongs to the owner of the game; supabase/accounts.sql
   is everything in it. The password is stored scrambled there and never kept by the game. Progress is saved online and on the phone.
   One device at a time: logging in somewhere logs out the device before it. Without the two values below there are no accounts
   and progress is kept on the phone alone. The key is meant to be public: all it can do is call the player_ functions. */
'use strict';
const CLOUD={url:'https://wiatrjiihouqcrlekacm.supabase.co',key:'sb_publishable_YlicsxrE25YEfEdaC_avWw_7ALRy33b'};
const Account=(()=>{
  /* GUEST build (for CrazyGames): no login page, play starts at once, progress is kept on the device. Add ?account=1 to the address to show the old login again, for testing or a future version with accounts. */
  const GUEST=new URLSearchParams(location.search).get('account')!='1';
  const active=!GUEST&&!!(CLOUD.url&&CLOUD.key)&&!(location.hostname=='localhost'&&new URLSearchParams(location.search).get('cloud')=='off');
  /* me: name, token, rev (which save is on this phone), dirty (something here is newer), got (gift coins already added here), mark (a save on its way) */
  let me=null,live=false,busy=false,turn=0,timer=0,lastPush=0,gate=null;
  try{me=JSON.parse(localStorage.getItem('skiesAccount')||'null');if(!me?.name||!me.token)me=null}catch{}
  /* logged in, but the progress on this phone is gone, broken or somebody else's: rev -1 brings the online copy back and keeps this one from being saved over it */
  if(me){let s=null;try{s=JSON.parse(localStorage.getItem('skiesSave3'))}catch{}if(s?.nick!==me.name){me.rev=-1;me.got=0;me.mark='';me.dirty=false}}
  const note=()=>{try{me?localStorage.setItem('skiesAccount',JSON.stringify(me)):localStorage.removeItem('skiesAccount')}catch{}};
  const fail=code=>Object.assign(new Error(code),{code}),fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
  /* one of the player_ functions; what it refuses comes back as an error with a short code */
  async function ask(what,o,keepalive=false){
    const c=new AbortController,t=setTimeout(()=>c.abort(),12000);let j;
    try{const r=await fetch(`${CLOUD.url}/rest/v1/rpc/player_${what}`,{method:'POST',keepalive,signal:c.signal,headers:{apikey:CLOUD.key,'content-type':'application/json'},body:JSON.stringify(o)});if(!r.ok)throw 0;j=await r.json()}catch{throw fail('offline')}finally{clearTimeout(t)}
    if(!j?.ok)throw fail(j?.error||'offline');return j;
  }
  const KICKED='You were logged out: opened on another device, or all accounts were reset. Then tap New player.';

  /* ---- what is kept ---- */
  /* puts what is saved online in place of what is on this phone. How the game looks and steers stays as it is on this phone */
  function adopt(r){
    const s=r.save&&typeof r.save=='object'?r.save:{};s.coins=+r.coins||0;s.set=Save.set;s.nick=me.name=r.name;s.pending=0;
    try{localStorage.setItem('skiesSave3',JSON.stringify(s));if(U.view=='room'&&Room.typed)sessionStorage.setItem('skiesRoom',Room.typed)}catch{throw fail('store')}
    me.rev=r.rev;me.got=0;me.mark='';me.dirty=false;note();saveOff=true;Title.pass();location.reload();
  }
  /* compares this phone with what is saved online */
  async function sync(){
    if(!active||!me||busy||saveOff)return;busy=true;
    try{
      const r=await ask('open',{p_token:me.token,p_rev:me.rev});
      if(r.rev!=me.rev){
        /* a save of ours arrived although its answer did not */
        if(me.mark&&r.mark==me.mark){me.rev=r.rev;me.got=0;me.mark='';note()}
        else{live=false;busy=false;if(U.view=='home'||U.view=='title'||U.view=='room'&&!Net.on||gate)adopt(r);return}
      }
      const more=r.gift-(me.got||0);if(more>0){me.got=r.gift;addCoins(more);keep(1);note();setTimeout(()=>cheer(`A gift: ${num(more)} coins!`),700)}
      Save.nick=me.name;live=true;
    }catch(e){if(e.code=='session'){busy=false;return out(KICKED)}}
    busy=false;if(live&&me.dirty)later();
  }
  async function push(){
    clearTimeout(timer);timer=0;if(!live||busy||!me?.dirty||saveOff)return;busy=true;lastPush=Date.now();const at=turn,c=Math.round(Save.coins),got=me.got||0,{pending,...s}=Save;me.mark||=fresh();note();
    try{
      const r=await ask('save',{p_token:me.token,p_rev:me.rev,p_mark:me.mark,p_coins:c,p_gift:got,p_save:JSON.stringify(s)},true);
      me.rev=r.rev;me.got=(me.got||0)-got;me.mark='';if(turn==at)me.dirty=false;note();if(r.coins<c){Save.coins-=c-r.coins;keep()}
    }catch(e){busy=false;if(e.code=='session')return out(KICKED);if(e.code=='stale'){live=false;return sync()}}
    busy=false;if(live&&me.dirty)later();
  }
  /* something that changes what is saved online and on this phone in the same moment: a car that goes to a friend. Everything else is
     saved first; apply then does here what the server just did there. When the answer gets lost, the copy that is online counts */
  async function move(what,o,apply){
    for(let i=0;i<24&&me&&live&&(busy||me.dirty);i++){if(!busy)await push();if(busy||me?.dirty)await new Promise(r=>setTimeout(r,250))}
    if(!me||!live||busy||me.dirty||saveOff)throw fail('offline');busy=true;
    try{const r=await ask(what,{p_token:me.token,p_rev:me.rev,...o});me.rev=r.rev;apply(r);note();busy=false;if(me.dirty)later();return r}
    catch(e){busy=false;if(e.code=='session')out(KICKED);else if(e.code=='stale'||e.code=='offline'){live=false;setTimeout(sync,1200)}throw e}
  }
  const later=()=>{if(!timer)timer=setTimeout(push,Math.max(2500,lastPush+12000-Date.now()))};
  function changed(){if(!active||!me)return;turn++;if(!me.dirty){me.dirty=true;note()}if(live)later()}

  /* ---- the way in ---- */
  const shut=()=>{gate?.remove();gate=null;Title.hush(false)};
  function open(...kids){shut();Title.hush(true);gate=h('div',{id:'gate',class:'tapok'},h('div',{class:'gatebox'},Title.on?null:wordmark('#fff'),...kids));document.body.append(gate)}
  function out(why){const n=me?.name;me=null;live=false;note();saveOff=true;try{if(why)sessionStorage.setItem('skiesName',n||'');localStorage.setItem('skiesSave3',JSON.stringify({set:Save.set}));why?sessionStorage.setItem('skiesWhy',why):0}catch{}location.reload()}
  const WORDS={taken:'That name is taken. Pick another one, or log in if it is yours.',wrong:'Wrong name or password.',name:'The name needs 3 to 14 letters or numbers, without spaces.',pass:'The password needs at least 6 characters.',wait:'Too many tries. Wait a few minutes.',store:'This browser does not let the game save anything. Leave private browsing and try again.',offline:'No internet, or the login service is not answering. Try again.'};
  const words=e=>WORDS[e.code]||'That did not work. Try again.';
  function login(isNew=true,why='',known=''){
    const name=h('input',{id:'who',name:'username',maxlength:14,autocomplete:'username',autocapitalize:'off',spellcheck:'false',placeholder:'Player name','aria-label':'Player name'}),pass=h('input',{id:'pass',name:'password',type:'password',maxlength:64,autocomplete:isNew?'new-password':'current-password',placeholder:'Password','aria-label':'Password'});
    const say=h('p',{class:'gatesay',role:'status'},why),eye=h('button',{type:'button',class:'eye',onclick:press(()=>{const s=pass.type=='password';pass.type=s?'text':'password';eye.textContent=s?'Hide':'Show'})},'Show'),go=h('button',{class:'cta',type:'submit'},isNew?'Start playing':'Log in');
    const tab=(v,t)=>h('button',{type:'button',class:v==isNew?'on':'','aria-pressed':String(v==isNew),onclick:press(()=>{if(v!=isNew){const n=name.value,p=pass.value;login(v);el('who').value=n;el('pass').value=p}})},t);
    const send=async e=>{
      e.preventDefault();const n=name.value.trim(),p=pass.value;if(!/^[A-Za-z0-9_]{3,14}$/.test(n)){say.textContent=WORDS.name;return}if(p.length<6){say.textContent=WORDS.pass;return}
      go.disabled=true;say.textContent=isNew?'Making your account…':'Logging in…';
      try{const r=await ask(isNew?'signup':'login',{p_name:n,p_pass:p});me={name:r.name,token:r.token};adopt(r)}
      catch(x){me=null;go.disabled=false;say.textContent=words(x)}
    };
    open(h('form',{onsubmit:send},h('div',{class:'seg'},tab(true,'New player'),tab(false,'Log in')),h('div',{class:'plate-no'},h('i',{},'8'),name),h('div',{class:'plate-no'},h('i',{},'#'),pass,eye),say,go,
      h('p',{class:'fine'},isNew?'Remember your password, and do not use one you use elsewhere.':'Your cars, coins and level come with you. Forgot your password? Ask the owner of the game.')));name.value=known;
  }

  /* ---- in the settings ---- */
  function settings(){
    if(!active||!me)return null;const say=h('p',{class:'dim note',role:'status'},live?'Your progress is saved online.':'No internet right now. Progress is kept on this phone and saved online later.');let form=null;
    const change=()=>{if(form)return;const a=h('input',{type:'password',autocomplete:'current-password',placeholder:'Old password','aria-label':'Old password'}),b=h('input',{type:'password',autocomplete:'new-password',maxlength:64,placeholder:'New password','aria-label':'New password'});
      form=h('form',{class:'newpass',onsubmit:async e=>{e.preventDefault();if(b.value.length<6){say.textContent='The new password needs at least 6 characters.';return}say.textContent='Changing…';
        try{await ask('password',{p_token:me.token,p_old:a.value,p_new:b.value});form.remove();form=null;say.textContent='Your password is changed.'}catch(x){if(x.code=='session')return out(KICKED);say.textContent=x.code=='wrong'?'That is not your old password.':words(x)}}},h('div',{class:'plate-no'},h('i',{},'#'),a),h('div',{class:'plate-no'},h('i',{},'#'),b),h('button',{class:'cta quiet'},'Change it'));say.after(form)};
    let sure=false;const bye=async e=>{const b=e.currentTarget;if(me.dirty||!live){await push();if((me.dirty||!live)&&!sure){sure=true;say.textContent='Your latest progress is not saved online yet. Tap Log out again to lose it.';return}}b.disabled=true;try{await ask('logout',{p_token:me.token})}catch{}out()};
    return h('section',{},h('h3',{},'Account: '+me.name),say,h('div',{class:'pair'},h('button',{class:'cta quiet',onclick:press(change)},'New password'),h('button',{class:'cta quiet',onclick:press(bye)},picto('exit'),'Log out')));
  }

  async function start(){
    if(!active)return Title.done('account');let why='',n='';try{why=sessionStorage.getItem('skiesWhy')||'';n=sessionStorage.getItem('skiesName')||'';sessionStorage.removeItem('skiesWhy');sessionStorage.removeItem('skiesName')}catch{}
    if(!me)return login(!why,why,n);
    Save.nick=me.name;if(!Title.on)open(h('p',{},`Opening ${me.name}'s garage…`));
    /* without a connection the game still opens, with what is on this phone */
    await Promise.race([sync(),new Promise(r=>setTimeout(r,5000))]);if(!saveOff&&me){shut();Title.done('account')}
    addEventListener('online',sync);setInterval(()=>{if(!document.hidden&&!(live&&me.dirty))sync()},45000);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)push();else sync()});addEventListener('pagehide',push);
  }
  /* a player_ function for somebody who is logged in, used by friends.js */
  const call=(what,o)=>me&&live?ask(what,{p_token:me.token,...o}).catch(e=>{if(e.code=='session')out(KICKED);throw e}):Promise.reject(fail('offline'));
  return {start,changed,settings,call,move,sync,get active(){return active},get name(){return active&&me?me.name:''},get live(){return live},push};
})();
