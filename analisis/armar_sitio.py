"""Arma la carpeta publicable ../sitio/ (Cloudflare Pages) a partir de ../web/ y ../datos/."""
import json,os,shutil,csv,zipfile,datetime,glob,sys
B=os.path.abspath(os.path.join(os.path.dirname(__file__),".."))
OUT=os.environ.get("SITIO_OUT",os.path.join(B,"sitio")); WEB=os.path.join(B,"web"); DAT=os.path.join(B,"datos")
sys.path.insert(0,B);import campo as CP,re
CFG=CP.CFG
def J(n): p=os.path.join(DAT,n); return json.load(open(p)) if os.path.exists(p) else None
D=J("sitio_datos.json")
D["rigor"]=J("rigor.json"); br=J("beta_re_ic.json"); D["beta_re"]={"beta":br["beta"],"IC95":br["IC95"],"nota":br["nota"]} if br else None
cs=J("csn_resumen.json")
if cs:
    for k in ("mx_todos","mx_articulos"): cs[k].pop("hist",None)
    D["csn"]={"mx_todos":cs["mx_todos"],"mx_articulos":cs["mx_articulos"],"mundo":{k:{x:v[x] for x in ("alpha","alpha_ic95","xmin","n_cola","gof_p","comparacion","concentracion")} for k,v in cs["mundo"].items()}}
v=J("ventaja.json")
if v: D["ventaja"]={"modelo_publicado":v["modelo_publicado"],"resultados":{k:{x:e[x] for x in ("AUC","AUC_IC95","Brier","Brier_IC95","Brier_skill","calibracion_pendiente","pendiente_IC95","calibracion_intercepto","intercepto_IC95","ECE","n_entrena","n_prueba","pasa")} for k,e in v["resultados"].items()},"criterios":v["criterios_publicar"]}
fa=J("fuentes_alternativas.json")
if fa: D["fuentes_alt"]=fa.get("tabla_sitio")
meta=J("meta.json") or {}
meta.setdefault("version",CFG.get("version","1.0")); meta.setdefault("fecha",datetime.date.today().isoformat()); meta["anio"]=int(meta["fecha"][:4])
meta["url"]=CP.URL;meta["campo"]={"id":CP.CAMPO_ID,"nombre":CP.CAMPO["nombre"],"corto":CP.CAMPO["corto"],"subcampos_cortos":{v[0]:v[1] for v in CP.CAMPO.get("subcampos",{}).values()}|{CP.CAMPO["campo_completo"][0]:CP.CAMPO["campo_completo"][1]},"pais":CP.PAIS["codigo"],"nombres_es":CP.PAIS.get("nombres_es",{}),"sitio":CP.SITIO.get("nombre",""),"titulo":CP.SITIO["titulo"],"nombre_confirmado":bool(CP.SITIO.get("nombre_confirmado"))}; meta["doi"]=CFG.get("doi_zenodo",""); meta["doi_articulo"]=CFG.get("doi_articulo","");meta["doi_articulo2"]=CFG.get("doi_articulo_2","")
meta["donativos"]=CFG.get("donativos_url","")
meta["api"]=os.environ.get("EXT_API",CFG.get("api_perfiles",""))  # vacío = reclamar perfil oculto
meta["privacidad"]=CFG.get("contacto_privacidad","")
meta["repo"]=CFG.get("repo_url",""); meta["analitica"]=bool(CFG.get("cf_analytics_token",""))
cp=os.path.join(B,"cambios.json"); meta["cambios"]=json.load(open(cp)) if os.path.exists(cp) else []
D["meta"]=meta
_vnp=os.path.join(DAT,"vn","a.json")
if os.path.exists(_vnp): D["vnmeta"]=json.load(open(_vnp))["meta"]
rb=J("robustez.json")
if rb: D["robustez"]={k:v for k,v in rb.items() if k not in ("definicion",)}
ka=J("kernel_acumulado.json")
if ka: D["kacum"]={"paneles":ka["paneles"]}
r3=J("red3d_meta.json")
if r3: D["red3d"]={k:r3[k] for k in ("centro","centro_id","aristas_esqueleto","aristas_red","z","recorrido_gemelos") if k in r3}
ia=J("impacto_aleatorio.json")
if ia: D["impacto"]={k:v for k,v in ia.items() if k not in ("definicion",) and (k!="por_persona" or ia.get("se_cumple"))}  # el dato por perfil solo se publica si la regla se cumple
iw=J("instituciones_web.json") or {}
D["instweb"]=[(iw.get(r[0]) or {}).get("web") or "" for r in D["inst"]]
col=J("colaboradores.json"); cv=J("colaboradores_validacion.json")
if col and cv and cv.get("pasa"): D["colab"]=col; D["colab_val"]={k:cv[k] for k in cv if k!="sugerencias_generadas"}
elif cv: D["colab_val"]={k:cv[k] for k in cv if k!="sugerencias_generadas"}
# prueba del resumen (preregistrada), auditoría adversaria y medidas robustas (ataque de Taleb)
_rs=J("resumen_r2.json")
if _rs:
    _s=_rs["submuestra_con_resumen"]["k100"];_m=_rs["muestra_completa"]["k100"]
    D["resumen_r2"]={k:_rs[k] for k in ("preregistro","n_total","n_con_resumen","n_sin_resumen","veredicto_preregistrado","referencia_R2_gemelos_publicado")}
    D["resumen_r2"]["sub"]={k:v for k,v in _s["cv5"].items() if not k.startswith("pliegues")};D["resumen_r2"]["sub_temporal"]=_s["temporal"]
    D["resumen_r2"]["completa"]={k:v for k,v in _m["cv5"].items() if not k.startswith("pliegues")};D["resumen_r2"]["completa_temporal"]=_m["temporal"]
_au=J("auditoria.json")
if _au: D["auditoria"]=_au
_tl=J("taleb.json")
if _tl: D["taleb"]={k:v for k,v in _tl.items() if k!="nota"}
# veredicto (resumen de calibración en sitio.json; los valores por trabajo y persona van aparte, carga diferida)
_vr=J("veredicto.json")
if _vr: D["veredicto"]={"calibracion":_vr["calibracion"],"calibra_global":_vr["calibra_global"],"conteo_trabajos":_vr["conteo_trabajos"],"conteo_personas":_vr["conteo_personas"],"fecha":_vr["fecha"]}
# colaboradores nuevos este mes (mensual.py), por índice de persona
_cn=J("colab_nuevos.json")
if _cn:
    _ix={D["auth"][p[1][0]][0]:k for k,p in enumerate(D["P"])}
    D["colabN"]={_ix[a]:[_ix[b] for b in v if b in _ix] for a,v in _cn["nuevos"].items() if a in _ix};D["colabN_base"]=_cn.get("base")
meta["turnstile"]=os.environ.get("AZAR_TURNSTILE_SITEKEY",CFG.get("turnstile_sitekey",""))
# quitar lo que el sitio no usa
for k in ("gemelos","modelo_aptitud"):
    pass
D["modelo_aptitud"]={k:D["modelo_aptitud"][k] for k in ("beta_modelo","G_edad","A_anio","prior_gamma","varianza","varianza_poblacional","recuperacion_spearman_aptitud","ventaja_temprana","estimador")}
if os.path.exists(OUT):
    for x in os.listdir(OUT):
        if x in ("og","a"): continue
        p=os.path.join(OUT,x); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(OUT,exist_ok=True)
for x in os.listdir(WEB):
    if x=="pruebas": continue
    s=os.path.join(WEB,x); d=os.path.join(OUT,x)
    shutil.copytree(s,d) if os.path.isdir(s) else shutil.copy2(s,d)
# plantillas {{CLAVE}} de web/ con los textos del campo, país y sitio (config.json + configuracion/)
PL=CP.plantillas()
for f in glob.glob(os.path.join(OUT,"*.js"))+glob.glob(os.path.join(OUT,"*.html"))+glob.glob(os.path.join(OUT,"*.css"))+glob.glob(os.path.join(OUT,"metodos","*.html")):
    s=open(f).read(); s2=re.sub(r"\{\{([A-Z_]+)\}\}",lambda m:PL[m.group(1)] if m.group(1) in PL else m.group(0),s)
    left=re.findall(r"\{\{[A-Z_]+\}\}",s2)
    if left: raise SystemExit(f"{os.path.basename(f)}: plantillas sin valor {sorted(set(left))}")
    if s2!=s: open(f,"w").write(s2)
os.makedirs(os.path.join(OUT,"datos"),exist_ok=True)
json.dump(D,open(os.path.join(OUT,"datos","sitio.json"),"w"),ensure_ascii=False,separators=(",",":"))
# v1.4.2: carga en dos tiempos para el celular. nucleo.json (lo que hace falta para buscar y mover el mapa) y lazy.json (el resto, en segundo plano).
# sitio.json completo sigue publicado (descarga, pruebas, scripts). Mismos números: solo se parten los datos.
LAZY_K=["m","kn","colab","g","hd","pj","pjg","pjG","pjl"]   # solo perfil/ficha/métodos
_nuc={k:v for k,v in D.items() if k not in LAZY_K and k!="nodes"}
_nuc["nodes"]=[[("" if c in (0,2,8) else x) for c,x in enumerate(nd)] for nd in D["nodes"]]   # sin título, revista ni DOI
_lz={k:D[k] for k in LAZY_K if k in D};_lz["nt"]=[[nd[0] for nd in D["nodes"]],[nd[2] for nd in D["nodes"]],[nd[8] for nd in D["nodes"]]]
_lz["claves"]=LAZY_K
json.dump(_nuc,open(os.path.join(OUT,"datos","nucleo.json"),"w"),ensure_ascii=False,separators=(",",":"))
json.dump(_lz,open(os.path.join(OUT,"datos","lazy.json"),"w"),ensure_ascii=False,separators=(",",":"))
if os.path.exists(os.path.join(DAT,"red3d.bin")): shutil.copy2(os.path.join(DAT,"red3d.bin"),os.path.join(OUT,"datos","red3d.bin"))  # red 3D (layout_3d.py)
if os.path.exists(os.path.join(DAT,"haces3d.bin")): shutil.copy2(os.path.join(DAT,"haces3d.bin"),os.path.join(OUT,"datos","haces3d.bin"))  # todas las citas agrupadas (haces_3d.py)
# resultados estadísticos
R={k:J(n) for k,n in [("kernel","modelo_kernel.json"),("aptitud","modelo_aptitud.json"),("beta_efectos_aleatorios","beta_re_ic.json"),("gemelos","gemelos.json"),("rigor","rigor.json"),("colas","csn_resumen.json"),("ventaja_temprana_validacion","ventaja.json"),("calidad_universo","calidad_universo.json"),("calidad_crossref","calidad_crossref.json"),("calidad_autores","calidad_autores.json"),("fuentes_alternativas","fuentes_alternativas.json"),("pruebas_buscador","../web/pruebas/resultados_buscador.json"),("percentil_justo","percentil_justo.json"),("kernel_acumulado","kernel_acumulado.json"),("resumen_r2","resumen_r2.json"),("auditoria","auditoria.json"),("taleb","taleb.json"),("robustez","robustez.json"),("hd","../datos/hd_meta.json")]}
R["aptitud"]={k:v for k,v in (R["aptitud"] or {}).items() if k not in ("Ft",)}
json.dump(R,open(os.path.join(OUT,"datos","resultados.json"),"w"),ensure_ascii=False,indent=1)
# tabla maestra
tm=os.path.join(DAT,"tabla_maestra.csv")
if os.path.exists(tm): shutil.copy2(tm,os.path.join(OUT,"datos","tabla_maestra.csv"))
# código
with zipfile.ZipFile(os.path.join(OUT,"datos","codigo.zip"),"w",zipfile.ZIP_DEFLATED) as z:
    for pat in ["actualizar.py","reproducir.py","campo.py","MANTENIMIENTO.md","config.json","configuracion/campos/*.json","configuracion/paises/*.json","descarga/*.py","descarga/fuentes/*.py","analisis/*.py","web/*.js","web/*.html","web/*.css","web/pruebas/*.js","cloudflare/_headers","cloudflare/functions/a/*.js","cloudflare/worker/*.toml","cloudflare/worker/*.sql","cloudflare/worker/*.mjs","cloudflare/worker/src/*.js","cloudflare/worker/test/*.mjs"]:
        for f in glob.glob(os.path.join(B,pat)): z.write(f,os.path.relpath(f,B))
# Cloudflare Pages
cf=os.path.join(B,"cloudflare")
if os.path.isdir(cf):
    for x in ["functions","_headers"]:
        if not os.path.exists(os.path.join(cf,x)): continue
        s=os.path.join(cf,x); d=os.path.join(OUT,x)
        shutil.copytree(s,d,dirs_exist_ok=True) if os.path.isdir(s) else shutil.copy2(s,d)
# url absoluta en metaetiquetas (url_sitio_html)
ih=os.path.join(OUT,"index.html"); s=open(ih).read()
tok=CFG.get("cf_analytics_token","")
if tok: s=s.replace("</body>",'<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "'+tok+'"}\'></script></body>')
open(ih,"w").write(s)
# datos derivados exportables (reproducir.py)
dv=os.path.join(DAT,"derivados")
if os.path.isdir(dv):
    os.makedirs(os.path.join(OUT,"datos","derivados"),exist_ok=True)
    for f in os.listdir(dv):
        if f!="trabajos.csv": shutil.copy2(os.path.join(dv,f),os.path.join(OUT,"datos","derivados",f))
# veredicto compacto por trabajo (orden de nodos) y por persona (solo con veredicto); novedades y pulso
_vt=J("veredicto_trabajos.json")
if _vt:
    _v=[];_lo=[];_hi=[]
    for nd in D["nodes"]:
        x=_vt["w"].get(nd[9]);_v.append(x[0] if x else " ");_lo.append(x[1] if x else -1);_hi.append(x[2] if x else -1)
    json.dump({"v":"".join(_v),"lo":_lo,"hi":_hi,"p":{a:v for a,v in _vt["p"].items() if v["v"]!="pronto"},"fecha":_vt["fecha"],"ok":bool(_vr and 0.78<=_vr["calibracion"]["global"]["cobertura"]<=0.82 and 0.78<=_vr["calibracion"]["personas"]["cobertura"]<=0.82)},open(os.path.join(OUT,"datos","veredicto.json"),"w"),separators=(",",":"))
for _f in ("novedades.json","pulso.json"):
    if os.path.exists(os.path.join(DAT,_f)): shutil.copy2(os.path.join(DAT,_f),os.path.join(OUT,"datos",_f))
if os.path.isdir(os.path.join(DAT,"pulso_img")): shutil.copytree(os.path.join(DAT,"pulso_img"),os.path.join(OUT,"datos","pulso_img"),dirs_exist_ok=True)
# citantes por persona (carga diferida)
cj=os.path.join(DAT,"citan.json")
if os.path.exists(cj): shutil.copy2(cj,os.path.join(OUT,"datos","citan.json"))
for k in ("pj_meta",):
    pass
# veredictos nuevos (v1.4.0, recalibrados; analisis/veredictos_nuevos.py): datos/vn/ -> sitio/datos/vn/
_vn=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos","vn")
if os.path.exists(os.path.join(_vn,"a.json")):
    import shutil;shutil.rmtree(os.path.join(OUT,"datos","vn"),ignore_errors=True);shutil.copytree(_vn,os.path.join(OUT,"datos","vn"))
    # v1.4.1 (nota 3 sellada, prereg-taleb 8eedb6f): «Tus gemelos con nombre» en el perfil de toda persona con alguna obra del conjunto,
    # sobre su obra más citada del conjunto. Solo si la comprobación C1 pasa (cobertura de la banda 80 % en [75 %, 85 %] y el IC95 la toca).
    import math as _m
    _vo={};[_vo.update(json.load(open(f))) for f in glob.glob(os.path.join(OUT,"datos","vn","o","*.json"))]
    _pw={}
    for _i,_nd in enumerate(D["nodes"]):
        if _nd[9] in _vo:
            for _a in _nd[6]: _pw.setdefault(D["pa"][_a],set()).add(_i)
    _tp={_p:max(_ws,key=lambda i:(D["nodes"][i][4],-i)) for _p,_ws in _pw.items()}
    _k=sum(0.1<=_vo[D["nodes"][i][9]]["x"]<=0.9 for i in _tp.values());_n=len(_tp)
    def _wil(k,n,z=1.96):
        p=k/n;d=1+z*z/n;c=(p+z*z/(2*n))/d;h=z*_m.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [c-h,c+h]
    _ic=_wil(_k,_n) if _n else [0,0];_pt=_k/_n if _n else 0
    _A=json.load(open(os.path.join(OUT,"datos","vn","a.json")))
    if _n and 0.75<=_pt<=0.85 and _ic[0]<=0.85 and _ic[1]>=0.75:
        _A["tp"]={str(_p):int(D["nodes"][i][9][1:]) for _p,i in _tp.items()}
        _A["meta"]["cal"]["gemelos_perfil"]={"v":round(_pt,4),"ic":[round(_ic[0],4),round(_ic[1],4)],"meta":0.8,"n":_n,"pasa":True,"nota":"prereg-taleb nota 3 (8eedb6f), C1"}
        print("gemelos con nombre en perfiles:",_n,"personas; C1",round(100*_pt,1),"%")
    else: print("AVISO: C1 no pasa; «Tus gemelos con nombre» queda fuera de los perfiles sin datos de autor")
    json.dump(_A,open(os.path.join(OUT,"datos","vn","a.json"),"w"),ensure_ascii=False,separators=(",",":"))
# otras obras de cada persona (fuera del mapa): archivos estáticos datos/otras/NNN.json (analisis/otras_obras.py; no cambia ninguna cifra)
if glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos","otras_obras","lotes","lote_*.json.gz")):
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import otras_obras;otras_obras.armar(OUT)
print("sitio armado en",OUT,"sitio.json",os.path.getsize(os.path.join(OUT,"datos","sitio.json"))//1024,"KB")
