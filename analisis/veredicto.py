"""VEREDICTO por trabajo y por persona (aprobado por Mauricio, 2026-12-05).
Trabajo: intervalo de predicción del 80% de sus citas con el modelo de lo que se ve al publicar (media de log(1+citas) de sus gemelos,
sin incluirse, recalibrada con ajuste por año), con cuantiles empíricos de residuos en log(1+c) por subcampo y época.
Todo con cross-fitting de 5 pliegues: la recalibración, los cuantiles y la calibración fina se estiman sin el pliegue del trabajo.
Persona: suma observada contra la distribución simulada de la suma esperada (cópula gaussiana con la correlación entre trabajos
de una misma persona estimada fuera de muestra). Calibración: cobertura fuera de muestra global y por subcampo, año y cuartil.
Salida: ../datos/veredicto.json (resumen y tablas) y ../datos/veredicto_trabajos.json (compacto, para el sitio)."""
import json,collections,numpy as np,datetime
from scipy.stats import norm
HOY=datetime.date.today();AN=HOY.year
F=json.load(open("../datos/universo.json"));N=len(F)
G=np.load("../datos/gemelos.npz");SRC={s["id"]:s for s in json.load(open("../datos/fuentes.json"))}
D=json.load(open("../datos/sitio_datos.json"))
c=np.array([w["_citas_max"] for w in F],float);y=np.log1p(c);py=np.array([w["publication_year"] for w in F]);edad=AN-py
lvl=G["lvl"];loo=G["loo"];ok=lvl>=0
def sid(w): return ((w.get("primary_location") or {}).get("source") or {}).get("id")
mc=np.array([(SRC.get(s,{}).get("summary_stats") or {}).get("2yr_mean_citedness",np.nan) if s else np.nan for s in map(sid,F)])
q=np.full(N,-1);okq=~np.isnan(mc);cuts=np.nanpercentile(mc[okq],[25,50,75]);q[okq]=np.searchsorted(cuts,mc[okq])
subn=[((w.get("primary_topic") or {}).get("subfield") or {}).get("display_name") or "sin subcampo" for w in F]
def banda(a): return str(a) if a>=2015 else f"{a//3*3}–{a//3*3+2}" if a>=1980 else "≤1979"
ban=[banda(a) for a in py]
IDX=np.where(ok)[0];rng=np.random.default_rng(2026);fold=np.full(N,-1);fold[IDX]=rng.permutation(len(IDX))%5
BL=sorted(set(ban))
def X(ix): return np.column_stack([np.ones(len(ix)),loo[ix]]+[np.array([ban[i]==b for i in ix],float) for b in BL[1:]])
MIN_G=120;QL=np.round(np.arange(0.0,0.31,0.01),2);QU=np.round(np.arange(0.70,1.0,0.005),3)
GUARDA={};pred=np.full(N,np.nan);lo=np.full(N,-1);hi=np.full(N,-1);grupo=[""]*N
def epoca(a): return "≤1989" if a<=1989 else "1990–1999" if a<=1999 else "2000–2014" if a<=2014 else "2015+"
def claves(i): return [("s",subn[i],int(q[i]),ban[i]),("q",int(q[i]),ban[i]),("qe",int(q[i]),epoca(py[i])),("b",ban[i]),("e",epoca(py[i])),("qq",int(q[i])),("t",)]
def grupos(tr):
    """Residuos por (subcampo, cuartil, época) con respaldo (cuartil, época), (época) y (todo)."""
    g=collections.defaultdict(list)
    for i in tr:
        for k in claves(i): g[k].append(i)
    return g
def elegir_g(i,g):
    for k in claves(i):
        if len(g.get(k,[]))>=MIN_G: return k
    return ("t",)
def intervalo(pr,res,ql,qu):
    a=np.floor(np.expm1(pr+np.quantile(res,ql))+1e-9);b=np.ceil(np.expm1(pr+np.quantile(res,qu))-1e-9)
    return max(0,int(a)),max(0,int(b))
for k in range(5):
    tr=IDX[fold[IDX]!=k];te=IDX[fold[IDX]==k];te_ok=te
    beta=np.linalg.lstsq(X(tr),y[tr],rcond=None)[0];ptr=X(tr)@beta;pte=X(te)@beta;pred[te]=pte
    P=np.full(N,np.nan);P[tr]=ptr;r=y-P
    g=grupos(tr);cal={}
    for key,mem in g.items():
        if len(mem)<MIN_G: continue
        mem=np.array(mem);res=r[mem]
        # conformal por grupo: elegir niveles (ql,qu) para que, en el entrenamiento, ~10% quede por debajo y ~10% por encima (enteros)
        Q=np.quantile(res,np.concatenate([QL,QU]));qa=Q[:len(QL)];qb=Q[len(QL):]
        lo_m=np.maximum(0,np.floor(np.expm1(P[mem][:,None]+qa[None,:])+1e-9));deb=(c[mem][:,None]<lo_m).mean(0)
        j=int(np.argmin(np.abs(deb-0.10)+(deb>0.10)*1e-6));d_=deb[j]
        hi_m=np.maximum(0,np.ceil(np.expm1(P[mem][:,None]+qb[None,:])-1e-9));enc=(c[mem][:,None]>hi_m).mean(0)
        objetivo=max(0.0,0.20-d_);jj=int(np.argmin(np.abs(enc-objetivo)))
        cal[key]=(res,QL[j],QU[jj])
    for i in te:
        key=elegir_g(i,g)
        if key not in cal: key=("t",)
        res,ql,qu=cal[key];GUARDA[i]=(res,ql,qu);lo[i],hi[i]=intervalo(pred[i],res,ql,qu);grupo[i]="/".join(map(str,key[1:])) or "todo"
        r_te=y[i]-pred[i]
        # posición del observado en su distribución predictiva (para la persona): PIT con desempate al centro
        F_=(np.sum(res<r_te)+0.5*np.sum(res==r_te))/len(res)
        grupo[i]=(grupo[i],float(F_),key)
    print("pliegue",k,"listo",flush=True)
# ---------- segunda etapa (conformal por época, cross-fitting): corrimiento del nivel superior elegido con los otros pliegues ----------
DS=np.round(np.arange(-0.20,0.0501,0.005),3);EP=np.array([epoca(a) for a in py]);E3_=ok&(AN-py>=3);AJ={}
def hi_con(i,d):
    res,ql,qu=GUARDA[i];return max(0,int(np.ceil(np.expm1(pred[i]+np.quantile(res,min(0.999,max(ql+0.05,qu+d))))-1e-9)))
for e in sorted(set(EP)):
    m=np.where(E3_&(EP==e))[0]
    if len(m)<200: continue
    H=np.array([[hi_con(i,d) for d in DS] for i in m]);cov=(c[m][:,None]>=lo[m][:,None])&(c[m][:,None]<=H)
    for k in range(5):
        t=fold[m]!=k;j=int(np.argmin(np.abs(cov[t].mean(0)-0.80)));AJ[(e,k)]=float(DS[j])
        for jj in np.where(fold[m]==k)[0]: hi[m[jj]]=H[jj,j]
    # trabajos jóvenes de la misma época: promedio de los corrimientos
    dm=float(np.mean([AJ[(e,k)] for k in range(5)]))
    for i in np.where(ok&(AN-py<3)&(EP==e))[0]: hi[i]=hi_con(i,dm)
print("corrimientos",AJ)
# ---------- calibración (trabajos con edad >= 3 años; también se reporta < 3) ----------
dentro=(c>=lo)&(c<=hi);E3=ok&(edad>=3)
def cob(m):
    n=int(m.sum());return {"n":n,"cobertura":float(dentro[m].mean()) if n else None,"por_encima":float((c[m]>hi[m]).mean()) if n else None,"por_debajo":float((c[m]<lo[m]).mean()) if n else None}
TAB={"global":cob(E3),"menos_de_3_anios":cob(ok&(edad<3))}
TAB["por_subcampo"]={s:cob(E3&(np.array(subn)==s)) for s,n in collections.Counter(np.array(subn)[E3]).most_common() if n>=100}
TAB["por_anio"]={}
for b in ["≤1989","1990–1999","2000–2004","2005–2009","2010–2014","2015–2017","2018–2020","2021–2023"]:
    lo_,hi_=(0,1989) if b=="≤1989" else tuple(int(x) for x in b.split("–"));TAB["por_anio"][b]=cob(E3&(py>=lo_)&(py<=hi_))
TAB["por_cuartil"]={["Q1 (menor impacto)","Q2","Q3","Q4 (mayor impacto)"][k] if k>=0 else "sin revista/cuartil":cob(E3&(q==k)) for k in [3,2,1,0,-1]}
def calibra(t): return t["cobertura"] is not None and 0.78<=t["cobertura"]<=0.82
fuera=[(f"{d} · {k}",v) for d in ["por_subcampo","por_anio","por_cuartil"] for k,v in TAB[d].items() if v["n"]>=200 and not calibra(v)]
# ---------- reglas de lenguaje por trabajo ----------
ancho=np.where(ok,np.log1p(np.maximum(hi,0))-np.log1p(np.maximum(lo,0)),np.nan)
UMBRAL_ANCHO=float(np.quantile(ancho[E3],0.95))
def etiqueta(i):
    if not ok[i]: return "sin_gemelos"
    if edad[i]<3: return "pronto"
    if ancho[i]>UMBRAL_ANCHO: return "sin_info"   # 3 años o más pero rango demasiado ancho: no hay suficiente información
    return "encima" if c[i]>hi[i] else "debajo" if c[i]<lo[i] else "dentro"
lab=[etiqueta(i) for i in range(N)]
# ---------- persona ----------
wid={w["id"].split("/")[-1]:i for i,w in enumerate(F)}
nodo2u=[wid.get(nd[9],-1) for nd in D["nodes"]]
aw=collections.defaultdict(set)
for n,nd in enumerate(D["nodes"]):
    for a in nd[6]: aw[a].add(n)
pers=[]
for p in D["P"]:
    ws=sorted({nodo2u[n] for a in p[1] for n in aw[a] if nodo2u[n]>=0});pers.append((D["auth"][p[1][0]][0],p[0],ws))
# correlación entre trabajos de una misma persona (escala normal del PIT, fuera de muestra)
z=np.full(N,np.nan)
for i in IDX: z[i]=norm.ppf(np.clip(grupo[i][1],0.005,0.995))
num=0;den=0;pares=0
for _,_,ws in pers:
    v=[z[i] for i in ws if E3[i]]
    if len(v)>=2:
        v=np.array(v);s=v.sum();num+=s*s-(v*v).sum();den+=len(v)*(len(v)-1)
zz=z[E3];RHO=float(max(0.0,(num/den)/np.var(zz))) if den else 0.0
SIMS=4000;rs=np.random.default_rng(7)
RESG={}
def resid_de(i):
    return grupo[i][2]
# para simular reutilizamos los residuos del grupo del pliegue del trabajo: guardamos cuantiles en una rejilla
GRID=np.linspace(0.0005,0.9995,400)
QG={}
for k in range(5):
    tr=IDX[fold[IDX]!=k];beta=np.linalg.lstsq(X(tr),y[tr],rcond=None)[0];r=y[tr]-X(tr)@beta
    g=grupos(tr)
    for key,mem in g.items():
        if len(mem)>=MIN_G or key==("t",):
            pos=np.searchsorted(tr,np.array(mem));QG[(k,key)]=np.quantile(r[pos],GRID)
def simula(ws):
    ws=[i for i in ws if E3[i]]
    if not ws: return None
    za=rs.standard_normal(SIMS)[:,None];zw=rs.standard_normal((SIMS,len(ws)))
    u=norm.cdf(np.sqrt(RHO)*za+np.sqrt(1-RHO)*zw);tot=np.zeros(SIMS)
    for j,i in enumerate(ws):
        qg=QG.get((fold[i],grupo[i][2]),QG[(fold[i],("t",))]);res=np.interp(u[:,j],GRID,qg)
        tot+=np.maximum(0,np.round(np.expm1(pred[i]+res)))
    return tot
PER={};SIMR={}
for aid,nom,ws in pers:
    w3=[i for i in ws if E3[i]];wv=[i for i in ws if ok[i]]
    if not wv: continue
    obs=float(c[w3].sum()) if w3 else 0.0
    ganan=int(sum(1 for i in w3 if G["pct"][i]>0.5))
    if len(w3)<3:
        PER[aid]={"v":"pronto","n3":len(w3),"n":len(ws)};continue
    t=simula(w3);u=float((np.sum(t<obs)+0.5*np.sum(t==obs))/len(t));SIMR[aid]=(t,obs,u,ganan,len(w3),len(ws))
# nivel de cola por cross-fitting entre personas: con los otros 4 pliegues se elige a tal que 80% de las u caiga en [a,1-a]
ids=sorted(SIMR);pf=np.random.default_rng(5).permutation(len(ids))%5;AS=np.round(np.arange(0.03,0.1201,0.0025),4);cubre=[];NIV={}
QP={a_:np.array([np.round(np.quantile(SIMR[x][0],[a_,1-a_])) for x in ids]) for a_ in AS};OB=np.array([SIMR[x][1] for x in ids])
COV={a_:(OB>=QP[a_][:,0])&(OB<=QP[a_][:,1]) for a_ in AS}
for k in range(5):
    t=pf!=k;a=float(AS[int(np.argmin([abs(COV[a_][t].mean()-0.80) for a_ in AS]))]);NIV[k]=a
    for j in np.where(pf==k)[0]:
        aid=ids[j];t_,obs,u,ganan,n3,n=SIMR[aid];lo_,hi_=QP[a][j];v="encima" if obs>hi_ else "debajo" if obs<lo_ else "dentro"
        PER[aid]={"v":v,"obs":int(obs),"lo":int(lo_),"hi":int(hi_),"med":int(round(float(np.median(t_)))),"n3":n3,"n":n,"ganan":ganan};cubre.append(lo_<=obs<=hi_)
TAB["personas"]={"n_con_veredicto":len(cubre),"cobertura":float(np.mean(cubre)) if cubre else None,"rho_entre_trabajos":RHO,"nivel_colas_por_pliegue":NIV,
  "nota":"Recalibración conformal fuera de muestra (5 pliegues de personas): el nivel de las colas se elige con las otras personas. Cobertura de los intervalos del 80% de la suma por persona (3 o más trabajos de 3 años o más). Cada trabajo usa su intervalo fuera de muestra."}
cnt=collections.Counter(lab);cntp=collections.Counter(v["v"] for v in PER.values())
R={"fecha":HOY.isoformat(),"metodo":{"centro":"media de log(1+citas) de los gemelos sin el propio trabajo (el modelo de R² de lo que se ve al publicar), recalibrada con un ajuste lineal y efectos de época",
   "intervalo":"cuantiles empíricos de los residuos en log(1+c) por subcampo, cuartil de revista y época (respaldos sucesivos: cuartil y año, cuartil y época amplia, cuartil, año, todo; mínimo %d trabajos), con niveles elegidos por grupo para que ~10%% quede por debajo y ~10%% por encima en enteros (conformal por grupo)"%MIN_G,
   "fuera_de_muestra":"cross-fitting de 5 pliegues: la recalibración, los residuos y los niveles se estiman sin el pliegue del trabajo",
   "persona":"suma observada de citas de trabajos con 3 años o más contra 4000 simulaciones de la suma; cópula gaussiana con correlación ρ=%.2f entre trabajos de la misma persona, estimada fuera de muestra"%RHO,
   "pronto":"menos de 3 años de publicado; persona con menos de 3 trabajos de 3 años o más","sin_info":"3 años o más, pero intervalo más ancho que el 95%% de los demás (log(1+hi)−log(1+lo) > %.2f): no hay suficiente información para un veredicto"%UMBRAL_ANCHO},
   "calibracion":TAB,"segunda_etapa":{f"{e} · pliegue {k}":v for (e,k),v in AJ.items()},"calibra_global":calibra(TAB["global"]),"grupos_fuera_de_78_82":[[k,v["cobertura"],v["n"]] for k,v in fuera],
   "conteo_trabajos":dict(cnt),"conteo_personas":dict(cntp),"umbral_ancho":UMBRAL_ANCHO}
json.dump(R,open("../datos/veredicto.json","w"),ensure_ascii=False,indent=1)
COD={"encima":"e","dentro":"i","debajo":"b","pronto":"p","sin_info":"n","sin_gemelos":"s"}
W={}
for i in range(N):
    if ok[i]: W[F[i]["id"].split("/")[-1]]=[COD[lab[i]],int(lo[i]),int(hi[i]),int(c[i]),round(float(G["pct"][i])*100),int(G["n"][i])]
json.dump({"w":W,"p":PER,"rho":RHO,"fecha":HOY.isoformat()},open("../datos/veredicto_trabajos.json","w"),ensure_ascii=False,separators=(",",":"))
print(json.dumps({k:R[k] for k in ["calibra_global","grupos_fuera_de_78_82","conteo_trabajos","conteo_personas","umbral_ancho"]},ensure_ascii=False,indent=0))
print(json.dumps(TAB,ensure_ascii=False)[:4000])
