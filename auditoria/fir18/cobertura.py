# FIR-18: qué ve cada persona y cada trabajo en v1.4.0 (solo lectura de sitio/datos)
import json,collections,glob
D=json.load(open('sitio/datos/sitio.json'));V=json.load(open('sitio/datos/veredicto.json'))
A=json.load(open('sitio/datos/vn/a.json'));O={}
for f in glob.glob('sitio/datos/vn/o/*.json'):O.update(json.load(open(f)))
N=D['nodes'];g=D['g'];P=D['P'];au=D['auth'];pa=D['pa'];NP=len(P)
PW=collections.defaultdict(list)
for i,nd in enumerate(N):
  for a in set(nd[6]):PW[pa[a]].append(i)
Wid={nd[9]:i for i,nd in enumerate(N)}
R=collections.Counter();tiers=collections.Counter();ej=collections.defaultdict(list)
nw_dist=collections.Counter()
for p in range(NP):
  ws=PW[p];aids=[au[a][0] for a in P[p][1]]
  c=[N[i][4] for i in ws];tot=sum(c);R['personas']+=1
  if not ws:R['sin_trabajos']+=1;continue
  nw_dist[min(len(ws),10)]+=1
  tw=[i for i in ws if g['l'][i]>=0]
  vp=V['p'].get(aids[0]); vp_any=any(V['p'].get(x) for x in aids)
  if vp_any and not vp:R['ver_p_solo_en_perfil_no_primero']+=1
  e=next((A['a'][x] for x in aids if x in A['a']),None)
  ow=[O[N[i][9]] for i in ws if N[i][9] in O]
  contra=[o for o in ow if 1-o['x']<=0.10]
  wv=[V['v'][i] for i in ws]
  ok_wv=[x for x in wv if x in 'eib']
  S=bool(e and e.get('S'));V5=bool(e and e.get('V5') and e['V5'][1]>=6 and (e['V5'][0]-.5)/e['V5'][1]>=.5)
  gem_p=bool(e and e.get('top') and e['top'] in O and len(O[e['top']].get('g',[]))==3)
  for k,v in [('cero_citas',tot==0),('con_gemelos(Frente a sus gemelos)',bool(tw)),('veredicto_persona(VER.p, 1er perfil)',bool(vp)),
      ('veredicto_persona_e',bool(vp and vp['v']=='encima')),('veredicto_persona_b',bool(vp and vp['v']=='debajo')),
      ('alguna_obra_con_veredicto_e/i/b',bool(ok_wv)),('alguna_obra_e',('e' in wv)),
      ('VN_persona_clave',bool(e)),('VN_S_mil_vidas',S),('VN_contra_autor',bool(S and 1-e['S'][1]<=.1)),('VN_despertar_mostrado',V5),('VN_gemelos_con_nombre_perfil',gem_p),
      ('VN_alguna_obra',bool(ow)),('VN_alguna_obra_contra',bool(contra)),('VN_alguna_obra_gemelos3',any(len(o.get('g',[]))==3 for o in ow)),
      ('un_solo_trabajo',len(ws)==1),('mas_de_1_trabajo(Cuándo llegó)',len(ws)>1)]:
    if v:R[k]+=1
  # niveles de valor (excluyentes, de mejor a peor)
  if S:t='1 Mil vidas (veredictos VN de autor)'
  elif vp and vp['v']=='encima':t='2 Veredicto persona: Más de lo que se veía venir'
  elif vp:t='3 Veredicto persona dentro/debajo'
  elif contra:t='4 Sin veredicto de persona, pero alguna obra Contra las probabilidades (oculta en el perfil hoy salvo VN)'
  elif 'e' in wv:t='5 Alguna obra «Más de lo que se veía venir»'
  elif ok_wv:t='6 Alguna obra con veredicto dentro/debajo'
  elif tw:t='7 Solo comparación con gemelos (sin veredicto)'
  else:t='8 Nada comparativo (solo Otras historias/Arranque)'
  tiers[t]+=1
  if len(ej[t])<5:ej[t].append([P[p][0],aids[0],len(ws),tot])
# trabajos
W=collections.Counter()
for i,nd in enumerate(N):
  W['trabajos']+=1;v=V['v'][i]
  W['ver_'+{'e':'encima','i':'dentro','b':'debajo','p':'pronto','n':'sin_info','s':'sin_gemelos',' ':'vacío'}.get(v,v)]+=1
  if g['l'][i]>=0:W['con_gemelos']+=1
  if nd[9] in O:W['VN_obra']+=1; W['VN_contra']+= (1-O[nd[9]]['x']<=.1)
  if nd[4]==0:W['cero_citas']+=1
  if nd[1]>=2024:W['anio>=2024']+=1
out={'personas':dict(R),'niveles':dict(sorted(tiers.items())),'ejemplos':ej,'n_trabajos_por_persona(10=10+)':dict(sorted(nw_dist.items())),'trabajos':dict(W),
  'VN_a_claves':len(A['a']),'VN_obras':len(O)}
json.dump(out,open('auditoria/fir18/cobertura.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False,indent=1))
