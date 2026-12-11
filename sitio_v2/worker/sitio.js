// Worker de Azarografía = página web del artículo β (propuesto, NO desplegado).
//  · «/» (ES) y «/en/» (EN): el artículo; «/articulo/W…/» y «/en/paper/W…/»: enlace permanente por artículo, con metadatos propios.
//  · «/beta/api/*»: proxy a OpenAlex con caché (beta.js). Cron semanal: refresca SOLO los artículos clásicos precargados (12 llamadas).
//  · «/mexico/*», «/a/A…/», «/t/W…/» y «/mexico/api/buscar»: estudio anterior (México). Las URL viejas del estudio siguen funcionando.
import * as beta from "./beta.js";
const { esc } = beta;
const DV = "/datos/v2/";
const BASE = "https://azarografia.com";
// Almacén del refresco programado: KV (DATOS) si existe; si no, una base D1 propia (DB_V2) con una tabla clave-valor.
function conDatos(env) {
  if (env.DATOS || !env.DB_V2) return env;
  const db = env.DB_V2;
  return { ...env, DATOS: {
    async get(k) { return (await db.prepare("SELECT v FROM kv WHERE k = ?").bind(k).first("v")) ?? null; },
    async put(k, v) { await db.prepare("INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(k, v).run(); },
  } };
}

const HOME = {
  es: ["La bola de nieve que casi no rueda · Azarografía", "Preprint prerregistrado con 67 países: las citas nuevas crecen apenas por encima de la proporcionalidad (β = 1.067 [IC95 % 1.049–1.080], n = 30,820 obras), lejos de 1.25. Lee el artículo, los datos y compara el tuyo. Fuente: OpenAlex.", "La bola de nieve que casi no rueda", "Preprint prerregistrado, 67 países: β ≈ 1.07, no 1.25. Compara tu artículo. Fuente: OpenAlex."],
  en: ["The snowball that barely rolls · Azarografía", "Preregistered preprint across 67 countries: new citations grow only just faster than proportionally (β = 1.067 [95% CI 1.049–1.080], n = 30,820 works), far from 1.25. Read the paper and the data, and compare yours. Source: OpenAlex.", "The snowball that barely rolls", "Preregistered preprint, 67 countries: β ≈ 1.07, not 1.25. Compare your paper. Source: OpenAlex."],
};
const MX = {
  "/mexico/": ["es", "Estudio México · Azarografía", "Estudio anterior (datos al 6 de diciembre de 2026): cuánto de las citas de la economía hecha en México se veía venir al publicar.", "/en/mexico/"],
  "/en/mexico/": ["en", "Mexico study · Azarografía", "Earlier study (data as of 6 December 2026): how much of the citations to economics made in Mexico could be seen coming at publication.", "/mexico/"],
  "/mexico/hallazgos/": ["es", "Hallazgos (México) · Azarografía", "Estudio anterior. Lo que dicen los datos de la economía hecha en México, con n, IC95 y DOI.", "/en/mexico/findings/"],
  "/en/mexico/findings/": ["en", "Findings (Mexico) · Azarografía", "Earlier study. What the data on economics made in Mexico say, with n, 95% CI and DOI.", "/mexico/hallazgos/"],
  "/mexico/mapa/": ["es", "Mapa 3D (México) · Azarografía", "Estudio anterior. La economía hecha en México en un mapa que se puede girar.", "/en/mexico/map/"],
  "/en/mexico/map/": ["en", "3D map (Mexico) · Azarografía", "Earlier study. Economics made in Mexico in a map you can spin.", "/mexico/mapa/"],
  "/mexico/hecho-en-mexico/": ["es", "Hecho en México · Azarografía", "Estudio anterior. Cuánto se publica, dónde, sobre qué y cómo se compara con el mundo.", "/en/mexico/made-in-mexico/"],
  "/en/mexico/made-in-mexico/": ["en", "Made in Mexico · Azarografía", "Earlier study. How much is published, where, on what, and how it compares with the world.", "/mexico/hecho-en-mexico/"],
  "/mexico/gemelos-de-la-semana/": ["es", "Gemelos de la semana (México) · Azarografía", "Estudio anterior. Mismo año, misma revista, mismo tema. Citas muy distintas.", "/en/mexico/twins-of-the-week/"],
  "/en/mexico/twins-of-the-week/": ["en", "Twins of the week (Mexico) · Azarografía", "Earlier study. Same year, same journal, same topic. Very different citations.", "/mexico/gemelos-de-la-semana/"],
  "/mexico/proximamente/": ["es", "Próximamente (México) · Azarografía", "Estudio anterior. Hoja de ruta.", "/en/mexico/roadmap/"],
  "/en/mexico/roadmap/": ["en", "Roadmap (Mexico) · Azarografía", "Earlier study. Roadmap.", "/mexico/proximamente/"],
};
// URL del prototipo anterior (nunca publicadas) → nuevas
const REDIR = { "/hallazgos/": "/mexico/hallazgos/", "/mapa/": "/mexico/mapa/", "/hecho-en-mexico/": "/mexico/hecho-en-mexico/", "/gemelos-de-la-semana/": "/mexico/gemelos-de-la-semana/", "/proximamente/": "/mexico/proximamente/",
  "/en/findings/": "/en/mexico/findings/", "/en/map/": "/en/mexico/map/", "/en/made-in-mexico/": "/en/mexico/made-in-mexico/", "/en/twins-of-the-week/": "/en/mexico/twins-of-the-week/", "/en/roadmap/": "/en/mexico/roadmap/" };

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300" } });
const shard = (id) => String(+id.slice(1) % 64).padStart(2, "0");
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const attr = (h, re, v) => h.replace(re, `$1${esc(v)}`);

/* ---------- plantillas ---------- */
async function plantilla(env, url, archivo, meta) {
  const r = await env.ASSETS.fetch(new Request(url.origin + archivo)); let h = await r.text();
  const { lang, titulo, desc, ogTitulo, ogDesc, canon, es, en, imagen, status } = meta;
  h = h.replace('<html lang="es">', `<html lang="${lang}">`).replace(/<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`);
  h = attr(h, /(<meta name="description" content=")[^"]*/, desc);
  h = attr(h, /(<meta property="og:title" content=")[^"]*/, ogTitulo || titulo); h = attr(h, /(<meta name="twitter:title" content=")[^"]*/, ogTitulo || titulo);
  h = attr(h, /(<meta property="og:description" content=")[^"]*/, ogDesc || desc); h = attr(h, /(<meta name="twitter:description" content=")[^"]*/, ogDesc || desc);
  h = attr(h, /(<meta property="og:url" content=")[^"]*/, BASE + canon);
  h = attr(h, /(<meta property="og:image" content=")[^"]*/, BASE + imagen); h = attr(h, /(<meta name="twitter:image" content=")[^"]*/, BASE + imagen);
  h = attr(h, /(<link rel="canonical" href=")[^"]*/, BASE + canon);
  h = attr(h, /(<link rel="alternate" hreflang="es" href=")[^"]*/, BASE + es); h = attr(h, /(<link rel="alternate" hreflang="en" href=")[^"]*/, BASE + en);
  h = h.replace(/(<meta property="og:site_name")/, `<meta property="og:locale" content="${lang === "en" ? "en_US" : "es_MX"}">$1`);
  return new Response(h, { status: status || 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
}
async function paginaCasa(env, url, lang) {
  const m = HOME[lang];
  return plantilla(env, url, "/index.html", { lang, titulo: m[0], desc: m[1], ogTitulo: m[2], ogDesc: m[3], canon: lang === "en" ? "/en/" : "/", es: "/", en: "/en/", imagen: `/img/og-${lang}.png` });
}
async function paginaArticulo(env, ctx, req, url, lang, id) {
  const w = await beta.articulo(req, env, ctx, id);
  if (!w) return paginaCasa(env, url, lang);
  const es = `/articulo/${id}/`, en = `/en/paper/${id}/`;
  const titulo = lang === "en" ? `How does “${w.titulo}” roll? · Azarografía` : `¿Cómo rueda «${w.titulo}»? · Azarografía`;
  const desc = lang === "en" ? "Its real citation trajectory vs its field’s elasticity and vs a strong snowball (β = 1.25). From the preregistered preprint doi:10.5281/zenodo.25098683. Source: OpenAlex." : "Su trayectoria real de citas frente a la elasticidad de su disciplina y frente a una bola de nieve fuerte (β = 1.25). Del preprint prerregistrado doi:10.5281/zenodo.25098683. Fuente: OpenAlex.";
  return plantilla(env, url, "/index.html", { lang, titulo, desc, canon: lang === "en" ? en : es, es, en, imagen: `/img/og-${lang}.png` });
}
async function paginaMx(env, url, k, status) {
  const m = MX[k]; const lang = m[0];
  return plantilla(env, url, "/mx/shell.html", { lang, titulo: m[1], desc: m[2], canon: k, es: lang === "es" ? k : m[3], en: lang === "en" ? k : m[3], imagen: `/img/og-mx-${lang}.png`, status });
}
async function ficha(env, url, en, tipo, id) {
  try {
    const sh = await (await env.ASSETS.fetch(new Request(url.origin + DV + (tipo === "a" ? "p" : "t") + "/" + shard(id) + ".json"))).json(); const e = sh[id];
    if (e && e["="]) return Response.redirect(url.origin + (en ? "/en" : "") + "/a/" + e["="] + "/", 301);
    if (!e) return null;
    const otro = (en ? "" : "/en") + "/" + tipo + "/" + id + "/", propio = (en ? "/en" : "") + "/" + tipo + "/" + id + "/";
    const n = (v) => v.toLocaleString(en ? "en-US" : "es-MX");
    const titulo = tipo === "a" ? `${e.n} · Azarografía` : `${e.t.slice(0, 90)} · Azarografía`;
    const desc = tipo === "a"
      ? (en ? `${e.nw} ${e.nw === 1 ? "work" : "works"}, ${n(e.c)} ${e.c === 1 ? "citation" : "citations"}. Earlier study (Mexico): how much could be seen coming at publication? Source: OpenAlex.` : `${e.nw} ${e.nw === 1 ? "trabajo" : "trabajos"}, ${n(e.c)} ${e.c === 1 ? "cita" : "citas"}. Estudio anterior (México): ¿cuánto se veía venir al publicar? Fuente: OpenAlex.`)
      : (en ? `${e.y} · ${n(e.c)} ${e.c === 1 ? "citation" : "citations"} · against its near-twins. Earlier study (Mexico). Source: OpenAlex.` : `${e.y} · ${n(e.c)} ${e.c === 1 ? "cita" : "citas"} · frente a sus casi gemelos. Estudio anterior (México). Fuente: OpenAlex.`);
    return plantilla(env, url, "/mx/shell.html", { lang: en ? "en" : "es", titulo, desc, canon: propio, es: en ? otro : propio, en: en ? propio : otro, imagen: `/img/og-mx-${en ? "en" : "es"}.png` });
  } catch { return null; }
}

/* ---------- búsqueda del estudio México ---------- */
let IDX = null;
async function indice(env, origen) {
  if (IDX) return IDX;
  const [p, t] = await Promise.all(["buscar_p.json", "buscar_t.json"].map((f) => env.ASSETS.fetch(new Request(origen + DV + f)).then((r) => r.json())));
  IDX = { p: p.map((x) => [x, norm(x[1])]), t: t.map((x) => [x, norm(x[1]), String(x[3] || "").toLowerCase()]) };
  return IDX;
}
async function buscarMx(env, url) {
  const q = (url.searchParams.get("q") || "").trim().slice(0, 200); if (q.length < 2) return json({ p: [], t: [] });
  const I = await indice(env, url.origin);
  const doi = q.match(/10\.\d{4,9}\/\S+/i), orcid = q.match(/\d{4}-\d{4}-\d{4}-\d{3}[\dXx]/);
  if (doi) { const d = doi[0].toLowerCase(); return json({ p: [], t: I.t.filter((x) => x[2] === d).map((x) => x[0]).slice(0, 5) }); }
  if (orcid) { const o = orcid[0].toUpperCase(); return json({ p: I.p.filter((x) => x[0][2].includes(o)).map((x) => x[0]).slice(0, 5), t: [] }); }
  const toks = norm(q).split(/\s+/).filter(Boolean);
  const p = I.p.filter((x) => toks.every((k) => x[1].includes(k))).sort((a, b) => (b[1].startsWith(toks[0]) - a[1].startsWith(toks[0])) || b[0][5] - a[0][5]).slice(0, 6).map((x) => x[0]);
  const t = toks.join(" ").length >= 4 ? I.t.filter((x) => toks.every((k) => x[1].includes(k))).sort((a, b) => b[0][4] - a[0][4]).slice(0, 4).map((x) => x[0]) : [];
  return json({ p, t });
}

export default {
  async fetch(req, env0, ctx) {
    const env = conDatos(env0);
    const url = new URL(req.url), p = url.pathname;
    if (req.method !== "GET" && req.method !== "HEAD") return json({ error: "metodo" }, 405);
    if (p === "/mexico/api/buscar" || p === "/api/v2/buscar") return buscarMx(env, url);
    if (p.startsWith("/beta/api/")) return beta.api(req, env, ctx, url);
    // artículo β
    if (p === "/" || p === "/index.html") return paginaCasa(env, url, "es");
    if (p === "/en" ) return Response.redirect(url.origin + "/en/", 301);
    if (p === "/en/") return paginaCasa(env, url, "en");
    let m = p.match(/^\/(articulo|en\/paper)\/(W\d{4,12})\/?$/i);
    if (m) return paginaArticulo(env, ctx, req, url, m[1].toLowerCase() === "articulo" ? "es" : "en", m[2].toUpperCase());
    if (/^\/bola-de-nieve(\/|$)/.test(p)) { const w = p.match(/\/a\/(W\d+)/i); return Response.redirect(url.origin + (w ? "/articulo/" + w[1].toUpperCase() + "/" : "/"), 301); }
    if (/^\/en\/snowball(\/|$)/.test(p)) { const w = p.match(/\/a\/(W\d+)/i); return Response.redirect(url.origin + (w ? "/en/paper/" + w[1].toUpperCase() + "/" : "/en/"), 301); }
    // estudio anterior
    const k = p.endsWith("/") ? p : p + "/";
    if (MX[k]) return k !== p ? Response.redirect(url.origin + k, 301) : paginaMx(env, url, k);
    if (REDIR[k]) return Response.redirect(url.origin + REDIR[k], 301);
    m = p.match(/^(\/en)?\/(a|t)\/([AW]\d{4,12})\/?$/i);
    if (m) { const r = await ficha(env, url, !!m[1], m[2].toLowerCase(), m[3].toUpperCase()); if (r) return r; }
    const r = await env.ASSETS.fetch(req);
    // Páginas del sitio anterior (/metodos/, /pulso/, /cambios/, /llms.txt, robots, sitemap…): se sirven desde el proyecto Pages anterior.
    if (r.status === 404 && env.LEGADO_ORIGEN) { try { const lr = await fetch(env.LEGADO_ORIGEN + p + url.search, { headers: { accept: req.headers.get("accept") || "*/*" } }); if (lr.status !== 404) return new Response(lr.body, lr); } catch {} }
    if (r.status === 404 && !/\.[a-z0-9]{2,5}$/i.test(p)) return plantilla(env, url, "/index.html", { lang: p.startsWith("/en/") ? "en" : "es", titulo: "404 · Azarografía", desc: "", canon: p, es: "/", en: "/en/", imagen: "/img/og-es.png", status: 404 });
    return r;
  },
  scheduled: (ev, env, ctx) => beta.scheduled(ev, conDatos(env), ctx),
};
