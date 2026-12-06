"""Registro de cambios. CHANGELOG.md se escribe a mano (Keep a Changelog) y NO se sobrescribe.
Este script solo anota, bajo «[Sin publicar] → Cambiado», las actualizaciones de datos que registra actualizar.py en cambios.json
(una línea por actualización, sin repetir). Para publicar una versión: mover «Sin publicar» a «[X.Y.Z] - fecha» y subir VERSION."""
import json,os,re
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C=json.load(open(os.path.join(B,"cambios.json")));p=os.path.join(B,"CHANGELOG.md");t=open(p).read()
nuevas=[f"- {c['cambios'].strip()} ({c['fecha']})" for c in C if c["cambios"].startswith("Actualización de datos")]
m=re.search(r"## \[Sin publicar\]\n(.*?)(?=\n## \[)",t,re.S);bloque=m.group(1)
añadir=[l for l in nuevas if l not in t]
if añadir:
    if "### Cambiado" not in bloque: bloque=bloque.rstrip("\n")+"\n\n### Cambiado\n"
    bloque=bloque.rstrip("\n")+"\n"+"\n".join(añadir)+"\n"
    t=t.replace(m.group(0),"## [Sin publicar]\n"+bloque,1);open(p,"w").write(t)
print("CHANGELOG.md:",len(añadir),"líneas nuevas en «Sin publicar»")
