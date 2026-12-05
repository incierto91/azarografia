"""Capa local de correcciones (correcciones.json en la raíz). La aplican descarga/construir.py y analisis/personas.py.
Formato (todas las listas pueden estar vacías):
{
 "excluir_trabajos":  [{"work":"W…","motivo":"…","reporte":12}],            # fuera del universo
 "quitar_autoria":    [{"autor":"A…","work":"W…","motivo":"…"}],            # ese trabajo no es de esa persona
 "agregar_trabajos":  [{"work":"W…","motivo":"…"}],                        # actualizar.py los descarga por ID
 "fusionar_autores":  [{"autores":["A…","A…"],"motivo":"…"}],               # misma persona (regla M, confianza alta)
 "no_fusionar":       [{"autores":["A…","A…"],"motivo":"…"}],               # bloquea fusiones automáticas
 "institucion":       [{"autor":"A…","institucion":"I…","motivo":"…"}]      # institución principal a mostrar
}"""
import json,os
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","correcciones.json")
VACIO={"excluir_trabajos":[],"quitar_autoria":[],"agregar_trabajos":[],"fusionar_autores":[],"no_fusionar":[],"institucion":[]}
def cargar():
    C=dict(VACIO)
    if os.path.exists(P): C.update(json.load(open(P)))
    for k,v in C.items():
        if k in VACIO and not isinstance(v,list): raise SystemExit("correcciones.json: '"+k+"' debe ser lista")
    return C
def sid(x): return (x or "").split("/")[-1]
def aplicar_universo(W):
    """Quita trabajos excluidos y autorías ajenas. Devuelve (W, resumen)."""
    C=cargar(); ex={sid(x["work"]) for x in C["excluir_trabajos"]}
    qa={(sid(x["autor"]),sid(x["work"])) for x in C["quitar_autoria"]}
    n0=len(W); W=[w for w in W if sid(w["id"]) not in ex]; nq=0
    for w in W:
        k=len(w["authorships"]); w["authorships"]=[a for a in w["authorships"] if (sid(a["author"].get("id")),sid(w["id"])) not in qa]; nq+=k-len(w["authorships"])
    return W,{"trabajos_excluidos":n0-len(W),"autorias_quitadas":nq}
