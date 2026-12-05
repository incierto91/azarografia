// Service worker ligero de Azarografía. Caché versionada: cada actualización del sitio cambia VERSION y borra la anterior.
// Cascarón (HTML, CSS, JS, íconos) precargado; lo demás «stale-while-revalidate»; los .bin grandes van a la red primero
// y solo se guardan si ya se pidieron (no se precargan). Sin conexión: la página offline.html.
const VERSION="{{VERSION_SW}}";const BASE="/";            // desplegar.sh pone BASE=/ cuando el sitio va en la raíz
const C_CASCARON="azr-cascaron-"+VERSION, C_DATOS="azr-datos-"+VERSION;
const CASCARON=["","index.html","estilos.css","app.js","red3d.js","vivo.js","extra.js","textos.js","tarjeta.js","buscador.js","offline.html",
  "iconos/icon-192.png","iconos/favicon.svg"].map(x=>BASE+x);
self.addEventListener("install",e=>{e.waitUntil(caches.open(C_CASCARON).then(c=>c.addAll(CASCARON).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("azr-")&&!k.endsWith(VERSION)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function swr(req,cache){const c=await caches.open(cache);const hit=await c.match(req,{ignoreSearch:req.mode==="navigate"});
  const red=fetch(req).then(r=>{if(r&&r.ok&&r.type!=="opaque")c.put(req,r.clone());return r}).catch(()=>null);
  return hit||(await red)||(req.mode==="navigate"?(await c.match(BASE+"offline.html"))||(await caches.match(BASE+"offline.html")):Response.error())}
async function redPrimero(req){const c=await caches.open(C_DATOS);try{const r=await fetch(req);if(r.ok&&(await c.match(req)))c.put(req,r.clone());return r}
  catch(e){return (await c.match(req))||Response.error()}}
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(u.origin!==location.origin||u.pathname.startsWith("/api/"))return;              // API y terceros: directo a la red
  if(/\.bin$/.test(u.pathname)||/sitio\.json$/.test(u.pathname)){e.respondWith(redPrimero(r));return}
  if(r.mode==="navigate"){e.respondWith(fetch(r).then(x=>{caches.open(C_CASCARON).then(c=>c.put(r,x.clone()));return x}).catch(async()=>(await caches.match(r,{ignoreSearch:true}))||(new URL(r.url).pathname===BASE?await caches.match(BASE):null)||caches.match(BASE+"offline.html")));return}
  e.respondWith(swr(r,/\/datos\//.test(u.pathname)?C_DATOS:C_CASCARON))});
