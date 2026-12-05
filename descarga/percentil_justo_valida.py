"""Valida citation_normalized_percentile de OpenAlex recalculándolo en una muestra estratificada:
p = (#{c_j < c} + 0.5·#{c_j = c}) / n en el mismo subcampo, año y tipo."""
import json,os,random
from comun import get,REM
U=json.load(open("../datos/universo.json")); rnd=random.Random(5)
OUT="percentil_justo_valida.json"; R=json.load(open(OUT)) if os.path.exists(OUT) else {}
NN=json.load(open("percentil_justo_n.json"))
cand=[w for w in U if w.get("citation_normalized_percentile") and w.get("primary_topic")]
strata={}
for w in cand:
    v=w["citation_normalized_percentile"]["value"];b=0 if v<0.5 else 1 if v<0.9 else 2
    k=(w["primary_topic"]["subfield"]["id"],w["publication_year"]//10,b,w["type"]=="article"); strata.setdefault(k,[]).append(w)
S=[]
for k in sorted(strata,key=str): S+=rnd.sample(strata[k],min(2,len(strata[k])))
rnd.shuffle(S); S=S[:70]
for w in S:
    wid=w["id"].split("/")[-1]
    if wid in R: continue
    s=w["primary_topic"]["subfield"]["id"].split("/")[-1];y=w["publication_year"];t=w["type"];c=w["cited_by_count"]
    base=f"primary_topic.subfield.id:{s},type:{t},publication_year:{y}"
    lt=get({"filter":base+f",cited_by_count:<{c}","per-page":1})["meta"]["count"] if c>0 else 0
    eq=get({"filter":base+f",cited_by_count:{c}","per-page":1})["meta"]["count"]
    n=NN.get(s+"|"+t,{}).get(str(y))
    R[wid]={"oa":w["citation_normalized_percentile"]["value"],"lt":lt,"eq":eq,"n":n,"c":c,"sub":s,"y":y,"t":t}
    json.dump(R,open(OUT,"w")); print(wid,R[wid],"rem",REM[0],flush=True)
