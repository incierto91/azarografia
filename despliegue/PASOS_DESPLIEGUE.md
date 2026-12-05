# Pasos para desplegar Azarografía (cuando Mauricio lo apruebe)

Nada de esto se ha ejecutado contra Cloudflare. El comando único es `despliegue/desplegar.sh`; sin argumentos solo simula.

## Antes (una vez)
1. Comprar el dominio **azarografia.com** (el .mx quizá después) y agregarlo como zona en Cloudflare.
   El dominio es una variable: `AZAR_DOMINIO` (por omisión `https://azarografia.com`) o `config.json → dominio`.
   Si cambia, rearmar el sitio: `AZAR_DOMINIO=https://otro.com python3 actualizar.py --sin-descarga`.
2. Instalar wrangler (pedir aprobación; no está instalado en la caja): `npm i -g wrangler`.
3. Crear un token de API de Cloudflare con permisos mínimos: Pages (editar), Workers Scripts (editar), Workers Routes de la zona, D1 (editar).
4. Registrar la app de ORCID (redirect `https://azarografia.com/api/callback`): con aprobación.
5. Crear el widget de Turnstile para azarografia.com → clave pública y secreta.
6. (Opcional, imágenes 3D para compartir) bucket R2 `azarografia-og` con dominio `img.azarografia.com` y token de R2 solo para ese bucket.
7. (Correos, solo con aprobación) Cloudflare Email Service: dar de alta azarografia.com, remitente `avisos@azarografia.com`,
   descomentar `[[send_email]]` y `REMITENTE` en `cloudflare/worker/wrangler.toml`, y cambiar `ENVIO` a `cloudflare`.
   Costo: con el plan Workers Paid (5 USD/mes) incluye 3,000 correos/mes y luego 0.35 USD por cada 1,000.

## Variables de entorno (nunca en archivos)
`CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID ORCID_CLIENT_ID ORCID_CLIENT_SECRET TURNSTILE_SECRET SAL ADMIN_TOKEN AZAR_TURNSTILE_SITEKEY`
y, si hay imágenes en `og_r2/`, `R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY`. Para local: `cloudflare/worker/.dev.vars.example`.

## El comando
```
./despliegue/desplegar.sh                                    # simulación: revisa, arma el paquete y muestra cada comando
CONFIRMO_MAURICIO=si ./despliegue/desplegar.sh --de-verdad   # real
```
Hace, en orden:
0. Revisión: dominio del sitio armado = `AZAR_DOMINIO`, `validar.py` en verde, 33 pruebas del Worker, variables presentes.
1. Paquete de Pages en `despliegue/paquete_pages/`: el sitio en `/economia/`, Functions `/economia/a/[id]` y `/economia/t/[id]`
   (las ~44 mil fichas salen de 128 fragmentos JSON; Pages recibe ~5,200 archivos, límite 20,000), `_headers`, `/ → /economia/`,
   `llms.txt` y `robots.txt` también en la raíz. En la copia, `sitio.json` recibe la URL de la API y la clave pública de Turnstile.
2. D1 `azarografia`: la crea si no existe y aplica `cloudflare/worker/schema.sql` (todo `IF NOT EXISTS`, repetible).
3. Worker `azarografia-api` en `azarografia.com/api/*`: secretos por `wrangler secret put` desde el entorno; `ENVIO=prueba`.
4. `wrangler pages deploy` del proyecto `azarografia` (rama main) y conectar el dominio en el panel de Pages (una vez).
5. R2: `subir_r2.py og_r2 --subir` sube solo lo nuevo o cambiado.
6. Comprobación con curl de la portada, `llms.txt` y `/api/yo`.

## Después
- Probar con correos propios: suscripción, confirmación, baja en un clic, buzón y reclamar perfil con ORCID.
- Google Search Console: dar de alta el dominio y enviar `https://azarografia.com/economia/sitemap.xml`.
- La rutina mensual (`actualizar.py`) rearma, valida y deja borradores; volver a desplegar con el mismo comando.
