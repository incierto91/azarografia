# Genera /img/og-es.png y og-en.png (1200×630) del artículo β con el navegador local y las fuentes del sitio. Solo cifras del artículo.
import asyncio
from playwright.async_api import async_playwright
T = {"es": ("Preprint prerregistrado · 67 países", "La bola de nieve<br>que casi no rueda", "+50 % → +57 %", "IC95 % [55–58]", "no +82 % (bola de nieve fuerte)", "β ≈ 1.07", "IC95 % [1.049–1.080] · no 1.25", "n = 30,820 obras · Poisson-PML · Fuente: OpenAlex", "azarografia.com · doi:10.5281/zenodo.25098683", "Gemelos con 20 y 30 citas… a +10 citas del gemelo"),
     "en": ("Preregistered preprint · 67 countries", "The snowball<br>that barely rolls", "+50% → +57%", "95% CI [55–58]", "not +82% (strong snowball)", "β ≈ 1.07", "[1.049–1.080] · not 1.25", "n = 30,820 works · Poisson-PML · Source: OpenAlex", "azarografia.com/en/ · doi:10.5281/zenodo.25098683", "")}
H = """<style>@font-face{font-family:N;src:url(/fuentes/newsreader.woff2)}@font-face{font-family:I;src:url(/fuentes/inter.woff2)}
body{margin:0;width:1200px;height:630px;background:#f6f3ec;color:#1a1c22;font-family:I;position:relative;overflow:hidden}
.a{position:absolute;left:64px;top:52px;font-size:22px;color:#4a4d57;letter-spacing:.04em;text-transform:uppercase}
h1{position:absolute;left:64px;top:104px;margin:0;font:500 84px/1.02 N;letter-spacing:-.01em}
.c{position:absolute;top:372px;font-size:30px}.c b{display:block;font:500 74px/1.05 N;color:#1f4e8c}.c i{font-style:normal;color:#4a4d57;font-size:22px}
.f{position:absolute;left:64px;bottom:44px;font-size:21px;color:#4a4d57}.u{position:absolute;right:64px;bottom:44px;font-size:21px;color:#1f4e8c}
.r{color:#c2412d}.l{position:absolute;left:64px;right:64px;top:352px;border-top:1px solid #dcd6ca}</style>
<div class=a>%s</div><h1>%s</h1><div class=l></div>
<div class=c style="left:64px"><b>%s</b><i>%s &nbsp;<span class=r>%s</span></i></div>
<div class=c style="left:640px"><b>%s</b><i>%s</i></div>
<div class=f>%s</div><div class=u>%s</div>"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await br.new_page(viewport={"width": 1200, "height": 630})
        for lang, (a, h, g, ic, no, b, bi, f, u, _) in T.items():
            await pg.goto("http://127.0.0.1:8793/404-og")  # origen para las fuentes
            await pg.set_content(H % (a, h, g, ic, no, b, bi, f, u), wait_until="networkidle")
            await pg.evaluate("document.fonts.ready")
            await pg.screenshot(path=f"public/img/og-{lang}.png")
        await br.close()
asyncio.run(main())
