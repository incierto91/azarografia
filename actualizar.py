#!/usr/bin/env python3
"""Actualización mensual en un solo comando (incluye veredicto, pulso, novedades, capa para IA y borradores; nada se envía ni se publica):  python actualizar.py [--sin-descarga] [--sin-og] [--seco]
1) respaldo  2) descarga (universo completo ~110 llamadas, recuperados, trabajos agregados a mano, citantes nuevos,
metadatos de citantes, n e histogramas del percentil justo)  3) construcción con correcciones.json  4) modelos y métricas
5) sitio + imágenes OG  6) validaciones (si fallan, se restaura el respaldo y el sitio no cambia)  7) novedades y registro de cambios.
OpenAlex no permite from_updated_date/from_created_date sin plan Member+, por eso se vuelve a bajar el universo (barato) y los
citantes se actualizan por año de publicación. Ver MANTENIMIENTO.md."""
import json,os,sys,shutil,subprocess,datetime,glob,time
B=os.path.dirname(os.path.abspath(__file__));DAT=os.path.join(B,"datos");DES=os.path.join(B,"descarga");AN=os.path.join(B,"analisis");SIT=os.path.join(B,"sitio")
ARGS=set(sys.argv[1:]);HOY=datetime.date.today().isoformat();CFG=json.load(open(os.path.join(B,"config.json")))
LOG=open(os.path.join(B,"actualizacion.log"),"a")
def log(*a):
    s=time.strftime("%H:%M:%S ")+" ".join(str(x) for x in a);print(s,flush=True);LOG.write(s+"\n");LOG.flush()
def run(cwd,*cmd,env=None):
    log("→"," ".join(cmd));e=dict(os.environ,**(env or {}))
    r=subprocess.run(cmd,cwd=cwd,env=e,stdout=LOG,stderr=subprocess.STDOUT)
    if r.returncode!=0: raise SystemExit(f"falló: {' '.join(cmd)} (ver actualizacion.log)")
def J(p,d=None): return json.load(open(p)) if os.path.exists(p) else d
EST=os.path.join(B,"estado_actualizacion.json");est=J(EST,{"fecha":"2026-12-05","n_trabajos":None,"n_citas":None})
# ---------- 0. estado previo ----------
U0=J(os.path.join(DAT,"universo.json"),[]);prev={w["id"]:w["_citas_max"] for w in U0}
n0=len(U0);c0=sum(prev.values())
D0=J(os.path.join(DAT,"sitio_datos.json"),{});
pers0={}
if D0:
    import collections
    aw=collections.defaultdict(set)
    for n,nd in enumerate(D0["nodes"]):
        for a in nd[6]: aw[a].add(n)
    for p in D0["P"]: pers0[D0["auth"][p[1][0]][0]]=(p[0],sum(D0["nodes"][n][4] for a in p[1] for n in aw[a]))
# ---------- 1. respaldo ----------
RES=os.path.join(B,"respaldos",HOY);os.makedirs(RES,exist_ok=True)
for f in glob.glob(os.path.join(DAT,"*.json"))+glob.glob(os.path.join(DAT,"*.npz"))+glob.glob(os.path.join(DES,"u","*.json")): shutil.copy2(f,os.path.join(RES,os.path.relpath(f,B).replace("/","__")))
log("respaldo en",RES)
def restaurar():
    for f in os.listdir(RES):
        shutil.copy2(os.path.join(RES,f),os.path.join(B,f.replace("__","/")))
    log("RESTAURADO el respaldo; el sitio publicado no cambió")
try:
    # ---------- 2. descarga ----------
    if "--sin-descarga" not in ARGS:
        for f in glob.glob(os.path.join(DES,"u","mx_*.json")): os.remove(f)
        run(DES,"python3","universo.py");run(DES,"python3","recuperar.py")
        add=[x["work"].split("/")[-1] for x in (J(os.path.join(B,"correcciones.json"),{}) or {}).get("agregar_trabajos",[])]
        if add:
            sys.path.insert(0,DES);from comun import get
            SEL="id,doi,title,publication_year,publication_date,type,language,is_paratext,is_retracted,cited_by_count,counts_by_year,referenced_works,authorships,primary_location,locations_count,primary_topic,topics,citation_normalized_percentile,fwci,ids"
            R=[]
            for k in range(0,len(add),50): R+=get({"filter":"openalex:"+"|".join(add[k:k+50]),"per-page":50,"select":SEL})["results"]
            json.dump(R,open(os.path.join(DES,"u","mx_manual.json"),"w"));log("agregados a mano:",len(R))
        run(DES,"python3","construir.py")
        run(DES,"python3","citantes_incremental.py",str(int(est["fecha"][:4])))
        run(DES,"python3","citantes_meta.py",env={"PISO":"100"})
        run(DES,"python3","citantes_fechas.py")   # fecha de publicación de los citantes recientes (pulso del mes y avisos)
        if os.path.exists(os.path.join(DES,"percentil_justo_n.json")): os.remove(os.path.join(DES,"percentil_justo_n.json"))
        run(DES,"python3","percentil_justo_n.py")
        H=J(os.path.join(DES,"percentil_justo_hist.json"),{"g":{},"tail":{}});yr=int(HOY[:4]);meses=CFG.get("hist_completo_cada_meses",6)
        completo=(datetime.date.today().month%meses==0)
        H["g"]={k:v for k,v in H["g"].items() if not completo and int(k.split("publication_year:")[1])<yr-5};H["tail"]={}
        json.dump(H,open(os.path.join(DES,"percentil_justo_hist.json"),"w"))
        run(DES,"python3","percentil_justo_hist.py",env={"PISO":"50"})
        run(DES,"python3","percentiles.py")
    # ---------- 3–4. modelos y métricas ----------
    run(DES,"python3","series.py")
    for s in ["modelo.py","modelo2.py","kernel_acumulado.py","gemelos.py","build_datos.py","personas.py"]: run(AN,"python3",s)
    # disposición ForceAtlas2 con arranque tibio desde la del mes anterior (necesita el entorno con fa2_modified)
    lf=os.path.join(DAT,"layout_fa2.json")
    if os.path.exists(lf): shutil.copy(lf,os.path.join(DAT,"layout_fa2_prev.json"))
    run(AN,os.path.join(B,"entorno","bin","python"),"layout_fa2.py")
    run(AN,"python3","layout_3d.py")
    run(AN,"python3","haces_3d.py")   # todas las citas con agrupamiento FDEB 3D (datos/haces3d.bin)   # red 3D: z por tema con arranque tibio (datos/layout_3d.json)
    for s in ["percentil_justo.py","dato_positivo.py","citan.py","rigor.py","csn_mx.py","colaboradores.py","ventaja.py","fuentes_alt.py","robustez.py","impacto_aleatorio.py",
              "veredicto.py",   # intervalo del 80 % por trabajo y por persona, calibrado fuera de muestra (datos/veredicto*.json)
              "mensual.py"]:    # pulso del mes, novedades para «Lo nuevo de lo que sigues», colaboradores nuevos, avisos del mes
        run(AN,"python3",s)
    # ---------- 7a. novedades (antes de armar para que salgan en el sitio) ----------
    U1=json.load(open(os.path.join(DAT,"universo.json")));n1=len(U1);c1=sum(w["_citas_max"] for w in U1)
    nuevos=[w for w in U1 if w["id"] not in prev];nuevos.sort(key=lambda w:-(w.get("publication_date") or ""))
    D1=json.load(open(os.path.join(DAT,"sitio_datos.json")))
    import collections
    aw=collections.defaultdict(set)
    for n,nd in enumerate(D1["nodes"]):
        for a in nd[6]: aw[a].add(n)
    gan=[]
    for p in D1["P"]:
        pid=D1["auth"][p[1][0]][0];t=sum(D1["nodes"][n][4] for a in p[1] for n in aw[a])
        if pid in pers0: gan.append((p[0],t-pers0[pid][1]))
    gan.sort(key=lambda x:-x[1])
    meta={"version":CFG.get("version","1.0"),"fecha":HOY,"novedades":{"previa":est["fecha"],"nuevos":n1-n0,"citas":c1-c0,
          "recientes":[[w["title"][:140] if w.get("title") else "",str(w["publication_year"])] for w in nuevos[:10]],"suben":[[a,b] for a,b in gan[:10] if b>0]}}
    json.dump(meta,open(os.path.join(DAT,"meta.json"),"w"),ensure_ascii=False,indent=1)
    # ---------- 7b. registro de cambios ----------
    cj=os.path.join(B,"cambios.json");C=J(cj,[])
    C.insert(0,{"version":meta["version"],"fecha":HOY,"cambios":f"Actualización de datos: +{n1-n0:,} trabajos y +{c1-c0:,} citas respecto al {est['fecha']}."})
    json.dump(C,open(cj,"w"),ensure_ascii=False,indent=1)
    run(AN,"python3","changelog.py")   # anota las actualizaciones de datos en «Sin publicar» de CHANGELOG.md (a mano; ver MANTENIMIENTO)
    # ---------- 5. sitio ----------
    CAND=os.path.join(B,"sitio_candidato");shutil.rmtree(CAND,ignore_errors=True)
    run(AN,"python3","armar_sitio.py",env={"SITIO_OUT":CAND})
    if "--sin-og" not in ARGS: run(AN,"python3","og.py",CAND)
    if "--sin-og" not in ARGS: run(AN,"python3","og_portada.py",CAND)   # og:image de la portada: render 3D nativo (oro y turquesa)
    else:
        for x in ("og","a"):
            if os.path.isdir(os.path.join(SIT,x)): shutil.copytree(os.path.join(SIT,x),os.path.join(CAND,x),dirs_exist_ok=True)
    # ---------- 5b. imágenes para compartir (ego-red 3D) → carpeta og_r2/, fuera de Pages. Subirlas a R2 es aparte y con aprobación:
    #     python3 analisis/subir_r2.py og_r2 --subir  (ver MANTENIMIENTO.md §14)
    if "--og3d" in ARGS and (json.load(open(os.path.join(B,"config.json"))).get("imagenes_compartir") or {}).get("base"):
        import subprocess as _sp
        srv=_sp.Popen([sys.executable,"-m","http.server","8788","--bind","127.0.0.1"],cwd=CAND,stdout=_sp.DEVNULL,stderr=_sp.DEVNULL)
        try: run(AN,"python3","og3d.py",os.path.join(B,"og_r2"),"--todos","-j","6",env={"OG3D_URL":"http://127.0.0.1:8788/"})
        finally: srv.terminate()
        run(AN,"python3","subir_r2.py",os.path.join(B,"og_r2"))   # solo simulación: cuenta lo pendiente
    # ---------- 5c. capa para agentes de IA y páginas sin JS: llms.txt, JSON-LD, sitemaps, CSV, /pulso, fichas por Functions ----------
    run(AN,"python3","estaticos.py",CAND)
    import subprocess as _sp2
    srv=_sp2.Popen([sys.executable,"-m","http.server","8789","--bind","127.0.0.1"],cwd=CAND,stdout=_sp2.DEVNULL,stderr=_sp2.DEVNULL)
    try: run(AN,"python3","prerender.py",CAND,"http://127.0.0.1:8789/")   # /metodos completo sin JS y metodos.md
    finally: srv.terminate()
    # ---------- 5d. borradores (nada se envía ni se publica): correos de prueba, hilo del pulso, resumen del buzón ----------
    run(AN,"python3","correos.py")        # MODO PRUEBA: solo escribe correos_prueba/*.html
    run(AN,"python3","hilo_pulso.py")     # borradores/hilo_pulso_AAAA-MM.md + .png (publicar solo con aprobación)
    run(AN,"python3","resumir_buzon.py")  # borradores/buzon_AAAA-MM-DD.md
    # ---------- 6. validaciones (sobre el candidato) ----------
    run(B,"python3","analisis/validar.py",CAND,str(n0),str(c0))
    if os.path.isdir(SIT): shutil.move(SIT,os.path.join(RES,"sitio_anterior"))
    shutil.move(CAND,SIT)
    json.dump({"fecha":HOY,"n_trabajos":n1,"n_citas":c1},open(EST,"w"),indent=1)
    log(f"LISTO: +{n1-n0} trabajos, +{c1-c0} citas. Revisa sitio/ y publícalo (ver MANTENIMIENTO.md).")
except SystemExit as e:
    log("ERROR:",e);restaurar();sys.exit(1)
