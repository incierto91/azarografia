"""v1.4.0 «Hecho en México»: baja los registros completos de las obras que se suman al universo.
Regla (decisión del 6 dic 2026): obra de economía (campo primario Economía u obra en una revista de economía, ≥50 % de sus trabajos en temas de Economía)
con al menos una afiliación en México, escrita por al menos una persona «economista» (≥2 obras elegibles y ≥50 % de ellas de economía) de las
31,932 del marco (cobertura/amplio/), y que no esté ya en el universo. Fusión de perfiles partidos solo por ORCID.
Entrada: cobertura/amplio/datos/{autores_censo.json,candidatas_censo.jsonl.gz} (censo, ver cobertura/amplio/informe_censo.md).
Salida: descarga/u/hm_nuevos.json (mismos campos que universo.py). Costo: ~1 crédito por 100 obras. Usa la clave gratuita si existe (nunca se imprime)."""
import json,gzip,os,sys
B=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(B,"..","cobertura"))
from oa import get
A=json.load(open(os.path.join(B,"../cobertura/amplio/datos/autores_censo.json")))
ids=[]
for l in gzip.open(os.path.join(B,"../cobertura/amplio/datos/candidatas_censo.jsonl.gz"),"rt"):
    w=json.loads(l)
    if not any(A.get(a,{}).get("economista") for a in w["_autores_muestra"]): continue
    if not any(i.get("country_code")=="MX" for x in w["authorships"] for i in x["institutions"]): continue
    ids.append(w["id"].split("/")[-1])
ids=sorted(set(ids));print("obras por bajar",len(ids),flush=True)
SEL="id,doi,title,publication_year,publication_date,type,language,is_paratext,is_retracted,cited_by_count,counts_by_year,referenced_works,authorships,primary_location,locations_count,primary_topic,topics,citation_normalized_percentile,fwci,ids"
out=[]
for k in range(0,len(ids),100):
    out+=get("works",{"filter":"openalex:"+"|".join(ids[k:k+100]),"per-page":100,"select":SEL})["results"]
print("bajadas",len(out),flush=True)
os.makedirs(os.path.join(B,"u"),exist_ok=True);json.dump(out,open(os.path.join(B,"u/hm_nuevos.json"),"w"))
