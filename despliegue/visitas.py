#!/usr/bin/env python3
"""Lee los conteos de visitas por origen desde D1 (solo lectura). Uso:
  CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN_AZAR" python3 despliegue/visitas.py [--dias 7] [--json]
Imprime totales por origen y por día. No hay datos personales: la tabla solo guarda (día, origen, tipo de página, conteo)."""
import json,os,subprocess,sys,datetime
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dias=int(sys.argv[sys.argv.index("--dias")+1]) if "--dias" in sys.argv else 7
desde=(datetime.datetime.now()-datetime.timedelta(days=dias-1)).strftime("%Y-%m-%d")
env=dict(os.environ);env.setdefault("CLOUDFLARE_ACCOUNT_ID","280c1842b6b083371462e84c76de5a82");env["WRANGLER_CACHE_DIR"]="/tmp/wrangler-cache"
if "CLOUDFLARE_API_TOKEN_AZAR" in env and "CLOUDFLARE_API_TOKEN" not in env: env["CLOUDFLARE_API_TOKEN"]=env["CLOUDFLARE_API_TOKEN_AZAR"]
def q(sql):
    r=subprocess.run([B+"/herramientas/node_modules/.bin/wrangler","d1","execute","azarografia","--remote","--json","--command",sql,"--config",B+"/despliegue/generado/wrangler.toml"],capture_output=True,text=True,env=env,cwd=B+"/despliegue/generado")
    if r.returncode: sys.exit("wrangler falló: "+r.stderr[-300:])
    return json.loads(r.stdout)[0]["results"]
filas=q(f"SELECT dia,origen,ruta,n FROM visitas WHERE dia>='{desde}' ORDER BY dia DESC,n DESC")
if "--json" in sys.argv: print(json.dumps({"desde":desde,"filas":filas},ensure_ascii=False));sys.exit()
tot={};pd={}
for f in filas: tot[f["origen"]]=tot.get(f["origen"],0)+f["n"];pd.setdefault(f["dia"],{});pd[f["dia"]][f["origen"]]=pd[f["dia"]].get(f["origen"],0)+f["n"]
print(f"Visitas desde {desde} (hora de México): {sum(tot.values())}")
for o,n in sorted(tot.items(),key=lambda x:-x[1]): print(f"  {o:<22}{n}")
for d,v in sorted(pd.items(),reverse=True): print(d,", ".join(f"{o}={n}" for o,n in sorted(v.items(),key=lambda x:-x[1])))
