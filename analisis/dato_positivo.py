"""Mejor dato positivo VERDADERO por persona (una sola fuente para el perfil, la tarjeta, la imagen OG y el texto para X).
Códigos en D["hd"][persona]:
 [1, work, nivel(1|5|10)]  el trabajo está en el nivel% más citado de su subcampo (o campo) y año en el mundo; exige que el
                            límite inferior del IC95 del percentil (±1.96·√(p(1−p)/n)) supere el umbral.
 [2, pct]                   sus citas superan a pct% de las personas del mapa (solo si pct ≥ 50).
 [3, coautores, trabajos_vinculados]   red de coautores y citas dentro del mapa (≥3 coautores).
 [4, trabajos, primer_año]  trayectoria (siempre verdadero)."""
import json,numpy as np,collections
D=json.load(open("../datos/sitio_datos.json"));nodes=D["nodes"];P=D["P"]
pj=np.array(D["pj"]);G=D["pjG"];pjg=D["pjg"]
aw=collections.defaultdict(list)
for n,nd in enumerate(nodes):
    for a in nd[6]: aw[a].append(n)
pw=[sorted({n for a in p[1] for n in aw[a]}) for p in P]
tot=np.array([sum(nodes[n][4] for n in w) for w in pw]);srt=np.sort(tot)
co=[set() for _ in P]
for nd in nodes:
    ps={D["pa"][a] for a in nd[6]}
    for x in ps: co[x]|=ps-{x}
hd=[];cnt=collections.Counter()
for k,w in enumerate(pw):
    best=None
    for n in w:
        if pj[n]<0 or pjg[n]<0: continue
        nn=G[pjg[n]][3];lo=pj[n]-1.96*np.sqrt(pj[n]*(1-pj[n])/nn)
        for lvl,th in ((1,0.99),(5,0.95),(10,0.90)):
            if lo>=th:
                if best is None or lvl<best[2] or (lvl==best[2] and pj[n]>pj[best[1]]): best=[1,n,lvl]
                break
    if best: hd.append(best)
    else:
        pr=int(100*np.searchsorted(srt,tot[k],side="left")/len(srt))
        if tot[k]>0 and pr>=50: hd.append([2,pr])
        elif len(co[k])>=3: hd.append([3,len(co[k])])
        else: hd.append([4,len(w),min(nodes[n][1] for n in w) if w else 0])
    cnt[hd[-1][0]]+=1
D["hd"]=hd;D["hd_meta"]={"por_tipo":{str(k):v for k,v in cnt.items()},"personas":len(P)}
import os as _os;json.dump(D,open("../datos/sitio_datos.json.tmp","w"),ensure_ascii=False,separators=(",",":"));_os.replace("../datos/sitio_datos.json.tmp","../datos/sitio_datos.json")
json.dump(D["hd_meta"],open("../datos/hd_meta.json","w"));print(D["hd_meta"])
