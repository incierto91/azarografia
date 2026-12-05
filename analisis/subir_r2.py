"""Carga a Cloudflare R2 las imágenes para compartir (ego-red 3D) que deja og3d.py. NO sube nada sin --subir.
Uso:  python3 subir_r2.py CARPETA            simulación: lista cuántas imágenes son nuevas o cambiaron y cuánto pesan
      python3 subir_r2.py CARPETA --subir    sube solo las nuevas o cambiadas (requiere aprobación de Mauricio)
Credenciales por variables de entorno (nunca en archivos): R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY
(token de API de R2 con permiso de escritura solo sobre el bucket). Bucket: config.json → imagenes_compartir.bucket.
Usa la API compatible con S3 (firma SigV4 en Python puro: no hay que instalar nada). Claves: og/<id>.jpg y og/x/<id>.jpg.
Estado: CARPETA/subidos.json (md5 por clave), para que cada mes solo suba lo que cambió."""
import os,sys,json,hashlib,hmac,datetime,urllib.request,urllib.parse
B=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(B,".."));import campo as CP
CAR=sys.argv[1];SUBIR="--subir" in sys.argv;BUCKET=(CP.CFG.get("imagenes_compartir") or {}).get("bucket","azarografia-og")
EST=os.path.join(CAR,"subidos.json");est=json.load(open(EST)) if os.path.exists(EST) else {}
CC="public, max-age=604800"   # 7 días; la URL lleva ?v=AAAAMM, así que cada mes X pide la nueva
def md5(f): return hashlib.md5(open(f,"rb").read()).hexdigest()
pend=[]
for raiz,_,fs in os.walk(os.path.join(CAR,"og")):
    for f in fs:
        if not f.endswith(".jpg"): continue
        p=os.path.join(raiz,f);k=os.path.relpath(p,CAR).replace(os.sep,"/");h=md5(p)
        if est.get(k)!=h: pend.append((k,p,h))
tam=sum(os.path.getsize(p) for _,p,_ in pend)
print(f"{len(pend)} imágenes nuevas o cambiadas ({tam/1e9:.2f} GB); ya subidas sin cambios: {len(est)}")
if not SUBIR: print("Simulación: no se subió nada. Para subir (con aprobación): --subir y las variables R2_*.");sys.exit(0)
AC,AK,SK=(os.environ[v] for v in ("R2_ACCOUNT_ID","R2_ACCESS_KEY_ID","R2_SECRET_ACCESS_KEY"))
HOST=f"{AC}.r2.cloudflarestorage.com"
def firma(k,m): return hmac.new(k,m.encode(),hashlib.sha256).digest()
def put(key,data):
    t=datetime.datetime.now(datetime.timezone.utc);amz=t.strftime("%Y%m%dT%H%M%SZ");dia=t.strftime("%Y%m%d")
    ruta="/"+BUCKET+"/"+urllib.parse.quote(key);ph=hashlib.sha256(data).hexdigest()
    hd={"host":HOST,"x-amz-content-sha256":ph,"x-amz-date":amz,"content-type":"image/jpeg","cache-control":CC}
    nombres=";".join(sorted(hd));canon="PUT\n"+ruta+"\n\n"+"".join(f"{h}:{hd[h]}\n" for h in sorted(hd))+"\n"+nombres+"\n"+ph
    alc=f"{dia}/auto/s3/aws4_request";sts="AWS4-HMAC-SHA256\n"+amz+"\n"+alc+"\n"+hashlib.sha256(canon.encode()).hexdigest()
    k=firma(firma(firma(firma(("AWS4"+SK).encode(),dia),"auto"),"s3"),"aws4_request");sig=hmac.new(k,sts.encode(),hashlib.sha256).hexdigest()
    hd["authorization"]=f"AWS4-HMAC-SHA256 Credential={AK}/{alc}, SignedHeaders={nombres}, Signature={sig}"
    r=urllib.request.Request("https://"+HOST+ruta,data=data,method="PUT",headers={h:v for h,v in hd.items() if h!="host"})
    with urllib.request.urlopen(r,timeout=60) as x: return x.status
n=0
for k,p,h in pend:
    if put(k,open(p,"rb").read())==200: est[k]=h;n+=1
    if n%500==0: json.dump(est,open(EST,"w"))
json.dump(est,open(EST,"w"));print("subidas:",n)
