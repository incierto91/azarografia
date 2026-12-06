"""Clauset-Shalizi-Newman (2009) sobre histogramas (valor -> frecuencia), distribuciones discretas."""
import numpy as np, json, sys
from scipy.special import zeta
from scipy.optimize import minimize_scalar, minimize
from scipy.stats import norm, chi2

def tail(v,w,xmin):
    m=v>=xmin; return v[m].astype(float),w[m].astype(float)

def alpha_pl(v,w,xmin):
    n=w.sum(); sl=(w*np.log(v)).sum()
    f=lambda a: n*np.log(zeta(a,xmin))+a*sl
    r=minimize_scalar(f,bounds=(1.01,6),method="bounded",options={"xatol":1e-5})
    return r.x

def cdf_pl(vs,a,xmin):  # P(X<=v | X>=xmin)
    return 1-zeta(a,vs+1)/zeta(a,xmin)

def ks_pl(v,w,a,xmin):
    o=np.argsort(v); v=v[o]; w=w[o]; n=w.sum()
    emp=np.cumsum(w)/n
    th=cdf_pl(v,a,xmin)
    prev=np.concatenate([[0],emp[:-1]])
    return max(np.max(np.abs(emp-th)),np.max(np.abs(prev-th)))

def fit(v,w,cands=None,minn=50):
    """v: valores distintos >=1 ; w: frecuencias. Devuelve (alpha,xmin,D,ntail)."""
    o=np.argsort(v); v=v[o]; w=w[o]
    if cands is None:
        cum=np.cumsum(w[::-1])[::-1]               # n en cola >= v
        ok=v[cum>=minn]
        # rejilla: hasta ~80 candidatos repartidos en log
        cands=np.unique(np.round(np.geomspace(1,max(ok.max(),2),80)).astype(int)); cands=cands[np.isin(cands,v)|True]
        cands=[c for c in cands if c<=ok.max()]
    best=None
    for xm in cands:
        vt,wt=tail(v,w,xm)
        if wt.sum()<minn: continue
        a=alpha_pl(vt,wt,xm); d=ks_pl(vt,wt,a,xm)
        if best is None or d<best[2]: best=(a,xm,d,int(wt.sum()))
    return best

def sample_hist(v,w,n,rng):
    p=w/w.sum(); k=rng.multinomial(n,p); m=k>0; return v[m],k[m]

def draw_pl(a,xmin,n,rng,kmax=10**7):
    ks=np.arange(xmin,kmax); 
    # cola exacta por inversión: sumas acumuladas parciales con zeta
    u=rng.random(n)
    # P(X>=k)=zeta(a,k)/zeta(a,xmin); invertir por búsqueda binaria vectorizada sobre rejilla log
    grid=np.unique(np.round(np.geomspace(xmin,kmax,4000)).astype(int))
    sf=zeta(a,grid)/zeta(a,xmin)   # P(X>=grid)
    # para u: mayor k con sf>=u (interpolación geométrica entre puntos de rejilla, luego se refina por zeta)
    idx=np.searchsorted(-sf,-u,side="right")-1; idx=np.clip(idx,0,len(grid)-2)
    lo=grid[idx]; hi=grid[idx+1]
    out=lo.copy()
    # búsqueda binaria exacta
    L=lo.copy(); H=hi.copy()
    for _ in range(40):
        mid=(L+H)//2; sfm=zeta(a,mid)/zeta(a,xmin)
        cond=sfm>=u; L=np.where(cond,mid,L); H=np.where(cond,H,mid)
        if np.all(H-L<=1): break
    return L

# ----- alternativas, ajustadas por MLE sobre la cola x>=xmin (discretas, truncadas) -----
def _ll_exp(l,v,w,xmin):  # pmf ∝ exp(-l k), k>=xmin
    return np.log(1-np.exp(-l))-l*(v-xmin)
def fit_exp(v,w,xmin):
    n=w.sum(); m=(w*(v-xmin)).sum()/n
    l=np.log(1+1/m) if m>0 else 10
    return l,(w*_ll_exp(l,v,w,xmin))

def lognorm_pmf(v,mu,s,xmin):
    z=lambda k: norm.cdf((np.log(k)-mu)/s)
    num=z(v+.5)-z(v-.5)
    den=1-z(xmin-.5)
    return num/den
def fit_lognorm(v,w,xmin):
    n=w.sum(); lv=np.log(v); mu0=(w*lv).sum()/n; s0=np.sqrt((w*(lv-mu0)**2).sum()/n)+0.1
    def nll(p):
        mu,ls=p; s=np.exp(ls); pm=lognorm_pmf(v,mu,s,xmin)
        if np.any(pm<=0) or not np.all(np.isfinite(pm)): return 1e18
        return -(w*np.log(pm)).sum()
    best=None
    for st in [(mu0,np.log(s0)),(np.log(xmin)-1,np.log(1.5)),(np.log(xmin)+1,np.log(1.0))]:
        r=minimize(nll,st,method="Nelder-Mead",options={"xatol":1e-6,"fatol":1e-8,"maxiter":2000})
        if best is None or r.fun<best.fun: best=r
    mu,s=best.x[0],np.exp(best.x[1])
    return (mu,s),(w*0+np.log(np.maximum(lognorm_pmf(v,mu,s,xmin),1e-300)))

def fit_cutoff(v,w,xmin,a0):
    K=int(min(max(v.max()*20,10**5),3*10**6)); ks=np.arange(xmin,K+1).astype(float); lk=np.log(ks)
    sl=(w*np.log(v)).sum(); sk=(w*v).sum(); n=w.sum()
    def nll(p):
        a,ll=p; lam=np.exp(ll)
        lz=np.log(np.sum(np.exp(-a*lk-lam*ks)))
        return n*lz+a*sl+lam*sk
    best=None
    for st in [(a0,np.log(1e-3)),(1.5,np.log(1e-2)),(2.0,np.log(1e-4)),(1.2,np.log(1e-1))]:
        r=minimize(nll,st,method="Nelder-Mead",options={"xatol":1e-5,"fatol":1e-7,"maxiter":600})
        if best is None or r.fun<best.fun: best=r
    a,lam=best.x[0],np.exp(best.x[1])
    lz=np.log(np.sum(np.exp(-a*lk-lam*ks)))
    return (a,lam),(-a*np.log(v)-lam*v-lz)

def compare(v,w,a,xmin):
    vt,wt=tail(v,w,xmin); n=wt.sum()
    llpl=-np.log(zeta(a,xmin))-a*np.log(vt)
    res={"n_tail":int(n)}
    def vuong(llA,llB):
        d=llA-llB; R=(wt*d).sum(); mu=R/n; sd=np.sqrt((wt*(d-mu)**2).sum()/n)
        z=R/(sd*np.sqrt(n)) if sd>0 else 0; return float(R),float(2*norm.sf(abs(z)))
    (p_e,ll_e)=fit_exp(vt,wt,xmin); R,p=vuong(llpl,ll_e); res["exponencial"]={"param":{"lambda":float(p_e)},"R":R,"p":p}
    (p_l,ll_l)=fit_lognorm(vt,wt,xmin); R,p=vuong(llpl,ll_l); res["lognormal"]={"param":{"mu":float(p_l[0]),"sigma":float(p_l[1])},"R":R,"p":p}
    (p_c,ll_c)=fit_cutoff(vt,wt,xmin,a); R=float((wt*(ll_c-llpl)).sum())
    res["potencia_con_corte"]={"param":{"alpha":float(p_c[0]),"lambda":float(p_c[1])},"R":-R,"p":float(chi2.sf(2*R,1)) if R>0 else 1.0,"nota":"R>0 favorece potencia pura; prueba anidada chi2(1)"}
    return res

def hist_arrays(H):
    v=np.array([int(k) for k in H]); w=np.array([H[k] for k in H]); o=np.argsort(v); return v[o],w[o]

def gof_pvalue(v,w,a,xmin,D,reps,rng):
    """CSN: bootstrap semiparamétrico."""
    n=int(w.sum()); m=v<xmin; nb=int(w[m].sum()); ntail=n-nb
    vb,wb=v[m],w[m]; cnt=0
    for r in range(reps):
        k=rng.binomial(n,ntail/n)
        tl=draw_pl(a,xmin,k,rng)
        if n-k>0 and len(vb)>0:
            bv,bk=sample_hist(vb,wb,n-k,rng)
        else: bv,bk=np.array([],int),np.array([],int)
        allv=np.concatenate([bv,tl]); u,c=np.unique(allv,return_counts=True)
        mask=u>=1; u,c=u[mask],c[mask]
        f=fit(u,c)
        if f and f[2]>=D: cnt+=1
    return cnt/reps

def concentracion(H):
    v,w=hist_arrays(H); n=w.sum(); T=(v*w).sum()
    # expandir implícito: top q% por mayor a menor
    o=np.argsort(-v); vv=v[o]; ww=w[o]; cw=np.cumsum(ww); cs=np.cumsum(vv*ww)
    def top(q):
        k=n*q; i=np.searchsorted(cw,k); prev_c=cw[i-1] if i>0 else 0; prev_s=cs[i-1] if i>0 else 0
        return float((prev_s+(k-prev_c)*vv[i])/T)
    # gini
    asc=np.argsort(v); va=v[asc]; wa=w[asc]; cwa=np.cumsum(wa); csa=np.cumsum(va*wa)
    # Gini = 1 - sum_i w_i (S_i + S_{i-1}) / (n T)
    S=csa; Sp=np.concatenate([[0],csa[:-1]])
    gini=1-(wa*(S+Sp)).sum()/(n*T)
    return {"n":int(n),"citas":int(T),"top1":top(.01),"top10":top(.10),"gini":float(gini),"max":int(v.max()),"cero":float(w[v==0].sum()/n),
            "media":float(T/n),"mediana":float(v[np.searchsorted(np.cumsum(w),n/2)])}

def analisis(H,reps_boot=100,reps_gof=100,seed=0,completo=True):
    rng=np.random.default_rng(seed)
    v,w=hist_arrays(H); m=v>=1; v1,w1=v[m],w[m]
    f=fit(v1,w1); a,xm,D,nt=f
    out={"concentracion":concentracion(H),"alpha":float(a),"xmin":int(xm),"D":float(D),"n_cola":int(nt),"n_citados":int(w1.sum())}
    if completo:
        bs=[]
        for _ in range(reps_boot):
            bv,bk=sample_hist(v1,w1,int(w1.sum()),rng); r=fit(bv,bk); bs.append((r[0],r[1]))
        al=np.array([b[0] for b in bs]); xs=np.array([b[1] for b in bs])
        out["alpha_ic95"]=[float(np.percentile(al,2.5)),float(np.percentile(al,97.5))]; out["alpha_sd"]=float(al.std())
        out["xmin_ic95"]=[float(np.percentile(xs,2.5)),float(np.percentile(xs,97.5))]
        out["gof_p"]=gof_pvalue(v1,w1,a,xm,D,reps_gof,rng)
        out["comparacion"]=compare(v1,w1,a,xm)
    return out
