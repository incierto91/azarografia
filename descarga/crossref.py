import json,random,urllib.request,urllib.parse,time,collections
F=json.load(open("../datos/universo.json")); rnd=random.Random(5)
def banda(c): return "0" if c==0 else "1-4" if c<5 else "5-19" if c<20 else "20-99" if c<100 else "100+"
def era(y): return "<2000" if y<2000 else "2000-09" if y<2010 else "2010-17" if y<2018 else "2018+"
E=collections.defaultdict(list)
for w in F:
    if w.get("doi"): E[(banda(w["cited_by_count"]),era(w["publication_year"]))].append(w)
S=[]
for k,g in sorted(E.items()): rnd.shuffle(g); S+=g[:14]
print("muestra",len(S),flush=True)
out=[]
for w in S:
    doi=w["doi"].replace("https://doi.org/","")
    u="https://api.crossref.org/works/"+urllib.parse.quote(doi)+"?mailto=mauricio.montiel@example.com"
    cr=None
    for k in range(3):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"incierto-ideas/0.1 (mailto:mauricio.montiel@example.com)"}),timeout=30)); cr=d["message"].get("is-referenced-by-count"); break
        except urllib.error.HTTPError as e:
            if e.code==404: cr="404"; break
            time.sleep(3)
        except Exception: time.sleep(3)
    out.append({"id":w["id"],"doi":doi,"oa":w["cited_by_count"],"cr":cr,"banda":banda(w["cited_by_count"]),"era":era(w["publication_year"]),"lang":w["language"]})
    time.sleep(0.25)
json.dump(out,open("../datos/crossref_muestra.json","w"))
print("FIN",flush=True)
