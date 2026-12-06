#!/usr/bin/env bash
# Reproducir Azarografía de punta a punta. Uso: ./reproducir.sh [todo|descargar|cifras|sitio|validar|pruebas|release]
# Semillas fijas (ver reproducir.py). Sin claves: OpenAlex es público (CC0).
set -euo pipefail
B="$(cd "$(dirname "$0")" && pwd)"; cd "$B"; PY="${PY:-python3}"; QUE="${1:-todo}"
descargar(){ cd descarga
  for s in universo.py recuperar.py ampliar_hm.py construir.py fuentes_hm.py autores.py instituciones.py citantes.py citantes_meta.py citantes_fechas.py \
           percentil_justo_n.py percentil_justo_hist.py percentiles.py resumenes.py crossref.py; do echo "→ descarga/$s"; $PY "$s"; done; cd "$B"; }
cifras(){ $PY reproducir.py; }            # sale con 1 si alguna cifra queda fuera de tolerancia
sitio(){ cd analisis; [ -d /workspace/incierto-ideas/mexico/impacto_aleatorio_hm/datos ] && $PY veredictos_nuevos.py; $PY armar_sitio.py; $PY og.py ../sitio; $PY estaticos.py ../sitio
  ( $PY -m http.server 8789 --bind 127.0.0.1 -d ../sitio >/dev/null 2>&1 & echo $! > /tmp/azar_srv.pid; sleep 1
    $PY prerender.py ../sitio http://127.0.0.1:8789/ || true; kill "$(cat /tmp/azar_srv.pid)" ); cd "$B"; }
validar(){ $PY analisis/validar.py sitio; }
pruebas(){ node cloudflare/worker/test/worker.test.mjs; node web/pruebas/buscador.test.js; }
release(){ mkdir -p releases; V=$($PY -c 'import json;print(json.load(open("cambios.json"))[0]["version"])')
  tar -czf "releases/azarografia-datos-v$V.tar.gz" datos/*.json datos/*.csv datos/derivados 2>/dev/null || true
  tar -czf "releases/azarografia-sitio-v$V.tar.gz" sitio
  ls -lh releases; echo "Artefactos listos en releases/ (no se subió nada)."; }
case "$QUE" in todo) descargar; cifras; sitio; validar;; descargar|cifras|sitio|validar|pruebas|release) "$QUE";; *) echo "uso: $0 [todo|descargar|cifras|sitio|validar|pruebas|release]"; exit 2;; esac
