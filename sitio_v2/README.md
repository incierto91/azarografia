# Azarografía = página web del artículo β — en línea en https://azarografia.com (desde el 11 dic 2026)

«La bola de nieve que casi no rueda» · preprint doi:10.5281/zenodo.25098683 · datos y código doi:10.5281/zenodo.25098685.

## Rutas
| Ruta | Qué es |
|---|---|
| `/` · `/en/` | El artículo: gemelos, β, «¿Cómo rueda tu artículo?», reto, nivel, rechazos, predicción sellada, límites, método, cita |
| `/articulo/W…/` · `/en/paper/W…/` | Enlace permanente por artículo (metadatos propios) |
| `/beta/api/{obra,buscar,ejemplos}` | Proxy a OpenAlex con caché de 7 días (secreto `OPENALEX_API_KEY` solo en el servidor) |
| `/mexico/…` · `/en/mexico/…` | Estudio anterior (México), movido aquí |
| `/a/A…/` · `/t/W…/` (y `/en/…`) · `/mexico/api/buscar` | Perfiles y obras del estudio México (URL antiguas intactas) |
| `/hallazgos/`, `/mapa/`… `/bola-de-nieve/…`, `/en/snowball/…` | Redirecciones 301 a las rutas nuevas |

## Actualización de datos (honesto)
- Las cifras del artículo son las publicadas (v1, 11 dic 2026); no se recalculan.
- Único proceso programado: `scheduled()` (cron semanal, `wrangler.toml`) vuelve a pedir a OpenAlex los 12 artículos clásicos precargados y guarda el JSON con fecha en una base D1 propia (`DB_V2`, tabla `kv`). Activo: lunes 03:00 hora de Ciudad de México (`0 9 * * 1` UTC). Probado en local con un almacén simulado (`/__cron`, 12 llamadas).
- Cualquier otro artículo se consulta en el momento (caché 7 días).
- El estudio México no se actualiza solo: está fechado (6 dic 2026).

## Probar
`OPENALEX_MAILTO=… node dev/servidor.mjs 8793` y `python3 dev/capturar.py` (capturas + consola) · `python3 dev/og.py` (imágenes OG).
`_v2_mexico/` conserva la versión anterior completa.

## Despliegue
`node despliegue/desplegar.mjs subir` (assets, D1, secreto, cron, workers.dev) · `ruta` (azarografia.com/*) · `quitar-ruta` (vuelve al sitio Pages anterior). Requiere `CLOUDFLARE_API_TOKEN_AZAR`; la clave de OpenAlex se lee de `~/.secrets/openalex_api_key` y nunca se imprime ni se guarda en el repositorio.
`/api/*` lo sigue atendiendo el worker anterior (`cloudflare/` en la raíz del repositorio); las páginas viejas que no existen aquí se sirven desde azarografia.pages.dev.

## Licencias
Código: MIT (`LICENSE`). Textos y figuras: CC BY 4.0 (`LICENSE-TEXTO.md`). Datos de OpenAlex: CC0.
