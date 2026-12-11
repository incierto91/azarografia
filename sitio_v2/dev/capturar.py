# Capturas y prueba de consola (escritorio y móvil, ES y EN). Requiere dev/servidor.mjs en 8793.
import asyncio
from playwright.async_api import async_playwright
import sys
B = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8793"
DIR = sys.argv[2] if len(sys.argv) > 2 else "capturas"
PAG = [("inicio", "/", "/en/"), ("articulo", "/articulo/W4292887282/", "/en/paper/W4292887282/"),
       ("mx", "/mexico/", "/en/mexico/"), ("mx_hallazgos", "/mexico/hallazgos/", "/en/mexico/findings/"), ("mx_perfil", "/a/A5070828203/", "/en/a/A5070828203/"),
       ("mx_mapa", "/mexico/mapa/", "/en/mexico/map/"), ("mx_hecho", "/mexico/hecho-en-mexico/", "/en/mexico/made-in-mexico/"),
       ("mx_semana", "/mexico/gemelos-de-la-semana/", "/en/mexico/twins-of-the-week/"), ("mx_ruta", "/mexico/proximamente/", "/en/mexico/roadmap/")]
async def main():
    errores = {}
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
        for disp, vp, mob in [("escritorio", {"width": 1440, "height": 900}, False), ("movil", {"width": 390, "height": 844}, True)]:
            ctx = await br.new_context(viewport=vp, device_scale_factor=2 if mob else 1, is_mobile=mob, has_touch=mob, locale="es-MX")
            await ctx.route("**/api/visita", lambda r: r.fulfill(status=204, body=""))  # no contaminar las estadísticas de visitas
            for nom, es, en in PAG:
                for lang, ruta in (("es", es), ("en", en)):
                    pg = await ctx.new_page(); errs = []
                    pg.on("console", lambda m, errs=errs: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
                    pg.on("pageerror", lambda e, errs=errs: errs.append("pageerror: " + str(e)))
                    await pg.goto(B + ruta, wait_until="networkidle"); await pg.wait_for_timeout(2200 if nom in ("inicio", "articulo") else 1500)
                    f = f"{DIR}/{disp}_{lang}_{nom}.png"
                    await pg.screenshot(path=f, full_page=(nom != "mx_mapa"))
                    await pg.screenshot(path=f"{DIR}/{disp}_{lang}_{nom}_pliegue.png")
                    ancho = await pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                    errores[f] = errs + ([f"desborde horizontal {ancho}px"] if ancho > 1 else []); await pg.close()
            # interacciones del artículo
            for lang, ruta in (("es", "/"), ("en", "/en/")):
                pg = await ctx.new_page(); errs = []
                pg.on("console", lambda m, errs=errs: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
                pg.on("pageerror", lambda e, errs=errs: errs.append("pageerror: " + str(e)))
                await pg.goto(B + ruta, wait_until="networkidle")
                await pg.fill("#q", "10.1126/science.159.3810.56"); await pg.press("#q", "Enter"); await pg.wait_for_timeout(3500)
                await pg.screenshot(path=f"{DIR}/{disp}_{lang}_mi_articulo.png")
                await pg.locator("#obra").screenshot(path=f"{DIR}/{disp}_{lang}_obra.png")
                await pg.click('[data-x="10"]'); await pg.wait_for_timeout(600)
                await pg.locator("#reto-resultado").scroll_into_view_if_needed(); await pg.wait_for_timeout(500)
                await pg.locator("#nivel").screenshot(path=f"{DIR}/{disp}_{lang}_nivel.png")
                await pg.click('[data-vista="paises"]'); await pg.wait_for_timeout(600)
                await pg.locator("#nivel").screenshot(path=f"{DIR}/{disp}_{lang}_paises.png")
                await pg.click('[data-cita="bib"]'); await pg.locator("#cita").screenshot(path=f"{DIR}/{disp}_{lang}_cita.png")
                errores[f"{disp}_{lang}_interaccion"] = errs; await pg.close()
            await ctx.close()
        await br.close()
    malos = {k: v for k, v in errores.items() if v}
    print("PÁGINAS:", len(errores), "CON ERRORES:", len(malos))
    for k, v in malos.items(): print(k, v[:4])
asyncio.run(main())
