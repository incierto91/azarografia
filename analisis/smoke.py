import asyncio,sys
from playwright.async_api import async_playwright
ARGS=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=ARGS);c=await b.new_context(viewport={"width":1440,"height":900});pg=await c.new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append("console:"+m.text) if m.type=="error" else None)
        await pg.goto("http://localhost:8787/a/A5049177209/");await pg.wait_for_timeout(12000)
        print(pg.url);await (await pg.query_selector("#yo")).screenshot(path="capturas_v2/smoke_yo.png")
        print(errs[:10]);await b.close()
asyncio.run(main())
