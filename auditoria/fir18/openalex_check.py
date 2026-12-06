# FIR-18: 30 trabajos y 30 personas al azar contra la API pública de OpenAlex (solo lectura)
import json,random,urllib.request,time,collections
D=json.load(open('sitio/datos/sitio.json'));N=D['nodes'];P=D['P'];au=D['auth'];pa=D['pa']
random.seed(18);M="mailto=montiel.caos@gmail.com"
def get(u):
  for k in range(3):
    try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"azarografia-auditoria"}),timeout=30))
    except Exception as e: err=str(e);time.sleep(2)
  return {"_err":err}
out={"trabajos":[],"personas":[]}
for i in random.sample(range(len(N)),30):
  nd=N[i];j=get(f"https://api.openalex.org/works/{nd[9]}?select=id,doi,publication_year,cited_by_count,title,authorships&{M}")
  if "_err" in j: out["trabajos"].append({"W":nd[9],"err":j["_err"]});continue
  doi=(j.get("doi") or "").replace("https://doi.org/","").lower()
  aids={(a["author"].get("id") or "").split("/")[-1] for a in j.get("authorships",[])}
  mine={au[a][0] for a in nd[6]}
  out["trabajos"].append({"W":nd[9],"anio":[nd[1],j.get("publication_year")],"citas":[nd[4],j.get("cited_by_count")],"doi_ok":(nd[8] or "").lower()==doi,"titulo_ok":(j.get("title") or "").strip()[:40].lower()==nd[0].strip()[:40].lower(),
    "autores_sitio_en_openalex":f"{len(mine&aids)}/{len(mine)}"})
PW=collections.defaultdict(set)
for i,nd in enumerate(N):
  for a in nd[6]:PW[pa[a]].add(i)
for p in random.sample(range(len(P)),30):
  aid=au[P[p][1][0]][0];j=get(f"https://api.openalex.org/authors/{aid}?select=id,display_name,works_count,cited_by_count,orcid&{M}")
  if "_err" in j: out["personas"].append({"A":aid,"err":j["_err"]});continue
  ws=PW[p];tot=sum(N[i][4] for i in ws)
  # ¿los trabajos del mapa siguen en ese perfil? (muestra de hasta 5)
  smp=list(ws)[:5];ok=0
  for i in smp:
    w=get(f"https://api.openalex.org/works/{N[i][9]}?select=authorships&{M}")
    ids={(a["author"].get("id") or "").split("/")[-1] for a in w.get("authorships",[])}
    ok+= bool(ids & {au[a][0] for a in P[p][1]})
  out["personas"].append({"A":aid,"nombre":[P[p][0],j.get("display_name")],"trabajos_mapa":len(ws),"works_count_openalex":j.get("works_count"),"citas_mapa":tot,"citas_openalex_total":j.get("cited_by_count"),
    "orcid_ok":(P[p][2] or "")==((j.get("orcid") or "").replace("https://orcid.org/","")),"trabajos_mapa_en_perfil":f"{ok}/{len(smp)}"})
json.dump(out,open('auditoria/fir18/openalex_check.json','w'),ensure_ascii=False,indent=1)
T=out["trabajos"];Pp=out["personas"]
def dif(a):return a[1] is not None and a[0]!=a[1]
print("trabajos: anio distinto",sum(dif(t["anio"]) for t in T if "anio" in t),"citas distintas",sum(dif(t["citas"]) for t in T if "citas" in t),
 "citas OA>sitio",sum(t["citas"][1]>t["citas"][0] for t in T if "citas" in t and t["citas"][1] is not None),"doi mal",sum(not t["doi_ok"] for t in T if "doi_ok" in t),"titulo mal",sum(not t["titulo_ok"] for t in T if "titulo_ok" in t),"errores",sum("err" in t for t in T))
print("personas: orcid mal",sum(not x["orcid_ok"] for x in Pp if "orcid_ok" in x),"trabajos fuera de perfil",[x["trabajos_mapa_en_perfil"] for x in Pp if "trabajos_mapa_en_perfil" in x and x["trabajos_mapa_en_perfil"].split("/")[0]!=x["trabajos_mapa_en_perfil"].split("/")[1]],"errores",sum("err" in x for x in Pp))
