import json,random,urllib.request,urllib.parse,time,collections
F=json.load(open("../datos/universo.json")); rnd=random.Random(5)
def banda(c): return "0" if c==0 else "1-4" if c<5 else "5-19" if c<20 else "20-99" if c<100 else "100+"
def era(y): return "<2000" if y<2000 else "2000-09" if y<2010 else "2010-17" if y<2018 else "2018+"
E=collections.defaultdict(list)
for w in F:
    if w.get("doi"): E[(banda(w["cited_by_count"]),era(w["publication_year"]))].append(w)
S=[]
for k,g in sorted(E.items()): rnd.shuffle(g); S+=g[:14]
print("muestra",len(S),flush=True)
out=[]
for w in S:
    doi=w["doi"].replace("https://doi.org/","")
    u="https://api.crossref.org/works/"+urllib.parse.quote(doi)+"?mailto=mauricio.montiel@example.com"
    cr=None
    for k in range(3):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"incierto-ideas/0.1 (mailto:mauricio.montiel@example.com)"}),timeout=30)); cr=d["message"].get("is-referenced-by-count"); break
        except urllib.error.HTTPError as e:
            if e.code==404: cr="404"; break
            time.sleep(3)
        except Exception: time.sleep(3)
    out.append({"id":w["id"],"doi":doi,"oa":w["cited_by_count"],"cr":cr,"banda":banda(w["cited_by_count"]),"era":era(w["publication_year"]),"lang":w["language"]})
    time.sleep(0.25)
json.dump(out,open("../datos/crossref_muestra.json","w"))
print("FIN",flush=True)
# resumen de calidad para el sitio (Tabla 2): razón OpenAlex/Crossref y Spearman, por banda de citas y época
import numpy as np
from scipy import stats
ok_=[x for x in out if isinstance(x["cr"],int)]
def _b(g,dif=False):
    d={"n":len(g),"oa":sum(x["oa"] for x in g),"cr":sum(x["cr"] for x in g)}
    if dif: d["mediana_dif"]=float(np.median([x["oa"]-x["cr"] for x in g])) if g else 0.0
    return d
Q={"n":len(out),"con_crossref":len(ok_),"razon_total":sum(x["oa"] for x in ok_)/max(1,sum(x["cr"] for x in ok_)),
   "spearman":float(stats.spearmanr([x["oa"] for x in ok_],[x["cr"] for x in ok_])[0]),"bandas":{}}
for k in ["0","1-4","5-19","20-99","100+"]: Q["bandas"][k]=_b([x for x in ok_ if x["banda"]==k],True)
for k in ["<2000","2000-09","2010-17","2018+"]: Q["bandas"][k]=_b([x for x in ok_ if x["era"]==k])
json.dump(Q,open("../datos/calidad_crossref.json","w"),indent=1,ensure_ascii=False)
