"""Red 3D (visualización principal): posiciones 3D precalculadas fuera de línea y binario para el navegador.
x, y = ForceAtlas2 del mapa plano (layout_fa2.py, mismas coordenadas: la vista 3D y la plana son equivalentes al mirar de frente).
z = tema: cada grupo temático ocupa una capa de profundidad y la red la suaviza (20 pasos de promedio con vecinos, anclados al tema
en 70%), así que los temas vecinos en la red quedan cerca en profundidad. Estabilidad mes a mes: z es el punto fijo único de
esa regla (contracción 0.3), así que no depende del arranque y solo cambia donde cambia la red; x, y vienen del ForceAtlas2 con
arranque tibio. datos/layout_3d.json guarda z por ID de OpenAlex para comparar meses. Aristas: esqueleto por filtro de disparidad (Eb, α = 0.05, el
mismo del mapa plano) para dibujar y la red completa ponderada para calcular el camino del viaje de la cámara.
Salida: ../datos/red3d.bin, ../datos/red3d_meta.json, ../datos/layout_3d.json. Sin azar: determinista."""
import json,os,collections,struct,numpy as np,scipy.sparse as sp
D=json.load(open("../datos/sitio_datos.json"));N=len(D["nodes"]);ids=[n[9] for n in D["nodes"]]
W=collections.defaultdict(float);E=D["E"]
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
xy=np.c_[np.array(D["p1"][0::2]),np.array(D["p1"][1::2])].astype(float)
G=len(D["clT"][0]) if isinstance(D["clT"][0],list) else len(D["clT"]);ct=np.array(D["ct"],int)
zt=(ct/(G-1)-0.5)*900.0
prevf="../datos/layout_3d.json";prev=json.load(open(prevf)) if os.path.exists(prevf) else {}
z0=np.array([prev.get(w,zt[i]) for i,w in enumerate(ids)],float);warm=sum(w in prev for w in ids)
deg=np.asarray(A.sum(1)).ravel();Dinv=sp.diags(1/np.maximum(deg,1e-9))
z=z0.copy();anc=zt   # punto fijo único de z = 0.7·tema + 0.3·promedio de vecinos: no depende del arranque, así que es idempotente
for _ in range(20):
    nb=Dinv@(A@z);z=np.where(deg>0,0.7*anc+0.3*nb,anc)
pos=np.c_[xy,z].astype(np.float32)
json.dump({w:round(float(v),1) for w,v in zip(ids,z)},open(prevf+".tmp","w"));os.replace(prevf+".tmp",prevf)
# centro del campo: el trabajo con más fuerza (suma de pesos) entre el 20% más cercano al centroide
c=pos.mean(0);d=np.linalg.norm(pos-c,axis=1);cand=np.argsort(d)[:max(1,N//5)];centro=int(cand[np.argmax(deg[cand])])
Eb=np.array(D["Eb"],np.uint32);Ef=np.c_[I,J].astype(np.uint32).ravel();Wf=np.clip(np.round(V*10),1,255).astype(np.uint8)
with open("../datos/red3d.bin","wb") as f:
    f.write(b"R3D1");f.write(struct.pack("<4I",N,len(Eb)//2,len(Ef)//2,1))  # último campo = 1: trae «gemelo con otro destino»
    f.write(pos.tobytes());f.write(Eb.tobytes());f.write(Ef.tobytes());f.write(Wf.tobytes())
    f.write(b"\0"*((-f.tell())%4))
    OT=np.load("../datos/gemelos.npz")["otro"].astype(np.int32); assert len(OT)==N; f.write(OT.tobytes())
meta={"N":N,"aristas_esqueleto":len(Eb)//2,"aristas_red":len(Ef)//2,"centro":centro,"centro_id":ids[centro],"arranque_tibio_z":warm,
 "z":"capa por grupo temático (%d grupos, ±450) suavizada por la red: 20 pasos, ancla 70%%"%G,"extension":[[float(pos[:,k].min()),float(pos[:,k].max())] for k in range(3)],
 "formato":"R3D1 | N, nEb, nEf, 1 (uint32) | pos float32 N×3 | Eb uint32 nEb×2 | Ef uint32 nEf×2 | peso uint8 nEf (×10) | relleno a 4 bytes | gemelo con otro destino int32 N (−1 = sin gemelos)"}
meta["recorrido_gemelos"]=json.load(open("../datos/gemelos_recorrido.json"))
json.dump(meta,open("../datos/red3d_meta.json","w"),ensure_ascii=False,indent=1);print(meta)
