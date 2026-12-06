"""Capa estática legible sin JS y para agentes de IA (invisible para quien navega). Corre después de armar_sitio.py (y og.py).
Genera en el sitio: /pulso/ (estática), resúmenes prerenderizados y JSON-LD en portada y /metodos, resumen + JSON-LD en las páginas
estáticas de /a/, fragmentos datos/fichas/*.json para las Pages Functions de /a/ y /t/ (personas y trabajos sin página estática),
/llms.txt, /llms-full.txt, /robots.txt, sitemaps con índice, /index.md, /metodos.md, /pulso.md, datos/resumen.json,
datos/trabajos.csv, datos/autores.csv y datos/diccionario.md. Sin dependencias nuevas.
Uso: python3 estaticos.py [carpeta_sitio]"""
import json,os,sys,csv,glob,re,html,hashlib,datetime,zlib
B=os.path.abspath(os.path.join(os.path.dirname(__file__),".."));sys.path.insert(0,B);import campo as CP;VERSION=open(os.path.join(B,"VERSION")).read().strip()
OUT=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.join(B,"sitio");DAT=os.path.join(B,"datos")
J=lambda n:json.load(open(os.path.join(DAT,n))) if os.path.exists(os.path.join(DAT,n)) else None
D=json.load(open(os.path.join(OUT,"datos","sitio.json")));M=D["meta"];URL=CP.URL;HOY=M["fecha"]
RG=D["rigor"];G=RG["gemelos"];CM=RG["concentracion_mx"];VT=J("veredicto_trabajos.json") or {"w":{},"p":{}};VR=J("veredicto.json") or {}
PUL=J("pulso.json")
E=lambda s:html.escape(str(s),quote=True)
F=lambda n:f"{int(round(n)):,}"
C=lambda n:F(n)+(" cita" if int(round(n))==1 else " citas")   # «1 cita», no «1 citas»
pc=lambda x,d=0:(f"{100*x:.{d}f}".replace(".",".")+"%")
N=len(D["nodes"]);NP=len(D["P"]);ORCID_AUT="0009-0007-3344-6243";REPO=M.get("repo") or "https://github.com/incierto91/azarografia"
R2=G["R2"];R2i=G["R2_IC95"];NE=G["no_explicada"];NES2=pc(json.load(open(os.path.join(B,"datos","fuentes_alternativas.json")))["robustez_gemelos"]["s2"]["frac_no_explicada"]);p9=G["razon_p90_p10_mediana"];p9i=G["razon_p90_p10_mediana_IC95"];T1=CM["valor"]["top1"];T1i=CM["IC95"]["top1"]
TESIS="Cuando sale un artículo de economía en México ya sabes el tema, la revista y quién lo firma. Con eso atinas a un tercio de sus citas. El resto llega sin avisar."
CIFRAS=[f"{p9:.1f}×: entre casi gemelos, el 10% de arriba tiene {p9:.1f} veces las citas del 10% de abajo (p90/p10, mediana entre gemelos; IC95 {p9i[0]:.1f}–{p9i[1]:.1f}; n = {F(G['n'])} artículos con 10 años o más; OpenAlex).",
 f"{pc(NE)} sin explicar: lo visible al publicar explica {pc(R2)} (R² de log(1 + citas) con la media de los gemelos; IC95 {pc(R2i[0])}–{pc(R2i[1])}; n = {F(G["n"])}; sin incluir el propio trabajo; OpenAlex; con Semantic Scholar: {NES2} sin explicar).",
 f"{pc(T1)}: parte de las citas que recibe el 1% más citado (IC95 {pc(T1i[0])}–{pc(T1i[1])}; n = {F(CM['n'])} trabajos; OpenAlex)."]
LIMITES=["Cobertura: OpenAlex no lo indexa todo (menos revistas en español, libros y capítulos). No es un censo.",
 "Sin causalidad: describe cuánto se anticipa al publicar, no por qué se cita un trabajo.",
 "Un tercio se anticipa. El resto no se veía al publicar y mezcla todo lo que nadie ve.",
 "Las citas no miden calidad ni mérito.",
 "La desambiguación de autores es imperfecta (OpenAlex). Las correcciones se aplican cada mes."]
CITA=f"Montiel, M. ({M.get('anio',2026)}). Azarografía: el azar en las citas de la economía de México (versión {M.get('version','1.0')}) [sitio web y conjunto de datos]. {('https://doi.org/'+M['doi']) if M.get('doi') else URL}"
FUENTE="OpenAlex (CC0), datos al "+HOY
LIC_DATOS="https://creativecommons.org/licenses/by/4.0/";CONTACTO=CP.CFG.get("contacto") or "montiel.caos@gmail.com"
os.makedirs(os.path.join(OUT,"datos"),exist_ok=True)
# ---------- JSON-LD ----------
ORG={"@type":"Organization","@id":URL+"#org","name":"Azarografía","url":URL,"founder":{"@type":"Person","name":"Mauricio Montiel","sameAs":["https://orcid.org/"+ORCID_AUT]}}
DATASET={"@type":"Dataset","@id":URL+"#datos","name":"Azarografía: citas de la economía hecha en México","description":TESIS+" Datos derivados de OpenAlex: "+F(N)+" trabajos y "+F(NP)+" personas.",
 "url":URL+"metodos/","license":LIC_DATOS,"isAccessibleForFree":True,"inLanguage":"es-MX","creator":{"@type":"Person","name":"Mauricio Montiel","sameAs":"https://orcid.org/"+ORCID_AUT},"publisher":{"@id":URL+"#org"},
 "temporalCoverage":f"{min(n[1] for n in D['nodes'])}/{HOY[:4]}","spatialCoverage":{"@type":"Place","name":"México"},"dateModified":HOY,"isBasedOn":"https://openalex.org",
 "variableMeasured":[{"@type":"PropertyValue","name":n,"description":d} for n,d in [("citas","citas recibidas según OpenAlex (máximo entre versiones fusionadas)"),("R2_gemelos","varianza de log(1+citas) explicada por la media de los gemelos"),("intervalo_80","intervalo de predicción del 80 % de las citas de cada trabajo"),("veredicto","por encima, dentro o por debajo de lo que se podía anticipar al publicar"),("percentil_justo","posición frente a trabajos del mismo subcampo y año en todo OpenAlex")]],
 "distribution":[{"@type":"DataDownload","encodingFormat":f,"contentUrl":URL+u} for f,u in [("application/json","datos/resumen.json"),("text/csv","datos/trabajos.csv"),("text/csv","datos/autores.csv"),("application/json","datos/sitio.json"),("text/markdown","datos/diccionario.md")]]}
if M.get("doi"): DATASET["identifier"]="https://doi.org/"+M["doi"]
if M.get("doi_articulo"):
    _art="https://doi.org/"+M["doi_articulo"];DATASET["isBasedOn"]=["https://openalex.org",_art];DATASET["citation"]=_art
WEBSITE={"@type":"WebSite","@id":URL+"#web","name":"Azarografía","url":URL,"inLanguage":"es-MX","publisher":{"@id":URL+"#org"},"description":TESIS,"potentialAction":{"@type":"SearchAction","target":{"@type":"EntryPoint","urlTemplate":URL+"?q={search_term_string}"},"query-input":"required name=search_term_string"}}
if M.get("doi_articulo"): WEBSITE["citation"]="https://doi.org/"+M["doi_articulo"]
if M.get("doi_articulo2"):
    _a2="https://doi.org/"+M["doi_articulo2"];WEBSITE["citation"]=[c for c in [WEBSITE.get("citation"),_a2] if c]
    DATASET["citation"]=[c for c in [DATASET.get("citation"),_a2] if c];DATASET["isBasedOn"]=(DATASET["isBasedOn"] if isinstance(DATASET["isBasedOn"],list) else [DATASET["isBasedOn"]])+[_a2]
def migas(*items):   # BreadcrumbList: [(nombre,url),...]
    return {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":n,"item":u} for i,(n,u) in enumerate(items)]}
def ld(*objs): return '<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@graph":list(objs)},ensure_ascii=False).replace("</","<\\/")+'</script>'
SR='<style>.sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}</style>'
def resumen_html(extra=""):
    return '<section class="sr" id="resumen-texto" aria-label="Resumen en texto"><h2>Azarografía en una frase</h2><p>'+E(TESIS)+'</p><ul>'+"".join("<li>"+E(c)+"</li>" for c in CIFRAS)+'</ul><p>'+E(extra)+'Fuente: '+E(FUENTE)+'. Métodos: '+E(URL)+'metodos/ · Datos: '+E(URL)+'datos/resumen.json · Para agentes: '+E(URL)+'llms.txt</p></section>'
def corta(t,n=200):
    if len(t)<=n: return t
    c=t[:n].rsplit(' ',1)[0].rstrip(' ,;:.«»"');return c+'…'
def cabeza(s,canon,desc=None):
    add='<link rel="alternate" hreflang="es-MX" href="'+canon+'"><link rel="alternate" hreflang="x-default" href="'+canon+'"><link rel="alternate" type="text/markdown" href="'+URL+'llms.txt" title="llms.txt">'
    if 'rel="canonical"' not in s: add='<link rel="canonical" href="'+canon+'">'+add
    if desc and 'name="description"' not in s: add='<meta name="description" content="'+E(desc)+'">'+add
    return s.replace("</head>",add+SR+"</head>",1)
# ---------- portada ----------
def portada_estatica():
    return ('<section class="portada"><p class="tesisG">Cuando sale un artículo de economía en México ya sabes el tema, la revista y quién lo firma. Con eso atinas a un tercio de sus citas. El resto llega sin avisar.</p><ul class="cifras">'
     f'<li><b>{p9:.1f}×</b><span class="l">Mismo tema, misma revista, mismo año, autores parecidos. A los de arriba les va {round(p9)} veces mejor que a los de abajo. Misma receta, otro planeta.</span><span class="f">el 10% de arriba contra el 10% de abajo entre casi gemelos · {p9:.1f}× (rango probable {p9i[0]:.1f} a {p9i[1]:.1f}) · {F(G["n"])} artículos · OpenAlex</span></li>'
     f'<li><b>{pc(NE)}</b><span class="l">El {pc(NE)} de lo que le pasa a un artículo no estaba escrito en ningún lado el día que salió. Después siempre aparece alguien que lo explica.</span><span class="f">lo visible al publicar explica {pc(R2)} (rango {pc(R2i[0])} a {pc(R2i[1])}) · {F(G["n"])} artículos · OpenAlex · con datos de Semantic Scholar sale casi igual ({NES2})</span></li>'
     f'<li><b>{pc(T1)}</b><span class="l">1 de cada 100 trabajos se lleva más de la cuarta parte de todas las citas. Aquí el promedio no describe a nadie.</span><span class="f">{100*T1:.1f}% · {F(CM["n"])} trabajos · OpenAlex</span></li></ul>'
     f'<p class="cobertura">El mapa más completo con datos abiertos de la economía de México: {F(N)} trabajos y {F(NP)} personas.</p></section>')
def pie_estatico(raiz):
    return ('<nav class="pieN" aria-label="Pie de página"><a href="'+raiz+'metodos/">Métodos</a><a href="'+raiz+'pulso/">Pulso</a><a href="#novedades">Recibe novedades</a><a href="#buzon">Buzón</a><a href="'+raiz+'metodos/#privacidad">Privacidad</a><a href="'+E(REPO)+'" rel="noopener">Código y datos</a><a href="'+raiz+'cambios/" title="Historial de versiones">v'+VERSION+'</a>'
            '<span class="pieA">Mauricio Montiel · <a href="https://orcid.org/'+ORCID_AUT+'" rel="noopener">ORCID</a> · datos al '+E(HOY)+'</span></nav>')
ih=os.path.join(OUT,"index.html");s=open(ih).read()
if 'id="resumen-texto"' not in s:
    s=cabeza(s,URL,TESIS);s=re.sub(r"<body([^>]*)>",lambda m:m.group(0)+resumen_html(),s,count=1)
    s=s.replace('<section id="cuerpo"></section>','<section id="cuerpo">'+portada_estatica()+'</section>',1)
    s=s.replace('<footer class="col" id="pie"></footer>','<footer class="col" id="pie">'+pie_estatico("")+'</footer>')
    s=s.replace("</head>",ld(WEBSITE,ORG,DATASET)+"</head>",1);open(ih,"w").write(s)
# ---------- /metodos: resumen + JSON-LD (el cuerpo completo se prerenderiza con prerender.py si hay navegador) ----------
mh=os.path.join(OUT,"metodos","index.html");s=open(mh).read()
if 'id="resumen-texto"' not in s:
    s=cabeza(s,URL+"metodos/","Métodos, pruebas, objeciones y calibración de Azarografía. "+TESIS);s=re.sub(r"<body([^>]*)>",lambda m:m.group(0)+resumen_html("Versión en Markdown: "+URL+"metodos.md. "),s,count=1)
    s=s.replace('<footer class="col" id="pie"></footer>','<footer class="col" id="pie">'+pie_estatico("../")+'</footer>')
    s=s.replace("</head>",ld(WEBSITE,ORG,DATASET,migas(("Azarografía",URL),("Métodos",URL+"metodos/")))+"</head>",1);open(mh,"w").write(s)
# ---------- personas y trabajos: resúmenes ----------
aw={};
for n,nd in enumerate(D["nodes"]):
    for a in nd[6]: aw.setdefault(D["pa"][a],[]).append(n)
AID=[D["auth"][p[1][0]][0] for p in D["P"]];g=D["g"]
# Umbral de «página con poco contenido» (se marca noindex,follow y no entra al sitemap):
#   persona: indexable si tiene ≥ 2 trabajos o ≥ 5 citas; trabajo: indexable si tiene ≥ 1 cita.
UMBRAL_P_TRABAJOS,UMBRAL_P_CITAS,UMBRAL_T_CITAS=2,5,1
def persona_ok(p):
    ws=aw.get(p,[]);return bool(ws) and (len(ws)>=UMBRAL_P_TRABAJOS or sum(D["nodes"][n][4] for n in ws)>=UMBRAL_P_CITAS)
def trabajo_ok(n): return D["nodes"][n][4]>=UMBRAL_T_CITAS
_TP={};_vistos=set()
def titulo_persona(p):
    if p not in _TP:
        ws=aw.get(p,[]);t=f"{D['P'][p][0]}: {F(len(ws))} trabajo{'s' if len(ws)!=1 else ''} y {C(sum(D['nodes'][n][4] for n in ws))} · Azarografía"
        if t in _vistos: t=t.replace(" · Azarografía",f" [{AID[p]}] · Azarografía")   # títulos únicos
        _vistos.add(t);_TP[p]=t
    return _TP[p]
_TW={};_vw=set()
def titulo_trabajo(n):
    if n not in _TW:
        nd=D["nodes"][n];t=nd[0][:80]+" ("+str(nd[1])+") · "+C(nd[4])+" · Azarografía"
        if t in _vw: t=t.replace(" · Azarografía",f" [{nd[9]}] · Azarografía")
        _vw.add(t);_TW[n]=t
    return _TW[n]
def top_trabajos(p,k=5):
    return sorted(aw.get(p,[]),key=lambda n:-D["nodes"][n][4])[:k]
FR={"encima":"por encima de lo que se podía anticipar al publicar","dentro":"dentro de lo que se podía anticipar al publicar","debajo":"por debajo de lo que se podía anticipar al publicar"}
COD={"e":"encima","i":"dentro","b":"debajo"}
def txt_trabajo(n):
    nd=D["nodes"][n];w=nd[9];v=VT["w"].get(w);s=f"«{nd[0]}» ({nd[1]}, {nd[2] or 'sin revista'}): {C(nd[4])} en OpenAlex."
    if v and v[0] in COD: s+=f" Veredicto: {FR[COD[v[0]]]} (intervalo del 80 %: {F(v[1])}–{F(v[2])} citas)."
    elif v and v[0]=="p": s+=" Veredicto: todavía es pronto (menos de 3 años)."
    elif v and v[0]=="n": s+=" Veredicto: no hay suficiente información (su rango posible de citas es demasiado amplio)."
    if g["l"][n]>=0: s+=f" Gemelos: {F(g['n'][n])} trabajos iguales en lo que se ve al publicar; supera al {round(100*g['pct'][n])} % (sus gemelos van de {F(g['p10'][n])} a {F(g['p90'][n])} citas, p10–p90)."
    return s+f" Datos al {HOY}; fuente: OpenAlex."
def txt_persona(p):
    ws=aw.get(p,[]);tot=sum(D["nodes"][n][4] for n in ws);aid=AID[p];v=VT["p"].get(aid);nom=D["P"][p][0]
    s=f"{nom}: {F(len(ws))} trabajo{"s" if len(ws)!=1 else ""} de economía con autoría en México en el mapa y {C(tot)} en OpenAlex."
    if v and v.get("v") in FR: s+=f" Veredicto: la suma de citas de sus {v['n3']} trabajos con 3 años o más ({F(v['obs'])}) quedó {FR[v['v']]} (intervalo del 80 %: {F(v['lo'])}–{F(v['hi'])}); {v['ganan']} de {v['n3']} superan a su gemelo mediano."
    else: s+=" Veredicto: todavía es pronto (hacen falta 3 trabajos con 3 años o más)."
    if ws: t=max(ws,key=lambda n:D["nodes"][n][4]);s+=f" Trabajo más citado: «{D['nodes'][t][0]}» ({C(D['nodes'][t][4])})."
    return s+f" Datos al {HOY}; fuente: OpenAlex."
def ld_persona(p):
    aid=AID[p];orc=D["P"][p][2];same=["https://openalex.org/"+D["auth"][a][0] for a in D["P"][p][1]]+(["https://orcid.org/"+orc] if orc else [])
    return {"@type":"Person","@id":URL+"a/"+aid+"/","name":D["P"][p][0],"url":URL+"a/"+aid+"/","sameAs":same,"affiliation":[{"@type":"Organization","name":D["inst"][i][1]} for i in D["P"][p][5][:2]],"subjectOf":{"@id":URL+"#datos"}}
def ld_trabajo(n):
    nd=D["nodes"][n];o={"@type":"ScholarlyArticle","@id":URL+"t/"+nd[9]+"/","headline":nd[0][:300],"name":nd[0][:300],"datePublished":str(nd[1]),"url":URL+"t/"+nd[9]+"/","sameAs":["https://openalex.org/"+nd[9]],
       "author":[{"@type":"Person","name":D["P"][D["pa"][a]][0],"url":URL+"a/"+AID[D["pa"][a]]+"/"} for a in nd[6][:20]],"isPartOf":{"@type":"Periodical","name":nd[2]} if nd[2] else None,
       "interactionStatistic":{"@type":"InteractionCounter","interactionType":"https://schema.org/CiteAction","userInteractionCount":nd[4]}}
    if nd[8]: o["identifier"]="https://doi.org/"+nd[8];o["sameAs"].append("https://doi.org/"+nd[8])
    return {k:v for k,v in o.items() if v is not None}
for _p in range(NP):
    if aw.get(_p): titulo_persona(_p)
for _n in range(N): titulo_trabajo(_n)
def con_otras(s,aid):
    s=re.sub(r"<!--otras-->.*?<!--/otras-->","",s,flags=re.S);ot=otras_estatico(aid)
    return s.replace("</main>",ot+"</main>",1) if ot else s
_OT={}
def otras_estatico(aid):
    """Sección sin JS: otras obras de la persona en OpenAlex (fuera del mapa; no entran en las cifras). Vacía si aún no se revisó o no tiene."""
    k="%03d"%(int(aid[1:])%256);fp=os.path.join(OUT,"datos","otras",k+".json")
    if k not in _OT: _OT[k]=json.load(open(fp))["p"] if os.path.exists(fp) else {}
    r=_OT[k].get(aid)
    if not r or not r.get("n"): return ""
    li="".join('<li><a href="'+(("https://doi.org/"+o[4]) if o[4] else ("https://openalex.org/"+o[6]))+'" rel="noopener">'+E((o[0] or "(sin título)")[:140])+'</a> ('+(str(o[1]) if o[1] else "s. f.")+(", "+E(o[2][:50]) if o[2] else "")+', '+C(o[3])+')</li>' for o in r["o"][:10])
    return '<!--otras--><h2>Otras obras en OpenAlex · no entran en las cifras</h2><p>OpenAlex le atribuye '+F(r["n"])+(" obra más" if r["n"]==1 else " obras más")+' ('+F(r["c"])+' citas) que el mapa no recoge: el mapa solo cuenta trabajos de economía (campo Economía de OpenAlex o revistas de economía, escritos por economistas) con afiliación en México. No entran en sus cifras, su veredicto ni la tesis.</p><ul>'+li+'</ul>'+('<p><a href="https://openalex.org/authors/'+aid+'" rel="noopener">Ver las demás en OpenAlex</a></p>' if r["n"]>10 else '')+'<!--/otras-->'

# páginas estáticas existentes de /a/: resumen al inicio + JSON-LD
ix={a:k for k,a in enumerate(AID)};n_a=0
for f in glob.glob(os.path.join(OUT,"a","*","index.html")):
    aid=os.path.basename(os.path.dirname(f));p=ix.get(aid)
    if p is None: continue
    s=open(f).read()
    if 'id="resumen-texto"' in s:
        s2=con_otras(s,aid)
        if s2!=s: open(f,"w").write(s2)
        continue
    t=txt_persona(p);ti=titulo_persona(p);s=cabeza(s,URL+"a/"+aid+"/")
    s=re.sub(r"<title>.*?</title>","<title>"+E(ti)+"</title>",s,count=1,flags=re.S);s=re.sub(r'(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*',lambda m:m.group(1)+E(ti),s)
    s=re.sub(r'<meta name="description" content="[^"]*"','<meta name="description" content="'+E(corta(t))+'"',s,count=1)
    s=re.sub(r'(<meta (?:property|name)="(?:og|twitter):description" content=")[^"]*',lambda m:m.group(1)+E(corta(t)),s)
    s=re.sub(r"<script>location\.replace\([^<]*</script>","",s)                       # sin redirección por JS: la página es el contenido
    s=s.replace('<html lang="es">','<html lang="es-MX">')
    if not persona_ok(p): s=s.replace("</head>",'<meta name="robots" content="noindex,follow"></head>',1)
    s=s.replace("</head>",ld(ld_persona(p),ORG,migas(("Azarografía",URL),(D["P"][p][0],URL+"a/"+aid+"/")))+'<link rel="stylesheet" href="'+URL+'estilos.css"></head>',1)
    tw="".join('<li><a href="'+URL+'t/'+D["nodes"][n][9]+'/">'+E(D["nodes"][n][0][:140])+'</a> ('+str(D["nodes"][n][1])+', '+C(D["nodes"][n][4])+')</li>' for n in top_trabajos(p))
    s=re.sub(r"<body([^>]*)>.*</body>",lambda m:'<body class="pgFicha"><nav class="col small" aria-label="Ruta"><a href="'+URL+'">Azarografía</a> › '+E(D["P"][p][0])+'</nav><main class="col" id="resumen-texto"><h1>'+E(D["P"][p][0])+'</h1><p>'+E(t)+'</p><p><a class="vvbtn" href="'+URL+'#/a/'+aid+'">Ver su red en el mapa 3D</a></p>'+('<h2>Trabajos más citados</h2><ul>'+tw+'</ul>' if tw else '')+'<p><a href="'+URL+'metodos/#veredicto">Cómo se calcula el veredicto</a> · <a href="'+URL+'metodos/">Métodos</a> · <a href="'+URL+'pulso/">Pulso del mes</a> · <a href="'+URL+'">Inicio</a></p><p class="small">'+E(TESIS)+'</p></main><script defer src="'+URL+'visita.js"></script></body>',s,count=1,flags=re.S)
    open(f,"w").write(con_otras(s,aid));n_a+=1
# fragmentos para las Pages Functions (personas y trabajos sin página estática): 64 archivos cada uno
NSH=64;sh=lambda k:zlib.crc32(k.encode())%NSH
FP=[{} for _ in range(NSH)];FT=[{} for _ in range(NSH)]
for p in range(NP):
    if not aw.get(p): continue
    o=ld_persona(p);FP[sh(AID[p])][AID[p]]={"n":D["P"][p][0],"ti":titulo_persona(p),"t":txt_persona(p),"s":o["sameAs"],"af":[a["name"] for a in o["affiliation"]],"w":[[D["nodes"][n][0][:110],D["nodes"][n][9],D["nodes"][n][4]] for n in top_trabajos(p)]}
    if not persona_ok(p): FP[sh(AID[p])][AID[p]]["ni"]=1
for n in range(N):
    nd=D["nodes"][n];FT[sh(nd[9])][nd[9]]={"h":nd[0][:300],"y":nd[1],"j":nd[2] or "","d":nd[8] or "","c":nd[4],"ti":titulo_trabajo(n),"t":txt_trabajo(n),"a":[[D["P"][D["pa"][a]][0],AID[D["pa"][a]]] for a in nd[6][:20]]}
    if not trabajo_ok(n): FT[sh(nd[9])][nd[9]]["ni"]=1
os.makedirs(os.path.join(OUT,"datos","fichas"),exist_ok=True)
for k in range(NSH):
    json.dump(FP[k],open(os.path.join(OUT,"datos","fichas",f"p_{k:02d}.json"),"w"),ensure_ascii=False,separators=(",",":"))
    json.dump(FT[k],open(os.path.join(OUT,"datos","fichas",f"t_{k:02d}.json"),"w"),ensure_ascii=False,separators=(",",":"))
json.dump({"fragmentos":NSH,"hash":"crc32(id) % 64","fecha":HOY,"url":URL,"tesis":TESIS},open(os.path.join(OUT,"datos","fichas","indice.json"),"w"),ensure_ascii=False)
# ---------- /pulso (estática) ----------
def pulso():
    if not PUL: return
    ms=PUL["meses"];comp=[m for m in ms if not m["provisional"]];ult=comp[-1] if comp else ms[-1];prov=[m for m in ms if m["provisional"]]
    NOMBRE_MES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"]
    nm=lambda m:NOMBRE_MES[int(m[5:])-1]+" de "+m[:4]
    def bloque(m,grande):
        c=[(F(m["trabajos_nuevos"]),"trabajos nuevos","publicados en "+nm(m["mes"])+" · n = trabajos del mapa"),(F(m["personas_nuevas"]),"personas nuevas en la red","primer trabajo del mapa ese mes"),
           (F(m["citas"]),"citas del mes",F(m["trabajos_citantes"])+" trabajos citantes → "+F(m["trabajos_citados"])+" trabajos del mapa"),(m["temas"][0]["tema"] if m["temas"] else "—","tema con más actividad",(F(m["temas"][0]["actividad"])+" = trabajos nuevos + citas") if m["temas"] else "")]
        return ('<ul class="cifras cuatro">'+"".join(f'<li><b>{E(v)}</b><span class="l">{E(l)}</span><span class="f">{E(f)} · OpenAlex</span></li>' for v,l,f in c)+'</ul>')
    filas="".join(f'<tr><td>{E(nm(m["mes"]))}{" <small>(provisional)</small>" if m["provisional"] else ""}</td><td>{F(m["trabajos_nuevos"])}</td><td>{F(m["personas_nuevas"])}</td><td>{F(m["citas"])}</td><td>{E(", ".join(t["tema"] for t in m["temas"][:2]))}</td><td>{E(", ".join(p[0] for p in m["paises_citantes"][:3]))}</td></tr>' for m in reversed(ms))
    t_ul=f'{nm(ult["mes"])}: {F(ult["trabajos_nuevos"])} trabajos nuevos, {F(ult["personas_nuevas"])} personas nuevas en la red y {F(ult["citas"])} citas (de {F(ult["trabajos_citantes"])} trabajos citantes). Tema con más actividad: {ult["temas"][0]["tema"] if ult["temas"] else "—"}.'
    cuerpo=('<header class="col"><div class="kick"><a href="../">Azarografía</a> · Pulso</div><h1>El pulso del mes</h1><p class="hbl">Lo que pasó en la economía hecha en México, mes por mes. Describe; no adivina.</p></header>'
      '<article class="col"><section class="portada"><p class="tesisG" style="font-size:clamp(20px,2.4vw,26px)">'+E(t_ul)+'</p>'+bloque(ult,True)+
      f'<figure style="margin:0 0 18px"><img src="../{E(ult["imagen"])}" width="600" height="320" alt="La red del mes: en ámbar los trabajos citados en {E(nm(ult["mes"]))} (tamaño según citas del mes), en rojo los trabajos nuevos; en gris, el resto del mapa." style="width:100%;height:auto;border-radius:6px;background:#0b0d14" loading="lazy"><figcaption class="small">La red de {E(nm(ult["mes"]))}: ámbar, trabajos citados ese mes (área según citas del mes); rojo, trabajos nuevos; gris, el resto del mapa (disposición del mapa plano). Fuente: OpenAlex.</figcaption></figure>'
      '<details><summary class="small">Historial por mes</summary><div class="tw"><table class="tabla"><thead><tr><th>Mes</th><th>Trabajos nuevos</th><th>Personas nuevas</th><th>Citas</th><th>Temas más activos</th><th>Países que más citan</th></tr></thead><tbody>'+filas+'</tbody></table></div></details>'
      '<p class="small">Definiciones: '+E("; ".join(f"{k}: {v}" for k,v in PUL["definiciones"].items()))+'. Muchas fechas solo traen el año y OpenAlex las fecha el 1 de enero, por eso enero sale alto. Fuente: '+E(PUL["fuente"])+'. <a href="../datos/pulso.json">Datos (JSON)</a> · <a href="../pulso.md">Markdown</a>.</p></section></article>')
    pg=('<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>El pulso del mes · Azarografía</title>'
        '<meta name="description" content="'+E(t_ul)+'"><meta property="og:title" content="El pulso del mes · Azarografía"><meta property="og:description" content="'+E(t_ul)+'">'
        '<meta property="og:url" content="'+URL+'pulso/"><meta property="og:type" content="article"><meta property="og:locale" content="es_MX"><meta property="og:site_name" content="Azarografía">'
        '<meta property="og:image" content="'+URL+'og/portada.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="La red de citas de la economía hecha en México en 3D.">'
        '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="El pulso del mes · Azarografía"><meta name="twitter:description" content="'+E(t_ul)+'"><meta name="twitter:image" content="'+URL+'og/portada.jpg">'
        '<meta name="theme-color" content="#ffffff"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="../iconos/favicon.svg" type="image/svg+xml"><link rel="icon" href="../iconos/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="../iconos/apple-touch-icon-180.png">'
        '<link rel="stylesheet" href="../estilos.css">'
        '<script>window.PAGINA="pulso";window.RAIZ="../";</script></head><body class="pgPulso">'+cuerpo+'<footer class="col" id="pie">'+pie_estatico("../")+'</footer><script src="../vivo.js"></script><script defer src="../visita.js"></script></body></html>')
    pg=cabeza(pg,URL+"pulso/");pg=pg.replace("</head>",ld({"@type":"WebPage","@id":URL+"pulso/","name":"El pulso del mes","isPartOf":{"@id":URL+"#web"},"about":{"@id":URL+"#datos"},"dateModified":HOY,"inLanguage":"es-MX"},WEBSITE,ORG,migas(("Azarografía",URL),("Pulso del mes",URL+"pulso/")))+"</head>",1)
    os.makedirs(os.path.join(OUT,"pulso"),exist_ok=True);open(os.path.join(OUT,"pulso","index.html"),"w").write(pg)
    md=f"# El pulso del mes · Azarografía\n\n{t_ul}\n\n| Mes | Trabajos nuevos | Personas nuevas | Citas | Temas más activos |\n|---|---|---|---|---|\n"+"".join(f"| {m['mes']}{' (provisional)' if m['provisional'] else ''} | {m['trabajos_nuevos']} | {m['personas_nuevas']} | {m['citas']} | {', '.join(t['tema'] for t in m['temas'][:2])} |\n" for m in reversed(ms))+f"\nFuente: {PUL['fuente']}. Descriptivo; no predice.\n"
    open(os.path.join(OUT,"pulso.md"),"w").write(md)
pulso()

# ---------- /cambios: historial de versiones, generado desde CHANGELOG.md (sin dependencias) ----------
def _inl(t):
    t=E(t)
    t=re.sub(r"&lt;(https?://[^&\s]+)&gt;",lambda m:'<a href="'+m.group(1)+'" rel="noopener">'+m.group(1)+'</a>',t)
    t=re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)",lambda m:'<a href="'+m.group(2)+'" rel="noopener">'+m.group(1)+'</a>',t)
    t=re.sub(r"`([^`]+)`",r"<code>\1</code>",t);t=re.sub(r"\*\*([^*]+)\*\*",r"<b>\1</b>",t);return t
def cambios():
    md=open(os.path.join(B,"CHANGELOG.md")).read()
    MESES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"]
    lf=lambda f:f"{int(f[8:])} de {MESES[int(f[5:7])-1]} de {f[:4]}"
    head,*rel=re.split(r"\n(?=## \[)",re.sub(r"\n\[[^\]]+\]: https?://\S+","",md))
    intro=[l for l in head.split("\n")[1:] if l.strip()]
    def bloque(txt):
        o=[];ul=False
        for l in txt.split("\n"):
            if l.startswith("### "):
                if ul:o.append("</ul>");ul=False
                o.append("<h3>"+E(l[4:])+"</h3>")
            elif l.startswith("- "):
                if not ul:o.append("<ul>");ul=True
                o.append("<li>"+_inl(l[2:])+"</li>")
            elif l.strip():
                if ul:o.append("</ul>");ul=False
                o.append("<p>"+_inl(l)+"</p>")
        if ul:o.append("</ul>")
        return "".join(o)
    secs=[];primera=None
    for r in rel:
        t,_,cuerpo=r.partition("\n");m=re.match(r"## \[([^\]]+)\](?: - (\d{4}-\d{2}-\d{2}))?",t)
        if m.group(1)=="Sin publicar":
            if cuerpo.strip(): secs.append("<section><h2 id=\"sin-publicar\">Sin publicar</h2>"+bloque(cuerpo)+"</section>")
            continue
        primera=primera or (m.group(1),m.group(2))
        secs.append('<section><h2 id="v'+E(m.group(1))+'">Versión '+E(m.group(1))+' · '+lf(m.group(2))+'</h2>'+bloque(cuerpo)+'</section>')
    assert primera and primera[0]==VERSION,("VERSION no coincide con la última versión de CHANGELOG.md",primera,VERSION)
    ti="Cambios y versiones · Azarografía"
    de=f"Historial de versiones de Azarografía: la versión vigente es la {VERSION} ({lf(primera[1])}) y aquí se anota qué cambia en cada lanzamiento."
    cuerpo=('<header class="col"><div class="kick"><a href="../">Azarografía</a> · Cambios</div><h1>Cambios y versiones</h1><p class="hbl">Versión vigente: <b>'+E(VERSION)+'</b>.</p></header>'
      '<article class="col cambios">'+bloque("\n".join(intro))+"".join(secs)+
      '<p class="small"><a href="'+E(REPO)+'/blob/main/CHANGELOG.md" rel="noopener">CHANGELOG.md en GitHub</a> · <a href="'+URL+'">Inicio</a> · <a href="'+URL+'metodos/">Métodos</a></p></article>')
    pg=('<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(ti)+'</title>'
        '<meta name="description" content="'+E(de)+'"><meta property="og:title" content="'+E(ti)+'"><meta property="og:description" content="'+E(de)+'">'
        '<meta property="og:url" content="'+URL+'cambios/"><meta property="og:type" content="article"><meta property="og:locale" content="es_MX"><meta property="og:site_name" content="Azarografía">'
        '<meta property="og:image" content="'+URL+'og/portada.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="La red de citas de la economía hecha en México en 3D.">'
        '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+E(ti)+'"><meta name="twitter:description" content="'+E(de)+'"><meta name="twitter:image" content="'+URL+'og/portada.jpg">'
        '<meta name="theme-color" content="#ffffff"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="../iconos/favicon.svg" type="image/svg+xml"><link rel="icon" href="../iconos/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="../iconos/apple-touch-icon-180.png">'
        '<link rel="stylesheet" href="../estilos.css"></head><body class="pgPulso">'+cuerpo+'<footer class="col" id="pie">'+pie_estatico("../")+'</footer><script defer src="../visita.js"></script></body></html>')
    pg=cabeza(pg,URL+"cambios/");pg=pg.replace("</head>",ld({"@type":"WebPage","@id":URL+"cambios/","name":"Cambios y versiones","isPartOf":{"@id":URL+"#web"},"dateModified":primera[1],"inLanguage":"es-MX"},WEBSITE,ORG,migas(("Azarografía",URL),("Cambios",URL+"cambios/")))+"</head>",1)
    os.makedirs(os.path.join(OUT,"cambios"),exist_ok=True);open(os.path.join(OUT,"cambios","index.html"),"w").write(pg)
cambios()
# ---------- datos abiertos ----------
res={"titulo":"Azarografía: el azar en las citas de la economía de México","url":URL,"fecha_datos":HOY,"version":M.get("version"),"tesis":TESIS,
 "cifras":[{"nombre":"razon_p90_p10_gemelos","valor":p9,"IC95":p9i,"n":G["n"],"unidad":"veces","metodo":"mediana de p90/p10 de las citas de los gemelos de cada artículo (10+ gemelos, 10+ años)","fuente":"OpenAlex"},
   {"nombre":"R2_lo_visible_al_publicar","valor":R2,"IC95":R2i,"n":G["n"],"escala":"log(1+citas)","metodo":G["nota"],"fuente":"OpenAlex"},
   {"nombre":"parte_de_citas_del_top1","valor":T1,"IC95":T1i,"n":CM["n"],"metodo":"suma de citas del 1% más citado / total","fuente":"OpenAlex"}],
 "veredicto":{"calibracion_global":VR.get("calibracion",{}).get("global"),"personas":VR.get("calibracion",{}).get("personas"),"conteo_trabajos":VR.get("conteo_trabajos"),"conteo_personas":VR.get("conteo_personas")},
 "limitaciones":LIMITES,"como_citar":CITA,"contacto":CONTACTO,"licencia_datos":"CC BY 4.0 (datos derivados y textos); OpenAlex CC0; código MIT","n_trabajos":N,"n_personas":NP,
 "enlaces":{"metodos":URL+"metodos/","metodos_md":URL+"metodos.md","trabajos_csv":URL+"datos/trabajos.csv","autores_csv":URL+"datos/autores.csv","diccionario":URL+"datos/diccionario.md","persona":URL+"a/{OpenAlex_author_id}/","trabajo":URL+"t/{OpenAlex_work_id}/","pulso":URL+"pulso/","llms":URL+"llms.txt","codigo":REPO}}
json.dump(res,open(os.path.join(OUT,"datos","resumen.json"),"w"),ensure_ascii=False,indent=1)
COLS_T=[("openalex_id","ID de OpenAlex del trabajo"),("doi","DOI (si existe)"),("titulo","título"),("anio","año de publicación"),("revista","revista o fuente"),("citas","citas en OpenAlex (máximo entre versiones fusionadas)"),
 ("percentil_justo","percentil frente a trabajos del mismo subcampo y año en todo OpenAlex (0–1; vacío si no aplica)"),("tema","tema del mapa (agrupación propia)"),("gemelos_n","número de gemelos (0 = sin 10 gemelos)"),("gemelos_p10","percentil 10 de citas de sus gemelos"),("gemelos_p50","mediana de citas de sus gemelos"),("gemelos_p90","percentil 90 de citas de sus gemelos"),
 ("supera_gemelos_pct","porcentaje de sus gemelos con menos citas"),("intervalo80_bajo","límite inferior del intervalo de predicción del 80 %"),("intervalo80_alto","límite superior"),("veredicto","encima / dentro / debajo / pronto (menos de 3 años) / sin_info (rango demasiado amplio) / sin_gemelos"),("autores_openalex","IDs de autor separados por |"),("url","página del trabajo")]
VN={"e":"encima","i":"dentro","b":"debajo","p":"pronto","n":"sin_info","s":"sin_gemelos"}
with open(os.path.join(OUT,"datos","trabajos.csv"),"w",newline="") as fh:
    w=csv.writer(fh);w.writerow([c for c,_ in COLS_T])
    for n,nd in enumerate(D["nodes"]):
        v=VT["w"].get(nd[9]);gl=g["l"][n]>=0
        w.writerow([nd[9],nd[8] or "",nd[0],nd[1],nd[2] or "",nd[4],nd[7] if nd[7]>=0 else "",D["clT"][0][D["ct"][n]],g["n"][n] if gl else 0,g["p10"][n] if gl else "",g["p50"][n] if gl else "",g["p90"][n] if gl else "",round(100*g["pct"][n]) if gl else "",
                    v[1] if v else "",v[2] if v else "",VN.get(v[0],"") if v else "sin_gemelos","|".join(D["auth"][a][0] for a in nd[6]),URL+"t/"+nd[9]+"/"])
COLS_A=[("openalex_id","ID principal de OpenAlex de la persona"),("ids_openalex","todos sus IDs fusionados, separados por |"),("nombre","nombre"),("orcid","ORCID (si OpenAlex lo tiene)"),("instituciones","instituciones principales"),("trabajos","trabajos en el mapa"),("citas","suma de citas"),
 ("veredicto","encima / dentro / debajo / pronto"),("suma_obs","suma de citas de trabajos con 3 años o más"),("intervalo80_bajo","límite inferior del intervalo del 80 % de esa suma"),("intervalo80_alto","límite superior"),("trabajos_3anios","trabajos con 3 años o más y gemelos"),("superan_gemelo_mediano","de esos, cuántos superan a su gemelo mediano"),("url","página de la persona")]
with open(os.path.join(OUT,"datos","autores.csv"),"w",newline="") as fh:
    w=csv.writer(fh);w.writerow([c for c,_ in COLS_A])
    for p,P in enumerate(D["P"]):
        ws=aw.get(p,[]);v=VT["p"].get(AID[p]) or {}
        w.writerow([AID[p],"|".join(D["auth"][a][0] for a in P[1]),P[0],P[2] or "","|".join(D["inst"][i][1] for i in P[5][:3]),len(ws),sum(D["nodes"][n][4] for n in ws),v.get("v","pronto"),v.get("obs",""),v.get("lo",""),v.get("hi",""),v.get("n3",""),v.get("ganan",""),URL+"a/"+AID[p]+"/"])
dic="# Diccionario de variables · Azarografía\n\nLicencia de los datos derivados: CC BY 4.0. Fuente: OpenAlex (CC0). Datos al "+HOY+".\n\n## datos/trabajos.csv (una fila por trabajo)\n\n| Variable | Descripción |\n|---|---|\n"+"".join(f"| {c} | {d} |\n" for c,d in COLS_T)+"\n## datos/autores.csv (una fila por persona)\n\n| Variable | Descripción |\n|---|---|\n"+"".join(f"| {c} | {d} |\n" for c,d in COLS_A)+"\nGemelos: trabajos iguales en lo que se ve al publicar (5 niveles; ver /metodos/#gemelos). Veredicto e intervalo: ver /metodos/#veredicto.\n"
open(os.path.join(OUT,"datos","diccionario.md"),"w").write(dic)
# ---------- llms.txt y llms-full.txt ----------
llms=f"""# Azarografía

> {TESIS}

Mapa abierto de la economía hecha en México: {F(N)} trabajos y {F(NP)} personas (OpenAlex, {HOY}). Mide cuánto de las citas se anticipa al publicar.

## Cifras principales
"""+"".join(f"- {c}\n" for c in CIFRAS)+"""
## Limitaciones
"""+"".join(f"- {l}\n" for l in LIMITES)+f"""
## Cómo citar
{CITA}.

Artículo (v2.0, preregistrado; mil vidas paralelas y veredictos recalibrados): Montiel, M. (2026). Un mundo sin diferencias reproduce gran parte de la desigualdad de citas, pero no quién se queda arriba: evidencia preregistrada de la economía hecha en México. Zenodo. https://doi.org/10.5281/zenodo.24900946. Datos: base Hecho en México ({F(N)} trabajos y {F(NP)} personas).

Contacto: {CONTACTO} (también para ejercer derechos ARCO). Datos derivados y textos: CC BY 4.0. Código: MIT. Fuente: OpenAlex (CC0).

## Documentación
- [Métodos]({URL}metodos/): gemelos, R², pruebas y calibración ([Markdown({URL}metodos.md))
- [Resumen en JSON]({URL}datos/resumen.json): cifras con n, IC, método y fuente
- [Diccionario de variables]({URL}datos/diccionario.md)

## Datos
- [Trabajos (CSV)]({URL}datos/trabajos.csv): citas, gemelos, intervalo del 80 % y veredicto
- [Autores (CSV)]({URL}datos/autores.csv): trabajos, citas y veredicto
- [Cambios]({URL}cambios/): versiones (vigente: {VERSION})
- [Pulso]({URL}pulso/): actividad mes por mes ([JSON]({URL}datos/pulso.json))

## Páginas por persona y trabajo
- Persona: {URL}a/{{ID de autor de OpenAlex}}/ (ejemplo: {URL}a/A5012948694/)
- Trabajo: {URL}t/{{ID de trabajo de OpenAlex}}/ (ejemplo: {URL}t/{D['nodes'][0][9]}/)

## Optional
- [Texto completo para agentes]({URL}llms-full.txt)
- [Código y datos]({REPO})
"""
open(os.path.join(OUT,"llms.txt"),"w").write(llms)
# ---------- /metodos.md e /index.md (metodos.md se rehace con el texto prerenderizado si prerender.py corrió) ----------
idx_md=f"# Azarografía: el azar en las citas de la economía de México\n\n{TESIS}\n\n"+"".join(f"- {c}\n" for c in CIFRAS)+f"\n{F(N)} trabajos y {F(NP)} personas de la economía de México.\n\nMétodos: {URL}metodos/ · Pulso: {URL}pulso/ · Datos: {URL}datos/resumen.json\n"
open(os.path.join(OUT,"index.md"),"w").write(idx_md)
mt=os.path.join(OUT,"metodos.md")
if not os.path.exists(mt): open(mt,"w").write("# Métodos · Azarografía\n\n"+TESIS+"\n\n"+"".join(f"- {c}\n" for c in CIFRAS)+"\n## Limitaciones\n\n"+"".join(f"- {l}\n" for l in LIMITES)+"\n(Texto completo: se genera con analisis/prerender.py.)\n")
full=llms+"\n---\n\n"+open(mt).read()+"\n---\n\n"+(open(os.path.join(OUT,"pulso.md")).read() if os.path.exists(os.path.join(OUT,"pulso.md")) else "")+"\n---\n\n"+dic
open(os.path.join(OUT,"llms-full.txt"),"w").write(full)
# ---------- robots.txt y sitemaps ----------
BOTS=["GPTBot","OAI-SearchBot","ChatGPT-User","ClaudeBot","Claude-User","Claude-SearchBot","anthropic-ai","PerplexityBot","Perplexity-User","Google-Extended","Googlebot","Bingbot","Applebot","Applebot-Extended","CCBot","Meta-ExternalAgent","Amazonbot","DuckAssistBot","cohere-ai","MistralAI-User","YouBot"]
rob="# Azarografía: datos abiertos. Bienvenidos buscadores y agentes de IA (ver /llms.txt).\n"+"".join(f"User-agent: {b}\nAllow: /\n\n" for b in BOTS)+"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: "+URL+"sitemap.xml\n"
open(os.path.join(OUT,"robots.txt"),"w").write(rob)
def smap(urls):
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+"".join(f'<url><loc>{E(u)}</loc><lastmod>{HOY}</lastmod><xhtml:link rel="alternate" hreflang="es-MX" href="{E(u)}"/></url>\n' for u in urls)+'</urlset>\n'
grupos={"paginas":[URL,URL+"metodos/",URL+"pulso/",URL+"cambios/"],"personas":[URL+"a/"+AID[p]+"/" for p in range(NP) if persona_ok(p)],"trabajos":[URL+"t/"+D["nodes"][n][9]+"/" for n in range(N) if trabajo_ok(n)]}
for f in glob.glob(os.path.join(OUT,"sitemap*.xml")): os.remove(f)
partes=[]
for nm_,us in grupos.items():
    for k in range(0,len(us),50000):
        fn=f"sitemap-{nm_}-{k//50000+1}.xml";open(os.path.join(OUT,fn),"w").write(smap(us[k:k+50000]));partes.append(fn)
open(os.path.join(OUT,"sitemap.xml"),"w").write('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"".join(f"<sitemap><loc>{URL}{p}</loc><lastmod>{HOY}</lastmod></sitemap>\n" for p in partes)+"</sitemapindex>\n")
nfiles=sum(len(fs) for _,_,fs in os.walk(OUT));peso=sum(os.path.getsize(os.path.join(r,f)) for r,_,fs in os.walk(OUT) for f in fs)
print(json.dumps({"paginas_a_estaticas_con_resumen":n_a,"fragmentos":2*NSH,"sitemaps":partes,"urls":{k:len(v) for k,v in grupos.items()},"archivos_sitio":nfiles,"peso_MB":round(peso/1e6,1)},ensure_ascii=False))
