/* Keeps a copy of the whole game on the phone so it opens without a connection.
   Change VERSION whenever any game file changes, or phones keep the old copy. */
const VERSION='8skies-18';
const FILES=['./','index.html','manifest.webmanifest','vendor/fonts.css','vendor/overpass-latin-wght-normal.woff2','icons/icon-192.png'];
addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('8skies-')&&k!=VERSION).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{
  if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;
  e.respondWith(caches.open(VERSION).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)));
});
