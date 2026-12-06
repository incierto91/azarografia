# FIR-18: qué recibe cada una de las 24,011 personas, v1.4.0 (antes) contra v1.4.1 (después). Solo lectura de sitio/datos.
import json,glob,collections
D=json.load(open('sitio/datos/sitio.json'));V=json.load(open('sitio/datos/veredicto.json'));A=json.load(open('sitio/datos/vn/a.json'))
O={};[O.update(json.load(open(f))) for f in glob.glob('sitio/datos/vn/o/*.json')]
N=D['nodes'];g=D['g'];P=D['P'];au=D['auth'];pa=D['pa'];pj=D['pj']
PW=collections.defaultdict(set)
for i,nd in enumerate(N):
  for a in nd[6]:PW[pa[a]].add(i)
tp={p for p,ws in PW.items() if any(N[i][9] in O for i in ws)}   # regla E1 (nota 3, C1 pasa)
c=collections.Counter()
for p in range(len(P)):
  ws=PW[p];aids=[au[a][0] for a in P[p][1]];e=next((A['a'][x] for x in aids if x in A['a']),None)
  tw=any(g['l'][i]>=0 for i in ws);pjp=any(pj[i]>=0 for i in ws);vp=bool(V['p'].get(aids[0]))
  vn_antes=bool(e and (e.get('S') or (e.get('V5') and e['V5'][1]>=6 and (e['V5'][0]-.5)/e['V5'][1]>=.5) or (e.get('top') in O)))
  vn_desp=vn_antes or p in tp
  tot=sum(N[i][4] for i in ws)
  comp=tw or pjp or vp or vn_antes
  c['personas']+=1
  c['comparativo_con_n (gemelos, percentil justo, veredicto o 10k mundos)']+=comp
  c['solo_gemelos_o_percentil (sin veredicto ni 10k)']+=comp and not (vp or vn_antes)
  c['nada_comparativo']+= not comp
  c['10k_mundos_antes']+=vn_antes;c['10k_mundos_despues']+=vn_desp
  c['veredicto_persona_o_10k_antes']+=vp or vn_antes;c['veredicto_persona_o_10k_despues']+=vp or vn_desp
  c['cero_citas (antes: «0 de 100 historias» y «más que el 0 %»; después: conteo amable)']+=tot==0
  c['gemelos_con_nombre_en_perfil_antes']+=bool(e and e.get('top') in O);c['gemelos_con_nombre_en_perfil_despues']+=bool((e and e.get('top') in O) or p in tp)
print(json.dumps(dict(c),ensure_ascii=False,indent=1));json.dump(dict(c),open('auditoria/fir18/cobertura_antes_despues.json','w'),ensure_ascii=False,indent=1)
