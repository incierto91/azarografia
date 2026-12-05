"""Auditoría adversaria (REPORTE_FINAL §7): pruebas de los ataques más fuertes a la cifra de gemelos.
Reutiliza la definición de gemelos.py y la recalcula con variantes. Salida ../datos/auditoria.json"""
import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,collections,numpy as np
F=json.load(open("../datos/universo.json"));N=len(F)
SRC={s["id"]:s for s in json.load(open("../datos/fuentes.json"))}
S2=json.load(open("../descarga/fuentes/s2_batch.json")) if _o.path.exists("../descarga/fuentes/s2_batch.json") else {}
c=np.array([w["_citas_max"] for w in F],float);L=np.log1p(c);py=np.array([w["publication_year"] for w in F])
def sid(w): return ((w.get("primary_location") or {}).get("source") or {}).get("id")
src=[sid(w) for w in F]
mc=np.array([(SRC.get(s,{}).get("summary_stats") or {}).get("2yr_mean_citedness",np.nan) if s else np.nan for s in src])
q=np.full(N,-1);okq=~np.isnan(mc);cuts=np.nanpercentile(mc[okq],[25,50,75]);q[okq]=np.searchsorted(cuts,mc[okq])
team=np.array([min(len(w["authorships"]),4) for w in F]);rb=np.digitize(np.array([len(w["referenced_works"]) for w in F]),[1,10,25,50])
lang=np.array([0 if w["language"]=="es" else 1 if w["language"]=="en" else 2 for w in F])
typ=np.array([{"article":0,"review":0,"book-chapter":1,"book":1,"preprint":2,"dissertation":3}.get(w["type"],4) for w in F])
sub=[((w.get("primary_topic") or {}).get("subfield") or {}).get("id","") for w in F];top=[((w.get("primary_topic") or {}).get("id","")) for w in F]
doi=np.array([bool(w.get("doi")) for w in F]);orig=np.array([w.get("_origen","afiliacion") for w in F])
NIV={"A":lambda i:("A",src[i],py[i],team[i],rb[i]) if src[i] else None,"B":lambda i:("B",src[i],py[i]//2,typ[i]) if src[i] else None,
     "C":lambda i:("C",q[i],py[i],top[i],team[i],lang[i],typ[i]),"D":lambda i:("D",q[i],py[i]//2,sub[i],lang[i],typ[i],rb[i]),"E":lambda i:("E",q[i],py[i]//3,sub[i],typ[i])}
def gem(niveles="ABCDE",minn=10,y=None,usar=None):
    """loo (media de y de los gemelos sin el propio) y nivel; usar = máscara de trabajos elegibles."""
    y=L if y is None else y;usar=np.ones(N,bool) if usar is None else usar
    idx=[collections.defaultdict(list) for _ in niveles];K=[[NIV[l](i) for l in niveles] for i in range(N)]
    for i in np.where(usar)[0]:
        for a,k in enumerate(K[i]):
            if k is not None: idx[a][k].append(i)
    loo=np.full(N,np.nan);lv=np.full(N,-1);med=np.full(N,np.nan);p10=np.full(N,np.nan);p90=np.full(N,np.nan)
    for i in np.where(usar)[0]:
        for a,k in enumerate(K[i]):
            if k is None: continue
            g=idx[a][k]
            if len(g)-1>=minn:
                o=np.array([j for j in g if j!=i]);loo[i]=y[o].mean();lv[i]=a;v=c[o];med[i]=np.median(v);p10[i],p90[i]=np.percentile(v,[10,90]);break
    return loo,lv,med,p10,p90
def r2c(x,yy):
    b=np.polyfit(x,yy,1);return float(1-np.var(yy-np.polyval(b,x))/np.var(yy))
def rank(v): return np.argsort(np.argsort(v,kind="stable"),kind="stable")/len(v)
def R2(mask,loo,y=None):
    y=L if y is None else y;m=mask&~np.isnan(loo);return {"n":int(m.sum()),"R2":round(r2c(loo[m],y[m]),3)} if m.sum()>50 else {"n":int(m.sum()),"R2":None}
A={}
loo,lv,med,p10,p90=gem();E10=(py<=2016)
base=E10&(lv>=0);A["oficial"]=R2(base,loo)
# 1 cobertura: por idioma, DOI, origen; Semantic Scholar en su subconjunto
A["cobertura"]={"es":R2(base&(lang==0),loo),"en":R2(base&(lang==1),loo),"con_doi":R2(base&doi,loo),"sin_doi":R2(base&~doi,loo),
  "solo_afiliacion_mx":R2(base&(orig=="afiliacion"),loo),"revistas_mx_recuperadas":R2(base&(orig!="afiliacion"),loo)}
if S2:
    cs2=np.array([float((S2.get(w["id"].split("/")[-1]) or {}).get("citationCount") if (S2.get(w["id"].split("/")[-1]) or {}).get("citationCount") is not None else np.nan) for w in F])
    ok2=~np.isnan(cs2);l2,v2,*_=gem(y=np.log1p(np.nan_to_num(cs2)),usar=ok2)
    A["cobertura"]["s2_subconjunto"]=R2(E10&(v2>=0),l2,np.log1p(np.nan_to_num(cs2)))
# 2 truncamiento por edad
A["edad"]={f"publicados_{a}_{b}":R2(base&(py>=a)&(py<=b),loo) for a,b in [(1952,1999),(2000,2005),(2006,2010),(2011,2016)]}
A["edad"]["edad_15_o_mas"]=R2(base&(py<=2011),loo);A["edad"]["edad_20_o_mas"]=R2(base&(py<=2006),loo)
# ventana fija: citas recibidas en 2016-2026 (counts_by_year de OpenAlex cubre los últimos años) para publicados 2006-2012
cy=np.array([sum(d["cited_by_count"] for d in w.get("counts_by_year",[]) if 2016<=d["year"]<=2026) for w in F],float)
lw=np.log1p(cy);m=(py>=2006)&(py<=2012);lo_w,lv_w,*_=gem(y=lw,usar=m)
A["edad"]["ventana_fija_citas_2016_2026_publicados_2006_2012"]=R2(m&(lv_w>=0),lo_w,lw)
# 5 elección de variables: curva de especificaciones
spec={}
for nv in ["A","B","C","D","E","AB","CDE","ABCDE"]:
    for mn in [5,10,20]:
        lo_,lv_,*_=gem(nv,mn);spec[f"{nv}_min{mn}"]=R2(E10&(lv_>=0),lo_)
A["especificaciones"]=spec;vals=[v["R2"] for v in spec.values() if v["R2"] is not None]
A["especificaciones_resumen"]={"n_especificaciones":len(vals),"R2_min":min(vals),"R2_mediana":float(np.median(vals)),"R2_max":max(vals)}
# 7 gemelos más estrictos explican más?
A["por_nivel_asignado"]={"ABCDE"[k]:R2(base&(lv==k),loo) for k in range(5)}
# 8 métrica: R² en rangos (Spearman²) y en la escala original
m=base;rs=np.corrcoef(rank(c[m]),rank(loo[m]))[0,1]
A["metrica"]={"spearman_al_cuadrado":round(float(rs**2),3),"R2_escala_original_citas":round(r2c(np.expm1(loo[m]),c[m]),3),"R2_log":A["oficial"]["R2"]}
# 9 selección de muestra
A["seleccion"]={"universo":N,"edad10":int(E10.sum()),"edad10_con_gemelos":int(base.sum()),"edad10_sin_gemelos":int((E10&(lv<0)).sum()),
  "mediana_citas_con":float(np.median(c[base])),"mediana_citas_sin":float(np.median(c[E10&(lv<0)])) if (E10&(lv<0)).any() else None}
# 3 autocitas: R² con citas sin autocitas (si la serie existe)
sc_p="../datos/derivados/sin_autocitas.json"
A["autocitas"]={"nota":"proporción y efecto sobre β y concentración en robustez.json → sin_autocitas / concentracion"}
json.dump(A,open("../datos/auditoria.json","w"),indent=1,ensure_ascii=False);print(json.dumps(A,ensure_ascii=False))
