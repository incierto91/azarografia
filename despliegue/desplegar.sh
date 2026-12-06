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
WR="${WRANGLER:-$B/herramientas/node_modules/.bin/wrangler}"; [[ -x "$WR" ]] || WR="$(command -v wrangler || true)"
export PYTHONPATH="$B/despliegue" WRANGLER_CACHE_DIR="${WRANGLER_CACHE_DIR:-/tmp/wrangler-cache}"
paso(){ echo; echo "== $*"; }
cf(){ [[ "$1" == wrangler ]] && set -- "$WR" "${@:2}"; if [[ $REAL == 1 ]]; then echo "+ $*"; "$@"; else echo "[simulación] $*"; fi; }
falta=()
paso "0. Revisión previa (dominio $DOM, ruta $RUTA, proyecto Pages $PROY)"
[[ "$DOM" == https://* ]] || { echo "AZAR_DOMINIO debe empezar con https://"; exit 1; }
grep -q "$DOM$RUTA" sitio/llms.txt || { echo "sitio/ se armó con otro dominio. Rearma: AZAR_DOMINIO=$DOM python3 actualizar.py --sin-descarga"; exit 1; }
python3 analisis/validar.py sitio >/dev/null || { echo "validar.py falla: no se despliega (ver validacion.json)"; exit 1; }
echo "validar.py: OK"
( cd cloudflare/worker && node test/worker.test.mjs >/dev/null 2>&1 ) && echo "pruebas del Worker: OK" || { echo "pruebas del Worker fallan"; exit 1; }
[[ -n "$WR" && -x "$WR" ]] || falta+=("wrangler (npm i wrangler en herramientas/)")
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-280c1842b6b083371462e84c76de5a82}"
for v in CLOUDFLARE_API_TOKEN; do [[ -n "${!v:-}" ]] || falta+=("$v"); done
if (( ${#falta[@]} )); then echo "Falta: ${falta[*]}"; [[ $REAL == 1 ]] && exit 1; fi

paso "1. Paquete de Pages (local): sitio en $RUTA, Functions con el mismo prefijo, redirección de / a $RUTA"
rm -rf "$PAQ"; mkdir -p "$PAQ/raiz${RUTA%/}" "$PAQ/functions${RUTA%/}"
cp -al sitio/. "$PAQ/raiz${RUTA%/}/" 2>/dev/null || cp -a sitio/. "$PAQ/raiz${RUTA%/}/"
SJ="$PAQ/raiz${RUTA%/}/datos/sitio.json"; rm -f "$SJ"; cp sitio/datos/sitio.json "$SJ"   # copia real: se le pone la API y Turnstile
NJ="$PAQ/raiz${RUTA%/}/datos/nucleo.json"; rm -f "$NJ"; cp sitio/datos/nucleo.json "$NJ"   # v1.4.2: el sitio arranca con el núcleo; también lleva la API y Turnstile
for J in "$SJ" "$NJ"; do python3 - "$J" "$DOM/api" "${AZAR_TURNSTILE_SITEKEY:-}" <<'PY'
import json,sys;p,api,tk=sys.argv[1:];D=json.load(open(p));D["meta"]["api"]=api
if tk: D["meta"]["turnstile"]=tk
json.dump(D,open(p,"w"),ensure_ascii=False,separators=(",",":"))
PY
done
cp -a cloudflare/functions/. "$PAQ/functions${RUTA%/}/"
if [[ "$RUTA" != "/" ]]; then mv "$PAQ/functions${RUTA%/}/_lib" "$PAQ/functions/_lib"; sed -i 's#"\.\./_lib/#"../../_lib/#' "$PAQ"/functions${RUTA%/}/*/*.js; fi
{ sed "s#^/#${RUTA%/}/#" cloudflare/_headers; printf '/sw.js\n  Service-Worker-Allowed: /\n/manifest.webmanifest\n  Content-Type: application/manifest+json\n  Cache-Control: public, max-age=3600\n'; } > "$PAQ/raiz/_headers"
if [[ "$RUTA" == "/" ]]; then printf 'https://www.%s/* https://%s/:splat 301\n' "$HOST" "$HOST" > "$PAQ/raiz/_redirects"; else printf '/ %s 302\n' "$RUTA" > "$PAQ/raiz/_redirects"; fi
[[ "$RUTA" == "/" ]] || for x in llms.txt robots.txt; do cp sitio/$x "$PAQ/raiz/$x"; done   # también en la raíz del dominio, donde los buscan los agentes
# app instalable (PWA): manifest, service worker e íconos en la raíz (alcance "/"); el SW precarga el cascarón de $RUTA
if [[ "$RUTA" != "/" ]]; then cp sitio/manifest.webmanifest "$PAQ/raiz/"; cp -a sitio/iconos "$PAQ/raiz/iconos"; cp sitio/offline.html "$PAQ/raiz${RUTA%/}/offline.html"; fi
if [[ "$RUTA" != "/" ]]; then sed "s#const BASE=\"/\";#const BASE=\"$RUTA\";#" sitio/sw.js > "$PAQ/raiz/sw.js"; rm -f "$PAQ/raiz${RUTA%/}/sw.js"; fi
[[ -f "$PAQ/raiz/favicon.ico" ]] || cp sitio/iconos/favicon.ico "$PAQ/raiz/favicon.ico"
echo "{}" > "$PAQ/package.json"   # wrangler guarda su cache junto al package.json mas cercano
python3 despliegue/versionar_assets.py "$PAQ/raiz${RUTA%/}" "$PAQ/functions${RUTA%/}"   # css/js con ?v=hash: sin purga de caché, el despliegue se ve de inmediato
N=$(find "$PAQ/raiz" -type f | wc -l); echo "archivos en Pages: $N (límite 20 000)"; (( N < 20000 )) || { echo "demasiados archivos"; exit 1; }

paso "2. Turnstile (azarografia.com y www)"
if [[ $REAL == 1 ]]; then eval "$(python3 despliegue/cf_turnstile.py)"; echo "sitekey: ${AZAR_TURNSTILE_SITEKEY}"; else echo "[simulación] cf_turnstile.py crea el widget y exporta sitekey y secreto (sin mostrarlos)"; fi
for J in "$SJ" "$NJ"; do python3 - "$J" "${AZAR_TURNSTILE_SITEKEY:-}" <<'PY'   # la clave pública del widget se escribe tras crearlo
import json,sys;p,tk=sys.argv[1:];D=json.load(open(p))
if tk: D["meta"]["turnstile"]=tk
json.dump(D,open(p,"w"),ensure_ascii=False,separators=(",",":"))
PY
done
: "${SAL:=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')}"; : "${ADMIN_TOKEN:=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')}"

paso "3. D1: base y esquema (CREATE TABLE IF NOT EXISTS: se puede repetir sin borrar nada)"
mkdir -p "$GEN"; cp cloudflare/worker/wrangler.toml "$GEN/wrangler.toml"
sed -i "s#^main = .*#main = \"$B/cloudflare/worker/src/index.js\"#" "$GEN/wrangler.toml"
if [[ $REAL == 1 ]]; then
  ID=$("$WR" d1 list --json | python3 -c 'import json,sys;print(next((d["uuid"] for d in json.load(sys.stdin) if d["name"]=="azarografia"),""))')
  [[ -n "$ID" ]] || { "$WR" d1 create azarografia >/dev/null; ID=$("$WR" d1 list --json | python3 -c 'import json,sys;print(next(d["uuid"] for d in json.load(sys.stdin) if d["name"]=="azarografia"))'); }
  sed -i "s#PENDIENTE-crear-con-wrangler-d1-create#$ID#" "$GEN/wrangler.toml"; echo "D1 azarografia: $ID"
else echo "[simulación] wrangler d1 create azarografia (si no existe)"; fi
cf wrangler d1 execute azarografia --remote --yes --file "$B/cloudflare/worker/schema.sql" --config "$GEN/wrangler.toml"

paso "4. Worker /api (ENVIO=prueba) y secretos desde el entorno"
cf wrangler deploy --config "$GEN/wrangler.toml" --route "$HOST/api/*" \
   --var "SITE_ORIGIN:$DOM" --var "REDIRECT_URI:$DOM/api/callback" --var "TURNSTILE_SITEKEY:${AZAR_TURNSTILE_SITEKEY:-1x00000000000000000000AA}" --var "ENVIO:prueba"
if [[ $REAL == 1 ]]; then   # sin la clave y el secreto del widget propio los formularios no funcionarían: no se publica así
  [[ -n "${AZAR_TURNSTILE_SITEKEY:-}" && -n "${TURNSTILE_SECRET:-}" ]] || { echo "Falta la clave o el secreto del widget de Turnstile de azarografia: no se despliega el Worker con la clave de prueba"; exit 1; }
  YA=$("$WR" secret list --config "$GEN/wrangler.toml" 2>/dev/null || true)   # SAL y ADMIN_TOKEN no se rotan en cada despliegue
fi
for s in ORCID_CLIENT_ID ORCID_CLIENT_SECRET TURNSTILE_SECRET SAL ADMIN_TOKEN; do
  if [[ $REAL == 1 && ( $s == SAL || $s == ADMIN_TOKEN ) && "$YA" == *"\"$s\""* ]]; then echo "= secreto $s ya existe, no se cambia"; continue; fi
  if [[ -z "${!s:-}" ]]; then echo "(sin $s: se omite; ORCID queda desactivado hasta registrar la app)"; continue; fi
  if [[ $REAL == 1 ]]; then printf '%s' "${!s}" | "$WR" secret put "$s" --config "$GEN/wrangler.toml" >/dev/null 2>&1 && echo "+ secreto $s" || { echo "falló el secreto $s"; exit 1; }
  else echo "[simulación] printf \$$s | wrangler secret put $s"; fi
done
echo "(ENVIO sigue en «prueba»: ningún correo sale hasta que Mauricio apruebe servicio y remitente)"
# www → apex con 301 (Worker mínimo en la ruta www.<dominio>/*)
cat > "$GEN/www.toml" <<EOT
name = "azarografia-www"
main = "$B/despliegue/www_redirect.js"
compatibility_date = "2026-11-01"
EOT
cf wrangler deploy --config "$GEN/www.toml"
[[ $REAL == 1 ]] && python3 despliegue/cf_dominios.py ruta_www || echo "[simulación] ruta www.$HOST/* → azarografia-www"

paso "5. R2: bucket, dominio img.$HOST y tarjetas ya renderizadas"
if [[ $REAL == 1 ]]; then
  "$WR" r2 bucket list 2>/dev/null | grep -q "azarografia-og" || "$WR" r2 bucket create azarografia-og
  python3 despliegue/cf_dominios.py r2dominio
  if [[ -d og_r2/og ]]; then n=0; while IFS= read -r f; do k="${f#og_r2/}"; "$WR" r2 object put "azarografia-og/$k" --file "$f" --content-type image/jpeg --cache-control "public, max-age=604800" --remote >/dev/null && n=$((n+1)); done < <(find og_r2/og -name '*.jpg'); echo "tarjetas subidas a R2: $n"; fi
else echo "[simulación] bucket azarografia-og, dominio img.$HOST, subir og_r2/og/*.jpg"; fi

paso "6. Pages: proyecto, sitio estático + Functions, dominios y DNS"
if [[ $REAL == 1 ]]; then python3 despliegue/cf_dominios.py proyecto; fi
( cd "$PAQ" && cf wrangler pages deploy raiz --project-name "$PROY" --branch main --commit-dirty=true )
if [[ $REAL == 1 ]]; then python3 despliegue/cf_dominios.py pages; python3 despliegue/cf_dominios.py dns; else echo "[simulación] dominios apex y www + CNAME proxied"; fi

paso "7. Comprobación"
cf curl -fsS "$DOM/" -o /dev/null
cf curl -fsS "$DOM/llms.txt" -o /dev/null
cf curl -fsS "$DOM/api/yo" -o /dev/null
[[ $REAL == 1 ]] && echo "LISTO: desplegado en $DOM/" || echo "SIMULACIÓN TERMINADA: no se tocó Cloudflare. Paquete en despliegue/paquete_pages/."
