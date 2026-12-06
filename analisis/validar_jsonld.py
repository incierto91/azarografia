"""Validador propio y sin dependencias de los bloques JSON-LD (schema.org) del sitio.
Revisa: JSON válido, @context schema.org, tipos conocidos, propiedades obligatorias por tipo, URL absolutas https,
licencia CC BY 4.0 en Dataset, y que Person tenga sameAs (OpenAlex/ORCID) y ScholarlyArticle su DOI cuando existe.
Uso: python3 validar_jsonld.py archivo.html [...]   (o importar validar_html)"""
import json,re,sys
REQ={"WebSite":["name","url"],"Organization":["name","url"],"Dataset":["name","description","url","license","creator","variableMeasured","temporalCoverage","distribution","dateModified","inLanguage"],
     "Person":["name","url","sameAs"],"ScholarlyArticle":["headline","url","datePublished","author","sameAs"],"DataDownload":["contentUrl","encodingFormat"],
     "PropertyValue":["name"],"WebPage":["name","url"],"Periodical":["name"],"InteractionCounter":["interactionType","userInteractionCount"],"CreativeWork":["name"],"Place":["name"],"BreadcrumbList":["itemListElement"],"ListItem":["position","name","item"],"SearchAction":["target"],"EntryPoint":["urlTemplate"]}
def _urls(o,path=""):
    if isinstance(o,dict):
        for k,v in o.items():
            if k in("url","@id","contentUrl","license","sameAs","identifier","interactionType") : 
                for u in (v if isinstance(v,list) else [v]):
                    if isinstance(u,str): yield path+"."+k,u
            yield from _urls(v,path+"."+k)
    elif isinstance(o,list):
        for i,v in enumerate(o): yield from _urls(v,f"{path}[{i}]")
def _nodos(o):
    if isinstance(o,dict):
        if "@type" in o: yield o
        for v in o.values(): yield from _nodos(v)
    elif isinstance(o,list):
        for v in o: yield from _nodos(v)
def validar_obj(d):
    E=[]
    if d.get("@context") not in ("https://schema.org","https://schema.org/","http://schema.org"): E.append("@context no es schema.org")
    tipos=[];raiz=[id(x) for x in (d.get("@graph") or [d])]
    for n in _nodos(d):
        t=n["@type"];t=t[0] if isinstance(t,list) else t;tipos.append(t)
        if t not in REQ: E.append(f"tipo desconocido {t}");continue
        if id(n) not in raiz:   # nodos anidados (autor, afiliación, creador): basta el nombre
            if not n.get("name") and t not in("DataDownload","InteractionCounter","SearchAction","EntryPoint"): E.append(f"{t} anidado sin «name»")
            for k in (REQ[t] if t in("DataDownload","InteractionCounter","PropertyValue","SearchAction","EntryPoint") else []):
                if n.get(k) in (None,"",[]): E.append(f"{t} sin «{k}»")
            continue
        for k in REQ[t]:
            if n.get(k) in (None,"",[]): E.append(f"{t} sin «{k}»")
        if t=="Dataset":
            if "creativecommons.org/licenses/by/4.0" not in str(n.get("license","")): E.append("Dataset sin licencia CC BY 4.0")
            if not re.match(r"^\d{4}(-\d{2})?(-\d{2})?/\d{4}(-\d{2})?(-\d{2})?$",str(n.get("temporalCoverage",""))): E.append("temporalCoverage no es un intervalo ISO 8601")
            if not all(isinstance(v,dict) and v.get("@type")=="PropertyValue" for v in n.get("variableMeasured",[])): E.append("variableMeasured debe ser PropertyValue")
        if t=="Dataset" and not any("orcid.org" in str(c.get("sameAs","")) for c in (n.get("creator") if isinstance(n.get("creator"),list) else [n.get("creator") or {}])): E.append("Dataset: el creador no enlaza su ORCID")
        if t=="Person" and not any(("openalex.org" in s or "orcid.org" in s) for s in (n.get("sameAs") or [])): E.append("Person sin sameAs a OpenAlex u ORCID")
        if t=="ScholarlyArticle" and "identifier" in n and not str(n["identifier"]).startswith("https://doi.org/10."): E.append("identifier de ScholarlyArticle no es un DOI")
    for p,u in _urls(d):
        if p.endswith("interactionType"): continue
        if not u.startswith("https://"): E.append(f"URL no absoluta/https en {p}: {u[:60]}")
    return tipos,E
def validar_html(h):
    bl=re.findall(r'<script type="application/ld\+json">(.*?)</script>',h,re.S)
    if not bl: return [],["sin JSON-LD"]
    T=[];E=[]
    for b in bl:
        try: d=json.loads(b)
        except Exception as e: E.append(f"JSON-LD inválido: {e}");continue
        t,e=validar_obj(d);T+=t;E+=e
    return T,E
if __name__=="__main__":
    mal=0
    for f in sys.argv[1:]:
        t,e=validar_html(open(f).read());print(f,sorted(set(t)),"OK" if not e else e[:5]);mal+=bool(e)
    sys.exit(1 if mal else 0)
