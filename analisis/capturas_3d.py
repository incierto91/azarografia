"""Capturas y video de la red 3D (sitio local en :8787, Chrome headless con SwiftShader; reloj manual R3.reloj para que el
video no dependa de la velocidad de la GPU de software). Salida ../capturas_3d/. Uso: python3 capturas_3d.py [--video]
Video: viaje del buscador + pulsos + exploración (inercia, clic en un trabajo, gemelo con otro destino, una parada del recorrido)."""
import asyncio,json,os,sys,subprocess,shutil
from playwright.async_api import async_playwright
U="http://localhost:8787/";O="../capturas_3d/";ID="A5012948694";FPS=30;VIDEO="--video" in sys.argv
ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
errs=[];info={}
async def pagina(b,w,h,mob,q):
    c=await b.new_context(viewport={"width":w,"height":h},device_scale_factor=2 if mob else 1,is_mobile=mob,has_touch=mob);pg=await c.new_page()
    pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append(m.type+":"+m.text) if m.type=="error" else None)
    await pg.goto(U+q);await pg.wait_for_function("window.R3&&R3.listo",timeout=90000);await pg.wait_for_timeout(3000);return pg
async def foto(pg,nm):
    if nm.endswith("_movil"): await pg.screenshot(path=O+nm+".png");return   # en móvil, la vista (la captura de elemento se desfasa con dpr 2)
    f=await pg.query_selector("#frame1");await f.screenshot(path=O+nm+".png")
class Rec:
    def __init__(s,pg,on,vdir): s.pg,s.on,s.vdir,s.fr,s.t=pg,on,vdir,0,1000.0
    async def avanza(s,seg,grabar=True,marcas=None):
        n=int(seg*FPS)
        for k in range(n):
            s.t+=1/FPS;await s.pg.evaluate(f"R3.reloj({s.t})")
            if marcas:
                for m,nm in marcas.items():
                    if k==int(m*(n-1)): await foto(s.pg,nm)
            if s.on and grabar: f=await s.pg.query_selector("#frame1");await f.screenshot(path=s.vdir+"%04d.png"%s.fr);s.fr+=1
async def main():
    os.makedirs(O,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS)
        for suf,w,h,mob,q in [x for x in (("escritorio",1440,900,False,"?calidad=alta&grabar=1"),("movil",390,844,True,"?grabar=1")) if not ("--solo-movil" in sys.argv and not x[3])]:
            pg=await pagina(b,w,h,mob,q);info["calidad_"+suf]=await pg.evaluate("R3.calidad");info["bloom_"+suf]=await pg.evaluate("!!R3.bloom")
            vdir=O+"_cuadros_"+suf+"/";on=VIDEO and not mob
            if on: shutil.rmtree(vdir,ignore_errors=True);os.makedirs(vdir)
            r=Rec(pg,on,vdir);await pg.evaluate("document.getElementById('frame1').scrollIntoView()")
            await pg.evaluate(f"R3.reloj({r.t});R3.reintro()");await r.avanza(3.2,marcas={0.3:"intro_"+suf});await foto(pg,"entrada_"+suf)
            await pg.evaluate("document.getElementById('q').value='';location.hash='#/a/%s'"%ID);await pg.wait_for_timeout(3000)
            await pg.evaluate("document.getElementById('frame1').scrollIntoView()")
            info["ruta_"+suf]=await pg.evaluate("R3.ultimaRuta");d=await pg.evaluate("R3.duracionViaje()") or 5;info["duracion_viaje_s_"+suf]=d
            await r.avanza(d+0.1,marcas={0.25:"viaje_1_"+suf,0.55:"viaje_2_"+suf,0.95:"viaje_3_"+suf})
            await r.avanza(4.5,marcas={0.99:"pulsos_"+suf});await r.avanza(4.5,grabar=False);await foto(pg,"pulsos_final_"+suf)
            info["historia_"+suf]=await pg.evaluate("R3.estadoHistoria()");await foto(pg,"ficha_perfil_"+suf)
            # exploración libre: inercia tras soltar un arrastre
            await pg.evaluate("R3.empujar(0.9,0.12)");await r.avanza(2.0)
            # clic en un trabajo (el más citado de quienes te citan): viaje y ficha con ganchos
            await pg.evaluate("R3.gancho('ci')");d=await pg.evaluate("R3.duracionViaje()") or 3;await r.avanza(d+0.4,marcas={0.99:"clic_trabajo_"+suf})
            info["ficha_"+suf]=await pg.evaluate("document.getElementById('r3fi').innerText")
            await pg.evaluate("R3.gancho('ge')");d=await pg.evaluate("R3.duracionViaje()") or 3;await r.avanza(d+0.4,marcas={0.5:"gemelo_viaje_"+suf,0.99:"gemelo_"+suf})
            info["ficha_gemelo_"+suf]=await pg.evaluate("document.getElementById('r3fi').innerText")
            for k in (1,2,3):
                await pg.evaluate(f"R3.recorrido({k})");d=await pg.evaluate("R3.duracionViaje()") or 3
                await r.avanza(d+0.6,marcas={0.99:"recorrido_%d_%s"%(k+1,suf)})
                info["recorrido_%d_%s"%(k+1,suf)]=await pg.evaluate("document.getElementById('r3tour').innerText")
            await pg.evaluate("R3.recorrido(4)");await r.avanza(4,grabar=False);await foto(pg,"recorrido_5_"+suf)
            if not mob:
                await pg.click("#r3tx");await pg.click("#r3tem");await r.avanza(0.2,grabar=False);await foto(pg,"temas_"+suf);await pg.click("#r3tem")
                await pg.click("#r3plana");await pg.wait_for_timeout(1500);await foto(pg,"vista_plana_"+suf)
            await pg.context.close()
        await b.close()
    if VIDEO:
        vdir=O+"_cuadros_escritorio/"
        subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate",str(FPS),"-i",vdir+"%04d.png","-vf","scale=1280:-2,format=yuv420p","-c:v","libx264","-crf","20","-movflags","+faststart",O+"viaje_y_exploracion.mp4"],check=True)
        shutil.rmtree(vdir)
asyncio.run(main());info["errores"]=errs
json.dump(info,open(O+("capturas_3d_movil.json" if "--solo-movil" in sys.argv else "capturas_3d.json"),"w"),ensure_ascii=False,indent=1);print(json.dumps(info,ensure_ascii=False)[:3000])
