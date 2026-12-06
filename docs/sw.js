const CACHE='counterweight-shell-v1.25.0';
const scope=new URL(self.registration.scope);
const root=new URL('./',scope);
const shell=['./','./index.html','./style.css','./app.mjs','./data.mjs','./positions.mjs','./updates.mjs','./storage.mjs','./planner.mjs','./strategies.mjs','./move-library.mjs','./position-catalog.mjs','./height.mjs','./counters.mjs','./success-transitions.mjs','./submissions.mjs','./submission-videos.mjs','./build-counters.mjs','./appearance.mjs','./russian-tie.mjs','./recap.mjs','./leg-flows.mjs','./recap-art.webp','./position-recommendations.mjs','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./maskable-512.png'];
const assets=new Set(shell.map(file=>new URL(file,scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(async cache=>{await cache.addAll(shell.map(url=>new Request(new URL(url,scope),{cache:'reload'})));})));
self.addEventListener('message',event=>{
 if(event.data?.type==='COUNTERWEIGHT_ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('counterweight-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const {request}=event;
 const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   return (await cache.match(root.href))??fetch(request);
  })());return;
 }
 url.search='';url.hash='';
 if(!assets.has(url.href))return;
 event.respondWith((async()=> (await (await caches.open(CACHE)).match(url.href))??fetch(request))());
});
