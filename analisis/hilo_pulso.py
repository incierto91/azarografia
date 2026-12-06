"""Borrador de hilo para X con el pulso del último mes completo (3–5 posts de ≤ 280 caracteres) y su imagen 1200×675.
Solo borrador: se publica únicamente con aprobación de Mauricio. Salida: ../borradores/hilo_pulso_AAAA-MM.md y .png"""
import json,os,sys
B=os.path.abspath(os.path.join(os.path.dirname(__file__),".."));sys.path.insert(0,B);import campo as CP
import matplotlib;matplotlib.use("Agg");import matplotlib.pyplot as plt,matplotlib.image as mpimg
PU=json.load(open(os.path.join(B,"datos","pulso.json")));ms=[m for m in PU["meses"] if not m["provisional"]];m=ms[-1];prev=ms[-2] if len(ms)>1 else None
MESES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];nm=MESES[int(m["mes"][5:])-1]+" de "+m["mes"][:4]
F=lambda n:f"{int(n):,}";URL=CP.URL
t=m["temas"][:3];pz=[p for p in m["paises_citantes"] if p[0]!="sin dato"][:3]
posts=[f"El pulso de {nm} en la economía hecha en México: {F(m['trabajos_nuevos'])} trabajos nuevos, {F(m['personas_nuevas'])} personas nuevas en la red y {F(m['citas'])} citas a trabajos del mapa. 🧵",
 f"Los temas con más actividad (trabajos nuevos + citas recibidas): "+"; ".join(f"{x['tema']} ({F(x['actividad'])})" for x in t)+".",
 f"¿Desde dónde los citaron? "+", ".join(f"{p[0]} ({F(p[1])})" for p in pz)+f". {F(m['citas_desde_mx'])} de los {F(m['trabajos_citantes'])} trabajos citantes tienen a México como país principal de sus autores.",
 "Es solo descripción: no anticipa quién será citado. Lo que se ve al publicar explica apenas un tercio de las citas (escala log); el resto queda sin explicar: mezcla azar con lo que no se ve al publicar.",
 f"Cada cifra con n y fuente (OpenAlex, CC0) y el historial por mes: {URL}pulso/"]
for p in posts: assert len(p)<=280,(len(p),p)
os.makedirs(os.path.join(B,"borradores"),exist_ok=True);base=os.path.join(B,"borradores",f"hilo_pulso_{m['mes']}")
open(base+".md","w").write(f"# Borrador de hilo para X · pulso de {nm}\n\nNO PUBLICAR sin aprobación de Mauricio. Imagen: {os.path.basename(base)}.png (va en el post 1).\n\n"+"".join(f"{k+1}/ ({len(p)} caracteres)\n{p}\n\n" for k,p in enumerate(posts)))
fig=plt.figure(figsize=(12,6.75),dpi=100);fig.patch.set_facecolor("#0b0d14");ax=fig.add_axes([0.38,0.04,0.6,0.92]);ax.imshow(mpimg.imread(os.path.join(B,m["imagen"].replace("datos/pulso_img","datos/pulso_img"))));ax.axis("off")
fig.text(0.04,0.86,"AZAROGRAFÍA · EL PULSO DEL MES",color="#e9dcb8",fontsize=13,family="DejaVu Sans")
fig.text(0.04,0.74,nm.capitalize(),color="white",fontsize=34,family="DejaVu Serif")
for k,(v,l) in enumerate([(F(m["trabajos_nuevos"]),"trabajos nuevos"),(F(m["personas_nuevas"]),"personas nuevas en la red"),(F(m["citas"]),"citas a trabajos del mapa")]):
    fig.text(0.04,0.56-k*0.15,v,color="#ffb35c",fontsize=36,family="DejaVu Serif");fig.text(0.04,0.51-k*0.15,l,color="#c8d0e4",fontsize=14,family="DejaVu Sans")
fig.text(0.04,0.06,"Fuente: OpenAlex (CC0). Descriptivo, no predice.\n"+URL.replace("https://","")+"pulso/",color="#8d97ae",fontsize=11,family="DejaVu Sans")
fig.savefig(base+".png",facecolor=fig.get_facecolor());print(base+".md",[len(p) for p in posts])
