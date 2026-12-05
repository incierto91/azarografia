"""Personas: fusiona perfiles divididos de OpenAlex y separa perfiles mezclados.
Reglas (documentadas en MANTENIMIENTO.md y en el sitio):
 R1 alta : mismo ORCID.
 R2 alta : mismo nombre normalizado (>=2 tokens) y al menos un coautor en común.
 R3 media: mismo nombre normalizado (>=2 tokens) y la misma institución mexicana principal.
 R4 media: nombres compatibles (mismos apellidos; nombres iguales o inicial compatible) con coautor E institución en común.
 Nunca se fusionan dos perfiles con ORCID distintos.
 S1 separación: un ID cuyos nombres originales (raw_author_name) traen nombres de pila incompatibles
    (p. ej. "María" y "José"), cada uno con >=1 trabajo, y sin ORCID, se separa en sub-perfiles.
Post-procesa ../datos/sitio_datos.json en su lugar."""
import json,re,unicodedata,collections,sys
D=json.load(open("../datos/sitio_datos.json")); F=json.load(open("../datos/universo.json"))
AUTH=D["auth"]; aix={r[0]:i for i,r in enumerate(AUTH)}
DASH=re.compile(r"[\u2010-\u2015\u2212\-_.'’\s]")
def nrm(s):
    s=DASH.sub(" ",s or ""); s=unicodedata.normalize("NFD",s).encode("ascii","ignore").decode().lower()
    if "," in s: a,b=s.split(",",1); s=b+" "+a
    s=re.sub(r"[^a-z0-9 ]+"," ",s); return " ".join(s.split())
def lev(a,b):
    if abs(len(a)-len(b))>2: return 9
    p=list(range(len(b)+1))
    for i,ca in enumerate(a,1):
        c=[i]
        for j,cb in enumerate(b,1): c.append(min(p[j]+1,c[j-1]+1,p[j-1]+(ca!=cb)))
        p=c
    return p[-1]
def compat(x,y):
    if x==y: return True
    if len(x)==1 or len(y)==1: return x[0]==y[0]
    return len(x)>=4 and len(y)>=4 and lev(x,y)<=1
orcid={}; raw=collections.defaultdict(collections.Counter); wk=collections.defaultdict(list)
for n,w in enumerate(F):
    for a in w["authorships"]:
        aid=(a["author"].get("id") or "").split("/")[-1]
        if aid not in aix: continue
        i=aix[aid]
        o=(a["author"].get("orcid") or "").split("/")[-1]
        if o: orcid[i]=o
        rn=a.get("raw_author_name") or ""
        if rn: raw[i][rn]+=1; wk[i].append((n,rn))
# ---------- S1: separar mezclados ----------
nodes=D["nodes"]; splits=[]
def given(tokset_all,toks): return [t for t in toks if t not in tokset_all]
for i in range(len(AUTH)):
    if i in orcid or len(raw[i])<2: continue
    V={rn:nrm(rn).split() for rn in raw[i]}
    V={rn:v for rn,v in V.items() if v}
    if len(V)<2: continue
    full={rn:[v[0]] if len(v[0])>=3 and v[0] not in ("maria","ma") else [] for rn,v in V.items()}
    allt={rn:set(v) for rn,v in V.items()}
    keys=[rn for rn in full if full[rn]]
    groups=[]
    for rn in keys:
        for g in groups:
            if any(compat(full[rn][0],full[r][0]) or "".join(V[rn][:2])==full[r][0] or "".join(V[r][:2])==full[rn][0] or full[rn][0] in allt[r] or full[r][0] in allt[rn] for r in g): g.append(rn); break
        else: groups.append([rn])
    if len(groups)<2: continue
    G={rn:[t for t in v[:1]] for rn,v in V.items()}
    # asigna cada trabajo a un grupo; los de solo inicial van al grupo con inicial compatible más grande
    gid={rn:k for k,g in enumerate(groups) for rn in g}
    size=[sum(raw[i][rn] for rn in g) for g in groups]
    if min(size)<1: continue
    base=AUTH[i][0]; newidx={0:i}
    for k in range(1,len(groups)):
        nm=max(groups[k],key=lambda r:raw[i][r])
        AUTH.append([base+"~"+str(k+1),nm,0,AUTH[i][3]]); newidx[k]=len(AUTH)-1
    AUTH[i][1]=max(groups[0],key=lambda r:raw[i][r]) if raw[i] else AUTH[i][1]
    for n,rn in wk[i]:
        k=gid.get(rn)
        if k is None:
            ini=[t[0] for t in G.get(rn,[])]
            cand=[kk for kk,g in enumerate(groups) if any(full[g[0]][0][0]==c for c in ini)] if ini else []
            k=max(cand,key=lambda kk:size[kk]) if cand else int(max(range(len(groups)),key=lambda kk:size[kk]))
        if k:
            L=nodes[n][6]; nodes[n][6]=[newidx[k] if x==i else x for x in L]
    splits.append({"id":base,"grupos":[[g,sum(raw[i][r] for r in g)] for g in groups]})
NA=len(AUTH)
# ---------- obras, coautores, instituciones por perfil ----------
works=collections.defaultdict(list); co=collections.defaultdict(set); ins=collections.defaultdict(collections.Counter)
for n,nd in enumerate(nodes):
    for a in nd[6]:
        works[a].append(n); co[a].update(x for x in nd[6] if x!=a)
        for t in nd[5]: ins[a][t]+=1
# variantes de nombre por perfil
var=collections.defaultdict(set)
for i in range(NA):
    var[i].add(AUTH[i][1])
    if "~" not in AUTH[i][0]:
        for rn in raw[i]: var[i].add(rn)
for s in splits:
    pass
# ---------- fusión ----------
par=list(range(NA)); rule={}
def f(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
def oc(g): return {orcid[i] for i in range(NA) if f(i)==g and i in orcid}
gor={}
def union(a,b,r):
    ra,rb=f(a),f(b)
    if ra==rb: return
    oa,ob=gor.get(ra,set()),gor.get(rb,set())
    if oa and ob and oa!=ob: return
    if r!="M" and NOF:
        ga={AUTH[i][0] for i in range(NA) if f(i)==ra} if len(NOF)<200 else None
        gb={AUTH[i][0] for i in range(NA) if f(i)==rb} if ga is not None else None
        if ga is not None and any((x in ga and y in gb) or (y in ga and x in gb) for x,y in NOF): return
    par[rb]=ra; gor[ra]=oa|ob; rule[rb]=r
for i in range(NA):
    if i in orcid: gor[i]={orcid[i]}
from correcciones import cargar as _cc
CORR=_cc(); A2I={AUTH[i][0]:i for i in range(NA)}
NOF=[tuple(x["autores"][:2]) for x in CORR["no_fusionar"] if len(x["autores"])>=2]
for x in CORR["fusionar_autores"]:
    L=[A2I[a.split("/")[-1]] for a in x["autores"] if a.split("/")[-1] in A2I]
    for y in L[1:]: union(L[0],y,"M")
byo=collections.defaultdict(list)
for i,o in orcid.items(): byo[o].append(i)
for o,L in byo.items():
    for x in L[1:]: union(L[0],x,"R1")
byn=collections.defaultdict(list)
for i in range(NA):
    k=nrm(AUTH[i][1])
    if len(k.split())>=2: byn[k].append(i)
for k,L in byn.items():
    if len(L)<2: continue
    for a in range(len(L)):
        for b in range(a+1,len(L)):
            x,y=L[a],L[b]
            if co[x]&co[y]: union(x,y,"R2")
            elif AUTH[x][3] and AUTH[y][3] and AUTH[x][3][0]==AUTH[y][3][0]: union(x,y,"R3")
# R4: apellidos iguales (últimos 1-2 tokens) y nombre compatible + coautor + institución
bys=collections.defaultdict(list)
for i in range(NA):
    t=nrm(AUTH[i][1]).split()
    if len(t)>=2: bys[" ".join(t[-2:]) if len(t)>=3 else t[-1]].append(i)
for k,L in bys.items():
    if len(L)<2 or len(L)>60: continue
    for a in range(len(L)):
        for b in range(a+1,len(L)):
            x,y=L[a],L[b]
            if f(x)==f(y): continue
            tx,ty=nrm(AUTH[x][1]).split(),nrm(AUTH[y][1]).split()
            if not compat(tx[0],ty[0]): continue
            if (co[x]&co[y]) and (set(ins[x])&set(ins[y])): union(x,y,"R4")
grp=collections.defaultdict(list)
for i in range(NA): grp[f(i)].append(i)
P=[];pidx=[0]*NA
conf_rank={"R1":"alta","R2":"alta","R3":"media","R4":"media","M":"alta"}
INSTI={x[0]:k for k,x in enumerate(D["inst"])}; IOV={x["autor"].split("/")[-1]:x["institucion"].split("/")[-1] for x in CORR["institucion"]}
for g,L in grp.items():
    L.sort(key=lambda i:-len(works[i]))
    rules=sorted({rule[i] for i in L if i in rule})
    conf="" if len(L)==1 else ("media" if any(conf_rank[r]=="media" for r in rules) else "alta")
    nm=max((AUTH[i][1] for i in L),key=lambda s:(len(works[L[0]]) if s==AUTH[L[0]][1] else 0, sum(1 for c in s if ord(c)>127), len(s)))
    o=next((orcid[i] for i in L if i in orcid),"")
    allw=sorted({n for i in L for n in works[i]})
    ic=collections.Counter()
    for i in L: ic.update(ins[i])
    vv=sorted({v for i in L for v in var[i]})
    ti=[t for t,_ in ic.most_common(3)]
    ov=next((IOV[AUTH[i][0]] for i in L if AUTH[i][0] in IOV),None)
    if ov in INSTI: ti=[INSTI[ov]]+[t for t in ti if t!=INSTI[ov]][:2]
    P.append([nm,L,o,conf,",".join(rules),ti,vv,len(allw)])
    for i in L: pidx[i]=len(P)-1
D["P"]=P; D["pa"]=pidx
D["personas_meta"]={"perfiles":NA,"personas":len(P),"fusionados":sum(1 for p in P if len(p[1])>1),
  "por_regla":dict(collections.Counter(r for i,r in rule.items())),"separados":len(splits),"ejemplos_separados":splits[:15],
  "con_orcid":sum(1 for p in P if p[2]),"correcciones_manuales":{k:len(v) for k,v in CORR.items()}}
import os as _os;json.dump(D,open("../datos/sitio_datos.json.tmp","w"),ensure_ascii=False,separators=(",",":"));_os.replace("../datos/sitio_datos.json.tmp","../datos/sitio_datos.json")
print(json.dumps(D["personas_meta"],ensure_ascii=False,indent=1)[:3000])
