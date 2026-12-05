"""Kernel de apego preferencial y modelo con aptitud (Bianconi-Barabási + envejecimiento, familia Wang-Song-Barabási).
Entrada: ../datos/universo.json, ../datos/series.json. Salida: ../datos/modelo.json"""
import json,numpy as np,sys,time
from scipy.optimize import minimize
from scipy.stats import lognorm
rng=np.random.default_rng(0)
F=json.load(open("../datos/universo.json")); SJ=json.load(open("../datos/series.json"))
done=set(SJ["done"]); N=len(F)
Y0,Y1=1950,2026; YE=2025  # último año completo
T=Y1-Y0+1
py=np.array([w["publication_year"] for w in F]); py=np.clip(py,Y0,Y1)
C=np.zeros((N,T),np.float64)
for k,v in SJ["series"].items():
    for y,c in v:
        if Y0<=y<=Y1: C[int(k),max(y,py[int(k)])-Y0]+=c
# usamos solo works procesados por la opción B (los no citados también están "procesados": cero)
uncited=np.array([w["_citas_max"]==0 for w in F])
use=np.array([(i in done) or uncited[i] for i in range(N)])
K=np.cumsum(C,axis=1)   # acumuladas al final de cada año
out={"n_works_usados":int(use.sum()),"info_series":SJ["info"]}
# ---------- observaciones (work, año t) -> Δk en t+1 ----------
def obs(tmin=1990,tmax=YE-1,maxage=30):
    I=[];Tt=[];A=[];k=[];d=[]
    for t in range(tmin,tmax+1):
        ti=t-Y0
        m=use&(py<=t)
        idx=np.where(m)[0]; age=t-py[idx]
        sel=age<=maxage; idx=idx[sel]; age=age[sel]
        I.append(idx);Tt.append(np.full(len(idx),t));A.append(age);k.append(K[idx,ti]);d.append(C[idx,ti+1])
    return [np.concatenate(x) for x in (I,Tt,A,k,d)]
I,Tt,A,Kk,D=obs()
out["n_obs"]=int(len(D))
# ---------- 1) kernel no paramétrico: tasa relativa por bin de k, controlando edad y año ----------
strat=(Tt-1990)*31+A
sm=np.bincount(strat,weights=D)/np.maximum(np.bincount(strat),1)
rel=D/np.maximum(sm[strat],1e-9)
ok=sm[strat]>0
bins=np.unique(np.round(np.geomspace(1,2000,28)).astype(int))
pts=[]
for lo,hi in zip(bins[:-1],bins[1:]):
    m=ok&(Kk>=lo)&(Kk<hi)
    if m.sum()>=30: pts.append([float(np.exp(np.mean(np.log(Kk[m])))),float(rel[m].mean()),int(m.sum())])
m0=ok&(Kk==0); out["kernel_k0"]=[0,float(rel[m0].mean()),int(m0.sum())]
out["kernel_puntos"]=pts
out["sm"]={"t0":1990,"amax":30,"v":[round(float(v),4) for v in sm]}
# ---------- 2) Poisson con efectos fijos de edad y año: E[Δk]=exp(FE)·(k+1)^β ----------
def poisson_fe(D,x,g1,g2,iters=60,wfe=None):
    """D: conteos; x: covariable log(k+1); g1,g2: grupos de efectos fijos. Devuelve beta por perfil (FE cerrados)."""
    def prof(beta):
        lam=np.exp(beta*x); a1=np.ones(g1.max()+1); a2=np.ones(g2.max()+1)
        for _ in range(iters):
            num=np.bincount(g1,weights=D,minlength=len(a1)); den=np.bincount(g1,weights=lam*a2[g2],minlength=len(a1)); a1=np.where(den>0,num/np.maximum(den,1e-300),0)
            num=np.bincount(g2,weights=D,minlength=len(a2)); den=np.bincount(g2,weights=lam*a1[g1],minlength=len(a2)); a2=np.where(den>0,num/np.maximum(den,1e-300),0)
        mu=lam*a1[g1]*a2[g2]
        ll=np.sum(np.where(D>0,D*np.log(np.maximum(mu,1e-300)),0)-mu)
        return -ll
    r=minimize(lambda b:prof(b[0]),[0.8],method="Nelder-Mead",options={"xatol":1e-4,"fatol":1e-3})
    return float(r.x[0])
x=np.log(Kk+1)
g_age=A; g_year=Tt-1990
b_pool=poisson_fe(D,x,g_age,g_year)
# con efectos fijos por artículo (aptitud) + año×edad combinados
g_work=np.unique(I,return_inverse=True)[1]; g_ya=strat
mpos=np.bincount(g_work,weights=D)[g_work]>0   # works con al menos una cita en el periodo
b_work=poisson_fe(D[mpos],x[mpos],g_work[mpos],np.unique(g_ya[mpos],return_inverse=True)[1],iters=40)
out["beta_pooled"]=b_pool; out["beta_within"]=b_work
print("beta pooled",b_pool,"within",b_work,flush=True)
# bootstrap por clúster (works)
def boot(reps=30,within=False):
    ws=np.unique(I); res=[]
    pos={w:np.where(I==w)[0] for w in []}
    order=np.argsort(I,kind="stable"); Is=I[order]; starts=np.searchsorted(Is,ws); ends=np.searchsorted(Is,ws,side="right")
    for r in range(reps):
        pick=rng.choice(len(ws),len(ws))
        idx=np.concatenate([order[starts[p]:ends[p]] for p in pick])
        if not within:
            res.append(poisson_fe(D[idx],x[idx],g_age[idx],g_year[idx],iters=40))
        else:
            # nuevo id por réplica para works repetidos
            rep_id=np.repeat(np.arange(len(pick)),ends[pick]-starts[pick])
            dd=D[idx]; keep=np.bincount(rep_id,weights=dd)[rep_id]>0
            res.append(poisson_fe(dd[keep],x[idx][keep],rep_id[keep],np.unique(g_ya[idx][keep],return_inverse=True)[1],iters=25))
    return [float(np.percentile(res,2.5)),float(np.percentile(res,97.5))]
out["beta_pooled_ic95"]=boot(int(sys.argv[1]) if len(sys.argv)>1 else 20)
out["beta_within_ic95"]=boot(int(sys.argv[2]) if len(sys.argv)>2 else 10,within=True)
print("IC",out["beta_pooled_ic95"],out["beta_within_ic95"],flush=True)
json.dump(out,open("../datos/modelo_kernel.json","w"),indent=1)
