"""Otras obras de cada persona en OpenAlex (las que NO entran en el mapa), para mostrarlas aparte en su perfil.
No toca ninguna cifra: el mapa, los gemelos, el veredicto y la calibración siguen siendo los del universo publicado.

  python3 analisis/otras_obras.py bajar [--presupuesto N] [--reserva R]   baja lotes de OpenAlex (API pública, sin clave) hasta gastar N créditos;
                                                                         reanuda donde se quedó (datos/otras_obras/lotes/ + estado.json)
  python3 analisis/otras_obras.py sembrar-muestra                        reaprovecha, sin gastar créditos, los lotes ya bajados por el estudio de cobertura (solo lectura)
  python3 analisis/otras_obras.py sembrar-censo                          v1.4.0: siembra, sin créditos, a quienes están en el marco del censo (cobertura/amplio/)
  python3 analisis/otras_obras.py estado                                 cuántas personas están hechas y cuántas faltan
  python3 analisis/otras_obras.py armar [carpeta_sitio]                  arma los archivos estáticos que usa el sitio (datos/otras/NNN.json)

Presupuesto: sin clave, OpenAlex da 1,000 créditos al día por IP (cada consulta de lista cuesta 1). Se baja en lotes de hasta 40 perfiles con
filter=author.id:A…|A…, 200 obras por página. Orden: personas con afiliación MX en algún trabajo del mapa, de más a menos trabajos en el mapa (luego citas).
Los perfiles partidos no se reúnen aquí: solo con ORCID en ambos (no hay nombres iguales). Se identifica con mailto (AZAR_MAILTO); nunca lleva credenciales. Estándar de la biblioteca: sin dependencias nuevas."""
import json,os,sys,gzip,time,urllib.request,urllib.parse,urllib.error,re,glob,hashlib,collections,unicodedata
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DAT=os.path.join(B,"datos");OD=os.path.join(DAT,"otras_obras");LOT=os.path.join(OD,"lotes");os.makedirs(LOT,exist_ok=True)
MAIL=os.environ.get("AZAR_MAILTO","montiel.caos@gmail.com")
def _clave():
    """Clave gratuita de OpenAlex (opcional): variable OPENALEX_API_KEY o el archivo indicado en OPENALEX_API_KEY_FILE (por omisión ~/.secrets/openalex_api_key). Nunca se imprime ni se guarda."""
    k=os.environ.get("OPENALEX_API_KEY")
    if k: return k.strip()
    f=os.environ.get("OPENALEX_API_KEY_FILE",os.path.expanduser("~/.secrets/openalex_api_key"))
    return open(f).read().strip() if os.path.exists(f) else None
CLAVE=_clave()
SEL="id,doi,title,publication_year,type,cited_by_count,is_paratext,is_retracted,authorships,primary_location,primary_topic"
LOTE=40;POR_PAG=200;PAUSA=0.25;CAP_PERSONA=300
KEEP={"article","review","book","book-chapter","preprint","dissertation","report","conference-paper"}
ECON="https://openalex.org/fields/20"
def nd(d): return (d or "").lower().replace("https://doi.org/","").strip()
def norm(s): s=unicodedata.normalize("NFD",s or "").encode("ascii","ignore").decode().lower(); return re.sub(r"[^a-z0-9]+"," ",s).strip()
def cargar_sitio(out=None):
    D=json.load(open(os.path.join(out or os.path.join(B,"sitio"),"datos","sitio.json")));return D
def universo():
    U=json.load(open(os.path.join(DAT,"universo.json")))
    MAPID={};MAPDOI={};MAPTIT=collections.defaultdict(list);mx=set()
    for w in U:
        for v in [w["id"]]+(w.get("_versiones") or []): MAPID[v]=w["id"]
        if w.get("doi"): MAPDOI[nd(w["doi"])]=w["id"]
        MAPTIT[norm(w["title"])].append(w["id"])
        for a in w["authorships"]:
            if any(i.get("country_code")=="MX" for i in a["institutions"]): mx.add((a["author"].get("id") or "").split("/")[-1])
    return MAPID,MAPDOI,MAPTIT,mx
def en_mapa(w,MAPID,MAPDOI,MAPTIT):
    if w["id"] in MAPID: return True
    if w.get("doi") and nd(w["doi"]) in MAPDOI: return True
    t=norm(w["title"]);return len(t)>=25 and t in MAPTIT
def prioridad(D,mx):
    """Personas (índices de D.P) en orden de prioridad; Orraca (A5011796164) primero."""
    nw=collections.Counter();ct=collections.Counter();ia={}
    for k,p in enumerate(D["P"]):
        for a in p[1]: ia[D["auth"][a][0]]=k
    for nd_ in D["nodes"]:
        ps={D["pa"][a] for a in nd_[6]}
        for p in ps: nw[p]+=1;ct[p]+=nd_[4]
    orden=sorted(range(len(D["P"])),key=lambda k:(0 if any(D["auth"][a][0] in mx for a in D["P"][k][1]) else 1,-nw[k],-ct[k],k))
    o=ia.get("A5011796164")
    if o is not None: orden.remove(o);orden.insert(0,o)
    return orden,ia
def ids_persona(D,k): return [D["auth"][a][0] for a in D["P"][k][1]]
# ---------- estado ----------
EST=os.path.join(OD,"estado.json")
def leer_estado(): return json.load(open(EST)) if os.path.exists(EST) else {"hechos":[],"gastados":0,"sembrados":[]}
def guardar_estado(e): json.dump(e,open(EST,"w"),separators=(",",":"))
# ---------- red ----------
REM=[None]
def get(params):
    p=dict(params);p["mailto"]=MAIL
    if CLAVE: p["api_key"]=CLAVE
    u="https://api.openalex.org/works?"+urllib.parse.urlencode(p,safe=":|,")
    for k in range(5):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"azarografia/1.3 (mailto:%s)"%MAIL}),timeout=120)
            d=json.load(r);REM[0]=int(r.headers.get("x-ratelimit-remaining") or -1);time.sleep(PAUSA);return d
        except urllib.error.HTTPError as e:
            if e.code==429: raise SystemExit("OpenAlex: presupuesto del día agotado (429). Se reanuda mañana con el mismo comando.")
            print("HTTP",e.code,flush=True);time.sleep(4*(k+1))
        except Exception as e: print("error de red",type(e).__name__,flush=True);time.sleep(4*(k+1))
    raise SystemExit("OpenAlex no responde; reintenta luego")
def compacta(w,TODOS):
    loc=w.get("primary_location") or {};src=loc.get("source") or {}
    fld=((w.get("primary_topic") or {}).get("field") or {}).get("display_name")
    fid=((w.get("primary_topic") or {}).get("field") or {}).get("id")
    au=[];mx=False
    for a in w.get("authorships") or []:
        i=(a["author"].get("id") or "").split("/")[-1]
        if i in TODOS: au.append(i)
        if any(x.get("country_code")=="MX" for x in a.get("institutions") or []): mx=True
    return {"id":w["id"].split("/")[-1],"doi":nd(w.get("doi")) or None,"t":w.get("title") or "","y":w.get("publication_year"),"ty":w.get("type"),"c":w.get("cited_by_count") or 0,
            "v":src.get("display_name"),"f":fld,"fe":fid==ECON,"mx":mx,"pa":bool(w.get("is_paratext")),"re":bool(w.get("is_retracted")),"a":au}
def bajar_lote(ids,TODOS):
    """Todas las obras de los perfiles `ids` (≤10,000 por consulta; si no caben, se parte el lote). Devuelve (obras compactas, créditos)."""
    out={};cred=0;p=1
    while True:
        d=get({"filter":"author.id:"+"|".join(ids),"select":SEL,"per-page":POR_PAG,"page":p});cred+=1
        if p==1 and d["meta"]["count"]>9900 and len(ids)>1:
            m=len(ids)//2;a,c1=bajar_lote(ids[:m],TODOS);b,c2=bajar_lote(ids[m:],TODOS);a.update(b);return a,cred+c1+c2
        for w in d["results"]:
            if w["id"].startswith("https://openalex.org/W"): out[w["id"]]=compacta(w,TODOS)
        if not d["results"] or len(out)>=d["meta"]["count"] or p*POR_PAG>=10000: break
        p+=1
    return out,cred
def guardar_lote(ids,obras):
    h=hashlib.md5(",".join(ids).encode()).hexdigest()[:12]
    with gzip.open(os.path.join(LOT,"lote_%s.json.gz"%h),"wt") as f: json.dump({"ids":ids,"obras":list(obras.values())},f,ensure_ascii=False,separators=(",",":"))
def bajar(presupuesto,reserva):
    D=cargar_sitio();MAPID,MAPDOI,MAPTIT,mx=universo();orden,ia=prioridad(D,mx)
    TODOS={a[0] for a in D["auth"]};E=leer_estado();hechos=set(E["hechos"]);gast=0
    pend=[k for k in orden if not all(i in hechos for i in ids_persona(D,k))]
    print("personas pendientes:",len(pend),"de",len(orden),flush=True)
    cola=[];
    for k in pend:
        for i in ids_persona(D,k):
            if i not in hechos and i not in cola: cola.append(i)
    n=0
    while cola and gast<presupuesto:
        lote=cola[:LOTE]
        if REM[0] is not None and REM[0]<=reserva: print("reserva alcanzada:",REM[0],"créditos restantes");break
        obras,c=bajar_lote(lote,TODOS);gast+=c;guardar_lote(lote,obras);E["hechos"]=sorted(hechos|set(lote));hechos|=set(lote);E["gastados"]+=c;guardar_estado(E)
        cola=cola[LOTE:];n+=1
        if n%5==0: print(f"lotes {n} · perfiles hechos {len(hechos)} · créditos gastados {gast} · restantes según OpenAlex {REM[0]}",flush=True)
        if REM[0] is not None and REM[0]<=reserva: print("reserva alcanzada:",REM[0]);break
    print(f"FIN: {n} lotes, {gast} créditos; perfiles hechos {len(hechos)}; pendientes {len(cola)}; créditos restantes {REM[0]}")
def sembrar_muestra():
    """Reaprovecha obras ya bajadas (cobertura/datos/muestra2_works.jsonl.gz, solo lectura): cero créditos."""
    D=cargar_sitio();TODOS={a[0] for a in D["auth"]};E=leer_estado()
    P=json.load(open(os.path.join(B,"cobertura","datos","muestra2_personas.json")))
    W=collections.defaultdict(dict)
    for l in gzip.open(os.path.join(B,"cobertura","datos","muestra2_works.jsonl.gz"),"rt"):
        w=json.loads(l)
        if str(w["id"]).startswith("https://openalex.org/W"): W[w["_persona"]][w["id"]]=compacta(w,TODOS)
    nuevos=0
    for p in P:
        ids=[i for i in p["ids"] if i in TODOS]
        if not ids or any(i in E["hechos"] for i in ids): continue
        guardar_lote(ids,W[p["k"]]);E["hechos"]=sorted(set(E["hechos"])|set(ids));E["sembrados"]=sorted(set(E.get("sembrados",[]))|set(ids));nuevos+=len(ids)
    guardar_estado(E);print("perfiles sembrados:",nuevos)
def sembrar_censo():
    """v1.4.0: reaprovecha, sin gastar créditos, las obras de los 31,932 autores del marco que bajó el censo (cobertura/amplio/datos/trabajos_muestra.jsonl.gz, solo lectura)
    para las personas que aún no tenían «otras obras». Solo siembra perfiles que están en el marco; el resto se baja con `bajar`."""
    D=cargar_sitio();TODOS={a[0] for a in D["auth"]};E=leer_estado();hechos=set(E["hechos"])
    marco=json.load(open(os.path.join(B,"cobertura","amplio","datos","marco.json")))
    need={i for k in range(len(D["P"])) for i in ids_persona(D,k) if i not in hechos and i in marco}
    print("perfiles por sembrar (en el marco):",len(need),flush=True)
    W=collections.defaultdict(dict)
    for l in gzip.open(os.path.join(B,"cobertura","amplio","datos","trabajos_muestra.jsonl.gz"),"rt"):
        w=json.loads(l)
        au=[a for a in w.get("_autores_muestra",[]) if a in need]
        if not au or not str(w["id"]).startswith("https://openalex.org/W"): continue
        c=compacta(w,TODOS)
        for a in au: W[a][w["id"]]=c
    ids=sorted(need);n=0
    for k in range(0,len(ids),LOTE):
        ch=ids[k:k+LOTE];obras={}
        for a in ch: obras.update(W.get(a,{}))
        guardar_lote(ch,obras);n+=len(ch)
    E["hechos"]=sorted(hechos|need);E["sembrados_censo"]=sorted(set(E.get("sembrados_censo",[]))|need);guardar_estado(E);print("perfiles sembrados desde el censo:",n)
def estado():
    D=cargar_sitio();E=leer_estado();hechos=set(E["hechos"]);MAPID,MAPDOI,MAPTIT,mx=universo()
    hp=sum(all(i in hechos for i in ids_persona(D,k)) for k in range(len(D["P"])))
    hm=sum(all(i in hechos for i in ids_persona(D,k)) for k in range(len(D["P"])) if any(i in mx for i in ids_persona(D,k)))
    tm=sum(any(i in mx for i in ids_persona(D,k)) for k in range(len(D["P"])))
    print(f"personas hechas {hp} de {len(D['P'])} · con afiliación MX {hm} de {tm} · créditos gastados en total {E['gastados']}")
# ---------- armar ----------
def razon(o):
    """Motivos (códigos) por los que la obra no entra en las cifras; el sitio los redacta: f:<campo de OpenAlex> · m (sin afiliación MX en esa versión) · t:<tipo excluido>."""
    r=[]
    if o["ty"] not in KEEP: r.append("t:"+(o["ty"] or "sin tipo"))
    if not o["fe"]: r.append("f:"+(o["f"] or "ninguno"))
    if not o["mx"]: r.append("m")
    return r
def armar(out=None):
    out=out or os.path.join(B,"sitio");D=cargar_sitio(out);MAPID,MAPDOI,MAPTIT,mx=universo();E=leer_estado();hechos=set(E["hechos"])
    obras={}
    for f in glob.glob(os.path.join(LOT,"lote_*.json.gz")):
        for o in json.load(gzip.open(f,"rt"))["obras"]: obras[o["id"]]=o
    porA=collections.defaultdict(list)
    for o in obras.values():
        for a in o["a"]: porA[a].append(o)
    chunks=collections.defaultdict(dict);n_pers=0;n_obras=0;tam=collections.Counter()
    for k,p in enumerate(D["P"]):
        ids=ids_persona(D,k)
        if not all(i in hechos for i in ids): continue
        vistos={};
        for i in ids:
            for o in porA.get(i,[]):
                if o["pa"] or o["re"]: continue
                if en_mapa({"id":"https://openalex.org/"+o["id"],"doi":o["doi"],"title":o["t"]},MAPID,MAPDOI,MAPTIT): continue
                vistos[o["id"]]=o
        L=sorted(vistos.values(),key=lambda o:(-o["c"],-(o["y"] or 0),o["id"]))
        tot=len(L);cit=sum(o["c"] for o in L)
        if tot==0: reg={"n":0}
        else:
            reg={"n":tot,"c":cit,"o":[[o["t"],o["y"],o["v"] or "",o["c"],o["doi"] or "","|".join(razon(o)),o["id"]] for o in L[:CAP_PERSONA]]}
        chunks[int(ids[0][1:])%NCHUNK][ids[0]]=reg;n_pers+=1;n_obras+=tot
    d=os.path.join(out,"datos","otras");os.makedirs(d,exist_ok=True)
    for f in glob.glob(os.path.join(d,"*.json")): os.remove(f)
    for c in range(NCHUNK):
        json.dump({"v":1,"p":chunks.get(c,{})},open(os.path.join(d,"%03d.json"%c),"w"),ensure_ascii=False,separators=(",",":"))
    meta={"v":1,"chunks":NCHUNK,"personas":n_pers,"obras":n_obras,"fecha":time.strftime("%Y-%m-%d"),"cap":CAP_PERSONA}
    json.dump(meta,open(os.path.join(d,"meta.json"),"w"),separators=(",",":"));print("armado:",meta)
NCHUNK=256
if __name__=="__main__":
    a=sys.argv[1:] or ["estado"]
    def arg(n,dflt):
        return int(a[a.index(n)+1]) if n in a else dflt
    if a[0]=="bajar": bajar(arg("--presupuesto",100),arg("--reserva",40))
    elif a[0]=="sembrar-muestra": sembrar_muestra()
    elif a[0]=="sembrar-censo": sembrar_censo()
    elif a[0]=="armar": armar(a[1] if len(a)>1 else None)
    else: estado()
