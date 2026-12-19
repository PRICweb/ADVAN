const VERSION='advan-perf-v1',STATIC=VERSION+'-static',IMAGES=VERSION+'-images';
const shell=['./','./index.html','./style.css','./firebase-bridge.js','./storefront-core.js','./catalog-filters.js','./recommendations.js','./performance.js','./storefront-ui.js','./app.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(STATIC).then(cache=>cache.addAll(shell))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('advan-')&&!k.startsWith(VERSION)).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);if(request.method!=='GET')return;
 const image=request.destination==='image'&&(url.origin===location.origin||url.hostname==='firebasestorage.googleapis.com');
 if(image){event.respondWith(caches.open(IMAGES).then(async cache=>{const hit=await cache.match(request);if(hit)return hit;const response=await fetch(request);if(response.ok){await cache.put(request,response.clone());const keys=await cache.keys();for(const key of keys.slice(0,Math.max(0,keys.length-120)))await cache.delete(key);}return response;}));return;}
 // Authentication, database responses and customer forms never enter SW caches.
 if(url.origin!==location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname)||url.pathname.includes('/api/'))return;
 if(request.mode==='navigate'||/\.(js|css|json)$/.test(url.pathname))event.respondWith((async()=>{const cache=await caches.open(STATIC);try{const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response;}catch(error){const hit=await cache.match(request)||(request.mode==='navigate'?await cache.match('./index.html'):null);if(hit)return hit;throw error;}})());
});
