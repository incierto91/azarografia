# Plan de despliegue v1.3.2 (analítica propia) — NADA de esto se ha ejecutado

Estado local: código del Worker listo, 36 pruebas en verde (`node cloudflare/worker/test/worker.test.mjs`), candidato del sitio en `sitio_candidato/` con `validar.py` sin errores ni avisos,
`wrangler deploy --dry-run` del Worker correcto (30.4 KiB). Sin commit, etiqueta, push ni secretos.

## Qué cambia en Cloudflare
1. **D1 `azarografia`** (id en `despliegue/generado/wrangler.toml`): `schema.sql` agrega 2 tablas con `CREATE TABLE IF NOT EXISTS` (no toca `visitas`, `reportes`, `suscripciones`, `buzon`, etc.):
   - `est_conteo(dia, dim, clave, n)`: solo conteos (vistas, visitantes, origen, página, país, ciudad, excluidas).
   - `est_visitantes(dia, h)`: código hash(sal + día + IP + agente) de los visitantes de HOY; se borran los de días anteriores en cada visita nueva. Nunca la IP.
   Comando: `wrangler d1 execute azarografia --remote --yes --file cloudflare/worker/schema.sql --config despliegue/generado/wrangler.toml`
2. **Worker `azarografia-api`** (ruta `azarografia.com/api/*`): `wrangler deploy --config despliegue/generado/wrangler.toml --route "azarografia.com/api/*" --var TURNSTILE_SITEKEY:0x4AAAAAAGhwwyhFHtj-5O-k`
   (las demás variables salen del toml y coinciden con las vivas: ORCID_BASE, SITE_ORIGIN, REDIRECT_URI, MOCK=0, AVISO_VERSION, ENVIO=prueba; los secretos vivos ADMIN_TOKEN, SAL y TURNSTILE_SECRET se conservan).
   Cambios de comportamiento: `POST /api/visita` excluye bots y visitas propias y registra las tablas nuevas (sigue escribiendo `visitas`, ahora sin bots ni nosotros); nuevas rutas `GET /api/admin/estadisticas` (Bearer STATS_TOKEN, solo agregados) y `GET /api/nc/<NC_SECRET>` (pone la cookie `nc=1`, HttpOnly, Secure, 400 días). Sin los secretos nuevos ambas rutas responden 401/404.
3. **Secretos nuevos del Worker** (valores aleatorios; se guardan también en el Llavero del iMac / en ~/.secrets de la caja, nunca en el repositorio ni en pantalla):
   - `STATS_TOKEN`: acceso a `/api/admin/estadisticas` (el iMac lo guarda en el Llavero, servicio `azarografia-stats`).
   - `NC_SECRET`: parte secreta de la URL de «no contar» que Mauricio abre una vez en cada dispositivo.
   - `OWN_SALT` y `OWN_IPS_H`: sal y lista de códigos sha256(sal|IP) de las IP de salida de la caja (cambian entre peticiones: se vieron 3; la IP nunca se guarda). Mauricio se excluye por cookie.
4. **Pages `azarografia`** (rama main): paquete con `sitio_candidato` (v1.3.2). Respecto de la v1.3.1 viven distintos solo: pie «v1.3.2», `cambios/`, `llms*.txt`, `metodos.md`/`metodos/` (changelog y texto de privacidad), `app.js` (texto de privacidad), `sw.js`/`vivo.js` (sello de caché) y `codigo.zip`. Cero diferencias en fichas, `resultados.json`, `otras/meta.json`; `sitio.json` solo cambia `meta.version`, `meta.cambios`, y la clave pública de Turnstile se reinyecta del sitio vivo al empaquetar. `fecha_datos` queda en 2026-12-05.
   Se empaqueta con los pasos 1 y 6 de `desplegar.sh` (sin crear Turnstile, R2 ni DNS) y `wrangler pages deploy raiz --project-name azarografia --branch main`.
5. **Git**: un commit «v1.3.2: conteo de visitas sin bots ni visitas propias», etiqueta `v1.3.2`, `git push origin main --follow-tags` (sin force). Si FIR-13 publica antes, la actualización de personas pasa a v1.3.3.
## Después del despliegue
- Mauricio abre `https://azarografia.com/api/nc/<NC_SECRET>` una vez en cada dispositivo (la URL se le entrega por un canal privado, no en el repositorio).
- El iMac guarda `STATS_TOKEN` en el Llavero (`azarografia-stats`); `push_azarografia.py` pasa solo a la fuente propia (sin bots) en la siguiente actualización de 5 minutos.
- Comprobación: `curl -H "Authorization: Bearer …" https://azarografia.com/api/admin/estadisticas` y que 5 visitas de prueba (una con la cookie, una con curl) se clasifiquen bien.
## Revertir
Worker anterior: `wrangler rollback` (o redeploy del commit v1.3.1); las tablas nuevas son aditivas y se pueden dejar. Pages: promover el despliegue anterior en el panel.
