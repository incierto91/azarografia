"""Histogramas mundiales de citas por grupo de comparación (percentil justo), calculados por nosotros con group_by=cited_by_count.
Artículos (article|review): subcampo × año. Otros tipos: subcampo × año × tipo si n ≥ NMIN; si no, campo 20 × año × tipo.
Para valores de la cola fuera del histograma (group_by devuelve ≤200 grupos) se cuenta directamente con cited_by_count:>c-1."""
import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,os
from comun import get,REM
NMIN=500; PISO=int(os.environ.get("PISO","150"))
U=json.load(open("../datos/universo.json")); NN=json.load(open("percentil_justo_n.json"))
OUT="percentil_justo_hist.json"; H=json.load(open(OUT)) if os.path.exists(OUT) else {"g":{},"tail":{}}
def gkey(w):
    sf=w["primary_topic"]["subfield"]["id"].split("/")[-1] if w.get("primary_topic") else None;y=w["publication_year"];t=w["type"]
    if t in ("article","review"): return f"primary_topic.subfield.id:{sf},type:article|review,publication_year:{y}" if sf else None
    n=NN.get(f"{sf}|{t}",{}).get(str(y),0) if sf else 0
    return f"primary_topic.subfield.id:{sf},type:{t},publication_year:{y}" if n>=NMIN else f"{CP.campo_respaldo(w)},type:{t},publication_year:{y}"
keys=sorted({gkey(w) for w in U}-{None})
print("grupos",len(keys),"hechos",len(H["g"]),flush=True)
def save(): json.dump(H,open(OUT,"w"))
for k in keys:
    if k in H["g"]: continue
    d=get({"filter":k,"group_by":"cited_by_count"},minrem=0)
    H["g"][k]={"n":d["meta"]["count"],"h":{g["key"]:g["count"] for g in d["group_by"]},"completo":len(d["group_by"])<200}
    if len(H["g"])%10==0: save(); print(len(H["g"]),"rem",REM[0],flush=True)
    if REM[0]<PISO: save(); raise SystemExit("presupuesto bajo")
save()
# colas
for w in U:
    k=gkey(w)
    if not k: continue
    G=H["g"][k];c=max(w["_citas_max"],w["cited_by_count"]);c=w["_citas_max"]
    if G["completo"]: continue
    vals=sorted(int(v) for v in G["h"]); cont=0
    while str(cont) in G["h"]: cont+=1
    if c<cont: continue
    tk=k+"|"+str(c)
    if tk in H["tail"]: continue
    ge=get({"filter":k+f",cited_by_count:>{c-1}","per-page":1},minrem=0)["meta"]["count"]
    eq=G["h"].get(str(c)) if str(c) in G["h"] else get({"filter":k+f",cited_by_count:{c}","per-page":1},minrem=0)["meta"]["count"]
    H["tail"][tk]=[ge,eq]
    if len(H["tail"])%20==0: save(); print("cola",len(H["tail"]),"rem",REM[0],flush=True)
    if REM[0]<PISO: save(); raise SystemExit("presupuesto bajo")
save(); print("fin",flush=True)
