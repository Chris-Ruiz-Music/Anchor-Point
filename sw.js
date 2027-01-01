// Anchor Point offline support. Newest copy when online, saved copy when not.
const CACHE="anchor-point-v34";
const FILES=["./","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("anchor-point-")&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  const req=e.request;if(req.method!=="GET")return;
  const url=new URL(req.url),mine=url.origin===location.origin;
  const root=new URL("./",location).pathname;
  if(req.mode==="navigate"&&mine&&(url.pathname===root||url.pathname===root+"index.html")){
    e.respondWith((async()=>{
      const c=await caches.open(CACHE),saved=await c.match("./");
      const fresh=fetch(req,{cache:"no-cache"}).then(async r=>{if(r.ok){await c.put("./",r.clone());return r}return saved||r});
      e.waitUntil(fresh.catch(()=>{}));
      if(!saved)return fresh;
      return Promise.race([fresh.catch(()=>saved),new Promise(res=>setTimeout(()=>res(saved),4000))]);
    })());
  }else if(mine||/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{if(r.ok||r.type==="opaque"){const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return r})));
  }
});
