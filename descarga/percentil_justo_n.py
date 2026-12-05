"""n de comparación mundial para el percentil por subcampo, año y tipo (el mismo grupo que usa OpenAlex para citation_normalized_percentile)."""
import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,os
from comun import get,REM
U=json.load(open("../datos/universo.json"))
OUT="percentil_justo_n.json"; R=json.load(open(OUT)) if os.path.exists(OUT) else {}
subs=sorted({w["primary_topic"]["subfield"]["id"].split("/")[-1] for w in U if w.get("primary_topic")})
types=sorted({w["type"] for w in U})
for s in subs:
    for t in types+["__campo__"]:
        k=s+"|"+t
        if k in R: continue
        f=(f"primary_topic.subfield.id:{s},type:{t}" if t!="__campo__" else None)
        if t=="__campo__":
            if "20|todos" in R: continue
            d=get({"filter":CP.FILTRO,"group_by":"publication_year"}); R["20|todos"]={g["key"]:g["count"] for g in d["group_by"]}; continue
        d=get({"filter":f,"group_by":"publication_year"}); R[k]={g["key"]:g["count"] for g in d["group_by"]}
        json.dump(R,open(OUT,"w")); print(k,len(R[k]),"rem",REM[0],flush=True)
json.dump(R,open(OUT,"w"))
