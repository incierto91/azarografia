"""Completa ../datos/fuentes.json (revistas y otras fuentes del universo: impacto, país, DOAJ) con las de las obras añadidas en la v1.4.0. Reanudable."""
import json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comun import get
fn="../datos/fuentes.json";S=json.load(open(fn));have={s["id"] for s in S}
U=json.load(open("../datos/universo.json"))
need=sorted({((w.get("primary_location") or {}).get("source") or {}).get("id") for w in U}-have-{None})
print("fuentes por bajar",len(need),flush=True)
for k in range(0,len(need),50):
    b=[x.split("/")[-1] for x in need[k:k+50]]
    S+=get({"_ep":"sources","filter":"openalex:"+"|".join(b),"per-page":50,"select":"id,display_name,type,country_code,summary_stats,works_count,cited_by_count,is_in_doaj"})["results"]
json.dump(S,open(fn,"w"));print("listo",len(S))
