// Pruebas del Worker en modo simulado: node cloudflare/worker/test/worker.test.mjs
import {DatabaseSync} from "node:sqlite";import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";import assert from "node:assert/strict";
import worker from "../src/index.js";
const here=path.dirname(fileURLToPath(import.meta.url));
const db=new DatabaseSync(":memory:");db.exec(fs.readFileSync(path.join(here,"../schema.sql"),"utf8"));
const DB={prepare(sql){let a=[];const s={bind(...x){a=x;return s},async first(){return db.prepare(sql).get(...a)??null},async run(){const r=db.prepare(sql).run(...a);return{meta:{changes:Number(r.changes)}}},async all(){return{results:db.prepare(sql).all(...a)}}};return s}};
const env={DB,MOCK:"1",SITE_ORIGIN:"http://localhost:8787",REDIRECT_URI:"http://localhost:8787/api/callback",AVISO_VERSION:"t",ORCID_BASE:"https://sandbox.orcid.org"};
const B="http://localhost:8787";let ok=0;const t=async(n,f)=>{await f();ok++;console.log("✓",n)};
const call=(p,o={})=>worker.fetch(new Request(B+p,o),env);
const O="0000-0002-1825-0097";let ck="";
await t("login redirige al ORCID simulado con state y scope /authenticate",async()=>{const r=await call("/api/login?orcid="+O+"&volver="+encodeURIComponent(B+"/#/orcid/"+O));assert.equal(r.status,302);const u=new URL(r.headers.get("location"));assert.equal(u.pathname,"/api/mock-orcid");assert.equal(u.searchParams.get("scope"),"/authenticate");globalThis.st=u.searchParams.get("state");assert.ok(st.length>20)});
await t("volver a otro dominio se ignora fuera de modo simulado",async()=>{const e2={...env,MOCK:"0",ORCID_CLIENT_ID:"x"};const r=await worker.fetch(new Request(B+"/api/login?volver=https://malo.com"),e2);const u=new URL(r.headers.get("location"));assert.equal(u.origin,"https://sandbox.orcid.org");const row=db.prepare("SELECT volver FROM estados WHERE state=?").get(u.searchParams.get("state"));assert.equal(row.volver,"http://localhost:8787")});
await t("mock-orcid no existe con MOCK=0",async()=>{const r=await worker.fetch(new Request(B+"/api/mock-orcid"),{...env,MOCK:"0"});assert.equal(r.status,404)});
await t("callback con state inválido falla",async()=>{const r=await call("/api/callback?code=mock:"+O+"&state=xx");assert.equal(r.status,400)});
await t("callback crea sesión (cookie HttpOnly) y regresa",async()=>{const r=await call("/api/callback?code=mock:"+O+"&state="+st);assert.equal(r.status,302);assert.ok(r.headers.get("location").includes("#/orcid/"));const c=r.headers.get("set-cookie");assert.match(c,/HttpOnly/);ck=c.split(";")[0]});
await t("state es de un solo uso",async()=>{const r=await call("/api/callback?code=mock:"+O+"&state="+st);assert.equal(r.status,400)});
await t("/yo sin cookie: sin sesión",async()=>{const j=await (await call("/api/yo")).json();assert.equal(j.sesion,false)});
await t("/yo con cookie: sesión con ORCID",async()=>{const j=await (await call("/api/yo",{headers:{cookie:ck}})).json();assert.equal(j.orcid,O)});
await t("PUT sin sesión → 401",async()=>{const r=await call("/api/perfil",{method:"PUT",body:"{}"});assert.equal(r.status,401)});
await t("PUT sin consentimiento → 400",async()=>{const r=await call("/api/perfil",{method:"PUT",headers:{cookie:ck},body:JSON.stringify({temas:"x"})});assert.equal(r.status,400)});
await t("PUT con correo inválido → 400",async()=>{const r=await call("/api/perfil",{method:"PUT",headers:{cookie:ck},body:JSON.stringify({correo:"no",consentimiento:true})});assert.equal(r.status,400)});
await t("PUT con web no http → 400",async()=>{const r=await call("/api/perfil",{method:"PUT",headers:{cookie:ck},body:JSON.stringify({web:"javascript:alert(1)",consentimiento:true})});assert.equal(r.status,400)});
await t("PUT válido guarda y limpia <>",async()=>{const r=await call("/api/perfil",{method:"PUT",headers:{cookie:ck},body:JSON.stringify({temas:"<b>pobreza</b>, migración",web:"https://ejemplo.org",correo:"a@b.mx",publicar_correo:false,abierto:true,consentimiento:true})});assert.equal(r.status,200);const row=db.prepare("SELECT * FROM perfiles").get();assert.equal(row.temas,"bpobreza/b, migración");assert.match(row.consentimiento,/aviso t/)});
await t("GET público oculta correo no autorizado y campos vacíos",async()=>{const j=await (await call("/api/perfil/"+O)).json();assert.equal(j.correo,undefined);assert.equal(j.abierto,true);assert.equal(j.web,"https://ejemplo.org")});
await t("publicar_correo=true lo muestra",async()=>{await call("/api/perfil",{method:"PUT",headers:{cookie:ck},body:JSON.stringify({correo:"a@b.mx",publicar_correo:true,consentimiento:true})});const j=await (await call("/api/perfil/"+O)).json();assert.equal(j.correo,"a@b.mx");assert.equal(j.web,undefined);assert.equal(j.abierto,undefined)});
await t("GET de ORCID sin datos → objeto vacío",async()=>{const j=await (await call("/api/perfil/0000-0001-5109-3700")).json();assert.deepEqual(j,{})});
await t("DELETE borra datos y sesión",async()=>{const r=await call("/api/perfil",{method:"DELETE",headers:{cookie:ck}});assert.equal(r.status,200);assert.equal(db.prepare("SELECT count(*) n FROM perfiles").get().n,0);const j=await (await call("/api/yo",{headers:{cookie:ck}})).json();assert.equal(j.sesion,false)});
await t("CORS solo para el origen del sitio (producción)",async()=>{const e2={...env,MOCK:"0"};const a=await worker.fetch(new Request(B+"/api/yo",{headers:{origin:"https://otro.com"}}),e2);assert.equal(a.headers.get("access-control-allow-origin"),null);const b=await worker.fetch(new Request(B+"/api/yo",{headers:{origin:"http://localhost:8787"}}),e2);assert.equal(b.headers.get("access-control-allow-origin"),"http://localhost:8787")});
console.log(ok+" pruebas OK");
await t("reporte: tipo inválido → 400",async()=>{const r=await call("/api/reporte",{method:"POST",body:JSON.stringify({tipo:"x",autores:["A5049177209"]})});assert.equal(r.status,400)});
await t("reporte: artículo ajeno exige W",async()=>{const r=await call("/api/reporte",{method:"POST",body:JSON.stringify({tipo:"articulo_ajeno",autores:["A5049177209"]})});assert.equal(r.status,400)});
await t("reporte válido se guarda, sin correo y con IP cifrada",async()=>{const r=await call("/api/reporte",{method:"POST",body:JSON.stringify({tipo:"articulo_ajeno",autores:["A5049177209","malo"],work:"W2062651839",detalle:"<x>no es mío"})});assert.equal(r.status,200);const row=db.prepare("SELECT * FROM reportes").get();assert.equal(row.autores,"A5049177209");assert.equal(row.detalle,"xno es mío");assert.equal(row.ip_hash.length,24)});
await t("límite de 20 reportes por día",async()=>{for(let i=0;i<19;i++)await call("/api/reporte",{method:"POST",body:JSON.stringify({tipo:"perfil_duplicado",autores:["A5049177209"]})});const r=await call("/api/reporte",{method:"POST",body:JSON.stringify({tipo:"perfil_duplicado",autores:["A5049177209"]})});assert.equal(r.status,429)});
await t("admin sin token → 401; con token lista",async()=>{assert.equal((await call("/api/admin/reportes")).status,401);const e2={...env,ADMIN_TOKEN:"tk"};const r=await worker.fetch(new Request(B+"/api/admin/reportes",{headers:{authorization:"Bearer tk"}}),e2);const j=await r.json();assert.equal(j.length,20)});
console.log(ok+" pruebas OK (total)");
// ---------- suscripciones y buzón ----------
const out=[];const env3={...env,LOCAL_SINK:async(t,m)=>out.push([t,m])};const call3=(p,o={})=>worker.fetch(new Request(B+p,o),env3);
const post=(p,b,h={})=>call3(p,{method:"POST",headers:{"content-type":"application/json",...h},body:JSON.stringify(b)});
const tokOf=(m,k)=>m.html.match(new RegExp(k+"\\?t=([0-9a-f.\\-a-z]+)"))[1];
await t("suscribir: correo inválido, sin consentimiento o sin Turnstile → 400",async()=>{assert.equal((await post("/api/suscribir",{correo:"x",consentimiento:true,turnstile:"ok"})).status,400);assert.equal((await post("/api/suscribir",{correo:"a@b.mx",turnstile:"ok"})).status,400);assert.equal((await post("/api/suscribir",{correo:"a@b.mx",consentimiento:true,turnstile:"falla"})).status,400)});
await t("suscribir a «citas» sin perfil reclamado → 401",async()=>{assert.equal((await post("/api/suscribir",{correo:"a@b.mx",listas:["citas"],consentimiento:true,turnstile:"ok"})).status,401)});
await t("suscribir a novedades: queda pendiente y el correo de confirmación se guarda (MODO PRUEBA)",async()=>{const r=await post("/api/suscribir",{correo:"Lector@Ejemplo.MX",listas:["novedades"],consentimiento:true,turnstile:"ok"});assert.equal(r.status,200);const row=db.prepare("SELECT * FROM suscripciones").get();assert.equal(row.estado,"pendiente");assert.equal(row.correo,"lector@ejemplo.mx");assert.equal(db.prepare("SELECT count(*) n FROM correos_salida").get().n,1);assert.equal(out.at(-1)[0],"correo");assert.match(out.at(-1)[1].headers["List-Unsubscribe-Post"],/One-Click/)});
await t("nunca envía de verdad sin ENVIO=cloudflare",async()=>{let llamado=false;const e4={...env3,EMAIL:{send:async()=>{llamado=true}},REMITENTE:"x@y.mx"};await worker.fetch(new Request(B+"/api/suscribir",{method:"POST",body:JSON.stringify({correo:"otro@ejemplo.mx",consentimiento:true,turnstile:"ok"})}),e4);assert.equal(llamado,false)});
await t("confirmar activa; el enlace es de un solo uso",async()=>{const m=out.filter(x=>x[0]==="correo"&&x[1].para==="lector@ejemplo.mx").at(-1)[1];const tk=tokOf(m,"confirmar");const r=await call3("/api/confirmar?t="+tk);assert.equal(r.status,200);assert.equal(db.prepare("SELECT estado FROM suscripciones WHERE correo='lector@ejemplo.mx'").get().estado,"activa");const r2=await (await call3("/api/confirmar?t="+tk)).text();assert.match(r2,/no es válido/)});
await t("con perfil reclamado puede elegir ambas listas y guardar a quién sigue",async()=>{const r0=await call3("/api/login?orcid="+O);const st2=new URL(r0.headers.get("location")).searchParams.get("state");const r1=await call3("/api/callback?code=mock:"+O+"&state="+st2);const ck2=r1.headers.get("set-cookie").split(";")[0];
  const r=await post("/api/suscribir",{correo:"lector@ejemplo.mx",listas:["novedades","citas"],sigue:["A5012948694","T10001","<x>"],consentimiento:true,turnstile:"ok"},{cookie:ck2});assert.equal(r.status,200);const m=out.filter(x=>x[0]==="correo").at(-1)[1];await call3("/api/confirmar?t="+tokOf(m,"confirmar"));const row=db.prepare("SELECT * FROM suscripciones WHERE correo='lector@ejemplo.mx'").get();assert.equal(row.listas,"novedades,citas");assert.equal(row.orcid,O);assert.deepEqual(JSON.parse(row.sigue),["A5012948694","T10001"])});
await t("baja de una lista y baja total en un clic (GET y POST)",async()=>{const row=db.prepare("SELECT token_baja FROM suscripciones WHERE correo='lector@ejemplo.mx'").get();await call3("/api/baja?t="+row.token_baja+"&lista=citas");assert.equal(db.prepare("SELECT listas FROM suscripciones WHERE correo='lector@ejemplo.mx'").get().listas,"novedades");const r=await call3("/api/baja?t="+row.token_baja,{method:"POST"});assert.equal(r.status,200);const f=db.prepare("SELECT * FROM suscripciones WHERE correo='lector@ejemplo.mx'").get();assert.equal(f.estado,"baja");assert.equal(f.orcid,null)});
await t("buzón: valida tipo, longitud, correo, aviso y Turnstile",async()=>{assert.equal((await post("/api/buzon",{tipo:"x",texto:"hola",consentimiento:true,turnstile:"ok"})).status,400);assert.equal((await post("/api/buzon",{tipo:"idea",texto:"a".repeat(1001),consentimiento:true,turnstile:"ok"})).status,400);assert.equal((await post("/api/buzon",{tipo:"idea",texto:"hola",correo:"malo",consentimiento:true,turnstile:"ok"})).status,400);assert.equal((await post("/api/buzon",{tipo:"idea",texto:"hola",turnstile:"ok"})).status,400);assert.equal((await post("/api/buzon",{tipo:"idea",texto:"hola",consentimiento:true,turnstile:"falla"})).status,400)});
await t("buzón: guarda escapado y pasa al archivo local",async()=>{const r=await post("/api/buzon",{tipo:"queja",texto:'<script>alert("x")</script> & más',consentimiento:true,turnstile:"ok"});assert.equal(r.status,200);const row=db.prepare("SELECT * FROM buzon").get();assert.equal(row.texto,"&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; más");assert.equal(out.at(-1)[0],"buzon")});
await t("buzón: límite de 5 por IP al día",async()=>{for(let i=0;i<4;i++)await post("/api/buzon",{tipo:"idea",texto:"idea "+i,consentimiento:true,turnstile:"ok"});assert.equal((await post("/api/buzon",{tipo:"idea",texto:"otra",consentimiento:true,turnstile:"ok"})).status,429)});
await t("visita: ?ref=x, t.co→x, directo, interno, bots y rutas sin id; sin IP ni cookies",async()=>{
  const UA0="Mozilla/5.0 (Macintosh) Safari/605.1.15";const v=(b,ua)=>call("/api/visita",{method:"POST",headers:{"user-agent":ua||UA0},body:JSON.stringify(b)});
  await v({ref:"X",host:"",ruta:"/"});await v({ref:"",host:"t.co",ruta:"/a/A123"});await v({ref:"",host:"www.x.com",ruta:"/t/W9"});await v({ref:"",host:"",ruta:"/metodos/"});await v({ref:"",host:"localhost",ruta:"/pulso/"});await v({ref:"",host:"",ruta:"/"},"Googlebot");
  const r=db.prepare("SELECT origen,ruta,n FROM visitas ORDER BY origen,ruta").all();const o=Object.fromEntries(r.map(x=>[x.origen+"/"+x.ruta,x.n]));
  assert.equal(o["x/inicio"],1);assert.equal(o["x/persona"],1);assert.equal(o["x/trabajo"],1);assert.equal(o["directo/metodos"],1);assert.equal(o["interno/pulso"],1);assert.equal(Object.keys(o).length,5,JSON.stringify(o));
  assert.deepEqual(Object.keys(db.prepare("SELECT * FROM visitas").get()),["dia","origen","ruta","n"]);
  const a=await call("/api/admin/visitas");assert.equal(a.status,401)});

// ---------- estadísticas agregadas (v1.3.2) ----------
await t("estadísticas: bots, visitas propias (cookie e IP) y visitantes distintos por día; sin IP guardada",async()=>{
  db.exec("DELETE FROM est_conteo;DELETE FROM est_visitantes;DELETE FROM visitas");
  const E={...env,SAL:"s",STATS_TOKEN:"stk",NC_SECRET:"secreto-nc",OWN_SALT:"os"};
  const mine="203.0.113.9";const {webcrypto}=await import("node:crypto");
  const hb=await webcrypto.subtle.digest("SHA-256",new TextEncoder().encode("os|"+mine));E.OWN_IPS_H=[...new Uint8Array(hb)].map(x=>x.toString(16).padStart(2,"0")).join("");
  const UA="Mozilla/5.0 (iPhone) Mobile Safari";
  const V=(b,h={},e=E)=>worker.fetch(new Request(B+"/api/visita",{method:"POST",headers:{"user-agent":UA,...h},body:JSON.stringify(b)}),e);
  await V({ref:"",host:"t.co",ruta:"/a/A1"},{"cf-connecting-ip":"198.51.100.1"});
  await V({ref:"",host:"",ruta:"/a/A1"},{"cf-connecting-ip":"198.51.100.1"});            // mismo visitante: vista, no visitante nuevo
  await V({ref:"",host:"google.com",ruta:"/"},{"cf-connecting-ip":"198.51.100.2","cf-ipcountry":"US"});
  await V({ref:"",host:"",ruta:"/"},{"cf-connecting-ip":mine});                          // IP del equipo
  await V({ref:"",host:"",ruta:"/"},{"cf-connecting-ip":"198.51.100.3",cookie:"nc=1"});  // cookie de no contar
  await V({ref:"",host:"",ruta:"/"},{"cf-connecting-ip":"198.51.100.4","user-agent":"Googlebot/2.1"});
  await V({ref:"",host:"",ruta:"/"},{"cf-connecting-ip":"198.51.100.5","user-agent":"python-requests/2.31"});
  const rc=async(d)=>Object.fromEntries(db.prepare("SELECT dim,clave,n FROM est_conteo WHERE dim=?").all(d).map(x=>[x.clave,x.n]));
  assert.deepEqual(await rc("excl"),{propia:2,bot:2});assert.deepEqual(await rc("vistas"),{"":3});assert.deepEqual(await rc("visitantes"),{"":2});
  assert.deepEqual(await rc("origen"),{x:1,directo:1,google:1});assert.deepEqual(await rc("pagina"),{"/a/A1":2,"/":1});assert.equal((await rc("pais"))["US"],1);
  assert.equal(db.prepare("SELECT count(*) n FROM est_visitantes").get().n,2);
  assert.ok(!JSON.stringify(db.prepare("SELECT * FROM est_visitantes").all()).includes("198.51"));assert.deepEqual(Object.keys(db.prepare("SELECT * FROM est_visitantes").get()),["dia","h"]);
  assert.equal(db.prepare("SELECT sum(n) n FROM visitas").get().n,3);
  assert.equal((await worker.fetch(new Request(B+"/api/admin/estadisticas"),E)).status,401);
  assert.equal((await worker.fetch(new Request(B+"/api/admin/estadisticas",{headers:{authorization:"Bearer mal"}}),E)).status,401);
  assert.equal((await worker.fetch(new Request(B+"/api/admin/estadisticas"),{...E,STATS_TOKEN:undefined})).status,401);
  const j=await (await worker.fetch(new Request(B+"/api/admin/estadisticas?dias=7",{headers:{authorization:"Bearer stk"}}),E)).json();
  assert.equal(j.dias.length,7);assert.equal(j.hoy_detalle.top_paginas[0].clave,"/a/A1");assert.equal(j.periodo.visitantes_dia,2);assert.equal(j.periodo.vistas,3);assert.deepEqual(j.dias.at(-1).excluidas,{bot:2,propia:2});
  assert.ok(!JSON.stringify(j).includes("198.51")&&!JSON.stringify(j).includes(mine));
  // ruta secreta de no contar
  assert.equal((await worker.fetch(new Request(B+"/api/nc/otro"),E)).status,404);assert.equal((await worker.fetch(new Request(B+"/api/nc/secreto-nc"),{...E,NC_SECRET:undefined})).status,404);
  const r=await worker.fetch(new Request(B+"/api/nc/secreto-nc"),E);assert.equal(r.status,200);assert.match(r.headers.get("set-cookie"),/^nc=1;.*Secure.*HttpOnly/)});
await t("estadísticas: en producción, sin idioma, centro de datos o Tor cuentan como bot",async()=>{
  db.exec("DELETE FROM est_conteo;DELETE FROM est_visitantes");const E={...env,MOCK:"0",SAL:"s"};
  const V=(h,cf)=>{const q=new Request(B+"/api/visita",{method:"POST",headers:{"user-agent":"Mozilla/5.0 Chrome/120","accept-language":"es-MX",...h},body:JSON.stringify({ref:"",host:"",ruta:"/"})});if(cf)Object.defineProperty(q,"cf",{value:cf});return worker.fetch(q,E)};
  await V({"accept-language":""});await V({},{asOrganization:"Amazon.com, Inc."});await V({"cf-ipcountry":"T1"});await V({},{verifiedBotCategory:"Search Engine Crawler"});await V({"sec-fetch-site":"cross-site"});
  await V({"cf-connecting-ip":"198.51.100.7"},{country:"MX",city:"Mérida",asOrganization:"Telmex"});
  const e=Object.fromEntries(db.prepare("SELECT clave,n FROM est_conteo WHERE dim='excl'").all().map(x=>[x.clave,x.n]));assert.deepEqual(e,{bot:5});
  assert.equal(db.prepare("SELECT clave FROM est_conteo WHERE dim='ciudad'").get().clave,"Mérida, MX")});
console.log(ok+" pruebas OK (con suscripciones, buzón y estadísticas)");
