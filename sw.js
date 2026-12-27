/* Keeps a copy of the whole game on the phone so it opens without a connection.
   Change VERSION whenever any game file changes, or phones keep the old copy. */
const VERSION='8skies-40';
const FILES=['./','index.html','style.css','icons.js','title.js','cars.js','models.js','cars.bin','studio.js','progress.js','sound.js','gl.js','world.js','lite.js','roadmesh.js','sky.js','menus.js','relay.js','teams.js','net.js','tricks.js','traffic.js','homes.js','jobs.js','dash.js','air.js','props.js','land.js','ways.js','fun.js','props.bin','isle.bin','isle.webp','island.js','chase.js','account.js','friends.js','crews.js','swaps.js','lesson.js','bosses.js','goals.js','looks.js','holiday.js','feel.js','wild.js','ghosts.js','trucks.js','story.js','games.js','flag.js','app.js','race.js','manifest.webmanifest',
  'vendor/three.min.js','vendor/peerjs.min.js','vendor/fonts.css','vendor/overpass-latin-wght-normal.woff2','vendor/overpass-latin-ext-wght-normal.woff2','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(async ks=>{
  const old=ks.filter(k=>k.startsWith('8skies-')&&k!=VERSION);await Promise.all(old.map(k=>caches.delete(k)));await clients.claim();
  /* up to version 36 there was a login page, and while it was on screen no new version could take its place. Whoever still has it open gets the new game, once */
  if(old.some(k=>+k.slice(7)<38))for(const c of await clients.matchAll({type:'window'}))c.navigate?.(c.url).catch(()=>{});
})));
addEventListener('fetch',e=>{
  if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;
  e.respondWith(caches.open(VERSION).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)));
});
