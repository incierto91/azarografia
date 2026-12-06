// Página ligera de persona o trabajo, generada al vuelo desde datos/fichas/*.json (64 fragmentos por tipo; crc32(id) % 64).
// Legible sin JS: resumen en texto, JSON-LD (Person / ScholarlyArticle) y canonical. Con JS, salta a la vista en el mapa.
const T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const corta=(t,n=200)=>t.length<=n?t:t.slice(0,n).replace(/\s+\S*$/,'').replace(/[\s,;:.«»"]+$/,'')+'…';
export function crc32(s){let c=0xFFFFFFFF;for(const b of new TextEncoder().encode(s))c=T[(c^b)&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
export async function ficha(env,request,tipo,id){
  const u=new URL(request.url);const base=u.origin+u.pathname.replace(new RegExp(tipo+"\\/[^/]*\\/?$"),"");
  const k=String(crc32(id)%64).padStart(2,"0");let F={},I={};
  try{F=await (await env.ASSETS.fetch(new URL(base+"datos/fichas/"+(tipo==="a"?"p_":"t_")+k+".json"))).json()}catch(e){}
  try{I=await (await env.ASSETS.fetch(new URL(base+"datos/fichas/indice.json"))).json()}catch(e){}
  const x=F[id];if(!x)return null;const canon=(I.url||base)+tipo+"/"+id+"/";
  let ld,titulo,h1,app,mas="";
  if(tipo==="a"){titulo=x.ti||(x.n+" · Azarografía");h1=x.n;app=base+"#/a/"+id;mas=(x.w&&x.w.length?"<h2>Trabajos más citados</h2><ul>"+x.w.map(([h,w,c])=>'<li><a href="'+base+"t/"+w+'/">'+esc(h)+"</a> ("+c+(+c===1?" cita)":" citas)")+"</li>").join("")+"</ul>":"");ld={"@type":"Person","@id":canon,"name":x.n,"url":canon,"sameAs":x.s,"affiliation":x.af.map(n=>({"@type":"Organization","name":n}))}}
  else{titulo=x.ti||(x.h.slice(0,90)+" · Azarografía");h1=x.h;app=x.a.length?base+"#/a/"+x.a[0][1]:base;
    ld={"@type":"ScholarlyArticle","@id":canon,"headline":x.h,"name":x.h,"datePublished":String(x.y),"url":canon,"sameAs":["https://openalex.org/"+id].concat(x.d?["https://doi.org/"+x.d]:[]),
      "author":x.a.map(([n,a])=>({"@type":"Person","name":n,"url":(I.url||base)+"a/"+a+"/"})),"interactionStatistic":{"@type":"InteractionCounter","interactionType":"https://schema.org/CiteAction","userInteractionCount":x.c}};
    if(x.d)ld.identifier="https://doi.org/"+x.d;if(x.j)ld.isPartOf={"@type":"Periodical","name":x.j};
    mas='<p>Autores: '+x.a.map(([n,a])=>'<a href="'+base+'a/'+a+'/">'+esc(n)+'</a>').join(", ")+'</p>'}
  const j=JSON.stringify({"@context":"https://schema.org","@graph":[ld,{"@type":"Organization","@id":(I.url||base)+"#org","name":"Azarografía","url":I.url||base},{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Azarografía","item":I.url||base},{"@type":"ListItem","position":2,"name":h1.slice(0,110),"item":canon}]}]}).replace(/</g,"\\u003c");
  const html=`<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title>
<meta name="description" content="${esc(corta(x.t))}"><link rel="canonical" href="${esc(canon)}"><link rel="alternate" hreflang="es-MX" href="${esc(canon)}">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(corta(x.t))}"><meta property="og:url" content="${esc(canon)}"><meta property="og:image" content="${(I.url||base)}og/portada.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:type" content="${tipo==="a"?"profile":"article"}"><meta property="og:locale" content="es_MX"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${(I.url||base)}og/portada.jpg">
<script type="application/ld+json">${j}</script>${x.ni?'<meta name="robots" content="noindex,follow">':""}<link rel="stylesheet" href="${base}estilos.css"></head>
<body><main class="col" id="resumen-texto" style="max-width:720px;margin:40px auto;padding:0 20px"><nav class="small" aria-label="Ruta"><a href="${base}">Azarografía</a> › ${esc(h1.slice(0,80))}</nav><h1>${esc(h1)}</h1><p>${esc(x.t)}</p>${mas}
<p><a class="vvbtn" href="${esc(app)}">Ver en el mapa 3D</a> · <a href="${base}metodos/#veredicto">Cómo se calcula el veredicto</a> · <a href="${base}metodos/">Métodos</a> · <a href="${base}pulso/">Pulso del mes</a> · <a href="${base}">Inicio</a></p><p class="small">${esc(I.tesis||"")}</p></main><script defer src="${base}visita.js"></script></body></html>`;
  return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=3600"}})}

export async function no404(env,request){const u=new URL(request.url);try{const r=await env.ASSETS.fetch(new URL("/404.html",u.origin));const h=await r.text();return new Response(h,{status:404,headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=300"}})}catch(e){return new Response("No encontrado",{status:404})}}
