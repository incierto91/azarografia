import json,urllib.request,urllib.parse,time,sys
import os
MAIL=os.environ.get("AZAR_MAILTO","montiel.caos@gmail.com")
nreq=0
def api(params):
    global nreq
    params=dict(params); params["mailto"]=MAIL
    url="https://api.openalex.org/works?"+urllib.parse.urlencode(params)
    for k in range(5):
        try:
            nreq+=1
            d=json.load(urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"incierto-ideas/0.1 (mailto:%s)"%MAIL}),timeout=60)); time.sleep(0.12); return d
        except Exception as e:
            print("retry",e,file=sys.stderr); time.sleep(3*(k+1))
    raise SystemExit("fallo API")
def hist(filt):
    tot=api({"filter":filt,"per-page":1})["meta"]["count"]
    H={}; lo=0; w=200
    while True:
        # ventana [lo, hi]; completa si groups<200 (todas las claves distintas caben)
        hi=lo+w-1
        d=api({"filter":f"{filt},cited_by_count:{lo}-{hi}","group_by":"cited_by_count","per-page":200})
        g=d["group_by"]
        if len(g)>=200 and w>200:
            w=max(200,w//2); continue
        for x in g: H[int(x["key"])]=x["count"]
        lo=hi+1
        # ¿queda algo arriba?
        rest=api({"filter":f"{filt},cited_by_count:>{hi}","per-page":1})["meta"]["count"]
        if rest==0: break
        if len(g)<120: w*=2
    assert sum(H.values())==tot,(sum(H.values()),tot)
    return H
if __name__=="__main__":
    F="primary_topic.field.id:20,type:article"
    out={}
    jobs={}
    for y in range(2005,2015): jobs[f"campo_{y}"]=f"{F},publication_year:{y}"
    for s in (2002,2003,2000): jobs[f"subcampo{s}_2010"]=f"primary_topic.subfield.id:{s},type:article,publication_year:2010"
    for t in ["T10393","T10007","T10047","T10208","T10128","T10646","T11911","T11823","T10991"]:
        jobs[f"topic_{t}_2010"]=f"primary_topic.id:{t},type:article,publication_year:2010"
    for k,f in jobs.items():
        H=hist(f); out[k]={"filter":f,"hist":{str(a):b for a,b in H.items()}}
        n=sum(H.values()); print(k,n,max(H),sum(a*b for a,b in H.items()),"req",nreq,flush=True)
        json.dump(out,open("hist.json","w"))
