"""Convierte reportes de usuarios en propuestas de corrección para revisión manual. Nunca modifica correcciones.json.
Uso:  python3 analisis/reportes.py reportes.json        (exportado con wrangler o con GET /api/admin/reportes)
Salida: correcciones_propuestas.json en la raíz; cópialas a correcciones.json solo después de revisarlas."""
import json,sys,re,os
R=json.load(open(sys.argv[1])); B=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..")
P={"excluir_trabajos":[],"quitar_autoria":[],"agregar_trabajos":[],"fusionar_autores":[],"no_fusionar":[],"institucion":[],"sin_accion_automatica":[]}
for r in R:
    au=r["autores"].split(",");ref=r.get("referencia") or "";base={"reporte":r["id"],"motivo":(r.get("detalle") or "")[:200]}
    if r["tipo"]=="articulo_ajeno" and r.get("work"):
        for a in au: P["quitar_autoria"].append({"autor":a,"work":r["work"],**base})
    elif r["tipo"]=="falta_articulo":
        m=re.search(r"W\d{5,12}",ref) or None
        if m: P["agregar_trabajos"].append({"work":m.group(0),**base})
        else: P["sin_accion_automatica"].append({**r,"nota":"buscar el W de OpenAlex a partir del DOI o título: "+ref})
    elif r["tipo"]=="perfil_duplicado":
        otros=re.findall(r"A\d{5,12}",ref)
        if otros: P["fusionar_autores"].append({"autores":au+otros,**base})
        else: P["sin_accion_automatica"].append({**r,"nota":"falta el ID del otro perfil"})
    elif r["tipo"]=="institucion_incorrecta":
        m=re.search(r"I\d{4,12}",ref)
        if m: P["institucion"].append({"autor":au[0],"institucion":m.group(0),**base})
        else: P["sin_accion_automatica"].append({**r,"nota":"falta el ID de institución (I…) de OpenAlex/ROR"})
json.dump(P,open(os.path.join(B,"correcciones_propuestas.json"),"w"),ensure_ascii=False,indent=1)
print({k:len(v) for k,v in P.items()})
