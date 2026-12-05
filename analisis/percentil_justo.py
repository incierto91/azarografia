"""Percentil justo por subcampo y año (calculado por nosotros con histogramas mundiales de OpenAlex).
p = (#{c_j < c} + ½·#{c_j = c}) / n  dentro del mismo grupo mundial:
  artículos y revisiones: mismo subcampo y año;  otros tipos: mismo subcampo, año y tipo si n ≥ 500, si no el campo del propio trabajo
  (en economía, el campo 20 de OpenAlex), año y tipo, marcado como «subimos al campo». Nunca contra todos los campos mezclados.
Validación: (1) recálculo independiente por conteo directo en una muestra estratificada; (2) comparación con el
citation_normalized_percentile que publica OpenAlex; (3) sensibilidad subcampo vs campo; (4) error estándar por n.
Post-procesa ../datos/sitio_datos.json; escribe ../datos/percentil_justo.json"""
import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,numpy as np,sys
from scipy.stats import spearmanr
sys.path.insert(0,"../descarga")
NMIN=500
D=json.load(open("../datos/sitio_datos.json")); U=json.load(open("../datos/universo.json"))
NN=json.load(open("../descarga/percentil_justo_n.json")); H=json.load(open("../descarga/percentil_justo_hist.json"))
V=json.load(open("../descarga/percentil_justo_valida.json"))
SUBN={k:v[0] for k,v in CP.CAMPO.get("subcampos",{}).items()}
TIPO={"article|review":"artículos","book-chapter":"capítulos de libro","book":"libros","preprint":"preprints","dissertation":"tesis","report":"reportes","conference-paper":"ponencias"}
def gkey(w):
    sf=w["primary_topic"]["subfield"]["id"].split("/")[-1] if w.get("primary_topic") else None;y=w["publication_year"];t=w["type"]
    if t in ("article","review"): return (f"primary_topic.subfield.id:{sf},type:article|review,publication_year:{y}",0,sf,y,"article|review") if sf else None
    n=NN.get(f"{sf}|{t}",{}).get(str(y),0) if sf else 0
    return (f"primary_topic.subfield.id:{sf},type:{t},publication_year:{y}",0,sf,y,t) if n>=NMIN else (f"{CP.campo_respaldo(w)},type:{t},publication_year:{y}",1,CP.campo_respaldo(w).split(":")[-1],y,t)
def pct(k,c):
    G=H["g"].get(k)
    if not G or not G["n"]: return None,0
    n=G["n"];h=G["h"]
    cont=0
    while str(cont) in h: cont+=1
    if G["completo"] or c<cont:
        lt=sum(v for kk,v in h.items() if int(kk)<c);eq=h.get(str(c),0)
    else:
        t=H["tail"].get(k+"|"+str(c))
        if not t: return None,n
        lt=n-t[0];eq=t[1]
    return (lt+0.5*eq)/n,n
pj=[];pjn=[];pjl=[];pjg=[];gidx={};G=[]
for w in U:
    g=gkey(w)
    p,n=pct(g[0],w["_citas_max"]) if g else (None,0)
    if p is None or n<(NMIN if g[1]==0 else 50):
        pj.append(-1);pjn.append(n);pjl.append(-1);pjg.append(-1);continue
    key=g[0]
    if key not in gidx: gidx[key]=len(G);G.append([SUBN.get(g[2],CP.CAMPO["campo_completo"][0]),g[3],TIPO.get(g[4],g[4]),n,g[1]])
    pj.append(round(p,4));pjn.append(n);pjl.append(g[1]);pjg.append(gidx[key])
D["pj"]=pj;D["pjl"]=pjl;D["pjg"]=pjg;D["pjG"]=G
pj=np.array(pj);pjl=np.array(pjl);pjn=np.array(pjn)
id2i={w["id"].split("/")[-1]:i for i,w in enumerate(U)}
# (1) recálculo directo (misma definición) en la muestra
a=[];b=[]
for wid,x in V.items():
    i=id2i.get(wid)
    if i is None or pj[i]<0 or not x["n"] or U[i]["type"] not in ("article","review") and pjl[i]!=0: continue
    if U[i]["type"] in ("article","review"): continue   # la muestra se contó por tipo exacto; los artículos aquí se agrupan article|review
    a.append(pj[i]);b.append((x["lt"]+0.5*x["eq"])/x["n"])
# para artículos: recálculo con la muestra (tipo article solo) — diferencia esperada mínima (las revisiones son <1% del grupo)
a2=[];b2=[]
for wid,x in V.items():
    i=id2i.get(wid)
    if i is None or pj[i]<0 or not x["n"] or U[i]["type"]!="article" or x["c"]!=U[i]["_citas_max"]: continue
    a2.append(pj[i]);b2.append((x["lt"]+0.5*x["eq"])/x["n"])
A=np.array(a+a2);B=np.array(b+b2)
val1={"n":len(A),"dif_abs_mediana":float(np.median(abs(A-B))) if len(A) else None,"dif_abs_max":float(abs(A-B).max()) if len(A) else None,
      "spearman":float(spearmanr(A,B).correlation) if len(A)>2 else None}
# (2) frente al percentil publicado por OpenAlex
oa=np.array([((w.get("citation_normalized_percentile") or {}).get("value")) if (w.get("citation_normalized_percentile") or {}).get("value") is not None else np.nan for w in U],float)
cc=np.array([w["_citas_max"] for w in U]);m=(pj>=0)&~np.isnan(oa)
val2={"n":int(m.sum()),"spearman":float(spearmanr(pj[m],oa[m]).correlation),"dif_abs_mediana":float(np.median(abs(pj[m]-oa[m]))),
      "openalex_cero_con_citas":float(np.mean((oa[m]==0)&(cc[m]>0))),
      "nota":"El valor publicado por OpenAlex asigna 0 a muchos trabajos con citas y usa una instantánea distinta; por eso calculamos el percentil nosotros."}
# (3) sensibilidad al nivel: subcampo vs campo (percentil mundial de artículos del campo por año)
wp=np.array([nd[7] if nd[7] is not None else -1 for nd in D["nodes"]]);ms=(pjl==0)&(wp>=0)
val3={"n":int(ms.sum()),"spearman":float(spearmanr(pj[ms],wp[ms]).correlation),"dif_abs_mediana":float(np.median(abs(pj[ms]-wp[ms]))),"cambia_top10":float(np.mean((pj[ms]>=0.9)!=(wp[ms]>=0.9)))}
ok=pj>=0;se=np.sqrt(pj[ok]*(1-pj[ok])/pjn[ok])
out={"metodo":__doc__.split("\n")[1].strip()+" Grupos: "+str(len(G))+".",
 "cobertura":{"subcampo":int((pjl==0).sum()),"campo":int((pjl==1).sum()),"sin_percentil":int((pjl==-1).sum()),"total":len(pj)},
 "n_comparacion":{"mediana":float(np.median(pjn[ok])),"p10":float(np.percentile(pjn[ok],10)),"min":int(pjn[ok].min())},
 "error_estandar":{"mediana":float(np.median(se)),"max":float(se.max())},
 "validacion_recalculo_directo":val1,"comparacion_openalex":val2,"sensibilidad_subcampo_vs_campo":val3,
 "mexico":{"n":int(ok.sum()),"mediana":float(np.median(pj[ok])),"top10":float(np.mean(pj[ok]>=0.9)),"top1":float(np.mean(pj[ok]>=0.99)),
   "mediana_IC95":[float(np.percentile([np.median(np.random.default_rng(s).choice(pj[ok],ok.sum())) for s in range(300)],q)) for q in (2.5,97.5)],
   "top10_IC95":[float(np.percentile([np.mean(np.random.default_rng(s).choice(pj[ok],ok.sum())>=0.9) for s in range(300)],q)) for q in (2.5,97.5)]}}
D["pj_meta"]=out
import os as _os;json.dump(D,open("../datos/sitio_datos.json.tmp","w"),ensure_ascii=False,separators=(",",":"));_os.replace("../datos/sitio_datos.json.tmp","../datos/sitio_datos.json")
json.dump(out,open("../datos/percentil_justo.json","w"),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False,indent=1))
