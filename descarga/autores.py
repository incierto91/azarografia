import json,collections,unicodedata,re,random
F=json.load(open("../datos/universo.json")); rnd=random.Random(11)
def norm(s): s=unicodedata.normalize("NFD",s or "").encode("ascii","ignore").decode().lower(); return re.sub(r"[^a-z ]+"," ",s).split()
A={}
for w in F:
    for a in w["authorships"]:
        i=a["author"].get("id")
        if not i: continue
        r=A.setdefault(i,{"id":i,"name":a["author"].get("display_name"),"orcid":a["author"].get("orcid"),"works":[],"inst":collections.Counter(),"raw":collections.Counter(),"co":collections.Counter()})
        r["works"].append(w["id"]); r["raw"][a.get("raw_author_name") or ""]+=1
        for x in a["institutions"]: r["inst"][x.get("display_name")]+=1
        for b in w["authorships"]:
            j=b["author"].get("id")
            if j and j!=i: r["co"][j]+=1
print("autores distintos",len(A),"con ORCID",sum(1 for a in A.values() if a["orcid"]))
# posibles divisiones: mismo nombre normalizado completo
byn=collections.defaultdict(list)
for a in A.values(): byn[" ".join(norm(a["name"]))].append(a)
multi={n:g for n,g in byn.items() if len(g)>1 and len(n)>6}
def evid(g):
    for x in range(len(g)):
        for y in range(x+1,len(g)):
            a,b=g[x],g[y]
            if set(a["inst"])&set(b["inst"])-{None} or set(a["co"])&set(b["co"]) or b["id"] in a["co"]: return True
    return False
prob=[n for n,g in multi.items() if evid(g)]
print("nombres con >1 ID",len(multi),"IDs implicados",sum(len(g) for g in multi.values()),"con evidencia de ser la misma persona (institución o coautor común)",len(prob))
# posibles fusiones: un ID con nombres de pila incompatibles
def first(s):
    s=s or ""
    if "," in s: s=s.split(",",1)[1]
    t=norm(s); return t[0] if t and len(t[0])>2 else ""
fus=[]
for a in A.values():
    f={first(r) for r in a["raw"] if r and len(first(r))>2}
    if len(f)>=2:
        # nombres de pila distintos que no son prefijo uno de otro
        L=sorted(f)
        if any(not (x.startswith(y) or y.startswith(x)) for x in L for y in L if x!=y): fus.append(a)
print("IDs con nombres de pila incompatibles en raw_author_name (posible fusión)",len(fus),"de",sum(1 for a in A.values() if len(a['works'])>=2),"con >=2 works")
# muestra estratificada: 4 autores por cada una de 10 instituciones grandes (>=3 works)
top=collections.Counter()
for a in A.values():
    if a["inst"]: top[a["inst"].most_common(1)[0][0]]+=1
insts=[i for i,_ in top.most_common(12) if i][:10]
S=[]
for ins in insts:
    g=[a for a in A.values() if len(a["works"])>=3 and a["inst"] and a["inst"].most_common(1)[0][0]==ins]; rnd.shuffle(g); S+=g[:4]
rows=[]
for a in S:
    n=" ".join(norm(a["name"])); same=[b for b in byn[n] if b["id"]!=a["id"]]
    f={first(r) for r in a["raw"] if r}
    rows.append({"autor":a["name"],"id":a["id"].split("/")[-1],"orcid":bool(a["orcid"]),"works":len(a["works"]),"inst":a["inst"].most_common(2),"variantes":list(a["raw"])[:4],
      "otros_IDs_mismo_nombre":[(b["id"].split("/")[-1],len(b["works"]),b["inst"].most_common(1)) for b in same],
      "veredicto":"posible división" if same else ("posible fusión" if a in fus else "sin señales")})
json.dump({"n_autores":len(A),"con_orcid":sum(1 for a in A.values() if a["orcid"]),"nombres_multi":len(multi),"ids_multi":sum(len(g) for g in multi.values()),"multi_con_evidencia":len(prob),"posibles_fusiones":len(fus),"muestra":rows},open("../datos/calidad_autores.json","w"),ensure_ascii=False,indent=1)
for r in rows: print(r["veredicto"],"|",r["autor"],r["works"],r["inst"][:1],r["otros_IDs_mismo_nombre"][:2],r["variantes"][:2])
