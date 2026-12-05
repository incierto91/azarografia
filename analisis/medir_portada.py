"""Mide la portada (altura de scroll total y debajo de la red, en pantallas), el peso transferido y el LCP, en escritorio y móvil.
Uso: python3 medir_portada.py [URL] [salida.json]   (necesita Playwright + Chrome; lo usa validar.py si están disponibles)"""
import asyncio,json,sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else "http://localhost:8787/";OUT=sys.argv[2] if len(sys.argv)>2 else None
ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
JS="""()=>{const H=innerHeight,tot=document.documentElement.scrollHeight,f=document.getElementById('fig1')||document.getElementById('frame1');
 const fin=f?f.getBoundingClientRect().bottom+scrollY:0;const lcp=(window.__lcp||0);
 const rs=performance.getEntriesByType('resource');const nav=performance.getEntriesByType('navigation')[0];
 const peso=rs.reduce((a,r)=>a+(r.transferSize||r.encodedBodySize||0),0)+(nav?(nav.transferSize||nav.encodedBodySize||0):0);
 return {pantalla:H,scroll_total_px:tot,pantallas_total:+(tot/H).toFixed(2),debajo_de_la_red_px:Math.round(tot-fin),pantallas_debajo_de_la_red:+((tot-fin)/H).toFixed(2),lcp_ms:Math.round(lcp),peso_kb:Math.round(peso/1024),recursos:rs.length}}"""
async def medir(p,vp,mob):
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS)
    ctx=await b.new_context(viewport=vp,is_mobile=mob,has_touch=mob,device_scale_factor=2 if mob else 1);pg=await ctx.new_page()
    await pg.add_init_script("new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})")
    await pg.goto(URL,wait_until="load");await pg.wait_for_timeout(9000);r=await pg.evaluate(JS);await b.close();return r
async def main():
    async with async_playwright() as p:
        R={"escritorio_1440x900":await medir(p,{"width":1440,"height":900},False),"movil_390x844":await medir(p,{"width":390,"height":844},True)}
    R["nota"]="Chrome sin GPU (SwiftShader) en el box: LCP y fps son cotas pesimistas; el peso cuenta lo transferido en la primera carga (sin caché)."
    print(json.dumps(R,ensure_ascii=False,indent=1))
    if OUT: json.dump(R,open(OUT,"w"),ensure_ascii=False,indent=1)
asyncio.run(main())
