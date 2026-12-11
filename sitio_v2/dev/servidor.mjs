// Servidor local (solo para pruebas; /__cron dispara el refresco programado contra un KV simulado): ejecuta el MISMO worker/sitio.js con ASSETS leyendo ../public.
// Rutas heredadas del sitio vigente (/metodos/, /cambios/, /pulso/, /datos/*, /llms.txt, /api) se leen del sitio público (solo GET).
// Uso: OPENALEX_MAILTO=correo node dev/servidor.mjs [puerto]
import http from "node:http"; import fs from "node:fs/promises"; import path from "node:path"; import { fileURLToPath } from "node:url";
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml", ".ics": "text/calendar; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".gif": "image/gif" };
const memoria = new Map(); let llamadasOpenAlex = 0;
globalThis.caches = { default: { async match(req) { const v = memoria.get(req.url); return v ? new Response(v.body, { status: v.status, headers: v.headers }) : undefined; },
  async put(req, res) { memoria.set(req.url, { body: await res.text(), status: res.status, headers: Object.fromEntries(res.headers) }); } } };
const fetchReal = globalThis.fetch;
globalThis.fetch = (u, o) => { if (String(u).includes("api.openalex.org")) { llamadasOpenAlex++; console.log(`[openalex #${llamadasOpenAlex}]`, String(u).replace(/(api_key|mailto)=[^&]*/g, "$1=…")); } return fetchReal(u, o); };
const { default: worker } = await import("../worker/sitio.js");
const LEGADO = /^\/(metodos|cambios|pulso)(\/|$)|^\/datos\/(?!v2\/)|^\/llms\.txt$|^\/api(\/|$)/;
const ASSETS = { async fetch(req) {
  const u = new URL(req.url); let p = decodeURIComponent(u.pathname);
  if (LEGADO.test(p)) { const r = await fetchReal("https://azarografia.com" + p + u.search); return new Response(await r.arrayBuffer(), { status: r.status, headers: { "content-type": r.headers.get("content-type") || "text/html" } }); }
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(RAIZ, path.normalize(p)); if (!f.startsWith(RAIZ)) return new Response("no", { status: 403 });
  try { const b = await fs.readFile(f); return new Response(b, { headers: { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" } }); }
  catch { return new Response("No encontrado", { status: 404 }); } } };
const KV = new Map();
const DATOS = { async get(k) { return KV.get(k) ?? null; }, async put(k, v) { KV.set(k, v); } };
const env = { ASSETS, DATOS, OPENALEX_MAILTO: process.env.OPENALEX_MAILTO, OPENALEX_API_KEY: process.env.OPENALEX_API_KEY };
const puerto = Number(process.argv[2] || 8793);
http.createServer(async (req, res) => {
  if (req.url === "/__cron") { try { const o = await worker.scheduled({}, env, {}); res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(o)); } catch (e) { res.writeHead(500); res.end(String(e)); } return; }
  try { const r = await worker.fetch(new Request(`http://localhost:${puerto}${req.url}`, { method: req.method, headers: req.headers, redirect: "manual" }), env, { waitUntil: (p) => p });
    const h = Object.fromEntries(r.headers); h["content-length"] = undefined; delete h["content-length"]; delete h["content-encoding"];
    res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(e); res.writeHead(500); res.end("error"); }
}).listen(puerto, "127.0.0.1", () => console.log(`http://127.0.0.1:${puerto}/`));
