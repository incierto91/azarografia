"""Actualización mensual descriptiva: el pulso del mes, lo nuevo para quien sigue perfiles o temas, colaboradores nuevos y los
datos de los avisos «te citaron». Solo describe lo que pasó; no predice nada (eso contradiría la tesis).
Definiciones (iguales cada mes):
- Mes de un trabajo o de una cita = mes de publication_date en OpenAlex del trabajo (o del trabajo citante).
- Citas del mes = enlaces (trabajo citante publicado ese mes → trabajo del mapa). Los meses recientes crecen al indexarse tarde:
  el mes en curso y el anterior se marcan «provisional».
- Personas nuevas en la red = personas cuyo primer trabajo del mapa se publicó ese mes.
Entradas: universo, sitio_datos, citantes (lotes + inc), citantes_meta, citantes_fechas, colaboradores, veredicto_trabajos.
Salidas: datos/pulso.json, datos/novedades.json (para el navegador), datos/colab_nuevos.json, datos/avisos_mes.json,
datos/historial/AAAA-MM.json (instantánea), datos/pulso_img/red_AAAA-MM.png (visual compacta)."""
import json,os,glob,collections,datetime
import numpy as np
HOY=datetime.date.today();MES_ACT=HOY.strftime("%Y-%m")
def mes_menos(m,k):
    y,mm=map(int,m.split("-"));t=y*12+mm-1-k;return f"{t//12}-{t%12+1:02d}"
MESES=[mes_menos(MES_ACT,k) for k in range(12,-1,-1)]          # 12 meses completos + el mes en curso
PROV={MES_ACT,mes_menos(MES_ACT,1)}
D=json.load(open("../datos/sitio_datos.json"));F=json.load(open("../datos/universo.json"))
fecha_w={w["id"].split("/")[-1]:(w.get("publication_date") or "") for w in F}
W=[nd[9] for nd in D["nodes"]];NI={w:i for i,w in enumerate(W)};N=len(W)
TEMA=D["clT"][0];ct=D["ct"]
pa=D["pa"];P=D["P"];AID=[D["auth"][p[1][0]][0] for p in P]
aw=collections.defaultdict(set)
for n,nd in enumerate(D["nodes"]):
    for a in nd[6]: aw[pa[a]].add(n)
# ---------- citas con fecha ----------
FE=json.load(open("../descarga/citantes_fechas.json"));ME=json.load(open("../descarga/citantes_meta.json"))
cit=collections.defaultdict(set)
for f in sorted(glob.glob("../descarga/citantes/lote_*.json")+glob.glob("../descarga/citantes/inc_*.json")):
    for r in json.load(open(f)).get("r") or []:
        for t in r[2]:
            if t in NI: cit[r[0]].add(NI[t])
ev=[]   # (mes, fecha, citante, [nodos], país principal, institución principal)
for cw,ts in cit.items():
    d=FE.get(cw)
    if not d or d[:7] not in MESES: continue
    m=ME.get(cw);ins=(m or [None,[]])[1] if m else []
    paises=collections.Counter(x[2] for x in ins if x[2]);pais=paises.most_common(1)[0][0] if paises else None
    inst=ins[0][1] if ins else None
    ev.append((d[:7],d,cw,sorted(ts),pais,inst))
ev.sort(key=lambda e:e[1])
# ---------- trabajos y personas nuevas ----------
mes_n=[fecha_w.get(w,"")[:7] for w in W]
primero={}
for p in range(len(P)):
    ds=[fecha_w.get(W[n],"") for n in aw[p] if fecha_w.get(W[n])]
    if ds: primero[p]=min(ds)[:7]
NOMBRE_PAIS={"MX":"México","US":"Estados Unidos","ES":"España","GB":"Reino Unido","CO":"Colombia","AR":"Argentina","CL":"Chile","BR":"Brasil","PE":"Perú","CN":"China","DE":"Alemania","FR":"Francia","CA":"Canadá","EC":"Ecuador","IN":"India","IT":"Italia"}
meses=[]
for m in MESES:
    nuevos=[n for n in range(N) if mes_n[n]==m];E=[e for e in ev if e[0]==m]
    links=sum(len(e[3]) for e in E);cit_n=collections.Counter(n for e in E for n in e[3])
    act=collections.Counter();nw=collections.Counter(ct[n] for n in nuevos);cc=collections.Counter()
    for n,k in cit_n.items(): cc[ct[n]]+=k
    for t in set(nw)|set(cc): act[t]=nw[t]+cc[t]
    paises=collections.Counter(e[4] or "sin dato" for e in E)
    meses.append({"mes":m,"provisional":m in PROV,"trabajos_nuevos":len(nuevos),"personas_nuevas":sum(1 for p,v in primero.items() if v==m),
      "citas":links,"trabajos_citantes":len(E),"trabajos_citados":len(cit_n),
      "temas":[{"tema":TEMA[t],"t":t,"actividad":a,"trabajos_nuevos":nw[t],"citas":cc[t]} for t,a in act.most_common(4)],
      "paises_citantes":[[NOMBRE_PAIS.get(k,k),v] for k,v in paises.most_common(5)],
      "citas_desde_mx":int(sum(1 for e in E if e[4]=="MX")),"imagen":f"datos/pulso_img/red_{m}.png"})
FUENTE="OpenAlex (CC0): publication_date de los trabajos del mapa y de los trabajos que los citan; actualización del "+HOY.isoformat()
pulso={"fecha":HOY.isoformat(),"fuente":FUENTE,"meses":meses,
 "definiciones":{"mes":"mes de la fecha de publicación en OpenAlex","citas":"enlaces de un trabajo publicado ese mes hacia un trabajo del mapa",
   "personas_nuevas":"personas cuyo primer trabajo del mapa se publicó ese mes","provisional":"el mes en curso y el anterior crecen al indexarse trabajos tarde",
   "temas":"actividad = trabajos nuevos del tema + citas recibidas por trabajos del tema en el mes"},
 "nota":"Descriptivo: cuenta lo que pasó. No anticipa quién será citado; lo que se ve al publicar explica apenas un tercio de las citas (escala log)."}
# ---------- visual compacta por mes (PNG pequeño) ----------
L=json.load(open("../datos/layout_fa2.json"));XY=np.array([L.get(w,[np.nan,np.nan]) for w in W],float)
import matplotlib;matplotlib.use("Agg");import matplotlib.pyplot as plt
os.makedirs("../datos/pulso_img",exist_ok=True)
okp=~np.isnan(XY[:,0]);x0,x1=np.nanpercentile(XY[:,0],[0.5,99.5]);y0,y1=np.nanpercentile(XY[:,1],[0.5,99.5])
for M in meses[-13:]:
    m=M["mes"];out=f"../datos/pulso_img/red_{m}.png"
    fig=plt.figure(figsize=(6,3.2),dpi=100);ax=fig.add_axes([0,0,1,1]);ax.set_facecolor("#0b0d14");fig.patch.set_facecolor("#0b0d14")
    ax.scatter(XY[okp,0],XY[okp,1],s=0.6,c="#3a4256",lw=0,alpha=0.55)
    E=[e for e in ev if e[0]==m];cn=collections.Counter(n for e in E for n in e[3]);idx=np.array([n for n in cn if okp[n]],int)
    if len(idx): ax.scatter(XY[idx,0],XY[idx,1],s=3+6*np.sqrt([cn[n] for n in idx]),c="#e8b04a",lw=0,alpha=0.85)
    nu=np.array([n for n in range(N) if mes_n[n]==m and okp[n]],int)
    if len(nu): ax.scatter(XY[nu,0],XY[nu,1],s=9,facecolors="none",edgecolors="#ff6b5e",lw=0.8)
    ax.set_xlim(x0,x1);ax.set_ylim(y0,y1);ax.axis("off");fig.savefig(out,facecolor=fig.get_facecolor());plt.close(fig)
# ---------- lo nuevo para el navegador (seguir perfiles y temas) ----------
d0=datetime.date.fromisoformat(MESES[0]+"-01")
dias=lambda s:(datetime.date.fromisoformat(s)-d0).days
NV={"d0":d0.isoformat(),"fecha":HOY.isoformat(),"w":[[n,dias(fecha_w[W[n]])] for n in range(N) if mes_n[n] in MESES and len(fecha_w[W[n]])==10],
    "c":[[dias(e[1]),e[3],e[4] or ""] for e in ev if len(e[1])==10],"fuente":FUENTE}
json.dump(NV,open("../datos/novedades.json","w"),separators=(",",":"))
# ---------- colaboradores nuevos (contra la instantánea del mes anterior) ----------
HIST="../datos/historial";os.makedirs(HIST,exist_ok=True)
col=json.load(open("../datos/colaboradores.json"))
actual={AID[p]:sorted({AID[q] for q,_,_ in col[p]}) for p in range(len(P)) if col[p]}
prev_f=sorted(f for f in glob.glob(HIST+"/*.json") if os.path.basename(f)[:7]<MES_ACT)
prev=json.load(open(prev_f[-1])) if prev_f else None
if prev:
    pc=prev.get("colaboradores",{});CN={a:[b for b in v if b not in set(pc.get(a,[]))] for a,v in actual.items()};CN={a:v for a,v in CN.items() if v}
    cnj={"base":os.path.basename(prev_f[-1])[:7],"nuevos":CN,"nota":"Sugerencias que no estaban el mes anterior (mismo método y validación temporal)."}
else: cnj={"base":None,"nuevos":{},"nota":"Primer mes con instantánea: se guarda la línea base; desde la próxima actualización se marcan las sugerencias nuevas."}
json.dump(cnj,open("../datos/colab_nuevos.json","w"),ensure_ascii=False)
# ---------- datos de los avisos «te citaron» (por persona, citas del último mes completo) ----------
V=json.load(open("../datos/veredicto_trabajos.json"))
mes_aviso=mes_menos(MES_ACT,1);AV={}
nodo_p=collections.defaultdict(set)
for p in range(len(P)):
    for n in aw[p]: nodo_p[n].add(p)
porp=collections.defaultdict(list)
for e in ev:
    if e[0]!=mes_aviso: continue
    for n in e[3]:
        for p in nodo_p[n]: porp[p].append((n,e[2],e[4],e[5],e[1]))
for p,L_ in porp.items():
    AV[AID[p]]={"nombre":P[p][0],"citas":[{"trabajo":D["nodes"][n][0][:160],"w":W[n],"citante":cw,"pais":NOMBRE_PAIS.get(pz,pz) if pz else None,"institucion":ins,"fecha":fe} for n,cw,pz,ins,fe in L_][:40],
       "n":len(L_),"veredicto":V["p"].get(AID[p]),"colab_nuevos":cnj["nuevos"].get(AID[p],[])[:5]}
json.dump({"mes":mes_aviso,"provisional":mes_aviso in PROV,"personas":AV,"fuente":FUENTE},open("../datos/avisos_mes.json","w"),ensure_ascii=False)
# ---------- instantánea del mes ----------
json.dump({"fecha":HOY.isoformat(),"colaboradores":actual,"citas_por_persona":{AID[p]:int(sum(D["nodes"][n][4] for n in aw[p])) for p in range(len(P))},
           "veredicto":{a:v["v"] for a,v in V["p"].items()}},open(f"{HIST}/{MES_ACT}.json","w"),separators=(",",":"))
print(json.dumps([{k:M[k] for k in ("mes","provisional","trabajos_nuevos","personas_nuevas","citas","trabajos_citantes")} for M in meses],ensure_ascii=False))
print("avisos",mes_aviso,len(AV),"novedades",len(NV["w"]),len(NV["c"]),os.path.getsize("../datos/novedades.json"))
json.dump(pulso,open("../datos/pulso.json","w"),ensure_ascii=False,indent=1)
