"""Pages + DNS: dominios personalizados (apex y www), registros DNS proxied hacia <proyecto>.pages.dev, ruta del Worker de www y
bucket R2 con su dominio img.<dominio>. Idempotente. Usa CLOUDFLARE_API_TOKEN. Uso: cf_dominios.py dns|pages|r2dominio|ruta_www"""
import os,sys,json
from cf_api import *
H=(os.environ.get("AZAR_DOMINIO","https://azarografia.com")).replace("https://","").rstrip("/")
PROY=os.environ.get("AZAR_PAGES_PROYECTO","azarografia");BUCKET="azarografia-og"
st,j=req("GET","/zones?name="+H);ZID=j["result"][0]["id"]
def dns(nombre,destino):
    st,j=req("GET",f"/zones/{ZID}/dns_records?name={nombre}");ex=j.get("result") or []
    cuerpo={"type":"CNAME","name":nombre,"content":destino,"proxied":True,"ttl":1}
    if ex:
        if ex[0]["type"]=="CNAME" and ex[0]["content"]==destino and ex[0]["proxied"]: print("DNS ya está:",nombre);return
        st,j=req("PUT",f"/zones/{ZID}/dns_records/{ex[0]['id']}",cuerpo)
    else: st,j=req("POST",f"/zones/{ZID}/dns_records",cuerpo)
    print("DNS",nombre,"→",destino,st,errores(j) or "ok")
a=sys.argv[1]
if a=="dns":
    dns(H,f"{PROY}.pages.dev");dns("www."+H,f"{PROY}.pages.dev")
elif a=="proyecto":
    st,j=req("GET",f"/accounts/{ACC}/pages/projects/{PROY}")
    if st==200: print("Pages proyecto ya existe:",PROY)
    else:
        st,j=req("POST",f"/accounts/{ACC}/pages/projects",{"name":PROY,"production_branch":"main"});print("Pages proyecto creado",PROY,st,errores(j) or "ok")
elif a=="pages":
    for d in (H,"www."+H):
        st,j=req("POST",f"/accounts/{ACC}/pages/projects/{PROY}/domains",{"name":d})
        print("Pages dominio",d,st,errores(j) or (j.get("result") or {}).get("status"))
elif a=="r2dominio":
    st,j=req("POST",f"/accounts/{ACC}/r2/buckets/{BUCKET}/domains/custom",{"domain":"img."+H,"zoneId":ZID,"enabled":True,"minTLS":"1.2"})
    print("R2 dominio img."+H,st,errores(j) or "ok")
elif a=="ruta_www":
    st,j=req("GET",f"/zones/{ZID}/workers/routes");pat=f"www.{H}/*"
    if any(r["pattern"]==pat for r in j.get("result") or []): print("ruta www ya está")
    else:
        st,j=req("POST",f"/zones/{ZID}/workers/routes",{"pattern":pat,"script":"azarografia-www"});print("ruta www",st,errores(j) or "ok")
elif a=="estado":
    st,j=req("GET",f"/accounts/{ACC}/pages/projects/{PROY}/domains")
    for d in j.get("result") or []: print(d["name"],d["status"],(d.get("validation_data") or {}).get("status"),(d.get("verification_data") or {}).get("status"))
