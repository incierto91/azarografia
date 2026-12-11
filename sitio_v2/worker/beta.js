// Módulo de datos del artículo β: proxy a OpenAlex con caché de 7 días en el borde, API bajo /beta/api/* y refresco semanal programado
// de los artículos clásicos precargados. Secreto: OPENALEX_API_KEY (opcional, `wrangler secret put`), nunca llega al cliente. Variable: OPENALEX_MAILTO.

const PREFIJO = "/beta";
const TTL = 7 * 24 * 3600;
const SEL = "id,doi,display_name,publication_year,cited_by_count,counts_by_year,primary_topic,primary_location,type";
const LIMITE_POR_MIN = 20;           // llamadas nuevas a OpenAlex por IP y minuto (tope suave por instancia)
const cuentas = new Map();

const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": status === 200 ? `public, max-age=3600` : "no-store", ...extra } });

export function normalizarId(s) {
  if (!s) return null;
  try { s = decodeURIComponent(String(s)).trim(); } catch { s = String(s).trim(); }
  let m = s.match(/^(?:https?:\/\/(?:api\.)?openalex\.org\/(?:works\/)?)?(W\d{4,12})$/i);
  if (m) return { tipo: "id", valor: m[1].toUpperCase() };
  m = s.match(/(10\.\d{4,9}\/[^\s"<>]+)/i);
  if (m) return { tipo: "doi", valor: m[1].replace(/[.,;)\]]+$/, "").toLowerCase() };
  return null;
}

export function compacto(w) {
  const pt = w.primary_topic || {}; const src = (w.primary_location || {}).source || {};
  const por = {}; for (const c of w.counts_by_year || []) por[String(c.year)] = c.cited_by_count;
  return { id: String(w.id || "").split("/").pop(), doi: (w.doi || "").replace("https://doi.org/", "") || null,
    titulo: w.display_name || null, anio: w.publication_year || null, citas: w.cited_by_count ?? null,
    revista: src.display_name || null, campo: (pt.field || {}).display_name || null, dominio: (pt.domain || {}).display_name || null,
    tipo: w.type || null, por_anio: por };
}

function permitido(ip) {
  const ahora = Date.now(); const c = cuentas.get(ip);
  if (!c || ahora > c.reinicio) { cuentas.set(ip, { n: 1, reinicio: ahora + 60000 }); return true; }
  c.n += 1; return c.n <= LIMITE_POR_MIN;
}

async function openalex(ruta, params, env) {
  const u = new URL("https://api.openalex.org" + ruta);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (env.OPENALEX_MAILTO) u.searchParams.set("mailto", env.OPENALEX_MAILTO);
  if (env.OPENALEX_API_KEY) u.searchParams.set("api_key", env.OPENALEX_API_KEY);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(u.toString(), { signal: ctl.signal, headers: { "user-agent": `azarografia-beta (mailto:${env.OPENALEX_MAILTO || "sin-configurar"})` } });
    return r;
  } finally { clearTimeout(t); }
}

// Una sola llamada a OpenAlex por clave única; el resto sale de la caché del borde.
async function conCache(clave, ctx, req, producir) {
  const cache = caches.default; const k = new Request("https://cache.azarografia.local/" + clave);
  const hit = await cache.match(k);
  if (hit) { const r = new Response(hit.body, hit); r.headers.set("x-cache", "HIT"); return r; }
  const ip = req.headers.get("cf-connecting-ip") || "local";
  if (!permitido(ip)) return json({ error: "limite" }, 429, { "retry-after": "60" });
  let res;
  try { res = await producir(); } catch (e) { return json({ error: "saturado" }, 503); }
  if (res.status === 200) {
    res.headers.set("cache-control", `public, max-age=${TTL}`);
    ctx.waitUntil(cache.put(k, res.clone()));
  }
  res.headers.set("x-cache", "MISS");
  return res;
}

async function obra(req, env, ctx, idTexto) {
  const n = normalizarId(idTexto);
  if (!n) return json({ error: "id_invalido" }, 400);
  return conCache(`obra/${n.tipo}/${encodeURIComponent(n.valor)}`, ctx, req, async () => {
    const ruta = n.tipo === "id" ? `/works/${n.valor}` : `/works/doi:${n.valor}`;
    const r = await openalex(ruta, { select: SEL }, env);
    if (r.status === 404) return json({ error: "no_encontrado" }, 404);
    if (r.status === 429 || r.status >= 500) return json({ error: "saturado" }, 503);
    if (!r.ok) return json({ error: "openalex_" + r.status }, 502);
    return json(compacto(await r.json()));
  });
}

async function buscar(req, env, ctx, q) {
  q = (q || "").replace(/\s+/g, " ").trim();
  if (q.length < 4 || q.length > 200) return json({ error: "consulta_invalida" }, 400);
  const clave = q.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").slice(0, 160);
  return conCache(`buscar/${encodeURIComponent(clave)}`, ctx, req, async () => {
    const r = await openalex("/works", { search: q, per_page: "6", select: SEL }, env);
    if (r.status === 429 || r.status >= 500) return json({ error: "saturado" }, 503);
    if (!r.ok) return json({ error: "openalex_" + r.status }, 502);
    const d = await r.json();
    return json({ resultados: (d.results || []).map(compacto) });
  });
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Artículo para el enlace permanente: primero los precargados (0 llamadas); si no, OpenAlex con caché de 7 días.
export async function articulo(req, env, ctx, id) {
  try { const ej = await (await ejemplos(req, env)).json(); const w = (ej.ejemplos || []).find((e) => e.id === id); if (w) return w; } catch {}
  const r = await obra(req, env, ctx, id); return r.ok ? r.json() : null;
}

async function ejemplos(req, env) {
  if (env.DATOS) { let v = null; try { v = await env.DATOS.get("ejemplos.json"); } catch {} if (v) return new Response(v, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=3600" } }); }
  return env.ASSETS.fetch(new Request(new URL(PREFIJO + "/datos/ejemplos.json", req.url), req));
}

// API pública bajo /beta/api/*: obra, buscar, ejemplos.
export async function api(req, env, ctx, url) {
  if (req.method !== "GET" && req.method !== "HEAD") return json({ error: "metodo" }, 405);
  const p = url.pathname;
  if (p === PREFIJO + "/api/obra") return obra(req, env, ctx, url.searchParams.get("id"));
  if (p === PREFIJO + "/api/buscar") return buscar(req, env, ctx, url.searchParams.get("q"));
  if (p === PREFIJO + "/api/ejemplos") return ejemplos(req, env);
  return json({ error: "no_encontrado" }, 404);
}

// Refresco SEMANAL programado (cron en wrangler.toml): vuelve a pedir a OpenAlex SOLO los artículos clásicos precargados
// (12 llamadas) y guarda el JSON, con fecha, en KV. Si una consulta falla, conserva el dato anterior de ese artículo y lo registra.
export async function scheduled(event, env, ctx) {
  if (!env.DATOS) return { ok: false, motivo: "sin KV" };
  const actual = await (await env.ASSETS.fetch(new Request("https://interno" + PREFIJO + "/datos/ejemplos.json"))).json();
  const previo = env.DATOS.get ? await env.DATOS.get("ejemplos.json") : null;
  const base = previo ? JSON.parse(previo) : actual;
  const nuevos = []; const fallidos = [];
  for (const e of actual.ejemplos) {
    try {
      const r = await openalex(`/works/${e.id}`, { select: SEL }, env);
      if (r.ok) nuevos.push({ ...compacto(await r.json()), etiqueta: e.etiqueta });
      else { nuevos.push((base.ejemplos || []).find((x) => x.id === e.id) || e); fallidos.push({ id: e.id, estado: r.status }); }
    } catch { nuevos.push((base.ejemplos || []).find((x) => x.id === e.id) || e); fallidos.push({ id: e.id, estado: "error" }); }
  }
  const salida = { ...actual, actualizado: new Date().toISOString(), refresco: "semanal, programado en el Worker", llamadas: actual.ejemplos.length, fallidos, ejemplos: nuevos };
  await env.DATOS.put("ejemplos.json", JSON.stringify(salida));
  return { ok: true, actualizado: salida.actualizado, fallidos };
}
