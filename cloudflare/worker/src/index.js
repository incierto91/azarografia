// Worker: reclamar perfil con ORCID (/authenticate) y guardar campos voluntarios en D1.
// Rutas bajo /api: login, callback, yo, perfil (GET público / PUT / DELETE), salir, mock-orcid (solo MOCK=1),
// suscribir / confirmar / baja (doble confirmación, baja en un clic), buzon (quejas e ideas). Correos: MODO PRUEBA salvo ENVIO="cloudflare".
const J=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json; charset=utf-8",...h}});
const rnd=()=>{const a=new Uint8Array(24);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,"0")).join("")};
const ORCID_RE=/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
const clean=(s,n)=>String(s==null?"":s).replace(/[<>]/g,"").trim().slice(0,n);
function cookie(req,name){const c=req.headers.get("cookie")||"";const m=c.match(new RegExp("(?:^|;\\s*)"+name+"=([^;]+)"));return m?m[1]:null}
function cors(env,req){const o=req.headers.get("origin");const allow=o&&(o===env.SITE_ORIGIN||env.MOCK==="1");return allow?{"access-control-allow-origin":o,"access-control-allow-credentials":"true","access-control-allow-methods":"GET,PUT,DELETE,POST,OPTIONS","access-control-allow-headers":"content-type","vary":"origin"}:{}}
function sameSite(env){return env.MOCK==="1"?"Lax":"None; Secure"}
async function session(env,req){const id=cookie(req,"ext_ses");if(!id)return null;const r=await env.DB.prepare("SELECT orcid,nombre,expira FROM sesiones WHERE id=?").bind(id).first();if(!r||r.expira<Date.now())return null;return {...r,id}}
function safeBack(env,u){try{const x=new URL(u);const o=new URL(env.SITE_ORIGIN);if(env.MOCK==="1"||x.origin===o.origin)return x.toString()}catch(e){}return env.SITE_ORIGIN}
const escH=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CORREO_RE=/^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']{2,}$/;
async function ipHash(env,req){const day=new Date().toISOString().slice(0,10);const ip=req.headers.get("cf-connecting-ip")||"local";
  const hb=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ip+"|"+day+"|"+(env.SAL||"sal")));return [day,[...new Uint8Array(hb)].slice(0,12).map(x=>x.toString(16).padStart(2,"0")).join("")]}
// Turnstile: en MOCK se aceptan las claves de prueba de Cloudflare (siempre pasa); en producción se verifica con TURNSTILE_SECRET.
async function turnstile(env,req,token){if(!token)return false;if(env.MOCK==="1")return token!=="falla";
  if(!env.TURNSTILE_SECRET)return false;const f=new FormData();f.append("secret",env.TURNSTILE_SECRET);f.append("response",token);const ip=req.headers.get("cf-connecting-ip");if(ip)f.append("remoteip",ip);
  const r=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:f});const j=await r.json().catch(()=>({}));return !!j.success}
// Envío: MODO PRUEBA por omisión (guarda en correos_salida y, en local, como archivo HTML). Solo envía si ENVIO="cloudflare" y existe el binding EMAIL.
async function enviar(env,m){const now=new Date().toISOString();
  if(env.ENVIO==="cloudflare"&&env.EMAIL&&env.REMITENTE){return env.EMAIL.send({from:env.REMITENTE,to:m.para,subject:m.asunto,html:m.html,text:m.texto,headers:m.headers||{}})}
  await env.DB.prepare("INSERT INTO correos_salida(para,asunto,html,tipo,creado) VALUES(?,?,?,?,?)").bind(m.para,m.asunto,m.html,m.tipo||"",now).run();
  if(env.LOCAL_SINK)await env.LOCAL_SINK("correo",m);return {prueba:true}}
function correoConfirmar(env,url,c,listas){const base=env.API_ORIGIN||new URL(url).origin;const u=base+"/api/confirmar?t="+c.token_confirmar,b=base+"/api/baja?t="+c.token_baja;
  const L=listas.map(x=>x==="citas"?"avisos mensuales de quién cita tus trabajos":"novedades de Azarografía (un boletín breve, como mucho semanal)").join(" y ");
  return {para:c.correo,tipo:"confirmar",asunto:"Confirma tu suscripción a Azarografía",
   html:'<!doctype html><meta charset="utf-8"><div style="font:16px/1.5 Georgia,serif;max-width:520px;margin:24px auto;color:#1c1d21"><p style="font:600 11px system-ui;letter-spacing:.12em;color:#b0302a">AZAROGRAFÍA</p><p>Alguien (esperamos que tú) pidió recibir '+escH(L)+' en este correo.</p><p><a href="'+u+'" style="display:inline-block;background:#1c1d21;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font:600 14px system-ui">Confirmar</a></p><p style="font:13px system-ui;color:#666">Si no fuiste tú, ignora este mensaje: sin confirmar no te escribiremos más. Aviso de privacidad: '+escH((env.SITE_ORIGIN||"")+"/metodos/#privacidad")+' · <a href="'+b+'">Darme de baja</a></p></div>',
   texto:"Confirma tu suscripción a Azarografía: "+u+"\nSi no fuiste tú, ignora este mensaje. Baja: "+b,headers:{"List-Unsubscribe":"<"+b+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"}}}
const pagina=(t,m)=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+escH(t)+'</title><body style="font:17px/1.5 Georgia,serif;max-width:480px;margin:70px auto;padding:0 18px;color:#1c1d21"><p style="font:600 11px system-ui;letter-spacing:.12em;color:#b0302a">AZAROGRAFÍA</p><h1 style="font-size:26px">'+escH(t)+'</h1><p>'+m+'</p></body>',{headers:{"content-type":"text/html; charset=utf-8"}});
const RUTAS=[[/^\/?$/,"inicio"],[/^\/metodos\/?/,"metodos"],[/^\/pulso\/?/,"pulso"],[/^\/a\//,"persona"],[/^\/t\//,"trabajo"]];
const origenDe=(env,ref,host)=>{ref=String(ref||"").toLowerCase().replace(/[^a-z0-9_.-]/g,"").slice(0,24);if(ref)return ref;
  host=String(host||"").toLowerCase().replace(/^www\./,"").replace(/[^a-z0-9.-]/g,"").slice(0,40);if(!host)return "directo";
  let mine="";try{mine=new URL(env.SITE_ORIGIN).hostname.replace(/^www\./,"")}catch(e){}
  if(host===mine)return "interno";if(host==="t.co"||host==="x.com"||host.endsWith(".x.com")||host==="twitter.com"||host.endsWith(".twitter.com"))return "x";
  if(/^google\./.test(host)||/\.google\./.test(host))return "google";if(/(^|\.)bing\.com$/.test(host))return "bing";if(/(^|\.)duckduckgo\.com$/.test(host))return "duckduckgo";return host};
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,"0")).join("");
const diaMx=()=>new Date(Date.now()-6*3600e3).toISOString().slice(0,10);   // día en hora de México
const igual=(a,b)=>{a=String(a);b=String(b);let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0};
async function sumar(env,dia,dim,clave,k){await env.DB.prepare("INSERT INTO est_conteo(dia,dim,clave,n) VALUES(?,?,?,?) ON CONFLICT(dia,dim,clave) DO UPDATE SET n=n+excluded.n").bind(dia,dim,String(clave).slice(0,80),k).run()}
const paginaDe=r=>{r=String(r||"/").split(/[?#]/)[0].replace(/index\.html$/,"").replace(/[^A-Za-z0-9\/_.-]/g,"").slice(0,60);return r||"/"};
const BOT_UA=/bot\b|bot[\/ _-]|crawl|spider|slurp|preview|headless|python-requests|python-urllib|aiohttp|curl\/|wget|httpclient|okhttp|go-http|java\/|libwww|node-fetch|undici|axios|scrapy|lighthouse|pagespeed|playwright|puppeteer|phantom|selenium|facebookexternalhit|uptime|pingdom|archive\.org|checker|validator|gptbot|claude|perplexity|bytespider|ahrefs|semrush|mj12|dataforseo/i;
const CENTRO_DATOS=/amazon|aws|google llc|google cloud|microsoft|azure|digitalocean|ovh|hetzner|alibaba|tencent|oracle|linode|akamai|vultr|choopa|m247|leaseweb|contabo|scaleway|cloudflare|datacamp|rackspace|ionos|hostinger|colocrossing|psychz|quadranet|zenlayer|ucloud|huawei cloud|netcup|hostroyale|packethub|latitude\.sh|fastly/i;
// Devuelve "propia", "bot" o "" (cuenta). La IP del equipo se compara por código (sal secreta + IP) y nunca se guarda.
async function esNuestro(env,req){
  if(cookie(req,"nc")==="1")return "propia";
  const ip=req.headers.get("cf-connecting-ip")||"";
  if(ip&&env.OWN_SALT&&env.OWN_IPS_H&&env.OWN_IPS_H.split(",").includes(await sha(env.OWN_SALT+"|"+ip)))return "propia";
  const ua=req.headers.get("user-agent")||"",cf=req.cf||{},bm=cf.botManagement||{};
  if(!ua||BOT_UA.test(ua))return "bot";
  if(cf.verifiedBotCategory||bm.verifiedBot===true||(typeof bm.score==="number"&&bm.score<30))return "bot";
  if(env.MOCK!=="1"){if(!req.headers.get("accept-language"))return "bot";const sf=req.headers.get("sec-fetch-site");if(sf&&sf!=="same-origin")return "bot";
    if(CENTRO_DATOS.test(String(cf.asOrganization||"")))return "bot";if(String(cf.country||req.headers.get("cf-ipcountry")||"")==="T1")return "bot"}
  return ""}
export default {async fetch(req,env){
  const url=new URL(req.url);const p=url.pathname.replace(/^\/api/,"");const H=cors(env,req);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:H});
  try{
  if(p==="/login"){const state=rnd();const volver=safeBack(env,url.searchParams.get("volver")||env.SITE_ORIGIN);
    await env.DB.prepare("INSERT INTO estados(state,volver,expira) VALUES(?,?,?)").bind(state,volver,Date.now()+600000).run();
    const auth=env.MOCK==="1"?new URL("/api/mock-orcid",url):new URL("/oauth/authorize",env.ORCID_BASE);
    auth.searchParams.set("client_id",env.ORCID_CLIENT_ID||"MOCK");auth.searchParams.set("response_type","code");auth.searchParams.set("scope","/authenticate");auth.searchParams.set("redirect_uri",env.REDIRECT_URI);auth.searchParams.set("state",state);
    const pre=url.searchParams.get("orcid");if(pre&&ORCID_RE.test(pre))auth.searchParams.set("orcid",pre);
    return Response.redirect(auth.toString(),302)}
  if(p==="/mock-orcid"){if(env.MOCK!=="1")return J({error:"no disponible"},404);
    const st=url.searchParams.get("state"),pre=url.searchParams.get("orcid")||"";
    return new Response('<!doctype html><meta charset="utf-8"><title>ORCID simulado</title><body style="font:16px system-ui;max-width:460px;margin:60px auto"><h2>ORCID (modo simulado)</h2><p>Esto simula el inicio de sesión en ORCID. En producción, ORCID te pide tu usuario y contraseña y solo comparte tu iD y tu nombre.</p><form action="'+env.REDIRECT_URI+'"><input type="hidden" name="state" value="'+st+'"><label>ORCID iD<br><input name="code" value="mock:'+pre+'" style="width:100%;padding:8px"></label><p><button style="padding:10px 16px">Autorizar</button></p></form></body>',{headers:{"content-type":"text/html; charset=utf-8"}})}
  if(p==="/callback"){const code=url.searchParams.get("code"),state=url.searchParams.get("state");
    const st=await env.DB.prepare("SELECT volver,expira FROM estados WHERE state=?").bind(state||"").first();
    if(!st||st.expira<Date.now())return J({error:"estado inválido o vencido"},400);
    await env.DB.prepare("DELETE FROM estados WHERE state=?").bind(state).run();
    let orcid,nombre;
    if(env.MOCK==="1"&&code&&code.startsWith("mock:")){orcid=code.slice(5);nombre="(simulado)"}
    else{const r=await fetch(env.ORCID_BASE+"/oauth/token",{method:"POST",headers:{"accept":"application/json","content-type":"application/x-www-form-urlencoded"},
        body:new URLSearchParams({client_id:env.ORCID_CLIENT_ID,client_secret:env.ORCID_CLIENT_SECRET,grant_type:"authorization_code",code,redirect_uri:env.REDIRECT_URI})});
      if(!r.ok)return J({error:"ORCID rechazó el código"},400);const t=await r.json();orcid=t.orcid;nombre=t.name||""}
    if(!ORCID_RE.test(orcid||""))return J({error:"ORCID inválido"},400);
    const id=rnd();await env.DB.prepare("INSERT INTO sesiones(id,orcid,nombre,expira) VALUES(?,?,?,?)").bind(id,orcid,nombre,Date.now()+3600000).run();
    return new Response(null,{status:302,headers:{"location":st.volver,"set-cookie":"ext_ses="+id+"; Path=/; HttpOnly; Max-Age=3600; SameSite="+sameSite(env)}})}
  if(p==="/yo"){const s=await session(env,req);if(!s)return J({sesion:false},200,H);
    const d=await env.DB.prepare("SELECT correo,publicar_correo,web,temas,abierto,actualizado FROM perfiles WHERE orcid=?").bind(s.orcid).first();
    return J({sesion:true,orcid:s.orcid,nombre:s.nombre,datos:d||null,aviso:env.AVISO_VERSION},200,H)}
  if(p==="/salir"&&req.method==="POST"){const s=await session(env,req);if(s)await env.DB.prepare("DELETE FROM sesiones WHERE id=?").bind(s.id).run();
    return J({ok:true},200,{...H,"set-cookie":"ext_ses=; Path=/; Max-Age=0; SameSite="+sameSite(env)})}
  if(p==="/reporte"&&req.method==="POST"){const b=await req.json().catch(()=>({}));
    const TIPOS=["falta_articulo","articulo_ajeno","perfil_duplicado","institucion_incorrecta"];
    if(!TIPOS.includes(b.tipo))return J({error:"tipo inválido"},400,H);
    const au=(Array.isArray(b.autores)?b.autores:[]).map(String).filter(x=>/^A\d{4,12}$/.test(x)).slice(0,20);
    if(!au.length)return J({error:"falta el perfil"},400,H);
    const work=/^W\d{4,12}$/.test(b.work||"")?b.work:null;
    if(b.tipo==="articulo_ajeno"&&!work)return J({error:"indica el artículo"},400,H);
    const ref=clean(b.referencia,300),det=clean(b.detalle,1000);
    const day=new Date().toISOString().slice(0,10);const ip=req.headers.get("cf-connecting-ip")||"local";
    const hb=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ip+"|"+day+"|"+(env.SAL||"sal")));const ih=[...new Uint8Array(hb)].slice(0,12).map(x=>x.toString(16).padStart(2,"0")).join("");
    const cnt=await env.DB.prepare("SELECT count(*) n FROM reportes WHERE ip_hash=? AND creado>=?").bind(ih,day).first();
    if(cnt&&cnt.n>=20)return J({error:"demasiados reportes hoy; intenta mañana"},429,H);
    const s=await session(env,req);
    await env.DB.prepare("INSERT INTO reportes(tipo,autores,work,referencia,detalle,orcid,ip_hash,creado) VALUES(?,?,?,?,?,?,?,?)").bind(b.tipo,au.join(","),work,ref||null,det||null,s?s.orcid:null,ih,new Date().toISOString()).run();
    const r=await env.DB.prepare("SELECT last_insert_rowid() id").first();
    return J({ok:true,id:r?r.id:null},200,H)}
  if(p==="/suscribir"&&req.method==="POST"){const b=await req.json().catch(()=>({}));
    const correo=String(b.correo||"").trim().toLowerCase().slice(0,200);if(!CORREO_RE.test(correo))return J({error:"correo inválido"},400,H);
    if(b.consentimiento!==true)return J({error:"falta el consentimiento"},400,H);
    let listas=(Array.isArray(b.listas)?b.listas:["novedades"]).filter(x=>x==="novedades"||x==="citas");listas=[...new Set(listas)];if(!listas.length)return J({error:"elige al menos una lista"},400,H);
    if(!(await turnstile(env,req,b.turnstile)))return J({error:"no pudimos verificar que no eres un robot"},400,H);
    let orcid=null;if(listas.includes("citas")){const s=await session(env,req);if(!s)return J({error:"los avisos de tus citas requieren reclamar tu perfil con ORCID"},401,H);orcid=s.orcid}
    const [day,ih]=await ipHash(env,req);const cnt=await env.DB.prepare("SELECT count(*) n FROM suscripciones WHERE ip_hash=? AND creado>=?").bind(ih,day).first();if(cnt&&cnt.n>=10)return J({error:"demasiados intentos hoy"},429,H);
    const sigue=Array.isArray(b.sigue)?JSON.stringify(b.sigue.map(String).filter(x=>/^(A\d{4,12}|T\d{1,8})$/.test(x)).slice(0,200)):null;
    const now=new Date().toISOString(),tc=rnd(),tb=rnd();const prev=await env.DB.prepare("SELECT id,estado,token_baja,listas FROM suscripciones WHERE correo=?").bind(correo).first();
    const cons="aviso "+env.AVISO_VERSION+" · "+now;
    if(prev&&prev.estado==="activa"){const L=[...new Set([...prev.listas.split(","),...listas])];
      await env.DB.prepare("UPDATE suscripciones SET orcid=COALESCE(?,orcid),sigue=COALESCE(?,sigue),token_confirmar=?,consentimiento=? WHERE id=?").bind(orcid,sigue,tc,cons,prev.id).run();
      await enviar(env,correoConfirmar(env,req.url,{correo,token_confirmar:tc+"."+L.join("-"),token_baja:prev.token_baja},L));return J({ok:true,pendiente:true},200,H)}
    if(prev)await env.DB.prepare("UPDATE suscripciones SET listas=?,orcid=?,sigue=?,estado='pendiente',token_confirmar=?,token_baja=?,consentimiento=?,ip_hash=?,creado=?,baja=NULL WHERE id=?").bind(listas.join(","),orcid,sigue,tc,tb,cons,ih,now,prev.id).run();
    else await env.DB.prepare("INSERT INTO suscripciones(correo,listas,orcid,sigue,token_confirmar,token_baja,consentimiento,ip_hash,creado) VALUES(?,?,?,?,?,?,?,?,?)").bind(correo,listas.join(","),orcid,sigue,tc,tb,cons,ih,now).run();
    await enviar(env,correoConfirmar(env,req.url,{correo,token_confirmar:tc,token_baja:tb},listas));
    return J({ok:true,pendiente:true},200,H)}
  if(p==="/confirmar"){const t=String(url.searchParams.get("t")||"");const [tok,extra]=t.split(".");if(!/^[0-9a-f]{48}$/.test(tok))return pagina("Enlace inválido","Este enlace no es válido o ya se usó.");
    const r=await env.DB.prepare("SELECT id,listas FROM suscripciones WHERE token_confirmar=?").bind(tok).first();if(!r)return pagina("Enlace inválido","Este enlace no es válido o ya se usó.");
    const L=extra?extra.split("-").filter(x=>x==="novedades"||x==="citas").join(","):r.listas;
    await env.DB.prepare("UPDATE suscripciones SET estado='activa',listas=?,token_confirmar=NULL,confirmado=? WHERE id=?").bind(L||r.listas,new Date().toISOString(),r.id).run();
    return pagina("Listo, quedó confirmado","Te escribiremos solo lo que elegiste. Cada correo trae un enlace para darte de baja en un clic.")}
  if(p==="/baja"){const t=String(url.searchParams.get("t")||"");if(!/^[0-9a-f]{48}$/.test(t))return pagina("Enlace inválido","Este enlace no es válido.");
    const lista=url.searchParams.get("lista");const r=await env.DB.prepare("SELECT id,listas FROM suscripciones WHERE token_baja=?").bind(t).first();
    if(!r)return req.method==="POST"?J({ok:true}):pagina("Ya no estás suscrito","No encontramos esta suscripción; no recibirás más correos.");
    const quedan=lista?r.listas.split(",").filter(x=>x!==lista):[];
    if(quedan.length)await env.DB.prepare("UPDATE suscripciones SET listas=? WHERE id=?").bind(quedan.join(","),r.id).run();
    else await env.DB.prepare("UPDATE suscripciones SET estado='baja',listas='',sigue=NULL,orcid=NULL,token_confirmar=NULL,baja=? WHERE id=?").bind(new Date().toISOString(),r.id).run();
    return req.method==="POST"?J({ok:true}):pagina("Listo, te diste de baja",quedan.length?"Ya no recibirás esa lista; sigues en: "+escH(quedan.join(", "))+".":"No recibirás más correos de Azarografía.")}
  if(p==="/buzon"&&req.method==="POST"){const b=await req.json().catch(()=>({}));const TB=["queja","idea","error_datos","otro"];
    if(!TB.includes(b.tipo))return J({error:"tipo inválido"},400,H);
    const texto=String(b.texto||"").trim();if(texto.length<3)return J({error:"escribe tu mensaje"},400,H);if(texto.length>1000)return J({error:"máximo 1,000 caracteres"},400,H);
    const correo=String(b.correo||"").trim().toLowerCase().slice(0,200);if(correo&&!CORREO_RE.test(correo))return J({error:"correo inválido"},400,H);
    if(b.consentimiento!==true)return J({error:"falta aceptar el aviso de privacidad"},400,H);
    if(!(await turnstile(env,req,b.turnstile)))return J({error:"no pudimos verificar que no eres un robot"},400,H);
    const [day,ih]=await ipHash(env,req);const cnt=await env.DB.prepare("SELECT count(*) n FROM buzon WHERE ip_hash=? AND creado>=?").bind(ih,day).first();if(cnt&&cnt.n>=5)return J({error:"demasiados mensajes hoy; intenta mañana"},429,H);
    const row={tipo:b.tipo,texto:escH(texto),correo:correo||null,pagina:escH(String(b.pagina||"").slice(0,200))||null,ip_hash:ih,creado:new Date().toISOString()};
    await env.DB.prepare("INSERT INTO buzon(tipo,texto,correo,pagina,ip_hash,creado) VALUES(?,?,?,?,?,?)").bind(row.tipo,row.texto,row.correo,row.pagina,row.ip_hash,row.creado).run();
    if(env.LOCAL_SINK)await env.LOCAL_SINK("buzon",row);
    return J({ok:true},200,H)}
  if(p==="/visita"&&req.method==="POST"){   // conteo anónimo: sin IP guardada ni identificadores; visitantes distintos por día con un código irreversible que cambia a diario
    const NO=new Response(null,{status:204,headers:H});
    let b={};try{b=JSON.parse((await req.text()).slice(0,600))}catch(e){return NO}
    const dia=diaMx();
    const ex=await esNuestro(env,req);   // «propia» (cookie de no contar o IP del equipo) o «bot» (agente, señales de Cloudflare, centro de datos)
    if(ex){await sumar(env,dia,"excl",ex,1);return NO}
    const ruta=(RUTAS.find(([re])=>re.test(String(b.ruta||"")))||[0,"otra"])[1],o=origenDe(env,b.ref,b.host);
    await env.DB.prepare("INSERT INTO visitas(dia,origen,ruta,n) VALUES(?,?,?,1) ON CONFLICT(dia,origen,ruta) DO UPDATE SET n=n+1").bind(dia,o,ruta).run();   // tabla de la v1.3.1, ahora sin bots ni visitas propias
    await sumar(env,dia,"vistas","",1);await sumar(env,dia,"origen",o,1);await sumar(env,dia,"pagina",paginaDe(b.ruta),1);
    const ip=req.headers.get("cf-connecting-ip")||"local",ua=req.headers.get("user-agent")||"";
    const h=(await sha((env.SAL||"sal")+"|"+dia+"|"+ip+"|"+ua)).slice(0,24);
    const r=await env.DB.prepare("INSERT INTO est_visitantes(dia,h) VALUES(?,?) ON CONFLICT(dia,h) DO NOTHING").bind(dia,h).run();
    if(r&&r.meta&&r.meta.changes>0){   // visitante nuevo hoy: se cuenta una vez y se suma su país y ciudad
      const cf=req.cf||{},pais=String(cf.country||req.headers.get("cf-ipcountry")||"??").toUpperCase().replace(/[^A-Z0-9?]/g,"").slice(0,2)||"??";
      const ciudad=clean(cf.city||"",40).replace(/[^\p{L}\p{N} .'-]/gu,"");
      await sumar(env,dia,"visitantes","",1);await sumar(env,dia,"pais",pais,1);if(ciudad)await sumar(env,dia,"ciudad",ciudad+", "+pais,1);
      await env.DB.prepare("DELETE FROM est_visitantes WHERE dia<?").bind(dia).run()}   // los códigos de días anteriores no se guardan
    return NO}
  if(p.startsWith("/nc/")){   // ruta secreta: pone en este navegador la cookie «no contar» (una vez por dispositivo)
    const sec=p.slice(4);if(!env.NC_SECRET||!igual(sec,env.NC_SECRET))return J({error:"no encontrado"},404);
    const off=url.searchParams.get("off")==="1";
    return new Response("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><title>Azarografía</title><body style='font:18px system-ui;margin:3em auto;max-width:28em'>"+(off?"Listo: este dispositivo vuelve a contar visitas.":"Listo: este dispositivo ya no cuenta en las estadísticas de Azarografía.")+"</body>",{status:200,headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-robots-tag":"noindex","set-cookie":"nc="+(off?"; Max-Age=0":"1; Max-Age=34560000")+"; Path=/; Secure; HttpOnly; SameSite=Lax"}})}
  if(p==="/admin/estadisticas"){   // solo agregados (sin IP, sin códigos); protegida con el secreto STATS_TOKEN
    if(!env.STATS_TOKEN||!igual(req.headers.get("authorization")||"","Bearer "+env.STATS_TOKEN))return J({error:"no autorizado"},401,{"cache-control":"no-store"});
    const n=Math.min(60,Math.max(1,parseInt(url.searchParams.get("dias")||"7",10)||7)),hoy=diaMx(),desde=new Date(Date.now()-6*3600e3-(n-1)*864e5).toISOString().slice(0,10);
    const rows=(await env.DB.prepare("SELECT dia,dim,clave,n FROM est_conteo WHERE dia>=? AND dia<=?").bind(desde,hoy).all()).results;
    const dias={};for(let i=n-1;i>=0;i--){const d=new Date(Date.now()-6*3600e3-i*864e5).toISOString().slice(0,10);dias[d]={dia:d,visitantes:0,vistas:0,excluidas:{bot:0,propia:0}}}
    const agg=(f)=>{const m={};for(const r of rows)if(f(r))m[r.clave]=(m[r.clave]||0)+r.n;return Object.entries(m).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,10).map(([clave,n])=>({clave,n}))};
    for(const r of rows){const d=dias[r.dia];if(!d)continue;if(r.dim==="visitantes")d.visitantes+=r.n;else if(r.dim==="vistas")d.vistas+=r.n;else if(r.dim==="excl")d.excluidas[r.clave]=(d.excluidas[r.clave]||0)+r.n}
    const det=(f)=>({top_paginas:agg(r=>r.dim==="pagina"&&f(r)),origenes:agg(r=>r.dim==="origen"&&f(r)),paises:agg(r=>r.dim==="pais"&&f(r)),ciudades:agg(r=>r.dim==="ciudad"&&f(r))});
    const lista=Object.values(dias),suma=k=>lista.reduce((a,d)=>a+d[k],0);
    return J({zona:"America/Mexico_City",hoy,dias:lista,hoy_detalle:det(r=>r.dia===hoy),periodo:{dias:n,visitantes_dia:suma("visitantes"),vistas:suma("vistas"),nota:"visitantes_dia suma los visitantes distintos de cada día; quien vuelve otro día cuenta otra vez",...det(()=>true)}},200,{"cache-control":"no-store"})}
  if(p==="/admin/visitas"){if(!env.ADMIN_TOKEN||req.headers.get("authorization")!=="Bearer "+env.ADMIN_TOKEN)return J({error:"no autorizado"},401);
    const d=url.searchParams.get("desde")||"0000-00-00",h=url.searchParams.get("hasta")||"9999-99-99";
    const r=await env.DB.prepare("SELECT dia,origen,ruta,n FROM visitas WHERE dia>=? AND dia<=? ORDER BY dia DESC,n DESC").bind(d,h).all();
    const por={};for(const x of r.results)por[x.origen]=(por[x.origen]||0)+x.n;return J({por_origen:por,filas:r.results})}
  if(p==="/admin/buzon"||p==="/admin/suscripciones"){if(!env.ADMIN_TOKEN||req.headers.get("authorization")!=="Bearer "+env.ADMIN_TOKEN)return J({error:"no autorizado"},401);
    if(p==="/admin/buzon")return J((await env.DB.prepare("SELECT id,tipo,texto,correo,pagina,creado,estado FROM buzon ORDER BY id").all()).results);
    return J((await env.DB.prepare("SELECT correo,listas,orcid,sigue,confirmado FROM suscripciones WHERE estado='activa' ORDER BY id").all()).results)}
  if(p==="/admin/reportes"){if(!env.ADMIN_TOKEN||req.headers.get("authorization")!=="Bearer "+env.ADMIN_TOKEN)return J({error:"no autorizado"},401);
    const r=await env.DB.prepare("SELECT id,tipo,autores,work,referencia,detalle,orcid,creado,estado FROM reportes WHERE estado=? ORDER BY id").bind(url.searchParams.get("estado")||"nuevo").all();
    return J(r.results)}
  const m=p.match(/^\/perfil(?:\/([0-9X-]{19}))?$/);
  if(m){
    if(req.method==="GET"&&m[1]){if(!ORCID_RE.test(m[1]))return J({error:"ORCID inválido"},400,H);
      const d=await env.DB.prepare("SELECT correo,publicar_correo,web,temas,abierto,actualizado FROM perfiles WHERE orcid=?").bind(m[1]).first();
      if(!d)return J({},200,{...H,"cache-control":"public, max-age=300"});
      const o={};if(d.web)o.web=d.web;if(d.temas)o.temas=d.temas;if(d.abierto)o.abierto=true;if(d.publicar_correo&&d.correo)o.correo=d.correo;o.actualizado=d.actualizado;
      return J(o,200,{...H,"cache-control":"public, max-age=300"})}
    const s=await session(env,req);if(!s)return J({error:"inicia sesión con ORCID"},401,H);
    if(req.method==="PUT"){const b=await req.json();
      if(b.consentimiento!==true)return J({error:"falta el consentimiento"},400,H);
      const correo=clean(b.correo,200),web=clean(b.web,300),temas=clean(b.temas,300);
      if(correo&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo))return J({error:"correo inválido"},400,H);
      if(web&&!/^https?:\/\/[^\s]+$/.test(web))return J({error:"la página debe empezar con http:// o https://"},400,H);
      const now=new Date().toISOString();
      await env.DB.prepare("INSERT INTO perfiles(orcid,nombre,correo,publicar_correo,web,temas,abierto,consentimiento,actualizado) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(orcid) DO UPDATE SET nombre=excluded.nombre,correo=excluded.correo,publicar_correo=excluded.publicar_correo,web=excluded.web,temas=excluded.temas,abierto=excluded.abierto,consentimiento=excluded.consentimiento,actualizado=excluded.actualizado")
        .bind(s.orcid,s.nombre||"",correo||null,b.publicar_correo?1:0,web||null,temas||null,b.abierto?1:0,"aviso "+env.AVISO_VERSION+" · "+now,now).run();
      return J({ok:true},200,H)}
    if(req.method==="DELETE"){await env.DB.prepare("DELETE FROM perfiles WHERE orcid=?").bind(s.orcid).run();await env.DB.prepare("DELETE FROM sesiones WHERE orcid=?").bind(s.orcid).run();
      return J({ok:true,borrado:true},200,{...H,"set-cookie":"ext_ses=; Path=/; Max-Age=0; SameSite="+sameSite(env)})}
  }
  return J({error:"ruta no encontrada"},404,H);
  }catch(e){return J({error:"error interno"},500,H)}
}};
