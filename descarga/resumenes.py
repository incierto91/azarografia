"""Descarga abstract_inverted_index de OpenAlex para los trabajos del universo (prueba del resumen, REPORTE_FINAL §6).
Salida: fuentes/resumenes.json {id_corto: texto reconstruido o null}. Reanudable."""
import json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comun import get
OUT="fuentes/resumenes.json"
F=json.load(open("../datos/universo.json"))
ids=[w["id"].split("/")[-1] for w in F]
R=json.load(open(OUT)) if os.path.exists(OUT) else {}
falta=[i for i in ids if i not in R]
def texto(ii):
    if not ii: return None
    pos=[(p,w) for w,ps in ii.items() for p in ps]; pos.sort()
    return " ".join(w for _,w in pos)
for k in range(0,len(falta),50):
    b=falta[k:k+50]
    d=get({"filter":"openalex:"+"|".join(b),"per-page":50,"select":"id,abstract_inverted_index"})
    got={r["id"].split("/")[-1]:texto(r.get("abstract_inverted_index")) for r in d["results"]}
    for i in b: R[i]=got.get(i)
    if (k//50)%20==0:
        json.dump(R,open(OUT,"w"),ensure_ascii=False); print(k+len(b),"/",len(falta),flush=True)
json.dump(R,open(OUT,"w"),ensure_ascii=False)
print("listo",len(R),"con resumen",sum(1 for v in R.values() if v))
