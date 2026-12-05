"""Fecha de publicación (publication_date) de los trabajos citantes recientes, para el pulso mensual y el aviso «te citaron».
Solo citantes con año >= año actual - 1 (≈ 25 mil → ~250 llamadas baratas). Reanudable; caché en citantes_fechas.json {W: "AAAA-MM-DD"|null}."""
import json,os,glob,datetime,sys
from comun import get,REM
desde=int(sys.argv[1]) if len(sys.argv)>1 else datetime.date.today().year-1
OUT="citantes_fechas.json";M=json.load(open(OUT)) if os.path.exists(OUT) else {}
ids=sorted({r[0] for f in glob.glob("citantes/*.json") if not f.endswith("lotes.json") for r in (json.load(open(f)).get("r") or []) if (r[1] or 0)>=desde})
todo=[i for i in ids if i not in M];print("recientes",len(ids),"pendientes",len(todo),flush=True)
for k in range(0,len(todo),100):
    ch=todo[k:k+100];d=get({"filter":"openalex:"+"|".join(ch),"per-page":100,"select":"id,publication_date"},minrem=0);got=set()
    for w in d["results"]:
        i=w["id"].split("/")[-1];got.add(i);M[i]=w.get("publication_date")
    for i in ch:
        if i not in got: M[i]=None
    if (k//100)%20==0: json.dump(M,open(OUT,"w"));print(len(M),"rem",REM[0],flush=True)
json.dump(M,open(OUT,"w"));print("fin",len(M),flush=True)
