# Opción B: descarga de works citantes por lotes, reanudable. Progreso en citantes/lote_XXXX.json
import json,os,math
from comun import get,REM
F=json.load(open("../datos/universo.json"))
tg=[]
for w in F:
    if w["_citas_max"]<1: continue
    for v in w["_versiones"]: tg.append(v.split("/")[-1])
cites={}
for w in F:
    for v in w["_versiones"]: cites[v.split("/")[-1]]=w["cited_by_count"] if v==w["id"] else w["_citas_max"]
tg.sort(key=lambda i:-cites[i])
lotes=[];cur=[];s=0
for i in tg:
    c=cites[i]
    if cur and (len(cur)>=100 or s+c>9000): lotes.append(cur); cur=[]; s=0
    cur.append(i); s+=c
if cur: lotes.append(cur)
os.makedirs("citantes",exist_ok=True)
json.dump(lotes,open("citantes/lotes.json","w"))
print("objetivos",len(tg),"lotes",len(lotes),flush=True)
for n,L in enumerate(lotes):
    fn=f"citantes/lote_{n:04d}.json"
    if os.path.exists(fn): continue
    S=set("https://openalex.org/"+i for i in L); out=[]; p=1
    while True:
        d=get({"filter":"cites:"+"|".join(L),"per-page":200,"page":p,"select":"id,publication_year,referenced_works"})
        for r in d["results"]:
            out.append([r["id"].split("/")[-1],r["publication_year"],[x.split("/")[-1] for x in r["referenced_works"] if x in S]])
        if not d["results"] or p*200>=d["meta"]["count"] or p>=50: break
        p+=1
    json.dump({"n":d["meta"]["count"],"r":out},open(fn+".tmp","w")); os.replace(fn+".tmp",fn)
    if n%10==0: print("lote",n,"de",len(lotes),"citantes",d["meta"]["count"],"rem",REM[0],flush=True)
print("FIN",flush=True)
