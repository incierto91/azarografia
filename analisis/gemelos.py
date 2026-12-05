"""Artículos gemelos: comparación con pares ex ante. Salida ../datos/gemelos.json y npz."""
import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,numpy as np,collections,re
import os
FUENTE=os.environ.get("GEM_FUENTE","")   # "" = OpenAlex (oficial); "s2" o "oa_s2" = robustez en el subconjunto con Semantic Scholar
F=json.load(open("../datos/universo.json"))
if FUENTE:
    S2=json.load(open("../descarga/fuentes/s2_batch.json"))
    F=[w for w in F if (S2.get(w["id"].split("/")[-1]) or {}).get("citationCount") is not None]
    if FUENTE=="s2":
        for w in F: w["_citas_max"]=S2[w["id"].split("/")[-1]]["citationCount"]
N=len(F)
SRC={s["id"]:s for s in json.load(open("../datos/fuentes.json"))}
c=np.array([w["_citas_max"] for w in F],float); L=np.log1p(c)
py=np.array([w["publication_year"] for w in F])
def sid(w): return ((w.get("primary_location") or {}).get("source") or {}).get("id")
src=[sid(w) for w in F]
# nivel de revista ex ante: 2yr_mean_citedness global de OpenAlex (cuartiles dentro del universo)
mc=np.array([ (SRC.get(s,{}).get("summary_stats") or {}).get("2yr_mean_citedness",np.nan) if s else np.nan for s in src])
q=np.full(N,-1)
okq=~np.isnan(mc); cuts=np.nanpercentile(mc[okq],[25,50,75]); q[okq]=np.searchsorted(cuts,mc[okq])
team=np.array([min(len(w["authorships"]),4) for w in F])
nref=np.array([len(w["referenced_works"]) for w in F]); rb=np.digitize(nref,[1,10,25,50])
lang=np.array([0 if w["language"]=="es" else 1 if w["language"]=="en" else 2 for w in F])
typ=np.array([{"article":0,"review":0,"book-chapter":1,"book":1,"preprint":2,"dissertation":3}.get(w["type"],4) for w in F])
intl=np.array([1 if any(i.get("country_code") not in (None,CP.CC) for a in w["authorships"] for i in a["institutions"]) else 0 for w in F])
sub=[((w.get("primary_topic") or {}).get("subfield") or {}).get("id","") for w in F]
top=[((w.get("primary_topic") or {}).get("id","")) for w in F]
# niveles de emparejamiento (de más estricto a más laxo); cada uno es una clave
def keys(i):
    y=py[i]
    return [("A",src[i],y,team[i],rb[i]) if src[i] else None,
            ("B",src[i],y//2,typ[i]) if src[i] else None,
            ("C",q[i],y,top[i],team[i],lang[i],typ[i]),
            ("D",q[i],y//2,sub[i],lang[i],typ[i],rb[i]),
            ("E",q[i],y//3,sub[i],typ[i])]
MINN=10
idx=[collections.defaultdict(list) for _ in range(5)]
K=[keys(i) for i in range(N)]
for i in range(N):
    for l in range(5):
        if K[i][l] is not None: idx[l][K[i][l]].append(i)
lvl=np.full(N,-1); tw_n=np.zeros(N,int); p10=np.zeros(N); p50=np.zeros(N); p90=np.zeros(N); pct=np.zeros(N); loo=np.zeros(N)
for i in range(N):
    for l in range(5):
        k=K[i][l]
        if k is None: continue
        g=idx[l][k]
        if len(g)-1>=MINN:
            o=np.array([j for j in g if j!=i]); v=c[o]
            lvl[i]=l; tw_n[i]=len(o); p10[i],p50[i],p90[i]=np.percentile(v,[10,50,90])
            pct[i]=((v<c[i]).sum()+0.5*(v==c[i]).sum())/len(v); loo[i]=np.log1p(v).mean(); break
ok=lvl>=0
# varianza no explicada por las características ex ante (predicción con la media de gemelos, sin el propio artículo)
sel=ok&(py<=2016)   # edad >= 10 años
res=L[sel]-loo[sel]; R2=1-np.mean(res**2)/np.var(L[sel])
# también por regresión lineal simple de L sobre loo (calibrada)
b=np.polyfit(loo[sel],L[sel],1); R2c=1-np.var(L[sel]-np.polyval(b,loo[sel]))/np.var(L[sel])
ratio=(p90[sel]+1)/(p10[sel]+1)
out={"n_con_gemelos":int(ok.sum()),"n_sin_gemelos":int((~ok).sum()),"niveles":{ "ABCDE"[l]:int((lvl==l).sum()) for l in range(5)},
  "edad10":{"n":int(sel.sum()),"R2_media_gemelos":float(R2),"R2_calibrado":float(R2c),"frac_no_explicada":float(1-R2c),
            "ratio_p90_p10_mediana":float(np.median(ratio)),"ratio_p90_p10_p25_p75":[float(np.percentile(ratio,25)),float(np.percentile(ratio,75))],
            "frac_gemelos_cero_a_mas_de_20":float(np.mean((p10[sel]==0)&(p90[sel]>=20)))},
  "definicion":"Gemelos: trabajos iguales en lo que se ve al publicar. Cada trabajo queda en el nivel más estricto donde tiene al menos 10. A: misma revista, mismo año, mismo número de autores (1, 2, 3, 4+) y mismo rango de referencias (0, 1-9, 10-24, 25-49, 50+). B: misma revista, mismo bienio, mismo tipo de documento. C: mismo cuartil de revista (impacto a 2 años de OpenAlex, actual), mismo año, mismo tema, número de autores, idioma y tipo. D: mismo cuartil, bienio, subcampo, idioma, tipo y rango de referencias. E: mismo cuartil, trienio, subcampo y tipo. Tipo: artículo o reseña / capítulo o libro / preprint / tesis / otro. Idioma: es / en / otro."}
if FUENTE:
    json.dump(out,open("../datos/gemelos_"+FUENTE+".json","w"),indent=1,ensure_ascii=False); raise SystemExit
# «un gemelo con otro destino» (para la red 3D): el gemelo del mismo grupo con el destino más opuesto
otro=np.full(N,-1); grupo_de=np.full(N,-1); grupos=[]
for i in range(N):
    if lvl[i]<0: continue
    g=[j for j in idx[lvl[i]][K[i][lvl[i]]] if j!=i]; v=c[g]
    otro[i]=g[int(np.argmin(v))] if c[i]>=np.median(v) else g[int(np.argmax(v))]
np.savez_compressed("../datos/gemelos.npz",lvl=lvl,n=tw_n,p10=p10,p50=p50,p90=p90,pct=pct,loo=loo,otro=otro)
# par ilustrativo para el recorrido guiado: nivel A (misma revista, año, equipo y referencias), edad >= 10 años, el contraste más claro
def doi_ok(j):  # descarta metadatos dudosos: un DOI que trae otro año de publicación
    m=re.findall(r"[./]((?:19|20)\d\d)[./]",(F[j].get("doi") or ""))
    return all(int(y)==py[j] for y in m)
best=None
for k,g in idx[0].items():
    if len(g)<MINN+1 or py[g[0]]>2016: continue
    g=[j for j in g if doi_ok(j)]
    if len(g)<MINN+1: continue
    hi=max(g,key=lambda j:c[j]); lo=min(g,key=lambda j:c[j])
    s=(np.log1p(c[hi])-np.log1p(c[lo]),c[hi])
    if best is None or s>best[0]: best=(s,hi,lo,g)
json.dump({"par":[int(best[1]),int(best[2])],"grupo":[int(j) for j in best[3]],"nivel":"A","citas":[float(c[best[1]]),float(c[best[2]])]},open("../datos/gemelos_recorrido.json","w"))
json.dump(out,open("../datos/gemelos.json","w"),indent=1,ensure_ascii=False)
print(json.dumps(out,indent=1,ensure_ascii=False))
