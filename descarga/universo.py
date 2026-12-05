import sys as _s,os as _o;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),".."));import campo as CP
import json,os,sys
from comun import get,paged,REM
SEL="id,doi,title,publication_year,publication_date,type,language,is_paratext,is_retracted,cited_by_count,counts_by_year,referenced_works,authorships,primary_location,locations_count,primary_topic,topics,citation_normalized_percentile,fwci,ids"
F=CP.FILTRO_PAIS+","+CP.FILTRO
os.makedirs("u",exist_ok=True)
for yr in ["1800-1999","2000-2009","2010-2014","2015-2018","2019-2021","2022-2023","2024-2030"]:
    fn=f"u/mx_{yr}.json"
    if os.path.exists(fn): continue
    R=paged(F+f",publication_year:{yr}",SEL); json.dump(R,open(fn,"w")); print(yr,len(R),"rem",REM[0],flush=True)
