/* Azarografía v2 · sitio de una sola página con rutas limpias ES (/) y EN (/en/). Sin dependencias.
   Datos: /datos/v2/* (construidos por pipeline/construir.py desde los datos públicos del sitio). */
"use strict";
const DV = "/datos/v2/";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let L = location.pathname === "/en" || location.pathname.startsWith("/en/") ? "en" : "es";
const T = (es, en) => (L === "en" ? en : es);
const F = (v, d = 0) => Number(v).toLocaleString(L === "en" ? "en-US" : "es-MX", { minimumFractionDigits: d, maximumFractionDigits: d });
const SP = () => (L === "en" ? "" : "\u00a0");
const P = (v, d = 0) => F(100 * v, d) + SP() + "%";
const PC = (v) => (v < 0.005 ? T("menos del 1" + SP() + "%", "less than 1%") : v > 0.995 ? T("más del 99" + SP() + "%", "more than 99%") : F(Math.round(100 * v)) + SP() + "%");
const PCi = (v) => (v > 0.99 || v < 0.01 ? F(100 * v, 1) : F(Math.round(100 * v))) + SP() + "%";
const extremo = (v) => v < 0.005 || v > 0.995;
const delPC = (v) => (extremo(v) ? "de " : "del ") + PC(v), elPC = (v) => (extremo(v) ? "" : "el ") + PC(v);
const ICf = (a, b) => "IC95 " + PCi(a) + "–" + PCi(b);
const P1 = (v) => F(100 * v, 1) + SP() + "%";
const citas = (n) => F(n) + " " + (n === 1 ? T("cita", "citation") : T("citas", "citations"));
const FUENTE = () => T("Fuente: OpenAlex", "Source: OpenAlex");
const cache = {};
const getJSON = (u) => (cache[u] ||= fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(r.status))));
const shard = (id) => String(+String(id).slice(1) % 64).padStart(2, "0");
let INI = null;

/* ---------- rutas ---------- */
const R = {
  es: { beta: "/", inicio: "/mexico/", hallazgos: "/mexico/hallazgos/", mapa: "/mexico/mapa/", hecho: "/mexico/hecho-en-mexico/", semana: "/mexico/gemelos-de-la-semana/", ruta: "/mexico/proximamente/", a: "/a/", t: "/t/" },
  en: { beta: "/en/", inicio: "/en/mexico/", hallazgos: "/en/mexico/findings/", mapa: "/en/mexico/map/", hecho: "/en/mexico/made-in-mexico/", semana: "/en/mexico/twins-of-the-week/", ruta: "/en/mexico/roadmap/", a: "/en/a/", t: "/en/t/" },
};
const NAV = ["inicio", "hallazgos", "mapa", "hecho", "semana"];
const NOMBRE = { inicio: ["Estudio México", "Mexico study"], hallazgos: ["Hallazgos", "Findings"], mapa: ["Mapa 3D", "3D map"], hecho: ["Hecho en México", "Made in Mexico"], semana: ["Gemelos de la semana", "Twins of the week"], ruta: ["Próximamente", "Roadmap"], beta: ["El artículo (β)", "The paper (β)"] };
const ruta = (k, id) => R[L][k] + (id ? id + "/" : "");
function resolver(path) {
  const en = path === "/en" || path.startsWith("/en/"), base = en ? R.en : R.es;
  let m = path.match(/^(?:\/en)?\/a\/(A\d+)\/?$/i); if (m) return { k: "a", id: m[1].toUpperCase(), en };
  m = path.match(/^(?:\/en)?\/t\/(W\d+)\/?$/i); if (m) return { k: "t", id: m[1].toUpperCase(), en };
  for (const k in base) if (base[k] === path || base[k] === path + "/") return { k, en };
  if (path === "/en") return { k: "beta", en: true };
  return { k: "404", en };
}
function enlaceOtro(rt) {
  const o = L === "en" ? "es" : "en";
  if (rt.k === "a" || rt.k === "t") return R[o][rt.k] + rt.id + "/";
  return R[o][rt.k] || R[o].inicio;
}
let actual = null, limpiar = [];
async function ir(path, empujar = true) {
  if (empujar) history.pushState({}, "", path);
  limpiar.forEach((f) => f()); limpiar = [];
  const rt = resolver(location.pathname); L = rt.en ? "en" : "es"; actual = rt;
  document.documentElement.lang = L;
  if (rt.k === "beta") { location.href = path; return; }
  pintarBarra(rt);
  const app = $("#app"); app.innerHTML = '<div class="envoltura cargando">' + T("Cargando…", "Loading…") + "</div>";
  try {
    INI ||= await getJSON(DV + "inicio.json");
    pintarPie();
    const fn = { inicio: pInicio, hallazgos: pHallazgos, mapa: pMapa, hecho: pHecho, semana: pSemana, ruta: pRuta, a: pPersona, t: pObra }[rt.k] || p404;
    await fn(app, rt);
  } catch (e) { console.warn(e); app.innerHTML = '<div class="envoltura bloque"><h1>' + T("No se pudo cargar", "Could not load") + '</h1><p><a href="' + ruta("inicio") + '">' + T("Volver al inicio", "Back home") + "</a></p></div>"; }
  if (empujar) scrollTo(0, 0);
  if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a"); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute("download")) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin) return;
  const rt = resolver(u.pathname); if (rt.k === "404" || rt.k === "beta") return;
  e.preventDefault(); $("#barra").classList.remove("abierta"); ir(u.pathname + u.hash);
});
addEventListener("popstate", () => ir(location.pathname, false));
addEventListener("scroll", () => $("#barra").classList.toggle("sombra", scrollY > 8), { passive: true });

function pintarBarra(rt) {
  $("#nav").innerHTML = `<a href="${ruta("beta")}">${T("← El artículo (β)", "← The paper (β)")}</a>` + NAV.map((k) => `<a href="${ruta(k)}"${rt.k === k ? ' aria-current="page"' : ""}>${NOMBRE[k][L === "en" ? 1 : 0]}</a>`).join("");
  $(".marca").href = ruta("beta");
  const id = $("#idioma"); id.textContent = L === "en" ? "ES" : "EN"; id.href = enlaceOtro(rt); id.hreflang = L === "en" ? "es" : "en";
  id.onclick = (e) => { e.preventDefault(); try { localStorage.setItem("azr-lang", L === "en" ? "es" : "en"); } catch {} ir(enlaceOtro(rt)); };
  $("#menu").onclick = () => { const b = $("#barra"); b.classList.toggle("abierta"); $("#menu").setAttribute("aria-expanded", b.classList.contains("abierta")); };
  $("#btn-buscar").onclick = () => { if (rt.k !== "inicio") ir(ruta("inicio") + "#buscar"); else $("#q")?.focus(); };
  $(".saltar").textContent = T("Ir al contenido", "Skip to content");
}
function pintarPie() {
  const I = INI;
  $("#pie").innerHTML = `<div class="cols">
   <div><h4>Azarografía</h4><p>${T("Cuánto de las citas de la economía hecha en México se veía venir al publicar, y cuánto llegó sin avisar. Datos abiertos, métodos preregistrados.", "How much of the citations to economics made in Mexico could be seen coming at publication, and how much arrived unannounced. Open data, preregistered methods.")}</p></div>
   <div><h4>${T("Secciones", "Sections")}</h4><ul>${["beta", "inicio", "hallazgos", "mapa", "hecho", "semana", "ruta"].map((k) => `<li><a href="${ruta(k)}">${NOMBRE[k][L === "en" ? 1 : 0]}</a></li>`).join("")}</ul></div>
   <div><h4>${T("Rigor", "Rigor")}</h4><ul><li><a href="/metodos/">${T("Métodos", "Methods")}</a></li><li><a href="/cambios/">${T("Cambios y versiones", "Changelog")}</a></li><li><a href="/pulso/">${T("Pulso", "Pulse")}</a></li><li><a href="https://azarografia.com/api">API</a> · <a href="/llms.txt">llms.txt</a></li></ul></div>
   <div><h4>${T("Citar", "Cite")}</h4><ul><li><a href="https://doi.org/10.5281/zenodo.24880514">${T("Artículo", "Paper")} · 10.5281/zenodo.24880514</a></li><li><a href="https://doi.org/10.5281/zenodo.24900946">${T("Mil vidas paralelas", "A thousand parallel lives")} · 10.5281/zenodo.24900946</a></li><li><a href="https://doi.org/10.5281/zenodo.25098683">β · 10.5281/zenodo.25098683</a></li><li><a href="https://github.com/incierto91/azarografia">${T("Código", "Code")}</a> · <a href="https://orcid.org/0009-0007-3344-6243">Mauricio Montiel</a></li></ul></div>
  </div>
  <p class="sello-v">${T("Datos al", "Data as of")} ${fechaL(I?.fecha)} · ${T("versión de datos", "data version")} ${esc(I?.version || "")} · ${T("diseño", "design")} 2.0 · ${FUENTE()} (CC0) · ${T("Textos y cifras bajo CC BY 4.0", "Text and figures under CC BY 4.0")} · <a href="mailto:montiel.caos@gmail.com">montiel.caos@gmail.com</a></p>`;
}
const fechaL = (s) => (s ? new Date(s + "T12:00:00").toLocaleDateString(L === "en" ? "en-US" : "es-MX", { day: "numeric", month: "long", year: "numeric" }) : "");
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("si"); clearTimeout(toast.k); toast.k = setTimeout(() => t.classList.remove("si"), 2200); }

/* ---------- cifras públicas (todas con n, IC95, método y fuente) ---------- */
function cifras() {
  const c = {}; for (const x of INI.cifras) c[x.nombre] = x;
  const r2 = c.R2_lo_visible_al_publicar, g = c.razon_p90_p10_gemelos, t1 = c.parte_de_citas_del_top1, rg = INI.rigor_gemelos;
  return [
    { id: "visible", big: P(r2.valor), es: "de las citas se anticipa con lo visible al publicar: tema, revista y quién firma. El otro " + P(rg.no_explicada) + " llega sin avisar.", en: "of citations is anticipated by what is visible at publication: topic, journal and authors. The other " + P(rg.no_explicada) + " arrives unannounced.",
      ficha: `n = ${F(r2.n)} ${T("artículos", "papers")} · IC95 ${P(r2.IC95[0])}–${P(r2.IC95[1])} · ${T("R² de log(1 + citas) frente a sus gemelos, fuera de muestra; artículos con 10 años o más", "R² of log(1 + citations) against their twins, out of sample; papers 10+ years old")} · ${FUENTE()}`, doi: "10.5281/zenodo.24880514" },
    { id: "gemelos", big: F(g.valor, 1) + "×", es: "más citas tiene el gemelo del percentil 90 que el del percentil 10. Misma revista, año y tema; resultados muy distintos.", en: "more citations for the 90th-percentile twin than for the 10th. Same journal, year and topic; very different outcomes.",
      ficha: `n = ${F(g.n)} ${T("artículos", "papers")} · IC95 ${F(g.IC95[0], 1)}–${F(g.IC95[1], 1)}× · ${T("mediana de p90/p10 entre casi gemelos (10 o más gemelos, 10 años o más)", "median p90/p10 among near-twins (10+ twins, 10+ years)")} · ${FUENTE()}`, doi: "10.5281/zenodo.24880514" },
    { id: "cola", big: P(t1.valor), es: "de todas las citas se las lleva el 1 % más citado. Es una cola pesada: pocos trabajos concentran mucho.", en: "of all citations go to the most-cited 1%. A heavy tail: a few works concentrate a lot.",
      ficha: `n = ${F(t1.n)} ${T("trabajos", "works")} · IC95 ${P(t1.IC95[0], 1)}–${P(t1.IC95[1], 1)} · ${T("suma de citas del 1 % más citado entre el total; bootstrap de 1,000 réplicas", "citations of the top 1% over the total; 1,000 bootstrap replicates")} · ${FUENTE()}`, doi: "10.5281/zenodo.24880514" },
  ];
}
function hallazgosLista() {
  const vt = INI.ventaja_temprana, co = INI.concentracion;
  return cifras().concat([
    { id: "beta", big: "β = " + F(1.067, 3), es: "La ventaja acumulada en citas es casi proporcional en 67 países: tener más citas ayuda, pero no desata una bola de nieve explosiva.", en: "Cumulative advantage in citations is close to proportional across 67 countries: having more citations helps, but it does not trigger an explosive snowball.",
      ficha: `n = 30,820 ${T("trabajos", "works")} (173,500 obs.) · IC95 1.049–1.080 · ${T("Poisson-PML con efectos fijos disciplina × edad, cohorte mundial 2014, protocolo sellado", "Poisson-PML with field × age fixed effects, 2014 world cohort, sealed protocol")} · ${FUENTE()}`, doi: "10.5281/zenodo.25098683", link: ruta("beta") },
    { id: "mundos", big: "88" + SP() + "% <small>[81–98]</small>", es: "de la concentración del 1 % más citado (26.8 %) la reproducen 10,000 mundos donde ningún trabajo tiene ventaja propia (23.5 %). Pero esos mundos no reproducen quién se queda arriba: la persistencia observada es 0.58 frente a 0.32.", en: "of the top-1% concentration (26.8%) is reproduced by 10,000 worlds where no work has an edge of its own (23.5%). But those worlds do not reproduce who stays on top: observed persistence is 0.58 vs 0.32.",
      ficha: `${T("88 % [81–98]: intervalo de la columna «IC95 %» del informe sellado (remuestreo por grupos de coautoría, 1,000 remuestras)", "88% [81–98]: interval from the “95% CI” column of the sealed report (resampling by coauthorship group, 1,000 resamples)")}; n = 7,090 ${T("trabajos del mapa", "works in the map")} · ${T("persistencia", "persistence")}: n = 589, ${T("rango del nulo", "null range")} 0.26–0.39 · ${T("10,000 mundos; cada trabajo recibe las citas de un gemelo elegido aleatoriamente; prueba sellada (adenda 2, 6 de diciembre de 2026)", "10,000 worlds; each work receives the citations of a randomly drawn twin; sealed test (addendum 2, 6 December 2026)")} · ${FUENTE()}`, doi: "10.5281/zenodo.24900946" },
    { id: "temprano", big: P(vt.P, 1), es: "de los trabajos que arrancan en el 10 % más citado de su año sigue ahí al final. En un mundo con la misma aptitud para todos sería " + P(vt.todos_iguales_P) + ".", en: "of works that start in the top 10% of their year stay there in the end. In a world with equal fitness for all it would be " + P(vt.todos_iguales_P) + ".",
      ficha: `n = ${F(vt.n_top10_temprano)} ${T("trabajos hasta 2013", "works through 2013")} · IC95 ${P(vt.IC95[0], 1)}–${P(vt.IC95[1], 1)} · ${T("top 10 % en sus 3 primeros años frente a top 10 % total; referencia: promedio de 5 simulaciones", "top 10% in first 3 years vs top 10% overall; reference: mean of 5 simulations")} · ${FUENTE()}`, doi: "10.5281/zenodo.24880514" },
    { id: "gini", big: F(co.valor.gini, 2), es: "es el índice de Gini de las citas; " + P(co.valor.cero) + " de los trabajos aún no tiene ninguna.", en: "is the Gini index of citations; " + P(co.valor.cero) + " of works have none yet.",
      ficha: `n = ${F(co.n)} ${T("trabajos", "works")} · IC95 Gini ${F(co.IC95.gini[0], 3)}–${F(co.IC95.gini[1], 3)}; ${T("sin citas", "uncited")} ${P(co.IC95.cero[0], 1)}–${P(co.IC95.cero[1], 1)} · ${T("bootstrap de 1,000 réplicas; Wilson para proporciones", "1,000 bootstrap replicates; Wilson for proportions")} · ${FUENTE()}`, doi: "10.5281/zenodo.24880514" },
  ]);
}

/* ---------- buscador ---------- */
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
let IDXP = null;
async function buscar(q) {
  q = q.trim(); if (!q) return { p: [], t: [] };
  const doi = q.match(/10\.\d{4,9}\/\S+/i), orcid = q.match(/\d{4}-\d{4}-\d{4}-\d{3}[\dXx]/), id = q.match(/^\s*([AW]\d{6,})\s*$/i);
  if (id) return { ir: (id[1][0].toUpperCase() === "A" ? ruta("a") : ruta("t")) + id[1].toUpperCase() + "/" };
  try { const r = await fetch("/mexico/api/buscar?q=" + encodeURIComponent(doi ? doi[0] : orcid ? orcid[0] : q)); if (r.ok) return await r.json(); } catch {}
  IDXP ||= await getJSON(DV + "buscar_p.json"); const nq = norm(q), toks = nq.split(/\s+/);
  const p = IDXP.filter((x) => (orcid ? x[2].includes(orcid[0].toUpperCase()) : toks.every((t) => norm(x[1]).includes(t)))).sort((a, b) => b[5] - a[5]).slice(0, 8);
  return { p, t: [] };
}
function montarBuscador(raiz) {
  const ej = INI.ejemplos;
  raiz.innerHTML = `<form role="search" id="buscar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <label class="oculto" for="q">${T("Buscar por nombre, DOI u ORCID", "Search by name, DOI or ORCID")}</label>
    <input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="${T("Nombre, DOI u ORCID", "Name, DOI or ORCID")}" role="combobox" aria-expanded="false" aria-controls="res" aria-autocomplete="list">
    <button type="submit">${T("Buscar", "Search")}</button></form>
    <div class="resultados" id="res" role="listbox" hidden></div>
    <p class="ejemplos-b">${T("Prueba", "Try")}: <button data-q="${esc(ej.persona)}">${esc(ej.persona)}</button> · <button data-q="${esc(ej.doi)}">${esc(ej.doi)}</button> · <button data-q="${esc(ej.orcid)}">ORCID ${esc(ej.orcid)}</button></p>`;
  const q = $("#q", raiz), res = $("#res", raiz); let tk = 0, sel = -1;
  const mostrar = (r) => {
    if (r.ir) { ir(r.ir); return; }
    const items = [...r.p.map((x) => ({ h: ruta("a", x[0]), tipo: T("Persona", "Person"), n: x[1], s: [x[3], F(x[4]) + " " + T("trabajos", "works"), citas(x[5])].filter(Boolean).join(" · ") })),
      ...r.t.map((x) => ({ h: ruta("t", x[0]), tipo: T("Trabajo", "Work"), n: x[1], s: [x[2], citas(x[4]), x[3] ? "doi:" + x[3] : ""].filter(Boolean).join(" · ") }))];
    res.hidden = false; q.setAttribute("aria-expanded", "true"); sel = -1;
    res.innerHTML = items.length ? items.map((it, i) => `<a role="option" id="op${i}" href="${it.h}"><span class="tipo">${it.tipo}</span><span class="nom">${esc(it.n)}<small>${esc(it.s)}</small></span></a>`).join("")
      : `<div class="vacio">${T("Sin resultados en el mapa. Azarografía cubre trabajos de economía hecha en México indexados en OpenAlex.", "No results in the map. Azarografía covers economics works made in Mexico indexed in OpenAlex.")}</div>`;
  };
  const correr = async () => { const k = ++tk, v = q.value; if (v.trim().length < 2) { res.hidden = true; return; } const r = await buscar(v); if (k === tk) mostrar(r); };
  let deb; q.addEventListener("input", () => { clearTimeout(deb); deb = setTimeout(correr, 160); });
  q.addEventListener("keydown", (e) => { const ops = $$("a", res); if (!ops.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + ops.length) % ops.length; ops.forEach((o, i) => o.setAttribute("aria-selected", i === sel)); q.setAttribute("aria-activedescendant", "op" + sel); }
    if (e.key === "Escape") res.hidden = true; });
  $("form", raiz).addEventListener("submit", async (e) => { e.preventDefault(); const ops = $$("a", res); if (ops.length && !res.hidden) { ir(new URL(ops[Math.max(sel, 0)].href).pathname); return; } await correr(); const o2 = $$("a", res); if (o2.length === 1) ir(new URL(o2[0].href).pathname); });
  $$(".ejemplos-b button", raiz).forEach((b) => (b.onclick = () => { q.value = b.dataset.q; correr(); q.focus(); }));
  document.addEventListener("click", (e) => { if (!raiz.contains(e.target)) res.hidden = true; });
}

/* ---------- tarjetas para compartir ---------- */
function envolver(ctx, txt, x, y, ancho, lh, max = 9) {
  const pal = String(txt).split(/\s+/); let lin = "", n = 0;
  for (const p of pal) { const t = lin ? lin + " " + p : p; if (ctx.measureText(t).width > ancho && lin) { ctx.fillText(lin, x, y); y += lh; lin = p; if (++n >= max - 1) { lin += "…"; break; } } else lin = t; }
  if (lin) ctx.fillText(lin, x, y); return y + lh;
}
async function dibujarTarjeta(c, fmt) {
  await document.fonts.ready;
  const [W, H] = fmt === "v" ? [1080, 1350] : [1200, 630], cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"), M = fmt === "v" ? 84 : 72, serif = '"Newsreader", Georgia, serif', sans = '"Inter", system-ui, sans-serif';
  x.fillStyle = "#f6f3ec"; x.fillRect(0, 0, W, H);
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  for (let i = 0; i < 260; i++) { x.globalAlpha = 0.10 + rnd() * 0.12; x.fillStyle = ["#1f4e8c", "#c2412d", "#2f6b4f", "#8a8c94"][i % 4]; const r = 1.5 + rnd() * rnd() * 9; x.beginPath(); x.arc(W * (0.55 + rnd() * 0.45), H * rnd(), r, 0, 6.3); x.fill(); }
  x.globalAlpha = 1; x.fillStyle = "#1a1c22"; x.font = `600 30px ${serif}`; x.fillText("Azarografía", M, M + 10);
  x.fillStyle = "#4a4d57"; x.font = `600 21px ${sans}`; x.fillText((c.ante || "").toUpperCase().slice(0, 60), M, M + 66);
  let y = M + (fmt === "v" ? 210 : 150);
  if (c.big) { x.fillStyle = "#1f4e8c"; x.font = `600 ${fmt === "v" ? 150 : 112}px ${serif}`; x.fillText(c.big, M - 4, y + 40); y += fmt === "v" ? 120 : 92; }
  x.fillStyle = "#1a1c22"; x.font = `500 ${fmt === "v" ? 46 : 38}px ${serif}`; y = envolver(x, c.titulo, M, y + 30, W - 2 * M, fmt === "v" ? 58 : 47, fmt === "v" ? 9 : 4);
  x.fillStyle = "#8a8c94"; x.font = `400 ${fmt === "v" ? 21 : 18}px ${sans}`; envolver(x, c.ficha || "", M, H - M - (fmt === "v" ? 92 : 56), W - 2 * M, fmt === "v" ? 28 : 24, 3);
  x.fillStyle = "#1a1c22"; x.font = `600 22px ${sans}`; x.fillText((c.url || location.href).replace(/^https?:\/\//, ""), M, H - M + 6);
  return cv;
}
async function compartir(c) {
  const d = $("#dlg-compartir"), url = c.url || location.href; let fmt = "h", cv;
  const texto = (c.texto || c.titulo) + " " + url;
  d.innerHTML = `<h3>${T("Compartir", "Share")}</h3><img alt="${T("Vista previa de la tarjeta", "Card preview")}">
   <div class="acciones"><button class="boton" data-f="h" aria-pressed="true">1200×630</button><button class="boton" data-f="v">1080×1350</button></div>
   <div class="acciones"><button class="boton primario" id="c-desc">${T("Descargar imagen", "Download image")}</button><button class="boton" id="c-link">${T("Copiar enlace", "Copy link")}</button>
   <a class="boton" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent(texto)}">X</a><a class="boton" target="_blank" rel="noopener" href="https://bsky.app/intent/compose?text=${encodeURIComponent(texto)}">Bluesky</a>
   ${navigator.share ? `<button class="boton" id="c-nat">${T("Más…", "More…")}</button>` : ""}<button class="boton" id="c-cerrar">${T("Cerrar", "Close")}</button></div>`;
  const pinta = async () => { cv = await dibujarTarjeta(c, fmt); $("img", d).src = cv.toDataURL("image/png"); };
  $$("[data-f]", d).forEach((b) => (b.onclick = () => { fmt = b.dataset.f; $$("[data-f]", d).forEach((z) => z.setAttribute("aria-pressed", z === b)); pinta(); }));
  $("#c-desc", d).onclick = () => { const a = document.createElement("a"); a.download = "azarografia-" + (c.slug || "tarjeta") + "-" + (fmt === "v" ? "1080x1350" : "1200x630") + ".png"; a.href = cv.toDataURL("image/png"); a.click(); };
  $("#c-link", d).onclick = async () => { try { await navigator.clipboard.writeText(url); toast(T("Enlace copiado", "Link copied")); } catch { prompt("URL", url); } };
  if ($("#c-nat", d)) $("#c-nat", d).onclick = async () => { try { const b = await new Promise((r) => cv.toBlob(r)); const f = new File([b], "azarografia.png", { type: "image/png" });
    await navigator.share(navigator.canShare?.({ files: [f] }) ? { files: [f], text: texto } : { text: texto, url }); } catch {} };
  $("#c-cerrar", d).onclick = () => d.close();
  await pinta(); d.showModal();
}

/* ---------- páginas ---------- */
const ficha = (s, doi) => `<p class="ficha">${s}${doi ? ` · <a href="https://doi.org/${doi}">doi:${doi}</a>` : ""}</p>`;
async function pInicio(app) {
  const C = cifras(), I = INI;
  document.title = T("Azarografía · Cuánto de las citas se veía venir", "Azarografía · How much of citations could be seen coming");
  app.innerHTML = `<div class="envoltura">
  <p class="aviso-prev"><b>${T("Estudio anterior", "Earlier study")}</b> · ${T("Publicado con datos al", "Published with data as of")} ${fechaL(I.fecha)}. ${T("La página principal es ahora la del artículo", "The main page is now the paper’s")} <a href="${ruta("beta")}">${T("«La bola de nieve que casi no rueda» →", "“The snowball that barely rolls” →")}</a></p>
  <section class="portada">
   <div><p class="ante">${T("Economía hecha en México", "Economics made in Mexico")} · ${F(I.n_trabajos)} ${T("trabajos", "works")} · ${F(I.n_personas)} ${T("personas", "people")}</p>
    <h1>${T("¿Cuánto de tus citas <em>se veía venir</em>?", "How much of your citations <em>could be seen coming</em>?")}</h1>
    <p class="entrada">${T("Al publicar ya se sabe el tema, la revista y quién firma. Con eso se anticipa un tercio de las citas; el resto llega sin avisar. Busca un nombre, un DOI o un ORCID y mira dónde cae.", "At publication you already know the topic, the journal and the authors. That anticipates a third of citations; the rest arrives unannounced. Search a name, a DOI or an ORCID and see where it lands.")}</p>
    <div class="buscador" id="buscador"></div></div>
   <div class="portada-vis" aria-hidden="true"><canvas id="mini"></canvas><span class="leyenda-mini">${T("Cada punto es un trabajo; los colores, temas.", "Each dot is a work; colors are topics.")}</span></div>
  </section>
  <section class="cifras">${C.map((c) => `<div class="cifra"><b>${c.big}</b><p>${T(c.es, c.en)}</p>${ficha(c.ficha)}</div>`).join("")}</section>
  <section class="bloque"><div class="rejilla">
   <a class="tarjeta destacada" href="${ruta("beta")}"><p class="ante">${T("Hallazgo principal · preregistrado", "Flagship finding · preregistered")}</p><div class="grande">β ≈ 1.07</div>
     <h3>${T("¿Las citas hacen bola de nieve? Casi proporcional, en 67 países.", "Do citations snowball? Close to proportional, across 67 countries.")}</h3>
     <p class="ficha">n = 30,820 · IC95 1.049–1.080 · Poisson-PML · ${FUENTE()} · doi:10.5281/zenodo.25098683</p><span class="flecha">${T("Ver el hallazgo →", "See the finding →")}</span></a>
   <a class="tarjeta" href="${ruta("semana")}" id="tj-semana"><p class="ante">${T("Gemelos de la semana", "Twins of the week")}</p><h3>${T("Cargando…", "Loading…")}</h3></a>
   <a class="tarjeta" href="${ruta("mapa")}"><p class="ante">${T("Mapa 3D", "3D map")}</p><h3>${T("Toda la economía hecha en México en un mapa que se puede girar.", "All of economics made in Mexico in a map you can spin.")}</h3><p>${T("Cerca = se citan entre sí. Color = tema. Tamaño = citas.", "Close = they cite each other. Color = topic. Size = citations.")}</p><span class="flecha">${T("Abrir el mapa →", "Open the map →")}</span></a>
   <a class="tarjeta" href="${ruta("hecho")}"><p class="ante">Hecho en México</p><div class="grande">${T("percentil", "percentile")} ${F(62.3, 1)}</div><h3>${T("El artículo mediano, frente al mundo en su subcampo y año.", "The median paper, against the world in its subfield and year.")}</h3><p class="ficha">n = 20,911 · IC95 62.1–62.5 · ${FUENTE()}</p></a>
  </div></section>
  <section class="bloque medida"><h2>${T("Con fecha y versión", "Dated and versioned")}</h2>
   <p>${T("Este estudio se publicó con datos de OpenAlex a una fecha y versión fijas; no se actualiza solo. Cada cifra lleva fecha, versión, tamaño de muestra e intervalo de confianza, y los veredictos personales solo aparecen si pasaron su calibración fuera de muestra.", "This study was published with OpenAlex data at a fixed date and version; it does not update itself. Every figure carries a date, a version, a sample size and a confidence interval, and personal verdicts appear only if they passed their out-of-sample calibration.")}</p>
   <p class="ficha">${T("Datos al", "Data as of")} ${fechaL(I.fecha)} · v${esc(I.version)} · ${T("calibración global del veredicto", "global verdict calibration")}: ${P1(I.veredicto.calibracion_global.cobertura)} ${T("de cobertura con meta 80 %", "coverage, target 80%")}, n = ${F(I.veredicto.calibracion_global.n)} · ${FUENTE()}</p>
   <div class="acciones"><a class="boton" href="${ruta("hallazgos")}">${T("Todos los hallazgos", "All findings")}</a><a class="boton" href="/metodos/">${T("Métodos", "Methods")}</a></div></section>
  </div>`;
  montarBuscador($("#buscador"));
  if (location.hash === "#buscar") setTimeout(() => $("#q").focus(), 50);
  getJSON(DV + "mapa_mini.json").then((m) => { if (!$("#mini") || !window.Mapa3D) return; const mp = Mapa3D.crear($("#mini"), m, { mini: true }); limpiar.push(() => mp.detener()); }).catch(() => {});
  semanaActual().then(async ({ w, o }) => { const tj = $("#tj-semana"); if (!tj) return;
    tj.innerHTML = `<p class="ante">${T("Gemelos de la semana", "Twins of the week")}</p><h3>«${esc(corta(o.t, 90))}»</h3><p>${T("Mismo año, revista y tema que sus gemelos. Este trabajo:", "Same year, journal and topic as its twins. This one:")} <b>${citas(o.c)}</b>. ${T("El 80 % de sus gemelos:", "80% of its twins:")} ${F(Math.round(o.o.b[0]))}–${F(Math.round(o.o.b[1]))}.</p><span class="flecha">${T("Ver a los gemelos →", "Meet the twins →")}</span>`; }).catch(() => {});
}
const corta = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + "…" : s || "");

async function pHallazgos(app) {
  document.title = T("Hallazgos · Azarografía", "Findings · Azarografía");
  const H = hallazgosLista();
  app.innerHTML = `<div class="envoltura"><section class="perfil-cab medida"><p class="ante">${T("Hallazgos", "Findings")}</p><h1>${T("Lo que dicen los datos, en una frase cada uno", "What the data say, one sentence each")}</h1>
   <p class="entrada">${T("Solo resultados publicados con DOI o sellados antes de ver los datos. Cada uno con su tamaño de muestra, su intervalo y su método.", "Only results published with a DOI or sealed before seeing the data. Each with its sample size, interval and method.")}</p></section>
   ${H.map((h) => `<article class="hallazgo" id="${h.id}"><div><p class="num">${h.big}</p></div><div><p style="font:500 1.2rem/1.45 var(--serif)">${T(h.es, h.en)}</p>${ficha(h.ficha, h.doi)}
     <div class="acciones"><button class="boton" data-h="${h.id}">${T("Compartir", "Share")}</button>${h.link ? `<a class="boton" href="${h.link}">${T("Explorar", "Explore")} →</a>` : ""}</div></div></article>`).join("")}
   <section class="bloque medida"><h2>${T("Lo que no decimos", "What we do not claim")}</h2><p>${T("Nada aquí dice por qué un trabajo recibió las citas que recibió. Medimos cuánto se podía anticipar y cuánto no; no juzgamos a nadie.", "Nothing here says why a work received the citations it did. We measure how much could be anticipated and how much could not; we judge no one.")}</p></section></div>`;
  $$("[data-h]", app).forEach((b) => (b.onclick = () => { const h = H.find((x) => x.id === b.dataset.h);
    compartir({ ante: T("Hallazgo", "Finding"), big: h.big.replace(/<[^>]+>/g, ""), titulo: T(h.es, h.en), ficha: h.ficha.replace(/<[^>]+>/g, ""), url: location.origin + ruta("hallazgos") + "#" + h.id, slug: h.id, texto: h.big.replace(/<[^>]+>/g, "") + " " + T(h.es, h.en) }); }));
}

/* veredictos */
const ETQ = { e: ["Más de lo que se veía venir", "More than could be seen coming"], i: ["Lo que se veía venir", "What could be seen coming"], b: ["Menos de lo que se veía venir", "Less than could be seen coming"], p: ["Aún es pronto", "Too early to tell"], n: ["Sin información suficiente", "Not enough information"], s: ["Sin veredicto", "No verdict"] };
const etq = (c) => ETQ[c][L === "en" ? 1 : 0];
const verOK = () => { const c = INI.veredicto.calibracion_global; return Math.abs(c.cobertura - 0.8) <= 0.05; };
const calN = (k) => { const c = INI.cal_vn[k]; return `${T("cobertura", "coverage")} ${P1(c.v)} [${P1(c.ic[0])}–${P1(c.ic[1])}], ${T("meta", "target")} ${PC(c.meta)}, n = ${F(c.n)}`; };
const pasa = (k) => !!INI.cal_vn[k]?.pasa;
const REC = (k) => T("Recalibrado contra autores comparables reales (validación cruzada de 5 pliegues por grupo de coautoría); ", "Recalibrated against real comparable authors (5-fold cross-validation by coauthorship group); ") + calN(k) + ". " + FUENTE() + " · doi:10.5281/zenodo.24900946";
const gemTxt = (o) => o.g.map((g) => `${T("«", "“")}${esc(corta(g[0], 70))}${T("»", "”")} (${g[3] ? esc(g[3]) + ", " : ""}${g[1]}; ${citas(g[2])})`).join(" · ");
function itemsPersona(p) {
  const e = p.vn || {}, M = INI.vnmeta, L2 = [], NA = F(M.autores_elegibles);
  if (e.S && pasa("mil_vidas")) { const [o, x, a, b, lo, hi] = e.S;
    L2.push({ k: T("Mil vidas paralelas", "A thousand parallel lives"), big: PC(x), t: T(`Sus ${citas(o)}, frente a sus ${F(M.mundos)} vidas paralelas, quedan más arriba que las ${delPC(x)} de autores comparables frente a las suyas (${ICf(a, b)}). En sus vidas, el 80 % cae entre ${F(Math.round(lo))} y ${F(Math.round(hi))} citas.`, `Their ${citas(o)}, against their ${F(M.mundos)} parallel lives, rank above those of ${PC(x)} of comparable authors against theirs (${ICf(a, b)}). In their lives, 80% fall between ${F(Math.round(lo))} and ${F(Math.round(hi))} citations.`),
      n: T(`Cada vida da a cada trabajo las citas de un gemelo elegido aleatoriamente. n = ${F(e.n)} trabajos hasta 2016; ${NA} autores. `, `Each life gives each work the citations of a randomly drawn twin. n = ${F(e.n)} works through 2016; ${NA} authors. `) + REC("mil_vidas") });
    if (1 - x <= 0.10 && pasa("contra_autor")) L2.push({ k: T("Contra las probabilidades", "Against the odds"), big: "Top 10" + SP() + "%", t: T(`${extremo(1 - x) ? "Menos del 1 %" : "Solo el " + PC(1 - x)} de autores comparables queda más arriba en sus vidas paralelas. Está en el 10 % superior.`, `${extremo(1 - x) ? "Less than 1%" : "Only " + PC(1 - x)} of comparable authors rank higher in their parallel lives. In the top 10%.`), n: T(`Frente a ${NA} autores (${ICf(a, b)}). `, `Against ${NA} authors (${ICf(a, b)}). `) + REC("contra_autor") }); }
  if (e.R && pasa("racha")) { const [o, x, a, b, lo, hi] = e.R;
    L2.push({ k: T("Racha", "Streak"), big: F(o), t: T(`Su racha más larga: ${F(o)} trabajos seguidos por encima de la mediana de sus gemelos. Frente a sus vidas paralelas, queda más arriba que ${elPC(x)} de autores comparables (${ICf(a, b)}). En sus vidas, el 80 % va de ${F(Math.round(lo))} a ${F(Math.round(hi))}.`, `Longest streak: ${F(o)} works in a row above their twins' median. Against their parallel lives, above ${PC(x)} of comparable authors (${ICf(a, b)}). In their lives, 80% range ${F(Math.round(lo))}–${F(Math.round(hi))}.`),
      n: T(`Orden por fecha; n = ${F(e.n)} trabajos. `, `Ordered by date; n = ${F(e.n)} works. `) + REC("racha") }); }
  if (e.h && pasa("h_otros_mundos")) { const [o, x, a, b, lo, hi] = e.h;
    L2.push({ k: T("h en otros mundos", "h in other worlds"), big: "h = " + F(o), t: T(`Su h es ${F(o)}. En otros mundos, el 80 % cae entre ${F(Math.round(lo))} y ${F(Math.round(hi))}. Frente a esos mundos, queda más arriba que ${elPC(x)} de autores comparables (${ICf(a, b)}).`, `Their h is ${F(o)}. In other worlds, 80% fall between ${F(Math.round(lo))} and ${F(Math.round(hi))}. Against those worlds, above ${PC(x)} of comparable authors (${ICf(a, b)}).`),
      n: T(`Índice h de ${F(e.n)} trabajos hasta 2016 en ${F(M.mundos)} mundos. `, `h-index of ${F(e.n)} works through 2016 in ${F(M.mundos)} worlds. `) + REC("h_otros_mundos") }); }
  if (e.V5 && pasa("despertar_tardio")) { const [k, N] = e.V5; if (N >= 6 && (k - 0.5) / N >= 0.5) { const c = INI.cal_vn.despertar_tardio;
    L2.push({ k: T("Despertar tardío", "Late bloomer"), big: F(k) + T(".º de ", " of ") + F(N), t: T(`Su trabajo más citado es el ${F(k)}.º de ${F(N)} por fecha${(k - 0.5) / N >= 0.9 ? ": llegó en el 10 % final de su carrera." : ", en la segunda mitad de su carrera."}`, `Their most-cited work is number ${F(k)} of ${F(N)} by date${(k - 0.5) / N >= 0.9 ? ": it came in the final 10% of their career." : ", in the second half of their career."}`),
      n: T(`Carrera completa en OpenAlex; referencia: cualquier lugar igual de probable. Sin recalibrar: cobertura ${P1(c.v)} [${P1(c.ic[0])}–${P1(c.ic[1])}], n = ${F(c.n)} carreras. Descriptivo. `, `Full career in OpenAlex; reference: every position equally likely. Not recalibrated: coverage ${P1(c.v)} [${P1(c.ic[0])}–${P1(c.ic[1])}], n = ${F(c.n)} careers. Descriptive. `) + FUENTE() + " · doi:10.5281/zenodo.24900946" }); } }
  if (p.tw && p.tw.g && p.tw.g.length === 3 && pasa("gemelos_con_nombre")) { const o = p.tw;
    L2.push({ k: T("Gemelos con nombre", "Named twins"), big: citas(o.c), t: T(`«${esc(corta(o.t, 60))}», ${citas(o.c)}. El 80 % de sus gemelos tiene entre ${F(Math.round(o.b[0]))} y ${F(Math.round(o.b[1]))} citas. Tres de ellos: `, `“${esc(corta(o.t, 60))}”, ${citas(o.c)}. 80% of its twins have ${F(Math.round(o.b[0]))}–${F(Math.round(o.b[1]))} citations. Three of them: `) + gemTxt(o) + ".", html: true,
      n: T(`Gemelos: misma revista o cuartil, año y tema, sin coautores del grupo; n = ${F(o.n)}. `, `Twins: same journal or quartile, year and topic, no coauthors from the group; n = ${F(o.n)}. `) + REC("gemelos_con_nombre") }); }
  return L2;
}
function tarjetasHallazgos(items, nombre, url) {
  return `<div class="hallazgos-p">${items.map((it, i) => `<div class="tarjeta h-card"><h3><span>${it.k}</span><button class="compartir-h" data-i="${i}">${T("Compartir", "Share")}</button></h3><p class="grande" style="margin:.2rem 0 .5rem">${it.big}</p><p class="t">${it.t}</p><details><summary>${T("Cómo se calcula", "How it is computed")}</summary><p>${esc(it.n)}</p></details></div>`).join("")}</div>`;
}
function conectarCompartir(raiz, items, nombre, url, slug) {
  $$(".compartir-h", raiz).forEach((b) => (b.onclick = () => { const it = items[+b.dataset.i]; const tx = it.t.replace(/<[^>]+>/g, "").replace(/&[^;]+;/g, "");
    compartir({ ante: nombre + " · " + it.k, big: it.big, titulo: tx, ficha: it.n, url, slug, texto: `${nombre} · ${it.k}: ${corta(tx, 180)}` }); }));
}
async function pPersona(app, rt) {
  const sh = await getJSON(DV + "p/" + shard(rt.id) + ".json"); let p = sh[rt.id];
  if (p && p["="]) { history.replaceState({}, "", ruta("a", p["="])); return ir(ruta("a", p["="]), false); }
  if (!p) return p404(app);
  const url = location.origin + ruta("a", rt.id);
  document.title = p.n + " · Azarografía";
  let vhtml = "";
  if (verOK()) { const v = p.v, c = !v || !v.v ? "p" : v.v === "encima" ? "e" : v.v === "debajo" ? "b" : "i";
    const sub = c === "p" ? T("Hacen falta 3 trabajos con 3 años o más y con gemelos.", "It takes 3 works aged 3+ years with twins.") : T(`${F(v.n3)} trabajos con 3 años o más · ${citas(v.obs)} · rango del 80 %: ${F(v.lo)}–${F(v.hi)} citas`, `${F(v.n3)} works aged 3+ · ${citas(v.obs)} · 80% range: ${F(v.lo)}–${F(v.hi)} citations`);
    vhtml = `<div class="veredicto vb-${c}"><p class="v1">${etq(c)}</p><p class="v2">${sub}</p>${c !== "p" ? `<p class="ficha">${T("Intervalo del 80 % calibrado fuera de muestra", "80% interval calibrated out of sample")}: ${T("cobertura", "coverage")} ${P1(INI.veredicto.personas.cobertura)}, n = ${F(INI.veredicto.personas.n_con_veredicto)} ${T("personas", "people")} · ${FUENTE()} · <a href="/metodos/#veredicto">${T("Cómo se calcula", "How it is computed")}</a></p>` : ""}</div>`; }
  const items = itemsPersona(p);
  if (verOK() && p.v && p.v.v === "encima") items.unshift({ k: etq("e"), big: citas(p.v.obs), t: T(`${citas(p.v.obs)} frente a un rango del 80 % de ${F(p.v.lo)}–${F(p.v.hi)}.`, `${citas(p.v.obs)} against an 80% range of ${F(p.v.lo)}–${F(p.v.hi)}.`), n: T("Intervalo del 80 % calibrado fuera de muestra; ", "80% interval calibrated out of sample; ") + `n = ${F(INI.veredicto.personas.n_con_veredicto)} · ${FUENTE()}` });
  const orc = p.o ? p.o.replace("https://orcid.org/", "") : "";
  app.innerHTML = `<div class="envoltura"><section class="perfil-cab"><p class="ante">${T("Perfil", "Profile")} · ${esc(rt.id)}</p><h1>${esc(p.n)}</h1>
   <p class="meta-p">${[p.i.map(esc).join(" · "), F(p.nw) + " " + T("trabajos en el mapa", "works in the map"), citas(p.c), orc ? `<a href="https://orcid.org/${orc}">ORCID ${orc}</a>` : "", `<a href="https://openalex.org/${rt.id}">OpenAlex</a>`].filter(Boolean).join(" · ")}</p>
   <div class="acciones"><button class="boton primario" id="b-comp">${T("Compartir perfil", "Share profile")}</button><button class="boton" id="b-cv">${T("Copiar resumen para CV u ORCID", "Copy summary for CV or ORCID")}</button></div>
   ${vhtml}</section>
   ${items.length ? `<section><h2>${T("Hallazgos de este perfil", "Findings for this profile")}</h2><p class="ficha">${T("Solo se muestran los que pasaron su calibración fuera de muestra.", "Only those that passed their out-of-sample calibration are shown.")}</p>${tarjetasHallazgos(items)}</section>` : `<p class="ficha">${T("Este perfil aún no tiene hallazgos calibrados: hacen falta más trabajos con 10 años o más.", "This profile has no calibrated findings yet: it needs more works aged 10+.")}</p>`}
   <section class="bloque"><h2>${T("Trabajos", "Works")}</h2><ul class="lista-obras">${p.w.map((w) => `<li><a href="${ruta("t", w[0])}">${esc(w[1] || w[0])} <span class="ficha" style="display:inline">${w[2]}</span></a><span class="c">${w[4] && verOK() && "eib".includes(w[4]) ? `<span class="insignia ${w[4]}">${etq(w[4])}</span> ` : ""}${citas(w[3])}</span></li>`).join("")}</ul>
   ${p.nw > p.w.length ? `<p class="ficha">${T("Se muestran los", "Showing the")} ${p.w.length} ${T("más citados de", "most cited of")} ${F(p.nw)}.</p>` : ""}<p class="ficha">${T("Datos al", "Data as of")} ${fechaL(INI.fecha)} · ${FUENTE()}</p></section></div>`;
  conectarCompartir(app, items, p.n, url, rt.id);
  $("#b-comp").onclick = () => { const it = items[0]; compartir({ ante: p.n, big: it ? it.big : citas(p.c), titulo: it ? it.t.replace(/<[^>]+>/g, "").replace(/&[^;]+;/g, "") : T("Mira qué parte de mis citas se veía venir.", "See how much of my citations could be seen coming."), ficha: it ? it.n : FUENTE(), url, slug: rt.id, texto: T("Mi perfil en Azarografía:", "My Azarografía profile:") }); };
  $("#b-cv").onclick = async () => { const txt = [`${p.n} — Azarografía (${FUENTE()}, ${T("datos al", "data as of")} ${INI.fecha})`, `${F(p.nw)} ${T("trabajos", "works")}, ${citas(p.c)}.`, ...items.map((it) => `${it.k}: ${it.t.replace(/<[^>]+>/g, "").replace(/&[^;]+;/g, "")}`), `${T("Perfil", "Profile")}: ${url}`, `${T("Método", "Method")}: https://doi.org/10.5281/zenodo.24900946`].join("\n");
    try { await navigator.clipboard.writeText(txt); toast(T("Resumen copiado", "Summary copied")); } catch { prompt("", txt); } };
}
function banda(lo, hi, obs) {
  const mx = Math.max(hi, obs, 1) * 1.15, pos = (v) => (100 * v / mx).toFixed(2) + "%";
  return `<div class="banda" role="img" aria-label="${T("Rango del 80 %", "80% range")} ${lo}–${hi}; ${T("observado", "observed")} ${obs}"><div class="riel"></div><div class="rango" style="left:${pos(lo)};width:calc(${pos(hi)} - ${pos(lo)})"></div><div class="punto" style="left:${pos(obs)}"></div><span class="et" style="left:${pos(lo)}">${F(lo)}</span><span class="et" style="left:${pos(hi)}">${F(hi)}</span></div>`;
}
function chispa(s) {
  if (!s || !s.length) return ""; const y0 = s[0][0], y1 = Math.max(s[s.length - 1][0], y0), n = y1 - y0 + 1, m = Math.max(...s.map((x) => x[1]), 1), W = 600, H = 120, bw = W / n;
  return `<div class="spark"><svg viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="${T("Citas por año", "Citations per year")}">${s.map(([y, c]) => `<rect x="${((y - y0) * bw + 1).toFixed(1)}" y="${(H - H * c / m).toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${(H * c / m).toFixed(1)}"><title>${y}: ${c}</title></rect>`).join("")}<text x="0" y="${H + 14}">${y0}</text><text x="${W}" y="${H + 14}" text-anchor="end">${y1}</text></svg></div>`;
}
async function pObra(app, rt) {
  const sh = await getJSON(DV + "t/" + shard(rt.id) + ".json"), o = sh[rt.id]; if (!o) return p404(app);
  const url = location.origin + ruta("t", rt.id); document.title = corta(o.t, 70) + " · Azarografía";
  const items = []; const x = o.o;
  if (verOK() && o.vr) { const c = o.vr[0]; if (c === "e") items.push({ k: etq("e"), big: citas(o.c), t: T(`${citas(o.c)} frente a un rango del 80 % de ${F(o.vr[1])}–${F(o.vr[2])}.`, `${citas(o.c)} against an 80% range of ${F(o.vr[1])}–${F(o.vr[2])}.`), n: T("Intervalo del 80 % calibrado fuera de muestra; cobertura global ", "80% interval calibrated out of sample; global coverage ") + P1(INI.veredicto.calibracion_global.cobertura) + `, n = ${F(INI.veredicto.calibracion_global.n)} · ${FUENTE()}` }); }
  if (x && 1 - x.x <= 0.10 && pasa("contra_obra")) items.push({ k: T("Contra las probabilidades", "Against the odds"), big: "Top 10" + SP() + "%", t: (x.pa === 0 ? T(`Ninguno de sus ${F(x.n)} gemelos llegó a sus citas.`, `None of its ${F(x.n)} twins reached its citations.`) : T(`${extremo(x.pa) ? "Menos del 1 %" : "Solo el " + PC(x.pa)} de sus gemelos llegó a sus citas.`, `Only ${PC(x.pa)} of its twins reached its citations.`)) + T(` Frente a obras comparables queda en el 10 % superior (${ICf(x.ic[0], x.ic[1])}).`, ` Against comparable works it is in the top 10% (${ICf(x.ic[0], x.ic[1])}).`), n: `n = ${F(x.n)} ${T("gemelos", "twins")}; ${F(INI.vnmeta.obras)} ${T("obras", "works")}. ` + REC("contra_obra") });
  if (x && x.g && x.g.length === 3 && pasa("gemelos_con_nombre")) items.push({ k: T("Sus gemelos con nombre", "Its named twins"), big: F(Math.round(x.b[0])) + "–" + F(Math.round(x.b[1])), t: T(`El 80 % de sus gemelos tiene entre ${F(Math.round(x.b[0]))} y ${F(Math.round(x.b[1]))} citas. Tres de ellos: `, `80% of its twins have ${F(Math.round(x.b[0]))}–${F(Math.round(x.b[1]))} citations. Three of them: `) + gemTxt(x) + ".", n: T(`Gemelos: misma revista o cuartil, año y tema, sin coautores del grupo; n = ${F(x.n)}. `, `Twins: same journal or quartile, year and topic, no coauthors from the group; n = ${F(x.n)}. `) + REC("gemelos_con_nombre") });
  let vhtml = "";
  if (verOK() && o.vr) { const c = o.vr[0]; const sub = c === "s" ? T("Con menos de 10 gemelos sería anécdota.", "With fewer than 10 twins it would be anecdote.") : c === "p" ? T("Menos de 3 años: opinar sería adivinar.", "Under 3 years: any call would be a guess.") : c === "n" ? T("Su rango posible de citas es tan amplio que cualquier resultado cabría.", "Its possible range is so wide that any outcome would fit.") : T(`Rango del 80 %: ${F(o.vr[1])}–${F(o.vr[2])} citas · ${citas(o.c)} hasta hoy`, `80% range: ${F(o.vr[1])}–${F(o.vr[2])} citations · ${citas(o.c)} so far`);
    vhtml = `<div class="veredicto vb-${c}"><p class="v1">${etq(c)}</p><p class="v2">${sub}</p>${"eib".includes(c) ? banda(o.vr[1], o.vr[2], o.c) + `<p class="ficha">${T("Intervalo del 80 % de lo visible al publicar, calibrado fuera de muestra", "80% interval from what was visible at publication, calibrated out of sample")} · ${FUENTE()} · <a href="/metodos/#veredicto">${T("Cómo se calcula", "How it is computed")}</a></p>` : ""}</div>`; }
  const g = o.g, pj = o.pj;
  app.innerHTML = `<div class="envoltura"><section class="perfil-cab medida"><p class="ante">${T("Trabajo", "Work")} · ${o.y}${o.tema ? " · " + esc(o.tema) : ""}</p><h1 style="font-size:clamp(1.7rem,4.4vw,2.8rem)">${esc(o.t || rt.id)}</h1>
   <p class="meta-p">${o.a.map((a) => `<a href="${ruta("a", a[0])}">${esc(a[1])}</a>`).join(", ")}${o.na > o.a.length ? " +" + (o.na - o.a.length) : ""}${o.v ? " · <i>" + esc(o.v) + "</i>" : ""}${o.d ? ` · <a href="https://doi.org/${esc(o.d.replace("https://doi.org/", ""))}">doi</a>` : ""} · <a href="https://openalex.org/${rt.id}">OpenAlex</a></p>
   <div class="acciones"><button class="boton primario" id="b-comp">${T("Compartir", "Share")}</button></div>${vhtml}</section>
   ${items.length ? `<section>${tarjetasHallazgos(items)}</section>` : ""}
   <section class="bloque medida"><div class="rejilla">
    ${g ? `<div class="tarjeta"><p class="ante">${T("Frente a sus gemelos", "Against its twins")}</p><p>${citas(o.c)}; ${T("sus gemelos", "its twins")}, ${F(g.p10)}–${F(g.p90)}. ${T("Supera al", "Above")} ${F(Math.round(100 * g.pct))}${SP()}% ${T("de ellos", "of them")}.</p><p class="ficha">${T("Rango p10–p90 de", "p10–p90 range of")} n = ${F(g.n)} ${T("gemelos (revista o cuartil, año, tema, equipo)", "twins (journal or quartile, year, topic, team)")} · ${FUENTE()}</p></div>` : ""}
    ${pj ? `<div class="tarjeta"><p class="ante">${T("Percentil justo", "Fair percentile")}</p><p class="grande">${F(Math.round(100 * pj.p))}</p><p>${T("entre los trabajos del mismo subcampo y año en el mundo.", "among works of the same subfield and year worldwide.")}</p><p class="ficha">n = ${F(pj.n)} (${esc(pj.sub)}, ${pj.y}) · ${FUENTE()}</p></div>` : ""}
   </div>
   <h3 style="margin-top:2rem">${T("Citas por año", "Citations per year")}</h3>${chispa(o.s)}<p class="ficha">${T("Datos al", "Data as of")} ${fechaL(INI.fecha)} · ${FUENTE()}</p></section></div>`;
  conectarCompartir(app, items, corta(o.t, 60), url, rt.id);
  $("#b-comp").onclick = () => { const it = items[0]; compartir({ ante: T("Trabajo", "Work") + " · " + o.y, big: it ? it.big : citas(o.c), titulo: corta(o.t, 150), ficha: it ? it.n : FUENTE(), url, slug: rt.id, texto: "«" + corta(o.t, 120) + "»" }); };
}

async function pMapa(app) {
  document.title = T("Mapa 3D · Azarografía", "3D map · Azarografía");
  app.innerHTML = `<div class="envoltura"><section class="perfil-cab medida"><p class="ante">${T("Mapa 3D", "3D map")}</p><h1>${T("La economía hecha en México, en un mapa", "Economics made in Mexico, in one map")}</h1></section>
   <div class="mapa-wrap"><canvas id="mapa" aria-label="${T("Mapa 3D de trabajos", "3D map of works")}"></canvas>
    <div class="mapa-panel"><b>${T("Cómo leerlo", "How to read it")}</b><ol><li>${T("Cada punto es un trabajo.", "Each dot is a work.")}</li><li>${T("Cerca = se citan o comparten autores.", "Close = they cite each other or share authors.")}</li><li>${T("Color y altura = tema. Tamaño = citas.", "Color and height = topic. Size = citations.")}</li></ol><span class="ficha">${T("Arrastra para girar · pellizca o usa la rueda para acercar · toca un punto", "Drag to spin · pinch or scroll to zoom · tap a dot")}</span></div>
    <div class="mapa-info" id="info" hidden></div>
    <div class="mapa-ctrl"><button class="boton" id="m-plano">${T("Aplanar", "Flatten")}</button><button class="boton" id="m-mas" aria-label="+">+</button><button class="boton" id="m-menos" aria-label="−">−</button></div></div>
   <div class="temas" id="temas"></div>
   <div class="buscador" style="margin-top:.5rem"><form id="m-f"><label class="oculto" for="m-q">${T("Encontrar a una persona en el mapa", "Find a person in the map")}</label><input id="m-q" placeholder="${T("Encuentra a una persona en el mapa (tú estás aquí)", "Find a person in the map (you are here)")}"><button>${T("Ubicar", "Locate")}</button></form></div>
   <p class="ficha" id="m-ficha"></p></div>`;
  const D = await getJSON(DV + "mapa.json"); const idx = new Map(D.w.map((w, i) => [w, i]));
  const info = $("#info");
  const mp = Mapa3D.crear($("#mapa"), D, { alClic: async (i) => { if (i < 0) { info.hidden = true; return; } const w = D.w[i]; const sh = await getJSON(DV + "t/" + shard(w) + ".json"), o = sh[w];
      info.hidden = false; info.innerHTML = `<b>${esc(corta(o.t, 110))}</b><br><span class="ficha">${o.y} · ${citas(o.c)} · ${esc(o.tema || "")}</span><br><a href="${ruta("t", w)}">${T("Ver el trabajo →", "Open the work →")}</a>`; } });
  limpiar.push(() => mp.detener());
  const temas = L === "en" ? ["Macro & monetary policy", "Finance & markets", "Banking & financial inclusion", "Labor, education & migration", "Trade & globalization", "Growth & development", "Agriculture & food", "Cities & regions", "Environment & energy", "Taxes & public sector", "Innovation, firms & technology", "Econometrics & methods", "Health & society", "Other topics"] : D.temas;
  let tsel = -1;
  $("#temas").innerHTML = temas.map((t, i) => `<button data-t="${i}" aria-pressed="false"><i style="background:${mp.colores[i]}"></i>${esc(t)}</button>`).join("");
  $$("#temas button").forEach((b) => (b.onclick = () => { const t = +b.dataset.t; tsel = tsel === t ? -1 : t; mp.tema(tsel); $$("#temas button").forEach((z) => z.setAttribute("aria-pressed", +z.dataset.t === tsel)); }));
  let plano = false; $("#m-plano").onclick = () => { plano = !plano; mp.aplanar(plano); $("#m-plano").textContent = plano ? T("Separar por tema", "Separate by topic") : T("Aplanar", "Flatten"); };
  $("#m-mas").onclick = () => mp.zoom(1.3); $("#m-menos").onclick = () => mp.zoom(1 / 1.3);
  $("#m-ficha").textContent = `n = ${F(D.n)} ${T("trabajos", "works")} · ${T("posiciones", "layout")}: ${D.metodo} · ${T("altura = capa del tema", "height = topic layer")} · ${T("datos al", "data as of")} ${fechaL(D.fecha)} · ${FUENTE()}`;
  $("#m-f").onsubmit = async (e) => { e.preventDefault(); const r = await buscar($("#m-q").value); const p = r.p && r.p[0]; if (!p) { toast(T("Sin resultados", "No results")); return; }
    const sh = await getJSON(DV + "p/" + shard(p[0]) + ".json"); let e2 = sh[p[0]]; if (e2 && e2["="]) e2 = (await getJSON(DV + "p/" + shard(e2["="]) + ".json"))[e2["="]];
    const ii = (e2?.w || []).map((w) => idx.get(w[0])).filter((v) => v != null); mp.destacar(ii);
    info.hidden = false; info.innerHTML = `<b>${esc(p[1])}</b><br><span class="ficha">${F(ii.length)} ${T("trabajos resaltados en rojo", "works highlighted in red")}</span><br><a href="${ruta("a", p[0])}">${T("Ver perfil →", "Open profile →")}</a>`; };
}

function wilson(k, n) { const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d; return [c - h, c + h]; }
function barras(fil, total, etqN) {
  const mx = Math.max(...fil.map((f) => f[1])); return `<div class="barras">${fil.map(([n, v]) => `<div class="f"><span>${esc(n)}</span><span class="b"><i style="width:${(100 * v / mx).toFixed(1)}%"></i></span><span>${F(v)} · ${P(v / total, 1)}</span></div>`).join("")}</div>`;
}
function columnas(serie, alto = 140, marca) {
  const W = 640, n = serie.length, m = Math.max(...serie.map((s) => s[1]), 1), bw = W / n;
  return `<div class="colgraf"><svg viewBox="0 0 ${W} ${alto + 20}">${serie.map(([k, v, prov], i) => `<rect x="${(i * bw + 1).toFixed(1)}" y="${(alto - alto * v / m).toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${(alto * v / m).toFixed(1)}"${prov ? ' opacity=".4"' : ""}><title>${k}: ${F(v)}</title></rect>`).join("")}<line class="eje" x1="0" x2="${W}" y1="${alto}" y2="${alto}"/><text x="0" y="${alto + 15}">${serie[0][0]}</text><text x="${W}" y="${alto + 15}" text-anchor="end">${serie[n - 1][0]}</text></svg></div>`;
}
async function pHecho(app) {
  document.title = T("Hecho en México · Azarografía", "Made in Mexico · Azarografía");
  const H = await getJSON(DV + "hecho.json"), mu = H.mundial, N = H.n_trabajos, pul = H.pulso.meses;
  const ultimo = pul.filter((m) => !m.provisional).slice(-1)[0];
  const instTxt = L === "en" ? "works with at least one author from the institution (census of indexed works)" : "trabajos con al menos un autor de la institución (censo de lo indexado)";
  app.innerHTML = `<div class="envoltura"><section class="perfil-cab medida"><p class="ante">Hecho en México</p><h1>${T("La economía hecha en México, en cifras", "Economics made in Mexico, in figures")}</h1>
   <p class="entrada">${T("Cuánto se publica, dónde, sobre qué y cómo se compara con el mundo. Con los datos al corte de este estudio.", "How much is published, where, on what, and how it compares with the world. With the data as of this study’s cut-off date.")}</p></section>
   <section class="cifras" style="margin-top:0">
    <div class="cifra"><b>${F(Math.round(100 * mu.todos.mediana))}</b><p>${T("es el percentil mundial del artículo mediano, frente a trabajos del mismo subcampo y año.", "is the world percentile of the median paper, against works of the same subfield and year.")}</p>${ficha(`n = ${F(mu.todos.n)} · IC95 ${F(100 * mu.todos.mediana_IC95[0], 1)}–${F(100 * mu.todos.mediana_IC95[1], 1)} · ${T("percentil justo de OpenAlex", "OpenAlex fair percentile")} · ${FUENTE()}`)}</div>
    <div class="cifra"><b>${P(mu.todos.top10, 1)}</b><p>${T("de los artículos llega al 10 % más citado del mundo en su subcampo y año (esperado: 10 %).", "of papers reach the world's top 10% in their subfield and year (expected: 10%).")}</p>${ficha(`n = ${F(mu.todos.n)} · IC95 ${P(mu.todos.top10_IC95[0], 1)}–${P(mu.todos.top10_IC95[1], 1)} · Wilson · ${FUENTE()}`)}</div>
    <div class="cifra"><b>${P(mu.d2005_2014.top10, 1)}</b><p>${T("entre los artículos de 2005 a 2014, ya maduros.", "among 2005–2014 papers, already mature.")}</p>${ficha(`n = ${F(mu.d2005_2014.n)} · IC95 ${P(mu.d2005_2014.top10_IC95[0], 1)}–${P(mu.d2005_2014.top10_IC95[1], 1)} · Wilson · ${FUENTE()}`)}</div>
   </section>
   <section class="bloque"><h2>${T("Índice mensual", "Monthly index")}</h2><p class="medida">${T("Trabajos nuevos y citas recibidas cada mes. Los meses provisionales van en tono claro.", "New works and citations received each month. Provisional months are shown lighter.")}</p>
    <div class="rejilla"><div class="tarjeta"><p class="ante">${T("Trabajos nuevos por mes", "New works per month")}</p>${columnas(pul.map((m) => [m.mes, m.trabajos_nuevos, m.provisional]))}</div>
    <div class="tarjeta"><p class="ante">${T("Citas recibidas por mes", "Citations received per month")}</p>${columnas(pul.map((m) => [m.mes, m.citas, m.provisional]))}</div></div>
    <p class="ficha">${T("Último mes cerrado", "Last closed month")} ${esc(ultimo.mes)}: ${F(ultimo.trabajos_nuevos)} ${T("trabajos nuevos", "new works")}, ${F(ultimo.personas_nuevas)} ${T("personas nuevas", "new people")}, ${F(ultimo.citas)} ${T("citas", "citations")} · ${T("conteos del censo indexado (sin muestreo, sin IC)", "counts of the indexed census (no sampling, no CI)")} · ${esc(H.pulso.fuente)} · <a href="/pulso/">${T("Pulso completo", "Full pulse")}</a> · ${T("DOI mensual: ver", "Monthly DOI: see")} <a href="${ruta("ruta")}">${NOMBRE.ruta[L === "en" ? 1 : 0]}</a></p></section>
   <section class="bloque"><h2>${T("Dónde se hace", "Where it is made")}</h2>${barras(H.instituciones.map((x) => [x.corto || x.nombre, x.trabajos]), N)}
    <p class="ficha">${T("Barras", "Bars")}: ${instTxt}; ${T("un trabajo cuenta para cada institución de sus autores", "a work counts for each of its authors' institutions")} · n = ${F(N)} · IC95 ${T("de la proporción (Wilson), UNAM", "of the share (Wilson), UNAM")}: ${P(wilson(H.instituciones[0].trabajos, N)[0], 1)}–${P(wilson(H.instituciones[0].trabajos, N)[1], 1)} · ${FUENTE()}</p></section>
   <section class="bloque"><h2>${T("Sobre qué", "On what")}</h2>${barras(H.temas.map((x) => [x.tema, x.trabajos]).sort((a, b) => b[1] - a[1]), N)}
    <p class="ficha">${T("Tema asignado por el mapa (comunidades de citas)", "Topic assigned by the map (citation communities)")} · n = ${F(N)} · ${T("proporciones del censo; IC95 Wilson ±0.6 puntos o menos", "census shares; Wilson 95% CI ±0.6 points or less")} · ${FUENTE()}</p></section>
   <section class="bloque"><h2>${T("Cuánto se publica", "How much is published")}</h2>${columnas(H.por_anio.map((x) => [x[0], x[1], x[0] >= +INI.fecha.slice(0, 4)]), 160)}
    <p class="ficha">${T("Trabajos por año de publicación", "Works per publication year")}, 1990–${INI.fecha.slice(0, 4)} · n = ${F(N)} · ${T("el año en curso es parcial", "the current year is partial")} · ${FUENTE()}</p></section></div>`;
}

const SEM = 7 * 864e5;
async function semanaActual(desfase = 0) {
  const S = await getJSON(DV + "semana.json"); const k = Math.floor((Date.now() - new Date(S.inicio + "T00:00:00-06:00")) / SEM) - desfase;
  const w = S.pool[((k % S.pool.length) + S.pool.length) % S.pool.length]; const o = (await getJSON(DV + "t/" + shard(w) + ".json"))[w];
  const lunes = new Date(new Date(S.inicio + "T12:00:00-06:00").getTime() + k * SEM); return { w, o, S, lunes };
}
async function pSemana(app) {
  document.title = T("Gemelos de la semana · Azarografía", "Twins of the week · Azarografía");
  const { w, o, S, lunes } = await semanaActual(); const x = o.o;
  const filas = [[o.t, o.c, o.a.map((a) => a[1]).slice(0, 3).join(", "), true], ...x.g.map((g) => [g[0], g[2], g[3], false])];
  const mx = Math.max(...filas.map((f) => f[1]), x.b[1], 1);
  const ant = await Promise.all([1, 2, 3].map((d) => semanaActual(d).catch(() => null)));
  const url = location.origin + ruta("semana");
  app.innerHTML = `<div class="envoltura"><section class="perfil-cab medida"><p class="ante">${T("Gemelos de la semana", "Twins of the week")} · ${T("semana del", "week of")} ${lunes.toLocaleDateString(L === "en" ? "en-US" : "es-MX", { day: "numeric", month: "long", year: "numeric" })}</p>
   <h1 style="font-size:clamp(1.8rem,4.6vw,3rem)">${T("Mismo año, misma revista, mismo tema. Citas muy distintas.", "Same year, same journal, same topic. Very different citations.")}</h1></section>
   <section class="tarjeta medida"><div class="barras">${filas.map(([t, c, au, yo]) => `<div class="f" style="grid-template-columns:minmax(0,1fr) auto"><span>${yo ? "<b>" : ""}${esc(corta(t, 80))}${yo ? "</b>" : ""}<br><small class="ficha" style="margin:0">${esc(au || "")}</small></span><span>${citas(c)}</span><span class="b" style="grid-column:1/-1"><i style="width:${(100 * c / mx).toFixed(1)}%;${yo ? "" : "background:var(--tenue)"}"></i></span></div>`).join("")}</div>
    <p style="margin-top:1rem">${T(`El 80 % de sus ${F(x.n)} gemelos tiene entre ${F(Math.round(x.b[0]))} y ${F(Math.round(x.b[1]))} citas. ${x.pa === 0 ? "Ninguno llegó a las suyas." : (extremo(x.pa) ? "Menos del 1 %" : "Solo el " + PC(x.pa)) + " llegó a las suyas."}`, `80% of its ${F(x.n)} twins have ${F(Math.round(x.b[0]))}–${F(Math.round(x.b[1]))} citations. ${x.pa === 0 ? "None reached its total." : "Only " + PC(x.pa) + " reached its total."}`)}</p>
    ${ficha(T(`Contra las probabilidades: 10 % superior frente a obras comparables (${ICf(x.ic[0], x.ic[1])}). `, `Against the odds: top 10% against comparable works (${ICf(x.ic[0], x.ic[1])}). `) + REC("contra_obra"))}
    <div class="acciones"><a class="boton" href="${ruta("t", w)}">${T("Ver el trabajo", "Open the work")}</a><button class="boton primario" id="b-comp">${T("Compartir", "Share")}</button></div></section>
   <section class="bloque medida"><h3>${T("Semanas anteriores", "Previous weeks")}</h3><ul class="lista-obras">${ant.filter(Boolean).map((a) => `<li><a href="${ruta("t", a.w)}">${esc(corta(a.o.t, 90))}</a><span class="c">${citas(a.o.c)}</span></li>`).join("")}</ul>
    <p class="ficha">${T(S.regla_es, S.regla_en)} ${T("Reserva actual", "Current pool")}: ${F(S.pool.length)} ${T("trabajos", "works")}.</p></section></div>`;
  $("#b-comp").onclick = () => compartir({ ante: T("Gemelos de la semana", "Twins of the week"), big: citas(o.c), titulo: T(`«${corta(o.t, 90)}». El 80 % de sus gemelos: ${F(Math.round(x.b[0]))}–${F(Math.round(x.b[1]))} citas.`, `“${corta(o.t, 90)}”. 80% of its twins: ${F(Math.round(x.b[0]))}–${F(Math.round(x.b[1]))} citations.`), ficha: `n = ${F(x.n)} ${T("gemelos", "twins")} · ${FUENTE()}`, url, slug: "semana", texto: T("Gemelos de la semana:", "Twins of the week:") + " «" + corta(o.t, 100) + "»" });
}

async function pRuta(app) {
  document.title = T("Próximamente · Azarografía", "Roadmap · Azarografía");
  const it = [
    [T("Índice mensual con DOI", "Monthly index with DOI"), T("Propuesta: cada mes, el índice (trabajos, personas, citas y cifras principales) se archiva en Zenodo con su propio DOI para citarlo con fecha exacta. El índice ya se muestra en Hecho en México; falta la publicación mensual automática.", "Proposal: each month the index (works, people, citations and headline figures) is archived on Zenodo with its own DOI, so it can be cited with an exact date. The index is already shown in Made in Mexico; the automatic monthly deposit is pending."), T("Listo para activar", "Ready to switch on"), true],
    [T("Bellas durmientes mexicanas", "Mexican sleeping beauties"), T("Trabajos que pasaron años casi sin citas y después despertaron. Se mostrará solo con un criterio preregistrado y una calibración fuera de muestra que pase.", "Works that spent years almost uncited and then woke up. It will be shown only with a preregistered criterion and an out-of-sample calibration that passes."), T("Requiere preregistro", "Needs preregistration"), false],
    [T("Tu registro ORCID", "Your ORCID record"), T("Hoy cada perfil ya enlaza su ORCID y permite copiar un resumen con DOI para el CV. Siguiente paso: buscar por ORCID todos tus trabajos, incluso los que aún no están en el mapa.", "Today each profile links its ORCID and lets you copy a summary with DOI for your CV. Next: look up all your works by ORCID, including those not yet in the map."), T("Parcial", "Partial"), true],
    [T("Simulador de reglas de evaluación", "Evaluation-rule simulator"), T("Elige una regla (umbral de citas, índice h, revistas) y mira, con los mismos mundos paralelos, cuánto cambiaría la lista de personas evaluadas si las citas se hubieran repartido de otra forma. Se publicará con su método preregistrado.", "Pick a rule (citation threshold, h-index, journals) and see, with the same parallel worlds, how much the list of evaluated people would change if citations had been distributed differently. It will ship with its preregistered method."), T("En diseño", "In design"), false],
    [T("Imagen propia en cada perfil", "A share image for every profile"), T("Hoy la tarjeta se genera en el navegador. En producción se generará también una imagen por perfil para que X y otras redes la muestren sola.", "Today the card is generated in the browser. In production a per-profile image will also be generated so X and other networks show it automatically."), T("Listo para activar", "Ready to switch on"), true],
  ];
  app.innerHTML = `<div class="envoltura medida"><section class="perfil-cab"><p class="ante">${NOMBRE.ruta[L === "en" ? 1 : 0]}</p><h1>${T("Lo que viene", "What comes next")}</h1><p class="entrada">${T("Nada se publica antes de pasar su calibración. Esto es lo siguiente.", "Nothing ships before passing its calibration. This is what is next.")}</p></section>
   <ul class="ruta">${it.map(([t, d, e, ok]) => `<li class="tarjeta"><h3 style="display:flex;justify-content:space-between;gap:1rem;align-items:baseline">${t}<span class="estado${ok ? " ok" : ""}">${e}</span></h3><p>${d}</p></li>`).join("")}</ul></div>`;
}
function p404(app) { document.title = "404 · Azarografía"; app.innerHTML = `<div class="envoltura bloque medida"><h1>404</h1><p>${T("No encontramos esa página.", "We could not find that page.")}</p><p><a href="${ruta("inicio")}">${T("Volver al inicio", "Back home")}</a></p></div>`; }

/* arranque */
ir(location.pathname + location.hash, false);
