#!/usr/bin/env bash
# Escaneo de secretos con rg y patrones propios sobre lo que git va a versionar (sin instalar nada).
# Sale con 1 si encuentra algo. Uso: ./despliegue/escanear_secretos.sh
set -uo pipefail; cd "$(dirname "$0")/.."
LISTA=$(mktemp); git ls-files --cached --others --exclude-standard > "$LISTA"
PAT='(AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,}|xox[abpr]-[A-Za-z0-9-]{10,}|sk-[A-Za-z0-9]{32,}|AIza[0-9A-Za-z_-]{35}|eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}|(api[_-]?key|secret|token|password|contraseña|bearer)["'"'"' ]*[:=]["'"'"' ]*[A-Za-z0-9_\-]{24,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})'
HALL=$(xargs -d '\n' -a "$LISTA" rg -n --no-heading -I -e "$PAT" 2>/dev/null | rg -v '1x0000000000000000000000000000000AA|1x00000000000000000000AA|PENDIENTE|example\.com|pon-aqui|APP-XXXX')
# archivos que nunca deben ir: correos de suscriptores, D1 local, buzón, secretos
PROHIB=$(rg -n '(local_mock\.sqlite|buzon\.json|\.secrets|\.dev\.vars$|suscriptores|salida_prueba/|\.env$)' "$LISTA")
CORREOS=$(xargs -d '\n' -a "$LISTA" rg -o -n --no-heading -I '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}' 2>/dev/null | rg -v 'montiel\.caos@gmail\.com|@example\.(com|org)|tu@correo|avisos@azarografia|noreply@|git@github|@users\.noreply|ejemplo|prueba|@[0-9]|\.(png|jpg|svg|woff2)' | sort -u)
GRANDES=$(xargs -d '\n' -a "$LISTA" -I{} find {} -maxdepth 0 -type f -size +50M 2>/dev/null)
N=$(wc -l < "$LISTA"); rm -f "$LISTA"
echo "archivos revisados: $N"
[[ -z "$HALL" ]] && echo "patrones de secretos: 0" || { echo "POSIBLES SECRETOS:"; echo "$HALL" | cut -c1-160; }
[[ -z "$PROHIB" ]] && echo "archivos prohibidos: 0" || { echo "ARCHIVOS PROHIBIDOS:"; echo "$PROHIB"; }
[[ -z "$CORREOS" ]] && echo "correos personales: 0" || { echo "CORREOS A REVISAR:"; echo "$CORREOS" | cut -c1-160; }
[[ -z "$GRANDES" ]] && echo "archivos > 50 MB: 0" || { echo "ARCHIVOS > 50 MB (van al release):"; echo "$GRANDES"; }
[[ -z "$HALL$PROHIB$GRANDES" ]]
