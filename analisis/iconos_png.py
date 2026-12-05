"""PNG de los íconos (Chrome headless, sin dependencias nuevas) y hoja de contacto: 512, 192, 96 y 48 px, en pantallas
de inicio Android clara y oscura, con máscara circular y squircle. Uso: python3 iconos_png.py → web/iconos/*.png y
web/iconos/hoja_de_contacto.png"""
import asyncio,os,base64
from playwright.async_api import async_playwright
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=os.path.join(B,"iconos_opciones")
OP=["a","b","c"];NOM={"a":"A · Núcleo y haces","b":"B · Constelación","c":"C · Remolino"}
def uri(f): return "data:image/svg+xml;base64,"+base64.b64encode(open(os.path.join(D,f),"rb").read()).decode()
SQ="path('M256 0C40 0 0 40 0 256s40 256 256 256 256-40 256-256S472 0 256 0Z')"
def hoja():
    filas=""
    for o in OP:
        celdas=""
        for fondo,col in [("#f3f1ec","#202124"),("#121418","#e8eaed")]:
            for masc in ["circle","squircle"]:
                ic=""
                for s in [192,96,48]:
                    cl=f"border-radius:50%" if masc=="circle" else f"clip-path:{SQ.replace('256',str(s/2)).replace('512',str(s))}"
                    # squircle escalado: usamos máscara SVG redimensionada
                    m="border-radius:50%" if masc=="circle" else ""
                    cls="" if masc=="circle" else ' class="sq"'
                    ic+=f'<div style="text-align:center;margin:0 10px"><img{cls} src="{uri(f"opcion_{o}.svg")}" width="{s}" height="{s}" style="{m};display:block"><div style="font:11px sans-serif;color:{col};opacity:.7;margin-top:4px">{s} px</div></div>'
                celdas+=f'<div style="background:{fondo};padding:16px;border-radius:14px;margin:6px;display:flex;align-items:flex-end"><div style="font:12px sans-serif;color:{col};writing-mode:vertical-rl;transform:rotate(180deg);margin-right:8px;opacity:.7">{"clara" if fondo=="#f3f1ec" else "oscura"} · {"círculo" if masc=="circle" else "squircle"}</div>{ic}</div>'
        filas+=f'<div style="display:flex;align-items:center;margin:10px 0"><div style="width:150px;flex-shrink:0;font:600 15px sans-serif;color:#eee">{NOM[o]}</div><img src="{uri(f"opcion_{o}_any.svg")}" width="512" height="512" style="width:256px;height:256px;margin-right:10px"><div style="display:grid;grid-template-columns:repeat(4,auto);gap:0">{celdas}</div></div>'
    st="<style>.sq{-webkit-mask:url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'><path d='M256 0C40 0 0 40 0 256s40 256 256 256 256-40 256-256S472 0 256 0Z'/></svg>\") center/100% 100% no-repeat}</style>"
    return f'<html><head>{st}</head><body style="margin:0;padding:20px;background:#2a2c31"><div style="font:600 20px sans-serif;color:#fff;margin-bottom:6px">Azarografía · opciones de ícono (512 a la izquierda, sin máscara; luego 192 · 96 · 48 px)</div>{filas}</body></html>'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome");ctx=await b.new_context(viewport={"width":512,"height":512});pg=await ctx.new_page()
        for o in OP:
            for f,tam in [(f"opcion_{o}",[512,192,180,96,48,32]),(f"opcion_{o}_any",[512,192])]:
                for s in tam:
                    await pg.set_viewport_size({"width":s,"height":s})
                    await pg.set_content(f'<html><body style="margin:0;background:transparent"><img src="{uri(f+".svg")}" width="{s}" height="{s}" style="display:block"></body></html>')
                    await pg.screenshot(path=os.path.join(D,f"{f}_{s}.png"),omit_background=True)
        await pg.set_viewport_size({"width":1960,"height":900});await pg.set_content(hoja());await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(D,"hoja_de_contacto.png"),full_page=True);await b.close()
asyncio.run(main());print("ok")
