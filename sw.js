/* Punkteblock Service Worker
   Beim Ausliefern einer neuen Version: VERSION hier und APP_VERSION in index.html gleich hochzählen. */
const VERSION = "2.6.1";
const CACHE = "punkteblock-" + VERSION;
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()).catch(()=>self.skipWaiting()));
});
self.addEventListener("activate", e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("punkteblock-") && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e=>{
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);
  if(url.origin !== location.origin) return;
  // Versionsprüfung und erzwungenes Neuladen nicht in den Cache legen
  if(url.searchParams.has("cachebust") || url.searchParams.has("v")) return;

  // Seite selbst: erst Netz, damit neue Versionen ankommen, sonst Cache
  if(req.mode === "navigate" || url.pathname.endsWith("index.html")){
    e.respondWith(
      fetch(req).then(res=>{
        const copy = res.clone();
        caches.open(CACHE).then(c=>c.put("./index.html", copy)).catch(()=>{});
        return res;
      }).catch(()=> caches.match("./index.html").then(r=> r || caches.match("./")))
    );
    return;
  }
  // Rest: erst Cache, im Hintergrund auffrischen
  e.respondWith(
    caches.match(req).then(hit=>{
      const net = fetch(req).then(res=>{
        const copy = res.clone();
        caches.open(CACHE).then(c=>c.put(req, copy)).catch(()=>{});
        return res;
      }).catch(()=>hit);
      return hit || net;
    })
  );
});
