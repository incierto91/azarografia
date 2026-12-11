// Despliegue por API REST de Cloudflare (sin wrangler). No imprime secretos.
// Uso: node despliegue/desplegar.mjs subir | ruta | quitar-ruta
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import os from "node:os"; import { fileURLToPath } from "node:url";
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const A = "280c1842b6b083371462e84c76de5a82", Z = "a10f12d56f8ad424b02f1e5602e47999", NOMBRE = "azarografia-v2", CF = "https://api.cloudflare.com/client/v4";
const TOKEN = process.env.CLOUDFLARE_API_TOKEN_AZAR; if (!TOKEN) throw new Error("falta CLOUDFLARE_API_TOKEN_AZAR");
const H = { Authorization: `Bearer ${TOKEN}` };
async function cf(m, u, body, extra = {}) {
  const r = await fetch(CF + u, { method: m, headers: { ...H, ...(body && !(body instanceof FormData) ? { "content-type": "application/json" } : {}), ...extra }, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!j.success) { console.error(m, u, r.status, JSON.stringify(j.errors || j).slice(0, 500)); throw new Error("fallo API"); } return j.result;
}
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml", ".ics": "text/calendar; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".gif": "image/gif", ".xml": "application/xml; charset=utf-8", ".webmanifest": "application/manifest+json" };
function archivos(dir, base = "") { return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? archivos(path.join(dir, e.name), base + "/" + e.name) : [base + "/" + e.name]); }
// El token disponible no tiene permiso de KV: se usa una base D1 propia y nueva (no toca «azarografia» ni «zapa83»).
async function d1() {
  const t = "azarografia-v2-datos"; const l = await cf("GET", `/accounts/${A}/d1/database?name=${t}`);
  let id = (l.find((x) => x.name === t) || {}).uuid;
  if (!id) id = (await cf("POST", `/accounts/${A}/d1/database`, { name: t })).uuid;
  await cf("POST", `/accounts/${A}/d1/database/${id}/query`, { sql: "CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)" });
  return id;
}
async function subir() {
  const pub = path.join(RAIZ, "public"); const lista = archivos(pub); const manifest = {}; const porHash = {};
  for (const f of lista) { const b = fs.readFileSync(path.join(pub, f)); const h = crypto.createHash("sha256").update(b.toString("base64") + path.extname(f).slice(1) + "|" + (TIPOS[path.extname(f)] || "")).digest("hex").slice(0, 32); manifest[f] = { hash: h, size: b.length }; porHash[h] = f; }
  console.log("archivos:", lista.length);
  const s = await cf("POST", `/accounts/${A}/workers/scripts/${NOMBRE}/assets-upload-session`, { manifest });
  let jwt = s.jwt;
  for (const [i, cubo] of (s.buckets || []).entries()) {
    const fd = new FormData();
    for (const h of cubo) { const f = porHash[h]; fd.append(h, new Blob([fs.readFileSync(path.join(pub, f)).toString("base64")], { type: TIPOS[path.extname(f)] || "application/octet-stream" }), h); }
    const r = await fetch(`${CF}/accounts/${A}/workers/assets/upload?base64=true`, { method: "POST", headers: { Authorization: `Bearer ${s.jwt}` }, body: fd });
    const j = await r.json(); if (!j.success) { console.error("subida", r.status, JSON.stringify(j.errors).slice(0, 300)); throw new Error("fallo subida"); }
    if (j.result?.jwt) jwt = j.result.jwt; console.log(`cubo ${i + 1}/${s.buckets.length} (${cubo.length})`);
  }
  const idD1 = await d1(); console.log("D1:", idD1);
  const clave = fs.readFileSync(path.join(os.homedir(), ".secrets/openalex_api_key"), "utf8").trim();
  const meta = { main_module: "sitio.js", compatibility_date: "2026-12-01", assets: { jwt, config: { run_worker_first: true } },
    bindings: [{ type: "assets", name: "ASSETS" }, { type: "d1", name: "DB_V2", id: idD1 },
      { type: "plain_text", name: "OPENALEX_MAILTO", text: "montiel.caos@gmail.com" }, { type: "plain_text", name: "LEGADO_ORIGEN", text: "https://azarografia.pages.dev" },
      { type: "secret_text", name: "OPENALEX_API_KEY", text: clave }] };
  const fd = new FormData(); fd.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
  for (const m of ["sitio.js", "beta.js"]) fd.append(m, new Blob([fs.readFileSync(path.join(RAIZ, "worker", m))], { type: "application/javascript+module" }), m);
  const r = await cf("PUT", `/accounts/${A}/workers/scripts/${NOMBRE}`, fd);
  console.log("script:", r.id, "etag", (r.etag || "").slice(0, 12), "deployment", r.deployment_id || "");
  await cf("PUT", `/accounts/${A}/workers/scripts/${NOMBRE}/schedules`, [{ cron: "0 9 * * 1" }]); console.log("cron: 0 9 * * 1 (UTC, lunes 03:00 CDMX)");
  await cf("POST", `/accounts/${A}/workers/scripts/${NOMBRE}/subdomain`, { enabled: true, previews_enabled: false });
  const sd = await cf("GET", `/accounts/${A}/workers/subdomain`); console.log(`workers.dev: https://${NOMBRE}.${sd.subdomain}.workers.dev/`);
}
async function ruta() {
  const rs = await cf("GET", `/zones/${Z}/workers/routes`); const e = rs.find((x) => x.pattern === "azarografia.com/*");
  if (e) { console.log("ya existe", e.id, e.script); return; }
  const r = await cf("POST", `/zones/${Z}/workers/routes`, { pattern: "azarografia.com/*", script: NOMBRE }); console.log("ruta creada:", r.id);
}
async function quitarRuta() {
  const rs = await cf("GET", `/zones/${Z}/workers/routes`); const e = rs.find((x) => x.pattern === "azarografia.com/*" && x.script === NOMBRE);
  if (!e) { console.log("no hay ruta"); return; } await cf("DELETE", `/zones/${Z}/workers/routes/${e.id}`); console.log("ruta quitada (vuelve a servir Pages):", e.id);
}
const c = process.argv[2]; await ({ subir, ruta, "quitar-ruta": quitarRuta }[c] || (() => console.log("uso: subir | ruta | quitar-ruta")))();
