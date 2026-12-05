// Servidor local (modo simulado): sirve sitio/ y monta el Worker en /api con un D1 simulado (node:sqlite).
// Uso: node cloudflare/worker/dev_server.mjs [puerto] [carpeta_sitio]
import http from "node:http";import fs from "node:fs";import path from "node:path";import {DatabaseSync} from "node:sqlite";import {fileURLToPath} from "node:url";
import worker from "./src/index.js";import {ficha} from "../functions/_lib/ficha.js";
const here=path.dirname(fileURLToPath(import.meta.url));
const PORT=+(process.argv[2]||8787),ROOT=path.resolve(process.argv[3]||path.join(here,"../../sitio"));
const DBFILE=process.env.EXT_DB||path.join(here,"local_mock.sqlite");
export function d1(file){const db=new DatabaseSync(file);db.exec(fs.readFileSync(path.join(here,"schema.sql"),"utf8"));
  return {prepare(sql){let args=[];const st={bind(...a){args=a;return st},async first(){return db.prepare(sql).get(...args)??null},async run(){db.prepare(sql).run(...args);return {success:true}},async all(){return {results:db.prepare(sql).all(...args)}}};return st}}}
const SALIDA=path.join(here,"salida_prueba");
// MODO PRUEBA local: el buzón se guarda también en buzon.json y los correos como archivos HTML de vista previa (nada se envía).
async function LOCAL_SINK(tipo,m){fs.mkdirSync(SALIDA,{recursive:true});
  if(tipo==="buzon"){const f=path.join(here,"buzon.json");const a=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,"utf8")):[];a.push(m);fs.writeFileSync(f,JSON.stringify(a,null,1))}
  else{const n=new Date().toISOString().replace(/[:.]/g,"-")+"_"+(m.tipo||"correo")+".html";fs.writeFileSync(path.join(SALIDA,n),"<!-- para: "+m.para+" | asunto: "+m.asunto+" -->\n"+m.html)}}
const env={LOCAL_SINK,ENVIO:"prueba",DB:d1(DBFILE),MOCK:"1",ORCID_BASE:"https://sandbox.orcid.org",SITE_ORIGIN:"http://localhost:"+PORT,REDIRECT_URI:"http://localhost:"+PORT+"/api/callback",AVISO_VERSION:"2026-12-05",ORCID_CLIENT_ID:"MOCK"};
const MIME={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2",".zip":"application/zip",".csv":"text/csv",".txt":"text/plain; charset=utf-8",".md":"text/markdown; charset=utf-8",".xml":"application/xml",".jpg":"image/jpeg",".bin":"application/octet-stream",".webmanifest":"application/manifest+json",".ico":"image/x-icon"};
http.createServer(async(req,res)=>{const url=new URL(req.url,"http://localhost:"+PORT);
  if(url.pathname.startsWith("/api/")){const body=["GET","HEAD"].includes(req.method)?undefined:await new Promise(r=>{let b="";req.on("data",c=>b+=c);req.on("end",()=>r(b))});
    const r=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,body}),env);const h={};r.headers.forEach((v,k)=>h[k]=v);res.writeHead(r.status,h);res.end(Buffer.from(await r.arrayBuffer()));return}
  let p=decodeURIComponent(url.pathname);if(p.endsWith("/"))p+="index.html";if((p.startsWith("/a/")||p.startsWith("/t/"))&&!fs.existsSync(path.join(ROOT,p))){const tipo=p[1],id=p.split("/")[2];
    const ASSETS={fetch:async u=>{const f=path.join(ROOT,new URL(u).pathname);return fs.existsSync(f)?new Response(fs.readFileSync(f)):new Response("",{status:404})}};
    const r=await ficha({ASSETS},new Request(url),tipo,id);if(r){res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(await r.text());return}
    if(tipo==="a"){res.writeHead(302,{location:"/#/a/"+id});res.end();return}}
  const f=path.join(ROOT,path.normalize(p).replace(/^(\.\.[\/\\])+/,""));
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end("no encontrado");return}
  let data=fs.readFileSync(f);if(p.endsWith(".html"))data=Buffer.from(data.toString().replace("<head>",'<head><script>window.EXT_API="/api"</script>'));
  res.writeHead(200,{"content-type":MIME[path.extname(f)]||"application/octet-stream"});res.end(data)}).listen(PORT,()=>console.log("modo simulado en http://localhost:"+PORT+"  (sitio: "+ROOT+", D1: "+DBFILE+")"));
