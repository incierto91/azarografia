"""Imágenes y páginas para compartir por persona (X y Open Graph), estáticas, generadas en el pipeline.
  sitio/og/<id>.png      1200×630  (Open Graph: LinkedIn, Facebook, WhatsApp)
  sitio/og/x/<id>.png    1200×675  (twitter:image, summary_large_image, 16:9)
  sitio/a/<id>/index.html  metaetiquetas propias + salto a /#/a/<id> para personas
Subconjunto: personas con ≥3 trabajos o con dato tipo 1, ordenadas por citas, máximo OG_MAX (límite de 20 000 archivos de
Cloudflare Pages). El resto usa la imagen general (o la Pages Function, ver MANTENIMIENTO.md)."""
import json,os,sys,collections,math,html,textwrap,shutil
from PIL import Image,ImageDraw,ImageFont
B=os.path.dirname(os.path.abspath(__file__));R=os.path.join(B,"..")
sys.path.insert(0,R);import campo as CP
CFG=CP.CFG;BASE=CP.URL;RED=CP.TEXTOS.get("red","");SN=CP.SITIO.get("nombre","");TIT=CP.SITIO["titulo"];CORTO=CP.CAMPO["corto"]
OG_MAX=int(CFG.get("og_max",5000));IMG=CFG.get("imagenes_compartir") or {};IMGB=IMG.get("base","");IMGX=IMG.get("ext","jpg")
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(R,"sitio")
SOLO=sys.argv[2].split(",") if len(sys.argv)>2 else None
SOLO_STUBS=os.environ.get("OG_SOLO_STUBS")=="1"
D=json.load(open(os.path.join(R,"datos","sitio_datos.json")));nodes=D["nodes"];P=D["P"];hd=D["hd"];G=D.get("pjG",[]);pj=D.get("pj",[]);pjg=D.get("pjg",[])
INSTES=CP.PAIS.get("nombres_tarjeta",{})
def F(name,size,w):
    f=ImageFont.truetype(os.path.join(B,"fuentes_og",name+".ttf"),size)
    try: f.set_variation_by_axes([min(max(size,12),72) if name=="Literata" else min(max(size,14),32),w])
    except Exception: pass
    return f
aw=collections.defaultdict(list)
for n,nd in enumerate(nodes):
    for a in nd[6]: aw[a].append(n)
pw=[sorted({n for a in p[1] for n in aw[a]}) for p in P]
def fmt(x): return f"{x:,}".replace(",",",")
def trunc(s,n): return s if len(s)<=n else s[:n-1].rstrip()+"…"
def hd_text(k):
    h=hd[k]
    if h[0]==1:
        n=h[1];g=G[pjg[n]];return f"«{trunc(nodes[n][0],90)}» está entre el {h[2]}% de trabajos más citados del mundo en {g[0]}, {g[1]}.",f"Percentil por subcampo y año: {fmt(g[3])} trabajos comparados (OpenAlex)."
    tot=sum(nodes[n][4] for n in pw[k])
    if h[0]==2: return f"Sus trabajos suman {fmt(tot)} citas: más que el {h[1]}% de las personas con obra de {CORTO} en este mapa.",f"Comparación con {fmt(len(P))} personas; citas de OpenAlex."
    if h[0]==3: return f"{h[1]} coautores en la red de {RED}.","Coautorías dentro de los trabajos del mapa (OpenAlex)."
    return f"{h[1]} trabajo{'s' if h[1]!=1 else ''} de {CORTO} desde {h[2]}, parte de la red de {RED}.",f"Trabajos con afiliación {CP.PAIS['adj_f']} (OpenAlex)."
# fondo: mapa completo una sola vez
xy=D["p1"];X=xy[0::2];Y=xy[1::2];x0,x1,y0,y1=min(X),max(X),min(Y),max(Y)
def mapbase(W,H):
    im=Image.new("RGB",(W,H),(5,7,15));dr=ImageDraw.Draw(im,"RGBA")
    s=min((W-30)/(x1-x0),(H-30)/(y1-y0));ox=(W-s*(x1-x0))/2;oy=(H-s*(y1-y0))/2
    P_=lambda i:(ox+s*(X[i]-x0),oy+s*(Y[i]-y0))
    for i in range(len(X)):
        x,y=P_(i);dr.point((x,y),fill=(120,150,210,90))
    return im,P_
MAPS={}
def card(k,W,H):
    im=Image.new("RGB",(W,H),(251,250,246));dr=ImageDraw.Draw(im)
    mw,mh=380,H-120
    if (mw,mh) not in MAPS: MAPS[(mw,mh)]=mapbase(mw,mh)
    base,P_=MAPS[(mw,mh)];mp=base.copy();md=ImageDraw.Draw(mp,"RGBA")
    co=set()
    for n in pw[k]:
        for a in nodes[n][6]:
            for m in aw[a]: co.add(m)
    for m in co-set(pw[k]):
        x,y=P_(m);md.ellipse((x-1.6,y-1.6,x+1.6,y+1.6),fill=(90,200,140,200))
    for n in pw[k]:
        x,y=P_(n);r=3.2+min(5,math.log1p(nodes[n][4])*0.8);md.ellipse((x-r,y-r,x+r,y+r),fill=(255,80,140,235))
    im.paste(mp,(W-mw-40,60))
    L=56;tw=W-mw-40-L-40
    dr.text((L,58),(SN+" · "+RED).upper(),font=F("Inter",22,600),fill=(163,18,42))
    name=P[k][0];fs=64
    while dr.textlength(name,font=F("Literata",fs,700))>tw and fs>40: fs-=2
    dr.text((L,100),trunc(name,40),font=F("Literata",fs,700),fill=(20,20,24))
    ins=[D["inst"][i][1] for i in P[k][5][:1]];inst=INSTES.get(ins[0],ins[0]) if ins else ""
    dr.text((L,100+fs+14),trunc(inst,48),font=F("Inter",28,450),fill=(90,90,96))
    yy=100+fs+70;dr.line((L,yy,L+tw,yy),fill=(205,200,188),width=2);yy+=26
    def wrapd(t,fnt,maxl):
        lines=[];cur=""
        for wd in t.split():
            if dr.textlength((cur+" "+wd).strip(),font=fnt)<=tw: cur=(cur+" "+wd).strip()
            else: lines.append(cur);cur=wd
        lines.append(cur)
        if len(lines)>maxl:
            lines=lines[:maxl];l=lines[-1]
            while dr.textlength(l+"…",font=fnt)>tw: l=l[:-1]
            lines[-1]=l.rstrip(" ,;:")+"…"
        return lines
    h=hd[k]
    if h[0]==1:
        n=h[1];g=G[pjg[n]]
        f1=F("Literata",46,600)
        for ln in wrapd(f"Entre el {h[2]} % de trabajos más citados del mundo",f1,2): dr.text((L,yy),ln,font=f1,fill=(163,18,42));yy+=56
        yy+=6;f2=ImageFont.truetype(os.path.join(B,"fuentes_og","Literata.ttf"),30)
        try: f2.set_variation_by_axes([30,420])
        except Exception: pass
        for ln in wrapd("«"+nodes[n][0]+"»",f2,3): dr.text((L,yy),ln,font=f2,fill=(28,29,33));yy+=40
        meta=f"{g[0]} · {g[1]} · comparado con {fmt(g[3])} trabajos de ese subcampo y año"
    else:
        t,meta=hd_text(k);f1=F("Literata",42,500)
        for ln in wrapd(t,f1,4): dr.text((L,yy),ln,font=f1,fill=(28,29,33));yy+=54
    fm=F("Inter",21,400)
    for ln in wrapd(meta,fm,2): dr.text((L,yy+10),ln,font=fm,fill=(110,110,116));yy+=28
    foot=H-50
    fu=F("Inter",22,600);us=BASE.replace("https://","").rstrip("/")  # alineado a la derecha: X tapa la esquina inferior izquierda con el dominio
    dr.text((L+tw-dr.textlength(us,font=fu),foot),us,font=fu,fill=(31,95,168))
    dr.text((W-mw-40,foot),"Rosa: sus trabajos · verde: coautores",font=F("Inter",19,400),fill=(110,110,116))
    return im
def img(pid,x):
    """URL de la imagen para compartir: en R2 (imagenes_compartir.base, ego-red 3D de og3d.py, ?v= versión de datos) o PNG en Pages"""
    if IMGB:   # tarjeta 3D en R2 solo si ya se renderizó y subió (og_r2/og/<id>.jpg); si no, la imagen de la portada
        if os.path.exists(os.path.join(R,"og_r2","og",f"{pid}.{IMGX}")): return f"{IMGB}og/{'x/' if x else ''}{pid}.{IMGX}?v={VER}"
        return f"{BASE}og/portada.jpg"
    return f"{BASE}og/{'x/' if x else ''}{pid}.png"
import time as _t;VER=_t.strftime("%Y%m",_t.localtime(os.path.getmtime(os.path.join(R,"datos","universo.json"))))  # cambia con cada descarga mensual: X vuelve a pedir la imagen
def stub(k,pid,desc):
    nm=html.escape(P[k][0]);d=html.escape(desc);u=BASE+"a/"+pid+"/"
    t=f"{nm} · {html.escape(TIT)}"
    return f'''<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t}</title><meta name="description" content="{d}"><link rel="canonical" href="{u}">
<meta property="og:type" content="profile"><meta property="og:site_name" content="{html.escape(SN)}"><meta property="og:locale" content="{CP.PAIS.get('locale','es')}">
<meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:url" content="{u}">
<meta property="og:image" content="{img(pid,False)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="{"image/jpeg" if IMGB else "image/png"}">
<meta property="og:image:alt" content="Resumen gráfico de {nm}: {d}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{img(pid,True)}"><meta name="twitter:image:alt" content="Resumen gráfico de {nm}: {d}">
<script>location.replace("../../#/a/{pid}"+location.search)</script></head>
<body style="font:18px Georgia,serif;max-width:640px;margin:60px auto;padding:0 20px"><h1>{nm}</h1><p>{d}</p><p><a href="../../#/a/{pid}">Ver el perfil en el mapa</a></p></body></html>'''
def portada(W,H):
    im=Image.new("RGB",(W,H),(251,250,246));dr=ImageDraw.Draw(im);mw,mh=380,H-120
    if (mw,mh) not in MAPS: MAPS[(mw,mh)]=mapbase(mw,mh)
    im.paste(MAPS[(mw,mh)][0],(W-mw-40,60));L=56
    dr.text((L,58),(SN+" · "+RED).upper(),font=F("Inter",22,600),fill=(163,18,42))
    y=110
    dr.text((L,y),SN,font=F("Literata",72,700),fill=(20,20,24));y+=88
    for ln in textwrap.wrap(CP.SITIO["subtitulo"][:1].upper()+CP.SITIO["subtitulo"][1:],26)[:3]: dr.text((L,y),ln,font=F("Literata",44,600),fill=(163,18,42));y+=54
    y+=16
    for ln in ["Lo que se ve al publicar explica apenas","un tercio de las citas (escala log); el resto","queda sin explicar: mezcla azar con","lo que no se ve al publicar. Mapa de %s trabajos."%fmt(len(nodes))]: dr.text((L,y),ln,font=F("Literata",32,420),fill=(60,60,66));y+=42
    fu=F("Inter",22,600);us=BASE.replace("https://","").rstrip("/");dr.text((W-mw-80-dr.textlength(us,font=fu),H-50),us,font=fu,fill=(31,95,168))
    return im
def main():
    os.makedirs(os.path.join(OUT,"og","x"),exist_ok=True)
    json.dump({"img_base":"","img_base_r2":IMGB,"img_ext":IMGX,"img_v":VER,"titulo":TIT,"sitio":SN,"descripcion":f"Su lugar en el mapa abierto de {RED}, donde lo que se ve al publicar explica apenas un tercio de las citas (en escala logarítmica); el resto queda sin explicar: mezcla azar con lo que no se ve al publicar.","locale":CP.PAIS.get("locale","es")},open(os.path.join(OUT,"og","sitio.json"),"w"),ensure_ascii=False)
    portada(1200,630).save(os.path.join(OUT,"og","portada.png"),optimize=True);portada(1200,675).save(os.path.join(OUT,"og","x","portada.png"),optimize=True)
    tot=[sum(nodes[n][4] for n in w) for w in pw]
    cand=[k for k in range(len(P)) if len(pw[k])>=3 or hd[k][0]==1]
    cand.sort(key=lambda k:-tot[k]);cand=cand[:OG_MAX]
    if SOLO: cand=[k for k in range(len(P)) if D["auth"][P[k][1][0]][0] in SOLO]
    os.makedirs(os.path.join(OUT,"og","x"),exist_ok=True);idx={}
    for c,k in enumerate(cand):
        pid=D["auth"][P[k][1][0]][0];t,_=hd_text(k)
        if not SOLO_STUBS and not IMGB:  # con imágenes en R2 las hace og3d.py fuera de Pages  # OG_SOLO_STUBS=1: rehace solo las páginas /a/<id>/ y la portada (las tarjetas por persona no llevan el subtítulo)
            card(k,1200,630).save(os.path.join(OUT,"og",pid+".png"),optimize=True)
            card(k,1200,675).save(os.path.join(OUT,"og","x",pid+".png"),optimize=True)
        os.makedirs(os.path.join(OUT,"a",pid),exist_ok=True)
        open(os.path.join(OUT,"a",pid,"index.html"),"w").write(stub(k,pid,t))
        idx[pid]=1
        if c%500==0: print(c,len(cand),flush=True)
    json.dump(sorted(idx),open(os.path.join(OUT,"og","con_imagen.json"),"w"))
    json.dump({D["auth"][P[k][1][0]][0]:P[k][0] for k in range(len(P))},open(os.path.join(OUT,"og","nombres.json"),"w"),ensure_ascii=False,separators=(",",":"))
    print("og:",len(idx),"personas")
if __name__=="__main__": main()
