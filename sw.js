/* Punkteblock Service Worker
   Beim Ausliefern einer neuen Version: VERSION hier und APP_VERSION in index.html gleich hochzählen.
   Start immer aus dem Speicher, das Netz wird erst danach im Hintergrund gefragt. */
const VERSION = "2.10.0";
const CACHE = "punkteblock-" + VERSION;
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e=>{
  // reload: am Browser-Cache vorbei, sonst landet eine alte Seite im neuen Speicher.
  // Schlägt etwas fehl, bricht die Installation ab und der alte Stand bleibt benutzbar.
  e.waitUntil(caches.open(CACHE)
    .then(c=>c.addAll(CORE.map(u=>new Request(u, {cache:"reload"}))))
    .then(()=>self.skipWaiting()));
});
self.addEventListener("activate", e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("punkteblock-") && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

async function refresh(key, req){
  const res = await fetch(req, {cache:"no-cache"});
  if(res.ok) await (await caches.open(CACHE)).put(key, res.clone());
  return res;
}
async function cached(key){ return (await caches.open(CACHE)).match(key); }

self.addEventListener("fetch", e=>{
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);
  if(url.origin !== location.origin) return;
  // Versionsprüfung läuft immer direkt übers Netz
  if(url.searchParams.has("cachebust")) return;

  const page = req.mode === "navigate" || url.pathname.endsWith("index.html");
  const key = page ? "./index.html" : req;
  const net = refresh(key, page ? "./index.html" : req);
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(cached(key).then(hit=> hit || net));
});
