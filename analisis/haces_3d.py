"""Agrupamiento de aristas 3D (force-directed edge bundling, Holten y van Wijk 2009) para TODAS las citas dentro del mapa.
Solo cambia la trayectoria visual de cada línea: los extremos y el conteo de citas no se tocan.
Compatibilidad entre aristas: ángulo × escala × posición (las tres medidas del artículo; sin la de visibilidad), con candidatas por
vecindad de puntos medios (k = 40) y un refuerzo ×1.25 si unen el mismo par de temas, para que se formen haces entre temas.
Ciclos: 1→2→4→8→16 puntos de subdivisión. Al final se remuestrea a 8 puntos de control por arista, cuantizados a int16 (1/8 de unidad).
Entrada: ../datos/red3d.bin (posiciones), ../datos/sitio_datos.json (E = citas, ct = tema). Salida: ../datos/haces3d.bin y
../datos/haces3d_meta.json. Determinista (sin azar)."""
import json,struct,time,numpy as np
t0=time.time()
b=open("../datos/red3d.bin","rb").read();N=struct.unpack("<I",b[4:8])[0];pos=np.frombuffer(b,np.float32,N*3,20).reshape(N,3).astype(np.float64)
D=json.load(open("../datos/sitio_datos.json"));E=np.array(D["E"],np.int64).reshape(-1,2);ct=np.array(D["ct"])
E=E[E[:,0]!=E[:,1]];M=len(E);A=pos[E[:,0]];B=pos[E[:,1]];V=B-A;L=np.linalg.norm(V,axis=1)+1e-9;U=V/L[:,None];MID=(A+B)/2
K=40
# candidatas: k vecinos por punto medio (por bloques)
nb=np.zeros((M,K),np.int64)
for s in range(0,M,1500):
    d=((MID[s:s+1500,None,:]-MID[None,:,:])**2).sum(-1);d[np.arange(d.shape[0]),np.arange(s,s+d.shape[0])]=np.inf
    nb[s:s+1500]=np.argpartition(d,K,axis=1)[:,:K]
dots=(U[:,None,:]*U[nb]).sum(-1);Ca=np.abs(dots)
la=(L[:,None]+L[nb])/2;Cs=2/(la/np.minimum(L[:,None],L[nb])+np.maximum(L[:,None],L[nb])/la)
Cp=la/(la+np.linalg.norm(MID[:,None,:]-MID[nb],axis=-1))
C=Ca*Cs*Cp
pa=ct[E[:,0]]*100+ct[E[:,1]];pb=ct[E[:,1]]*100+ct[E[:,0]];same=(pa[:,None]==pa[nb])|(pa[:,None]==pb[nb]);C=np.where(same,C*1.25,C)
C=np.where(C>=0.55,C,0.0);rev=dots<0          # aristas en sentido opuesto: los puntos se emparejan al revés
print("aristas",M,"pares compatibles",int((C>0).sum()),"%.1fs"%(time.time()-t0),flush=True)
import os
P=1;pts=MID[:,None,:].copy();S=float(os.environ.get("HZ_S","0.3"))*np.median(L);I=50;kspr=float(os.environ.get("HZ_K","0.01"))
def subdividir(pts,P2):
    full=np.concatenate([A[:,None],pts,B[:,None]],1);t=np.linspace(0,1,full.shape[1]);tn=np.linspace(0,1,P2+2)[1:-1]
    seg=np.linalg.norm(np.diff(full,axis=1),axis=-1);cum=np.concatenate([np.zeros((M,1)),np.cumsum(seg,1)],1);cum/=cum[:,-1:]+1e-12
    out=np.zeros((M,P2,3))
    for k in range(3): out[:,:,k]=np.array([np.interp(tn,cum[i],full[i,:,k]) for i in range(M)])
    return out
Cn=C/np.maximum(C.sum(1,keepdims=True),1e-9)
for ciclo in range(5):
    for it in range(I):
        Q=pts[nb]                                   # (M,K,P,3)
        Q=np.where(rev[:,:,None,None],Q[:,:,::-1,:],Q)
        dif=Q-pts[:,None];dist=np.linalg.norm(dif,axis=-1,keepdims=True)+1e-6
        Fe=(Cn[:,:,None,None]*dif/dist).sum(1)      # empuje hacia las aristas compatibles (vector unitario promediado)
        full=np.concatenate([A[:,None],pts,B[:,None]],1)
        Fs=(full[:,:-2]+full[:,2:]-2*pts)          # resorte entre puntos vecinos
        pts=pts+S*Fe+kspr*(P+1)*Fs
    print("ciclo",ciclo,"P",P,"%.1fs"%(time.time()-t0),flush=True)
    if ciclo<4: P*=2;pts=subdividir(pts,P);S*=0.5;I=int(I*2/3)
# suavizado final y remuestreo a 8 puntos de control
for _ in range(2):
    full=np.concatenate([A[:,None],pts,B[:,None]],1);pts=0.5*pts+0.25*(full[:,:-2]+full[:,2:])
ctrl=subdividir(pts,8)
Q8=np.clip(np.round(ctrl*8),-32767,32767).astype(np.int16)
desv=np.linalg.norm(ctrl-(A[:,None]+(np.linspace(0,1,10)[1:-1])[None,:,None]*V[:,None]),axis=-1).mean()
with open("../datos/haces3d.bin","wb") as f:
    f.write(b"HAZ1");f.write(struct.pack("<3I",M,8,8));f.write(E.astype(np.uint32).tobytes());f.write(Q8.tobytes())
meta={"aristas":int(M),"puntos_de_control":8,"cuantizacion":"int16, 1/8 de unidad","KB":round((16+M*8+M*48)/1024),"desvio_medio_de_la_recta":round(float(desv),1),"longitud_mediana":round(float(np.median(L)),1),"S":float(os.environ.get("HZ_S","0.3")),"k_resorte":kspr,
      "metodo":"FDEB 3D (Holten y van Wijk 2009): compatibilidad ángulo×escala×posición ≥ 0.55, k = 40 vecinas por punto medio, refuerzo ×1.25 mismo par de temas; ciclos 1-2-4-8-16 puntos","segundos":round(time.time()-t0,1)}
json.dump(meta,open("../datos/haces3d_meta.json","w"),ensure_ascii=False,indent=1);print(meta)
