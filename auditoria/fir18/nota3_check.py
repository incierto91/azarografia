# Comprobaciones C1/C1b/C2 de la nota 3 sellada (prereg-taleb 8eedb6f). Solo lectura.
import json,glob,collections,math
D=json.load(open('sitio/datos/sitio.json'));O={}
for f in glob.glob('sitio/datos/vn/o/*.json'):O.update(json.load(open(f)))
N=D['nodes'];pa=D['pa'];P=D['P']
PW=collections.defaultdict(set)
for i,nd in enumerate(N):
  if nd[9] in O:
    for a in nd[6]:PW[pa[a]].add(i)
def wil(k,n,z=1.96):
  p=k/n;d=1+z*z/n;c=(p+z*z/(2*n))/d;h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [round(c-h,4),round(c+h,4)]
def cob(sel):
  ws=[sel(p) for p in PW];k=sum(0.1<=O[N[i][9]]['x']<=0.9 for i in ws);n=len(ws);ic=wil(k,n);pt=k/n
  return {"n":n,"cobertura":round(pt,4),"ic95":ic,"pasa":0.75<=pt<=0.85 and ic[0]<=0.85 and ic[1]>=0.75}
R={"C1_mas_citada":cob(lambda p:max(PW[p],key=lambda i:(N[i][4],-i))),"C1b_mas_reciente":cob(lambda p:max(PW[p],key=lambda i:(N[i][1],i)))}
pares=[(p,i) for p in PW for i in PW[p]];top=lambda i:1-O[N[i][9]]['x']<=0.10
k=sum(top(i) for p,i in pares);R["C2_global"]={"n":len(pares),"frac":round(k/len(pares),4),"ic95":wil(k,len(pares)),"pasa":0.09<=k/len(pares)<=0.11}
B={"1":(1,1),"2-4":(2,4),"5-9":(5,9),"10+":(10,10**9)}
for b,(lo,hi) in B.items():
  pp=[(p,i) for p,i in pares if lo<=len(PW[p])<=hi];kk=sum(top(i) for p,i in pp)
  R["C2_k_"+b]={"n":len(pp),"personas":len({p for p,_ in pp}),"frac":round(kk/len(pp),4),"ic95":wil(kk,len(pp)),"pasa":0.08<=kk/len(pp)<=0.12}
R["personas_con_obra_VN"]=len(PW);R["personas_con_alguna_obra_top10"]=sum(any(top(i) for i in PW[p]) for p in PW)
json.dump(R,open('auditoria/fir18/nota3_resultados.json','w'),ensure_ascii=False,indent=1);print(json.dumps(R,ensure_ascii=False,indent=1))
