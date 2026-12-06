import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,glob,collections,re,unicodedata,os
Q={}  # tabla de calidad
U=[w for f in sorted(glob.glob("u/mx_*.json")) for w in json.load(open(f))]
C=json.load(open("u/candidatos_sin_afiliacion.json"))
P=json.load(open("u/autores_revisar_perfiles.json"))
Q["descargados_afiliacion_MX"]=len(U); Q["candidatos_revistas_MX_sin_afiliacion"]=len(C)
mxa=set(a["author"]["id"] for w in U for a in w["authorships"] if a["author"].get("id") and any(i.get("country_code")==CP.CC for i in a["institutions"]))
mxp={a["id"] for a in P if any((x["institution"].get("country_code")==CP.CC) for x in a.get("affiliations") or []) or any(i.get("country_code")==CP.CC for i in a.get("last_known_institutions") or [])}
rec=[];reg={}
for w in C:
    ids=[a["author"].get("id") for a in w["authorships"]]
    if any(i in mxa for i in ids): rec.append(w); reg[w["id"]]="R1"
    elif any(i in mxp for i in ids): rec.append(w); reg[w["id"]]="R2"
Q["recuperados_R1"]=sum(1 for v in reg.values() if v=="R1"); Q["recuperados_R2"]=sum(1 for v in reg.values() if v=="R2"); Q["candidatos_descartados"]=len(C)-len(rec)
ALL={}
for w in U: w["_origen"]="afiliacion"; ALL[w["id"]]=w
for w in rec:
    if w["id"] not in ALL: w["_origen"]="recuperado_"+reg[w["id"]]; ALL[w["id"]]=w
# v1.4.0 «Hecho en México»: obras de economía con afiliación MX de economistas del marco (ver ampliar_hm.py); AZAR_HM=0 reproduce el universo de la v1.3
HM=json.load(open("u/hm_nuevos.json")) if os.environ.get("AZAR_HM","1")!="0" and os.path.exists("u/hm_nuevos.json") else []
for w in HM:
    if w["id"] not in ALL: w["_origen"]="hecho_en_mexico"; ALL[w["id"]]=w
Q["hecho_en_mexico_candidatas"]=len(HM)
W=list(ALL.values()); Q["union"]=len(W)
# tipos
tipos=collections.Counter(w["type"] for w in W); Q["tipos_antes"]=dict(tipos)
KEEP={"article","review","book","book-chapter","preprint","dissertation","report","conference-paper"}
excl=collections.Counter()
def ok(w):
    if w.get("is_paratext"): excl["paratext"]+=1; return False
    if w.get("is_retracted"): excl["retractado"]+=1; return False
    if w["type"] not in KEEP: excl[w["type"]]+=1; return False
    t=(w["title"] or "").strip().lower()
    if not t or re.match(r"^(errat|fe de errat|corrigend|editorial|presentaci[oó]n|índice|indice|contenido|carta del editor|nota del editor|in memoriam|reseña|resena)\b",t): excl["titulo_paratexto"]+=1; return False
    return True
W=[w for w in W if ok(w)]; Q["excluidos_por_tipo"]=dict(excl); Q["tras_tipos"]=len(W)
# deduplicación
def norm(s): s=unicodedata.normalize("NFD",s or "").encode("ascii","ignore").decode().lower(); return re.sub(r"[^a-z0-9]+"," ",s).strip()
PRI={"article":0,"review":0,"book-chapter":1,"book":1,"conference-paper":2,"report":3,"dissertation":4,"preprint":5}
def srcrank(w):
    s=(w.get("primary_location") or {}).get("source") or {}; return 0 if s.get("type")=="journal" else 1
def best(g): return sorted(g,key=lambda w:(PRI.get(w["type"],9),srcrank(w),-w["cited_by_count"]))[0]
par={w["id"]:w["id"] for w in W}
def find(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
def union(a,b): par[find(a)]=find(b)
byd=collections.defaultdict(list)
for w in W:
    if w.get("doi"): byd[w["doi"].lower()].append(w["id"])
nd=0
for d,ids in byd.items():
    for i in ids[1:]: union(ids[0],i); nd+=1
byt=collections.defaultdict(list)
for w in W:
    t=norm(w["title"])
    if len(t)>=25: byt[t].append(w)
nt=0
for t,g in byt.items():
    if len(g)<2: continue
    for i in range(len(g)):
        for j in range(i+1,len(g)):
            a,b=g[i],g[j]
            if abs(a["publication_year"]-b["publication_year"])>3: continue
            aa={x["author"].get("id") for x in a["authorships"]}-{None}; bb={x["author"].get("id") for x in b["authorships"]}-{None}
            sa={norm(x["author"].get("display_name","")).split(" ")[-1] for x in a["authorships"]}; sb={norm(x["author"].get("display_name","")).split(" ")[-1] for x in b["authorships"]}
            if (aa & bb) or (sa & sb) or not aa or not bb:
                if find(a["id"])!=find(b["id"]): union(a["id"],b["id"]); nt+=1
G=collections.defaultdict(list)
for w in W: G[find(w["id"])].append(w)
F=[]
for g in G.values():
    b=dict(best(g)); b["_versiones"]=[w["id"] for w in g]; b["_citas_max"]=max(w["cited_by_count"] for w in g)
    F.append(b)
Q["fusiones_por_DOI"]=nd; Q["fusiones_por_titulo_autor"]=nt; Q["grupos_con_versiones"]=sum(1 for g in G.values() if len(g)>1); Q["universo_final"]=len(F)
Q["tipos_final"]=dict(collections.Counter(w["type"] for w in F)); Q["origen_final"]=dict(collections.Counter(w["_origen"] for w in F))
Q["con_doi"]=sum(1 for w in F if w.get("doi")); Q["con_referencias"]=sum(1 for w in F if w["referenced_works"])
import sys; sys.path.insert(0,"../analisis"); from correcciones import aplicar_universo
F,Q["correcciones"]=aplicar_universo(F)
OUTU=os.environ.get("AZAR_UNIVERSO","../datos/universo.json");json.dump(F,open(OUTU,"w")); json.dump(Q,open(os.path.join(os.path.dirname(OUTU),"calidad_"+os.path.basename(OUTU)),"w"),indent=1,ensure_ascii=False)
print(json.dumps(Q,indent=1,ensure_ascii=False))
