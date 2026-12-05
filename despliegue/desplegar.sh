#!/usr/bin/env bash
# Despliegue de Azarografía en un solo comando: Pages (sitio + Functions) + Worker (/api) + D1 + R2.
#
#   ./despliegue/desplegar.sh              SIMULACIÓN (por omisión): arma el paquete local, revisa todo e imprime
#                                          cada comando de Cloudflare sin ejecutarlo. No toca Cloudflare.
#   CONFIRMO_MAURICIO=si ./despliegue/desplegar.sh --de-verdad
#                                          despliegue real. SOLO con la aprobación de Mauricio.
#
# Variables (nunca en archivos):
#   AZAR_DOMINIO            https://azarografia.com (por omisión)
#   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID       (las lee wrangler)
#   ORCID_CLIENT_ID, ORCID_CLIENT_SECRET, TURNSTILE_SECRET, SAL, ADMIN_TOKEN   (secretos del Worker)
#   AZAR_TURNSTILE_SITEKEY  clave pública de Turnstile (si falta, el sitio usa la de prueba y el buzón no sirve en producción)
#   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY  (solo si hay imágenes en og_r2/ para subir)
#   AZAR_PAGES_PROYECTO     nombre del proyecto de Pages (por omisión: azarografia)
# Requiere wrangler ya instalado (no se instala nada aquí).
set -euo pipefail
B="$(cd "$(dirname "$0")/.." && pwd)"; cd "$B"
REAL=0; [[ "${1:-}" == "--de-verdad" ]] && REAL=1
if [[ $REAL == 1 && "${CONFIRMO_MAURICIO:-}" != "si" ]]; then echo "Falta CONFIRMO_MAURICIO=si: el despliegue real espera la aprobación de Mauricio."; exit 2; fi
DOM="${AZAR_DOMINIO:-https://azarografia.com}"; DOM="${DOM%/}"; HOST="${DOM#https://}"
RUTA="$(python3 -c 'import json;r=json.load(open("config.json")).get("ruta","/").strip("/");print("/"+r+"/" if r else "/")')"
PROY="${AZAR_PAGES_PROYECTO:-azarografia}"
PAQ="$B/despliegue/paquete_pages"; GEN="$B/despliegue/generado"
paso(){ echo; echo "== $*"; }
cf(){ if [[ $REAL == 1 ]]; then echo "+ $*"; "$@"; else echo "[simulación] $*"; fi; }
falta=()
paso "0. Revisión previa (dominio $DOM, ruta $RUTA, proyecto Pages $PROY)"
[[ "$DOM" == https://* ]] || { echo "AZAR_DOMINIO debe empezar con https://"; exit 1; }
grep -q "$DOM$RUTA" sitio/llms.txt || { echo "sitio/ se armó con otro dominio. Rearma: AZAR_DOMINIO=$DOM python3 actualizar.py --sin-descarga"; exit 1; }
python3 analisis/validar.py sitio >/dev/null || { echo "validar.py falla: no se despliega (ver validacion.json)"; exit 1; }
echo "validar.py: OK"
( cd cloudflare/worker && node test/worker.test.mjs >/dev/null 2>&1 ) && echo "pruebas del Worker: OK" || { echo "pruebas del Worker fallan"; exit 1; }
command -v wrangler >/dev/null || falta+=("wrangler (no instalado: pedir aprobación para instalarlo)")
for v in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID ORCID_CLIENT_ID ORCID_CLIENT_SECRET TURNSTILE_SECRET SAL ADMIN_TOKEN AZAR_TURNSTILE_SITEKEY; do [[ -n "${!v:-}" ]] || falta+=("$v"); done
if (( ${#falta[@]} )); then echo "Falta: ${falta[*]}"; [[ $REAL == 1 ]] && exit 1; fi

paso "1. Paquete de Pages (local): sitio en $RUTA, Functions con el mismo prefijo, redirección de / a $RUTA"
rm -rf "$PAQ"; mkdir -p "$PAQ/raiz${RUTA%/}" "$PAQ/functions${RUTA%/}"
cp -al sitio/. "$PAQ/raiz${RUTA%/}/" 2>/dev/null || cp -a sitio/. "$PAQ/raiz${RUTA%/}/"
SJ="$PAQ/raiz${RUTA%/}/datos/sitio.json"; rm -f "$SJ"; cp sitio/datos/sitio.json "$SJ"   # copia real: se le pone la API y Turnstile
python3 - "$SJ" "$DOM/api" "${AZAR_TURNSTILE_SITEKEY:-}" <<'PY'
import json,sys;p,api,tk=sys.argv[1:];D=json.load(open(p));D["meta"]["api"]=api
if tk: D["meta"]["turnstile"]=tk
json.dump(D,open(p,"w"),ensure_ascii=False,separators=(",",":"))
PY
cp -a cloudflare/functions/. "$PAQ/functions${RUTA%/}/"
if [[ "$RUTA" != "/" ]]; then mv "$PAQ/functions${RUTA%/}/_lib" "$PAQ/functions/_lib"; sed -i 's#"\.\./_lib/#"../../_lib/#' "$PAQ"/functions${RUTA%/}/*/*.js; fi
{ sed "s#^/#${RUTA%/}/#" cloudflare/_headers; printf '/sw.js\n  Cache-Control: no-cache\n  Service-Worker-Allowed: /\n/manifest.webmanifest\n  Content-Type: application/manifest+json\n  Cache-Control: public, max-age=3600\n'; } > "$PAQ/raiz/_headers"
if [[ "$RUTA" == "/" ]]; then printf 'https://www.%s/* https://%s/:splat 301\n' "$HOST" "$HOST" > "$PAQ/raiz/_redirects"; else printf '/ %s 302\n' "$RUTA" > "$PAQ/raiz/_redirects"; fi
for x in llms.txt robots.txt; do cp sitio/$x "$PAQ/raiz/$x"; done   # también en la raíz del dominio, donde los buscan los agentes
# app instalable (PWA): manifest, service worker e íconos en la raíz (alcance "/"); el SW precarga el cascarón de $RUTA
cp sitio/manifest.webmanifest "$PAQ/raiz/"; cp -a sitio/iconos "$PAQ/raiz/iconos"; cp sitio/offline.html "$PAQ/raiz${RUTA%/}/offline.html" 2>/dev/null || true
sed "s#const BASE=\"/\";#const BASE=\"$RUTA\";#" sitio/sw.js > "$PAQ/raiz/sw.js"; rm -f "$PAQ/raiz${RUTA%/}/sw.js"
for f in favicon.ico; do cp sitio/iconos/$f "$PAQ/raiz/$f"; done
N=$(find "$PAQ/raiz" -type f | wc -l); echo "archivos en Pages: $N (límite 20 000)"; (( N < 20000 )) || { echo "demasiados archivos"; exit 1; }

paso "2. D1: base y esquema (CREATE TABLE IF NOT EXISTS: se puede repetir sin borrar nada)"
mkdir -p "$GEN"; cp cloudflare/worker/wrangler.toml "$GEN/wrangler.toml"
sed -i "s#^main = .*#main = \"$B/cloudflare/worker/src/index.js\"#" "$GEN/wrangler.toml"
if grep -q PENDIENTE "$GEN/wrangler.toml"; then
  if [[ $REAL == 1 ]]; then ID=$(wrangler d1 list --json | python3 -c 'import json,sys;print(next((d["uuid"] for d in json.load(sys.stdin) if d["name"]=="azarografia"),""))')
    [[ -n "$ID" ]] || ID=$(wrangler d1 create azarografia | grep -oE '[0-9a-f]{8}-[0-9a-f-]{27}' | head -1)
    sed -i "s#PENDIENTE-crear-con-wrangler-d1-create#$ID#" "$GEN/wrangler.toml"; echo "D1 id: $ID"
  else echo "[simulación] wrangler d1 create azarografia   (si no existe; el id se escribe en despliegue/generado/wrangler.toml)"; fi
fi
cf wrangler d1 execute azarografia --remote --file "$B/cloudflare/worker/schema.sql" --config "$GEN/wrangler.toml"

paso "3. Worker /api: secretos desde variables de entorno y despliegue"
for s in ORCID_CLIENT_ID ORCID_CLIENT_SECRET TURNSTILE_SECRET SAL ADMIN_TOKEN; do
  if [[ $REAL == 1 ]]; then printf '%s' "${!s}" | wrangler secret put "$s" --config "$GEN/wrangler.toml" >/dev/null; echo "+ secreto $s"
  else echo "[simulación] printf \$${s} | wrangler secret put $s"; fi
done
cf wrangler deploy --config "$GEN/wrangler.toml" --route "$HOST/api/*" \
   --var "SITE_ORIGIN:$DOM" --var "REDIRECT_URI:$DOM/api/callback" --var "TURNSTILE_SITEKEY:${AZAR_TURNSTILE_SITEKEY:-1x00000000000000000000AA}" --var "ENVIO:prueba"
echo "(ENVIO sigue en «prueba»: ningún correo sale hasta que Mauricio apruebe servicio y remitente)"

paso "4. Pages: sitio estático + Functions (/a/ y /t/ desde fragmentos)"
( cd "$PAQ" && cf wrangler pages deploy raiz --project-name "$PROY" --branch main --commit-dirty=true )

paso "5. R2: imágenes para compartir (solo las nuevas o cambiadas)"
if [[ -d og_r2/og ]]; then
  if [[ $REAL == 1 ]]; then python3 analisis/subir_r2.py og_r2 --subir; else python3 analisis/subir_r2.py og_r2; fi
else echo "og_r2/ vacío: primero  python3 analisis/og3d.py og_r2 --todos -j 6  (con el sitio servido en :8787)"; fi

paso "6. Comprobación"
cf curl -fsS "$DOM$RUTA" -o /dev/null
cf curl -fsS "$DOM${RUTA}llms.txt" -o /dev/null
cf curl -fsS "$DOM/api/yo" -o /dev/null
[[ $REAL == 1 ]] && echo "LISTO: desplegado en $DOM$RUTA" || echo "SIMULACIÓN TERMINADA: no se tocó Cloudflare. Paquete en despliegue/paquete_pages/."
