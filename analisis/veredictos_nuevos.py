"""v1.4.0: datos de los veredictos nuevos para el sitio (solo lectura de impacto_aleatorio_hm; no cambia ninguna cifra).
Entradas: impacto_aleatorio_hm/datos/{veredictos_crudo.pkl, A_10k_personas.pkl, prep.pkl, calibracion_veredictos.json} y datos/universo.json.
Misma regla que scripts/ejemplos.py (adenda 2): posición calibrada contra los demás autores elegibles (sin la persona) con IC95% de Wilson;
banda calibrada = cuantiles de sus vidas paralelas en los niveles p10 y p90 de la distribución de PIT de todos. V5 (despertar tardío) en crudo.
Salida: datos/vn/a.json (personas) y datos/vn/o/NN.json (obras, 64 fragmentos). Uso: python3 analisis/veredictos_nuevos.py"""
import sys,os,json,pickle,numpy as np
os.environ["PYTHONDONTWRITEBYTECODE"]="1";sys.dont_write_bytecode=True
IA="/workspace/incierto-ideas/mexico/impacto_aleatorio_hm/";OUT=IA+"datos/";SEM=20261206;BW=10000
os.environ.setdefault("PREP",OUT+"prep.pkl");sys.path.insert(0,IA+"scripts")
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));S=os.path.join(B,"datos")   # datos/vn/ (fuera del repositorio); armar_sitio.py lo copia a sitio/datos/vn/
D=pickle.load(open(OUT+"veredictos_crudo.pkl","rb"));A=pickle.load(open(OUT+"A_10k_personas.pkl","rb"));P=pickle.load(open(OUT+"prep.pkl","rb"))
CAL=json.load(open(OUT+"calibracion_veredictos.json"));F=json.load(open(os.path.join(B,"datos/universo.json")));cv=P["c"]
import veredictos_pools as VP
el=list(D["el"]);aut=D["aut"];W=list(D["W"]);jof={i:j for j,i in enumerate(W)}
def hidx(X): Sx=-np.sort(-X,axis=0);return (Sx>=np.arange(1,X.shape[0]+1)[:,None]).sum(0)
def racha(Ab):
    best=np.zeros(Ab.shape[1],int);cur=np.zeros(Ab.shape[1],int)
    for row in Ab: cur=np.where(row,cur+1,0);best=np.maximum(best,cur)
    return best
U={k:np.sort([aut[p]["ret"][k]["u"] for p in el]) for k in "ShR"};Uo=np.sort(D["u_obra"])
def pos(u,ref):
    r=ref[np.abs(ref-u)>1e-15];m=len(r);x=np.searchsorted(r,u)/m;z=1.96
    c_=(x+z*z/(2*m))/(1+z*z/m);h=z*np.sqrt(x*(1-x)/m+z*z/(4*m*m))/(1+z*z/m);return float(x),[float(c_-h),float(c_+h)]
wid=lambda i:F[i]["id"].rsplit("/",1)[-1]
def nm(i):
    a=F[i].get("authorships") or [];return (a[0]["author"].get("display_name") if a else None) or ""
def tit(i): return (F[i].get("title") or "").strip()
R3=lambda v:round(float(v),3)
# ---- obras (V2 obra y V6) ----
lo_o,hi_o=np.quantile(Uo,[0.1,0.9]);OB={}
for j,i in enumerate(W):
    pv=D["red"][j];c=float(cv[i]);x,ic=pos(D["u_obra"][j],Uo)
    cand=sorted(VP.gemelos(i),key=lambda w:(cv[w],w));g3=[cand[-1],cand[(len(cand)-1)//2],cand[0]]
    if not tit(i) or any(not tit(w) for w in g3): g=[]
    else: g=[[tit(w)[:140],int(F[w]["publication_year"]),int(cv[w]),nm(w)[:60],wid(w)] for w in g3]
    OB[wid(i)]=dict(c=int(c),n=len(pv),b=[R3(np.quantile(pv,lo_o)),R3(np.quantile(pv,hi_o))],x=R3(x),ic=[R3(ic[0]),R3(ic[1])],pa=R3((pv>=c).mean()),g=g)
# ---- personas (V1, V2, V3, V4 y V6 de su obra más citada) ----
apos={int(p):q for q,p in enumerate(A["p"])};PE={}
for p in el:
    p=int(p);d=aut[p];js=[jof[i] for i in d["works"]];obs=cv[d["works"]];rng=np.random.default_rng(SEM+p)
    X=np.empty((len(js),BW));med=np.empty(len(js))
    for t,j in enumerate(js):
        pv=D["red"][j];X[t]=pv[(rng.random(BW)*len(pv)).astype(int)];med[t]=np.median(pv)
    nul={"S":X.sum(0),"h":hidx(X),"R":racha(X>med[:,None])};e=dict(n=d["n"])
    for k in "ShR":
        v=d["ret"][k];x,ic=pos(v["u"],U[k]);lo,hi=np.quantile(U[k],[0.1,0.9])
        e[k]=[R3(v["obs"]),R3(x),R3(ic[0]),R3(ic[1]),R3(np.quantile(nul[k],lo)),R3(np.quantile(nul[k],hi))]
    top=d["works"][int(np.argmax(obs))];e["top"]=wid(top);PE[p]=e
for q,p in enumerate(A["p"]):
    p=int(p);PE.setdefault(p,{})["V5"]=[int(A["k"][q])+1,int(A["Ns"][q])]
# claves: todos los ids de OpenAlex de la persona
PA={}
for p,e in PE.items():
    for a in P["personas_ids"][p]: PA[a]=e
def calres(k):
    c=CAL[k];r=c["recalibrada"];cr=c["cruda"];return dict(n=r["n"],v=R3(r["valor"]),ic=[R3(r["ic95"][0]),R3(r["ic95"][1])],meta=r["meta"],crudo=R3(cr["valor"]),crudo_pasa=cr["pasa"],pasa=r["pasa"])
cal={"mil_vidas":calres("V1 Mil vidas paralelas"),"racha":calres("V3 Tu racha"),"h_otros_mundos":calres("V4 h en otros mundos"),
     "contra_autor":calres("V2 Contra las probabilidades (autor)"),"contra_obra":calres("V2 Contra las probabilidades (obra)"),
     "gemelos_con_nombre":calres("V6 Tus gemelos con nombre (banda 80% de la obra)")}
c5=CAL["V5 Despertar tardío"]["cruda"];cal["despertar_tardio"]=dict(n=c5["n"],v=R3(c5["valor"]),ic=[R3(c5["ic95"][0]),R3(c5["ic95"][1])],meta=c5["meta"],pasa=c5["pasa"])
assert all(v["pasa"] for v in cal.values()),"un veredicto no pasa: no se publica"
meta=dict(mundos=BW,autores_elegibles=len(el),obras=len(W),carreras=len(A["p"]),doi="10.5281/zenodo.24900946",fuente="OpenAlex",cal=cal)
os.makedirs(os.path.join(S,"vn/o"),exist_ok=True)
json.dump(dict(meta=meta,a=PA),open(os.path.join(S,"vn/a.json"),"w"),ensure_ascii=False,separators=(",",":"))
sh=[{} for _ in range(64)]
for w,o in OB.items(): sh[int(w[1:])%64][w]=o
for k,x in enumerate(sh): json.dump(x,open(os.path.join(S,"vn/o/%02d.json"%k),"w"),ensure_ascii=False,separators=(",",":"))
print(json.dumps(dict(personas=len(PE),claves=len(PA),con_V1=len(el),obras=len(OB),obras_sin_nombres=sum(1 for o in OB.values() if not o["g"]))))
