"""Posibles colaboradores: predicción de enlaces (Adamic-Adar en la red de coautoría+citas, más similitud de temas).
Validación temporal: red hasta T=2016, resultado = nueva coautoría (en un trabajo del universo) en 2017-2026.
Se publica solo si supera con claridad a las líneas base (criterio fijado antes de ver resultados)."""
import json,math,collections,numpy as np,sys
rng=np.random.default_rng(3)
D=json.load(open("../datos/sitio_datos.json")); F=json.load(open("../datos/universo.json"))
nodes=D["nodes"]; pa=D["pa"]; NP=len(D["P"]); E=D["E"]
NOP=__import__("re").compile(r"(comit[eé]|editorial|copyright|redacci[oó]n|anonymous|an[oó]nimo|editor(es|s)?\b|board|staff)",2)
bad={p for p in range(NP) if NOP.search(D["P"][p][0])}
wp=[sorted({pa[a] for a in n[6]}-bad) for n in nodes]; yr=[n[1] for n in nodes]
tops=[[t["id"].split("/")[-1] for t in (w.get("topics") or [])[:3]] for w in F]
def build(T):
    co=collections.defaultdict(set); inter=collections.defaultdict(set); nw=collections.Counter(); tv=collections.defaultdict(collections.Counter)
    for n,ps in enumerate(wp):
        if yr[n]>T: continue
        for p in ps:
            nw[p]+=1
            for t in tops[n]: tv[p][t]+=1
        for i in range(len(ps)):
            for j in range(i+1,len(ps)): co[ps[i]].add(ps[j]); co[ps[j]].add(ps[i])
    for k in range(0,len(E),2):
        a,b=E[k],E[k+1]
        if yr[a]>T: continue
        for p in wp[a]:
            for q in wp[b]:
                if p!=q: inter[p].add(q); inter[q].add(p)
    for p,s in co.items(): inter[p]|=s
    norm={p:math.sqrt(sum(v*v for v in c.values())) for p,c in tv.items()}
    return co,inter,nw,tv,norm
def cos(tv,norm,p,q):
    a,b=tv.get(p),tv.get(q)
    if not a or not b: return 0.0
    if len(a)>len(b): a,b=b,a
    return sum(v*b.get(t,0) for t,v in a.items())/(norm[p]*norm[q])
def candidates(p,co,inter,tv,norm,cap=3000):
    aa=collections.Counter()
    for z in inter.get(p,()):
        d=len(inter[z]); w=1/math.log(d+1.5)
        for q in inter[z]:
            if q!=p: aa[q]+=w
    two=set(aa); three=set()
    if len(two)<200:
        for q in list(two)[:300]:
            for r in inter.get(q,()):
                if r!=p and r not in two: three.add(r)
                if len(three)>cap: break
    C={}
    for q in two|three:
        if q in co.get(p,()) or q in bad: continue
        C[q]=(aa.get(q,0.0),cos(tv,norm,p,q),2 if q in two else 3)
    return C
def score(f,w=1.0): return f[0]+w*f[1]
if __name__=="__main__":
    T=2016
    co,inter,nw,tv,norm=build(T)
    after=collections.defaultdict(set); active_after=set()
    for n,ps in enumerate(wp):
        if yr[n]<=T: continue
        for p in ps: active_after.add(p)
        for i in range(len(ps)):
            for j in range(i+1,len(ps)): after[ps[i]].add(ps[j]); after[ps[j]].add(ps[i])
    persons=[p for p in range(NP) if nw[p]>=2 and p in active_after and p in inter and p not in bad]
    newco={p:{q for q in after[p] if q not in co.get(p,()) and nw[q]>=1} for p in persons}
    K=5; R={"T":T,"ventana":"2017-2026","n_personas_evaluadas":len(persons)}
    prec=[];prec_rand2=[];prec_topic=[];prec_aa=[]; pos=[];neg=[]; prec_glob=[]
    allp=np.array([p for p in range(NP) if nw[p]>=1 and p not in bad])
    for p in persons:
        C=candidates(p,co,inter,tv,norm)
        if len(C)<K: continue
        y=newco[p]; keys=list(C)
        s=sorted(keys,key=lambda q:-score(C[q])); prec.append(len(set(s[:K])&y)/K)
        prec_aa.append(len(set(sorted(keys,key=lambda q:-C[q][0])[:K])&y)/K)
        prec_topic.append(len(set(sorted(keys,key=lambda q:-C[q][1])[:K])&y)/K)
        rs=rng.choice(keys,K,replace=False); prec_rand2.append(len(set(rs.tolist())&y)/K)
        rg=rng.choice(allp,K,replace=False); prec_glob.append(len(set(rg.tolist())&y)/K)
        for q in keys:
            if q in y: pos.append(score(C[q]))
        for q in rng.choice(keys,min(5,len(keys)),replace=False):
            if q not in y: neg.append(score(C[q]))
    def boot(v):
        v=np.array(v); m=[v[rng.integers(0,len(v),len(v))].mean() for _ in range(1000)]; return [float(v.mean()),float(np.percentile(m,2.5)),float(np.percentile(m,97.5))]
    from scipy.stats import mannwhitneyu
    pos=np.array(pos);neg=np.array(neg)
    u=mannwhitneyu(pos,neg).statistic; auc=u/(len(pos)*len(neg))
    A=[]
    for _ in range(500):
        a=pos[rng.integers(0,len(pos),len(pos))]; b=neg[rng.integers(0,len(neg),len(neg))]
        A.append(mannwhitneyu(a,b).statistic/(len(a)*len(b)))
    R.update({"n_personas_con_candidatos":len(prec),"k":K,
      "precision_at_5_modelo":boot(prec),"precision_at_5_solo_adamic_adar":boot(prec_aa),"precision_at_5_solo_temas":boot(prec_topic),
      "precision_at_5_azar_entre_candidatos_2_3_saltos":boot(prec_rand2),"precision_at_5_azar_global":boot(prec_glob),
      "AUC_candidatos":float(auc),"AUC_IC95":[float(np.percentile(A,2.5)),float(np.percentile(A,97.5))],"n_pos":int(len(pos)),"n_neg":int(len(neg)),
      "criterio":"Publicar si el IC95 inferior de precision@5 del modelo es >= 2 veces la media del azar entre candidatos y el IC95 inferior del AUC es > 0.60"})
    m=R["precision_at_5_modelo"]; r2=R["precision_at_5_azar_entre_candidatos_2_3_saltos"]
    R["pasa"]=bool(m[1]>=2*r2[0] and R["AUC_IC95"][0]>0.60)
    print(json.dumps(R,indent=1))
    if R["pasa"]:
        co,inter,nw,tv,norm=build(2026); sug=[[] for _ in range(NP)]
        for p in range(NP):
            if nw[p]<1 or p in bad or p not in inter: continue
            C=candidates(p,co,inter,tv,norm)
            s=sorted(C,key=lambda q:-score(C[q]))[:5]
            sug[p]=[[int(q),int(C[q][2]),round(C[q][1],2)] for q in s if score(C[q])>0]
        R["sugerencias_generadas"]=sum(1 for s in sug if s)
        json.dump(sug,open("../datos/colaboradores.json","w"),separators=(",",":"))
    json.dump(R,open("../datos/colaboradores_validacion.json","w"),indent=1,ensure_ascii=False)
