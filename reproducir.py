"""Reproduce TODAS las cifras del sitio a partir de los datos ya descargados (sin red), con semillas fijas, y exporta los
datos derivados. Uso:
    python3 reproducir.py              # recalcula todo (≈ 40–60 min con 8 núcleos) y compara con las cifras publicadas
    python3 reproducir.py --exportar   # solo exporta datos derivados y el manifiesto
    python3 reproducir.py --referencia # guarda las cifras actuales como publicadas (datos/referencia/cifras_publicadas.json)
    python3 reproducir.py --layout     # además recalcula la disposición ForceAtlas2 (la posición cambia, las cifras no)
Salidas: datos/derivados/*.csv, datos/derivados/MANIFIESTO.json (SHA-256 de cada archivo de resultados, semillas,
versiones de Python/NumPy/SciPy) y reproducibilidad.json (diferencias frente a la corrida anterior).
Semillas: modelo 0, modelo2 1, beta_ic 1, kernel_acumulado 3, colaboradores 3, ventaja 7, fuentes_alt 7, rigor 11,
csn_mx 1 y 2, robustez 20261205, impacto_aleatorio 2016; layout_fa2 1 + índice del trabajo."""
import json,os,sys,subprocess,hashlib,csv,platform,datetime
B=os.path.dirname(os.path.abspath(__file__));AN=os.path.join(B,"analisis");DES=os.path.join(B,"descarga");DAT=os.path.join(B,"datos");OUT=os.path.join(DAT,"derivados")
ARGS=set(sys.argv[1:]);PY=sys.executable;FA2PY=os.path.join(B,"entorno","bin","python")
PASOS=[(DES,"series.py"),(AN,"modelo.py"),(AN,"modelo2.py"),(AN,"beta_ic.py"),(AN,"kernel_acumulado.py"),(AN,"gemelos.py"),(AN,"build_datos.py"),
       (AN,"personas.py"),(AN,"layout_fa2.py"),(AN,"layout_3d.py"),(AN,"haces_3d.py"),(AN,"percentil_justo.py"),(AN,"dato_positivo.py"),(AN,"citan.py"),(AN,"rigor.py"),(AN,"resumen_r2.py"),(AN,"taleb.py"),(AN,"auditoria.py"),(AN,"csn_mx.py"),
       (AN,"colaboradores.py"),(AN,"ventaja.py"),(AN,"fuentes_alt.py"),(AN,"robustez.py"),(AN,"impacto_aleatorio.py"),(AN,"veredicto.py"),(AN,"mensual.py")]
RES=["series.json","modelo_kernel.json","modelo_aptitud.json","beta_re_ic.json","kernel_acumulado.json","gemelos.json","resumen_r2.json","taleb.json","auditoria.json","percentil_justo.json","hd_meta.json",
     "rigor.json","csn_resumen.json","colaboradores_validacion.json","ventaja.json","fuentes_alternativas.json","robustez.json","impacto_aleatorio.json","red3d_meta.json","haces3d_meta.json","veredicto.json","pulso.json"]
def sha(p):
    h=hashlib.sha256()
    with open(p,"rb") as f:
        for b in iter(lambda:f.read(1<<20),b""): h.update(b)
    return h.hexdigest()
def cifras():
    """Cifras clave que el sitio publica (para comparar corridas)."""
    J=lambda n:json.load(open(os.path.join(DAT,n))) if os.path.exists(os.path.join(DAT,n)) else {}
    R=J("rigor.json");C=J("csn_resumen.json").get("mx_todos",{});BR=J("beta_re_ic.json");K=J("modelo_kernel.json");RB=J("robustez.json");KA=J("kernel_acumulado.json");IA=J("impacto_aleatorio.json")
    return {"top1":R.get("concentracion_mx",{}).get("valor",{}).get("top1"),"gini":R.get("concentracion_mx",{}).get("valor",{}).get("gini"),
            "gemelos_R2":R.get("gemelos",{}).get("R2"),"alpha":C.get("alpha"),"xmin":C.get("xmin"),"beta_re":BR.get("beta"),"beta_pooled":K.get("beta_pooled"),
            "kappa_pendiente":(KA.get("paneles") or [{}])[0].get("pendiente"),"beta_nulo":RB.get("nulo_barajado",{}).get("beta_media"),
            "beta_robustez":(RB.get("modelo") or {}).get("aptitud_y_apego",{}).get("beta"),
            "gemelos_p90_p10":R.get("gemelos",{}).get("razon_p90_p10_mediana"),"beta_exceso":RB.get("nulo_barajado",{}).get("exceso_beta"),
            "veredicto_cobertura":(J("veredicto.json").get("calibracion") or {}).get("global",{}).get("cobertura"),
            "veredicto_cobertura_personas":(J("veredicto.json").get("calibracion") or {}).get("personas",{}).get("cobertura"),
            "R2_resumen_delta":((J("resumen_r2.json").get("submuestra_con_resumen") or {}).get("k100",{}).get("cv5") or {}).get("delta_R2"),
            "impacto_se_cumple":IA.get("se_cumple"),"impacto_n":(IA.get("principal") or {}).get("n_personas"),"impacto_KS_p":((IA.get("principal") or {}).get("KS_uniforme") or {}).get("p")}
def exportar():
    os.makedirs(OUT,exist_ok=True)
    F=json.load(open(os.path.join(DAT,"universo.json")));S=json.load(open(os.path.join(DAT,"series.json")))
    with open(os.path.join(OUT,"citas_por_anio.csv"),"w",newline="") as f:
        w=csv.writer(f);w.writerow(["work_openalex","anio_publicacion","anio_cita","citas"])
        for k,v in S["series"].items():
            for y,c in v: w.writerow([F[int(k)]["id"].split("/")[-1],F[int(k)]["publication_year"],y,c])
    KA=json.load(open(os.path.join(DAT,"kernel_acumulado.json")))
    with open(os.path.join(OUT,"kernel_acumulado.csv"),"w",newline="") as f:
        w=csv.writer(f);w.writerow(["panel","k","kappa","n_k","nulo_p2.5","nulo_p97.5"])
        for p in KA["paneles"]:
            for i,k in enumerate(p["k"]): w.writerow([p["panel"],k,p["kappa"][i],p["n_k"][i],p["nulo_lo"][i],p["nulo_hi"][i]])
    RB=json.load(open(os.path.join(DAT,"robustez.json")))
    with open(os.path.join(OUT,"robustez_beta.csv"),"w",newline="") as f:
        w=csv.writer(f);w.writerow(["prueba","beta","IC95_lo","IC95_hi","s","log_verosimilitud","n_obs","n_trabajos"])
        rows=[("completo",RB["modelo"]["aptitud_y_apego"])]+[("ventana "+k,v) for k,v in RB["ventanas"].items()]+[("subcampo "+k,v) for k,v in RB["subcampos"].items()]+[("sin autocitas",RB["sin_autocitas"]["modelo"])]+[("nulo barajado %d"%i,v) for i,v in enumerate(RB["nulo_barajado"]["replicas"])]+[("muestra %s #%d"%(fr,i),v) for fr,L in RB["muestra"].items() for i,v in enumerate(L)]
        for n,v in rows: w.writerow([n,v["beta"],*(v.get("IC95") or ["",""]),v["s"],v["ll"],v["n_obs"],v["n_trabajos"]])
    with open(os.path.join(OUT,"colas_alternativas.csv"),"w",newline="") as f:
        w=csv.writer(f);w.writerow(["conjunto","alpha","xmin","n_cola","alternativa","R","p","gana"])
        for k,x in list(RB["colas"].items())+[("xmin="+str(x["xmin"]),x) for x in RB["xmin_fijos"]]+[("mundo "+k,x) for k,x in RB["mundo_por_anio"].items()]:
            for alt,c in x["comparacion"].items(): w.writerow([k,x["alpha"],x["xmin"],x["n_cola"],alt,c["R"],c["p"],x["gana"][alt]])
    tm=os.path.join(DAT,"tabla_maestra.csv")
    if os.path.exists(tm): import shutil;shutil.copy2(tm,os.path.join(OUT,"trabajos.csv"))
    import numpy,scipy
    man={"fecha":datetime.datetime.now().isoformat(timespec="seconds"),"python":platform.python_version(),"numpy":numpy.__version__,"scipy":scipy.__version__,
         "resultados":{n:sha(os.path.join(DAT,n)) for n in RES if os.path.exists(os.path.join(DAT,n))},
         "derivados":{n:sha(os.path.join(OUT,n)) for n in sorted(os.listdir(OUT)) if n.endswith(".csv")},"cifras":cifras(),"pasos":[p for _,p in PASOS],"nota":__doc__}
    json.dump(man,open(os.path.join(OUT,"MANIFIESTO.json"),"w"),ensure_ascii=False,indent=1)
    return man
# Cifras publicadas (referencia versionada en el repositorio) y tolerancias: lo mismo con los mismos datos y semillas;
# con otra descarga de OpenAlex cambian un poco y la tolerancia dice cuánto es aceptable.
REF=os.path.join(DAT,"referencia","cifras_publicadas.json")
TOL={"top1":0.01,"gini":0.01,"gemelos_R2":0.01,"gemelos_p90_p10":0.3,"alpha":0.05,"xmin":None,"beta_re":0.05,"beta_pooled":0.05,"kappa_pendiente":0.05,
     "beta_nulo":0.05,"beta_robustez":0.05,"beta_exceso":0.05,"veredicto_cobertura":0.02,"veredicto_cobertura_personas":0.02,"R2_resumen_delta":0.01,
     "impacto_se_cumple":0,"impacto_n":None,"impacto_KS_p":None}
def comparar(c):
    if not os.path.exists(REF): return None
    R=json.load(open(REF))["cifras"];out={}
    for k,v in R.items():
        t=TOL.get(k,0.01);x=c.get(k)
        if t is None: out[k]={"publicada":v,"reproducida":x,"ok":True,"nota":"informativa"};continue
        okk=(x==v) if not isinstance(v,(int,float)) or isinstance(v,bool) else (x is not None and abs(x-v)<=t)
        out[k]={"publicada":v,"reproducida":x,"tolerancia":t,"ok":bool(okk)}
    return out
if __name__=="__main__":
    if "--referencia" in ARGS:   # fija las cifras publicadas actuales como referencia (solo al publicar una versión)
        os.makedirs(os.path.dirname(REF),exist_ok=True);json.dump({"fecha":datetime.date.today().isoformat(),"cifras":cifras()},open(REF,"w"),ensure_ascii=False,indent=1);sys.exit(0)
    antes=cifras()
    if "--exportar" not in ARGS:
        for cwd,s in PASOS:
            env=dict(os.environ)
            if s=="layout_fa2.py":
                if "--layout" not in ARGS: env["FA2_REUSAR"]="1"
                cmd=[FA2PY if os.path.exists(FA2PY) else PY,s]
            else: cmd=[PY,s]
            print("→",s,flush=True);r=subprocess.run(cmd,cwd=cwd,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,text=True)
            if r.returncode: sys.exit(f"falló {s}:\n{r.stderr[-2000:]}")
    man=exportar();despues=man["cifras"]
    dif={k:{"antes":antes.get(k),"despues":despues.get(k)} for k in despues if antes.get(k)!=despues.get(k)}
    cmp_=comparar(despues);dentro=cmp_ is None or all(v["ok"] for v in cmp_.values())
    json.dump({"fecha":man["fecha"],"diferencias":dif,"iguales":not dif,"frente_a_publicadas":cmp_,"dentro_de_tolerancia":dentro},open(os.path.join(B,"reproducibilidad.json"),"w"),ensure_ascii=False,indent=1)
    print("cifras iguales a la corrida anterior" if not dif else f"cifras distintas: {dif}")
    print("frente a las publicadas:","todas dentro de tolerancia" if dentro else {k:v for k,v in cmp_.items() if not v["ok"]})
    sys.exit(0 if dentro else 1)
