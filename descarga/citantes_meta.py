"""Metadatos de los works citantes (opción B): autores, instituciones, países, subcampo y tópico.
Reanudable; orden aleatorio fijo (una descarga parcial es una muestra aleatoria). Se detiene si el presupuesto diario baja de PISO."""
import json,os,glob,random,sys
from comun import get,REM
PISO=int(os.environ.get("PISO","300"))
ids=sorted({r[0] for f in glob.glob("citantes/lote_*.json")+glob.glob("citantes/inc_*.json") for r in json.load(open(f))["r"]})
random.Random(3).shuffle(ids)
OUT="citantes_meta.json"; M=json.load(open(OUT)) if os.path.exists(OUT) else {}
todo=[i for i in ids if i not in M]; print("citantes",len(ids),"pendientes",len(todo),flush=True)
for k in range(0,len(todo),100):
    ch=todo[k:k+100]
    d=get({"filter":"openalex:"+"|".join(ch),"per-page":100,"select":"id,authorships,primary_topic"},minrem=0)
    got=set()
    for w in d["results"]:
        i=w["id"].split("/")[-1];got.add(i)
        au=[(a["author"].get("id") or "").split("/")[-1] for a in w["authorships"]]
        ins=[[x.get("id","").split("/")[-1],x.get("display_name"),x.get("country_code")] for a in w["authorships"] for x in a["institutions"]]
        pt=w.get("primary_topic") or {}
        M[i]=[au,ins,(pt.get("id") or "").split("/")[-1],pt.get("display_name"),(pt.get("field") or {}).get("display_name")]
    for i in ch:
        if i not in got: M[i]=None
    if (k//100)%5==0 or REM[0]<PISO: json.dump(M,open(OUT,"w"),ensure_ascii=False)
    print(len(M),"rem",REM[0],flush=True)
    if REM[0]<PISO: print("presupuesto bajo; sigo mañana",flush=True); break
json.dump(M,open(OUT,"w"),ensure_ascii=False); print("fin",flush=True)
