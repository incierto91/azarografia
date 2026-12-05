"""Regla del impacto aleatorio (Sinatra, Wang, Deville, Song y Barabási 2016, Science 354, aaf5239).
Para cada persona con al menos NMIN trabajos en el mapa, ordena sus trabajos por fecha de publicación y localiza la posición N*
del de mayor impacto. Si el impacto es aleatorio dentro de la carrera, N*/N es uniforme.
Correcciones, como en el artículo:
 - ventana de citas fija: impacto = c10, las citas recibidas en los primeros 10 años (años de cita reconstruidos desde los
   trabajos citantes); solo cuentan trabajos publicados hasta AÑO_C10 = 2015, de modo que todos tienen los 10 años completos;
 - inflación de citas: el c10 medio de los trabajos del mapa casi se triplica entre 2000 y 2015 (más citantes y mejor cobertura),
   así que un c10 crudo favorece a los trabajos recientes de cada carrera; el impacto principal es c10 dividido entre el c10 medio
   de los trabajos del mapa del mismo año de publicación (Radicchi, Fortunato y Castellano 2008). El c10 crudo se reporta aparte.
 - carreras truncadas: la carrera se corta en AÑO_C10 y se compara con carreras barajadas (se permuta el orden de los
   impactos dentro de cada carrera; conserva N y la distribución de impactos de cada persona), que es la referencia del artículo.
Pruebas: KS de N*/N (con desempate aleatorio dentro de la posición discreta) contra la uniforme; χ² por quintiles de N*/N;
KS de dos muestras contra las carreras barajadas (200 réplicas). Robustez: N ≥ 20; carreras que empiezan antes de 2000;
impacto = citas totales. Semilla 2016. Salida ../datos/impacto_aleatorio.json"""
import json,numpy as np,collections
from scipy import stats
rng=np.random.default_rng(2016);NMIN=10;AC=2015
D=json.load(open("../datos/sitio_datos.json"));F=json.load(open("../datos/universo.json"));SJ=json.load(open("../datos/series.json"));done=set(SJ["done"])
nodes=D["nodes"];N=len(nodes)
wid={w["id"].split("/")[-1]:i for i,w in enumerate(F)}
node2u=[wid.get(nd[9].split("/")[-1]) if isinstance(nd[9],str) else None for nd in nodes]
c10=np.full(N,np.nan);ctot=np.array([nd[4] for nd in nodes],float);pyr=np.array([nd[1] for nd in nodes])
pdate=[(F[u].get("publication_date") or str(F[u]["publication_year"])) if u is not None else str(pyr[n]) for n,u in enumerate(node2u)]
ser={int(k):v for k,v in SJ["series"].items()}
for n,u in enumerate(node2u):
    if u is None: continue
    if not (u in done or F[u]["_citas_max"]==0): continue
    y0=F[u]["publication_year"];c10[n]=sum(c for y,c in ser.get(u,[]) if y0<=y<=y0+9)
PW=collections.defaultdict(set)
for n,nd in enumerate(nodes):
    for a in nd[6]: PW[D["pa"][a]].add(n)
def carreras(imp,ac=AC,nmin=NMIN,inicio=None):
    out=[]
    for p,ws in PW.items():
        ws=[n for n in ws if pyr[n]<=ac]
        if len(ws)<nmin or any(np.isnan(imp[n]) for n in ws): continue
        ws.sort(key=lambda n:(pdate[n],n))
        if inicio and pyr[ws[0]]>=inicio: continue
        v=np.array([imp[n] for n in ws])
        if v.max()<=0: continue
        out.append((p,v))
    return out
def pos(v,r):
    m=np.flatnonzero(v==v.max());return int(r.choice(m))  # desempate aleatorio
def prueba(C,nombre):
    if len(C)<30: return {"caso":nombre,"n_personas":len(C),"nota":"n insuficiente"}
    r=np.random.default_rng(2016);Ns=np.array([len(v) for _,v in C]);ks=np.array([pos(v,r) for _,v in C])
    u=(ks+r.random(len(ks)))/Ns                       # uniforme continua en (0,1) bajo H0
    KS=stats.kstest(u,"uniform");q=np.minimum((u*5).astype(int),4);obs=np.bincount(q,minlength=5);chi=stats.chisquare(obs)
    rel=(ks+0.5)/Ns
    # carreras barajadas
    sh=[];
    for b in range(200):
        rr=np.random.default_rng(10_000+b);sh.append(np.array([(pos(rr.permutation(v),rr)+0.5)/len(v) for _,v in C]))
    shall=np.concatenate(sh);KS2=stats.ks_2samp(rel,shall)
    first=float(np.mean(ks==0));last=float(np.mean(ks==Ns-1));exp_first=float(np.mean(1/Ns))
    # IC por bootstrap de la media de N*/N (uniforme: 0.5)
    bm=[np.mean(rel[r.integers(0,len(rel),len(rel))]) for _ in range(1000)]
    hist=np.histogram(rel,bins=10,range=(0,1))[0].tolist();hsh=(np.histogram(shall,bins=10,range=(0,1))[0]/200).tolist()
    return {"caso":nombre,"n_personas":int(len(C)),"N_mediana":float(np.median(Ns)),"N_rango":[int(Ns.min()),int(Ns.max())],
            "KS_uniforme":{"D":float(KS.statistic),"p":float(KS.pvalue)},"chi2_quintiles":{"obs":obs.tolist(),"chi2":float(chi.statistic),"p":float(chi.pvalue)},
            "KS_contra_barajadas":{"D":float(KS2.statistic),"p":float(KS2.pvalue)},"media_rel":float(rel.mean()),"media_rel_IC95":[float(np.percentile(bm,2.5)),float(np.percentile(bm,97.5))],
            "primero":first,"ultimo":last,"esperado_primero_o_ultimo":exp_first,"hist10":hist,"hist10_barajadas":hsh}
# impacto normalizado por año: c10 dividido entre la media de c10 de los trabajos del mapa del mismo año de publicación
# (corrige el crecimiento del volumen de citas y de la cobertura de citantes con el calendario; Radicchi et al. 2008)
c10n=np.full(N,np.nan);ok=~np.isnan(c10)
for y in np.unique(pyr[ok]):
    m=ok&(pyr==y);mu=c10[m].mean()
    if mu>0: c10n[m]=c10[m]/mu
# citas de los trabajos del mapa por año de cita (volumen): para documentar la inflación
vol={int(y):float(np.nanmean(c10[(pyr==y)&ok])) for y in range(1980,AC+1) if ((pyr==y)&ok).sum()>=20}
R={"definicion":__doc__,"NMIN":NMIN,"anio_c10":AC}
R["principal"]=prueba(carreras(c10n),"c10 normalizado por año, N ≥ 10, trabajos hasta 2015")
R["sin_normalizar"]=prueba(carreras(c10),"c10 sin normalizar, N ≥ 10, trabajos hasta 2015")
R["robustez"]=[prueba(carreras(c10,nmin=20),"c10 sin normalizar, N ≥ 20"),prueba(carreras(c10,inicio=2000),"c10 sin normalizar, carrera iniciada antes de 2000"),
               prueba(carreras(ctot,ac=2026),"citas totales, N ≥ 10, todos los años (sin corrección)"),prueba(carreras(c10,nmin=5),"c10 sin normalizar, N ≥ 5"),prueba(carreras(c10n,nmin=5),"c10 normalizado por año, N ≥ 5"),
               prueba(carreras(c10n,nmin=20),"c10 normalizado por año, N ≥ 20"),
               prueba(carreras(c10n,inicio=2000),"c10 normalizado por año, carrera iniciada antes de 2000")]
R["c10_medio_por_anio"]=vol
pr=R["principal"];ok=pr.get("n_personas",0)>=30 and pr["KS_uniforme"]["p"]>=0.05 and pr["KS_contra_barajadas"]["p"]>=0.05 and pr["chi2_quintiles"]["p"]>=0.05
R["se_cumple"]=bool(ok);R["criterio"]="prueba principal (c10 normalizado por año): se cumple si n ≥ 30 y p ≥ 0.05 en KS contra la uniforme, χ² por quintiles y KS contra carreras barajadas"
# dato por persona (todas las que tienen ≥ NMIN trabajos en el mapa, impacto = citas totales hasta hoy; solo descriptivo)
per={}
for p,ws in PW.items():
    if len(ws)<NMIN: continue
    ws=sorted(ws,key=lambda n:(pdate[n],n));v=np.array([ctot[n] for n in ws])
    if v.max()<=0: continue
    k=int(np.flatnonzero(v==v.max())[0]);per[str(p)]=[k+1,len(ws),int(nodes[ws[k]][1]),int((v==v.max()).sum())]  # posición, N, año, empates en el máximo
R["por_persona"]=per
json.dump(R,open("../datos/impacto_aleatorio.json","w"),ensure_ascii=False,indent=1)
for x in [R["principal"]]+R["robustez"]: print(x["caso"],x.get("n_personas"),{k:x.get(k) for k in ("KS_uniforme","chi2_quintiles","KS_contra_barajadas","media_rel","media_rel_IC95")})
print("se cumple:",R["se_cumple"],"personas con dato:",len(per))
