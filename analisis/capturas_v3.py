"""Capturas finales (sitio local en :8787): portada, búsqueda, figuras nuevas, 4 perfiles (escritorio y móvil), modal de
reporte, maquetas de vista previa en X y 2 fichas PDF. Salida ../capturas_v3/"""
import asyncio,json,os,base64
from playwright.async_api import async_playwright
ARGS=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"];U="http://localhost:8787/";O="../capturas_v3/"
PERF=[("A5049177209","moreno_brid_unam"),("A5032010255","seira_itam"),("A5012948694","fuentes_colef"),("A5031165603","chapa_uanl")]
PDF=[("A5049177209","ficha_moreno_brid_unam.pdf"),("A5012948694","ficha_fuentes_colef.pdf")]
errs=[]
async def page(b,w,h,mob=False):
    c=await b.new_context(viewport={"width":w,"height":h},device_scale_factor=2 if mob else 1,is_mobile=mob,has_touch=mob);pg=await c.new_page()
    pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append("console:"+m.text) if m.type=="error" else None);return pg
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS)
        # portada
        for nm,w,h,mob in (("portada_escritorio",1440,900,False),("portada_movil",390,844,True)):
            pg=await page(b,w,h,mob);await pg.goto(U);await pg.wait_for_timeout(14000);await pg.screenshot(path=O+nm+".png")
            if not mob:
                await pg.fill("#q","moreno brid");await pg.wait_for_timeout(1500);await pg.screenshot(path=O+"busqueda_escritorio.png")
                for fid,fn in (("fk0","figura5b_kernel_acumulado"),("f6","figura4_ccdf_ajuste"),("f7a","figura7_impacto_aleatorio")):
                    el=await pg.query_selector("#"+fid)
                    if el:
                        fig=await el.evaluate_handle("e=>e.closest('figure')");await fig.scroll_into_view_if_needed();await pg.wait_for_timeout(800);await fig.screenshot(path=O+fn+".png")
                    else: errs.append("falta "+fid)
                el=await pg.query_selector("#ref-sinatra");
                if el: await el.scroll_into_view_if_needed();await pg.screenshot(path=O+"referencias.png")
            else:
                await pg.fill("#q","seira");await pg.wait_for_timeout(1500);await pg.screenshot(path=O+"busqueda_movil.png")
            await pg.context.close()
        # perfiles
        for a,nm in PERF:
            for suf,w,h,mob in (("escritorio",1440,900,False),("movil",390,844,True)):
                pg=await page(b,w,h,mob);await pg.goto(U+"a/"+a+"/");await pg.wait_for_timeout(12000)
                yo=await pg.query_selector("#yo");await yo.screenshot(path=O+"perfil_"+nm+"_"+suf+".png")
                if a==PERF[0][0] and not mob:
                    await pg.click("#repB0");await pg.wait_for_timeout(800);await pg.screenshot(path=O+"modal_reporte.png")
                await pg.context.close()
        # fichas PDF
        for a,fn in PDF:
            pg=await page(b,1200,900);await pg.goto(U+"a/"+a+"/");await pg.wait_for_timeout(12000)
            await pg.evaluate("window.print=()=>{}");await pg.click("#fichaB");await pg.wait_for_timeout(1500)
            await pg.emulate_media(media="print");await pg.pdf(path=O+fn,format="Letter",print_background=True,margin={"top":"12mm","bottom":"12mm","left":"12mm","right":"12mm"})
            await pg.context.close()
        # textos para X y maquetas de vista previa
        pg=await page(b,1200,900);await pg.goto(U+"a/"+PERF[0][0]+"/");await pg.wait_for_timeout(12000)
        X={}
        for a,nm in PERF:
            X[a]=await pg.evaluate("a=>{const i=D.P.findIndex(p=>D.auth[p[1][0]][0]===a);return {nombre:D.P[i][0],textos:xTexts(i).map(t=>({t,len:xLen(t)}))}}",a)
        json.dump(X,open(O+"textos_x.json","w"),ensure_ascii=False,indent=1)
        await pg.context.close()
        for a,nm in PERF[:3]:
            img="data:image/png;base64,"+base64.b64encode(open("../sitio/og/x/"+a+".png","rb").read()).decode()
            t=X[a]["textos"][0]["t"].replace("&","&amp;").replace("<","&lt;")
            for suf,w in (("escritorio",600),("movil",390)):
                html=f"""<html><body style="margin:0;background:#fff;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif"><div style="max-width:{w}px;padding:12px 16px;border-bottom:1px solid #eff3f4;display:flex;gap:10px">
<div style="width:40px;height:40px;border-radius:50%;background:#cfd9de;flex:none"></div><div style="flex:1;min-width:0"><div style="font-size:15px"><b>{X[a]['nombre']}</b> <span style="color:#536471">@usuario · 1 min</span></div>
<div style="font-size:15px;line-height:20px;color:#0f1419;margin:2px 0 10px;white-space:pre-wrap">{t}</div>
<div style="border:1px solid #cfd9de;border-radius:16px;overflow:hidden;position:relative"><img src="{img}" style="width:100%;display:block;aspect-ratio:1200/675">
<div style="position:absolute;left:12px;bottom:12px;background:rgba(0,0,0,.77);color:#fff;font-size:13px;padding:0 4px;border-radius:4px">ejemplo.mx</div></div>
<div style="color:#536471;font-size:13px;margin-top:4px">Desde ejemplo.mx</div></div></div></body></html>"""
                pg=await page(b,w,700,suf=="movil");await pg.set_content(html);await pg.wait_for_timeout(400)
                el=await pg.query_selector("body>div");await el.screenshot(path=O+f"x_vista_previa_{nm}_{suf}.png");await pg.context.close()
        await b.close()
    print("errores:",errs[:15])
asyncio.run(main())
