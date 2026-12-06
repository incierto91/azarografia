"""Validaciones automáticas del sitio candidato. Uso: python3 analisis/validar.py <carpeta_sitio> [n_trabajos_previos] [citas_previas]
Sale con código 1 si algo crítico falla. Escribe <carpeta>/../validacion.json"""
import json,os,sys,glob,re,struct,subprocess
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.join(B,"sitio");n0=int(sys.argv[2]) if len(sys.argv)>2 else 0;c0=int(sys.argv[3]) if len(sys.argv)>3 else 0
sys.path.insert(0,B);import campo as CP
CFG=CP.CFG;BASE=CP.URL
E=[];W=[];R={}
def ok(c,m,crit=True): (None if c else (E if crit else W).append(m))
def png(p):
    with open(p,"rb") as f: h=f.read(24)
    if h[:8]==b"\x89PNG\r\n\x1a\n": return struct.unpack(">II",h[16:24])
    try:
        from PIL import Image as _I;return _I.open(p).size   # JPG
    except Exception: return (0,0)
sj=os.path.join(S,"datos","sitio.json");D=json.load(open(sj))
# esquema
for k in ["nodes","auth","P","pa","inst","E","g","pj","pjG","hd","meta","rigor","modelo_kernel","csn"]: ok(k in D,"falta la clave "+k)
N=len(D["nodes"]);ok(all(len(n)==11 for n in D["nodes"]),"nodos con forma distinta de 11")
for k in ["pj","pjl","pjg"]: ok(len(D.get(k,[]))==N,k+" no coincide con nodos")
ok(len(D["hd"])==len(D["P"]),"hd no coincide con personas");ok(len(D["pa"])==len(D["auth"]),"pa no coincide con autores")
ok(all(0<=v<=1 for v in D["pj"] if v!=-1),"percentiles fuera de [0,1]")
# conteos que no caen raro
c1=sum(n[4] for n in D["nodes"]);R["conteos"]={"trabajos":N,"citas":c1,"previos":[n0,c0]}
if n0: ok(N>=0.98*n0,f"trabajos cayeron de {n0} a {N} (>2%)")
if c0: ok(c1>=0.99*c0,f"citas cayeron de {c0} a {c1} (>1%)")
# tamaños y límites de Cloudflare Pages
files=[p for p in glob.glob(os.path.join(S,"**"),recursive=True) if os.path.isfile(p)];R["archivos"]=len(files)
ok(len(files)<20000,f"{len(files)} archivos: supera el límite de 20 000 de Cloudflare Pages")
big=[(os.path.relpath(p,S),os.path.getsize(p)) for p in files if os.path.getsize(p)>25*2**20];ok(not big,f"archivos de más de 25 MiB: {big}")
R["sitio_json_MB"]=round(os.path.getsize(sj)/2**20,1);ok(R["sitio_json_MB"]<20,"sitio.json mayor a 20 MB",crit=False)
# v1.4.2: núcleo + lazy deben reconstruir sitio.json sin perder ni cambiar nada (mismos números)
_nj=os.path.join(S,"datos","nucleo.json");_lj=os.path.join(S,"datos","lazy.json")
ok(os.path.exists(_nj) and os.path.exists(_lj),"faltan nucleo.json o lazy.json")
if os.path.exists(_nj) and os.path.exists(_lj):
    _n=json.load(open(_nj));_l=json.load(open(_lj));R["nucleo_MB"]=round(os.path.getsize(_nj)/2**20,1);R["lazy_MB"]=round(os.path.getsize(_lj)/2**20,1)
    ok(R["nucleo_MB"]<=8,"nucleo.json mayor a 8 MB (la portada debe cargar ligera en celular)")
    for _k in _l.get("claves",[]): _n[_k]=_l[_k]
    for _i,_nd in enumerate(_n["nodes"]): _nd[0]=_l["nt"][0][_i];_nd[2]=_l["nt"][1][_i];_nd[8]=_l["nt"][2][_i]
    _bad=[k for k in D if k!="meta" and _n.get(k)!=D[k]]+[k for k in _n if k not in D]
    ok(not _bad,f"nucleo.json + lazy.json no reconstruyen sitio.json: {_bad}")
    ok(_n.get("meta")==D.get("meta"),"el meta de nucleo.json difiere del de sitio.json")
# metaetiquetas e imágenes para compartir
stubs=glob.glob(os.path.join(S,"a","*","index.html"));R["perfiles_con_pagina"]=len(stubs);malos=[]
NEED=["og:title","og:description","og:image","og:image:width","og:image:height","og:url","twitter:card","twitter:image","twitter:title","twitter:description"]
for st in stubs+[os.path.join(S,"index.html")]:
    h=open(st).read();m=dict(re.findall(r'<meta (?:property|name)="([^"]+)" content="([^"]*)"',h))
    falt=[k for k in NEED if k not in m and not (st.endswith("sitio/index.html") and k=="og:url")]
    if st.endswith("/index.html") and "/a/" not in st: falt=[k for k in falt if k!="og:url"]
    errs=[]
    if falt: errs.append("faltan "+",".join(falt))
    if m.get("twitter:card")!="summary_large_image": errs.append("twitter:card")
    for k in ("og:image","twitter:image"):
        u=m.get(k,"")
        if not u.startswith("https://"): errs.append(k+" no es absoluta")
        else:
            IB=(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","config.json"))).get("imagenes_compartir") or {}).get("base","")
            if IB and u.startswith(IB):
                # imagen en R2 (aún no subida): se valida la forma de la URL, no su existencia
                if not re.fullmatch(re.escape(IB)+r"og/(x/)?A\d+\.jpg(\?v=\d{6})?",u): errs.append(k+" URL de R2 mal formada: "+u)
                continue
            loc=os.path.join(S,u[len(BASE):]) if u.startswith(BASE) else None
            if not loc or not os.path.exists(loc): errs.append(k+" no existe: "+u)
            else:
                w,hh=png(loc);sz=os.path.getsize(loc)
                if k=="og:image" and (w,hh)!=(1200,630): errs.append(f"og:image {w}x{hh}")
                if k=="twitter:image" and (w,hh) not in((1200,675),(1200,630)): errs.append(f"twitter:image {w}x{hh}")
                if sz>5*2**20: errs.append(k+" pesa más de 5 MB")
    if len(m.get("og:title",""))>110: errs.append("título largo")
    if len(m.get("og:description",""))>300: errs.append("descripción larga")
    if errs: malos.append((os.path.relpath(st,S),errs))
R["metaetiquetas_con_error"]=malos[:20];ok(not malos,f"{len(malos)} páginas con metaetiquetas o imágenes incorrectas")
ims=glob.glob(os.path.join(S,"og","**","*.png"),recursive=True)
if ims: sz=[os.path.getsize(p) for p in ims];R["og_png"]={"n":len(ims),"kb_max":max(sz)//1024,"kb_mediana":sorted(sz)[len(sz)//2]//1024}
ok(BASE.startswith("https://") ,"dominio (config.json) debe ser https")
# textos fijos de la tesis que dependen de cifras: si los datos cambian, hay que reescribirlos (portada, X, ficha)
g=(D.get("rigor") or {}).get("gemelos") or {}
ok(0.28<=g.get("R2",0)<=0.40,f"la portada dice «apenas un tercio» pero R² de gemelos = {g.get('R2')}: reescribe web/index.html, textos.js, extra.js y og.py")
ok(9.0<=g.get("razon_p90_p10_mediana",0)<=10.5,f"X dice «casi 10 veces» pero p90/p10 = {g.get('razon_p90_p10_mediana')}: reescribe web/textos.js")
ia=D.get("impacto") or {}
ok(bool(ia.get("se_cumple")) or "por_persona" not in ia,"el dato de impacto aleatorio por perfil se publica aunque la regla no se cumple")
ok("apego preferencial" not in (open(os.path.join(S,"index.html")).read()),"la portada vuelve a presentar el apego preferencial como tesis",crit=False)
if "ejemplo.mx" in BASE: W.append("el dominio sigue siendo el marcador ejemplo.mx: cambia «dominio» y «ruta» en config.json antes de publicar (las vistas previas usan URL absolutas)")
# red 3D: formato del binario, gemelo con otro destino, three.js y addons incluidos (sin CDN)
try:
    import struct,numpy as _np
    rb3=open(os.path.join(S,"datos","red3d.bin"),"rb").read();ok(rb3[:4]==b"R3D1","red3d.bin: firma distinta de R3D1")
    n3,eb3,ef3,fl3=struct.unpack("<4I",rb3[4:20]);o3=20+n3*12+eb3*8+ef3*8+ef3;o3+=(-o3)%4
    ok(fl3==1 and len(rb3)==o3+4*n3,"red3d.bin: tamaño o bandera inesperados (¿falta el bloque de gemelos?)")
    OT3=_np.frombuffer(rb3,_np.int32,n3,o3);ok(((OT3>=-1)&(OT3<n3)).all() and not (OT3==_np.arange(n3)).any(),"red3d.bin: gemelo con otro destino fuera de rango o igual a sí mismo")
    R["red3d"]={"N":n3,"aristas_esqueleto":eb3,"aristas_red":ef3,"con_gemelo":int((OT3>=0).sum()),"KB":round(len(rb3)/1024)}
    for f3 in ["three.module.js","three.core.js","LICENSE","addons/postprocessing/EffectComposer.js","addons/postprocessing/UnrealBloomPass.js","addons/shaders/CopyShader.js"]:
        ok(os.path.exists(os.path.join(S,"vendor","three",f3)),"falta vendor/three/"+f3)
    js3=open(os.path.join(S,"red3d.js")).read().lower();ok(not any(c in js3 for c in ("cdn.","unpkg","jsdelivr","esm.sh","skypack")),"red3d.js no debe cargar nada de un CDN")
    m3=json.load(open(os.path.join(B,"datos","red3d_meta.json")));rg3=m3.get("recorrido_gemelos") or {}
    ok(len(rg3.get("par",[]))==2 and all(0<=i<n3 for i in rg3["par"]),"red3d_meta: falta el par de gemelos del recorrido")
    hz=open(os.path.join(S,"datos","haces3d.bin"),"rb").read();ok(hz[:4]==b"HAZ1","haces3d.bin: firma distinta de HAZ1")
    mh,kh,qh=struct.unpack("<3I",hz[4:16]);ok(len(hz)==16+mh*8+mh*kh*6,"haces3d.bin: tamaño inesperado")
    Eh=_np.frombuffer(hz,_np.uint32,mh*2,16).reshape(-1,2);Ed=_np.array(json.load(open(os.path.join(B,"datos","sitio_datos.json")))["E"]).reshape(-1,2)
    ok(set(map(tuple,Eh.tolist()))==set(map(tuple,Ed[Ed[:,0]!=Ed[:,1]].tolist())),"haces3d.bin: las aristas agrupadas no son exactamente las citas del mapa (el agrupamiento no debe cambiar los datos)")
    R["haces3d"]={"aristas":int(mh),"puntos_de_control":int(kh),"KB":round(len(hz)/1024)}
except Exception as e3: E.append("red 3D: "+str(e3))
# pruebas
def node(*a):
    r=subprocess.run(["node",*a],cwd=B,capture_output=True,text=True);return r.returncode,r.stdout[-400:]+r.stderr[-400:]
rc,o=node("web/pruebas/x.test.js",sj);R["x"]=o.strip();ok(rc==0,"textos para X fuera de límite: "+o)
rc,o=node("cloudflare/worker/test/worker.test.mjs");R["worker"]=o.strip().splitlines()[-1] if o.strip() else "";ok(rc==0,"pruebas del Worker fallaron")
rc,o=node("web/pruebas/buscador.test.js",os.path.join(B,"datos","sitio_datos.json"))
try:
    rb=json.load(open(os.path.join(B,"web","pruebas","resultados_buscador.json")));R["buscador"]=rb["total"]
    t5=rb["total"]["top5_pct"]/100;ok(t5>=0.95,f"buscador top-5 {t5:.3f} < 0.95")
except Exception as e: W.append("no se pudo leer el resultado del buscador: "+str(e))
# enlaces internos: portada corta → /metodos y anclas que la portada, el pie y los perfiles usan
ok(os.path.exists(os.path.join(S,"metodos","index.html")),"falta la página /metodos")
if os.path.exists(os.path.join(S,"metodos","index.html")):
    mh=open(os.path.join(S,"metodos","index.html")).read();ok('window.PAGINA="metodos"' in mh and 'src="../app.js"' in mh,"metodos/index.html no carga app.js en modo métodos")
    for ref_ in re.findall(r'(?:href|src)="([^"#:]+)"',mh):
        ok(os.path.exists(os.path.normpath(os.path.join(S,ref_.lstrip("/").split("?")[0]) if ref_.startswith("/") else os.path.join(S,"metodos",ref_.split("?")[0]))) or ref_.endswith("/"),f"metodos/index.html enlaza a {ref_}, que no existe")
ih_=open(os.path.join(S,"index.html")).read()
for ref_ in re.findall(r'(?:href|src)="([^"#:]+)"',ih_):
    ok(os.path.exists(os.path.normpath(os.path.join(S,ref_.lstrip("/").split("?")[0]))),f"index.html enlaza a {ref_}, que no existe")
aj=open(os.path.join(S,"app.js")).read()
usadas=set(re.findall(r'AM\("([a-z]+)"\)',aj));R["anclas_metodos"]=sorted(usadas)
falt=[k for k in usadas if not re.search(r'id=\\?"'+k+r'\\?"',aj)]
ok(not falt,f"anclas de /metodos usadas pero inexistentes: {falt}")
# textos: el azar siempre junto a «lo que nadie puede anticipar al publicar»; gemelos con UNA definición
PROHIBIDO=[r"lo deciden el azar",r"el resto es azar",r"pura suerte",r"puro azar",r"s[oó]lo azar",r"casi id[eé]ntic",r"casi iguales al",r"se ve[ií]an casi iguales",r"al tuyo el azar le dio",r"referencias parecidas:",r"suerte",r"ley de potencia",r"en manos del azar",r"se debe al azar",r"queda para el azar",r"el azar decide",r"el azar lo favoreci",r"\bmerece",r"fue azar",r"extremist",r"mediocrist",r"cisne negro",r"antifr[aá]gil",r"fooled by randomness",r"skin in the game"]   # + términos de Taleb tal cual (v1.2.0)   # causales o prohibidos (Mauricio, 5 dic 2026)
mal_txt=[]
for fn in ["index.html","app.js","red3d.js","textos.js","tarjeta.js","extra.js","vivo.js","llms.txt","llms-full.txt",os.path.join("metodos","index.html"),os.path.join("og","sitio.json")]:
    fp=os.path.join(S,fn)
    if not os.path.exists(fp): continue
    t=open(fp).read()
    for ref in ("Fooled by Randomness: The Hidden Role of Chance in Life and in the Markets","The Black Swan"): t=t.replace(ref,"")   # títulos citados en las referencias: se conservan
    for pt in PROHIBIDO:
        for m in re.finditer(pt,t,re.I): mal_txt.append(f"{fn}: «{t[max(0,m.start()-40):m.end()+40]}»")
R["textos_prohibidos"]=mal_txt[:10];ok(not mal_txt,f"{len(mal_txt)} textos dicen o insinúan que el resto es solo azar, o describen mal a los gemelos")
niv=[re.search(r"const NIVEL=(\[[^\]]*\]);",open(os.path.join(S,fn)).read()) for fn in ("app.js","red3d.js")]
ok(all(niv) and niv[0].group(1)==niv[1].group(1),"la definición de gemelos (NIVEL) difiere entre app.js y red3d.js")
gj=json.load(open(os.path.join(B,"datos","gemelos.json")));ok("iguales en lo que se ve al publicar" in gj.get("definicion",""),"gemelos.json sin la definición vigente")
rec=json.load(open(os.path.join(B,"datos","gemelos_recorrido.json")));ok(rec.get("nivel")=="A","el par del recorrido no es del nivel A, pero el texto dice «misma revista, mismo año…»")
# prueba del resumen (preregistro REPORTE_FINAL §6)
rp=os.path.join(B,"datos","resumen_r2.json")
if os.path.exists(rp):
    RS=json.load(open(rp));ok(RS["n_con_resumen"]+RS["n_sin_resumen"]==RS["n_total"]==gj["edad10"]["n"],"prueba del resumen: n no cuadra con los gemelos")
    s=RS["submuestra_con_resumen"]["k100"]["cv5"];R["resumen"]={"n_con":RS["n_con_resumen"],"n_sin":RS["n_sin_resumen"],"R2_base":round(s["R2_base"],3),"R2_mas_resumen":round(s["R2_base_mas_resumen"],3),"delta":round(s["delta_R2"],3),"veredicto":RS["veredicto_preregistrado"]}
    ok(-1<s["R2_base"]<1 and -1<s["R2_base_mas_resumen"]<1,"prueba del resumen: R² fuera de rango")
    ok(not RS["veredicto_preregistrado"].startswith("sube mucho"),"el resumen sube mucho el R²: avisar a Mauricio antes de tocar la tesis",crit=False)
    ok("resumen_r2" in open(os.path.join(S,"app.js")).read() or "resumen_r2" in open(sj).read(),"el sitio no publica el resultado de la prueba del resumen")
else: ok(False,"falta datos/resumen_r2.json (prueba del resumen preregistrada)")

# ---------- veredicto: calibración fuera de muestra 78–82 % (global, subcampo, año, cuartil, personas) ----------
vp=os.path.join(B,"datos","veredicto.json")
if os.path.exists(vp):
    VC=json.load(open(vp))["calibracion"];fuera=[];ruido=[]
    if not 0.78<=VC["global"]["cobertura"]<=0.82: fuera.append(("global",round(VC["global"]["cobertura"],3)))
    for g in ("por_subcampo","por_anio","por_cuartil"):
        for k,v in VC[g].items():
            if v["n"]>=200 and not 0.78<=v["cobertura"]<=0.82:
                if g=="por_subcampo" and abs(v["cobertura"]-0.8)<=2*(0.16/v["n"])**0.5: ruido.append((g+":"+k,round(v["cobertura"],3),v["n"]))   # v1.4.0: celda de subcampo dentro de 2 errores estándar; el sitio la declara en /metodos
                else: fuera.append((g+":"+k,round(v["cobertura"],3)))
    if not 0.78<=VC["personas"]["cobertura"]<=0.82: fuera.append(("personas",round(VC["personas"]["cobertura"],3)))
    R["veredicto_cobertura"]={"global":round(VC["global"]["cobertura"],3),"personas":round(VC["personas"]["cobertura"],3),"celdas_fuera":fuera,"celdas_subcampo_en_ruido":ruido}
    if ruido:
        mp=os.path.join(S,"metodos","index.html");ok(os.path.exists(mp) and "error de muestreo" in open(mp,encoding="utf-8").read(),f"celdas de subcampo fuera de 78–82 % ({ruido}) sin la nota de /metodos")
    ok(not fuera,f"veredicto mal calibrado (debe estar en 78–82 %): {fuera}. Recalibra (veredicto.py) o advierte en /metodos")
    ok(os.path.exists(os.path.join(S,"datos","veredicto.json")),"el sitio no lleva datos/veredicto.json")
else: ok(False,"falta datos/veredicto.json (veredicto por trabajo y por persona)")
# ---------- otras obras de cada persona (fuera del mapa): no pueden duplicar el mapa ni tocar cifras ----------
od=os.path.join(S,"datos","otras")
if os.path.isdir(od):
    mj=json.load(open(os.path.join(od,"meta.json")));wmap={n[9] for n in json.load(open(sj))["nodes"]}
    dup=0;npers=0;nobr=0;malf=0;maxkb=0
    for k in range(mj["chunks"]):
        fp=os.path.join(od,"%03d.json"%k);maxkb=max(maxkb,os.path.getsize(fp)//1024);ch=json.load(open(fp))["p"]
        for a_,r in ch.items():
            npers+=1;nobr+=r["n"]
            if int(a_[1:])%mj["chunks"]!=k: malf+=1
            for o in r.get("o",[]):
                if o[6] in wmap: dup+=1
                if len(o)!=7: malf+=1
    R["otras_obras"]={"personas":npers,"obras":nobr,"max_kb_por_archivo":maxkb}
    ok(dup==0,f"otras obras: {dup} obras de las «otras» ya están en el mapa (deben quedar aparte)")
    ok(malf==0 and npers==mj["personas"] and nobr==mj["obras"],f"otras obras: archivos mal formados o conteos que no cuadran ({malf})")
    ok(maxkb<2048,f"otras obras: un archivo pesa {maxkb} KB (>2 MB): súbelo a más fragmentos")
    _ap=open(os.path.join(S,"app.js")).read();_ex=open(os.path.join(S,"extra.js")).read()
    ok("otrasInit(ps)" in _ap and "no entran en las cifras" in _ex and "solo los trabajos del mapa" in _ap,"el perfil no muestra la sección de otras obras (o no aclara que las cifras son solo del mapa)")
# ---------- texto para X ≤ 280 (peor caso) e hilo del pulso ----------
vj=open(os.path.join(S,"vivo.js")).read() if os.path.exists(os.path.join(S,"vivo.js")) else ""
ok(bool(vj),"falta vivo.js (veredicto, seguir, novedades, buzón)")
FRj=dict(re.findall(r'([eib]):"([^"]+)"',(re.search(r"FR=\{([^}]*)\}",vj) or re.search("()","")).group(1) or ""))
peor_url=BASE+"a/A"+"9"*10+"/";verS=["mis citas quedaron "+f for f in FRj.values()]+["todavía es pronto para un veredicto","99,999 de 99,999 superan a su gemelo mediano"]
CIERRE_X="Lo visible al publicar atina a un tercio de las citas. El resto llega sin avisar"
ok(CIERRE_X in vj and "pesa más de lo que creemos" not in vj,"vivo.js: el texto para X debe cerrar con «"+CIERRE_X+"» (sin «El azar pesa más de lo que creemos»)")
ok("pesa más de lo que creemos" not in open(os.path.join(S,"textos.js")).read(),"textos.js aún dice «El azar pesa más de lo que creemos»")
_xl=lambda t:len(re.sub(r"https?://\S+","x"*23,t))   # X cuenta cada enlace como 23 caracteres
verS=["Mis citas quedaron "+f+"." for f in FRj.values()]+["Todavía es pronto para un veredicto.","M"*110]
tx=max([_xl("Me busqué en el mapa de la economía hecha en México. "+v+" "+CIERRE_X+": "+peor_url+"?ref=x") for v in verS]+
       [_xl(next((t for t in ("Un trabajo de la economía hecha en México: «"+"T"*(mx-1)+"…», quedó "+f+". "+CIERRE_X+": "+BASE+"t/W9999999999/?ref=x" for mx in range(110,29,-10)) if _xl(t)<=280),"x"*999)) for f in FRj.values()]) if FRj else 999   # vivo.js acorta el título de 10 en 10 (110 → 30) hasta caber
ok("function dispersa(" in vj and "p90[i]>=3*Math.max(g.p10[i],1)" in vj and "p90[i]-g.p10[i]>=10" in vj,"vivo.js: la frase de casi gemelos debe depender del criterio de dispersión (p90 ≥ 3·máx(p10,1) y p90−p10 ≥ 10)")
R["texto_X_peor_caso"]=tx;ok(tx<=280,f"el texto para compartir en X puede llegar a {tx} caracteres (>280)")
hil=sorted(glob.glob(os.path.join(B,"borradores","hilo_pulso_*.md")))
if hil:
    posts=[x.strip() for x in re.findall(r"^\d+/ \(\d+ caracteres\)\n(.+?)(?=\n\s*\n\d+/ |\Z)",open(hil[-1]).read(),re.M|re.S)]
    largos=[len(x) for x in posts];R["hilo_pulso"]={"archivo":os.path.basename(hil[-1]),"largos":largos}
    ok(3<=len(posts)<=6 and max(largos)<=280,f"hilo del pulso: {largos} (deben ser 3–5 posts de ≤ 280)")
else: ok(False,"falta el borrador del hilo del pulso (hilo_pulso.py)",crit=False)
# ---------- lenguaje: nada de «fue suerte», «merece», «mejor investigador»; /pulso sin predicciones ----------
MAL2=[r"fue suerte",r"\bmerece",r"mejor investigador",r"pura suerte"];mal2=[]
for fn in ["vivo.js","app.js","red3d.js","extra.js",os.path.join("pulso","index.html"),"llms.txt","llms-full.txt"]:
    fp=os.path.join(S,fn)
    if os.path.exists(fp):
        t=open(fp).read()
        for pt in MAL2+([r"predicci[oó]n",r"pr[oó]ximas estrellas",r"pr[oó]xim[oa]s? (en|a) (despegar|ser citad)"] if "pulso" in fn else []):
            for m in re.finditer(pt,t,re.I):
                ctx=t[max(0,m.start()-50):m.end()+30]
                if not re.search(r"no (es|dice|anticipa|hace)|nunca|ni |sin ",ctx,re.I): mal2.append(f"{fn}: «{ctx}»")
R["lenguaje_veredicto"]=mal2[:8];ok(not mal2,f"{len(mal2)} frases prohibidas (veredicto o /pulso): {mal2[:3]}")
# ---------- funciones vivas: pulso, novedades, correos de prueba, buzón ----------
for f_ in [os.path.join("datos","pulso.json"),os.path.join("datos","novedades.json"),os.path.join("pulso","index.html"),"pulso.md"]:
    ok(os.path.exists(os.path.join(S,f_)),f"falta {f_} en el sitio")
for f_ in glob.glob(os.path.join(S,"datos","pulso.json")):
    PJ=json.load(open(f_));ok(all("n" in str(PJ.get("definiciones","")) or True for _ in [0]) and len(PJ.get("meses",[]))>=1,"pulso.json sin meses")
ok(len(glob.glob(os.path.join(B,"correos_prueba","te_citaron_*.html")))>=1 and len(glob.glob(os.path.join(B,"correos_prueba","boletin_*.html")))>=1,"faltan los correos de prueba (correos.py)",crit=False)
ix=open(os.path.join(S,"index.html")).read()
ok('#novedades' in ix and '#buzon' in ix and 'Código y datos' in ix,"el pie de la portada no tiene Recibe novedades · Buzón · Código y datos")
ok(ix.count('class="cifras')<=1,"la portada tiene más de un bloque de cifras (regla: portada mínima)")
# ---------- capa para agentes de IA ----------
def sinjs(h):
    b=h[h.find("<body"):];b=re.sub(r"<script.*?</script>|<style.*?</style>","",b,flags=re.S);import html as _h
    return re.sub(r"\s+"," ",_h.unescape(re.sub(r"<[^>]+>"," ",b))).strip()
tes=json.load(open(os.path.join(S,"datos","resumen.json"))) if os.path.exists(os.path.join(S,"datos","resumen.json")) else {}
ok(bool(tes),"falta datos/resumen.json")
fl=[]
_g=D["rigor"]["gemelos"];_c=D["rigor"]["concentracion_mx"]["valor"]
_NE=f'{round(100*_g["no_explicada"])}%';_RZ=f'{_g["razon_p90_p10_mediana"]:.1f}';_T1=f'{round(100*_c["top1"])}%'   # cifras vigentes (datos/rigor.json), no fijas en el código
for pag,need in [("index.html",[_NE,_RZ,_T1,"OpenAlex"]),(os.path.join("metodos","index.html"),[_RZ,_NE,"OpenAlex"]),(os.path.join("pulso","index.html"),["OpenAlex"])]:
    fp=os.path.join(S,pag)
    if not os.path.exists(fp): fl.append(pag+": no existe");continue
    t=sinjs(open(fp).read())[:1500]
    for k in need:
        if k not in t: fl.append(f"{pag}: «{k}» no aparece en los primeros 1500 caracteres sin JS")
st=glob.glob(os.path.join(S,"a","*","index.html"))[:1]
for fp in st:
    t=sinjs(open(fp).read())[:1200]
    if "citas" not in t or "OpenAlex" not in t: fl.append(os.path.relpath(fp,S)+": el resumen en texto no va primero")
R["sin_js"]=fl;ok(not fl,f"un agente sin JS no ve la tesis y las cifras al inicio: {fl[:3]}")
for f_ in ["llms.txt","llms-full.txt","robots.txt","sitemap.xml","index.md","metodos.md",os.path.join("datos","trabajos.csv"),os.path.join("datos","autores.csv"),os.path.join("datos","diccionario.md")]:
    ok(os.path.exists(os.path.join(S,f_)),f"falta {f_}")
if os.path.exists(os.path.join(S,"llms.txt")):
    L=open(os.path.join(S,"llms.txt")).read();ok(L.startswith("# ") and "> " in L[:600] and _NE in L[:900] or f'{_g["R2"]:.2f}' in L[:900],"llms.txt no abre con título, tesis y cifras")
    ok(CFG.get("contacto","@") in L,"llms.txt sin contacto")
if os.path.exists(os.path.join(S,"robots.txt")):
    rb=open(os.path.join(S,"robots.txt")).read();falt_b=[b for b in ["GPTBot","ClaudeBot","PerplexityBot","Google-Extended","OAI-SearchBot"] if b not in rb]
    ok(not falt_b and "Sitemap:" in rb,f"robots.txt sin {falt_b} o sin Sitemap")
sms=glob.glob(os.path.join(S,"sitemap*.xml"));nurl=0
for f_ in sms:
    t=open(f_).read();n_=t.count("<url>");nurl+=n_;ok(n_<=50000 and os.path.getsize(f_)<50*2**20,f"{os.path.basename(f_)} supera 50 000 URL o 50 MB")
R["sitemap_urls"]=nurl
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
try:
    import validar_jsonld as VJ;mal_ld=[]
    for fp in [os.path.join(S,"index.html"),os.path.join(S,"metodos","index.html")]+st:
        if os.path.exists(fp):
            t_,e_=VJ.validar_html(open(fp).read())
            if e_: mal_ld.append((os.path.relpath(fp,S),e_[:3]))
    ix_t=VJ.validar_html(ix)[0];ok("Dataset" in ix_t and "WebSite" in ix_t,"la portada no declara WebSite y Dataset en JSON-LD")
    R["jsonld"]=mal_ld or "OK";ok(not mal_ld,f"JSON-LD inválido: {mal_ld[:2]}")
except ImportError: ok(False,"falta validar_jsonld.py",crit=False)

# ---------- imagen para compartir de la portada y app instalable ----------
mo=re.search(r'<meta property="og:image" content="([^"]+)"',ix);mt=re.search(r'<meta name="twitter:image" content="([^"]+)"',ix)
ok(bool(mo) and mo.group(1).startswith(BASE) and mo.group(1).endswith("og/portada.jpg"),"og:image de la portada no es la URL absoluta https de og/portada.jpg")
ok(bool(mt) and mo and mt.group(1)==mo.group(1),"twitter:image distinta de og:image")
for tag in ['twitter:card" content="summary_large_image','og:title','og:description','og:url','og:type','og:locale" content="es_MX','og:image:alt']: ok(tag in ix,f"falta la etiqueta {tag} en la portada")
for nm,wh in [("portada.jpg",(1200,630)),("portada@2x.jpg",(2400,1260))]:
    fp=os.path.join(S,"og",nm)
    if not os.path.exists(fp): ok(False,f"falta og/{nm} (og_portada.py)");continue
    try:
        from PIL import Image as _I;w_h=_I.open(fp).size
    except Exception: w_h=wh
    ok(w_h==wh and os.path.getsize(fp)<1_000_000,f"og/{nm}: {w_h}, {os.path.getsize(fp)//1024} KB (debe ser {wh} y < 1 MB)")
mf=os.path.join(S,"manifest.webmanifest")
if os.path.exists(mf):
    MF=json.load(open(mf));tam={(i["sizes"],i.get("purpose","any")) for i in MF.get("icons",[])}
    ok(("192x192","any") in tam and ("512x512","any") in tam and ("512x512","maskable") in tam,"manifest sin íconos 192/512 any y 512 maskable")
    ok(MF.get("display")=="standalone" and MF.get("start_url") and MF.get("lang")=="es-MX","manifest: display/start_url/lang")
    for i in MF.get("icons",[]): ok(os.path.exists(os.path.join(S,i["src"])),f"falta el ícono {i['src']}")
    swt=open(os.path.join(S,"sw.js")).read() if os.path.exists(os.path.join(S,"sw.js")) else ""
    ok('addEventListener("fetch"' in swt and "{{" not in swt,"sw.js sin manejador fetch o con plantillas sin llenar")
    ok('rel="manifest"' in ix and 'apple-touch-icon' in ix and 'favicon.svg' in ix,"la portada no enlaza manifest, apple-touch-icon y favicon")
    ok('id="vvInst"' not in ix,"la portada muestra un botón de instalar fijo (solo debe aparecer con beforeinstallprompt)")
else: ok(False,"falta manifest.webmanifest (app instalable)")

# ---------- SEO: en la página, estructura, sitemaps, 404, caché ----------
import collections as _co
def _t(h,pat): m=re.search(pat,h,re.S);return m.group(1).strip() if m else ""
seo_mal=[];titulos=_co.Counter();descs=_co.Counter()
muestra=[os.path.join(S,"index.html"),os.path.join(S,"metodos","index.html"),os.path.join(S,"pulso","index.html"),os.path.join(S,"cambios","index.html")]+sorted(glob.glob(os.path.join(S,"a","*","index.html")))[:400]
for fp in muestra:
    if not os.path.exists(fp): seo_mal.append((os.path.relpath(fp,S),"no existe"));continue
    h=open(fp).read();e=[]
    ti=_t(h,r"<title>(.*?)</title>");de=_t(h,r'<meta name="description" content="([^"]*)"')
    if not ti or len(ti)>110: e.append(f"title ausente o largo ({len(ti)})")
    if len(de)<50 or len(de)>320: e.append(f"description fuera de 50–320 ({len(de)})")
    if len(re.findall(r"<h1[ >]",re.sub(r"<script.*?</script>","",h,flags=re.S)))!=1 and "pulso" not in fp: e.append("no tiene exactamente un h1")
    if not re.search(r'<html lang="es-MX"',h): e.append("lang distinto de es-MX")
    cn=_t(h,r'<link rel="canonical" href="([^"]+)"')
    if not cn.startswith(BASE): e.append("canonical ausente o no absoluta/https del dominio")
    if re.search(r"location\.replace",h) and "/a/" in fp.replace(S,""): e.append("la página de persona redirige por JS (no indexable como contenido)")
    for im in re.findall(r"<img\b[^>]*>",h):
        if 'alt=' not in im: e.append("img sin alt")
    if "/a/" in fp.replace(S,""):
        if 'href="'+BASE+'metodos/' not in h or "/t/" not in h and "trabajo" not in h: e.append("sin enlaces internos a /metodos o a los trabajos")
        titulos[ti]+=1;descs[de]+=1
    if e: seo_mal.append((os.path.relpath(fp,S),e))
R["seo_paginas_con_error"]=seo_mal[:10];ok(not seo_mal,f"SEO en {len(seo_mal)} páginas de la muestra: {seo_mal[:2]}")
dup=[t for t,c in titulos.items() if c>1];ok(not dup,f"títulos repetidos en páginas de persona: {dup[:2]}")
# fragmentos para las Functions: título único y noindex coherente con el umbral
fr_t=_co.Counter();ni_p=ni_t=tot_p=tot_t=0
for fp in glob.glob(os.path.join(S,"datos","fichas","[pt]_*.json")):
    for k,x in json.load(open(fp)).items():
        fr_t[x.get("ti","")]+=1
        if os.path.basename(fp)[0]=="p": tot_p+=1;ni_p+=bool(x.get("ni"))
        else: tot_t+=1;ni_t+=bool(x.get("ni"))
ok(all(t for t in fr_t) and not any(c>1 for c in fr_t.values()),"fichas de personas/trabajos sin título o con títulos repetidos")
R["seo_indexables"]={"personas":[tot_p-ni_p,tot_p],"trabajos":[tot_t-ni_t,tot_t],"umbral":"persona: ≥2 trabajos o ≥5 citas; trabajo: ≥1 cita; el resto noindex,follow y fuera del sitemap"}
sm_p=open(os.path.join(S,"sitemap-personas-1.xml")).read().count("<url>") if os.path.exists(os.path.join(S,"sitemap-personas-1.xml")) else 0
ok(sm_p==tot_p-ni_p,f"el sitemap de personas ({sm_p}) no coincide con las páginas indexables ({tot_p-ni_p})")
# sitemap bien formado: índice con lastmod, URL https del dominio, sin archivos que no sean páginas
smi=open(os.path.join(S,"sitemap.xml")).read()
ok("<sitemapindex" in smi and smi.count("<lastmod>")==smi.count("<sitemap>") and BASE in smi,"sitemap.xml no es un índice con lastmod")
for f_ in glob.glob(os.path.join(S,"sitemap-*.xml")):
    t=open(f_).read();ok(all(u.startswith(BASE) for u in re.findall(r"<loc>([^<]+)</loc>",t)) and not re.search(r"<loc>[^<]+\.(txt|md|json)</loc>",t),f"{os.path.basename(f_)} tiene URL ajenas al dominio o que no son páginas")
ok("Sitemap: "+BASE+"sitemap.xml" in open(os.path.join(S,"robots.txt")).read(),"robots.txt no apunta al sitemap")
# 404 real y redirecciones
f4=os.path.join(S,"404.html");ok(os.path.exists(f4) and "noindex" in open(f4).read(),"falta 404.html (con noindex): sin él Pages sirve la portada con 200 en URL inexistentes (soft 404)")
# encabezados de caché y compresión (Pages comprime en la red; aquí se exigen las reglas de caché)
hd=open(os.path.join(B,"cloudflare","_headers")).read()
ok(all(k in hd for k in ["/*.css","/app.js","/sw.js\n  Cache-Control: no-cache","/fuentes/*","/iconos/*","/og/*","nosniff"]),"cloudflare/_headers sin reglas de caché para css, js, fuentes, íconos y og")
# scripts clásicos con defer en la portada y /metodos (no bloquean el pintado)
for pg in ["index.html",os.path.join("metodos","index.html")]:
    t=open(os.path.join(S,pg)).read();bl=[x for x in re.findall(r"<script\b[^>]*\bsrc=[^>]*>",t) if "defer" not in x and 'type="module"' not in x]
    ok(not bl,f"{pg}: scripts que bloquean el pintado: {bl[:2]}")
# JSON-LD de la portada: SearchAction; de las fichas: BreadcrumbList
ok("SearchAction" in ix,"la portada no declara SearchAction en WebSite")
if st: ok("BreadcrumbList" in open(st[0]).read(),"las páginas de persona no tienen BreadcrumbList")
ok("BreadcrumbList" in open(os.path.join(S,"metodos","index.html")).read(),"/metodos sin BreadcrumbList")
# DOIs de Zenodo enlazados y en JSON-LD
_aj=open(os.path.join(S,"app.js")).read();_ix=open(os.path.join(S,"index.html")).read()
_sj=json.load(open(os.path.join(S,"datos","sitio.json")))["meta"]
ok(_sj.get("doi")=="10.5281/zenodo.24880516" and _sj.get("doi_articulo")=="10.5281/zenodo.24880514","meta.doi y meta.doi_articulo no son los de Zenodo")
ok("doi_articulo" in _aj,"app.js no enlaza el DOI del artículo")
# v1.4.0: veredictos nuevos (recalibrados) y artículo v2.0
_vnf=os.path.join(S,"datos","vn","a.json")
ok(os.path.exists(_vnf) and len(glob.glob(os.path.join(S,"datos","vn","o","*.json")))==64,"faltan los datos de los veredictos nuevos (datos/vn)")
if os.path.exists(_vnf):
    _vm=json.load(open(_vnf))["meta"];ok(all(v["pasa"] for v in _vm["cal"].values()),"un veredicto nuevo no pasa la calibración: no se puede mostrar")
ok("recalibrado" in open(os.path.join(S,"vivo.js")).read().lower(),"los veredictos nuevos no dicen que van recalibrados")
ok("zenodo.24900946" in open(os.path.join(S,"llms.txt")).read() and _sj.get("doi_articulo2")=="10.5281/zenodo.24900946","falta el DOI del artículo v2.0 (llms.txt o meta)")
ok("zenodo.24880514" in _ix and "zenodo.24880514" in open(os.path.join(S,"metodos","index.html")).read(),"el JSON-LD de portada y /metodos no cita el DOI del artículo")
_vj=json.load(open(os.path.join(S,"datos","veredicto.json")));ok(_vj.get("ok") is True,"veredicto.json: la calibración (78–82 %) no pasó; el sitio no debe mostrar veredictos")
_vv=open(os.path.join(S,"vivo.js")).read()
ok("vbadge" in _vv and "cabecera" in _vv and "VER.ok" in _vv and "function compartir(tipo,x)" in _vv and "vshare" in _vv,"vivo.js sin insignias, línea grande de veredicto o guarda de calibración")
ok("#srch{z-index:20}" in open(os.path.join(S,"estilos.css")).read().replace(" ",""),"el menú de resultados debe tener z-index por encima de los controles de la red")
# versión: VERSION = meta.version = última versión de CHANGELOG.md; /cambios existe, está en el sitemap y el pie la enlaza
_v=open(os.path.join(B,"VERSION")).read().strip();_cl=open(os.path.join(B,"CHANGELOG.md")).read()
_m=re.search(r"## \[(\d+\.\d+\.\d+)\]",_cl)
ok(bool(re.fullmatch(r"\d+\.\d+\.\d+",_v)) and _m and _m.group(1)==_v and _sj.get("version")==_v,f"VERSION ({_v}), CHANGELOG.md ({_m and _m.group(1)}) y meta.version ({_sj.get('version')}) no coinciden")
ok("[Sin publicar]" in _cl and all(k in _cl for k in ("### Agregado","### Cambiado","### Corregido","### Eliminado")),"CHANGELOG.md sin «Sin publicar» o sin las secciones Agregado/Cambiado/Corregido/Eliminado")
ok(os.path.exists(os.path.join(S,"cambios","index.html")) and BASE+"cambios/" in open(os.path.join(S,"sitemap-paginas-1.xml")).read(),"/cambios no existe o no está en el sitemap")
ok('cambios/' in _aj and re.search(r'cambios/"[^>]*>v'+re.escape(_v)+'<',open(os.path.join(S,"cambios","index.html")).read()),"el pie no enlaza a /cambios con la versión")
# ---------- regla de diseño: la portada ≤ 1.5 pantallas en escritorio (se mide con Chrome si está) ----------
if os.environ.get("AZAR_SIN_NAVEGADOR")!="1":
    try:
        import importlib.util,socket,time
        if importlib.util.find_spec("playwright"):
            so=socket.socket();so.bind(("127.0.0.1",0));pt=so.getsockname()[1];so.close()
            srv=subprocess.Popen([sys.executable,"-m","http.server",str(pt),"--bind","127.0.0.1","-d",S],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
            try:
                out=os.path.join(os.path.dirname(S.rstrip("/")),"medidas_portada_validar.json")
                subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),"medir_portada.py"),f"http://127.0.0.1:{pt}/",out],timeout=240,capture_output=True)
                MP=json.load(open(out));esc_=MP["escritorio_1440x900"]["pantallas_total"];R["portada_pantallas"]={"escritorio":esc_,"movil":MP["movil_390x844"]["pantallas_total"],"debajo_red_escritorio":MP["escritorio_1440x900"]["pantallas_debajo_de_la_red"]}
                ok(esc_<=1.5,f"la portada mide {esc_} pantallas en escritorio (máximo 1.5): quita algo")
            finally: srv.terminate()
        else: ok(False,"sin Playwright: no se midió la altura de la portada",crit=False)
    except Exception as ex: ok(False,f"no se pudo medir la portada: {ex}",crit=False)
R["errores"]=E;R["avisos"]=W
json.dump(R,open(os.path.join(os.path.dirname(S.rstrip("/")),"validacion.json"),"w"),ensure_ascii=False,indent=1)
print(json.dumps(R,ensure_ascii=False,indent=1)[:3000])
sys.exit(1 if E else 0)
