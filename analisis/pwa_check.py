"""Revisión a mano de los criterios de instalación de la PWA (sin Lighthouse, sin dependencias nuevas).
Uso: python3 pwa_check.py [url_base]  → imprime y guarda pwa_check.json"""
import asyncio,json,sys,struct,urllib.request
from playwright.async_api import async_playwright
U=(sys.argv[1] if len(sys.argv)>1 else "http://localhost:8787/").rstrip("/")+"/"
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (compatible; azarografia-pwa-check)'}),timeout=30) as r: return r.status,r.headers.get("content-type"),r.read()
def png_wh(b): return struct.unpack(">II",b[16:24]) if b[:8]==b"\x89PNG\r\n\x1a\n" else (0,0)
R={}
st,ct,b=get(U+"manifest.webmanifest");M=json.loads(b);R["manifest"]={"status":st,"content_type":ct}
for k in ["name","short_name","start_url","scope","display","background_color","theme_color","lang","icons"]: R["manifest"][k]=k in M
R["manifest"]["display_ok"]=M.get("display") in("standalone","fullscreen","minimal-ui")
ic=[]
for i in M["icons"]:
    s,c,bb=get(U+i["src"]);w,h=png_wh(bb);ic.append({"src":i["src"],"declarado":i["sizes"],"real":f"{w}x{h}","purpose":i.get("purpose","any"),"ok":s==200 and f"{w}x{h}"==i["sizes"]})
R["iconos"]=ic;R["iconos_192_y_512_any"]=any(x["ok"] and x["real"]=="192x192" for x in ic) and any(x["ok"] and x["real"]=="512x512" and "any" in x["purpose"] for x in ic)
R["maskable_512"]=any(x["ok"] and x["real"]=="512x512" and "maskable" in x["purpose"] for x in ic)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome");ctx=await b.new_context(viewport={"width":412,"height":915},is_mobile=True)
        pg=await ctx.new_page();ev=[];pg.on("console",lambda m:ev.append(m.text) if m.type=="error" else None)
        r=await pg.goto(U+"?app=1");await pg.wait_for_function("navigator.serviceWorker&&navigator.serviceWorker.ready.then(()=>true)",timeout=30000)
        await pg.wait_for_timeout(2500);await pg.reload();await pg.wait_for_timeout(2000)
        R["sw_controla"]=await pg.evaluate("!!navigator.serviceWorker.controller")
        R["sw_alcance"]=await pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r&&r.scope)")
        R["sw_tiene_fetch"]="addEventListener(\"fetch\"" in get(U+"sw.js")[2].decode()
        R["caches"]=await pg.evaluate("caches.keys()")
        R["link_manifest"]=await pg.evaluate("!!document.querySelector('link[rel=manifest]')")
        R["boton_instalar_visible_sin_evento"]=await pg.evaluate("!!document.getElementById('vvInst')")
        await ctx.set_offline(True)
        for ruta in ["?app=1","metodos/"]:
            try: rr=await pg.goto(U+ruta,wait_until="domcontentloaded");R["offline_"+ruta]=rr.status if rr else None;R["offline_titulo_"+ruta]=await pg.title()
            except Exception as e: R["offline_"+ruta]=f"error {str(e)[:80]}"
        rr=await pg.goto(U+"no-existe-xyz/",wait_until="domcontentloaded");R["offline_pagina_no_cacheada"]=await pg.title()
        R["errores_consola"]=ev[:5];await b.close()
asyncio.run(main())
R["https_en_produccion"]="pendiente: se revisa al desplegar (localhost cuenta como contexto seguro)"
print(json.dumps(R,ensure_ascii=False,indent=1));json.dump(R,open("pwa_check.json","w"),ensure_ascii=False,indent=1)
