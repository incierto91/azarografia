"""Capturas de la tesis robusta (sitio local en :8787): portada, sección 1, figura 7 y dato amable en 2 perfiles. Salida ../capturas_v3/"""
import asyncio,json
from playwright.async_api import async_playwright
ARGS=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"];U="http://localhost:8787/";O="../capturas_v3/"
errs=[];info={}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS)
        c=await b.new_context(viewport={"width":1440,"height":900});pg=await c.new_page()
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append("console:"+m.text) if m.type=="error" else None)
        await pg.goto(U);await pg.wait_for_timeout(14000)
        info["dek"]=await pg.inner_text(".dek");info["pilares"]=await pg.inner_text("#pilares");info["titulo"]=await pg.title()
        await pg.screenshot(path=O+"tesis_portada_escritorio.png")
        h=await pg.query_selector("header");await h.screenshot(path=O+"tesis_cabecera.png")
        s1=await pg.evaluate("(()=>{const h=[...document.querySelectorAll('#cuerpo h2')].map(x=>x.innerText);return h})()");info["secciones"]=s1
        info["idea"]=await pg.evaluate("(()=>{const h=document.querySelector('#cuerpo h2');let t='',e=h.nextElementSibling;while(e&&e.tagName!=='H2'){t+=e.innerText+'\\n\\n';e=e.nextElementSibling}return t})()")
        el=await pg.query_selector("#f7a")
        if el:
            fig=await el.evaluate_handle("e=>e.closest('figure')");await fig.scroll_into_view_if_needed();await pg.wait_for_timeout(800);await fig.screenshot(path=O+"figura7_impacto_aleatorio.png")
            info["impacto_texto"]=await pg.evaluate("(()=>{const h=document.getElementById('impacto');let t='',e=h.nextElementSibling;while(e&&e.tagName!=='H3'){t+=e.innerText+'\\n\\n';e=e.nextElementSibling}return t})()")
            tb=await pg.evaluate_handle("document.getElementById('impacto').parentElement.querySelector('#impacto ~ table')");await tb.as_element().screenshot(path=O+"tabla7_impacto_aleatorio.png")
        else: errs.append("falta f7a")
        await c.close()
        for a,nm in (("A5049177209","moreno_brid_unam"),("A5012948694","fuentes_colef")):
            c=await b.new_context(viewport={"width":1440,"height":900});pg=await c.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
            await pg.goto(U+"a/"+a+"/");await pg.wait_for_timeout(12000)
            az=await pg.query_selector("p.azar");info["azar_"+nm]=await az.inner_text() if az else None
            info["n_trabajos_"+nm]=await pg.evaluate("S.sel?S.sel.meta.works.length:null")
            if az: await az.scroll_into_view_if_needed();await pg.wait_for_timeout(500);await pg.screenshot(path=O+"tesis_perfil_"+nm+"_dato_azar.png")
            await c.close()
        await b.close()
asyncio.run(main());info["errores"]=errs
json.dump(info,open(O+"tesis_textos.json","w"),ensure_ascii=False,indent=1);print(json.dumps(info,ensure_ascii=False,indent=1))
