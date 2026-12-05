"""Quién me cita: por persona, países, instituciones y temas de los trabajos que la citan (opción B + metadatos de citantes).
Autocita = el trabajo citante comparte al menos un autor (ID de OpenAlex) con la persona. Cada trabajo citante cuenta una vez
por país, institución y tema. Escribe ../datos/citan.json (carga diferida en el sitio)."""
import json,glob,collections
D=json.load(open("../datos/sitio_datos.json"));U=json.load(open("../datos/universo.json"))
M=json.load(open("../descarga/citantes_meta.json"))
v2n={}
for n,w in enumerate(U):
    for v in w["_versiones"]: v2n[v.split("/")[-1]]=n
lotes=json.load(open("../descarga/citantes/lotes.json"))
cit=collections.defaultdict(set)  # node -> citing ids
for f in sorted(glob.glob("../descarga/citantes/lote_*.json"))+sorted(glob.glob("../descarga/citantes/inc_*.json")):
    for cid,yr,tg in json.load(open(f))["r"]:
        for t in tg:
            n=v2n.get(t)
            if n is not None and cid!=U[n]["id"].split("/")[-1]: cit[n].add(cid)
allc=set().union(*cit.values()) if cit else set();cov=sum(1 for c in allc if M.get(c))/max(1,len(allc))
aw=collections.defaultdict(list)
for n,nd in enumerate(D["nodes"]):
    for a in nd[6]: aw[a].append(n)
INST={};TEM={}
def ik(i,name):
    if i not in INST: INST[i]=[len(INST),name]
    return INST[i][0]
def tk(t,name):
    if t not in TEM: TEM[t]=[len(TEM),name]
    return TEM[t][0]
out={}
for p,P in enumerate(D["P"]):
    ids={D["auth"][a][0] for a in P[1]};works={n for a in P[1] for n in aw[a]}
    cs=set().union(*(cit[n] for n in works)) if works else set()
    if not cs: continue
    n=0;auto=0;I=collections.Counter();Ia=collections.Counter();C=collections.Counter();Ca=collections.Counter();T=collections.Counter();Ta=collections.Counter()
    for c in cs:
        m=M.get(c)
        if not m: continue
        n+=1;a=bool(ids&set(m[0]));auto+=a
        ii={x[0]:x[1] for x in m[1] if x[0]};cc={x[2] for x in m[1] if x[2]}
        for i,nm in ii.items():
            k=ik(i,nm);I[k]+=1;Ia[k]+=a
        for x in cc: C[x]+=1;Ca[x]+=a
        if m[2]: k=tk(m[2],m[3]);T[k]+=1;Ta[k]+=a
    if not n: continue
    out[p]={"n":n,"a":auto,"t":len(cs),"np":len(C),"nps":sum(1 for k in C if C[k]-Ca[k]>0),"ni":len(I),"nis":sum(1 for k in I if I[k]-Ia[k]>0),"i":[[k,v,Ia[k]] for k,v in I.most_common(12)],"c":[[k,v,Ca[k]] for k,v in C.most_common(40)],"s":[[k,v,Ta[k]] for k,v in T.most_common(8)]}
used_i={x[0] for r in out.values() for x in r["i"]};used_t={x[0] for r in out.values() for x in r["s"]}
R={"p":out,"inst":{v[0]:v[1] for v in INST.values() if v[0] in used_i},"temas":{v[0]:v[1] for v in TEM.values() if v[0] in used_t},
   "cobertura":cov,"n_citantes":len(allc),"definicion":__doc__}
json.dump(R,open("../datos/citan.json","w"),ensure_ascii=False,separators=(",",":"))
print("personas con citantes",len(out),"cobertura",round(cov,3),"citantes",len(allc))
