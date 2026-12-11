"""Construye los datos estáticos de Azarografía v2 desde una instantánea pública del sitio vigente (v1.4.2).
Entradas: fuente/ (copia de https://azarografia.com/datos/*: nucleo, lazy, veredicto, vn/a, vn/o, resumen, pulso).
Salida: public/datos/v2/  (versionado por fecha de datos).  No llama a OpenAlex: reusa datos ya publicados.
Regla: no se calcula ninguna cifra nueva sin sello; solo se reorganiza lo publicado y se cuentan conteos descriptivos."""
import json, os, glob, math, collections, datetime, shutil, unicodedata
F = os.path.join(os.path.dirname(__file__), "..", "fuente")
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "datos", "v2")
os.makedirs(OUT + "/p", exist_ok=True); os.makedirs(OUT + "/t", exist_ok=True)
L = lambda n: json.load(open(os.path.join(F, n)))
d, lz, ver, vn, res, pul = L("datos_nucleo.json"), L("datos_lazy.json"), L("datos_veredicto.json"), L("datos_vn_a.json"), L("datos_resumen.json"), L("datos_pulso.json")
vno = {}
for f in sorted(glob.glob(F + "/vn_o/*.json")): vno.update(json.load(open(f)))
N = d["nodes"]; tit, ven, doi = lz["nt"]; g = lz["g"]; auth, P, pa, inst = d["auth"], d["P"], d["pa"], d["inst"]
temas = d["clT"][0]; Y0 = d["Y0"]; fecha = d["meta"]["fecha"]; version = d["meta"]["version"]
dump = lambda obj, path: json.dump(obj, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
shard = lambda ident: int(ident[1:]) % 64
def r3(x): return None if x is None else round(float(x), 3)

# ---------- personas ----------
obras_de = collections.defaultdict(list)
for i, nd in enumerate(N):
    for a in nd[6]: obras_de[pa[a]].append(i)
aid_p = lambda p: auth[P[p][1][0]][0]
def vn_de(p):
    for a in P[p][1]:
        e = vn["a"].get(auth[a][0])
        if e: return e
    return None
def top_twin(p, e):
    w = (e or {}).get("top")
    if w and vno.get(w, {}).get("g") and len(vno[w]["g"]) == 3: return w
    best, bc = None, -1
    tp = vn.get("tp", {})
    for q in [p]:
        n = tp.get(str(q))
        if n is None: continue
        w = "W" + str(n); i = widx.get(w)
        c = N[i][4] if i is not None else -1
        if c > bc and vno.get(w, {}).get("g") and len(vno[w]["g"]) == 3: best, bc = w, c
    return best
widx = {nd[9]: i for i, nd in enumerate(N)}
pshards = collections.defaultdict(dict); buscar_p = []
for p, row in enumerate(P):
    name, aids, orcid = row[0], row[1], row[2]
    A = aid_p(p); ws = sorted(obras_de[p], key=lambda i: -N[i][4])
    insts = [inst[k][2] or inst[k][1] for k in row[5]][:3] if row[5] else []
    instsL = [inst[k][1] for k in row[5]][:3] if row[5] else []
    e = vn_de(p); tw = top_twin(p, e)
    ent = {"n": name, "o": orcid or None, "i": instsL, "nw": len(ws), "c": int(sum(N[i][4] for i in ws)),
           "w": [[N[i][9], tit[i], N[i][1], N[i][4], (ver["v"][i] if ver["v"][i] != " " else "")] for i in ws[:40]],
           "v": ver["p"].get(A), "vn": e}
    if tw:
        o = vno[tw]; ent["tw"] = {"w": tw, "t": tit[widx[tw]], "c": o["c"], "b": o["b"], "n": o["n"], "g": o["g"]}
    pshards[shard(A)][A] = ent
    for a in aids[1:]:
        pshards[shard(auth[a][0])][auth[a][0]] = {"=": A}
    buscar_p.append([A, name, orcid or "", insts[0] if insts else "", len(ws), ent["c"]])
for k, v in pshards.items(): dump(v, f"{OUT}/p/{k:02d}.json")

# ---------- trabajos ----------
pjG, pjg = lz["pjG"], lz["pjg"]
tshards = collections.defaultdict(dict); buscar_t = []
for i, nd in enumerate(N):
    W = nd[9]; s = d["ser"][i]
    autores = []
    for a in nd[6][:12]:
        p = pa[a]; autores.append([aid_p(p), P[p][0]])
    gi = {"n": g["n"][i], "p10": g["p10"][i], "p50": g["p50"][i], "p90": g["p90"][i], "pct": g["pct"][i]} if g["l"][i] >= 0 else None
    pj = None
    if lz["pj"][i] is not None and pjg[i] is not None and pjg[i] >= 0:
        G = pjG[pjg[i]]; pj = {"p": lz["pj"][i], "sub": G[0], "y": G[1], "tipo": G[2], "n": G[3]}
    ent = {"t": tit[i], "y": nd[1], "v": ven[i] or None, "d": doi[i] or None, "c": nd[4], "a": autores, "na": len(nd[6]),
           "s": [[Y0 + s[k], s[k + 1]] for k in range(0, len(s), 2)], "g": gi,
           "vr": [ver["v"][i], ver["lo"][i], ver["hi"][i]] if ver["v"][i] != " " else None,
           "pj": pj, "tema": temas[d["ct"][i]] if d["ct"][i] < len(temas) else None, "o": vno.get(W)}
    tshards[shard(W)][W] = ent
    buscar_t.append([W, tit[i], nd[1], doi[i] or "", nd[4]])
for k, v in tshards.items(): dump(v, f"{OUT}/t/{k:02d}.json")

dump(buscar_p, f"{OUT}/buscar_p.json")
dump([[w, (t[:110] + "…") if len(t) > 111 else t, y, dd.replace("https://doi.org/", ""), c] for w, t, y, dd, c in buscar_t], f"{OUT}/buscar_t.json")

# ---------- mapa 3D (posiciones publicadas del mapa; z = capa por tema, como en el sitio vigente) ----------
p1 = d["p1"]; nT = len(temas)
xs = [round(p1[2 * i]) for i in range(len(N))]; ys = [round(p1[2 * i + 1]) for i in range(len(N))]
zs = [round(-450 + 900 * d["ct"][i] / (nT - 1)) for i in range(len(N))]
dump({"x": xs, "y": ys, "z": zs, "t": d["ct"], "c": [nd[4] for nd in N], "w": [nd[9] for nd in N], "temas": temas,
      "metodo": d["layout_meta"]["metodo"], "n": len(N), "fecha": fecha}, f"{OUT}/mapa.json")

# ---------- Hecho en México (conteos descriptivos del mapa publicado) ----------
inst_w = collections.Counter(); inst_c = collections.Counter(); inst_p = collections.Counter()
for p, row in enumerate(P):
    for k in set(row[5] or []): inst_p[k] += 1
for i, nd in enumerate(N):
    ks = set()
    for a in nd[6]: ks.update(P[pa[a]][5] or [])
    for k in ks: inst_w[k] += 1; inst_c[k] += nd[4]
top_inst = [{"id": inst[k][0], "nombre": inst[k][1], "corto": inst[k][2], "trabajos": inst_w[k], "citas": inst_c[k], "personas": inst_p[k]} for k, _ in inst_w.most_common(15)]
tem_w = collections.Counter(d["ct"]); tem_c = collections.Counter()
for i, nd in enumerate(N): tem_c[d["ct"][i]] += nd[4]
por_anio = collections.Counter(nd[1] for nd in N)
rig = d["rigor"]
hecho = {"fecha": fecha, "version": version, "n_trabajos": len(N), "n_personas": len(P),
  "instituciones": top_inst, "temas": [{"tema": temas[k], "trabajos": tem_w[k], "citas": tem_c[k]} for k in range(nT)],
  "por_anio": [[y, por_anio[y]] for y in range(1990, int(fecha[:4]) + 1)],
  "mundial": {"todos": rig["percentil_mundial_articulos_todos"], "d2005_2014": rig["percentil_mundial_articulos_2005_2014"]},
  "concentracion": rig["concentracion_mx"], "ventaja_temprana": rig["ventaja_temprana"], "pulso": pul}
dump(hecho, f"{OUT}/hecho.json")

# ---------- Gemelos de la semana: obras que pasan «Contra las probabilidades» (recalibrado) y tienen 3 gemelos con nombre ----------
pool = []
for W, o in vno.items():
    i = widx.get(W)
    if i is None or not o.get("g") or len(o["g"]) != 3: continue
    if 1 - o["x"] <= 0.10 and N[i][1] <= int(fecha[:4]) - 10 and N[i][4] >= 20: pool.append(W)
pool.sort(key=lambda w: int(w[1:]))
dump({"pool": pool, "inicio": "2026-01-05", "regla_es": "Obras de 10 años o más con al menos 20 citas que pasan «Contra las probabilidades» (10 % superior frente a obras comparables, recalibrado) y tienen tres gemelos con nombre. Cambia cada lunes; el orden es fijo y público.",
      "regla_en": "Works aged 10+ with at least 20 citations that pass “Against the odds” (top 10 % vs comparable works, recalibrated) and have three named twins. Changes every Monday; the order is fixed and public."}, f"{OUT}/semana.json")

# ---------- inicio ----------
cif = {c["nombre"]: c for c in res["cifras"]}
inicio = {"fecha": fecha, "version": version, "n_trabajos": len(N), "n_personas": len(P),
  "cifras": res["cifras"], "veredicto": res["veredicto"], "cal_vn": vn["meta"]["cal"], "mundos": vn["meta"]["mundos"], "vnmeta": {k: v for k, v in vn["meta"].items() if k != "cal"},
  "rigor_gemelos": rig["gemelos"], "concentracion": rig["concentracion_mx"], "ventaja_temprana": rig["ventaja_temprana"],
  "dois": {"articulo": "10.5281/zenodo.24880514", "datos": "10.5281/zenodo.24880516", "mil_vidas": "10.5281/zenodo.24900946",
           "beta": "10.5281/zenodo.25098683", "beta_datos": "10.5281/zenodo.25098685"},
  "construido": datetime.datetime.now().astimezone().isoformat(timespec="seconds"), "semana_n": len(pool)}
dump(inicio, f"{OUT}/inicio.json")
print("listo", len(P), len(N), "pool semana", len(pool), "autores con vn", sum(1 for s in pshards.values() for e in s.values() if e.get("vn")))

# ---------- extras: ejemplos de búsqueda y mapa reducido para la portada ----------
import random
con_orcid = sorted([b for b in buscar_p if b[2]], key=lambda b: -b[5])
ej_obra = max(range(len(N)), key=lambda i: N[i][4] if doi[i] else -1)
inicio["ejemplos"] = {"persona": con_orcid[0][1], "orcid": con_orcid[0][2].replace("https://orcid.org/", ""), "doi": doi[ej_obra].replace("https://doi.org/", "")}
dump(inicio, f"{OUT}/inicio.json")
rnd = random.Random(2026); idx = sorted(set([i for i in range(len(N)) if N[i][4] >= 40] + rnd.sample(range(len(N)), 5000)))
dump({k: [m[i] for i in idx] for k, m in {"x": xs, "y": ys, "z": zs, "t": d["ct"], "c": [nd[4] for nd in N]}.items()}, f"{OUT}/mapa_mini.json")
print("ejemplos", inicio["ejemplos"], "mini", len(idx))
