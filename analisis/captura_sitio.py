"""Capturas del sitio (escritorio y móvil), vistas de autor y resúmenes gráficos. Requiere el servidor local en :8765."""
import asyncio,base64,sys
from playwright.async_api import async_playwright
URL="http://127.0.0.1:8765/"; OUT=sys.argv[1] if len(sys.argv)>1 else "/workspace/incierto-ideas/mexico/capturas_v1/"
AUT=[("A5049177209","unam_moreno_brid"),("A5032010255","itam_seira"),("A5012948694","colef_fuentes"),("A5075765716","banxico_martinez_jaramillo"),("A5086704405","cide_hernandez_trillo"),("A5031165603","uanl_chapa")]
CARDS=[("A5049177209",0),("A5032010255",1),("A5012948694",2),("A5075765716",0)]
ARGS=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]
async def ctx(b,mobile):
    if mobile: return await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True)
    return await b.new_context(viewport={"width":1440,"height":900})
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS); errs=[]
        for mobile in (False,True):
            tag="movil" if mobile else "escritorio"
            c=await ctx(b,mobile); pg=await c.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(16000)
            await pg.screenshot(path=OUT+tag+"_portada.png")
            await (await pg.query_selector("#fig1")).screenshot(path=OUT+tag+"_figura1.png")
            await pg.fill("#q","garcia"); await pg.wait_for_timeout(700); await (await pg.query_selector("#fig1")).screenshot(path=OUT+tag+"_buscador.png")
            await pg.fill("#q","",); 
            # modo extremistán puro al final de la animación
            await pg.click("#modes button[data-m=ba]"); await pg.wait_for_timeout(15000); await (await pg.query_selector("#fig1")).screenshot(path=OUT+tag+"_extremistan_puro.png")
            await pg.click("#modes button[data-m=uni]"); await pg.wait_for_timeout(15000); await (await pg.query_selector("#fig1")).screenshot(path=OUT+tag+"_mediocristan.png")
            await pg.screenshot(path=OUT+tag+"_pagina_completa.png",full_page=True)
            await c.close()
            for aid,nm in (AUT if not mobile else AUT[:3]):
                c=await ctx(b,mobile); pg=await c.new_page(); pg.on("pageerror",lambda e: errs.append(str(e)))
                await pg.goto(URL+"?autor="+aid); await pg.wait_for_timeout(9000)
                await (await pg.query_selector("#fig1")).screenshot(path=OUT+tag+"_autor_"+nm+"_mapa.png")
                await (await pg.query_selector("#yo")).screenshot(path=OUT+tag+"_autor_"+nm+"_panel.png")
                await c.close()
        c=await ctx(b,False); pg=await c.new_page()
        for aid,f in CARDS:
            await pg.goto(URL+"?autor="+aid); await pg.wait_for_timeout(8000)
            await pg.click("#cardB"); await pg.wait_for_timeout(600)
            await pg.click("#cardM .chip[data-f='%d']"%f); await pg.wait_for_timeout(900)
            d=await pg.evaluate("document.getElementById('cardC').toDataURL('image/png')")
            open(OUT+"tarjeta_%s_%s.png"%(aid,["1200x630","1080x1350","1080x1920"][f]),"wb").write(base64.b64decode(d.split(",")[1]))
        print("errores:",errs[:10]); await b.close()
asyncio.run(main())
