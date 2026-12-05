"""«Ataque de Taleb» (REPORTE_FINAL §6–§7): con colas gruesas, R² y varianzas informan poco.
El R² publicado (0.35) está en escala log(1+citas). Aquí: medidas robustas para dos predictores de lo visible al publicar:
 (g) media de gemelos sin el propio trabajo (el del R² publicado) y (r) ridge con todas las variables visibles (resumen_r2.py),
 fuera de muestra (5 pliegues y temporal). Salida ../datos/taleb.json"""
import json,numpy as np
from scipy.optimize import linprog
from scipy.stats import spearmanr
src=open("resumen_r2.py").read().split('R={"preregistro"')[0]
exec(compile(src,"resumen_r2.py","exec"))      # misma definición de variables y de ridge (sin el resumen)
idx=sel;y=y_all[idx];cc=c[idx];yr=py[idx]
Pg=G["loo"][idx]
Pr,_=cv5(idx,"base",100)
T=temporal(idx,"base",100);te=np.concatenate([t["_te"] for t in T]);Pt=np.concatenate([t["_p"] for t in T])
def qreg(x,yy,tau):
    n=len(yy);X=np.column_stack([np.ones(n),x]);p=X.shape[1]
    # min tau*u+ + (1-tau)*u-  s.t. X b + u+ - u- = y
    cost=np.concatenate([np.zeros(2*p),tau*np.ones(n),(1-tau)*np.ones(n)])
    A=np.hstack([X,-X,np.eye(n),-np.eye(n)]) if n<=3000 else None
    import scipy.sparse as sp
    A=sp.hstack([sp.csr_matrix(X),sp.csr_matrix(-X),sp.eye(n),-sp.eye(n)]).tocsr()
    r=linprog(cost,A_eq=A,b_eq=yy,bounds=(0,None),method="highs");b=r.x[:p]-r.x[p:2*p]
    rho=lambda u:np.sum(u*(tau-(u<0)))
    v1=rho(yy-X@b);v0=rho(yy-np.quantile(yy,tau))
    return float(1-v1/v0)            # pseudo-R² de Koenker y Machado (1999)
def topmask(cs,yrs,f):
    m=np.zeros(len(cs),bool)
    for a in np.unique(yrs):
        k=np.where(yrs==a)[0];th=np.quantile(cs[k],1-f);m[k]=cs[k]>th if (cs[k]>th).sum()>0 else cs[k]>=th
    return m
def auc(s,lab):
    r=np.argsort(np.argsort(s,kind="stable"),kind="stable")+1.0
    # empates: rango promedio
    from scipy.stats import rankdata
    r=rankdata(s);n1=lab.sum();n0=len(lab)-n1
    return float((r[lab].sum()-n1*(n1+1)/2)/(n1*n0))
def prec(s,lab,f):
    k=max(1,int(round(f*len(s))));o=np.argsort(-s,kind="stable")[:k];return float(lab[o].mean())
def medidas(p,yy,cs,yrs):
    out={"n":int(len(yy)),"R2_log1p":float(1-np.sum((yy-np.polyval(np.polyfit(p,yy,1),p))**2)/np.sum((yy-yy.mean())**2)),
         "R2_niveles_citas":float(1-np.sum((cs-np.polyval(np.polyfit(np.expm1(p),cs,1),np.expm1(p)))**2)/np.sum((cs-cs.mean())**2)),
         "spearman":float(spearmanr(p,cs).correlation)}
    out["spearman_al_cuadrado"]=out["spearman"]**2
    out["pseudoR2_cuantil_50"]=qreg(p,yy,0.5);out["pseudoR2_cuantil_90"]=qreg(p,yy,0.9)
    for f,nm in [(0.10,"top10"),(0.01,"top1")]:
        lab=topmask(cs,yrs,f);out[nm]={"base":float(lab.mean()),"AUC":auc(p,lab),"precision_a_k":prec(p,lab,lab.mean()),
            "recall_a_k":prec(p,lab,lab.mean())}  # con k = número de verdaderos, precisión = sensibilidad
    return out
R={"escala_R2_publicado":"log(1 + citas); recalibración lineal de la media de log(1+citas) de los gemelos (rigor.json → gemelos)",
   "nota":"top 10% y top 1% se definen dentro de cada año de publicación (para no premiar la edad). Precisión@k con k = número de trabajos que de verdad están en el top: de los k que el predictor pone arriba, qué fracción lo está. AUC: probabilidad de que un trabajo del top tenga mejor predicción que uno de fuera.",
   "gemelos_media_sin_el_propio":medidas(Pg,y,cc,yr),
   "ridge_visible_cv5":medidas(Pr,y,cc,yr),
   "ridge_visible_temporal":medidas(Pt,y_all[te],c[te],py[te])}
json.dump(R,open("../datos/taleb.json","w"),indent=1,ensure_ascii=False);print(json.dumps(R,indent=1,ensure_ascii=False))
