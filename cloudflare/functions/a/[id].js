// Cloudflare Pages Function para /a/<id>/: si existe la página estática del perfil (generada por analisis/og.py) la sirve;
// si no, genera el resumen legible sin JS con JSON-LD (_lib/ficha.js; con JS salta al mapa); si la persona no está en los fragmentos,  una página con metaetiquetas (nombre de la persona y su imagen de ego-red en R2, o la general) y salta a /#/a/<id>.
import {ficha,no404} from "../_lib/ficha.js";
export async function onRequest({params,env,request}){const u=new URL(request.url);
  const st=await env.ASSETS.fetch(request);if(st.status===200)return st;
  const id=String(params.id||"").replace(/[^A-Za-z0-9]/g,"").slice(0,16);
  // sin página estática: resumen legible sin JS desde los fragmentos (estaticos.py); si no está, la página mínima de siempre
  {const r=await ficha(env,request,"a",id);if(r)return r}
  const base=u.origin+u.pathname.replace(/a\/[^/]*\/?$/,"");
  let nombre="";try{const ix=await (await env.ASSETS.fetch(new URL(base+"og/nombres.json"))).json();nombre=ix[id]||""}catch(e){}
  if(!nombre)return no404(env,request);   // identificador que no existe: 404 real (nada de «soft 404»)
  const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  let S={titulo:"",descripcion:"",sitio:"",locale:"es"};try{S=Object.assign(S,await (await env.ASSETS.fetch(new URL(base+"og/sitio.json"))).json())}catch(e){}  // textos del sitio desde config.json (los escribe og.py)
  const t=esc((nombre?nombre+" · ":"")+S.titulo),d=esc(S.descripcion);
  const im=x=>S.img_base&&nombre?`${S.img_base}og/${x?"x/":""}${id}.${S.img_ext||"jpg"}?v=${S.img_v||1}`:`${base}og/portada.jpg`;
  const html=`<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><title>${t}</title><meta name="description" content="${d}">
<meta property="og:type" content="profile"><meta property="og:site_name" content="${esc(S.sitio)}"><meta property="og:locale" content="${esc(S.locale)}"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:url" content="${base}a/${id}/">
<meta property="og:image" content="${esc(im(false))}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${t}"><meta name="twitter:description" content="${d}"><meta name="twitter:image" content="${esc(im(true))}">
<script>location.replace(${JSON.stringify(base+"#/a/"+id)})</script></head><body><a href="${base}#/a/${id}">Ver el perfil</a></body></html>`;
  return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=3600"}});
}
