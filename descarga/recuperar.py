import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,os
from comun import get,paged,REM
SEL="id,doi,title,publication_year,publication_date,type,language,is_paratext,is_retracted,cited_by_count,counts_by_year,referenced_works,authorships,primary_location,locations_count,primary_topic,topics,citation_normalized_percentile,fwci,ids"
mx=json.load(open(CP.CAMPO["revistas_nacionales"])); ids=[s["id"].split("/")[-1] for s in mx]
src="primary_location.source.id:"+"|".join(ids)
out=[]
for yr in ["1800-2009","2010-2017","2018-2030"]:
    out+=paged(src+f","+CP.FILTRO+",institutions_distinct_count:0,publication_year:{yr}",SEL)
    print(yr,len(out),REM[0],flush=True)
json.dump(out,open("u/candidatos_sin_afiliacion.json","w"))
