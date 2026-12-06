"""Crea (o recupera) el widget de Turnstile de azarografia.com y www. Imprime líneas `export ...` para que desplegar.sh las evalúe
sin mostrarlas (el secreto nunca se imprime en la terminal ni se guarda en archivos). Usa CLOUDFLARE_API_TOKEN."""
import os,sys,shlex
from cf_api import *
DOM=(os.environ.get("AZAR_DOMINIO","https://azarografia.com")).replace("https://","").rstrip("/")
NOM="azarografia"
st,j=req("GET",f"/accounts/{ACC}/challenges/widgets?per_page=100")
if st!=200: sys.exit(f"Turnstile: no se pudo listar ({st}) {errores(j)}")
w=next((x for x in j["result"] if x["name"]==NOM),None)
if not w:
    st,j=req("POST",f"/accounts/{ACC}/challenges/widgets",{"name":NOM,"domains":[DOM,"www."+DOM],"mode":"managed","bot_fight_mode":False,"region":"world"})
    if st!=200: sys.exit(f"Turnstile: no se pudo crear ({st}) {errores(j)}")
    w=j["result"];sys.stderr.write("Turnstile: widget creado\n")
else: sys.stderr.write("Turnstile: widget ya existía\n")
if "secret" not in w:   # el listado no devuelve el secreto de un widget que ya existía: se pide el del propio widget (GET) o, si no, se rota SOLO el de este widget
    st,j=req("GET",f"/accounts/{ACC}/challenges/widgets/{w['sitekey']}")
    if st==200 and j["result"].get("secret"): w=j["result"]
    else:
        st,j=req("POST",f"/accounts/{ACC}/challenges/widgets/{w['sitekey']}/rotate_secret",{"invalidate_immediately":True})
        if st!=200: sys.exit(f"Turnstile: no se pudo obtener ni rotar el secreto ({st}) {errores(j)}")
        w=j["result"];sys.stderr.write("Turnstile: secreto rotado (solo el de este widget)\n")
print("export AZAR_TURNSTILE_SITEKEY="+shlex.quote(w["sitekey"]));print("export TURNSTILE_SECRET="+shlex.quote(w["secret"]))
