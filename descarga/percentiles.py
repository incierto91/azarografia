import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,sys,os,time
sys.path.insert(0,"/workspace/incierto-ideas/mapa-azar/datos")
import hist; from hist import api
OUT="mundo_hist_anual.json"
R=json.load(open(OUT)) if os.path.exists(OUT) else {}
W=json.load(open("../datos/mx_works.json"))
years=sorted({w["publication_year"] for w in W if w["publication_year"]>=1950})
F=CP.FILTRO+",type:article"
for y in years:
    k=str(y)
    if k in R: continue
    tot=api({"filter":f"{F},publication_year:{y}","per-page":1})["meta"]["count"]
    g=api({"filter":f"{F},publication_year:{y},cited_by_count:0-199","group_by":"cited_by_count","per-page":200})["group_by"]
    R[k]={"N":tot,"h":{x["key"]:x["count"] for x in g},"ge":{}}
    json.dump(R,open(OUT,"w"))
# conteos exactos para trabajos MX con >=200 citas
for w in W:
    y=w["publication_year"]; c=w["cited_by_count"]
    if y<1950 or c<200: continue
    if str(c) in R[str(y)]["ge"]: continue
    n=api({"filter":f"{F},publication_year:{y},cited_by_count:>{c-1}","per-page":1})["meta"]["count"]
    R[str(y)]["ge"][str(c)]=n; json.dump(R,open(OUT,"w"))
print("años",len(R),"req",hist.nreq)
