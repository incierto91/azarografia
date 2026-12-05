"""Cliente mínimo de la API de Cloudflare (solo biblioteca estándar). Los tokens se leen de variables de entorno
y NUNCA se imprimen ni se escriben en archivos."""
import os,json,urllib.request,urllib.error
API="https://api.cloudflare.com/client/v4"
ACC=os.environ.get("CLOUDFLARE_ACCOUNT_ID","280c1842b6b083371462e84c76de5a82")
def tok(cual="CLOUDFLARE_API_TOKEN"):
    t=os.environ.get(cual)
    if not t: raise SystemExit(f"falta la variable {cual}")
    return t
def req(metodo,ruta,cuerpo=None,token="CLOUDFLARE_API_TOKEN",tipo="application/json",cab=None,crudo=False):
    url=ruta if ruta.startswith("http") else API+ruta
    data=None if cuerpo is None else (cuerpo if isinstance(cuerpo,(bytes,bytearray)) else json.dumps(cuerpo).encode())
    h={"Authorization":"Bearer "+(tok(token) if not token.startswith("jwt:") else token[4:])}
    if data is not None and tipo: h["Content-Type"]=tipo
    h.update(cab or {})
    r=urllib.request.Request(url,data=data,method=metodo,headers=h)
    try:
        with urllib.request.urlopen(r,timeout=300) as f: b=f.read();st=f.status
    except urllib.error.HTTPError as e: b=e.read();st=e.code
    if crudo: return st,b
    try: j=json.loads(b)
    except Exception: j={"success":False,"raw":b[:300].decode("utf8","replace")}
    return st,j
def errores(j): return [ (e.get("code"),e.get("message")) for e in (j.get("errors") or [])]
