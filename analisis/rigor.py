"""Intervalos y n para cada cifra del sitio (bootstrap no paramétrico, Wilson para proporciones)."""
import json,numpy as np
rng=np.random.default_rng(11); B=1000
D=json.load(open("../datos/sitio_datos.json")); nodes=D["nodes"]; N=len(nodes)
c=np.array([n[4] for n in nodes],float); py=np.array([n[1] for n in nodes]); wp=np.array([n[7] for n in nodes]); ty=np.array([n[3] for n in nodes])
def wilson(k,n,z=1.96):
    p=k/n; d=1+z*z/n; m=(p+z*z/(2*n))/d; h=z*np.sqrt(p*(1-p)/n+z*z/(4*n*n))/d; return [float(m-h),float(m+h)]
def gini(v):
    v=np.sort(v); n=len(v); s=v.sum(); return float(1-2*np.sum(np.cumsum(v))/(n*s)+1/n)
def conc(v):
    a=np.sort(v)[::-1]; s=a.sum(); n=len(a)
    return {"top1":a[:int(np.ceil(n*.01))].sum()/s,"top10":a[:int(np.ceil(n*.1))].sum()/s,"gini":gini(v),"cero":float((v<1).mean())}
def boot(f,v):
    out=[f(v[rng.integers(0,len(v),len(v))]) for _ in range(B)]
    if isinstance(out[0],dict): return {k:[float(np.percentile([o[k] for o in out],2.5)),float(np.percentile([o[k] for o in out],97.5))] for k in out[0]}
    return [float(np.percentile(out,2.5)),float(np.percentile(out,97.5))]
R={"metodo":"Bootstrap no paramétrico (1000 réplicas, percentiles 2.5-97.5) salvo indicación; proporciones con intervalo de Wilson."}
R["concentracion_mx"]={"n":N,"valor":{k:float(v) for k,v in conc(c).items()},"IC95":boot(conc,c),"fuente":"OpenAlex cited_by_count (máximo entre versiones fusionadas)"}
art=(ty==0)&(wp>=0)
for nm,m in [("articulos_todos",art),("articulos_2005_2014",art&(py>=2005)&(py<=2014))]:
    v=wp[m]; k=int((v>=0.9).sum()); n=int(m.sum())
    R["percentil_mundial_"+nm]={"n":n,"mediana":float(np.median(v)),"mediana_IC95":boot(np.median,v),"top10":k/n,"top10_IC95":wilson(k,n)}
G=np.load("../datos/gemelos.npz"); L=np.log1p(c)
sel=(G["lvl"]>=0)&(py<=2016)
x=G["loo"][sel]; y=L[sel]
def r2c(idx):
    b=np.polyfit(x[idx],y[idx],1); return 1-np.var(y[idx]-np.polyval(b,x[idx]))/np.var(y[idx])
r2=[r2c(rng.integers(0,len(x),len(x))) for _ in range(B)]
ratio=(G["p90"][sel]+1)/(G["p10"][sel]+1)
R["gemelos"]={"n":int(sel.sum()),"R2":float(r2c(np.arange(len(x)))),"R2_IC95":[float(np.percentile(r2,2.5)),float(np.percentile(r2,97.5))],
  "no_explicada":float(1-r2c(np.arange(len(x)))),"no_explicada_IC95":[float(1-np.percentile(r2,97.5)),float(1-np.percentile(r2,2.5))],
  "razon_p90_p10_mediana":float(np.median(G["p90"][sel]/np.maximum(G["p10"][sel],1))),"razon_p90_p10_mediana_IC95":boot(np.median,G["p90"][sel]/np.maximum(G["p10"][sel],1)),
  "nota":"Artículos con al menos 10 gemelos y edad >= 10 años (publicados hasta 2016). R2 de log(1+citas) sobre el promedio de log(1+citas) de sus gemelos (sin incluirse), con recalibración lineal."}
M=np.load("../datos/modelo_por_work.npz"); early=M["early"]; realp=M["real_p"]
s2=py<=2013
def pct_cohort(vals):
    p=np.zeros(N)
    for yy in np.unique(py):
        idx=np.where(py==yy)[0]; sv=np.sort(vals[idx]); p[idx]=(np.searchsorted(sv,vals[idx],"left")+np.searchsorted(sv,vals[idx],"right"))/2/len(idx)
    return p
pe=pct_cohort(np.where(s2,early,0)); m=s2&(pe>=0.9); k=int((realp[m]>=0.9).sum()); n=int(m.sum())
R["ventaja_temprana"]={"n_top10_temprano":n,"siguen_top10":k,"P":k/n,"IC95":wilson(k,n),"base":0.1,"todos_iguales_P":D["modelo_aptitud"]["ventaja_temprana"]["todos_iguales_P"],"todos_iguales_nota":"promedio de 5 simulaciones del modelo con aptitud igual para todos (beta estimado)",
  "nota":"Trabajos publicados hasta 2013; top 10% de citas en sus primeros 3 años dentro de su cohorte mexicana del mismo año; resultado: top 10% de citas totales en su cohorte."}
cr=[x for x in json.load(open("../datos/crossref_muestra.json")) if isinstance(x.get("cr"),int)]; oa=np.array([x["oa"] for x in cr],float); crc=np.array([x["cr"] or 0 for x in cr],float)
def rat(idx): return oa[idx].sum()/max(1,crc[idx].sum())
R["crossref"]={"n":len(cr),"razon":float(rat(np.arange(len(cr)))),"razon_IC95":[float(np.percentile([rat(rng.integers(0,len(cr),len(cr))) for _ in range(B)],q)) for q in (2.5,97.5)],"nota":"muestra estratificada por banda de citas y época"}
json.dump(R,open("../datos/rigor.json","w"),ensure_ascii=False,indent=1); print(json.dumps(R,ensure_ascii=False,indent=1)[:3000])
