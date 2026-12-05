# Construye series anuales de citas por work (unión de versiones) a partir de la opción B
import json,glob,collections,numpy as np
F=json.load(open("../datos/universo.json"))
v2w={}
for n,w in enumerate(F):
    for v in w["_versiones"]: v2w[v.split("/")[-1]]=n
lotes=json.load(open("citantes/lotes.json"))
done=set(); cit=collections.defaultdict(dict)   # work -> {citing_id: year}
nb=0
for fn in sorted(glob.glob("citantes/lote_*.json"))+sorted(glob.glob("citantes/inc_*.json")):
    d=json.load(open(fn)); nb+=1
    if "lote_" in fn:
        k=int(fn.split("_")[-1].split(".")[0])
        for i in lotes[k]:
            if i in v2w: done.add(v2w[i])
    else:
        for i in d.get("objetivos",[]):
            if i in v2w: done.add(v2w[i])
    for cid,yr,tg in d["r"]:
        if yr is None: continue
        for t in tg:
            n=v2w.get(t)
            if n is not None: cit[n][cid]=yr
Y0,Y1=1950,2026
S={}
for n,m in cit.items():
    c=collections.Counter(m.values())
    S[n]=sorted((y,v) for y,v in c.items())
cov=[]
for n in done:
    tot=F[n]["_citas_max"]; b=sum(v for _,v in S.get(n,[]))
    if tot>0: cov.append(b/tot)
cov=np.array(cov)
info={"lotes":nb,"works_cubiertos":len(done),"cobertura_mediana":float(np.median(cov)) if len(cov) else None,"cobertura_agregada":float(sum(sum(v for _,v in S.get(n,[])) for n in done)/max(1,sum(F[n]["_citas_max"] for n in done)))}
# validación con counts_by_year (2012-2025)
a=b=0
for n in done:
    cb={x["year"]:x["cited_by_count"] for x in F[n].get("counts_by_year",[])}
    s=dict(S.get(n,[]))
    for y in range(2012,2026): a+=cb.get(y,0); b+=s.get(y,0)
info["B_vs_counts_by_year_2012_2025"]=b/max(a,1)
json.dump({"series":{str(k):v for k,v in S.items()},"done":sorted(done),"info":info},open("../datos/series.json","w"))
print(info)
