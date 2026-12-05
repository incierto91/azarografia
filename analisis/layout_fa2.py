"""Mapa principal: ForceAtlas2 precalculado (fa2_modified, Barnes–Hut) sobre una red de trabajos ponderada:
  cita entre trabajos (peso 1) + trabajos consecutivos de la misma persona (peso 2, coautoría) + 3 vecinos temáticos (peso 0.3, solo
  para ubicar trabajos sin enlaces). Arranque tibio: parte de las posiciones del mes anterior (datos/layout_fa2_prev.json, por ID de
  OpenAlex); los trabajos nuevos empiezan en el centroide de sus vecinos. Aristas dibujadas = esqueleto por filtro de disparidad
  (Serrano, Boguñá y Vespignani 2009, α = 0.05) aplicado a la misma red. Post-procesa ../datos/sitio_datos.json (p1, Eb, lay1).
Uso: ../entorno/bin/python layout_fa2.py [iteraciones]"""
import json,os,sys,collections,numpy as np,scipy.sparse as sp
from fa2_modified import ForceAtlas2
ITER=int(sys.argv[1]) if len(sys.argv)>1 else 0
D=json.load(open("../datos/sitio_datos.json"));N=len(D["nodes"]);ids=[n[9] for n in D["nodes"]]
W=collections.defaultdict(float)
E=D["E"]
for k in range(0,len(E),2):
    a,b=E[k],E[k+1]
    if a!=b: W[(min(a,b),max(a,b))]+=1.0
aw=collections.defaultdict(list)
for n,nd in enumerate(D["nodes"]):
    for p in {D["pa"][a] for a in nd[6]}: aw[p].append(n)
for p,L in aw.items():
    L.sort(key=lambda n:D["nodes"][n][1])
    for a,b in zip(L,L[1:]): W[(min(a,b),max(a,b))]+=2.0
kn=D["kn"];K=len(kn)//N
for i in range(N):
    for j in kn[i*K:i*K+3]:
        if j!=i and j>=0: W[(min(i,j),max(i,j))]+=0.3
I=np.array([k[0] for k in W]);J=np.array([k[1] for k in W]);V=np.array(list(W.values()))
A=sp.coo_matrix((np.r_[V,V],(np.r_[I,J],np.r_[J,I])),shape=(N,N)).tocsr()
# posiciones iniciales
prevf="../datos/layout_fa2_prev.json";prev=json.load(open(prevf)) if os.path.exists(prevf) else {}
P0=np.c_[np.array(D["p1"][0::2]),np.array(D["p1"][1::2])].astype(float)
warm=0
if prev:
    P0=np.full((N,2),np.nan)
    for i,w in enumerate(ids):
        if w in prev: P0[i]=prev[w];warm+=1
    for _ in range(3):
        miss=np.where(np.isnan(P0[:,0]))[0]
        for i in miss:
            nb=A.indices[A.indptr[i]:A.indptr[i+1]];nb=nb[~np.isnan(P0[nb,0])]
            if len(nb): P0[i]=P0[nb].mean(0)+np.random.default_rng(i).normal(0,5,2)
    miss=np.isnan(P0[:,0]);P0[miss]=np.random.default_rng(1).normal(0,300,(miss.sum(),2))
it=ITER or (150 if warm else 600)
fa=ForceAtlas2(outboundAttractionDistribution=True,edgeWeightInfluence=1.0,jitterTolerance=1.0,barnesHutOptimize=True,barnesHutTheta=1.2,
               scalingRatio=2.0,strongGravityMode=False,gravity=1.0,verbose=False)
if os.environ.get("FA2_REUSAR") and os.path.exists("../datos/layout_fa2.json"):
    L=json.load(open("../datos/layout_fa2.json"));pos=np.array([L[w] for w in ids],float)
else: pos=np.array(fa.forceatlas2(A,pos=P0.copy(),iterations=it))
# normaliza a un marco de ~2400 × 1400 unidades (recorte robusto de valores extremos)
if not os.environ.get("FA2_REUSAR"):
  c=np.median(pos,0);pos-=c;  q=np.percentile(np.abs(pos),99.5,0);pos=np.clip(pos,-1.15*q,1.15*q);pos*=np.array([1200,700])/q
if not os.environ.get("FA2_REUSAR"): json.dump({w:[round(float(x),2),round(float(y),2)] for w,(x,y) in zip(ids,pos)},open("../datos/layout_fa2.json.tmp","w"));os.replace("../datos/layout_fa2.json.tmp","../datos/layout_fa2.json")
# esqueleto: filtro de disparidad (para cada nodo i con grado k>1, arista ij significativa si (1-p_ij)^(k-1) < α)
alpha=0.05;s=np.asarray(A.sum(1)).ravel();deg=np.diff(A.indptr);keep=set()
for i in range(N):
    nb=A.indices[A.indptr[i]:A.indptr[i+1]];w=A.data[A.indptr[i]:A.indptr[i+1]];k=deg[i]
    if k<=1:
        for j in nb: keep.add((min(i,j),max(i,j)))
        continue
    pv=(1-w/s[i])**(k-1)
    for j,p in zip(nb,pv):
        if p<alpha: keep.add((min(i,j),max(i,j)))
Eb=[int(x) for e in sorted(keep) for x in e]
D["p1"]=[round(float(v),1) for v in pos.ravel()];D["Eb"]=Eb;D["lay1"]="fa2"
D["layout_meta"]={"metodo":"ForceAtlas2 (Barnes–Hut θ = 1.2, gravedad 1, escala 2, LinLog no)","iteraciones":it,"arranque_tibio":warm,"aristas_red":len(W),
  "aristas_esqueleto":len(keep),"alpha_disparidad":alpha}
tmp="../datos/sitio_datos.json.tmp";json.dump(D,open(tmp,"w"),ensure_ascii=False,separators=(",",":"));os.replace(tmp,"../datos/sitio_datos.json")
print(D["layout_meta"])
