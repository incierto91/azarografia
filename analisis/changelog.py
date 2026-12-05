"""Genera CHANGELOG.md a partir de cambios.json (lo corre actualizar.py; no se edita a mano)."""
import json,os
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C=json.load(open(os.path.join(B,"cambios.json")))
L=["# Registro de cambios","","Generado automáticamente desde `cambios.json` con `analisis/changelog.py`. No lo edites a mano.",""]
for c in C: L+=[f"## {c.get('version','')} · {c.get('fecha','')}","",c.get("cambios","").strip(),""]
open(os.path.join(B,"CHANGELOG.md"),"w").write("\n".join(L));print("CHANGELOG.md:",len(C),"entradas")
