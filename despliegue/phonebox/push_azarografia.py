#!/usr/bin/env python3
"""Azarografía -> PhoneBox (tarjeta push 'azarografia'). Solo cifras agregadas; sin IP ni datos personales.
Fuente 1 (preferida): https://azarografia.com/api/admin/estadisticas (conteo propio: sin bots ni nuestras visitas).
   Token en el Llavero de macOS, servicio 'azarografia-stats'.
Fuente 2 (mientras la ruta no exista): analítica de Cloudflare (GraphQL, solo lectura; INCLUYE bots).
   Token en el Llavero, servicio 'azarografia-cf-analytics'. Nunca en este archivo ni en el plist.
Solo biblioteca estándar de Python 3. Uso: push_azarografia.py [--seco]  (--seco imprime la tarjeta sin enviarla)"""
import json, os, re, ssl, subprocess, sys, urllib.request, urllib.error, datetime
CTX = ssl.create_default_context(cafile='/etc/ssl/cert.pem') if os.path.exists('/etc/ssl/cert.pem') else ssl.create_default_context()
STATS_URL = 'https://azarografia.com/api/admin/estadisticas?dias=7'
ZONA = 'a10f12d56f8ad424b02f1e5602e47999'
PUSH_URL = 'http://127.0.0.1:8765/api/push/azarografia?ttl=1200'
UA = {'User-Agent': 'phonebox-azarografia/1'}
MX = datetime.timezone(datetime.timedelta(hours=-6))

def llavero(servicio):
    r = subprocess.run(['security', 'find-generic-password', '-s', servicio, '-w'], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ''

def http(url, tok=None, data=None):
    h = dict(UA)
    if tok: h['Authorization'] = 'Bearer ' + tok
    if data is not None: h['Content-Type'] = 'application/json'
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h), timeout=25, context=CTX) as f: return json.load(f)

def bandera(cc):
    cc = (cc or '').upper()
    if len(cc) != 2 or not cc.isalpha() or cc in ('XX', 'T1', '??'): return '🏳️'
    return ''.join(chr(0x1F1E6 + ord(c) - 65) for c in cc)

def k(n):
    n = int(n)
    return f'{n/1000:.1f}k'.replace('.0k', 'k') if n >= 10000 else f'{n:,}'

FUENTE = {'x': 'X', 'google': 'Google', 'directo': 'Directo', 'interno': None, 'bing': 'Bing', 'duckduckgo': 'DuckDuckGo'}
def fuente_top(orig):
    # X, Google, directo u otro (dominio); "interno" (navegar dentro del sitio) no cuenta como fuente
    agg = {}
    for o in orig:
        c = o['clave']; nombre = FUENTE.get(c, 'Otro') if c in FUENTE else 'Otro'
        if nombre is None: continue
        agg[nombre] = agg.get(nombre, 0) + o['n']
    if not agg: return '—'
    n, v = max(agg.items(), key=lambda x: x[1])
    return f'{n} · {v}'

def nombre_pagina(ruta):
    m = re.match(r'^/([at])/([A-Za-z0-9]+)/?$', ruta or '')
    if not m: return {'/': 'Portada', '/metodos/': 'Métodos', '/pulso/': 'Pulso'}.get(ruta, ruta or '—')
    try:
        req = urllib.request.Request(f'https://azarografia.com{ruta}', headers=UA)
        with urllib.request.urlopen(req, timeout=15, context=CTX) as f: t = f.read(20000).decode('utf8', 'ignore')
        t = re.search(r'<title>([^<]*)</title>', t).group(1).split(' · ')[0].split(' | ')[0].split(':')[0].strip()
        return (('Perfil: ' if m.group(1) == 'a' else 'Trabajo: ') + t)[:44]
    except Exception:
        return ('Perfil ' if m.group(1) == 'a' else 'Trabajo ') + m.group(2)

def tarjeta_propia(tok):
    s = http(STATS_URL, tok); h = s['hoy_detalle']; p = s['periodo']; hoy = s['dias'][-1]
    top = (h['top_paginas'] or [None])[0]
    it = [{'label': 'Visitantes · hoy / 7 días', 'value': f"{hoy['visitantes']} · {p['visitantes_dia']}"},
          {'label': 'Vistas hoy', 'value': str(hoy['vistas'])},
          {'label': 'Fuente principal hoy', 'value': fuente_top(h['origenes'])},
          {'label': 'Países hoy', 'value': ' · '.join(f"{bandera(x['clave'])} {x['clave']} {x['n']}" for x in h['paises'][:3]) or '—'}]
    for c in h['ciudades'][:3]:
        it.append({'label': '📍 ' + c['clave'], 'value': str(c['n'])})
    it.append({'label': 'Más visto hoy', 'value': (nombre_pagina(top['clave']) + f" · {top['n']}") if top else '—'})
    return {'title': 'Azarografía · hoy · sin bots', 'items': it}

def gql(tok, q):
    r = http('https://api.cloudflare.com/client/v4/graphql', tok, json.dumps({'query': q}).encode())
    if r.get('errors'): raise RuntimeError(str(r['errors'])[:200])
    return r['data']['viewer']['zones'][0]

def tarjeta_cloudflare(tok):
    ahora = datetime.datetime.now(MX); d0 = ahora.replace(hour=0, minute=0, second=0, microsecond=0)
    z = lambda t: t.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    f = f'datetime_geq:"{z(d0)}",datetime_lt:"{z(d0 + datetime.timedelta(days=1))}",edgeResponseContentTypeName:"html",edgeResponseStatus:200'
    ini = (ahora - datetime.timedelta(days=7)).astimezone(datetime.timezone.utc).strftime('%Y-%m-%d')
    fin = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')
    zz = gql(tok, '{viewer{zones(filter:{zoneTag:"%s"}){d:httpRequests1dGroups(limit:10,filter:{date_geq:"%s",date_leq:"%s"},orderBy:[date_ASC]){dimensions{date} sum{pageViews} uniq{uniques}}'
                  ' a:httpRequestsAdaptiveGroups(limit:3,filter:{%s},orderBy:[count_DESC]){count dimensions{clientCountryName}}'
                  ' p:httpRequestsAdaptiveGroups(limit:1,filter:{%s},orderBy:[count_DESC]){count dimensions{clientRequestPath}}}}}' % (ZONA, ini, fin, f, f))
    dias = zz['d']; hoy = dias[-1] if dias else {'sum': {'pageViews': 0}, 'uniq': {'uniques': 0}}
    top = (zz['p'] or [None])[0]
    it = [{'label': 'Visitantes · hoy / 7 d (con bots)', 'value': f"{k(hoy['uniq']['uniques'])} · {k(sum(x['uniq']['uniques'] for x in dias))}", 'level': 'warn'},
          {'label': 'Vistas hoy (con bots)', 'value': k(hoy['sum']['pageViews'])},
          {'label': 'Fuente principal hoy', 'value': 'sin dato (plan gratis)'},
          {'label': 'Países hoy', 'value': ' · '.join(f"{bandera(x['dimensions']['clientCountryName'])} {x['dimensions']['clientCountryName']} {k(x['count'])}" for x in zz['a']) or '—'},
          {'label': 'Contador propio (sin bots)', 'value': 'llega con la v1.3.2'},
          {'label': 'Más visto hoy', 'value': (nombre_pagina(top['dimensions']['clientRequestPath']) + f" · {top['count']}") if top else '—'}]
    return {'title': 'Azarografía · hoy · con bots', 'items': it}

def main():
    t = llavero('azarografia-stats'); card = None
    if t:
        try: card = tarjeta_propia(t)
        except (urllib.error.URLError, RuntimeError, KeyError, ValueError) as e: print('conteo propio no disponible:', e, file=sys.stderr)
    if card is None:
        c = llavero('azarografia-cf-analytics')
        if not c: sys.exit('sin token en el Llavero (azarografia-stats ni azarografia-cf-analytics)')
        card = tarjeta_cloudflare(c)
    body = json.dumps(card, ensure_ascii=False).encode()
    if '--seco' in sys.argv: print(json.dumps(card, ensure_ascii=False, indent=1)); return
    q = urllib.request.Request(PUSH_URL, data=body, method='POST', headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(q, timeout=10) as f: print('push', f.status, flush=True)

if __name__ == '__main__':
    try: main()
    except urllib.error.URLError as e: sys.exit('error: %s' % e)
