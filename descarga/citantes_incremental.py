"""Citantes nuevos desde la última actualización (sin plan de pago: OpenAlex exige Member+ para from_created_date/from_updated_date).
- Trabajos ya descargados: cites:<lote de 100> con publication_year ≥ AÑO_DESDE (año de la actualización previa − 1).
- Trabajos nuevos del universo: todos sus citantes.
Escribe citantes/inc_<fecha>.json con el mismo formato {"r":[[citante, año, [objetivos]]]}; series.py y citan.py lo leen."""
import json,os,glob,sys,datetime
from comun import get,REM
desde=int(sys.argv[1]);hoy=datetime.date.today().isoformat()
F=json.load(open("../datos/universo.json"))
lotes=json.load(open("citantes/lotes.json"));vistos={i for L in lotes for i in L}
for f in glob.glob("citantes/inc_*.json"): vistos|=set(json.load(open(f)).get("objetivos",[]))
viejos=[];nuevos=[]
for w in F:
    for v in w["_versiones"]:
        i=v.split("/")[-1]
        if w["_citas_max"]<1: continue
        (viejos if i in vistos else nuevos).append(i)
prev={r[0] for f in glob.glob("citantes/*.json") if "lotes" not in f for r in json.load(open(f)).get("r",[])}
out=[]
def run(ids,extra):
    for k in range(0,len(ids),100):
        L=ids[k:k+100];S=set("https://openalex.org/"+i for i in L);p=1
        while True:
            d=get({"filter":"cites:"+"|".join(L)+extra,"per-page":200,"page":p,"select":"id,publication_year,referenced_works"},minrem=0)
            for r in d["results"]:
                cid=r["id"].split("/")[-1]
                out.append([cid,r["publication_year"],[x.split("/")[-1] for x in r["referenced_works"] if x in S]])
            if not d["results"] or p*200>=d["meta"]["count"] or p>=50: break
            p+=1
        if REM[0]<100: print("presupuesto bajo; guardo parcial",flush=True); return False
    return True
ok=run(nuevos,"") and (os.environ.get("AZAR_SOLO_NUEVOS")=="1" or run(viejos,f",publication_year:>{desde-1}"))   # AZAR_SOLO_NUEVOS=1: v1.4.0, solo las obras añadidas
# quita pares (citante, objetivo) ya registrados
seen=set()
for f in glob.glob("citantes/*.json"):
    if "lotes" in f: continue
    for cid,yr,tg in json.load(open(f)).get("r",[]):
        for t in tg: seen.add((cid,t))
R=[]
for cid,yr,tg in out:
    tg=[t for t in tg if (cid,t) not in seen]
    if tg: R.append([cid,yr,tg]); seen.update((cid,t) for t in tg)
json.dump({"r":R,"objetivos":nuevos,"desde":desde,"fecha":hoy,"completo":ok},open(f"citantes/inc_{hoy}.json","w"))
print("citantes nuevos (pares):",sum(len(r[2]) for r in R),"trabajos nuevos con citantes completos:",len(nuevos),flush=True)
