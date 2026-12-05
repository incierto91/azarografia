"""Modelo con aptitud: tasa_it = eta_i * A_t * G_edad * (k_it+1)^beta  (Bianconi-Barabasi con envejecimiento; familia WSB).
Estimación por máxima verosimilitud Poisson con efectos fijos (perfil cerrado), aptitud con prior Gamma (Bayes empírico).
Simulación de 100 historias condicionando el total anual de citas."""
import json,numpy as np,sys
from scipy.stats import spearmanr
from scipy.optimize import minimize
from scipy.special import gammaln
rng=np.random.default_rng(1)
F=json.load(open("../datos/universo.json")); SJ=json.load(open("../datos/series.json"))
N=len(F); Y0,Y1=1950,2026; YE=2025; T=Y1-Y0+1
py=np.clip(np.array([w["publication_year"] for w in F]),Y0,Y1)
C=np.zeros((N,T))
for k,v in SJ["series"].items():
    for y,c in v:
        if Y0<=y<=Y1: C[int(k),max(y,py[int(k)])-Y0]+=c
K=np.cumsum(C,axis=1); Kprev=np.concatenate([np.zeros((N,1)),K[:,:-1]],axis=1)  # acumuladas al inicio del año
MAXA=40
# observaciones: todos los (i,t) con py<=t<=YE ; Δ = C[i,t], k = Kprev[i,t]
ii,tt=np.where((np.arange(T)[None,:]>=(py-Y0)[:,None])&(np.arange(T)[None,:]<=YE-Y0))
age=np.minimum(tt-(py[ii]-Y0),MAXA); D=C[ii,tt]; k=Kprev[ii,tt]
# Efectos aleatorios (Poisson-Gamma, Hausman-Hall-Griliches): eta_i ~ Gamma(s, s), media 1.
# Como todos los artículos nacen con k=0, la condición inicial es común y el estimador con k rezagado es consistente
# bajo el modelo (a diferencia de efectos fijos, sesgado por regresor predeterminado).
Dtot=np.bincount(ii,weights=D,minlength=N)
def em(beta,s,iters=40,A=None,G=None):
    lam=(k+1)**beta
    A=np.ones(T) if A is None else A; G=np.ones(MAXA+1) if G is None else G
    for _ in range(iters):
        mu=lam*A[tt]*G[age]; Mi=np.bincount(ii,weights=mu,minlength=N); eh=(s+Dtot)/(s+Mi)
        den=np.bincount(tt,weights=lam*eh[ii]*G[age],minlength=T); num=np.bincount(tt,weights=D,minlength=T); A=np.where(den>0,num/np.maximum(den,1e-300),0)
        den=np.bincount(age,weights=lam*eh[ii]*A[tt],minlength=MAXA+1); num=np.bincount(age,weights=D,minlength=MAXA+1); G=np.where(den>0,num/np.maximum(den,1e-300),0)
        sc=G.max(); G=G/sc; A=A*sc
    mu=lam*A[tt]*G[age]; Mi=np.bincount(ii,weights=mu,minlength=N)
    ll=np.sum(gammaln(s+Dtot)-gammaln(s)+s*np.log(s)-(s+Dtot)*np.log(s+Mi))+np.sum(np.where(D>0,D*np.log(np.maximum(mu,1e-300)),0))
    return ll,A,G,Mi
state={"A":None,"G":None}
def negll(p):
    beta,ls=p; ll,A,G,_=em(beta,np.exp(ls),25,state["A"],state["G"]); state["A"],state["G"]=A,G; return -ll
r=minimize(negll,[0.8,np.log(0.3)],method="Nelder-Mead",options={"xatol":2e-3,"fatol":0.5,"maxiter":120})
beta=float(r.x[0]); s0=float(np.exp(r.x[1])); r0=s0
ll,A,G,E=em(beta,s0,120,state["A"],state["G"])
# IC de beta por perfil de verosimilitud (aprox. ±1.92 en log-verosimilitud)
def prof_ll(b):
    best=-1e300
    for ls in np.linspace(np.log(s0)-0.6,np.log(s0)+0.6,5):
        best=max(best,em(b,np.exp(ls),30,A.copy(),G.copy())[0])
    return best
grid=np.linspace(beta-0.15,beta+0.15,13); pl=np.array([prof_ll(b) for b in grid])
okb=grid[pl>=pl.max()-1.92]; beta_ic=[float(okb.min()),float(okb.max())]
print("beta RE",beta,"IC",beta_ic,"s",s0,flush=True)
a_post=Dtot+s0; b_post=E+r0
eta_mean=a_post/b_post
from scipy.stats import gamma as Gm
eta_lo=Gm.ppf(0.05,a_post,scale=1/b_post); eta_hi=Gm.ppf(0.95,a_post,scale=1/b_post)
# flujos anuales reales
Ft=C.sum(0).astype(int)
def simular(etas,beta_,seed,keep=False):
    g=np.random.default_rng(seed); kk=np.zeros(N); hist=np.zeros((N,T),np.int32) if keep else None
    order=np.argsort(py); 
    for t in range(T):
        if Ft[t]==0: continue
        el=np.where(py-Y0<=t)[0]
        if len(el)==0: continue
        w=etas[el]*G[np.minimum(t-(py[el]-Y0),MAXA)]*(kk[el]+1)**beta_
        s=w.sum()
        if s<=0: continue
        x=g.multinomial(Ft[t],w/s)
        kk[el]+=x
        if keep: hist[el,t]=x
    return (kk,hist) if keep else kk
H=int(sys.argv[1]) if len(sys.argv)>1 else 100
res=np.zeros((H,N))
for h in range(H):
    et=rng.gamma(a_post,1/b_post)
    res[h]=simular(et,beta,1000+h)
# percentil dentro de cohorte (mismo año) en cada historia
def pct_cohort(vals):
    p=np.zeros_like(vals,dtype=float)
    for y in np.unique(py):
        idx=np.where(py==y)[0]; v=vals[idx]
        o=np.argsort(np.argsort(v,kind="stable"),kind="stable")
        # percentil con empates a la mitad
        sv=np.sort(v); lo=np.searchsorted(sv,v,"left"); hi=np.searchsorted(sv,v,"right")
        p[idx]=(lo+hi)/2/len(v)
    return p
real_c=C.sum(1)
real_p=pct_cohort(real_c)
P=np.array([pct_cohort(res[h]) for h in range(H)])
p10,p50,p90=np.percentile(P,[10,50,90],axis=0); top10=(P>=0.9).mean(0)
# descomposición de varianza del log(1+c), works con edad>=10 (py<=2016)
sel=py<=2016
L=np.log1p(res[:,sel]); tot=L.var(); between=L.mean(0).var(); within=L.var(0).mean()
realv=np.log1p(real_c[sel]).var()
# descomposición poblacional (eta sorteada de la prior estimada, misma eta en R historias)
etp=rng.gamma(s0,1/r0,N); R=20
Lp=np.log1p(np.array([simular(etp,beta,3000+h) for h in range(R)])[:,sel])
pop={"total":float(Lp.var()),"aptitud":float(Lp.mean(0).var()),"azar":float(Lp.var(0).mean())}; pop["frac_aptitud"]=pop["aptitud"]/pop["total"]
# prueba de recuperación: historia simulada con aptitud conocida -> re-estimar aptitud
et_true=etp; kk,hh=simular(et_true,beta,77,keep=True)
Kp=np.concatenate([np.zeros((N,1)),np.cumsum(hh,axis=1)[:,:-1]],axis=1)
Es=np.bincount(ii,weights=(Kp[ii,tt]+1)**beta*A[tt]*G[age],minlength=N); Ds=np.bincount(ii,weights=hh[ii,tt],minlength=N)
eh=(Ds+s0)/(Es+r0)
ok=sel
rec=float(spearmanr(et_true[ok],eh[ok]).correlation)
# modelo "todos iguales" (eta=1) y "sin apego" (beta=0)
eq=np.array([simular(np.ones(N),beta,5000+h) for h in range(20)]); un=np.array([simular(np.ones(N),0.0,7000+h) for h in range(20)])
Leq=np.log1p(eq[:,sel]); 
# ventaja temprana (real): works py<=2013, citas en sus primeros 3 años
early=np.array([C[i,py[i]-Y0:py[i]-Y0+3].sum() for i in range(N)])
s2=py<=2013
pe=pct_cohort(np.where(s2,early,0)); pf=real_p
def cond(pe,pf,mask): m=mask&(pe>=0.9); return float((pf[m]>=0.9).mean()) if m.sum() else None
eq_early=[]
for h in range(5):
    kk,hh=simular(np.ones(N),beta,9000+h,keep=True)
    ee=np.array([hh[i,py[i]-Y0:py[i]-Y0+3].sum() for i in range(N)])
    eq_early.append(cond(pct_cohort(np.where(s2,ee,0)),pct_cohort(kk),s2&(np.array([F[i]["_citas_max"] for i in range(N)])>=0)))
out={"beta_modelo":beta,"beta_ic95":beta_ic,"estimador":"Poisson-Gamma efectos aleatorios (HHG), FE de año y edad","loglik":float(ll),"prior_gamma":[float(s0),float(r0)],"G_edad":G.tolist(),"A_anio":A.tolist(),"Ft":Ft.tolist(),"historias":H,
  "varianza":{"total_sim":float(tot),"aptitud":float(between),"azar":float(within),"frac_aptitud":float(between/tot),"frac_azar":float(within/tot),"real":float(realv),"todos_iguales_var":float(Leq.var()),"n":int(sel.sum())},
  "recuperacion_spearman_aptitud":rec,"varianza_poblacional":pop,
  "ventaja_temprana":{"real_P_top10final_dado_top10temprano":cond(pe,pf,s2),"real_spearman":float(spearmanr(pe[s2],pf[s2]).correlation),"todos_iguales_P":float(np.mean(eq_early)),"base":0.1},
  "concentracion_sim":{"real_top1":None}}
json.dump(out,open("../datos/modelo_aptitud.json","w"),indent=1)
np.savez_compressed("../datos/modelo_por_work.npz",apost=a_post,bpost=b_post,eta=eta_mean,eta_lo=eta_lo,eta_hi=eta_hi,p10=p10,p50=p50,p90=p90,top10=top10,real_p=real_p,early=early,real_c=real_c,eq=eq[:3],un=un[:3])
print(json.dumps({k:out[k] for k in ("beta_modelo","varianza","recuperacion_spearman_aptitud","varianza_poblacional","ventaja_temprana")},indent=1))
