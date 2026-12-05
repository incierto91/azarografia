"""Prueba del texto del resumen (preregistro: REPORTE_FINAL.md §6, escrito 2026-12-05 15:50 CST antes de ver datos).
¿Cuánto sube el R² fuera de muestra de log(1+citas) al agregar el contenido del resumen (TF-IDF + SVD) a lo que se ve al publicar?
Solo numpy y scipy (ya instalados). Salida: ../datos/resumen_r2.json"""
import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,re,collections,time,numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import svds
t0=time.time()
F=json.load(open("../datos/universo.json"));N=len(F)
AB=json.load(open("../descarga/fuentes/resumenes.json"))
SRC={s["id"]:s for s in json.load(open("../datos/fuentes.json"))}
G=np.load("../datos/gemelos.npz")
c=np.array([w["_citas_max"] for w in F],float);y_all=np.log1p(c)
py=np.array([w["publication_year"] for w in F])
sel=np.where((G["lvl"]>=0)&(py<=2016))[0]          # mismos 10,635 del R² de gemelos
def sid(w): return ((w.get("primary_location") or {}).get("source") or {}).get("id")
src=[sid(w) or "sin" for w in F]
mc=np.array([(SRC.get(s,{}).get("summary_stats") or {}).get("2yr_mean_citedness",np.nan) if s!="sin" else np.nan for s in src])
q=np.full(N,-1);okq=~np.isnan(mc);cuts=np.nanpercentile(mc[okq],[25,50,75]);q[okq]=np.searchsorted(cuts,mc[okq])
team=np.array([min(len(w["authorships"]),4) for w in F])
rb=np.digitize(np.array([len(w["referenced_works"]) for w in F]),[1,10,25,50])
lang=np.array([0 if w["language"]=="es" else 1 if w["language"]=="en" else 2 for w in F])
typ=np.array([{"article":0,"review":0,"book-chapter":1,"book":1,"preprint":2,"dissertation":3}.get(w["type"],4) for w in F])
intl=np.array([1 if any(i.get("country_code") not in (None,CP.CC) for a in w["authorships"] for i in a["institutions"]) else 0 for w in F])
sub=[((w.get("primary_topic") or {}).get("subfield") or {}).get("id","") or "sin" for w in F]
top=[((w.get("primary_topic") or {}).get("id","")) or "sin" for w in F]
txt=[AB.get(w["id"].split("/")[-1]) for w in F]
has=np.array([bool(t) for t in txt])
TOK=re.compile(r"[a-záéíóúñüàèìòùâêîôûç]{2,}")
CATS={"revista":src,"cuartil":list(q),"tema":top,"subcampo":sub,"equipo":list(team),"refs":list(rb),"idioma":list(lang),"tipo":list(typ)}
def base_X(tr,te):
    """Matrices de lo que se ve al publicar; niveles con >= 5 trabajos en entrenamiento."""
    cols_tr=[];cols_te=[]
    yr0=py[tr].mean();a=(py-yr0)/10.0
    cols_tr+= [a[tr],a[tr]**2,intl[tr]];cols_te+=[a[te],a[te]**2,intl[te]]
    for nm,v in CATS.items():
        cnt=collections.Counter(v[i] for i in tr);lev=[k for k,n in cnt.items() if n>=5]
        lev=lev[1:] if len(lev)>1 else lev   # una categoría de referencia
        for L in lev:
            cols_tr.append(np.array([v[i]==L for i in tr],float));cols_te.append(np.array([v[i]==L for i in te],float))
    return np.column_stack(cols_tr),np.column_stack(cols_te)
def tfidf_svd(tr,te,k):
    docs_tr=[TOK.findall(txt[i].lower()) if txt[i] else [] for i in tr];docs_te=[TOK.findall(txt[i].lower()) if txt[i] else [] for i in te]
    df=collections.Counter(t for d in docs_tr for t in set(d));ntr=sum(1 for d in docs_tr if d)
    voc={t:j for j,t in enumerate(sorted(t for t,n in df.items() if n>=5))}
    idf=np.zeros(len(voc))
    for t,j in voc.items(): idf[j]=np.log((1+ntr)/(1+df[t]))+1
    def M(docs):
        r=[];cc=[];v=[]
        for i,d in enumerate(docs):
            cn=collections.Counter(t for t in d if t in voc)
            for t,n in cn.items(): r.append(i);cc.append(voc[t]);v.append(n*idf[voc[t]])
        X=sp.csr_matrix((v,(r,cc)),shape=(len(docs),len(voc)))
        nr=np.sqrt(np.asarray(X.multiply(X).sum(1)).ravel());nr[nr==0]=1
        return sp.diags(1/nr)@X
    Xtr=M(docs_tr);Xte=M(docs_te)
    kk=min(k,min(Xtr.shape)-1)
    _,_,Vt=svds(Xtr,k=kk,random_state=0)
    return np.asarray(Xtr@Vt.T),np.asarray(Xte@Vt.T),len(voc)
LAMS=[0.1,1,10,100,1000]
def ridge_fit(X,y,lams):
    mu=X.mean(0);sd=X.std(0);sd[sd==0]=1;Z=(X-mu)/sd;ym=y.mean()
    ev,V=np.linalg.eigh(Z.T@Z);b=V.T@(Z.T@(y-ym))
    return {l:(mu,sd,ym,V@(b/(ev+l))) for l in lams}
def ridge_pred(m,X): mu,sd,ym,beta=m;return ym+((X-mu)/sd)@beta
def elegir(X,y,rng):
    f=rng.permutation(len(y))%3;err={l:0.0 for l in LAMS}
    for k in range(3):
        a=f!=k;b=f==k;ms=ridge_fit(X[a],y[a],LAMS)
        for l in LAMS: err[l]+=((y[b]-ridge_pred(ms[l],X[b]))**2).sum()
    return min(err,key=err.get)
def ajustar_predecir(tr,te,modelo,k,rng):
    Btr,Bte=base_X(tr,te);nv=None
    if modelo!="base":
        Str,Ste,nv=tfidf_svd(tr,te,k)
        Btr=np.column_stack([Btr,Str,(~has[tr]).astype(float)]);Bte=np.column_stack([Bte,Ste,(~has[te]).astype(float)])
    y=y_all[tr];l=elegir(Btr,y,rng);m=ridge_fit(Btr,y,[l])[l]
    return ridge_pred(m,Bte),l,nv
def r2(y,p): return 1-((y-p)**2).sum()/((y-y.mean())**2).sum()
def cv5(idx,modelo,k):
    rng=np.random.default_rng(2026);f=rng.permutation(len(idx))%5;P=np.zeros(len(idx));info=[]
    for j in range(5):
        tr=idx[f!=j];te=idx[f==j];p,l,nv=ajustar_predecir(tr,te,modelo,k,np.random.default_rng(j));P[f==j]=p;info.append({"lambda":l,"vocabulario":nv})
    return P,info
def temporal(idx,modelo,k):
    out=[]
    for a,b,cc in [(2008,2009,2012),(2012,2013,2016)]:
        tr=idx[py[idx]<=a];te=idx[(py[idx]>=b)&(py[idx]<=cc)]
        p,l,nv=ajustar_predecir(tr,te,modelo,k,np.random.default_rng(a))
        out.append({"entrena":f"1952–{a}","prueba":f"{b}–{cc}","n_entrena":int(len(tr)),"n_prueba":int(len(te)),"R2":float(r2(y_all[te],p)),"lambda":l,"_p":p,"_te":te})
    return out
def boot(y,pa,pb,B=2000):
    rng=np.random.default_rng(7);ra=[];rb_=[];d=[]
    for _ in range(B):
        s=rng.integers(0,len(y),len(y));a=r2(y[s],pa[s]);b=r2(y[s],pb[s]);ra.append(a);rb_.append(b);d.append(b-a)
    q=lambda v:[float(np.percentile(v,2.5)),float(np.percentile(v,97.5))]
    return q(ra),q(rb_),q(d)
R={"preregistro":"REPORTE_FINAL.md §6, 2026-12-05 15:50 CST","n_total":int(len(sel)),"n_con_resumen":int(has[sel].sum()),"n_sin_resumen":int((~has[sel]).sum())}
cs=c[sel];R["citas_mediana_con_resumen"]=float(np.median(cs[has[sel]]));R["citas_mediana_sin_resumen"]=float(np.median(cs[~has[sel]]))
R["log_citas_media_con_sin"]=[float(y_all[sel][has[sel]].mean()),float(y_all[sel][~has[sel]].mean())]
wl=[len(TOK.findall(txt[i].lower())) for i in sel if txt[i]];R["palabras_por_resumen_mediana"]=float(np.median(wl))
R["idioma_con_resumen"]={k:int(v) for k,v in collections.Counter(["es","en","otro"][lang[i]] for i in sel if has[i]).items()}
sub_idx=sel[has[sel]]
# referencia: R² publicado (media de gemelos recalibrada) en cada muestra
def r2_loo(idx):
    x=G["loo"][idx];yy=y_all[idx];b=np.polyfit(x,yy,1);return float(1-np.var(yy-np.polyval(b,x))/np.var(yy))
R["referencia_R2_gemelos_publicado"]={"muestra_completa":r2_loo(sel),"submuestra_con_resumen":r2_loo(sub_idx)}
for nombre,idx in [("submuestra_con_resumen",sub_idx),("muestra_completa",sel)]:
    res={}
    for k in ([100,300] if nombre=="submuestra_con_resumen" else [100]):
        Pb,ib=cv5(idx,"base",k) if k==100 else (res["_Pb"],None)
        Pr,ir=cv5(idx,"resumen",k)
        y=y_all[idx];ca,cb,cd=boot(y,Pb,Pr)
        res[f"k{k}"]={"cv5":{"R2_base":float(r2(y,Pb)),"R2_base_IC95":ca,"R2_base_mas_resumen":float(r2(y,Pr)),"R2_base_mas_resumen_IC95":cb,
                     "delta_R2":float(r2(y,Pr)-r2(y,Pb)),"delta_R2_IC95":cd,"pliegues_base":ib,"pliegues_resumen":ir}}
        if k==100: res["_Pb"]=Pb
        print(nombre,k,json.dumps({kk:v for kk,v in res[f"k{k}"]["cv5"].items() if not kk.startswith("pliegues")}),round(time.time()-t0),flush=True)
        if k==100:
            tb=temporal(idx,"base",k);tr_=temporal(idx,"resumen",k);T=[]
            for a,b in zip(tb,tr_):
                y=y_all[a["_te"]];ca,cb,cd=boot(y,a["_p"],b["_p"])
                T.append({"entrena":a["entrena"],"prueba":a["prueba"],"n_entrena":a["n_entrena"],"n_prueba":a["n_prueba"],"R2_base":a["R2"],"R2_base_IC95":ca,
                          "R2_base_mas_resumen":b["R2"],"R2_base_mas_resumen_IC95":cb,"delta_R2":b["R2"]-a["R2"],"delta_R2_IC95":cd})
            res["k100"]["temporal"]=T;print(nombre,"temporal",json.dumps(T),flush=True)
    res.pop("_Pb",None);R[nombre]=res
d=R["submuestra_con_resumen"]["k100"]["cv5"]["delta_R2"];full=R["submuestra_con_resumen"]["k100"]["cv5"]["R2_base_mas_resumen"]
R["veredicto_preregistrado"]=("sube mucho: avisar a Mauricio, no cambiar la tesis" if (d>=0.15 or full>0.5) else
    "sube algo: la tesis se sostiene, pero el texto debe decir que el resumen anticipa algo más" if d>=0.05 else "la tesis se sostiene igual")
R["segundos"]=round(time.time()-t0)
json.dump(R,open("../datos/resumen_r2.json","w"),indent=1,ensure_ascii=False);print(R["veredicto_preregistrado"])
