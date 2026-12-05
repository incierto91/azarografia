"""Kernel acumulado κ(k) (Jeong, Néda y Barabási 2003) con control de edad y línea nula barajada.
Π(k) = tasa relativa de citas nuevas (Δk en t+1 entre la media de su celda edad × año) de los trabajos con k citas acumuladas al
final de t. κ(k) = Σ_{1≤k′≤k} Π(k′) (se excluye k = 0, que domina en número). Si Π(k) ∝ k^β, κ(k) ∝ k^(β+1): pendiente 1 = sin apego (todos reciben igual), pendiente 2 =
apego lineal (Barabási–Albert). Pendiente ajustada en 1 ≤ k ≤ k99 (percentil 99 de k; log–log ponderado por n, solo k con n ≥ 20), IC 95% por bootstrap por trabajo (B = 100). Segunda pendiente para k ≥ 5 con 16 puntos espaciados logarítmicamente y sin ponderar (describe la cola).
Paneles por edad (1–3, 4–7, 8–12 años). Nulo: Δk barajado entre trabajos de la misma celda edad × año × subcampo; 50 réplicas.
Salida ../datos/kernel_acumulado.json"""
import json,numpy as np
rng=np.random.default_rng(3)
F=json.load(open("../datos/universo.json"));SJ=json.load(open("../datos/series.json"));done=set(SJ["done"]);N=len(F)
Y0,Y1,YE=1950,2026,2025;T=Y1-Y0+1
py=np.clip(np.array([w["publication_year"] for w in F]),Y0,Y1)
subs={};sf=np.array([subs.setdefault(((w.get("primary_topic") or {}).get("subfield") or {}).get("id",""),len(subs)) for w in F])
C=np.zeros((N,T))
for k,v in SJ["series"].items():
    for y,c in v:
        if Y0<=y<=Y1: C[int(k),max(y,py[int(k)])-Y0]+=c
use=np.array([(i in done) or F[i]["_citas_max"]==0 for i in range(N)]);K=np.cumsum(C,1)
I=[];A=[];Kk=[];Dd=[];Tt=[]
for t in range(1990,YE):
    idx=np.where(use&(py<=t))[0];age=t-py[idx];s=age<=30;idx=idx[s];age=age[s]
    I.append(idx);A.append(age);Tt.append(np.full(len(idx),t));Kk.append(K[idx,t-Y0]);Dd.append(C[idx,t-Y0+1])
I,A,Tt,Kk,Dd=[np.concatenate(x) for x in (I,A,Tt,Kk,Dd)]
def kappa(sel,Dv,kmax,wt=None):
    wt=np.ones(len(Dv)) if wt is None else wt
    cell=(Tt-1990)*31+A;s=sel&(wt>0)
    m=np.bincount(cell[s],weights=(Dv*wt)[s],minlength=cell.max()+1)/np.maximum(np.bincount(cell[s],weights=wt[s],minlength=cell.max()+1),1e-9)
    rel=Dv/np.maximum(m[cell],1e-9);kk=Kk.astype(int);ok=s&(m[cell]>0)&(kk<=kmax)
    num=np.bincount(kk[ok],weights=(rel*wt)[ok],minlength=kmax+1);den=np.bincount(kk[ok],weights=wt[ok],minlength=kmax+1)
    Pi=np.where(den>0,num/np.maximum(den,1e-9),0.0);Pi[0]=0.0;return np.cumsum(Pi),den
def slope(kap,den,kmax,kmin=1):
    if kmin>1:  # puntos espaciados logarítmicamente, sin ponderar: describe la cola
        ks=np.unique(np.round(np.geomspace(kmin,kmax,16)).astype(int));y=kap[ks];w=den[ks];ok=(y>0)&(w>=20)
        if ok.sum()<4: return np.nan
        return float(np.polyfit(np.log(ks[ok]),np.log(y[ok]),1)[0])
    ks=np.arange(1,kmax+1);y=kap[1:kmax+1];w=den[1:kmax+1];ok=(y>0)&(w>=20)
    if ok.sum()<4: return np.nan
    return float(np.polyfit(np.log(ks[ok]),np.log(y[ok]),1,w=np.sqrt(w[ok]))[0])
cellnull=((Tt-1990)*31+A)*len(subs)+sf[I]
def panel(mask,name):
    k95=int(max(5,np.percentile(Kk[mask],99)));kap,den=kappa(mask,Dd,k95);b=slope(kap,den,k95)
    works,inv=np.unique(I,return_inverse=True);bs=[];bs5=[]
    for r in range(100):
        cnt=np.bincount(rng.integers(0,len(works),len(works)),minlength=len(works)).astype(float)
        k2,d2=kappa(mask,Dd,k95,cnt[inv]);bs.append(slope(k2,d2,k95));bs5.append(slope(k2,d2,k95,5))
    idx=np.where(mask)[0];cs=cellnull[idx];o=np.argsort(cs,kind="stable");ii=idx[o];cc=cs[o];brk=np.r_[0,np.where(np.diff(cc))[0]+1,len(cc)];nul=[];nsl=[]
    for r in range(50):
        Dn=Dd.copy();key=cc*1.0+rng.random(len(cc));o2=np.lexsort((rng.random(len(cc)),cc));Dn[ii]=Dd[ii[o2]]
        kn,dn=kappa(mask,Dn,k95);nul.append(kn);nsl.append(slope(kn,dn,k95))
    nul=np.array(nul);ks=np.unique(np.round(np.geomspace(1,k95,24)).astype(int))
    return {"panel":name,"n_obs":int(mask.sum()),"n_trabajos":int(len(np.unique(I[mask]))),"k95":k95,"pendiente":b,
            "pendiente_IC95":[float(np.nanpercentile(bs,2.5)),float(np.nanpercentile(bs,97.5))],"beta":b-1,"pendiente_k5":slope(kap,den,k95,5),"pendiente_k5_IC95":[float(np.nanpercentile(bs5,2.5)),float(np.nanpercentile(bs5,97.5))],"k":ks.tolist(),
            "kappa":[float(kap[k]) for k in ks],"n_k":[int(den[k]) for k in ks],
            "nulo_lo":[float(np.percentile(nul[:,k],2.5)) for k in ks],"nulo_hi":[float(np.percentile(nul[:,k],97.5)) for k in ks],
            "pendiente_nulo":float(np.nanmedian(nsl)),"pendiente_nulo_IC95":[float(np.nanpercentile(nsl,2.5)),float(np.nanpercentile(nsl,97.5))]}
out={"definicion":__doc__,"paneles":[panel(np.ones(len(I),bool),"todas las edades")]}
for lo,hi,nm in ((1,3,"1–3 años"),(4,7,"4–7 años"),(8,12,"8–12 años")): out["paneles"].append(panel((A>=lo)&(A<=hi),nm))
json.dump(out,open("../datos/kernel_acumulado.json","w"),ensure_ascii=False,indent=1)
for p in out["paneles"]: print(p["panel"],p["n_obs"],round(p["pendiente"],3),"k>=5",round(p["pendiente_k5"],3),[round(x,3) for x in p["pendiente_k5_IC95"]],[round(x,3) for x in p["pendiente_IC95"]],"nulo",round(p["pendiente_nulo"],3),flush=True)
