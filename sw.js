// Serves the stored copy of the game first, so it opens fast and works offline. update.js decides when to replace that copy.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||r.cache==='reload'||r.cache==='no-store')return;
 const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!font)return;
 e.respondWith(caches.open('velvet-reels').then(async c=>{const hit=await c.match(r,{ignoreSearch:!font});if(hit)return hit;const n=await fetch(r);if(font&&n.ok)c.put(r,n.clone());return n}))});
