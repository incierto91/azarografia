"""Imágenes para compartir con la ego-red 3D, renderizadas en lote con el mismo motor del sitio (red3d.js, three.js) en Chrome
headless. No publica ni sube nada: deja los archivos en SALIDA para que subir_r2.py los cargue (con aprobación).
Uso:  python3 og3d.py SALIDA ID1,ID2,...      personas concretas
      python3 og3d.py SALIDA --todos [-j 6]    las 22,181 personas (solo rehace las que cambiaron: SALIDA/manifiesto.json)
      python3 og3d.py SALIDA --top N
Escribe SALIDA/og/<id>.jpg (1200×630, Open Graph) y SALIDA/og/x/<id>.jpg (1200×675, X): JPEG 90, ~150 KB (PNG ≈ 1 MB).
Necesita el sitio armado servido en http://localhost:8787/ . En la caja (sin GPU): ~3.5 s por persona y pestaña."""
import asyncio,base64,json,os,sys,time
from playwright.async_api import async_playwright
U=os.environ.get("OG3D_URL","http://localhost:8787/")+"?calidad=alta&grabar=1&tarjeta=1"
ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
OUT=sys.argv[1];os.makedirs(OUT+"/og/x",exist_ok=True)
VERSION="t9"   # súbela al cambiar el diseño de la tarjeta: obliga a rehacer todas
J=int(sys.argv[sys.argv.index("-j")+1]) if "-j" in sys.argv else 1
MAN=OUT+"/manifiesto.json";man=json.load(open(MAN)) if os.path.exists(MAN) else {}
# huella de la ego-red: si no cambia, la imagen tampoco
FIRMA="(()=>{const s=S.sel;const w=[...s.works].sort((a,b)=>a-b);let h=0;const add=x=>{h=(Math.imul(h,31)+x)|0};w.forEach(n=>{add(n);add(D.nodes[n][4])});add(s.co.size);add(s.cites.size);add(D.hd?JSON.stringify(D.hd[s.ps[0]]).length:0);return String(h>>>0)})()"
async def abrir(b):
    pg=await (await b.new_context(viewport={"width":1200,"height":800})).new_page()
    await pg.goto(U);await pg.wait_for_function("window.R3&&R3.listo",timeout=120000);await pg.wait_for_function("R3.bloom===true&&!!R3.haces",timeout=90000);return pg
async def trabajador(b,ids,T,errs):
    pg=await abrir(b);pg.on("pageerror",lambda e:errs.append(str(e)))
    for i in ids:
        t0=time.time()
        try:
            await pg.evaluate(f"location.hash='#/a/{i}'")
            await pg.wait_for_function(f"S.sel&&D.auth[D.P[S.sel.ps[0]][1][0]][0]==='{i}'",timeout=20000)
            f=VERSION+":"+await pg.evaluate(FIRMA)
            if man.get(i)==f and os.path.exists(f"{OUT}/og/{i}.jpg") and os.path.exists(f"{OUT}/og/x/{i}.jpg"): continue
            for W,H,fn in ((1200,630,f"{OUT}/og/{i}.jpg"),(1200,675,f"{OUT}/og/x/{i}.jpg")):
                d=await pg.evaluate(f"R3.tarjetaPNG({W},{H},'image/jpeg',0.9)");open(fn+".tmp","wb").write(base64.b64decode(d.split(",")[1]));os.replace(fn+".tmp",fn)
            man[i]=f;T.append(round(time.time()-t0,2))
            if len(T)%200==0: json.dump(man,open(MAN,"w"));print(len(T),"hechas",flush=True)
        except Exception as e: errs.append(f"{i}: {e}")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS)
        if sys.argv[2] in("--todos","--top"):
            pg=await abrir(b);n=int(sys.argv[3]) if sys.argv[2]=="--top" else 10**9
            ids=await pg.evaluate(f"[...D.P.keys()].map(k=>[k,PW[k].reduce((s,n)=>s+D.nodes[n][4],0)]).sort((a,b)=>b[1]-a[1]).slice(0,{n}).map(x=>D.auth[D.P[x[0]][1][0]][0])");await pg.context.close()
        else: ids=sys.argv[2].split(",")
        T=[];errs=[];t0=time.time()
        await asyncio.gather(*[trabajador(b,ids[k::J],T,errs) for k in range(J)])
        json.dump(man,open(MAN,"w"))
        r={"personas":len(ids),"rehechas":len(T),"pestañas":J,"s_por_persona_y_pestaña":round(sum(T)/max(1,len(T)),2),"s_total":round(time.time()-t0,1),"errores":errs[:20]}
        json.dump(r,open(OUT+"/tiempos.json","w"),indent=1,ensure_ascii=False);print(json.dumps(r,ensure_ascii=False))
        await b.close()
asyncio.run(main())
