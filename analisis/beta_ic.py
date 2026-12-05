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
# IC fino por perfil de verosimilitud: maximiza sobre s en cada beta (búsqueda acotada)
from scipy.optimize import minimize_scalar
def prof_ll(b):
    r=minimize_scalar(lambda ls:-em(b,np.exp(ls),40,A.copy(),G.copy())[0],bounds=(np.log(s0)-0.5,np.log(s0)+0.5),method="bounded",options={"xatol":1e-3})
    return -r.fun
l0=prof_ll(beta); out=[]
for d in [0.0025,0.005,0.0075,0.01,0.015,0.02,0.03,0.05]:
    for sg in (-1,1):
        out.append([beta+sg*d,prof_ll(beta+sg*d)-l0]); print(out[-1],flush=True)
o=sorted(out); inside=[b for b,l in o if l>=-1.92]+[beta]
res={"beta":beta,"s":s0,"perfil":o,"IC95":[min(inside),max(inside)],"nota":"IC por perfil de verosimilitud (cambio en log-verosimilitud >= -1.92), maximizando la dispersión s en cada beta; resolución de la rejilla 0.0025"}
json.dump(res,open("../datos/beta_re_ic.json","w"),indent=1); print(res)
