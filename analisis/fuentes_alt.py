"""Fuentes abiertas alternativas: tabla maestra deduplicada (fuente por campo), cobertura, concordancia y robustez.
Salidas: ../datos/tabla_maestra.csv, ../datos/fuentes_alternativas.json"""
import json,csv,sys,os,collections,urllib.request,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),".."));import campo as CP
SCC=CP.PAIS.get("scielo_coleccion","")
from scipy.stats import spearmanr
sys.path.insert(0,"/workspace/incierto-ideas/mapa-azar/datos")
from csn import analisis
rng=np.random.default_rng(7)
U=json.load(open("../datos/universo.json")); SRC={s["id"]:s for s in json.load(open("../datos/fuentes.json"))}
S2=json.load(open("../descarga/fuentes/s2_batch.json"))
CR={x["id"].split("/")[-1]:x for x in json.load(open("../datos/crossref_muestra.json")) if isinstance(x.get("cr"),int)}
D=json.load(open("../datos/sitio_datos.json")); pos={n[9]:i for i,n in enumerate(D["nodes"])} if len(D["nodes"][0])>9 else {}
# SciELO México (ArticleMeta, abierta, sin clave)
sc_file=f"../descarga/fuentes/scielo_{SCC}.json"
if not os.path.exists(sc_file):
    j=json.load(urllib.request.urlopen("https://articlemeta.scielo.org/api/v1/journal/identifiers/?collection="+SCC+"&limit=1000",timeout=60))
    json.dump([o["code"] for o in j["objects"]],open(sc_file,"w"))
SCI=set(json.load(open(sc_file)))
def issns(w):
    s=((w.get("primary_location") or {}).get("source") or {})
    return set([s.get("issn_l")]+(s.get("issn") or []))-{None}
rows=[];oa=[];s2=[];yrs=[];ty=[]
for w in U:
    wid=w["id"].split("/")[-1];doi=(w.get("doi") or "").replace("https://doi.org/","")
    s=S2.get(wid) or {};c=CR.get(wid);src=((w.get("primary_location") or {}).get("source") or {})
    insci=bool(issns(w)&SCI)
    r={"openalex_id":wid,"doi":doi,"titulo":(w.get("title") or "")[:300],"anio":w["publication_year"],"tipo":w["type"],"revista":src.get("display_name") or "",
       "en_scielo_mex":int(insci),"citas_openalex":w["_citas_max"],"citas_semantic_scholar":s.get("citationCount",""),"citas_influyentes_s2":s.get("influentialCitationCount",""),
       "referencias_openalex":len(w["referenced_works"]),"referencias_s2":s.get("referenceCount",""),"anio_s2":s.get("year",""),"citas_crossref_muestra":c["cr"] if c else "",
       "s2_paperId":s.get("paperId",""),
       "fuente_titulo_anio_tipo_autores":"OpenAlex","fuente_citas":"OpenAlex (oficial); Semantic Scholar y Crossref como contraste"}
    rows.append(r)
    if s.get("citationCount") is not None: oa.append(w["_citas_max"]);s2.append(s["citationCount"]);yrs.append(w["publication_year"]);ty.append(w["type"])
with open("../datos/tabla_maestra.csv","w",newline="") as f:
    wr=csv.DictWriter(f,fieldnames=list(rows[0].keys()));wr.writeheader();wr.writerows(rows)
oa=np.array(oa,float);s2=np.array(s2,float);yrs=np.array(yrs)
ndoi=sum(1 for r in rows if r["doi"]);nq=len(S2);nm=len(oa)
def boot(f,n,B=1000):
    v=[f(rng.integers(0,n,n)) for _ in range(B)];return [float(np.percentile(v,2.5)),float(np.percentile(v,97.5))]
rat=lambda ix:np.sum(s2[ix])/max(1,np.sum(oa[ix]))
sp=spearmanr(oa,s2).correlation
both=(oa>0)|(s2>0); lr=np.log1p(s2[both])-np.log1p(oa[both])
dec={}
for a,b in [(1980,1999),(2000,2009),(2010,2016),(2017,2026)]:
    m=(yrs>=a)&(yrs<=b)
    if m.sum()>30: dec[f"{a}-{b}"]={"n":int(m.sum()),"spearman":float(spearmanr(oa[m],s2[m]).correlation),"razon_s2_oa":float(s2[m].sum()/oa[m].sum())}
# top 10% concordancia
t_oa=oa>=np.percentile(oa,90);t_s2=s2>=np.percentile(s2,90)
R={"semantic_scholar":{"acceso":"API pública /graph/v1/paper/batch sin clave (con límites 429; reintentos)","consultados_doi":nq,"universo_con_doi":ndoi,"universo":len(rows),
     "encontrados":nm,"cobertura_sobre_doi":nm/ndoi,"cobertura_sobre_universo":nm/len(rows),
     "spearman":float(sp),"spearman_IC95":boot(lambda ix:spearmanr(oa[ix],s2[ix]).correlation,nm,300),
     "razon_citas_s2_oa":float(rat(np.arange(nm))),"razon_IC95":boot(rat,nm),
     "mediana_dif_log":float(np.median(lr)),"coincidencia_top10":float((t_oa&t_s2).sum()/t_oa.sum()),"por_periodo":dec,
     "ceros_oa_con_citas_s2":float(np.mean(s2[oa==0]>0)),"ceros_s2_con_citas_oa":float(np.mean(oa[s2==0]>0))}}
# robustez CSN con citas S2 (todos los trabajos con S2) y comparación OpenAlex en el mismo subconjunto
H=lambda v:{str(k):int(c) for k,c in collections.Counter(v.astype(int)).items()}
def res(a):return {k:a.get(k) for k in ("alpha","alpha_ic95","xmin","n_cola","gof_p")}|{"lognormal_R":a["comparacion"]["lognormal"]["R"],"lognormal_p":a["comparacion"]["lognormal"]["p"],
   "corte_p":(a["comparacion"].get("potencia_con_corte") or {}).get("p")}
R["robustez_csn"]={"s2":res(analisis(H(s2),reps_boot=200,reps_gof=200,seed=11)),"openalex_mismo_subconjunto":res(analisis(H(oa),reps_boot=200,reps_gof=200,seed=12)),"n":nm}
for f in ("s2","oa_s2"):
    p="../datos/gemelos_"+f+".json"
    if os.path.exists(p):R.setdefault("robustez_gemelos",{})[f]=json.load(open(p))["edad10"]
# concentración con S2
def conc(v):
    v=np.sort(v)[::-1];t=v.sum();n=len(v);return {"top1":float(v[:max(1,n//100)].sum()/t),"top10":float(v[:max(1,n//10)].sum()/t)}
R["robustez_concentracion"]={"s2":conc(s2),"openalex_mismo_subconjunto":conc(oa)}
# SciELO
insci=[r for r in rows if r["en_scielo_mex"]];jr=collections.Counter(r["revista"] for r in insci)
R["scielo_mexico"]={"acceso":"ArticleMeta API pública, sin clave","revistas_coleccion_mex":len(SCI),"revistas_en_universo":len(jr),"trabajos_universo_en_scielo_mex":len(insci),
   "frac_universo":len(insci)/len(rows),"principales":jr.most_common(12),
   "nota":"Las revistas SciELO "+CP.PAIS["nombre"]+" que publican "+CP.CAMPO["corto"]+" ya están en OpenAlex; SciELO no ofrece conteos de citas comparables, se usa para medir cobertura."}
R["crossref"]={"acceso":"API REST pública (polite pool con mailto), sin clave","n_muestra":len(CR)}
R["citec_repec"]={"acceso":"API pública citec.repec.org/api/plain/<handle> sin clave; IDEAS HTML accesible","estado":"probada; falta un mapeo DOI→handle RePEc abierto y masivo (RePEc no lo publica como archivo), por eso no se integró a escala"}
R["redalyc"]={"estado":"bloqueada: el OAI-PMH respondió 404 en ambas URL documentadas; no se intentaron rutas no documentadas"}
R["snii"]={"estado":"no disponible: no se encontró una lista pública descargable del SNII/SECIHTI (página del SNI 404; datos.gob.mx sin el conjunto); no se usó ninguna fuente que pida registro"}
S=R["semantic_scholar"];C=R["robustez_csn"];G=R.get("robustez_gemelos",{})
R["tabla_sitio"]=[
 ["Semantic Scholar",f"{nm:,} de {ndoi:,} trabajos con DOI ({100*S['cobertura_sobre_doi']:.0f}%)",f"Spearman {S['spearman']:.2f}; S2 cuenta {S['razon_citas_s2_oa']:.2f}× las citas de OpenAlex [{S['razon_IC95'][0]:.2f}, {S['razon_IC95'][1]:.2f}]; {100*S['coincidencia_top10']:.0f}% del 10% superior coincide",
   f"α = {C['s2']['alpha']:.2f} (OpenAlex en el mismo subconjunto: {C['openalex_mismo_subconjunto']['alpha']:.2f})"+(f"; gemelos: {100*G['s2']['frac_no_explicada']:.0f}% no explicado ({100*G['oa_s2']['frac_no_explicada']:.0f}% con OpenAlex)" if G else "")],
 ["Crossref",f"muestra estratificada de {len(CR)} trabajos","ver Tabla 2","—"],
 ["SciELO "+CP.PAIS["nombre"],f"{len(jr)} de {len(SCI)} revistas de la colección; {len(insci):,} trabajos ({100*len(insci)/len(rows):.0f}% del universo)","sin conteos de citas comparables","—"],
 ["CitEc (RePEc)","API probada","sin mapeo masivo DOI→RePEc","—"],
 ["Redalyc","OAI-PMH responde 404","—","—"],
 ["SNII (SECIHTI)","sin lista pública descargable","—","—"]]
json.dump(R,open("../datos/fuentes_alternativas.json","w"),ensure_ascii=False,indent=1,default=float)
print(json.dumps({k:R[k] for k in ("semantic_scholar","robustez_csn","robustez_concentracion")},indent=1,ensure_ascii=False,default=float)[:3500]);print(R["scielo_mexico"]["revistas_en_universo"],R["scielo_mexico"]["trabajos_universo_en_scielo_mex"])
