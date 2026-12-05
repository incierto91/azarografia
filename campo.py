"""Parámetros del campo científico, del país y del sitio (config.json + configuracion/campos/<campo>.json + configuracion/paises/<pais>.json).
Todos los scripts del pipeline los leen de aquí; ninguno debe tener el campo ni el país escritos en el código.
Variables de entorno opcionales para pruebas: CAMPO, PAIS (sobrescriben config.json)."""
import json,os
RAIZ=os.path.dirname(os.path.abspath(__file__))
CFG=json.load(open(os.path.join(RAIZ,"config.json")))
CAMPO_ID=os.environ.get("CAMPO",CFG.get("campo","economia")); PAIS_ID=os.environ.get("PAIS",CFG.get("pais","mx"))
CAMPO=json.load(open(os.path.join(RAIZ,"configuracion","campos",CAMPO_ID+".json")))
PAIS=json.load(open(os.path.join(RAIZ,"configuracion","paises",PAIS_ID+".json")))
CC=PAIS["codigo"]                                   # código ISO de OpenAlex, p. ej. "MX"
FILTRO=CAMPO["filtro_openalex"]                     # p. ej. "primary_topic.field.id:20" o "primary_topic.subfield.id:2002"
FILTRO_PAIS="authorships.institutions.country_code:"+CC
def fmt(s):
    """Sustituye {pais}, {adj_f}, {campo}, {corto}… en un texto de configuración."""
    d=dict(pais=PAIS["nombre"],adj_f=PAIS["adj_f"],adj_fpl=PAIS["adj_fpl"],adj_mpl=PAIS["adj_mpl"],campo=CAMPO["nombre"],corto=CAMPO["corto"])
    return s.format(**d)
SITIO=dict(CFG.get("sitio",{}))
SITIO["subtitulo"]=fmt(SITIO.get("subtitulo",""))
SITIO["titulo"]=SITIO.get("titulo","{nombre}: {subtitulo}").format(nombre=SITIO.get("nombre",""),subtitulo=SITIO["subtitulo"])
_r=CFG.get("ruta","/"+CAMPO_ID+"/").strip("/");RUTA="/"+_r+"/" if _r else "/"
import os as _os
DOMINIO=(_os.environ.get("AZAR_DOMINIO") or CFG.get("dominio") or "https://azarografia.com").rstrip("/")
URL=CFG.get("url_sitio") or (DOMINIO+RUTA)
TEXTOS={k:fmt(v) for k,v in CAMPO.get("textos",{}).items()}
def subcampo_nombre(sid,corto=False):
    v=CAMPO.get("subcampos",{}).get(str(sid)); 
    return (v[1] if corto else v[0]) if v else None
def campo_respaldo(w):
    """Filtro del nivel campo para el percentil justo cuando el subcampo tiene n pequeña: el campo del propio trabajo (nunca mezcla campos)."""
    f=((w.get("primary_topic") or {}).get("field") or {}).get("id","")
    return "primary_topic.field.id:"+f.split("/")[-1] if f else FILTRO
def plantillas():
    """Valores que armar_sitio.py sustituye en web/ ({{...}}) al copiar al sitio."""
    P={"VERSION_SW":_os.environ.get("AZAR_VERSION_SW") or __import__("datetime").datetime.now().strftime("%Y%m%d%H%M"),"SITIO":SITIO.get("nombre",""),"TITULO":SITIO["titulo"],"SUBTITULO":SITIO["subtitulo"],"RED":TEXTOS.get("red",""),
       "CAMPO_PAIS":TEXTOS.get("campo_pais",""),"CAMPO_DE_PAIS":TEXTOS.get("campo_de_pais","la "+CAMPO["corto"]+" de "+PAIS["nombre"]),"CAMPO":CAMPO["nombre"],"CAMPO_CORTO":CAMPO["corto"],"PAIS":PAIS["nombre"],
       "PAIS_ADJ_F":PAIS["adj_f"],"PAIS_ADJ_FPL":PAIS["adj_fpl"],"PAIS_ADJ_MPL":PAIS["adj_mpl"],"PAIS_COD":CC,"LOCALE":PAIS.get("locale","es"),"URL":URL,"RUTA":RUTA}
    for k,v in P.items():
        if any(c in v for c in "\"'\\`<>"): raise SystemExit(f"config: el texto {k} no puede llevar comillas, < > ni \\: {v!r}")
    return P
