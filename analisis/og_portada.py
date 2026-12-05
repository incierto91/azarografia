"""Imagen para compartir de la portada (og:image y twitter:image), render nativo de la red 3D con el motor de x/portada/
(Chrome headless, SwiftShader), paleta oro y turquesa (variante B de la portada de X, para no repetir el encabezado, que es la A).
Render a 4800×2520 (2× de retina) → Lanczos a 2400×1260 (retina) y 1200×630. Una sola palabra: «Azarografía», centrada
abajo, dentro de la zona segura central (X y otras redes recortan los bordes). JPG < 1 MB.
Uso: python3 og_portada.py [carpeta_sitio]   → sitio/og/portada.jpg, sitio/og/portada@2x.jpg (y copias en og_portada/)"""
import asyncio,base64,json,os,sys,io,subprocess,time,socket,shutil
from playwright.async_api import async_playwright
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.join(B,"sitio")
XP=os.path.join(B,"x","portada");SRV="/tmp/og_portada_srv"
V=json.load(open(os.path.join(XP,"variantes.json")))["portada_B"]
O=dict(V,W=2400,H=1260,SS=2,shiftX=-0.08,shiftY=0.07,dist=1250,pitch=0.3,yaw=2.75,vig=0.34,haz=0.045,bgX=0.5,bgY=0.44,expo=0.8,bloomS=0.3,bloomT=0.68,nodeGain=0.7)
ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
async def render(url):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS)
        pg=await (await b.new_context(viewport={"width":800,"height":420})).new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto(url+"portada.html");await pg.wait_for_function("window.PORTADA&&PORTADA.listo",timeout=240000)
        r=await pg.evaluate("o=>PORTADA.render(o)",O)
        data=await pg.evaluate("document.getElementById('cv').toDataURL('image/png')");await b.close()
        if errs: print("errores:",errs[:3])
        return r,Image.open(io.BytesIO(base64.b64decode(data.split(",")[1]))).convert("RGB")
def marca(img):
    W,H=img.size;s=W/1200
    f=ImageFont.truetype(os.path.join(B,"analisis","fuentes_og","Literata.ttf"),int(34*s))
    txt="Azarografía";esp=int(6*s)   # interletrado amplio, discreto
    anchos=[f.getlength(c) for c in txt];tw=sum(anchos)+esp*(len(txt)-1)
    x0=(W-tw)/2;y0=int(H*0.835)
    capa=Image.new("L",img.size,0);d=ImageDraw.Draw(capa);x=x0
    for c,a in zip(txt,anchos): d.text((x,y0),c,font=f,fill=255);x+=a+esp
    sombra=capa.filter(ImageFilter.GaussianBlur(10*s))
    im=np.asarray(img).astype(np.float32)
    im*=1-0.55*(np.asarray(sombra,np.float32)/255)[...,None]          # halo oscuro para que se lea sobre la red
    oro=np.array([236,214,160],np.float32);a=(np.asarray(capa,np.float32)/255)[...,None]*0.92
    im=im*(1-a)+oro*a
    return Image.fromarray(np.clip(im,0,255).astype(np.uint8))
def guardar(img,p):
    for q in (90,86,82,78):
        img.save(p,quality=q,optimize=True,progressive=True,subsampling=0 if q>=86 else 2)
        if os.path.getsize(p)<1_000_000: return q
    return q
if __name__=="__main__":
    shutil.rmtree(SRV,ignore_errors=True);os.makedirs(SRV)
    for n,t in [("datos",os.path.join(S,"datos")),("vendor",os.path.join(S,"vendor")),("portada.html",os.path.join(XP,"portada.html")),("portada.js",os.path.join(XP,"portada.js"))]: os.symlink(t,os.path.join(SRV,n))
    so=socket.socket();so.bind(("127.0.0.1",0));pt=so.getsockname()[1];so.close()
    srv=subprocess.Popen([sys.executable,"-m","http.server",str(pt),"--bind","127.0.0.1","-d",SRV],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
    try: r,big=asyncio.run(render(f"http://127.0.0.1:{pt}/"))
    finally: srv.terminate()
    print("render",big.size,"nodo más citado en",[round(v,2) for v in r["top"]])
    out=os.path.join(B,"og_portada");os.makedirs(out,exist_ok=True);big.save(os.path.join(out,"render_4800x2520.png"))
    os.makedirs(os.path.join(S,"og"),exist_ok=True);R={}
    for w,h,nm in [(2400,1260,"portada@2x.jpg"),(1200,630,"portada.jpg")]:
        im=marca(big.resize((w,h),Image.LANCZOS));p=os.path.join(S,"og",nm);q=guardar(im,p);shutil.copy(p,os.path.join(out,nm))
        R[nm]={"px":[w,h],"kb":round(os.path.getsize(p)/1024),"calidad":q}
    print(json.dumps(R))
