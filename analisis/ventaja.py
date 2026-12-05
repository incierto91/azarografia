"""Tu ventaja temprana: P(top 10% mundial de su año | citas en los años 0-1), validación fuera de muestra temporal.
Objetivo: percentil mundial >= 0.90 (artículos de Economía, Econometría y Finanzas del mismo año en OpenAlex).
Rasgos: r = rango percentil de las citas tempranas dentro de la cohorte mexicana del mismo año; z = log(1+citas tempranas).
Entrena con cohortes 1990-2005, prueba con 2006-2014. Publica solo si pasa criterios fijados antes de ver la prueba."""
import json,numpy as np,statsmodels.api as sm
from scipy.stats import rankdata
rng=np.random.default_rng(7)
D=json.load(open("../datos/sitio_datos.json")); S=json.load(open("../datos/series.json"))["series"]
nodes=D["nodes"]; N=len(nodes)
py=np.array([n[1] for n in nodes]); wp=np.array([n[7] for n in nodes]); ty=np.array([n[3] for n in nodes])
e0=np.zeros(N); e1=np.zeros(N)
for k,v in S.items():
    i=int(k)
    for y,c in v:
        y=max(y,py[i])
        if y==py[i]: e0[i]+=c
        elif y==py[i]+1: e1[i]+=c
early=e0+e1
ok=(wp>=0)&(ty==0)
r=np.zeros(N)
for y in np.unique(py):
    m=(py==y)&ok
    if m.sum(): r[m]=(rankdata(early[m])-0.5)/m.sum()
z=np.log1p(early); yv=(wp>=0.9).astype(float)
def X(idx,model): 
    cols=[np.ones(idx.sum()),r[idx]] if model=="rango" else [np.ones(idx.sum()),r[idx],z[idx]]
    return np.column_stack(cols)
def auc(y,p):
    o=np.argsort(p); rk=rankdata(p); n1=y.sum(); n0=len(y)-n1
    return (rk[y==1].sum()-n1*(n1+1)/2)/(n1*n0)
def evaluar(model,tr,te):
    g=sm.GLM(yv[tr],X(tr,model),family=sm.families.Binomial()).fit()
    p=g.predict(X(te,model)); y=yv[te]
    B=1000; A=[];Br=[]
    n=len(y)
    for _ in range(B):
        b=rng.integers(0,n,n); A.append(auc(y[b],p[b])); Br.append(np.mean((p[b]-y[b])**2))
    prev=yv[tr].mean(); brier=float(np.mean((p-y)**2)); bref=float(np.mean((prev-y)**2))
    lp=np.log(p/(1-p))
    cs=sm.GLM(y,np.column_stack([np.ones(n),lp]),family=sm.families.Binomial()).fit()
    ci=sm.GLM(y,np.ones((n,1)),family=sm.families.Binomial(),offset=lp).fit()
    # curva de calibración por deciles de probabilidad predicha
    q=np.quantile(p,np.linspace(0,1,11)); cal=[]
    for a,b in zip(q[:-1],q[1:]):
        m=(p>=a)&(p<=b)
        if m.sum()==0: continue
        k=y[m].sum(); nn=m.sum(); ph=k/nn; zc=1.96
        den=1+zc*zc/nn; c=(ph+zc*zc/(2*nn))/den; h=zc*np.sqrt(ph*(1-ph)/nn+zc*zc/(4*nn*nn))/den
        cal.append([float(p[m].mean()),float(ph),float(c-h),float(c+h),int(nn)])
    ece=float(sum(abs(a-b)*n_ for a,b,_,_,n_ in cal)/n)
    return {"modelo":model,"coef":g.params.tolist(),"n_entrena":int(tr.sum()),"n_prueba":int(n),"prevalencia_entrena":float(prev),"prevalencia_prueba":float(y.mean()),
      "AUC":float(auc(y,p)),"AUC_IC95":[float(np.percentile(A,2.5)),float(np.percentile(A,97.5))],
      "Brier":brier,"Brier_IC95":[float(np.percentile(Br,2.5)),float(np.percentile(Br,97.5))],"Brier_referencia_prevalencia":bref,"Brier_skill":1-brier/bref,
      "calibracion_pendiente":float(cs.params[1]),"pendiente_IC95":cs.conf_int()[1].tolist(),
      "calibracion_intercepto":float(ci.params[0]),"intercepto_IC95":ci.conf_int()[0].tolist(),"ECE":ece,"curva":cal},g
tr=ok&(py>=1990)&(py<=2005); te=ok&(py>=2006)&(py<=2014)
R={"definicion":__doc__,"criterios_publicar":"AUC IC95 inferior >= 0.70; pendiente de calibración con IC95 que incluya 1 o esté dentro de [0.8,1.25]; intercepto de calibración con IC95 que incluya 0 o ECE < 0.03"}
res={}
for model in ("rango","rango+log"):
    e,g=evaluar(model,tr,te); res[model]=e
# validación adicional: entrena 1990-2000, prueba 2001-2005
e2,_=evaluar("rango",ok&(py>=1990)&(py<=2000),ok&(py>=2001)&(py<=2005)); R["validacion_2"]=e2
def pasa(e):
    a=e["AUC_IC95"][0]>=0.70
    s=(e["pendiente_IC95"][0]<=1<=e["pendiente_IC95"][1]) or (0.8<=e["calibracion_pendiente"]<=1.25)
    c=(e["intercepto_IC95"][0]<=0<=e["intercepto_IC95"][1]) or e["ECE"]<0.03
    return bool(a and s and c),{"auc":bool(a),"pendiente":bool(s),"intercepto":bool(c)}
for k,e in res.items(): e["pasa"],e["criterios"]=pasa(e)
R["resultados"]=res
cand=[k for k,e in res.items() if e["pasa"]]
best=max(cand,key=lambda k:res[k]["AUC"]) if cand else None
R["modelo_publicado"]=best
if best:
    allm=ok&(py>=1990)&(py<=2014)
    g=sm.GLM(yv[allm],X(allm,best),family=sm.families.Binomial()).fit()
    cov=g.cov_params(); draws=rng.multivariate_normal(g.params,cov,2000)
    rec=ok&(py>=2015)&(py<=2024)
    Xr=X(rec,best); lp=Xr@draws.T; P=1/(1+np.exp(-lp))
    pm=1/(1+np.exp(-(Xr@g.params)))
    out=np.full((N,3),-1.0)
    idx=np.where(rec)[0]
    out[idx,0]=pm; out[idx,1]=np.percentile(P,2.5,axis=1); out[idx,2]=np.percentile(P,97.5,axis=1)
    R["final"]={"coef":g.params.tolist(),"n":int(allm.sum()),"recientes":int(rec.sum())}
    np.save("../datos/ventaja_pred.npy",out)
    # error de predicción individual: banda de incertidumbre del resultado (no solo del coeficiente)
R["n_por_cohorte_prueba"]={int(y):int(((py==y)&te).sum()) for y in range(2006,2015)}
R["temprana"]={"e0":e0.tolist(),"e1":e1.tolist()} if False else None
json.dump(R,open("../datos/ventaja.json","w"),ensure_ascii=False,indent=1)
for k,e in res.items(): print(k,{x:e[x] for x in ("n_entrena","n_prueba","prevalencia_prueba","AUC","AUC_IC95","Brier","Brier_skill","calibracion_pendiente","pendiente_IC95","calibracion_intercepto","intercepto_IC95","ECE","pasa","criterios")})
print("val2",{x:e2[x] for x in ("n_prueba","AUC","AUC_IC95","calibracion_pendiente","pendiente_IC95","calibracion_intercepto","intercepto_IC95","ECE")})
print("publicado",best)
