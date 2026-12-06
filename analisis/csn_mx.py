"""CSN (Clauset, Shalizi y Newman 2009) sobre el universo actual de México + tabla mundial por cohorte."""
import json,sys,os,collections,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from csn import analisis
D=json.load(open("../datos/sitio_datos.json")); nodes=D["nodes"]
def H(m): return {str(k):v for k,v in collections.Counter(int(n[4]) for n in nodes if m(n)).items()}
out={"mx_todos":analisis(H(lambda n:True),reps_boot=200,reps_gof=200,seed=1),
     "mx_articulos":analisis(H(lambda n:n[3]==0),reps_boot=200,reps_gof=200,seed=2)}
W=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos","referencia","mundo_stats.json")))
out["mundo"]={k:W[k] for k in W if k.startswith("campo_")}
json.dump(out,open("../datos/csn_resumen.json","w"),ensure_ascii=False,indent=1)
for k in ("mx_todos","mx_articulos"): print(k,{x:out[k].get(x) for x in ("alpha","alpha_ic95","xmin","n_cola","gof_p")},out[k]["comparacion"]["lognormal"]["R"],out[k]["comparacion"]["lognormal"]["p"])
