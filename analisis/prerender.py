"""Prerenderiza /metodos (texto completo legible sin JS) y genera /metodos.md con el texto del artículo.
Corre después de estaticos.py, con el sitio servido localmente. Si no hay Playwright/Chrome, no hace nada (el resumen de estaticos.py queda).
Uso: python3 prerender.py [carpeta_sitio] [url_local]"""
import sys,os,re,json,asyncio,html
OUT=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.join(os.path.dirname(__file__),"..","sitio")
URL=sys.argv[2] if len(sys.argv)>2 else "http://127.0.0.1:8787/"
try:
    from playwright.async_api import async_playwright
except Exception: print("sin Playwright: no se prerenderiza /metodos");sys.exit(0)
MD="""()=>{const c=document.getElementById('cuerpo');const out=[];const t=e=>e.innerText.replace(/\\s+\\n/g,'\\n').trim();
 for(const e of c.querySelectorAll('h2,h3,p,li,table,figcaption,.cite')){if(e.closest('table')&&e.tagName!=='TABLE')continue;if(e.tagName==='LI'&&e.closest('li')!==e)continue;
  if(e.tagName==='H2')out.push('\\n## '+t(e));else if(e.tagName==='H3')out.push('\\n### '+t(e));else if(e.tagName==='LI')out.push('- '+t(e));
  else if(e.tagName==='TABLE'){const rows=[...e.querySelectorAll('tr')].map(r=>'| '+[...r.children].map(x=>x.innerText.replace(/\\|/g,'/').replace(/\\s+/g,' ').trim()).join(' | ')+' |');if(e.caption)out.push('\\n'+e.caption.innerText.trim());if(rows.length){out.push(rows[0]);out.push('|'+' --- |'.repeat(rows[0].split(' | ').length));out.push(...rows.slice(1))}}
  else{const s=t(e);if(s)out.push(s)}}
 return out.join('\\n\\n').replace(/\\n{3,}/g,'\\n\\n')}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome");pg=await (await b.new_context(viewport={"width":1280,"height":900})).new_page()
        await pg.goto(URL+"metodos/",wait_until="load");await pg.wait_for_function("document.querySelectorAll('#cuerpo h2').length>5",timeout=60000);await pg.wait_for_function("window.LISTO===true",timeout=90000);await pg.wait_for_timeout(1500)
        cuerpo=await pg.evaluate("document.getElementById('cuerpo').innerHTML");md=await pg.evaluate(MD);await b.close()
    cuerpo=re.sub(r'<canvas[^>]*></canvas>','',cuerpo)  # las figuras las dibuja JS
    f=os.path.join(OUT,"metodos","index.html");s=open(f).read()
    s=re.sub(r'<section id="cuerpo">.*?</section>\s*(?=</article>|<footer|</main>)','<section id="cuerpo">'+cuerpo+'</section>',s,count=1,flags=re.S) if '<p class="small">Cargando…</p>' in s else s
    open(f,"w").write(s)
    tes=json.load(open(os.path.join(OUT,"datos","resumen.json")))
    open(os.path.join(OUT,"metodos.md"),"w").write("# Métodos, pruebas y objeciones · Azarografía\n\n> "+tes["tesis"]+"\n\n"+"".join("- "+c["nombre"]+": "+str(round(c["valor"],3))+" (IC95 "+str([round(x,3) for x in c["IC95"]])+"; n = "+str(c["n"])+"; "+c["fuente"]+")\n" for c in tes["cifras"])+"\nFuente: OpenAlex (CC0). Datos al "+tes["fecha_datos"]+". Licencia de textos y datos derivados: CC BY 4.0.\n\n"+md+"\n")
    full=os.path.join(OUT,"llms-full.txt");L=open(os.path.join(OUT,"llms.txt")).read()
    rest=open(full).read().split("\n---\n",2);open(full,"w").write(L+"\n---\n\n"+open(os.path.join(OUT,"metodos.md")).read()+("\n---\n"+rest[2] if len(rest)>2 else ""))
    print("metodos prerenderizado:",len(cuerpo)//1024,"KB HTML;",len(md)//1024,"KB Markdown")
asyncio.run(main())
