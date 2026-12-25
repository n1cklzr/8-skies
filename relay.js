/* THE LONG WAY ROUND: when two devices cannot reach each other directly (mobile data, strict routers, a PC behind a firewall),
   the same messages travel through a public message server that both can open like a website. Several are listened to, so one
   being down does not matter. What passes is scrambled with a key made from the room code. This speaks just enough MQTT 3.1.1. */
'use strict';
const Relay=(()=>{
  const local=location.hostname=='localhost'&&new URLSearchParams(location.search).get('relay');
  const SPOTS=local?local.split(',').map(p=>`ws://localhost:${p}/mqtt`):['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
  const enc=new TextEncoder,dec=new TextDecoder,B64=a=>btoa(String.fromCharCode(...a)).replace(/[^A-Za-z0-9]/g,''),any=n=>B64(crypto.getRandomValues(new Uint8Array(n)));
  async function secret(code){
    const k=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('8 skies room 1'),iterations:150000},k,512));
    return {base:'8skies/'+[...b.slice(0,20)].map(v=>v.toString(16).padStart(2,'0')).join(''),key:await crypto.subtle.importKey('raw',b.slice(32),'AES-GCM',false,['encrypt','decrypt'])};
  }
  const str=t=>{const b=enc.encode(t);return [b.length>>8,b.length&255,...b]};
  function packet(head,body){const l=[];let n=body.length;do{l.push(n%128|(n>127?128:0));n=n>>7}while(n);const o=new Uint8Array(1+l.length+body.length);o[0]=head;o.set(l,1);o.set(body,1+l.length);return o}
  /* one open line to one message server; it opens itself again for as long as it is wanted */
  function line(url,topic,sec,got,ready){
    let ws=null,up=false,dead=false,heard=0,again=0,wait=800,tail=new Uint8Array(0),inn=Promise.resolve(),out=Promise.resolve();
    function open(){
      if(dead)return;clearTimeout(again);up=false;tail=new Uint8Array(0);heard=performance.now();let w;try{w=ws=new WebSocket(url,'mqtt')}catch{return later()}w.binaryType='arraybuffer';
      w.onopen=()=>w.send(packet(0x10,[...str('MQTT'),4,2,0,45,...str('s'+any(12).slice(0,18))]));
      w.onmessage=e=>{if(w==ws){heard=performance.now();const a=new Uint8Array(e.data),b=new Uint8Array(tail.length+a.length);b.set(tail);b.set(a,tail.length);tail=b;read(w)}};
      w.onclose=w.onerror=()=>{if(w==ws){ws=null;up=false;later()}};
    }
    const later=()=>{if(dead)return;clearTimeout(again);again=setTimeout(open,wait);wait=Math.min(8000,wait*1.7)};
    function read(w){
      for(;;){
        let n=0,m=1,i=1,b;do{if(i>=tail.length||i>4)return;b=tail[i++];n+=(b&127)*m;m*=128}while(b&128);if(n>200000)return w.close();if(tail.length<i+n)return;
        const k=tail[0]>>4,p=tail.slice(i,i+n);tail=tail.slice(i+n);
        if(k==2){if(p[1])return w.close();w.send(packet(0x82,[0,1,...str(topic),0]))}
        else if(k==9){if(p[2]==128)return w.close();up=true;wait=800;ready?.(L)}
        else if(k==3){const s=2+(p[0]<<8|p[1]),d=p.slice(s);inn=inn.then(async()=>{const t=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},sec.key,d.slice(12));if(!dead)got(JSON.parse(dec.decode(t)),L)}).catch(()=>{})}
      }
    }
    const L={url,get up(){return up},get full(){return !ws||ws.bufferedAmount>6000},
      say(to,m){if(!up)return;const iv=crypto.getRandomValues(new Uint8Array(12));out=out.then(async()=>{const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},sec.key,enc.encode(JSON.stringify(m)))),h=str(to),b=new Uint8Array(h.length+12+c.length);b.set(h);b.set(iv,h.length);b.set(c,h.length+12);if(up)ws.send(packet(0x30,b))}).catch(()=>{})},
      check(max=14000){if(dead||!ws)return;if(performance.now()-heard>max){const w=ws;ws=null;up=false;try{w.close()}catch{}wait=800;open()}else if(up)try{ws.send(packet(0xc0,[]))}catch{}},
      stop(){if(dead)return;dead=true;clearInterval(beat);clearTimeout(again);const w=ws;out.then(()=>setTimeout(()=>{try{w?.close()}catch{}},150))}};
    const beat=setInterval(()=>L.check(),5000);open();return L;
  }
  /* looks like a PeerJS connection, so the rest of the game does not know the difference */
  function wire(post,shut){
    const on={};let last=null;
    const w={open:true,slow:true,on(k,f){(on[k]||=[]).push(f)},emit(k,v){for(const f of on[k]||[])f(v)},
      send(m){if(!w.open)return;if(m.t=='room'||m.t=='no')last=m;post(m)},repeat(){if(last)post(last)},
      close(){if(!w.open)return;w.open=false;shut?.();w.emit('close')}};
    return w;
  }
  const quick=m=>m.t=='p'||m.t=='w';
  /* the host: hears everybody who knows the code */
  function listen(code,welcome){
    let lines=[],off=false;const all=new Map();
    secret(code).then(sec=>{if(off)return;lines=SPOTS.map(u=>line(u,sec.base+'/h',sec,(e,L)=>{
      const g=e?.g,m=e?.m;if(typeof g!='string'||!/^[A-Za-z0-9]{8,24}$/.test(g)||!m||typeof m!='object')return;let o=all.get(g);
      if(!o||!o.w.open){if(m.t!='hi'){if(m.t!='bye')L.say(sec.base+'/'+g,{t:'lost'});return}if(all.size>30)return;/* until the guest has picked a server, answers go out on every one it knocked at */
        o={L,ls:new Set([L])};const me=o;o.w=wire(v=>{for(const l of me.set?[me.L]:me.ls)if(!(quick(v)&&l.full))l.say(sec.base+'/'+g,v)},()=>{if(all.get(g)==me)all.delete(g)});all.set(g,o);welcome(o.w);o.w.emit('data',m);return}
      if(m.t=='hi'){if(!o.set){o.ls.add(L);o.w.repeat()}}else{o.L=L;o.set=true;o.w.emit('data',m)}
    }))}).catch(()=>{});
    const back=()=>{if(!document.hidden)for(const l of lines)l.check(6000)};document.addEventListener('visibilitychange',back);
    return {stop(){off=true;document.removeEventListener('visibilitychange',back);for(const l of lines)l.stop()},get lines(){return lines}};
  }
  /* a guest: knocks at every message server and stays with the first that answers */
  function call(code,hi){
    const g=any(15).slice(0,16);let lines=[],mine=null,knock=0,sec=null;
    const back=()=>{if(!document.hidden)for(const l of lines)l.check(6000)};
    const w=wire(m=>{if(sec&&mine&&!(quick(m)&&mine.full))mine.say(sec.base+'/h',{g,m})},()=>{clearInterval(knock);document.removeEventListener('visibilitychange',back);for(const l of lines)l.stop()});
    const ask=l=>{if(!mine&&w.open)l.say(sec.base+'/h',{g,m:hi})};
    secret(code).then(s=>{if(!w.open)return;sec=s;document.addEventListener('visibilitychange',back);
      lines=SPOTS.map(u=>line(u,s.base+'/'+g,s,(m,L)=>{if(!w.open||!m||typeof m!='object')return;if(!mine){if(m.t!='room'&&m.t!='no')return;mine=L;clearInterval(knock);for(const l of lines)if(l!=L)l.stop();lines=[L];/* tells the host which one was picked */L.say(sec.base+'/h',{g,m:{t:'here'}})}if(L!=mine)return;if(m.t=='lost')w.close();else w.emit('data',m)},ask));
      knock=setInterval(()=>lines.forEach(ask),1500)}).catch(()=>w.close());
    w.reached=()=>lines.some(l=>l.up);w.via=()=>mine?.url;return w;
  }
  return {listen,call};
})();
