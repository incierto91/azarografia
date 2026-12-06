"""Correos en MODO PRUEBA: genera vistas previas HTML (nada se envía). El envío real espera la aprobación de Mauricio
(servicio propuesto: Cloudflare Email Service desde el mismo Worker; ver MANTENIMIENTO.md §18).
  python3 correos.py avisos [AID ...]   → correos_prueba/te_citaron_<AID>.html (por omisión, 2 ejemplos)
  python3 correos.py boletin            → correos_prueba/boletin_<fecha>.html (semanal: cambios.json + dato del pulso + captura + enlaces)
  python3 correos.py --enviar ...       → se niega: MODO PRUEBA"""
import json,os,sys,datetime,html
B=os.path.abspath(os.path.join(os.path.dirname(__file__),".."));sys.path.insert(0,B);import campo as CP
if "--enviar" in sys.argv: raise SystemExit("MODO PRUEBA: el envío real espera la aprobación de Mauricio (servicio y remitente). No se envió nada.")
OUT=os.path.join(B,"correos_prueba");os.makedirs(OUT,exist_ok=True);URL=CP.URL;E=lambda s:html.escape(str(s));F=lambda n:f"{int(n):,}"
CONTACTO=CP.CFG.get("contacto") or "montiel.caos@gmail.com"
MESES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];nm=lambda m:MESES[int(m[5:])-1]+" de "+m[:4]
FR={"encima":"por encima de lo que se podía anticipar al publicar","dentro":"dentro de lo que se podía anticipar al publicar","debajo":"por debajo de lo que se podía anticipar al publicar"}
def marco(titulo,pre,cuerpo,lista):
    baja=f"{URL}api/baja?t={{{{TOKEN_BAJA}}}}"+(f"&lista={lista}" if lista else "")
    return f"""<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{E(titulo)}</title></head>
<body style="margin:0;background:#f3f1ea"><span style="display:none">{E(pre)}</span><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:580px;background:#fbfaf6;border-radius:8px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 28px 8px;font:600 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.14em;color:#b0302a">AZAROGRAFÍA</td></tr>
<tr><td style="padding:0 28px 24px;font:16px/1.55 Georgia,serif;color:#1c1d21">{cuerpo}</td></tr>
<tr><td style="padding:16px 28px 26px;border-top:1px solid #e4e0d4;font:12px/1.5 Helvetica,Arial,sans-serif;color:#80838d">Recibes esto porque lo pediste con doble confirmación. <a href="{baja}" style="color:#80838d">Darte de baja en un clic</a> · <a href="{URL}metodos/#privacidad" style="color:#80838d">Aviso de privacidad</a> · Contacto: {E(CONTACTO)}<br>Datos de OpenAlex (CC0). Las citas no miden calidad ni mérito.</td></tr></table></td></tr></table></body></html>"""
def aviso(aid):
    A=json.load(open(os.path.join(B,"datos","avisos_mes.json")));P=A["personas"].get(aid)
    if not P: return None
    m=A["mes"];v=P.get("veredicto") or {};vv=v.get("v")
    filas="".join(f'<tr><td style="padding:6px 0;border-bottom:1px solid #eee;font:14px/1.4 Georgia,serif">«{E(c["trabajo"][:110])}»<br><span style="font:12px Helvetica,Arial,sans-serif;color:#6b6e78">citado desde {E(c["institucion"] or "institución sin dato")}{", "+E(c["pais"]) if c["pais"] else ""} · {E(c["fecha"])}</span></td></tr>' for c in P["citas"][:12])
    if vv in FR: ver=f'<p>Tu veredicto actualizado: tus {v["n3"]} trabajos con 3 años o más suman {F(v["obs"])} citas, {FR[vv]} (intervalo del 80 %: {F(v["lo"])}–{F(v["hi"])}). {v["ganan"]} de {v["n3"]} superan a su gemelo mediano.</p>' if vv!="debajo" else f'<p>{v["ganan"]} de tus {v["n3"]} trabajos con 3 años o más superan a su gemelo mediano. En conjunto, tus citas quedaron {FR[vv]} ({F(v["lo"])}–{F(v["hi"])}); el rango se recalcula cada mes.</p>'
    else: ver='<p>Tu veredicto: todavía es pronto (hacen falta 3 trabajos con 3 años o más).</p>'
    col=""
    if P.get("colab_nuevos"):
        D=json.load(open(os.path.join(B,"datos","sitio_datos.json")));nom={D["auth"][p[1][0]][0]:p[0] for p in D["P"]}
        col='<p>Posibles colaboradores nuevos este mes: '+", ".join(E(nom.get(a,a)) for a in P["colab_nuevos"])+'.</p>'
    cuerpo=(f'<p style="font-size:22px;line-height:1.3;margin:0 0 14px">Te citaron {F(P["n"])} {"vez" if P["n"]==1 else "veces"} en {nm(m)}</p><p>Hola, {E(P["nombre"].split()[0])}. Estas son las citas nuevas a tus trabajos que aparecieron en OpenAlex con fecha de {nm(m)}{" (mes provisional: pueden llegar más)" if A.get("provisional") else ""}:</p>'
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0">{filas}</table>{"<p style=\"font-size:13px;color:#6b6e78\">y "+F(P["n"]-12)+" más.</p>" if P["n"]>12 else ""}'
            f'{ver}{col}<p><a href="{URL}a/{aid}/" style="display:inline-block;background:#1c1d21;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font:600 14px Helvetica,Arial,sans-serif">Ver tu red y tu perfil</a></p>'
            '<p style="font-size:14px;color:#4a4d57">Recuerda: lo que se ve al publicar explica apenas un tercio de las citas (escala log); el resto queda sin explicar: mezcla azar con lo que no se ve al publicar.</p>')
    h=marco(f"Te citaron en {nm(m)} · Azarografía",f"{P['n']} citas nuevas a tus trabajos en {nm(m)}",cuerpo,"citas")
    f=os.path.join(OUT,f"te_citaron_{aid}.html");open(f,"w").write(h);return f
def boletin():
    C=json.load(open(os.path.join(B,"cambios.json")));PU=json.load(open(os.path.join(B,"datos","pulso.json")));hoy=datetime.date.today()
    rec=[c for c in C if (hoy-datetime.date.fromisoformat(c["fecha"])).days<=7] or C[:1]
    ms=[m for m in PU["meses"] if not m["provisional"]];m=ms[-1]
    cam="".join(f'<li style="margin:0 0 8px">{E(c["cambios"])}</li>' for c in rec)
    cuerpo=(f'<p style="font-size:22px;line-height:1.3;margin:0 0 14px">Lo nuevo esta semana</p><ul style="padding-left:18px;margin:0 0 16px">{cam}</ul>'
            f'<p style="font:600 11px Helvetica,Arial,sans-serif;letter-spacing:.1em;color:#b0302a;margin:20px 0 6px">EL DATO DEL PULSO</p><p>En {nm(m["mes"])} llegaron {F(m["trabajos_nuevos"])} trabajos nuevos y {F(m["personas_nuevas"])} personas nuevas a la red, y los trabajos del mapa recibieron {F(m["citas"])} citas. El tema con más actividad fue «{E(m["temas"][0]["tema"])}».</p>'
            f'<p><a href="{URL}pulso/"><img src="{URL}{m["imagen"]}" width="524" alt="La red de {nm(m["mes"])}: trabajos citados ese mes en ámbar y trabajos nuevos en rojo" style="width:100%;height:auto;border-radius:6px;display:block"></a></p>'
            f'<p><a href="{URL}pulso/" style="color:#1d4f91">El pulso del mes</a> · <a href="{URL}metodos/" style="color:#1d4f91">Métodos</a> · <a href="{URL}" style="color:#1d4f91">Buscarte en la red</a> · <a href="{CP.CFG.get("repo_url","")}" style="color:#1d4f91">Código y datos</a></p>'
            f'<p style="font-size:13px;color:#6b6e78">Fuente: {E(PU["fuente"])}. Descriptivo: no anticipa quién será citado.</p>')
    h=marco("Novedades de Azarografía","Qué mejoró esta semana y el dato del pulso",cuerpo,"novedades");f=os.path.join(OUT,f"boletin_{hoy.isoformat()}.html");open(f,"w").write(h);return f
if __name__=="__main__":
    a=[x for x in sys.argv[1:] if not x.startswith("-")]
    if not a or a[0]=="avisos":
        ids=a[1:] or ["A5012948694","A5053746230"];print([aviso(i) for i in ids])
    if not a or a[0]=="boletin": print(boletin())
