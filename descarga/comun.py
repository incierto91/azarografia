import json,urllib.request,urllib.parse,time,sys,os
import os as _os
MAIL=_os.environ.get("AZAR_MAILTO","montiel.caos@gmail.com")   # polite pool de OpenAlex (correo de contacto público del proyecto)
REM=[None]
def get(params,minrem=60):
    params=dict(params); params["mailto"]=MAIL
    u="https://api.openalex.org/"+params.pop("_ep","works")+"?"+urllib.parse.urlencode(params)
    for k in range(8):
        try:
            r=urllib.request.urlopen(u,timeout=120); d=json.load(r)
            REM[0]=int(r.headers.get("x-ratelimit-remaining") or 999)
            if REM[0]<minrem:
                reset=int(r.headers.get("x-ratelimit-reset") or 3600); print(f"presupuesto bajo ({REM[0]}), duermo {reset}s",flush=True); time.sleep(min(reset+30,40000))
            time.sleep(0.12); return d
        except urllib.error.HTTPError as e:
            body=e.read()[:300]; print("HTTP",e.code,body,flush=True)
            if e.code==429: time.sleep(600)
            else: time.sleep(5*(k+1))
        except Exception as e:
            print("err",e,flush=True); time.sleep(5*(k+1))
    raise SystemExit("fallo persistente")
def paged(filt,select,per=200,state=None):
    out=[];p=1
    while True:
        d=get({"filter":filt,"per-page":per,"page":p,"select":select})
        if not d["results"]: break
        out+=d["results"]; p+=1
        if len(out)>=d["meta"]["count"]: break
    return out
