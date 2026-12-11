/* La bola de nieve que casi no rueda — JavaScript sin dependencias. */
(() => {
"use strict";
const BASE = "/beta";                 // activos, datos y API
const RUTA = { es: { art: "/articulo/", inicio: "/" }, en: { art: "/en/paper/", inicio: "/en/" } };
const permaPath = (id) => RUTA[L].art + id + "/";
const ANIO_COMPLETO = 2025;           // último año completo en OpenAlex; el año en curso es parcial
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const D = {};                           // datos cargados
let L = location.pathname === "/en" || location.pathname.startsWith("/en/") ? "en" : "es";   // idioma activo (lo fija la ruta)
let obraActual = null, vistaActual = "agregados";

/* ---------- Textos ---------- */
const EN = {
  saltar: "Skip to content", antetitulo: "Preregistered preprint · 11 December 2026 · not peer reviewed", titulo: "The snowball that barely rolls",
  paper: "<i>An apparent cumulative-advantage exponent near 1 in scientific citations: preregistered evidence from 67 countries.</i> Mauricio Montiel.",
  n_articulo: "Your paper", n_nivel: "Level", n_rechazos: "Rejections", n_apuesta: "Prediction", n_metodo: "Method", n_cita: "Cite",
  b_leer: "Read the paper (DOI)", b_datos: "Data and code (DOI)", b_cita: "Cite",
  c1_et: "Two twin papers, 9 years later", c2_et: "Apparent elasticity, 2014 world sample", c2_sub: "Far from <b class=\"dato-fuerte\">1.25–1.31</b>, the band of linear snowball with per-paper fitness.",
  t1_t: "Sealed verdicts for each sample (Table 1 of the paper)", t1_f: "Each verdict was scored against criteria sealed before downloading the data. 95% CI bootstrap by work; n = paper-year observations. Source: OpenAlex.",
  met_t: "Method, in short", sellos_t: "Preregistration seals", sellos_f: "SHA-256 digests of the protocols (Table S2 of the supplement). Seals are local commits; the first external timestamp is the Zenodo deposit of 11 December 2026, made after the analyses.",
  ver_p: "To check that the files are the sealed ones, download the .zip from the data record and run the verifier (Python standard library only):",
  cita_t: "Cite", cita_art: "Paper", cita_dat: "Data and code", cita_copiar: "Copy citation", cita_f: "Preprint, not peer reviewed. The deposit holds the Spanish and English versions of the manuscript and the supplement. License CC BY 4.0 (documents), MIT (code), CC0 (OpenAlex data).",
  previos: "Earlier studies: Azarografía México (2026)",
  entrada: "Two papers start out equal. One gets 10 extra citations. If citations snowballed, that head start would keep growing. In data on 30,820 works from around the world, it barely grows.",
  g_inicio: "Citations for both at year 2", g_extra: "Extra citations for B", g_repetir: "↻ Replay",
  reto_t: "The five-second challenge", reto_p: "A paper has 10 times as many citations as another of the same age and field. Next year, how many times as many new citations does it get?",
  buscar_t: "How does your paper roll?", buscar_p: "Paste a DOI or type a title. We compare its real citation trajectory with the elasticity observed in its field and with a strong snowball (β = 1.25).",
  buscar_label: "DOI or title", buscar_b: "Compare", ejemplos_t: "Or try a classic:", b_tarjeta: "Download card", b_copiar: "Copy link", b_nativo: "Share…",
  como_t: "How is this computed?",
  como_p: "Using the paper’s yearly record (OpenAlex), each year we compare the citations it received with those predicted by E[c<sub>t+1</sub>] = k · a<sub>age</sub> · C<sub>t</sub><sup>β</sup>, where C<sub>t</sub> is its cumulative count, a<sub>age</sub> is the mean age profile of the 2014 world sample and k is fitted to that paper. We do it with its field’s β and with β = 1.25; the lower Poisson deviance wins. The lines show, for each year, the citations expected given its real cumulative count. Beyond age 10 the age-10 profile is used. It is a descriptive comparison for a single work: it does not estimate its β and says nothing about causes. The current year is partial and is not used in the fit.",
  nivel_t: "A stable level, not a constant", nivel_p: "Every large aggregate falls between 1.02 and 1.09, and none comes close to 1.25. But β changes by field, by country and with the age of the work.",
  v_agregados: "Tests", v_disciplinas: "Fields", v_paises: "Countries", v_edad: "Age", busca_pais: "Find your country",
  rech_t: "Seven mechanisms, seven rejections",
  rech_p: "Before seeing the data, we sealed seven mechanism tests with their success criteria. All seven failed by their own criteria. No simple model reproduces β, inequality (Gini), the top 1 %, autocorrelation and twin-paper divergence at the same time.",
  rech_ficha: "Preregistered tests sealed with SHA-256 before downloading their data; 2012, 2014 and 2015 cohorts. Source: OpenAlex.",
  bov_t: "The sealed prediction", bov_p: "Explaining the past is not enough. Before the data exist, we froze a prediction for 86,949 works from Mexico, Chile, Argentina and Colombia: each work gets a share of its cell’s citations proportional to c<sub>2025</sub><sup>1.03</sup>.",
  bov_hash: "Protocol SHA-256 seal", bov_criterio: "Success criterion", bov_estado: "Status", b_copiar_hash: "Copy", b_ics: "Remind me (.ics)",
  no_t: "What this study does not say",
  leer_t: "Read and verify", pie_codigo: "Code",
};
const ES = {};  // se llena con los textos originales del HTML
const t = (k) => (L === "en" ? EN[k] : ES[k]) ?? ES[k] ?? k;
const tt = (es, en) => (L === "en" ? en : es);

/* ---------- Formato ---------- */
const nf = (x, d = 0) => (x == null ? "—" : Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
const b3 = (x) => nf(x, 3);
const ic = (a) => `[${tt("IC95 %", "95% CI")} ${b3(a[0])}–${b3(a[1])}]`;
const MET = () => tt("Poisson-PML, EF disciplina × edad, C ≥ 3", "Poisson-PML, field × age FE, C ≥ 3");
const FUENTE = () => tt("Fuente: OpenAlex", "Source: OpenAlex");
const nTxt = (o) => [o.n_obras ? `${nf(o.n_obras)} ${tt("obras", "works")}` : null, o.n_obs ? `${nf(o.n_obs)} obs.` : null].filter(Boolean).join(", ");
const ficha = (o, extra = "") => `β = ${b3(o.beta)} ${ic(o.ic)} · n = ${nTxt(o)} · ${extra || MET()} · ${FUENTE()}`;
const toast = (msg) => { const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 2200); };

/* ---------- SVG ---------- */
function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  if (parent) parent.append(e); return e;
}
function txt(parent, x, y, s, attrs = {}) { const e = el("text", { x, y, ...attrs }, parent); e.textContent = s; return e; }
const escala = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function lienzoSVG(cont, alto) {
  cont.innerHTML = ""; const w = Math.max(300, cont.clientWidth || 600);
  const svg = el("svg", { viewBox: `0 0 ${w} ${alto}`, width: w, height: alto, "aria-hidden": "true" }, cont); return { svg, w };
}
const camino = (pts) => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join("");
function ticks(a, b, n = 5) {
  const paso0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(paso0)), f = paso0 / mag;
  const paso = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag; const out = [];
  for (let v = Math.ceil(a / paso) * paso; v <= b + 1e-9; v += paso) out.push(+v.toFixed(10)); return out;
}

/* ---------- 1. Gemelos ---------- */
function trayectorias(C0, extra, beta) {
  const g = D.gemelos, bh = g.beta_alfa; let A = C0, B = C0 + extra; const pa = [[2, A]], pb = [[2, B]];
  g.alfa.forEach((a, i) => { const fa = a * A ** bh; const fb = fa * (B / A) ** beta; A += fa; B += fb; pa.push([i + 3, A]); pb.push([i + 3, B]); });
  return { pa, pb };
}
function pintarGemelos(animar = true) {
  if (!D.gemelos) return;
  const C0 = +$("#r-inicio").value, X = +$("#r-extra").value; $("#o-inicio").value = C0; $("#o-extra").value = X;
  const T = D.resumen.titular, R = trayectorias(C0, X, T.beta), lo = trayectorias(C0, X, T.ic[0]), hi = trayectorias(C0, X, T.ic[1]), F = trayectorias(C0, X, 1.25);
  const cont = $("#graf-gemelos"), alto = cont.clientWidth < 500 ? 260 : 320, { svg, w } = lienzoSVG(cont, alto);
  const m = { l: 44, r: cont.clientWidth < 500 ? 70 : 150, t: 14, b: 34 };
  const ymax = Math.max(...F.pb.map((p) => p[1])) * 1.06;
  const x = escala(2, 11, m.l, w - m.r), y = escala(0, ymax, alto - m.b, m.t);
  const gr = el("g", { class: "rejilla" }, svg);
  for (const v of ticks(0, ymax, 4)) { el("line", { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v) }, gr); txt(svg, m.l - 8, y(v) + 4, nf(v), { "text-anchor": "end" }); }
  for (let a = 2; a <= 11; a++) txt(svg, x(a), alto - m.b + 18, a, { "text-anchor": "middle" });
  txt(svg, w - m.r, alto - 2, tt("años desde la publicación", "years since publication"), { "text-anchor": "end", "font-size": 11, fill: css("--tenue") });
  // banda IC
  el("path", { d: camino(hi.pb.map((p) => [x(p[0]), y(p[1])])) + camino(lo.pb.slice().reverse().map((p) => [x(p[0]), y(p[1])])).replace("M", "L") + "Z", fill: css("--datos-claro") }, svg);
  const linea = (pts, color, ancho, extra = {}) => {
    const p = el("path", { d: camino(pts.map((q) => [x(q[0]), y(q[1])])), fill: "none", stroke: color, "stroke-width": ancho, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra }, svg);
    if (animar) { const l = p.getTotalLength(); p.style.setProperty("--l", l); p.classList.add("linea-dibujo"); } return p;
  };
  linea(R.pa, css("--prop"), 2.5);
  linea(F.pb, css("--fuerte"), 2.5, { "stroke-dasharray": animar ? null : "6 5", class: animar ? "retraso" : null });
  linea(R.pb, css("--datos"), 3.5, { class: animar ? "retraso" : null });
  const fin = (pts, color, label, dy = 0) => {
    const [a, v] = pts[pts.length - 1]; const g = el("g", { class: animar ? "aparece" : null }, svg);
    el("circle", { cx: x(a), cy: y(v), r: 4, fill: color }, g);
    if (w > 420) txt(g, x(a) + 9, y(v) + 4 + dy, label, { fill: color, "font-weight": 600 });
    else txt(g, x(a) + 7, y(v) + 4 + dy, nf(v), { fill: color, "font-weight": 600 });
  };
  const fA = R.pa.at(-1)[1], fB = R.pb.at(-1)[1], fF = F.pb.at(-1)[1];
  const sep = (a, b) => (Math.abs(y(a) - y(b)) < 16 ? (y(a) < y(b) ? -8 : 8) : 0);
  fin(F.pb, css("--fuerte"), `B ${tt("bola de nieve", "snowball")} · ${nf(fF)}`);
  fin(R.pb, css("--datos"), `B ${tt("con los datos", "with the data")} · ${nf(fB)}`, sep(fB, fF));
  fin(R.pa, css("--prop"), `A · ${nf(fA)}`, sep(fA, fB));
  // texto
  const v0 = (X / C0) * 100, vR = (fB / fA - 1) * 100, vLo = (lo.pb.at(-1)[1] / lo.pa.at(-1)[1] - 1) * 100, vHi = (hi.pb.at(-1)[1] / hi.pa.at(-1)[1] - 1) * 100, vF = (fF / fA - 1) * 100;
  $("#gemelos-dato").innerHTML = tt(
    `B empieza con <strong>+${nf(v0)} %</strong> de citas. Nueve años después, con los datos, su ventaja es <strong class="dato-datos">+${nf(vR)} %</strong> <span class="nowrap">[${nf(vLo)}–${nf(vHi)}]</span>. Con bola de nieve fuerte sería <strong class="dato-fuerte">+${nf(vF)} %</strong>.`,
    `B starts with <strong>+${nf(v0)} %</strong> more citations. Nine years later, with the data, its lead is <strong class="dato-datos">+${nf(vR)} %</strong> <span class="nowrap">[${nf(vLo)}–${nf(vHi)}]</span>. With a strong snowball it would be <strong class="dato-fuerte">+${nf(vF)} %</strong>.`);
  $("#ficha-gemelos").textContent = tt(
    `Ilustración del modelo estimado, no trayectorias observadas: misma trayectoria base (tasa media por edad, muestra mundial 2014) y la ventaja de B crece según β. Datos: ${ficha(T)}. Bola de nieve fuerte: β = 1.25 (ventaja acumulada lineal con aptitud por trabajo, m ≤ 25).`,
    `Illustration of the fitted model, not observed trajectories: same baseline path (mean rate by age, 2014 world sample) and B’s lead grows according to β. Data: ${ficha(T)}. Strong snowball: β = 1.25 (linear cumulative advantage with per-paper fitness, m ≤ 25).`);
}

function pintarHero() {
  const T = D.resumen.titular, C0 = 20, X = 10, R = trayectorias(C0, X, T.beta), lo = trayectorias(C0, X, T.ic[0]), hi = trayectorias(C0, X, T.ic[1]), F = trayectorias(C0, X, 1.25);
  const v = (a) => (a.pb.at(-1)[1] / a.pa.at(-1)[1] - 1) * 100;
  $("#c1-ini").textContent = `+${nf(X / C0 * 100)} %`; $("#c1-fin").textContent = `+${nf(v(R))} %`;
  $("#c1-rango").textContent = `[${nf(v(lo))}–${nf(v(hi))}]`;
  $("#c1-sub").innerHTML = tt(`Con bola de nieve fuerte (β = 1.25) sería <b class="dato-fuerte">+${nf(v(F))} %</b>.`, `With a strong snowball (β = 1.25) it would be <b class="dato-fuerte">+${nf(v(F))} %</b>.`);
  $("#dos-ficha").textContent = tt(`Ilustración del modelo estimado, no trayectorias observadas (dos artículos de 20 y 30 citas al año 2; nueve años de tasa media por edad). β = ${b3(T.beta)} ${ic(T.ic)} · n = ${nTxt(T)} · ${MET()}; ${tt("IC95 % bootstrap por obras, 1,000 réplicas", "95% CI bootstrap by work, 1,000 replicates")}. Banda 1.25–1.31: ventaja acumulada lineal con aptitud por trabajo (m ≤ 25). ${FUENTE()}.`,
    `Illustration of the fitted model, not observed trajectories (two papers with 20 and 30 citations at year 2; nine years of mean rate by age). β = ${b3(T.beta)} ${ic(T.ic)} · n = ${nTxt(T)} · ${MET()}; 95% CI bootstrap by work, 1,000 replicates. 1.25–1.31 band: linear cumulative advantage with per-paper fitness (m ≤ 25). ${FUENTE()}.`);
}

/* ---------- 2. Reto ---------- */
function reto(eleccion) {
  $$(".opcion").forEach((b) => b.setAttribute("aria-pressed", b.dataset.x === String(eleccion)));
  const T = D.resumen.titular, v = 10 ** T.beta, vl = 10 ** T.ic[0], vh = 10 ** T.ic[1], vf = 10 ** 1.25;
  const cerca = Math.abs(eleccion - v) < 2.5;
  const box = $("#reto-resultado"); box.hidden = false;
  const fila = (lab, val, color) => `<div class="barra-fila"><span>${lab}</span><div class="pista-barra"><div class="relleno" style="background:${color}" data-w="${(val / 20) * 100}"></div></div><b>${nf(val, 1)}×</b></div>`;
  box.innerHTML = `<p class="grande">${tt(cerca ? "Casi. " : eleccion > 12 ? "Es la intuición de la bola de nieve, pero no. " : "Un poco más que eso. ", cerca ? "Close. " : eleccion > 12 ? "That is the snowball intuition, but no. " : "A bit more than that. ")}
    ${tt(`Con los datos, <span class="dato-datos">${nf(v, 1)} veces</span> [${nf(vl, 1)}–${nf(vh, 1)}]: apenas un poco más que proporcional.`, `With the data, <span class="dato-datos">${nf(v, 1)} times</span> [${nf(vl, 1)}–${nf(vh, 1)}]: just a little more than proportional.`)}</p>
    <div class="barras">${fila(tt("Proporcional", "Proportional"), 10, css("--prop"))}${fila(tt("Datos", "Data"), v, css("--datos"))}${fila(tt("Bola de nieve fuerte", "Strong snowball"), vf, css("--fuerte"))}</div>
    <p class="ficha">${tt("Cálculo: 10<sup>β</sup>.", "Computed as 10<sup>β</sup>.")} ${ficha(T)}. ${tt("Bola de nieve fuerte: 10<sup>1.25</sup>.", "Strong snowball: 10<sup>1.25</sup>.")}</p>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$(".relleno", box).forEach((r) => (r.style.width = r.dataset.w + "%"))));
}

/* ---------- 3. Tu artículo ---------- */
const MAPA_CAMPO = { "Economics, Econometrics and Finance": "Economics" };
function referencia(w) {
  const c = MAPA_CAMPO[w.campo] || w.campo;
  const d = D.disciplinas.disciplinas_2015.find((x) => x.campo === c);
  if (d) return { ...d, nombre: tt(d.es, d.en), fuente_ref: tt("disciplina, 12 países grandes, cohorte 2015", "field, 12 large countries, 2015 cohort") };
  const m = D.disciplinas.dominios_2014.find((x) => x.dominio === w.dominio);
  if (m) return { ...m, nombre: tt(m.es, m.en), fuente_ref: tt("dominio, muestra mundial 2014", "domain, 2014 world sample") };
  const T = D.resumen.titular; return { ...T, nombre: tt("todas las disciplinas", "all fields"), fuente_ref: tt("muestra mundial 2014", "2014 world sample") };
}
function alfaShape(beta) {
  const k = Object.keys(D.alfas).reduce((a, b) => (Math.abs(+b - beta) < Math.abs(+a - beta) ? b : a));
  const arr = D.alfas[k]; return (edad) => arr[Math.min(8, Math.max(0, edad - 2))];
}
function analizar(w, ref) {
  const anio = w.anio, por = w.por_anio || {};
  const anos = Object.keys(por).map(Number).filter((y) => y >= anio).sort((a, b) => a - b);
  if (!anos.length || !w.citas) return { error: "sin_datos" };
  const ultimo = Math.max(...anos);
  const desde = Math.min(...anos);
  const serie = []; for (let y = desde; y <= ultimo; y++) serie.push({ y, c: por[y] || 0 });
  // acumuladas al cierre de cada año: total − citas posteriores
  let post = 0; for (let i = serie.length - 1; i >= 0; i--) { serie[i].C = w.citas - post; post += serie[i].c; }
  const pares = serie.filter((s) => s.y + 1 <= ANIO_COMPLETO && s.y - anio >= 2 && s.C >= 3 && serie.some((q) => q.y === s.y + 1))
                     .map((s) => ({ y: s.y, edad: s.y - anio, C: s.C, sig: serie.find((q) => q.y === s.y + 1).c }));
  if (pares.length < 3) return { error: "pocos", serie };
  const ajustar = (beta) => {
    const a = alfaShape(beta); const base = pares.map((p) => a(p.edad) * p.C ** beta);
    const k = pares.reduce((s, p) => s + p.sig, 0) / base.reduce((s, v) => s + v, 0);
    let dev = 0; pares.forEach((p, i) => { const mu = k * base[i]; dev += 2 * ((p.sig > 0 ? p.sig * Math.log(p.sig / mu) : 0) - (p.sig - mu)); });
    const proy = pares.map((p, i) => [p.y + 1, k * base[i]]);   // predicción a un paso con las citas acumuladas reales
    return { beta, k, dev, proy };
  };
  return { serie, pares, ref: ajustar(ref.beta), fuerte: ajustar(1.25) };
}
function pintarObra(w) {
  obraActual = w; const box = $("#obra"); box.hidden = false;
  const ref = referencia(w), A = analizar(w, ref);
  $("#obra-titulo").textContent = w.titulo || "—";
  $("#obra-meta").textContent = [w.revista && w.revista.length > 70 ? w.revista.slice(0, 68) + "…" : w.revista, w.anio, tt(`${nf(w.citas)} citas`, `${nf(w.citas)} citations`), ref.nombre].filter(Boolean).join(" · ");
  const cont = $("#graf-obra"); cont.innerHTML = ""; $("#leyenda-obra").innerHTML = "";
  if (A.error) {
    $("#obra-veredicto").textContent = tt("Este artículo todavía no tiene suficientes años con al menos 3 citas acumuladas (se necesitan 3 años completos desde su segundo año) para comparar.", "This paper does not yet have enough years with at least 3 cumulative citations (3 full years from its second year are needed) to compare.");
    $("#ficha-obra").textContent = FUENTE(); prepararCompartir(w, null, ref); return;
  }
  const mejor = A.ref.dev <= A.fuerte.dev;
  const razon = Math.max(A.ref.dev, A.fuerte.dev) / Math.max(1e-9, Math.min(A.ref.dev, A.fuerte.dev));
  $("#obra-veredicto").innerHTML = mejor
    ? tt(`Su historial se describe mejor con la elasticidad de su ${ref.fuente_ref.startsWith("disciplina") ? "disciplina" : "área"} (<span class="dato-datos">β = ${b3(ref.beta)}</span>) que con una bola de nieve fuerte (<span class="dato-fuerte">β = 1.25</span>).`,
         `Its record is better described by its ${ref.fuente_ref.startsWith("field") ? "field" : "area"}’s elasticity (<span class="dato-datos">β = ${b3(ref.beta)}</span>) than by a strong snowball (<span class="dato-fuerte">β = 1.25</span>).`)
    : tt(`Este es de los que sí ruedan: su historial se parece más a una bola de nieve fuerte (<span class="dato-fuerte">β = 1.25</span>) que a la elasticidad típica de su área (<span class="dato-datos">β = ${b3(ref.beta)}</span>).`,
         `This one does roll: its record looks more like a strong snowball (<span class="dato-fuerte">β = 1.25</span>) than its area’s typical elasticity (<span class="dato-datos">β = ${b3(ref.beta)}</span>).`);
  graficaObra(cont, w, A);
  $("#leyenda-obra").innerHTML = `<span><i style="background:${css("--tinta")};height:8px;width:8px;border-radius:50%"></i>${tt("Citas reales de cada año", "Real citations each year")}</span><span><i style="background:${css("--datos")}"></i>${tt("Esperadas con", "Expected with")} β = ${b3(ref.beta)}</span><span><i style="background:${css("--fuerte")}"></i>${tt("Esperadas con", "Expected with")} β = 1.25</span>`;
  $("#ficha-obra").textContent = tt(
    `Referencia (${ref.fuente_ref}): ${ficha(ref)}. Devianza de Poisson: ${nf(A.ref.dev, 1)} con β = ${b3(ref.beta)} frente a ${nf(A.fuerte.dev, 1)} con β = 1.25 (${A.pares.length} años, ${A.pares[0].y}–${A.pares.at(-1).y + 1}). Comparación descriptiva de una sola obra, no causal. Datos del artículo: OpenAlex.`,
    `Reference (${ref.fuente_ref}): ${ficha(ref)}. Poisson deviance: ${nf(A.ref.dev, 1)} with β = ${b3(ref.beta)} vs ${nf(A.fuerte.dev, 1)} with β = 1.25 (${A.pares.length} years, ${A.pares[0].y}–${A.pares.at(-1).y + 1}). Descriptive single-work comparison, not causal. Paper data: OpenAlex.`);
  prepararCompartir(w, A, ref, mejor);
}
function graficaObra(cont, w, A) {
  const alto = cont.clientWidth < 500 ? 250 : 300;
  const { svg, w: W } = lienzoSVG(cont, alto);
  const m = { l: 56, r: 16, t: 16, b: 30 };
  const reales = A.pares.map((p) => [p.y + 1, p.sig]);
  const parcial = A.serie.find((s) => s.y > ANIO_COMPLETO);
  const x0 = reales[0][0], x1 = reales.at(-1)[0];
  const todos = [...reales.map((p) => p[1]), ...A.ref.proy.map((p) => p[1]), ...A.fuerte.proy.map((p) => p[1])];
  const ymax = Math.max(...todos) * 1.08;
  const x = escala(x0 - 0.5, x1 + 0.5, m.l, W - m.r), y = escala(0, ymax, alto - m.b, m.t);
  const gr = el("g", { class: "rejilla" }, svg);
  for (const v of ticks(0, ymax, 4)) { el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, gr); txt(svg, m.l - 8, y(v) + 4, nf(v), { "text-anchor": "end" }); }
  const paso = x1 - x0 > 8 ? 2 : 1; for (let a = x0; a <= x1; a += paso) txt(svg, x(a), alto - m.b + 18, a, { "text-anchor": "middle" });
  const bw = Math.max(4, Math.min(26, (W - m.l - m.r) / (x1 - x0 + 1) * 0.55));
  for (const p of reales) el("rect", { x: x(p[0]) - bw / 2, y: y(p[1]), width: bw, height: y(0) - y(p[1]), fill: css("--linea"), rx: 2 }, svg);
  el("path", { d: camino(A.fuerte.proy.map((p) => [x(p[0]), y(p[1])])), fill: "none", stroke: css("--fuerte"), "stroke-width": 2.5, "stroke-dasharray": "6 5" }, svg);
  el("path", { d: camino(A.ref.proy.map((p) => [x(p[0]), y(p[1])])), fill: "none", stroke: css("--datos"), "stroke-width": 3 }, svg);
  for (const p of reales) el("circle", { cx: x(p[0]), cy: y(p[1]), r: 3.4, fill: css("--tinta") }, svg);
  if (parcial) txt(svg, W - m.r, m.t - 2, tt(`${parcial.y} (parcial, no se usa): ${nf(parcial.c)} citas`, `${parcial.y} (partial, not used): ${nf(parcial.c)} citations`), { "text-anchor": "end", "font-size": 11, fill: css("--tenue") });
  return svg;
}
function enlaceObra(w) { return location.origin + permaPath(w.id); }
function prepararCompartir(w, A, ref, mejor) {
  const url = enlaceObra(w);
  const texto = A ? (mejor ? tt(`Mi artículo casi no rueda: se parece más a β = ${b3(ref.beta)} que a una bola de nieve (1.25). ¿Y el tuyo?`, `My paper barely rolls: it looks more like β = ${b3(ref.beta)} than a snowball (1.25). How about yours?`)
                         : tt(`Este artículo sí rueda como bola de nieve (β = 1.25). ¿Y el tuyo?`, `This paper really does snowball (β = 1.25). How about yours?`))
                  : tt("¿Las citas hacen bola de nieve? Casi no.", "Do citations snowball? Barely.");
  $("#b-x").href = `https://x.com/intent/post?text=${encodeURIComponent(texto)}&url=${encodeURIComponent(url)}`;
  $("#b-bsky").href = `https://bsky.app/intent/compose?text=${encodeURIComponent(texto + " " + url)}`;
  $("#b-copiar").onclick = async () => { try { await navigator.clipboard.writeText(url); toast(tt("Enlace copiado", "Link copied")); } catch { prompt("URL", url); } };
  const nat = $("#b-nativo"); nat.hidden = !navigator.share; nat.onclick = () => navigator.share({ title: document.title, text: texto, url }).catch(() => {});
  $("#b-tarjeta").disabled = !A; $("#b-tarjeta").onclick = () => descargarTarjeta(w, A, ref, mejor);
}

/* Tarjeta compartible 1200×675 dibujada en <canvas> */
async function dibujarTarjeta(w, A, ref, mejor) {
  await document.fonts.ready;
  const cv = $("#lienzo"), c = cv.getContext("2d"), W = 1200, H = 675;
  const papel = "#f6f3ec", tinta = "#1a1c22", tenue = "#7d7f87", datos = "#1f4e8c", fuerte = "#c2412d";
  c.fillStyle = papel; c.fillRect(0, 0, W, H);
  c.fillStyle = tinta; c.font = "600 22px Inter"; c.fillText("AZAROGRAFÍA", 64, 76);
  c.fillStyle = tenue; c.font = "500 22px Inter"; c.fillText(tt("La bola de nieve que casi no rueda", "The Snowball That Barely Rolls"), 236, 76);
  // título envuelto
  c.fillStyle = tinta; c.font = "600 44px Newsreader"; const palabras = (w.titulo || "").split(/\s+/); let linea = "", y = 140, n = 0;
  for (const p of palabras) { const prueba = linea ? linea + " " + p : p; if (c.measureText(prueba).width > 1070) { c.fillText(linea, 64, y); y += 52; linea = p; if (++n === 2) { linea = linea + "…"; break; } } else linea = prueba; }
  if (n < 2) c.fillText(linea, 64, y); else c.fillText(linea.length > 60 ? linea.slice(0, 60) + "…" : linea, 64, y);
  c.fillStyle = tenue; c.font = "500 22px Inter"; c.fillText([w.revista && w.revista.length > 60 ? w.revista.slice(0, 58) + "…" : w.revista, w.anio, tt(`${nf(w.citas)} citas`, `${nf(w.citas)} citations`)].filter(Boolean).join(" · "), 64, y + 40);
  // gráfica: citas de cada año frente a lo esperado
  const gx = 64, gy = y + 70, gw = 640, gh = H - gy - 120;
  const reales = A.pares.map((p) => [p.y + 1, p.sig]);
  const x0 = reales[0][0], x1 = reales.at(-1)[0];
  const ymax = Math.max(...reales.map((p) => p[1]), ...A.ref.proy.map((p) => p[1]), ...A.fuerte.proy.map((p) => p[1])) * 1.08;
  const X = escala(x0 - 0.5, x1 + 0.5, gx, gx + gw), Y = escala(0, ymax, gy + gh, gy);
  c.strokeStyle = "#dcd6ca"; c.lineWidth = 1; c.setLineDash([2, 5]); c.fillStyle = tenue; c.font = "500 15px Inter"; c.textAlign = "right";
  for (const v of ticks(0, ymax, 3)) { c.beginPath(); c.moveTo(gx + 64, Y(v)); c.lineTo(gx + gw, Y(v)); c.stroke(); c.fillText(nf(v), gx + 56, Y(v) + 5); }
  c.textAlign = "left"; c.setLineDash([]);
  const X2 = escala(x0 - 0.5, x1 + 0.5, gx + 64, gx + gw); const bw = Math.min(28, (gw - 64) / (x1 - x0 + 1) * 0.55);
  c.fillStyle = "#e3ddd1"; for (const p of reales) c.fillRect(X2(p[0]) - bw / 2, Y(p[1]), bw, Y(0) - Y(p[1]));
  const trazo = (pts, color, ancho, dash) => { c.strokeStyle = color; c.lineWidth = ancho; c.setLineDash(dash); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(X2(p[0]), Y(p[1])) : c.moveTo(X2(p[0]), Y(p[1])))); c.stroke(); };
  trazo(A.fuerte.proy, fuerte, 4, [10, 8]); trazo(A.ref.proy, datos, 5, []);
  c.setLineDash([]); c.fillStyle = tinta; for (const p of reales) { c.beginPath(); c.arc(X2(p[0]), Y(p[1]), 6, 0, 7); c.fill(); }
  c.fillStyle = tenue; c.font = "500 16px Inter"; c.textAlign = "center"; c.fillText(String(x0), X2(x0), gy + gh + 26); c.fillText(String(x1), X2(x1), gy + gh + 26); c.textAlign = "left";
  // veredicto a la derecha
  const vx = 760; let vy = gy + 20;
  c.fillStyle = tinta; c.font = "600 34px Newsreader";
  const frase = mejor ? tt("Casi no rueda.", "It barely rolls.") : tt("Este sí rueda.", "This one rolls.");
  c.fillText(frase, vx, vy + 10); vy += 64;
  const item = (color, dash, a, b) => { c.strokeStyle = color; c.lineWidth = 5; c.setLineDash(dash); c.beginPath(); c.moveTo(vx, vy - 8); c.lineTo(vx + 40, vy - 8); c.stroke(); c.setLineDash([]); c.fillStyle = tinta; c.font = "600 24px Inter"; c.fillText(a, vx + 56, vy); c.fillStyle = tenue; c.font = "400 19px Inter"; c.fillText(b, vx + 56, vy + 26); vy += 76; };
  c.fillStyle = tinta; c.beginPath(); c.arc(vx + 20, vy - 8, 6, 0, 7); c.fill(); c.font = "600 24px Inter"; c.fillText(tt("Citas reales", "Real citations"), vx + 56, vy); c.fillStyle = tenue; c.font = "400 19px Inter"; c.fillText(tt("de cada año", "each year"), vx + 56, vy + 26); vy += 76;
  item(datos, [], `β = ${b3(ref.beta)}`, ref.nombre.length > 30 ? ref.nombre.slice(0, 29) + "…" : ref.nombre);
  item(fuerte, [10, 8], "β = 1.25", tt("bola de nieve fuerte", "strong snowball"));
  // pie
  c.fillStyle = tenue; c.font = "400 15px Inter";
  c.fillText(tt(`Referencia: β = ${b3(ref.beta)} [IC95 % ${b3(ref.ic[0])}–${b3(ref.ic[1])}], n = ${nTxt(ref)}; ${MET()}.`,
                `Reference: β = ${b3(ref.beta)} [95% CI ${b3(ref.ic[0])}–${b3(ref.ic[1])}], n = ${nTxt(ref)}; ${MET()}.`), 64, H - 66);
  c.fillText(tt(`Esperadas a un paso con las citas acumuladas reales. Comparación descriptiva de una obra, no causal. Fuente: OpenAlex.`, `One-step expectations from real cumulative citations. Descriptive single-work comparison, not causal. Source: OpenAlex.`), 64, H - 44);
  c.fillStyle = tinta; c.font = "600 18px Inter"; c.fillText(`azarografia.com${permaPath(w.id)}`, 64, H - 16);
  return cv;
}
async function descargarTarjeta(w, A, ref, mejor) {
  const cv = await dibujarTarjeta(w, A, ref, mejor);
  const a = document.createElement("a"); a.download = `azarografia-bola-de-nieve-${w.id}.png`; a.href = cv.toDataURL("image/png"); a.click();
  let pv = $(".vista-previa"); if (!pv) { pv = document.createElement("div"); pv.className = "vista-previa"; $(".compartir").after(pv); }
  pv.innerHTML = `<img alt="${tt("Tarjeta para compartir", "Share card")}" src="${a.href}">`;
}

async function cargarObra(idOq, empujar = true) {
  const res = $("#resultados"); res.innerHTML = "";
  const ej = (D.ejemplos?.ejemplos || []).find((e) => e.id === idOq || (e.doi && e.doi.toLowerCase() === String(idOq).toLowerCase()));
  let w = ej;
  if (!w) {
    try {
      const r = await fetch(`${BASE}/api/obra?id=${encodeURIComponent(idOq)}`);
      if (r.status === 404) { res.innerHTML = `<p class="aviso">${tt("No encontramos ese artículo en OpenAlex.", "We could not find that paper in OpenAlex.")}</p>`; return; }
      if (!r.ok) throw new Error(r.status);
      w = await r.json();
    } catch { res.innerHTML = `<p class="aviso">${tt("El buscador está saturado en este momento. Prueba con uno de los clásicos de arriba.", "The search is busy right now. Try one of the classics above.")}</p>`; return; }
  }
  pintarObra(w);
  if (empujar) history.pushState({ id: w.id }, "", permaPath(w.id));
  $("#obra").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}
async function buscar(q) {
  q = q.trim(); if (q.length < 4) return;
  if (/10\.\d{4,9}\/\S+/i.test(q) || /^W\d{4,12}$/i.test(q) || /openalex\.org\/W\d+/i.test(q)) return cargarObra(q.replace(/^https?:\/\/(dx\.)?doi\.org\//i, ""));
  const res = $("#resultados"); res.innerHTML = `<p class="pista">${tt("Buscando…", "Searching…")}</p>`;
  try {
    const r = await fetch(`${BASE}/api/buscar?q=${encodeURIComponent(q)}`); if (!r.ok) throw new Error(r.status);
    const d = await r.json(); if (!d.resultados.length) { res.innerHTML = `<p class="aviso">${tt("Sin resultados.", "No results.")}</p>`; return; }
    const ul = document.createElement("ul"); ul.className = "lista-resultados";
    d.resultados.forEach((w) => { const li = document.createElement("li"); const b = document.createElement("button"); b.type = "button";
      b.innerHTML = `${escapar(w.titulo)}<br><small>${escapar([w.revista, w.anio, tt(`${nf(w.citas)} citas`, `${nf(w.citas)} citations`)].filter(Boolean).join(" · "))}</small>`;
      b.onclick = () => { res.innerHTML = ""; pintarObra(w); history.pushState({ id: w.id }, "", permaPath(w.id)); };
      li.append(b); ul.append(li); });
    res.innerHTML = `<p class="pista">${tt("Elige el artículo:", "Pick the paper:")}</p>`; res.append(ul);
  } catch { res.innerHTML = `<p class="aviso">${tt("El buscador está saturado en este momento. Prueba con uno de los clásicos de arriba.", "The search is busy right now. Try one of the classics above.")}</p>`; }
}
const escapar = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- 4. Nivel estable (forest) ---------- */
const COLOR_GRUPO = () => ({ grandes2015: css("--datos"), pequenos2012: css("--tinta2"), pruebaA: css("--tenue"), latam: "#b7791f" });
function filasVista(v) {
  const R = D.resumen, T = R.titular;
  if (v === "agregados") return { filas: R.agregados.map((a) => ({ ...a, etiqueta: tt(a.es, a.en), destacado: a.id === "mundo2014" })),
    ficha: tt("Cinco pruebas selladas antes de descargar sus datos. ", "Five tests sealed before downloading their data. ") + `${MET()}; ${tt("IC95 % bootstrap por obras", "95% CI bootstrap by work")}. ${FUENTE()}.` };
  if (v === "disciplinas") {
    const Dd = D.disciplinas;
    return { filas: [{ grupo: tt("Seis disciplinas, 12 países grandes, cohorte 2015", "Six fields, 12 large countries, 2015 cohort") }, ...Dd.disciplinas_2015.map((d) => ({ ...d, etiqueta: tt(d.es, d.en) })),
      { grupo: tt("Cuatro dominios, muestra mundial 2014", "Four domains, 2014 world sample") }, ...Dd.dominios_2014.map((d) => ({ ...d, etiqueta: tt(d.es, d.en) }))],
      ficha: tt(`Heterogeneidad entre disciplinas 2015: Q = 191, p ${Dd.p} (n = ${nf(Dd.n_obras_2015)} obras). `, `Between-field heterogeneity 2015: Q = 191, p ${Dd.p} (n = ${nf(Dd.n_obras_2015)} works). `) + `${MET()}; ${tt("IC95 % bootstrap por obras", "95% CI bootstrap by work")}. ${FUENTE()}.` };
  }
  if (v === "paises") {
    const P = D.paises; const filas = P.paises.map((p) => ({ ...p, etiqueta: `${tt(p.es, p.en)} · ${p.cohorte}`, color: COLOR_GRUPO()[p.grupo] }));
    const mundo = { ...T, etiqueta: tt("Muestra mundial 2014", "World sample 2014"), es: "Mundo 2014", en: "World 2014", destacado: true };
    const ord = [...filas, mundo].sort((a, b) => a.beta - b.beta);
    return { filas: ord, ficha: tt(`35 países distintos (sin duplicados) y la muestra mundial. ${P.Q_es} `, `35 distinct countries (deduplicated) and the world sample. ${P.Q_en} `) +
      Object.entries(P.grupos).map(([k, g]) => tt(g.es, g.en)).join("; ") + `. ${MET()}; ${tt("IC95 % bootstrap por obras; n = observaciones obra-año", "95% CI bootstrap by work; n = paper-year observations")}. ${FUENTE()}.`, alta: true };
  }
  return null;
}
function pintarNivel() {
  const v = vistaActual, cont = $("#graf-nivel"); $("#filtro-pais").hidden = v !== "paises"; $("#detalle-nivel").textContent = "";
  const lg = $("#leyenda-grupos"); if (lg) lg.hidden = v !== "paises";
  if (v === "edad") return pintarEdad(cont);
  const { filas, ficha: fi, alta } = filasVista(v); const angosto = cont.clientWidth < 560;
  let leg = $("#leyenda-grupos"); if (!leg) { leg = document.createElement("div"); leg.id = "leyenda-grupos"; leg.className = "leyenda-grupos"; cont.before(leg); }
  leg.hidden = v !== "paises";
  if (v === "paises") leg.innerHTML = Object.entries(D.paises.grupos).map(([k, g]) => `<span><i style="background:${COLOR_GRUPO()[k]}"></i>${escapar(tt(g.es, g.en))}</span>`).join("") + `<span><i style="background:${css("--tinta")};border-radius:2px;transform:rotate(45deg)"></i>${tt("Muestra mundial 2014", "World sample 2014")}</span>`;
  const arriba = angosto && !alta;   // en móvil, etiquetas encima de cada fila
  const h = alta ? (angosto ? 17 : 19) : arriba ? 46 : 34; const m = { l: arriba ? 4 : angosto ? 104 : 290, r: angosto ? 46 : 70, t: 34, b: 28 };
  const alto = m.t + m.b + filas.length * h;
  const { svg, w } = lienzoSVG(cont, alto);
  const x0 = angosto ? 0.85 : 0.72, x1 = 1.33, x = escala(x0, x1, m.l, w - m.r);
  // banda de bola de nieve fuerte, línea proporcional y rango
  el("rect", { x: x(1.25), y: m.t - 6, width: x(1.31) - x(1.25), height: alto - m.t - m.b + 6, fill: css("--fuerte-claro") }, svg);
  txt(svg, angosto ? x(1.31) : x(1.28), m.t - 12, angosto ? "1.25" : tt("bola de nieve fuerte", "strong snowball"), { "text-anchor": angosto ? "end" : "middle", fill: css("--fuerte"), "font-size": 11, "font-weight": 600 });
  el("line", { x1: x(1), x2: x(1), y1: m.t - 6, y2: alto - m.b, stroke: css("--prop"), "stroke-dasharray": "3 3" }, svg);
  txt(svg, x(1), m.t - 12, angosto ? "1.00" : tt("proporcional", "proportional"), { "text-anchor": "middle", "font-size": 11, fill: css("--tenue") });
  for (const v2 of (angosto ? [0.9, 1.0, 1.1, 1.2, 1.3] : [0.8, 0.9, 1.0, 1.1, 1.2, 1.3])) txt(svg, x(v2), alto - 8, v2.toFixed(1), { "text-anchor": "middle", "font-size": 11 });
  const q = ($("#q-pais").value || "").trim().toLowerCase();
  filas.forEach((f, i) => {
    const yl = m.t + i * h + h / 2, yy = arriba ? yl + 8 : yl;
    if (f.grupo && f.beta == null) { txt(svg, 0, yy + 4, f.grupo, { "font-weight": 650, fill: css("--tinta"), "font-size": 12 }); return; }
    const g = el("g", { class: "fila-forest", tabindex: 0, role: "button", "aria-label": `${f.etiqueta}: ${ficha(f)}` }, svg);
    if (q && !(`${f.es || ""} ${f.en || ""} ${f.cc || ""}`.toLowerCase().includes(q))) g.classList.add("atenuada");
    el("rect", { class: "fondo", x: 0, y: yl - h / 2, width: w, height: h, fill: "transparent", rx: 4 }, g);
    const base = angosto && alta ? tt(f.es || f.etiqueta, f.en || f.etiqueta) : f.etiqueta;
    const lim = arriba ? 52 : angosto ? 17 : 46;
    const lab = base.length > lim ? base.slice(0, lim - 1) + "…" : base;
    txt(g, arriba ? 0 : m.l - 10, arriba ? yl - 8 : yy + 4, lab, { "text-anchor": arriba ? "start" : "end", fill: f.destacado ? css("--tinta") : css("--tinta2"), "font-weight": f.destacado ? 700 : 400, "font-size": alta || angosto ? 10.5 : 12.5 });
    const col = f.destacado ? css("--tinta") : f.color || css("--datos");
    el("line", { x1: x(Math.max(x0, f.ic[0])), x2: x(Math.min(x1, f.ic[1])), y1: yy, y2: yy, stroke: col, "stroke-width": alta ? 2 : 2.5, "stroke-linecap": "round" }, g);
    if (f.destacado) el("rect", { x: x(f.beta) - 5.5, y: yy - 5.5, width: 11, height: 11, fill: col, transform: `rotate(45 ${x(f.beta)} ${yy})` }, g);
    else el("circle", { cx: x(f.beta), cy: yy, r: alta ? 3.6 : 5, fill: col }, g);
    txt(g, w - m.r + 8, yy + 4, b3(f.beta), { "font-size": alta ? 10.5 : 12, fill: css("--tinta2") });
    const mostrar = () => { $$(".fila-forest.activa", svg).forEach((e) => e.classList.remove("activa")); g.classList.add("activa"); $("#detalle-nivel").textContent = `${f.etiqueta}: ${ficha(f)}`; };
    g.addEventListener("click", mostrar); g.addEventListener("mouseenter", mostrar); g.addEventListener("focus", mostrar);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); mostrar(); } });
  });
  $("#ficha-nivel").textContent = fi + " " + tt(`Bola de nieve fuerte: banda 1.25–1.31 (ventaja acumulada lineal con aptitud por trabajo, m ≤ 25).`, `Strong snowball: 1.25–1.31 band (linear cumulative advantage with per-paper fitness, m ≤ 25).`);
}
function pintarEdad(cont) {
  const E = D.edad, pts = E.por_edad_mundo2014, angosto = cont.clientWidth < 560, alto = angosto ? 260 : 320;
  const { svg, w } = lienzoSVG(cont, alto); const m = { l: 48, r: 16, t: 20, b: 36 };
  const x = escala(1.5, 10.5, m.l, w - m.r), y = escala(0.94, 1.32, alto - m.b, m.t);
  const gr = el("g", { class: "rejilla" }, svg);
  for (const v of [0.95, 1.0, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3]) { el("line", { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v) }, gr); txt(svg, m.l - 8, y(v) + 4, v.toFixed(2), { "text-anchor": "end", "font-size": 11 }); }
  el("rect", { x: m.l, y: y(1.31), width: w - m.l - m.r, height: y(1.25) - y(1.31), fill: css("--fuerte-claro") }, svg);
  txt(svg, w - m.r - 4, y(1.28) + 4, tt("bola de nieve fuerte", "strong snowball"), { "text-anchor": "end", fill: css("--fuerte"), "font-size": 11, "font-weight": 600 });
  el("line", { x1: m.l, x2: w - m.r, y1: y(1), y2: y(1), stroke: css("--prop"), "stroke-dasharray": "3 3" }, svg);
  el("path", { d: camino(pts.map((p) => [x(p.edad), y(p.ic[1])])) + camino(pts.slice().reverse().map((p) => [x(p.edad), y(p.ic[0])])).replace("M", "L") + "Z", fill: css("--datos-claro") }, svg);
  el("path", { d: camino(pts.map((p) => [x(p.edad), y(p.beta)])), fill: "none", stroke: css("--datos"), "stroke-width": 2.5 }, svg);
  pts.forEach((p) => {
    const g = el("g", { class: "fila-forest", tabindex: 0, role: "button", "aria-label": `${tt("Edad", "Age")} ${p.edad}: β = ${b3(p.beta)} ${ic(p.ic)}` }, svg);
    el("circle", { cx: x(p.edad), cy: y(p.beta), r: 5, fill: css("--datos") }, g);
    txt(svg, x(p.edad), alto - m.b + 18, p.edad, { "text-anchor": "middle" });
    const mostrar = () => ($("#detalle-nivel").textContent = `${tt("Edad", "Age")} ${p.edad} ${tt("años", "years")}: β = ${b3(p.beta)} ${ic(p.ic)} · n = ${nf(p.n_obs)} obs. · ${tt("Poisson-PML, EF campo, C ≥ 3", "Poisson-PML, field FE, C ≥ 3")} · ${FUENTE()} · ${tt("exploratorio", "exploratory")}`);
    g.addEventListener("click", mostrar); g.addEventListener("mouseenter", mostrar); g.addEventListener("focus", mostrar);
  });
  txt(svg, w - m.r, alto - 4, tt("edad del trabajo (años)", "age of the work (years)"), { "text-anchor": "end", "font-size": 11, fill: css("--tenue") });
  $("#ficha-nivel").textContent = tt(
    `β tiende a subir con la edad del trabajo. Exploratorio: β estimado por separado en cada edad, muestra mundial 2014 (n = ${nf(D.resumen.titular.n_obras)} obras; 13,073–22,818 obs. por edad); Poisson-PML, EF campo, C ≥ 3; IC95 % con 200 réplicas bootstrap por obras. En el manuscrito, entre cohortes: 0.96–1.05 a los 2 años y 1.03–1.16 a los 9–12. ${FUENTE()}.`,
    `β tends to rise with the age of the work. Exploratory: β estimated separately at each age, 2014 world sample (n = ${nf(D.resumen.titular.n_obras)} works; 13,073–22,818 obs. per age); Poisson-PML, field FE, C ≥ 3; 95% CI from 200 bootstrap replicates by work. In the manuscript, across cohorts: 0.96–1.05 at age 2 and 1.03–1.16 at ages 9–12. ${FUENTE()}.`);
}

/* ---------- 5. Rechazos ---------- */
const RECHAZOS = [
  ["Envejecimiento reescalado entre cohortes", "Rescaled citation aging across cohorts", "La hipótesis dinámica de envejecimiento no cumplió su criterio sellado.", "The dynamic aging hypothesis missed its sealed criterion."],
  ["Dinámica unificada de ventaja acumulada", "Unified cumulative-advantage dynamics", "El modelo mecánico unificado no cumplió su criterio sellado.", "The unified mechanical model missed its sealed criterion."],
  ["Relevancia variable en el tiempo frente a WSB", "Time-varying relevance vs. WSB", "La hipótesis de relevancia variable no cumplió su criterio sellado.", "The time-varying relevance hypothesis missed its sealed criterion."],
  ["Dinámica unificada y convergencia de gemelos", "Unified dynamics and twin-paper convergence", "La prueba conjunta de dinámica y de trabajos gemelos no se sostuvo.", "The joint dynamics and twin-paper test did not hold."],
  ["Duelo de cuatro mecanismos (países pequeños, 2012)", "Four-mechanism head-to-head (small countries, 2012)", "Ninguno de los cuatro mecanismos cerró los cinco observables (0/4).", "None of the four mechanisms closed all five observables (0/4)."],
  ["Ecuación unificada con núcleo sublineal (2014)", "Unified equation with sublinear kernel (2014)", "La solución unificada sublineal no cumplió su criterio sellado.", "The unified sublinear solution missed its sealed criterion."],
  ["Regla de escala local fijada de antemano (2015)", "Ex ante local-scale rule (2015)", "El mecanismo de escala local no cumplió su criterio sellado.", "The local-scale mechanism missed its sealed criterion."],
];
function pintarRechazos() {
  $("#rechazos-lista").innerHTML = RECHAZOS.map((r) => `<li><span class="sello-rechazo">${tt("RECHAZADA", "REJECTED")}</span><h3>${tt(r[0], r[1])}</h3><p>${tt(r[2], r[3])}</p></li>`).join("");
}

/* ---------- 6. Bóveda ---------- */
function pintarBoveda() {
  const P = D.prediccion; $("#hash").textContent = P.sello;
  $("#criterio").innerHTML = tt(`Que la β reestimada caiga en [${P.criterio.intervalo.join(", ")}] y que la devianza con β* = ${P.beta_estrella} sea menor que con ${P.criterio.rivales.join(" y con ")}. ${nf(P.n_obras)} obras, ${P.celdas} celdas, cohortes ${P.cohortes.join(" y ")}, c<sub>2025</sub> ≥ 3. Riesgo declarado: como β tiende a subir con la edad, podría quedar arriba de 1.08. Fuente: OpenAlex.`,
    `The re-estimated β falls in [${P.criterio.intervalo.join(", ")}] and the deviance with β* = ${P.beta_estrella} is lower than with ${P.criterio.rivales.join(" and with ")}. ${nf(P.n_obras)} works, ${P.celdas} cells, ${P.cohortes.join(" and ")} cohorts, c<sub>2025</sub> ≥ 3. Declared risk: since β tends to rise with age, it could land above 1.08. Source: OpenAlex.`);
  $("#estado-pred").textContent = P.estado === "pendiente" ? tt(`Pendiente. Sellado el ${new Date(P.sellado).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })} (commit ${P.commit}). Primera evaluación: marzo de 2027; segunda: marzo de 2028.`, `Pending. Sealed on ${new Date(P.sellado).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })} (commit ${P.commit}). First evaluation: March 2027; second: March 2028.`) : (P.resultado || P.estado);
  const tick = () => {
    const ms = new Date(P.evaluacion) - Date.now();
    if (ms <= 0) { $("#contador").innerHTML = `<div style="grid-column:1/-1"><b>${tt("Evaluable", "Ready to score")}</b><span>${tt("marzo de 2027", "March 2027")}</span></div>`; return; }
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, mi = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    $("#contador").innerHTML = [[d, tt("días", "days")], [h, tt("horas", "hours")], [mi, tt("minutos", "minutes")], [s, tt("segundos", "seconds")]].map(([v, l]) => `<div><b>${String(v).padStart(2, "0")}</b><span>${l}</span></div>`).join("");
  };
  $("#contador-nota").textContent = tt("Cuenta regresiva hacia marzo de 2027 (el artículo dice «hacia marzo de 2027»; usamos el 1 de marzo como fecha de referencia). Segunda evaluación hacia marzo de 2028.", "Countdown to March 2027 (the paper says “around March 2027”; we use 1 March as the reference date). Second evaluation around March 2028.");
  tick(); clearInterval(pintarBoveda.t); pintarBoveda.t = setInterval(tick, 1000);
  $("#b-hash").onclick = async () => { try { await navigator.clipboard.writeText(P.sello); toast(tt("Sello copiado", "Seal copied")); } catch { prompt("SHA-256", P.sello); } };
}

/* ---------- 7. Qué no dice, método, sellos, enlaces, cita, pie ---------- */
const LIMITES = [
  ["No es causal. β es una elasticidad condicional promedio: describe una regularidad, no separa mérito de visibilidad.", "It is not causal. β is an average conditional elasticity: it describes a regularity and does not separate merit from visibility."],
  ["No dice que no haya ventaja acumulada. β ≈ 1.07 sigue siendo ligeramente mayor que 1: las citas nuevas crecen apenas por encima de la proporcionalidad.", "It does not say there is no cumulative advantage. β ≈ 1.07 is still slightly above 1: new citations grow only just faster than proportionally."],
  ["No es una constante universal. β varía entre disciplinas y países y tiende a subir con la edad del trabajo.", "It is not a universal constant. β varies across fields and countries and tends to rise with the age of the work."],
  ["No identifica el mecanismo. Las siete pruebas prerregistradas de mecanismo incumplieron sus criterios sellados; el estudio no afirma nada sobre el mecanismo subyacente.", "It does not identify the mechanism. All seven preregistered mechanism tests missed their sealed criteria; the study claims nothing about the underlying mechanism."],
  ["El margen de la prueba mundial es estrecho. El IC95 % sellado [1.049–1.080] roza el límite de 1.080; con 5,000 réplicas el límite superior es 1.0797, y un IC básico, [1.054–1.085], lo rebasa (§S2.2 del suplemento).", "The world test’s margin is thin. The sealed 95% CI [1.049–1.080] touches the 1.080 limit; with 5,000 replicates the upper bound is 1.0797, and a basic CI, [1.054–1.085], exceeds it (§S2.2 of the supplement)."],
  ["Solo la Prueba B es una muestra aleatoria mundial. La Prueba A comparte 7 de sus 14 países con otra extracción de 2012, y entre el 25 % y el 26 % de las obras con 10 o más citas aparece en más de un país por coautoría internacional.", "Only Test B is a global random sample. Test A shares 7 of its 14 countries with another 2012 draw, and between 25% and 26% of works with 10 or more citations appear in more than one country through international coauthorship."],
  ["El criterio de 2015 (C1) se redactó después del fallo de 2014 y relajó tres umbrales; aun así, 2015 cumple también los umbrales estrictos de 2014 (11 de 12 países).", "The 2015 criterion (C1) was written after the 2014 failure and relaxed three thresholds; even so, 2015 also meets the strict 2014 thresholds (11 of 12 countries)."],
  ["Los sellos son locales. El primer sello de tiempo externo es el depósito en Zenodo del 11 de diciembre de 2026, posterior a los análisis. Los scripts de descarga publicados son versiones limpias, y repetir consultas sobre el OpenAlex vivo reprodujo solo 50–70 % de las trayectorias: la base reproducible son los archivos .json.gz sellados. El texto es un preprint sin revisión por pares.", "Seals are local. The first external timestamp is the Zenodo deposit of 11 December 2026, made after the analyses. The published download scripts are cleaned versions, and repeating queries on live OpenAlex reproduced only 50–70% of the trajectories: the reproducible basis is the sealed .json.gz files. The text is a preprint without peer review."],
];
const TABLA1 = [
  ["México, Chile, Argentina y Colombia (2010+2015)", "Mexico, Chile, Argentina, Colombia (2010+2015)", "602,462", "1.033–1.048", tt("(rango nacional)", "(country range)"), "Se cumple", "Passed"],
  ["12 países medianos (2012)", "12 medium countries (2012)", "226,258", "1.032 [1.020–1.049]", "", "Referencia (sin criterio)", "Reference (no sealed criterion)"],
  ["12 países pequeños (2012)", "12 small countries (2012)", "58,160", "1.021 [0.992–1.050]", "", "Falla por dispersión (IQR = 0.117)", "Failed (dispersion, IQR = 0.117)"],
  ["Prueba A: 14 países (2012)", "Test A: 14 countries (2012)", "77,955", "1.023 [1.001–1.042]", "", "Parcial (7/14 en [0.98, 1.08])", "Partial (7/14 in [0.98, 1.08])"],
  ["Prueba B: muestra mundial (2014)", "Test B: global sample (2014)", "173,500", "1.067 [1.049–1.080]", "", "Confirmada (margen mínimo)", "Confirmed (thin margin)"],
  ["12 países grandes (2014)", "12 large countries (2014)", "259,033", "1.086 [1.053–1.105]", "", "Falla por dispersión (IQR = 0.058)", "Failed (dispersion, IQR = 0.058)"],
  ["12 países grandes (2015, C1 relajado)", "12 large countries (2015, C1 relaxed)", "231,232", "1.073 [1.064–1.078]", "", "Se cumple (también pasa el criterio estricto, 11/12)", "Passed (also passes the strict criterion, 11/12)"],
];
const SELLOS_EN = { "541fba49": "Test A (14 countries, 2012) and prediction H2", "0ceb6911": "Test B (global random sample, 2014)", "8f41dccf": "12 small countries (2012)", "78fe9597": "12 large countries (2014)", "73ace0fd": "12 large countries (2015, C1)" };
function pintarLimites() { $("#lista-limites").innerHTML = LIMITES.map((l) => `<li>${tt(l[0], l[1])}</li>`).join(""); }
function pintarTabla1() {
  const hd = [tt("Muestra (cohorte)", "Sample (cohort)"), tt("n (obs. obra-año)", "n (paper-year obs.)"), tt("β̂ [IC95 %]", "β̂ [95% CI]"), tt("Veredicto sellado", "Sealed verdict")];
  $("#tabla1").innerHTML = `<thead><tr>${hd.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${TABLA1.map((r) => `<tr><th scope="row">${tt(r[0], r[1])}</th><td class="num">${r[2]}${r[0].startsWith("México") ? "*" : ""}</td><td class="num">${r[3]} ${r[4]}</td><td>${tt(r[5], r[6])}</td></tr>`).join("")}</tbody>`;
}
function pintarMetodo() {
  const T = D.resumen.titular;
  const bl = [
    [tt("Datos", "Data"), tt("Trayectorias anuales de citas de OpenAlex (<code>counts_by_year</code>) hasta 2025; 2026 se excluye por estar incompleto. Cuatro cohortes (2010, 2012, 2014 y 2015), 67 países y más de un millón de observaciones obra-año.", "Annual citation trajectories from OpenAlex (<code>counts_by_year</code>) through 2025; 2026 is excluded as incomplete. Four cohorts (2010, 2012, 2014 and 2015), 67 countries and more than one million paper-year observations.")],
    [tt("Estimador", "Estimator"), tt("E[c<sub>t+1</sub> | C<sub>t</sub>] = exp(α<sub>k,t</sub>) · C<sub>t</sub><sup>β</sup>, por pseudoverosimilitud de Poisson con efectos fijos celda × edad (solo disciplina × edad en la muestra mundial), edades 2 a T−2 y C ≥ 3. IC95 % por percentiles de un bootstrap por obras: 1,000 réplicas en la Prueba B; 200 en los demás paneles.", "E[c<sub>t+1</sub> | C<sub>t</sub>] = exp(α<sub>k,t</sub>) · C<sub>t</sub><sup>β</sup>, by Poisson pseudo-maximum likelihood with cell × age fixed effects (field × age only in the world sample), ages 2 to T−2 and C ≥ 3. 95% CI from percentiles of a bootstrap by work: 1,000 replicates in Test B; 200 in the other panels.")],
    [tt("Por qué la edad", "Why age"), tt("Sin efectos fijos de edad, el envejecimiento sesga β a la baja: en 69 celdas de 2012 (n = 226,258) MCO en logaritmos da 0.852, frente a 1.032 [1.020–1.049] con Poisson y efectos fijos celda × edad.", "Without age fixed effects, aging biases β downward: in 69 cells of 2012 (n = 226,258) OLS in logs gives 0.852, versus 1.032 [1.020–1.049] with Poisson and cell × age fixed effects.")],
    [tt("Prerregistro", "Preregistration"), tt("Cada protocolo confirmatorio se selló localmente (SHA-256 y commit de git) antes de descargar sus datos. Todo análisis fuera de esos criterios se marca como exploratorio.", "Each confirmatory protocol was sealed locally (SHA-256 and git commit) before downloading its data. Any analysis outside those criteria is marked exploratory.")],
    [tt("Esta página", "This page"), tt(`Las cifras de las gráficas son las del artículo y su suplemento. Lo que se calcula aquí, al momento, es la comparación de <i>tu</i> artículo con esas elasticidades (datos de OpenAlex vía caché de 7 días) y la ilustración de los gemelos, que es el modelo estimado, no datos observados. La vista «Edad» se recalculó con la muestra mundial sellada (exploratoria, 200 réplicas). Última actualización de los artículos precargados: ver pie de página.`, `The charts show the paper’s and supplement’s figures. What is computed here, on the fly, is the comparison of <i>your</i> paper with those elasticities (OpenAlex data through a 7-day cache) and the twins illustration, which is the fitted model, not observed data. The “Age” view was recomputed from the sealed world sample (exploratory, 200 replicates). Last update of the preloaded papers: see the footer.`)],
  ];
  $("#metodo-grid").innerHTML = bl.map(([h, p]) => `<div class="met-bloque"><h3>${h}</h3><p>${p}</p></div>`).join("");
  const S = D.sellos.sellos.slice(0, 5);
  $("#tabla-sellos").innerHTML = `<thead><tr><th scope="col">${tt("Protocolo confirmatorio", "Confirmatory protocol")}</th><th scope="col">SHA-256</th><th scope="col">commit</th><th scope="col">${tt("Sellado (hora de Ciudad de México)", "Sealed (Mexico City time)")}</th></tr></thead><tbody>${S.map((r) => `<tr><th scope="row">${escapar(tt(r.cubre, SELLOS_EN[r.prefijo]))}</th><td><code>${r.prefijo}…</code> <button type="button" class="boton-sec chico" data-hash="${r.sha256}">${tt("Copiar", "Copy")}</button></td><td><code>${r.commit}</code></td><td class="num">${r.sellado}</td></tr>`).join("")}</tbody>`;
  $$("[data-hash]").forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.hash); toast(tt("Sello copiado", "Seal copied")); } catch { prompt("SHA-256", b.dataset.hash); } }));
}
const DOI_ART = "10.5281/zenodo.25098683", DOI_DAT = "10.5281/zenodo.25098685";
const ZB = `https://zenodo.org/records/25098683/files/`;
function pintarEnlaces() {
  const T = D.resumen.titular;
  const li = [
    `<a href="https://doi.org/${DOI_ART}">${tt("Preprint (DOI)", "Preprint (DOI)")} · doi:${DOI_ART}</a>`,
    `<a href="${ZB}${tt("MANUSCRITO_ES.pdf", "MANUSCRITO_EN.pdf")}?download=1">${tt("Manuscrito (PDF, español)", "Manuscript (PDF, English)")}</a> · <a href="${ZB}${tt("MANUSCRITO_EN.pdf", "MANUSCRITO_ES.pdf")}?download=1">${tt("English version", "Versión en español")}</a>`,
    `<a href="${ZB}${tt("SUPLEMENTO_ES.pdf", "SUPLEMENTO_EN.pdf")}?download=1">${tt("Suplemento (PDF, español)", "Supplement (PDF, English)")}</a> · <a href="${ZB}${tt("SUPLEMENTO_EN.pdf", "SUPLEMENTO_ES.pdf")}?download=1">${tt("English version", "Versión en español")}</a>`,
    `<a href="https://doi.org/${DOI_DAT}">${tt("Datos, preregistros, código y verificador (DOI)", "Data, preregistrations, code and verifier (DOI)")} · doi:${DOI_DAT}</a> · <code>SHA256SUMS.txt</code> · <code>verificar_sellos.py</code>`,
    `<a href="${BASE}/datos/resumen.json">${tt("Datos de esta página (JSON)", "This page’s data (JSON)")}</a> · <a href="https://github.com/incierto91/azarografia/tree/main/sitio_v2">${tt("Código del sitio", "Site code")}</a>`,
  ];
  $("#enlaces").innerHTML = li.map((x) => `<li>${x}</li>`).join("");
  $("#b-ver").onclick = async () => { const t = $("#ver-cmd").textContent; try { await navigator.clipboard.writeText(t); toast(tt("Copiado", "Copied")); } catch { prompt("", t); } };
  $("#pie-metodo").textContent = tt(`Cifra principal: ${ficha(T)}; muestra aleatoria mundial, cohorte 2014; IC95 % con ${nf(T.bootstrap)} réplicas bootstrap por obras; protocolo sellado (SHA-256 ${T.sello.slice(0, 8)}…) antes de descargar los datos.`,
    `Headline figure: ${ficha(T)}; world random sample, 2014 cohort; 95% CI from ${nf(T.bootstrap)} bootstrap replicates by work; protocol sealed (SHA-256 ${T.sello.slice(0, 8)}…) before downloading the data.`);
  const E = D.estado, f = new Date(E.version_datos + "T12:00:00"), fe = D.ejemplos?.actualizado ? new Date(D.ejemplos.actualizado) : null;
  const fmt = (d) => d.toLocaleDateString(L === "en" ? "en-US" : "es-MX", { day: "numeric", month: "long", year: "numeric" });
  $("#pie-actualizado").textContent = tt(`Cifras del artículo: versión del 11 de diciembre de 2026 (v1). Artículos clásicos precargados: actualizados el ${fe ? fmt(fe) : "—"} (refresco semanal programado en el servidor; los demás se consultan a OpenAlex al momento). Datos de la página: ${fmt(f)}.`,
    `Paper figures: version of 11 December 2026 (v1). Preloaded classic papers: updated ${fe ? fmt(fe) : "—"} (weekly refresh scheduled on the server; any other paper is fetched from OpenAlex on request). Page data: ${fmt(f)}.`);
  $("#previos").href = L === "en" ? "/en/mexico/" : "/mexico/";
}
const BIB = (o, l) => o === "art"
  ? `@misc{montiel2026beta,\n  author    = {Montiel, Mauricio},\n  title     = {${l === "en" ? "An apparent cumulative-advantage exponent near 1 in scientific citations: preregistered evidence from 67 countries" : "Un exponente aparente de ventaja acumulada cercano a 1 en las citas científicas: evidencia prerregistrada de 67 países"}},\n  year      = {2026},\n  month     = dec,\n  publisher = {Zenodo},\n  doi       = {${DOI_ART}},\n  url       = {https://doi.org/${DOI_ART}},\n  note      = {Preprint, not peer reviewed}\n}`
  : `@dataset{montiel2026betadata,\n  author    = {Montiel, Mauricio},\n  title     = {Sealed data, preregistrations and code for: An apparent cumulative-advantage exponent near 1 in scientific citations},\n  year      = {2026},\n  month     = dec,\n  version   = {1.0.0},\n  publisher = {Zenodo},\n  doi       = {${DOI_DAT}},\n  url       = {https://doi.org/${DOI_DAT}}\n}`;
const APA = (o, l) => o === "art"
  ? `Montiel, M. (2026). ${l === "en" ? "An apparent cumulative-advantage exponent near 1 in scientific citations: Preregistered evidence from 67 countries" : "Un exponente aparente de ventaja acumulada cercano a 1 en las citas científicas: evidencia prerregistrada de 67 países"} [Preprint]. Zenodo. https://doi.org/${DOI_ART}`
  : `Montiel, M. (2026). Sealed data, preregistrations and code for: An apparent cumulative-advantage exponent near 1 in scientific citations (Version 1.0.0) [Data set]. Zenodo. https://doi.org/${DOI_DAT}`;
let citaFmt = "apa", citaObj = "art";
function pintarCita() {
  $("#cita-txt").textContent = (citaFmt === "apa" ? APA : BIB)(citaObj, L);
  $("#b-cita-doi").href = "https://doi.org/" + (citaObj === "art" ? DOI_ART : DOI_DAT); $("#b-cita-doi").textContent = "doi:" + (citaObj === "art" ? DOI_ART : DOI_DAT);
}

/* ---------- Idioma ---------- */
function rutaOtroIdioma() {
  const m = location.pathname.match(/\/(?:articulo|paper)\/(W\d+)/i);
  return m ? (L === "en" ? "/articulo/" : "/en/paper/") + m[1].toUpperCase() + "/" : (L === "en" ? "/" : "/en/");
}
function aplicarIdioma() {
  document.documentElement.lang = L;
  $$("[data-t]").forEach((e) => { const k = e.dataset.t; const v = t(k); if (v.includes("<")) e.innerHTML = v; else e.textContent = v; });
  const es = $('#idioma a[data-lang="es"]'), en = $('#idioma a[data-lang="en"]');
  const base = location.pathname.match(/\/(?:articulo|paper)\/(W\d+)/i);
  es.href = base ? "/articulo/" + base[1].toUpperCase() + "/" : "/"; en.href = base ? "/en/paper/" + base[1].toUpperCase() + "/" : "/en/";
  es.toggleAttribute("aria-current", L === "es"); en.toggleAttribute("aria-current", L === "en");
  $("#marca").href = RUTA[L].inicio;
  $$("#secciones a").forEach((a) => (a.href = (base ? RUTA[L].inicio : "") + a.getAttribute("href").replace(/^.*#/, "#")));
  document.title = `${t("titulo")} · Azarografía`;
  if (D.resumen) pintarTodo(false);
}
function pintarTodo(animar) {
  pintarHero(); pintarGemelos(animar); pintarNivel(); pintarTabla1(); pintarRechazos(); pintarBoveda(); pintarLimites(); pintarMetodo(); pintarEnlaces(); pintarCita(); pintarChips();
  const sel = $(".opcion[aria-pressed=true]"); if (sel) reto(+sel.dataset.x);
  if (obraActual) pintarObra(obraActual);
}
function pintarChips() {
  $("#chips").innerHTML = ""; (D.ejemplos?.ejemplos || []).forEach((e) => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = e.etiqueta[L]; b.onclick = () => cargarObra(e.id); $("#chips").append(b); });
}

/* ---------- Arranque ---------- */
async function iniciar() {
  $$("[data-t]").forEach((e) => (ES[e.dataset.t] = e.innerHTML.trim()));
  const nombres = ["resumen", "disciplinas", "paises", "edad", "gemelos", "prediccion", "estado", "alfas", "sellos"];
  const r = await Promise.all(nombres.map((n) => fetch(`${BASE}/datos/${n}.json`).then((x) => x.json())));
  nombres.forEach((n, i) => (D[n] = r[i]));
  D.ejemplos = await fetch(`${BASE}/api/ejemplos`).then((x) => (x.ok ? x.json() : null)).catch(() => null) || await fetch(`${BASE}/datos/ejemplos.json`).then((x) => x.json());
  aplicarIdioma();
  // eventos
  $$(".cita-tabs [data-cita]").forEach((b) => (b.onclick = () => { citaFmt = b.dataset.cita; $$(".cita-tabs [data-cita]").forEach((x) => x.setAttribute("aria-selected", x === b)); pintarCita(); }));
  $$(".cita-tabs [data-obj]").forEach((b) => (b.onclick = () => { citaObj = b.dataset.obj; $$(".cita-tabs [data-obj]").forEach((x) => x.setAttribute("aria-selected", x === b)); pintarCita(); }));
  $("#b-cita").onclick = async () => { const tx = $("#cita-txt").textContent; try { await navigator.clipboard.writeText(tx); toast(tt("Cita copiada", "Citation copied")); } catch { prompt("", tx); } };
  ["#r-inicio", "#r-extra"].forEach((s) => $(s).addEventListener("input", () => pintarGemelos(false)));
  $("#b-repetir").onclick = () => pintarGemelos(true);
  $$(".opcion").forEach((b) => (b.onclick = () => reto(+b.dataset.x)));
  $("#buscador").addEventListener("submit", (e) => { e.preventDefault(); buscar($("#q").value); });
  $$(".pestanas button[data-vista]").forEach((b) => (b.onclick = () => { vistaActual = b.dataset.vista; $$(".pestanas button[data-vista]").forEach((x) => x.setAttribute("aria-selected", x === b)); pintarNivel(); }));
  $("#q-pais").addEventListener("input", pintarNivel);
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => pintarTodo(false), 150); });
  addEventListener("popstate", () => { const m = location.pathname.match(/\/(?:articulo|paper)\/(W\d+)/i); if (m) cargarObra(m[1].toUpperCase(), false); else $("#obra").hidden = true; });
  const m = location.pathname.match(/\/(?:articulo|paper)\/(W\d+)/i); if (m) cargarObra(m[1].toUpperCase(), false);
  pintarGemelos(true);
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", iniciar) : iniciar();
})();
