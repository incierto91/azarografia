"""Metadatos públicos de instituciones (OpenAlex): página web y ROR."""
import json,sys
sys.path.insert(0,".")
from comun import get
D=json.load(open("../datos/sitio_datos.json")); ids=[r[0] for r in D["inst"]]
out={}
for i in range(0,len(ids),50):
    ch=ids[i:i+50]
    r=get({"_ep":"institutions","filter":"openalex_id:"+"|".join(ch),"per_page":50,"select":"id,display_name,homepage_url,ror,display_name_alternatives"})
    for x in r["results"]: out[x["id"].split("/")[-1]]={"web":x.get("homepage_url"),"ror":x.get("ror")}
json.dump(out,open("../datos/instituciones_web.json","w"),ensure_ascii=False,indent=0); print(len(out),sum(1 for v in out.values() if v["web"]))
