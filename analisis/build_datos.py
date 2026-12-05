import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,collections,re,unicodedata,numpy as np,math,os
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import svds
F=json.load(open("../datos/universo.json")); N=len(F)
SJ=json.load(open("../datos/series.json"))
M=np.load("../datos/modelo_por_work.npz") if os.path.exists("../datos/modelo_por_work.npz") else None
WH=json.load(open("../descarga/mundo_hist_anual.json"))
PROF={a["id"]:a for a in json.load(open("../descarga/u/autores_revisar_perfiles.json"))}
def norm(s): s=unicodedata.normalize("NFD",s or "").encode("ascii","ignore").decode().lower(); return re.sub(r"[^a-z0-9 ]+"," ",s).strip()
# ---------- instituciones ----------
inst_name={}; work_insts=[]
for w in F:
    L=[]
    for a in w["authorships"]:
        for i in a["institutions"]:
            if i.get("country_code")==CP.CC and i.get("id"):
                iid=i["id"].split("/")[-1]; inst_name[iid]=i["display_name"]
                if iid not in L: L.append(iid)
    work_insts.append(L)
# autores -> institución MX más frecuente (para recuperados)
auth_inst=collections.defaultdict(collections.Counter)
for w,L in zip(F,work_insts):
    for a in w["authorships"]:
        aid=a["author"].get("id")
        for i in a["institutions"]:
            if i.get("country_code")==CP.CC and i.get("id") and aid: auth_inst[aid][i["id"].split("/")[-1]]+=1
for n,w in enumerate(F):
    if work_insts[n]: continue
    for a in w["authorships"]:
        aid=a["author"].get("id")
        if aid in auth_inst: work_insts[n]=[auth_inst[aid].most_common(1)[0][0]]; break
        p=PROF.get(aid)
        if p:
            for x in (p.get("affiliations") or []):
                ins=x["institution"]
                if ins.get("country_code")==CP.CC: iid=ins["id"].split("/")[-1]; inst_name[iid]=ins["display_name"]; work_insts[n]=[iid]; break
            if work_insts[n]: break
cnt=collections.Counter(L[0] for L in work_insts if L)
TOPI=[i for i,_ in cnt.most_common(15)]
SHORT=CP.PAIS["siglas_instituciones"]
instlist=sorted(inst_name,key=lambda i:-sum(1 for L in work_insts if i in L))
iidx={i:n for n,i in enumerate(instlist)}
clu_inst=[ (TOPI.index(L[0]) if L and L[0] in TOPI else len(TOPI)) for L in work_insts]
# ---------- temas ----------
RULES=[tuple(x) for x in CP.CAMPO["grupos_tematicos"]]
def tema(w):
    t=((w.get("primary_topic") or {}).get("display_name") or "").lower()
    for n,(lab,rx) in enumerate(RULES):
        if re.search(rx,t): return n
    return len(RULES)
clu_tema=[tema(w) for w in F]
TEMAS=[r[0] for r in RULES]+["Otros temas"]
# ---------- autores ----------
A={};aorder=[]
work_auth=[]
for n,w in enumerate(F):
    L=[]
    for a in w["authorships"]:
        aid=a["author"].get("id")
        if not aid: continue
        if aid not in A:
            A[aid]={"n":a["author"].get("display_name") or "","o":1 if a["author"].get("orcid") else 0,"w":[]}; aorder.append(aid)
        if n not in A[aid]["w"]: A[aid]["w"].append(n); L.append(aorder.index(aid) if False else None)
    work_auth.append([x["author"].get("id") for x in w["authorships"] if x["author"].get("id")])
aix={a:i for i,a in enumerate(aorder)}
work_auth=[[aix[a] for a in dict.fromkeys(L)] for L in work_auth]
# instituciones de cada autor (MX, más frecuentes)
auth_rows=[]
byname=collections.defaultdict(list)
for a in aorder:
    r=A[a]; ins=auth_inst.get(a)
    mi=[iidx[i] for i,_ in ins.most_common(2) if i in iidx] if ins else []
    auth_rows.append([a.split("/")[-1],r["n"],r["o"],mi])
    byname[norm(r["n"])].append(aix[a])
homon=sum(1 for v in byname.values() if len(v)>1)
# ---------- aristas de citas internas ----------
v2n={}
for n,w in enumerate(F):
    for v in w["_versiones"]: v2n[v]=n
E=set()
for n,w in enumerate(F):
    for r in w["referenced_works"]:
        m=v2n.get(r)
        if m is not None and m!=n: E.add((n,m))
E=sorted(E)
# ---------- series anuales (escaladas a cited_by_count) ----------
Y0=1950
ser=[]
for n,w in enumerate(F):
    s=SJ["series"].get(str(n),[])
    tot=sum(c for _,c in s); target=w["_citas_max"]
    if tot>0:
        f=target/tot; acc=0; out=[]; run=0.0
        for y,c in s:
            run+=c*f; v=int(round(run))-acc; acc+=v
            if v>0: out+= [y-Y0,v]
        ser.append(out)
    elif target>0:
        # sin datos B: repartir uniformemente desde el año de publicación hasta 2026 (marcado)
        ys=list(range(max(w["publication_year"],Y0),2027)); q,rm=divmod(target,len(ys)); out=[]
        for j,y in enumerate(ys):
            v=q+(1 if j<rm else 0)
            if v: out+=[y-Y0,v]
        ser.append(out)
    else: ser.append([])
# ---------- percentil mundial ----------
def wpct(y,c):
    R=WH.get(str(y))
    if not R: return -1
    Nn=R["N"]; h={int(k):v for k,v in R["h"].items()}
    if c<200:
        below=sum(v for k,v in h.items() if k<c); eq=h.get(c,0); return (below+eq/2)/Nn
    ge=R["ge"].get(str(c))
    if ge is None: return 0.99
    return 1-ge/Nn
wp=[wpct(w["publication_year"],w["cited_by_count"]) for w in F]
# ---------- incrustación para vecinos ----------
rows=[];cols=[];vals=[];vocab={}
df=collections.Counter()
feat=[]
for w in F:
    f={}
    for r in w["referenced_works"]: f["r"+r[-10:]]=1.0
    for t in (w.get("topics") or [])[:3]: f["t"+t["id"][-6:]]=3.0*t.get("score",1)
    if w.get("primary_topic"): f["s"+w["primary_topic"]["subfield"]["id"][-4:]]=1.0
    feat.append(f)
    for k in f: df[k]+=1
for n,f in enumerate(feat):
    for k,v in f.items():
        if df[k]<2 and k[0]=="r": continue
        j=vocab.setdefault(k,len(vocab)); rows.append(n); cols.append(j); vals.append(v*math.log(N/df[k]))
X=csr_matrix((vals,(rows,cols)),shape=(N,len(vocab)))
nr=np.sqrt(np.asarray(X.multiply(X).sum(1)).ravel()); nr[nr==0]=1
from scipy.sparse import diags
X=diags(1/nr)@X
U,S,Vt=svds(X,k=48); Z=U*S; Z/=np.maximum(np.linalg.norm(Z,axis=1,keepdims=True),1e-9)
KN=np.zeros((N,8),np.int32); KS=np.zeros((N,8),np.float32)
for s in range(0,N,2000):
    sim=Z[s:s+2000]@Z.T
    for j in range(sim.shape[0]): sim[j,s+j]=-9
    idx=np.argpartition(-sim,8,axis=1)[:,:8]
    sv=np.take_along_axis(sim,idx,1); o=np.argsort(-sv,1)
    KN[s:s+2000]=np.take_along_axis(idx,o,1); KS[s:s+2000]=np.take_along_axis(sv,o,1)
# ---------- disposición: cúmulos con PCA local -> disco ----------
def layout(clu,ncl,seed):
    rnd=np.random.default_rng(seed); pos=np.zeros((N,2)); sizes=np.bincount(clu,minlength=ncl)
    R=np.sqrt(np.maximum(sizes,1))*4.2+12
    # empaquetado: espiral por tamaño + relajación
    order=np.argsort(-sizes); C=np.zeros((ncl,2)); ga=math.pi*(3-math.sqrt(5))
    for j,c in enumerate(order): r=0 if j==0 else 120*math.sqrt(j); C[c]=[r*math.cos(j*ga),r*math.sin(j*ga)]
    for _ in range(600):
        for a in range(ncl):
            for b in range(a+1,ncl):
                d=C[a]-C[b]; dist=np.hypot(*d)+1e-6; m=R[a]+R[b]+28
                if dist<m: s=(m-dist)/2; C[a]+=d/dist*s; C[b]-=d/dist*s
        C*=0.997
    for c in range(ncl):
        idx=np.where(clu==c)[0]
        if len(idx)==0: continue
        z=Z[idx]-Z[idx].mean(0)
        if len(idx)>3:
            u,s,vt=np.linalg.svd(z,full_matrices=False); p2=z@vt[:2].T
        else: p2=rnd.normal(size=(len(idx),2))
        ang=np.arctan2(p2[:,1],p2[:,0]); rad=np.hypot(p2[:,0],p2[:,1])
        rr=np.argsort(np.argsort(rad)); rr=np.sqrt((rr+0.5)/len(idx))*R[c]
        ang=ang+rnd.normal(0,0.05,len(idx))
        pos[idx,0]=C[c,0]+rr*np.cos(ang); pos[idx,1]=C[c,1]+rr*np.sin(ang)
    return pos,C,R
P1,C1,R1=layout(np.array(clu_inst),len(TOPI)+1,1)
P2,C2,R2=layout(np.array(clu_tema),len(TEMAS),2)
# ---------- empaquetar ----------
def r1(x): return [round(float(v),1) for v in x]
TY={"article":0,"review":0,"book-chapter":1,"book":2,"preprint":3,"dissertation":4,"report":5,"conference-paper":6}
nodes=[]
for n,w in enumerate(F):
    src=((w.get("primary_location") or {}).get("source") or {}).get("display_name") or ""
    nodes.append([w["title"] or "",w["publication_year"],src,TY.get(w["type"],0),w["_citas_max"],[iidx[i] for i in work_insts[n] if i in iidx],
                  work_auth[n],round(wp[n],3),(w["doi"] or "").replace("https://doi.org/",""),w["id"].split("/")[-1],1 if w["_origen"]!="afiliacion" else 0])
D={"nodes":nodes,"auth":auth_rows,"inst":[[instlist[i],inst_name[instlist[i]],SHORT.get(inst_name[instlist[i]],"")] for i in range(len(instlist))],
   "clI":[ [SHORT.get(inst_name[i],inst_name[i]) for i in TOPI]+["Otras instituciones"], r1(C1[:,0]),r1(C1[:,1]),r1(R1)],
   "clT":[TEMAS,r1(C2[:,0]),r1(C2[:,1]),r1(R2)],"ci":clu_inst,"ct":clu_tema,
   "p1":[round(float(v),1) for v in P1.ravel()],"p2":[round(float(v),1) for v in P2.ravel()],
   "E":[x for e in E for x in e],"ser":ser,"kn":KN.ravel().tolist(),"Y0":Y0,"homon":homon}
if M is not None:
    D["m"]={k:[round(float(v),3) for v in M[k]] for k in ("eta","eta_lo","eta_hi","p10","p50","p90","top10","real_p")}
    D["m"]["ap"]=[round(float(v),3) for v in M["apost"]]; D["m"]["bp"]=[float("%.4g"%v) for v in M["bpost"]]
    D["m"]["early"]=[int(v) for v in M["early"]]
if os.path.exists("../datos/gemelos.npz"):
    Gm_=np.load("../datos/gemelos.npz"); D["g"]={"l":Gm_["lvl"].tolist(),"n":Gm_["n"].tolist(),"p10":[round(float(v),1) for v in Gm_["p10"]],"p50":[round(float(v),1) for v in Gm_["p50"]],"p90":[round(float(v),1) for v in Gm_["p90"]],"pct":[round(float(v),3) for v in Gm_["pct"]]}
for k in ("modelo_kernel","modelo_aptitud","gemelos","calidad_universo","calidad_crossref"):
    p=f"../datos/{k}.json"
    if os.path.exists(p): D[k]=json.load(open(p))
import os as _os;json.dump(D,open("../datos/sitio_datos.json.tmp","w"),ensure_ascii=False,separators=(",",":"));_os.replace("../datos/sitio_datos.json.tmp","../datos/sitio_datos.json")
print("nodos",N,"autores",len(auth_rows),"inst",len(instlist),"aristas",len(E),"homónimos",homon,"tamaño",os.path.getsize("../datos/sitio_datos.json")//1024,"KB")
