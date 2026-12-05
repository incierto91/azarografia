"""Resumen semanal del buzón (quejas e ideas) agrupado por tema, para la rutina semanal.
Entrada: cloudflare/worker/buzon.json (modo local) o un JSON exportado de D1 (GET /api/admin/buzon con ADMIN_TOKEN).
Uso: python3 resumir_buzon.py [archivo.json] [--dias 7]  → imprime Markdown y lo guarda en ../borradores/buzon_AAAA-MM-DD.md
Agrupa por reglas de palabras clave (sin modelos ni dependencias); lo que no encaja queda en «Otros». El texto ya viene escapado."""
import json,os,sys,re,collections,datetime,html
B=os.path.abspath(os.path.join(os.path.dirname(__file__),".."))
args=[a for a in sys.argv[1:] if not a.startswith("--")];dias=int(sys.argv[sys.argv.index("--dias")+1]) if "--dias" in sys.argv else 7
src=args[0] if args and os.path.exists(args[0]) else os.path.join(B,"cloudflare","worker","buzon.json")
R=json.load(open(src)) if os.path.exists(src) else []
lim=(datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)-datetime.timedelta(days=dias)).isoformat()
R=[r for r in R if r.get("creado","")>=lim and r.get("tipo")!="__dias__"] if "--todo" not in sys.argv else R
TEMAS=[("Perfil, autoría o desambiguación",r"perfil|autor|nombre|homónim|fusion|duplicad|orcid|mi trabajo|no es mío|falta"),("Datos y citas",r"cita|dato|openalex|cifra|número|conteo|revista|afiliaci|instituci"),
 ("Método y tesis",r"azar|suerte|r²|r2|gemelo|método|modelo|veredicto|intervalo|causal|sesgo|calidad"),("Red 3D y diseño",r"red|3d|mapa|lento|móvil|celular|diseño|botón|color|carga|pantalla"),
 ("Correos y suscripción",r"correo|aviso|boletín|suscri|baja|spam"),("Privacidad",r"privacidad|borrar|dato personal|arco|eliminar")]
g=collections.defaultdict(list)
for r in R:
    t=html.unescape(r.get("texto","")).lower();tema=next((n for n,rx in TEMAS if re.search(rx,t)),"Otros");g[tema].append(r)
tip=collections.Counter(r.get("tipo") for r in R)
md=f"# Buzón: resumen de los últimos {dias} días ({datetime.date.today().isoformat()})\n\n{len(R)} mensajes · "+" · ".join(f"{k}: {v}" for k,v in tip.most_common())+"\n\n"
for n,_ in TEMAS+[("Otros","")]:
    if not g.get(n): continue
    md+=f"## {n} ({len(g[n])})\n\n"+"".join(f"- [{r.get('tipo')}] {html.unescape(r.get('texto',''))[:240].replace(chr(10),' ')}{' · responder a '+r['correo'] if r.get('correo') else ''} ({r.get('creado','')[:10]})\n" for r in g[n])+"\n"
os.makedirs(os.path.join(B,"borradores"),exist_ok=True);open(os.path.join(B,"borradores",f"buzon_{datetime.date.today().isoformat()}.md"),"w").write(md);print(md)
