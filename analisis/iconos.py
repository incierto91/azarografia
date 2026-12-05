"""Tres opciones de ícono para la app (PWA): motivo abstracto de la red de citas (núcleo brillante y pocos haces o nodos).
Sin texto. Trazos y nodos gruesos para leerse a 48 px. Todo el motivo dentro del círculo seguro de 80 % (radio 205 de 512).
Escribe web/iconos/opcion_{a,b,c}.svg (fondo completo, sirve como maskable) y opcion_{a,b,c}_any.svg (esquinas redondeadas)."""
import math,os
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(B,"iconos_opciones");os.makedirs(OUT,exist_ok=True)
FONDO='<defs><radialGradient id="bg" cx="50%" cy="46%" r="70%"><stop offset="0" stop-color="#16233b"/><stop offset=".6" stop-color="#0a1120"/><stop offset="1" stop-color="#05080f"/></radialGradient>'
NUC='<radialGradient id="nuc" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffaf0"/><stop offset=".35" stop-color="#ffe2a0"/><stop offset=".7" stop-color="#e8b45c" stop-opacity=".55"/><stop offset="1" stop-color="#e8b45c" stop-opacity="0"/></radialGradient>'
def svg(cuerpo,defs="",redondo=False):
    clip='<clipPath id="r"><rect width="512" height="512" rx="112"/></clipPath>' if redondo else ""
    g0,g1=('<g clip-path="url(#r)">','</g>') if redondo else ("","")
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{FONDO}{NUC}{defs}{clip}</defs>{g0}<rect width="512" height="512" fill="url(#bg)"/>{cuerpo}{g1}</svg>'
C=(256,256)
def pol(r,a): return C[0]+r*math.cos(math.radians(a)),C[1]+r*math.sin(math.radians(a))
# A · Núcleo: 5 haces curvos que salen del núcleo hacia 5 nodos (oro → turquesa)
def opcion_a():
    cols=["#7fd6c8","#8fb0d6","#7fd6c8","#d8c79e","#93bfd6"];angs=[-90,-18,54,126,198];rs=[168,176,160,172,166];d="";defs=""
    for i,(a,r,c) in enumerate(zip(angs,rs,cols)):
        x,y=pol(r,a);cx,cy=pol(r*0.62,a+24)
        defs+=f'<linearGradient id="h{i}" gradientUnits="userSpaceOnUse" x1="256" y1="256" x2="{x:.0f}" y2="{y:.0f}"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="{c}"/></linearGradient>'
        d+=f'<path d="M256 256 Q{cx:.0f} {cy:.0f} {x:.0f} {y:.0f}" stroke="url(#h{i})" stroke-width="26" stroke-linecap="round" fill="none" opacity=".95"/>'
        d+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{34 if i%2==0 else 28}" fill="{c}"/>'
    d+='<circle cx="256" cy="256" r="104" fill="url(#nuc)"/><circle cx="256" cy="256" r="52" fill="#fff3d6"/>'
    return d,defs
# B · Constelación: núcleo y 6 nodos con enlaces rectos gruesos, asimétrica (como un trozo de la red)
def opcion_b():
    N=[(256,256,52,"#fff1cf"),(150,170,28,"#7fd6c8"),(372,150,32,"#8fb0d6"),(392,310,26,"#7fd6c8"),(300,400,30,"#d8c79e"),(146,350,24,"#93bfd6"),(220,118,20,"#d8c79e")]
    L=[(0,1),(0,2),(0,3),(0,4),(0,5),(1,6),(2,3),(4,5)];d=""
    for a,b in L:
        xa,ya=N[a][:2];xb,yb=N[b][:2];w=20 if a==0 else 12;op=.9 if a==0 else .55
        d+=f'<line x1="{xa}" y1="{ya}" x2="{xb}" y2="{yb}" stroke="#ffd98a" stroke-opacity="{op}" stroke-width="{w}" stroke-linecap="round"/>'
    d+='<circle cx="256" cy="256" r="122" fill="url(#nuc)"/>'
    for x,y,r,c in N[1:]: d+=f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
    d+=f'<circle cx="256" cy="256" r="52" fill="#fff3d6"/>'
    return d,""
# C · Remolino: tres haces que giran desde el núcleo (como la red vista desde arriba), oro → turquesa
def opcion_c():
    d="";defs='<linearGradient id="hc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#7fd6c8"/></linearGradient>'
    for k in range(3):
        a0=k*120-90;pts=[pol(40+150*t,a0+120*t) for t in [i/12 for i in range(13)]]
        p="M"+" L".join(f"{x:.0f} {y:.0f}" for x,y in pts)
        d+=f'<path d="{p}" stroke="url(#hc)" stroke-width="{30}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
        x,y=pts[-1];d+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="26" fill="#7fd6c8"/>'
    d+='<circle cx="256" cy="256" r="112" fill="url(#nuc)"/><circle cx="256" cy="256" r="46" fill="#fff3d6"/>'
    return d,defs
for n,f in [("a",opcion_a),("b",opcion_b),("c",opcion_c)]:
    cuerpo,defs=f()
    open(os.path.join(OUT,f"opcion_{n}.svg"),"w").write(svg(cuerpo,defs))
    open(os.path.join(OUT,f"opcion_{n}_any.svg"),"w").write(svg(cuerpo,defs,True))
print("ok")
