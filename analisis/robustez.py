"""Pruebas contra alternativas, modelos nulos, sensibilidad y robustez de las tres afirmaciones centrales:
 (a) la cola de citas es muy pesada; (b) la tasa de citas nuevas crece con las citas acumuladas (β > 0 con IC);
 (c) hay mucha dispersión entre trabajos iguales en lo que se ve al publicar (gemelos).
Modelo: tasa_it = η_i · A_t · G_edad · (k_it + 1)^β, η_i ~ Gamma(s, s) (Poisson–Gamma; Hausman, Hall y Griliches 1984).
 Casos: aptitud + apego (Bianconi–Barabási con envejecimiento, familia WSB), solo aptitud (β = 0), solo apego sin
 aptitud (s → ∞, BA con envejecimiento), BA lineal con aptitud (β = 1).
Nulo de red: se barajan los años de las citas entre los trabajos de la misma cohorte (mismo año de publicación): conserva
 el grado final de cada trabajo, el total de citas de cada año y cada cohorte, y que nadie sea citado antes de nacer;
 destruye el vínculo entre citas pasadas y futuras de cada trabajo. Si β (efectos aleatorios) refleja apego y no
 heterogeneidad, en el nulo debe dar ≈ 0.
Semillas fijas. Salida ../datos/robustez.json. Uso: python3 robustez.py  (≈ 15–30 min con 8 núcleos)."""
import json,glob,collections,os,sys,numpy as np
from scipy.special import gammaln
from scipy.optimize import minimize,minimize_scalar
from multiprocessing import Pool
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import csn
SEED=20261205
F=json.load(open("../datos/universo.json")); SJ=json.load(open("../datos/series.json")); done=set(SJ["done"])
N=len(F); Y0,Y1,YE=1950,2026,2025; T=Y1-Y0+1; MAXA=40
py=np.clip(np.array([w["publication_year"] for w in F]),Y0,Y1)
sub=np.array([(((w.get("primary_topic") or {}).get("subfield") or {}).get("id") or "").split("/")[-1] for w in F])
use=np.array([(i in done) or F[i]["_citas_max"]==0 for i in range(N)])
def serie_C(excluir_auto=False):
    C=np.zeros((N,T))
    if not excluir_auto:
        for k,v in SJ["series"].items():
            for y,c in v:
                if Y0<=y<=Y1: C[int(k),max(y,py[int(k)])-Y0]+=c
        return C,None
    M=json.load(open("../descarga/citantes_meta.json"))
    v2w={v.split("/")[-1]:n for n,w in enumerate(F) for v in w["_versiones"]}
    au=[{(a["author"].get("id") or "").split("/")[-1] for a in w["authorships"]}-{""} for w in F]
    cit=collections.defaultdict(dict);auto=collections.defaultdict(set)
    for fn in sorted(glob.glob("../descarga/citantes/lote_*.json"))+sorted(glob.glob("../descarga/citantes/inc_*.json")):
        for cid,yr,tg in json.load(open(fn))["r"]:
            if yr is None: continue
            ca=set((M.get(cid) or [[]])[0] or [])
            for t in tg:
                n=v2w.get(t)
                if n is None: continue
                cit[n][cid]=yr
                if ca & au[n]: auto[n].add(cid)
    tot=sum(len(m) for m in cit.values());na=sum(len(s) for s in auto.values())
    for n,m in cit.items():
        for cid,y in m.items():
            if cid in auto[n] or not (Y0<=y<=Y1): continue
            C[n,max(y,py[n])-Y0]+=1
    return C,{"citas":tot,"autocitas":na,"proporcion":na/max(tot,1),"metadatos_cobertura":sum(1 for m in cit.values() for c in m if c in M)/max(tot,1)}
def obs(C,works=None,t0=None,t1=None):
    K=np.cumsum(C,1);Kp=np.concatenate([np.zeros((N,1)),K[:,:-1]],1)
    m=(np.arange(T)[None,:]>=(py-Y0)[:,None])&(np.arange(T)[None,:]<=YE-Y0)&use[:,None]
    if works is not None: m&=works[:,None]
    if t0 is not None: m&=(np.arange(T)[None,:]>=t0-Y0)
    if t1 is not None: m&=(np.arange(T)[None,:]<=t1-Y0)
    ii,tt=np.where(m);age=np.minimum(tt-(py[ii]-Y0),MAXA)
    return dict(ii=ii,tt=tt,age=age,D=C[ii,tt],k=Kp[ii,tt])
def em(O,beta,s,iters=30,A=None,G=None):
    ii,tt,age,D,k=O["ii"],O["tt"],O["age"],O["D"],O["k"];Dtot=np.bincount(ii,weights=D,minlength=N)
    lam=(k+1)**beta;A=np.ones(T) if A is None else A.copy();G=np.ones(MAXA+1) if G is None else G.copy()
    for _ in range(iters):
        mu=lam*A[tt]*G[age];Mi=np.bincount(ii,weights=mu,minlength=N);eh=(s+Dtot)/(s+Mi)
        den=np.bincount(tt,weights=lam*eh[ii]*G[age],minlength=T);num=np.bincount(tt,weights=D,minlength=T);A=np.where(den>0,num/np.maximum(den,1e-300),0)
        den=np.bincount(age,weights=lam*eh[ii]*A[tt],minlength=MAXA+1);num=np.bincount(age,weights=D,minlength=MAXA+1);G=np.where(den>0,num/np.maximum(den,1e-300),0)
        sc=G.max();G=G/sc;A=A*sc
    mu=lam*A[tt]*G[age];Mi=np.bincount(ii,weights=mu,minlength=N);act=np.bincount(ii,minlength=N)>0
    ll=np.sum((gammaln(s+Dtot)-gammaln(s)+s*np.log(s)-(s+Dtot)*np.log(s+Mi))[act])+np.sum(np.where(D>0,D*np.log(np.maximum(mu,1e-300)),0))-np.sum(gammaln(D+1))
    return ll,A,G
def ajusta(O,beta=None,s=None,maxiter=90):
    """MV de (β, log s); si se fija β o s, se maximiza sobre el otro."""
    st={"A":None,"G":None}
    def f(b,ls):
        ll,A,G=em(O,b,np.exp(ls),25,st["A"],st["G"]);st["A"],st["G"]=A,G;return -ll
    if beta is None and s is None:
        r=minimize(lambda p:f(p[0],p[1]),[0.3,np.log(0.4)],method="Nelder-Mead",options={"xatol":2e-3,"fatol":0.2,"maxiter":maxiter});b,ls=r.x
    elif beta is not None and s is None:
        r=minimize_scalar(lambda ls:f(beta,ls),bounds=(np.log(0.02),np.log(50)),method="bounded",options={"xatol":2e-3});b,ls=beta,r.x
    else:
        r=minimize_scalar(lambda b:f(b,np.log(s)),bounds=(-0.5,1.6),method="bounded",options={"xatol":1e-3});b,ls=r.x,np.log(s)
    ll,_,_=em(O,b,np.exp(ls),80,st["A"],st["G"])
    return {"beta":float(b),"s":float(np.exp(ls)),"ll":float(ll),"n_obs":int(len(O["D"])),"n_trabajos":int(len(np.unique(O["ii"]))),"citas":int(O["D"].sum())}
def ic_beta(O,fit,pasos=(0.01,0.02,0.04)):
    """IC 95% por perfil (s fijo en ŝ: aproximación conservadora hacia lo estrecho; se reporta como tal)."""
    lo=hi=fit["beta"]
    for d in pasos:
        for sg in (-1,1):
            ll,_,_=em(O,fit["beta"]+sg*d,fit["s"],60)
            if fit["ll"]-ll<=1.92: lo=min(lo,fit["beta"]+sg*d) if sg<0 else lo;hi=max(hi,fit["beta"]+sg*d) if sg>0 else hi
    return [lo-0.005,hi+0.005]
def baraja(C,seed):
    rng=np.random.default_rng(seed);C2=np.zeros_like(C)
    for y in np.unique(py):
        ws=np.where(use&(py==y))[0]
        if not len(ws): continue
        sub_=C[ws].astype(int);tot=sub_.sum(1)
        yrs=np.repeat(np.tile(np.arange(T),len(ws)),sub_.ravel());rng.shuffle(yrs)
        owner=np.repeat(np.arange(len(ws)),tot)
        np.add.at(C2,(ws[owner],yrs),1)
    C2[~use]=C[~use];return C2
def kslope(C):
    """Pendiente del kernel acumulado κ(k) (como kernel_acumulado.py: todas las edades ≤ 30, t = 1990–2024, k ≥ 1 hasta k99, ponderada por n)."""
    K=np.cumsum(C,1);I=[];A=[];Kk=[];Dd=[];Tt=[]
    for t in range(1990,YE):
        idx=np.where(use&(py<=t))[0];ag=t-py[idx];s=ag<=30;idx=idx[s];ag=ag[s]
        A.append(ag);Tt.append(np.full(len(idx),t));Kk.append(K[idx,t-Y0]);Dd.append(C[idx,t-Y0+1])
    A,Tt,Kk,Dd=[np.concatenate(x) for x in (A,Tt,Kk,Dd)];cell=(Tt-1990)*31+A
    m=np.bincount(cell,weights=Dd)/np.maximum(np.bincount(cell),1);rel=Dd/np.maximum(m[cell],1e-9);kk=Kk.astype(int);kmax=int(np.percentile(Kk,99))
    ok=(m[cell]>0)&(kk<=kmax);num=np.bincount(kk[ok],weights=rel[ok],minlength=kmax+1);den=np.bincount(kk[ok],minlength=kmax+1)
    Pi=np.where(den>0,num/np.maximum(den,1),0.0);Pi[0]=0;kap=np.cumsum(Pi);ks=np.arange(1,kmax+1);y=kap[1:];w=den[1:];o=(y>0)&(w>=20)
    return float(np.polyfit(np.log(ks[o]),np.log(y[o]),1,w=np.sqrt(w[o]))[0])
def concentr(c):
    c=np.sort(np.asarray(c,float))[::-1];s=c.sum();n=len(c)
    return {"top1":float(c[:max(1,n//100)].sum()/s),"top10":float(c[:max(1,n//10)].sum()/s),"gini":float(1-2*np.sum(np.cumsum(np.sort(c)))/(n*s)+1/n)}
def colas(c,reps=0):
    H=collections.Counter(int(x) for x in c if x>=1);v,w=csn.hist_arrays({str(k):n for k,n in H.items()})
    a,xm,Dks=csn.fit(v,w)[:3]
    cmp=csn.compare(v,w,a,xm)
    return {"alpha":float(a),"xmin":int(xm),"n_cola":int(w[v>=xm].sum()),"comparacion":{k:{"R":float(x["R"]),"p":float(x["p"])} for k,x in cmp.items() if isinstance(x,dict) and "R" in x}}
def gana(cmp):
    """Quién gana frente a la ley de potencias: R > 0 favorece potencia; p < 0.1 = diferencia significativa."""
    out={}
    for k,x in cmp.items(): out[k]="potencia" if (x["R"]>0 and x["p"]<0.1) else (k if (x["R"]<0 and x["p"]<0.1) else "empate")
    return out
def tarea(t):
    kind,arg=t
    if kind=="nulo":
        C=baraja(C0,SEED+arg);O=obs(C);f=ajusta(O);f0=ajusta(O,beta=0.0);f["LR_solo_aptitud"]=float(2*(f["ll"]-f0["ll"]));f["kappa_pendiente"]=kslope(C);return (t,f)
    if kind=="full":
        O=obs(C0);f=ajusta(O,maxiter=140);f["IC95"]=ic_beta(O,f);f["kappa_pendiente"]=kslope(C0);return (t,f)
    if kind=="b0": return (t,ajusta(obs(C0),beta=0.0))
    if kind=="b1": return (t,ajusta(obs(C0),beta=1.0))
    if kind=="sinf": return (t,ajusta(obs(C0),s=1e5))
    if kind=="ventana":
        O=obs(C0,t0=arg[0],t1=arg[1]);f=ajusta(O);f["IC95"]=ic_beta(O,f);return (t,f)
    if kind=="sub":
        O=obs(C0,works=(sub==arg));f=ajusta(O);f["IC95"]=ic_beta(O,f);return (t,f)
    if kind=="noauto":
        O=obs(CA);f=ajusta(O);f["IC95"]=ic_beta(O,f);return (t,f)
    if kind=="muestra":
        frac,r=arg;rng=np.random.default_rng(SEED+int(frac*100)*10+r);w=rng.random(N)<frac;O=obs(C0,works=w);f=ajusta(O,maxiter=70)
        cs=colas(np.array([x["_citas_max"] for x in F])[w]);f["alpha"]=cs["alpha"];f["xmin"]=cs["xmin"];f["lognormal_R"]=cs["comparacion"]["lognormal"]["R"];return (t,f)
C0,_=serie_C(False)
CA,AUTO=serie_C(True)
if __name__=="__main__":
    R={"definicion":__doc__,"semilla":SEED}
    tareas=[("full",0),("b0",0),("b1",0),("sinf",0)]+[("nulo",i) for i in range(12)]+[("ventana",v) for v in ((1990,2004),(2005,2014),(2015,2025))]
    tareas+=[("sub",s) for s,_ in collections.Counter(sub[use]).most_common(3)]+[("noauto",0)]+[("muestra",(f,r)) for f in (0.25,0.5) for r in range(3)]
    with Pool(8) as p: res=dict((tuple(k) if not isinstance(k[1],tuple) else (k[0],k[1]),v) for k,v in p.imap_unordered(tarea,tareas))
    get=lambda k,a=0:res[(k,a)]
    full=get("full");R["modelo"]={"aptitud_y_apego":full,"solo_aptitud_beta0":get("b0"),"apego_lineal_beta1":get("b1"),"apego_sin_aptitud":get("sinf")}
    for k in ("solo_aptitud_beta0","apego_lineal_beta1","apego_sin_aptitud"):
        m=R["modelo"][k];m["LR_contra_completo"]=float(2*(full["ll"]-m["ll"]));m["dAIC"]=float(2*(full["ll"]-m["ll"])-2*1)
    nul=[get("nulo",i) for i in range(12)];bn=np.array([x["beta"] for x in nul]);ln=np.array([x["LR_solo_aptitud"] for x in nul]);kn=np.array([x["kappa_pendiente"] for x in nul])
    lr_obs=R["modelo"]["solo_aptitud_beta0"]["LR_contra_completo"]
    R["nulo_barajado"]={"replicas":nul,"n":len(nul),"beta_media":float(bn.mean()),"beta_rango":[float(bn.min()),float(bn.max())],"beta_sd":float(bn.std(ddof=1)),
      "exceso_beta":float(full["beta"]-bn.mean()),"exceso_beta_IC95_aprox":[float(full["IC95"][0]-bn.mean()-1.96*bn.std(ddof=1)),float(full["IC95"][1]-bn.mean()+1.96*bn.std(ddof=1))],
      "LR_solo_aptitud_nulo_media":float(ln.mean()),"LR_solo_aptitud_nulo_max":float(ln.max()),"LR_solo_aptitud_observado":lr_obs,
      "kappa_pendiente_nulo_media":float(kn.mean()),"kappa_pendiente_nulo_rango":[float(kn.min()),float(kn.max())],"kappa_pendiente_observada":full["kappa_pendiente"],
      "p_empirico_beta":float((1+np.sum(bn>=full["beta"]))/(1+len(bn)))}
    R["ventanas"]={f"{a}-{b}":get("ventana",(a,b)) for a,b in ((1990,2004),(2005,2014),(2015,2025))}
    SUBN={"2000":"Economía, Econometría y Finanzas (general)","2002":"Economía y Econometría","2003":"Finanzas"}
    try:
        sys.path.insert(0,"..");import campo as CP;SUBN={k:v[0] for k,v in CP.CAMPO.get("subcampos",{}).items()}
    except Exception: pass
    R["subcampos"]={SUBN.get(s,s):get("sub",s) for s,_ in collections.Counter(sub[use]).most_common(3)}
    R["sin_autocitas"]={"modelo":get("noauto"),"autocitas":AUTO}
    R["muestra"]={str(f):[get("muestra",(f,r)) for r in range(3)] for f in (0.25,0.5)}
    # colas: todos, sin autocitas (totales de la opción B), por subcampo, por ventana de publicación, xmin fijos
    cmax=np.array([w["_citas_max"] for w in F],float)
    R["colas"]={"todos":colas(cmax),"sin_autocitas_serieB":colas(CA.sum(1)),"con_autocitas_serieB":colas(C0.sum(1))}
    for s in R["subcampos"]: pass
    for s,_ in collections.Counter(sub).most_common(3): R["colas"]["subcampo_"+SUBN.get(s,s)]=colas(cmax[sub==s])
    for a,b in ((1950,1999),(2000,2009),(2010,2016)): R["colas"][f"publicados_{a}-{b}"]=colas(cmax[(py>=a)&(py<=b)])
    H=collections.Counter(int(x) for x in cmax if x>=1);v,w=csn.hist_arrays({str(k):n for k,n in H.items()});xg=[]
    for xm in (10,20,40,66,100,150):
        vt,wt=csn.tail(v,w,xm);a=csn.alpha_pl(vt,wt,xm);cmp=csn.compare(v,w,a,xm)
        xg.append({"xmin":xm,"alpha":float(a),"n_cola":int(wt.sum()),"KS":float(csn.ks_pl(vt,wt,a,xm)),"comparacion":{k:{"R":float(x["R"]),"p":float(x["p"])} for k,x in cmp.items() if isinstance(x,dict) and "R" in x}})
    R["xmin_fijos"]=xg
    for k,x in R["colas"].items(): x["gana"]=gana(x["comparacion"])
    for x in xg: x["gana"]=gana(x["comparacion"])
    # mundo por cohorte (ya calculado en csn_resumen) y años en que la potencia pierde
    CS=json.load(open("../datos/csn_resumen.json"));mund={}
    for k,x in sorted(CS["mundo"].items()):
        c={kk:{"R":vv["R"],"p":vv["p"]} for kk,vv in x["comparacion"].items() if isinstance(vv,dict) and "R" in vv};mund[k.replace("campo_","")]={"alpha":x["alpha"],"xmin":x["xmin"],"n_cola":x["n_cola"],"gof_p":x["gof_p"],"gana":gana(c),"comparacion":c}
    R["mundo_por_anio"]=mund
    # concentración: autocitas fuera y desambiguación (personas)
    R["concentracion"]={"trabajos_todos":concentr(cmax),"trabajos_serieB_con_autocitas":concentr(C0.sum(1)),"trabajos_serieB_sin_autocitas":concentr(CA.sum(1))}
    D=json.load(open("../datos/sitio_datos.json"));nodes=D["nodes"]
    def per(groups):
        tot=collections.Counter()
        for n,nd in enumerate(nodes):
            for g in {groups(a) for a in nd[6]}: tot[g]+=nd[4]
        return concentr(list(tot.values()))|{"n":len(tot)}
    import unicodedata,re
    norm=lambda s:re.sub(r"[^a-z ]","",unicodedata.normalize("NFKD",s.lower()).encode("ascii","ignore").decode()).split()
    def solo_nombre(a):
        t=norm(D["auth"][a][1]);return (t[0][:1]+" "+t[-1]) if t else str(a)
    R["desambiguacion"]={"perfiles_openalex_sin_fusionar":per(lambda a:a),"reglas_del_sitio":per(lambda a:D["pa"][a]),"agresiva_inicial_y_apellido":per(solo_nombre)}
    # otras fuentes (submuestras)
    FA=json.load(open("../datos/fuentes_alternativas.json"));R["otras_fuentes"]={"semantic_scholar":FA.get("semantic_scholar"),"robustez_csn":FA.get("robustez_csn"),"robustez_gemelos":FA.get("robustez_gemelos"),"robustez_concentracion":FA.get("robustez_concentracion"),"crossref":json.load(open("../datos/rigor.json")).get("crossref")}
    json.dump(R,open("../datos/robustez.json","w"),ensure_ascii=False,indent=1,default=float)
    m=R["modelo"];print({k:(round(v["beta"],3),round(v.get("LR_contra_completo",0),1)) for k,v in m.items()});print("nulo",R["nulo_barajado"]["beta_media"],R["nulo_barajado"]["beta_rango"])
    print({k:round(v["beta"],3) for k,v in R["ventanas"].items()},{k:round(v["beta"],3) for k,v in R["subcampos"].items()},round(R["sin_autocitas"]["modelo"]["beta"],3),AUTO)
