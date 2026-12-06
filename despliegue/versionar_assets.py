#!/usr/bin/env python3
"""Rompe la caché de borde de css/js: agrega ?v=<hash del contenido> a cada referencia local de los HTML del paquete de Pages
y a las plantillas de las Functions. Así un despliegue nuevo se ve de inmediato aunque la red de Cloudflare guarde horas el archivo viejo
(no se tiene permiso de «purgar caché»). Uso: versionar_assets.py <raiz del paquete> <carpeta de functions>"""
import hashlib,os,re,sys
raiz,fun=sys.argv[1:3]
H={}
def h(p):
    if p not in H: H[p]=hashlib.sha256(open(p,"rb").read()).hexdigest()[:8] if os.path.exists(p) else None
    return H[p]
REF=re.compile(r'((?:src|href)=")((?:https://azarografia\.com/)?(?!https?:|//|/api)[^"#?]+\.(?:js|css))(")')
def reescribir(p,txt):
    d=os.path.dirname(p)
    def f(m):
        ruta=m.group(2);rel=ruta.replace("https://azarografia.com/","")
        ab=os.path.join(raiz,rel.lstrip("/")) if (rel!=ruta or ruta.startswith("/")) else os.path.normpath(os.path.join(d,ruta))
        v=h(ab);return m.group(1)+ruta+"?v="+v+m.group(3) if v else m.group(0)
    return REF.sub(f,txt)
def guardar(p,t):
    os.unlink(p)   # rompe el enlace duro con sitio/ (el paquete se arma con cp -al)
    open(p,"w").write(t)
n=0
for dp,_,fs in os.walk(raiz):
    for f in fs:
        if f.endswith(".html"):
            p=os.path.join(dp,f);t=open(p).read();t2=reescribir(p,t)
            if t2!=t: guardar(p,t2);n+=1
# plantillas de las Functions: ${base}estilos.css y ${base}visita.js
for dp,_,fs in os.walk(fun):
    for f in fs:
        if f.endswith(".js"):
            p=os.path.join(dp,f);t=open(p).read();t2=t
            for a in ("estilos.css","visita.js"):
                v=h(os.path.join(raiz,a))
                if v: t2=re.sub(r'(\$\{base\}'+re.escape(a)+r')(")',r'\1?v='+v+r'\2',t2)
            if t2!=t: guardar(p,t2) if False else open(p,"w").write(t2)
print("assets versionados en",n,"páginas HTML")
