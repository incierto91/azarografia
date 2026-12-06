# Mantenimiento del sitio (nombre tentativo: «Azarografía: el azar en las citas de la economía de México»)

Autor y responsable: Mauricio Montiel (ORCID 0009-0007-3344-6243).
Nada de lo descrito aquí está desplegado ni publicado. Los pasos que requieren cuentas o publicar están en la sección 9 y necesitan aprobación.

## 1. Actualización mensual (un solo comando)

```bash
cd incierto-ideas/mexico
python3 actualizar.py            # completo
python3 actualizar.py --sin-descarga   # rearma con los datos ya descargados
python3 actualizar.py --sin-og         # omite las imágenes para X (rápido)
python3 actualizar.py --seco           # arma y valida, pero no reemplaza sitio/
```

Pasos (registro en `actualizacion.log`):

1. Respaldo de `datos/`, `descarga/` y `sitio/` en `respaldos/<fecha>/`.
2. Descarga completa del universo desde OpenAlex (≈110 llamadas), altas manuales, `ampliar_hm.py` (v1.4.0: trabajos de revistas de economía clasificados en otro campo, escritos por economistas con afiliación MX; necesita el marco de autores `cobertura/amplio/datos/`, que no va en el repositorio; salida `descarga/u/hm_nuevos.json`; `AZAR_HM=0` lo ignora), `construir.py` (aplica la capa de correcciones), citantes incrementales, metadatos de citantes (`citantes_meta.py`), histogramas mundiales para el percentil justo (años recientes cada mes; completo cada `hist_completo_cada_meses` = 6 meses).
3. Modelos: `series.py`, `modelo.py`, `modelo2.py`, `kernel_acumulado.py`, `gemelos.py`.
4. Datos del sitio: `build_datos.py`, `personas.py`, `layout_fa2.py` (ForceAtlas2 con arranque tibio: antes se copia `datos/layout_fa2.json` a `datos/layout_fa2_prev.json`; usa `entorno/bin/python` porque necesita `fa2_modified`), `percentil_justo.py`, `dato_positivo.py`, `citan.py`, `rigor.py`, `csn_mx.py`, `colaboradores.py`, `ventaja.py`, `fuentes_alt.py`.
5. Novedades del mes en `datos/meta.json`; arma `sitio_candidato/` (`armar_sitio.py`) y las imágenes OG/X (`og.py`).
6. Validaciones (`validar.py`) sobre el candidato. Si fallan, no se toca `sitio/` y se restaura el respaldo.
7. Agrega una entrada a `cambios.json` (registro de cambios visible en el sitio) y cambia `sitio_candidato/` por `sitio/`.

El entorno: `python3 -m venv --system-site-packages entorno && entorno/bin/pip install fa2_modified` (la instalación global está bloqueada por PEP 668).

## 2. Limitación de OpenAlex

- Sin clave, el presupuesto gratuito es de ≈ $0.10 diarios por IP ($0.0001 por llamada).
- Los filtros `from_updated_date` / `from_created_date` piden el plan Member+ (error verificado «Plan upgrade required»). Por eso el mes se baja completo y los citantes nuevos se piden por año de publicación.
- Una clave gratuita de OpenAlex (`POST /api-keys`) daría más margen. **Es solo una propuesta; no se ha solicitado.**
- `group_by` devuelve como máximo 200 grupos; las colas de los histogramas se completan con conteos `cited_by_count:>c-1`.

## 3. Capa local de correcciones

Archivo `correcciones.json` (raíz). La aplican `descarga/construir.py` y `analisis/personas.py` en cada corrida; nunca se pierde con la descarga.

```json
{
 "excluir_trabajos":  [{"work":"W…","motivo":"…","reporte":12}],
 "quitar_autoria":    [{"autor":"A…","work":"W…","motivo":"…"}],
 "agregar_trabajos":  [{"work":"W…","motivo":"…"}],
 "fusionar_autores":  [{"autores":["A…","A…"],"motivo":"…"}],
 "no_fusionar":       [{"autores":["A…","A…"],"motivo":"…"}],
 "institucion":       [{"autor":"A…","institucion":"I…","motivo":"…"}]
}
```

Flujo de revisión de reportes:

1. Los reportes llegan al Worker (`POST /reporte`, tabla `reportes` de D1). Tipos: artículo que no es mío, falta un artículo, perfil duplicado, institución incorrecta. Son anónimos: se guarda un hash SHA-256 de IP + día + sal, con un límite de 20 por día.
2. Exportar: `curl -H "Authorization: Bearer $ADMIN_TOKEN" https://<api>/admin/reportes > reportes.json` (o `wrangler d1 execute … --json`).
3. `python3 analisis/reportes.py reportes.json` → `correcciones_propuestas.json` (nunca modifica `correcciones.json`).
4. Revisar a mano y copiar lo aceptado a `correcciones.json`. Siempre que se pueda, pedir también la corrección de raíz: el modal del sitio enlaza a los formularios oficiales de OpenAlex y a ORCID.

## 4. Validaciones (no publicar si fallan)

`analisis/validar.py <sitio> [n0] [c0]` → `validacion.json`. Revisa:

- tamaños y número de archivos (límite de Pages);
- etiquetas OG/Twitter de la portada y de los perfiles;
- tamaño y peso de las imágenes 1200×630 / 1200×675;
- que los textos para X no pasen de 280 caracteres (`web/pruebas/x.test.js`);
- la prueba del buscador (top-1 / top-5);
- que el universo y las citas no caigan más de lo razonable frente al mes anterior.

Pruebas del Worker: `node --test cloudflare/worker/test/worker.test.mjs` (23 pruebas).

Decisiones de validación vigentes:

- **ventaja temprana:** no se publica (falló la calibración);
- **colaboradores:** se publican (pasó);
- **percentil justo:** recálculo directo con diferencia mediana de 0.005 puntos.

## 5. Percentil justo

Con `lt` = trabajos con menos citas, `eq` = empates y `n` = tamaño del grupo, en el mismo subcampo y año de todo OpenAlex:

`p = (lt + ½·eq)/n`

- Artículos y reseñas van juntos.
- Los demás tipos van por subcampo × año × tipo si n ≥ 500; si no, suben a campo × año × tipo, con aviso.
- Nunca se mezclan campos.
- El percentil que guarda OpenAlex se descartó (18 % de ceros entre trabajos con citas; Spearman 0.754).
- Archivos: `descarga/percentil_justo_hist.json` y `datos/percentil_justo.json`.

## 6. Imágenes para X / OG y límites de Cloudflare Pages

- Límites verificados en la documentación: 20 000 archivos en el plan gratuito, 100 000 en el de pago (con `PAGES_WRANGLER_MAJOR_VERSION=4`) y 25 MiB por archivo.
- **(Cambiado el 5 dic 2026, ver §14: las imágenes por persona pasan a R2; en Pages solo quedan las páginas `a/<id>/`.)** Antes: `og.py` generaba tres archivos (1200×630, 1200×675 y la página `a/<id>/`) para las `og_max` = 5000 personas con más citas, es decir 15 000 archivos más el resto del sitio, por debajo de 20 000. Las demás personas usan la Function `functions/a/[id].js` con la imagen genérica de portada.
- **Alternativa propuesta (no implementada):** un Worker que dibuje la imagen al vuelo (satori + resvg o workers-og) y la guarde en la caché del borde. Daría cobertura para todas las personas sin archivos estáticos.
- **Probar la vista previa en X:** el validador de X requiere publicar o tener una cuenta. No se ha hecho. Las maquetas están en `capturas_v3/x_vista_previa_*`. Una vez desplegado, se puede revisar la etiqueta con `curl -A Twitterbot https://<sitio>/a/<id>/`.

## 7. Analítica

No hay anuncios, rastreadores ni cookies de seguimiento. Si se activa la analítica, será Cloudflare Web Analytics, sin cookies: se pega el token en `config.json → cf_analytics_token` y el sitio lo declara automáticamente en Privacidad.

## 8. Figuras de red (estudio Barabási)

- **ForceAtlas2** (θ 1.2, gravedad 1, escala 2):
  - pesos: cita 1, trabajos consecutivos de la misma persona 2, tres vecinos temáticos 0.3;
  - arranque tibio desde la disposición del mes anterior;
  - esqueleto: filtro de disparidad α = 0.05 (Serrano, Boguñá y Vespignani 2009).
- **Área ∝ citas** con escala fija, conmutable entre lineal y logarítmica.
- **Kernel acumulado κ(k)** (`kernel_acumulado.py`):
  - pendiente 1 = sin apego; pendiente 2 = apego lineal (κ ∝ k^(β+1));
  - el ESTUDIO.md las rotulaba al revés, aquí está corregido;
  - nulo: Δk barajado dentro de edad × año × subcampo.

## 9. Pendiente de aprobación de Mauricio (no hecho)

1. Registrar el cliente de ORCID con tu cuenta (redirect URI `https://<dominio>/api/callback`). Primero prueba con sandbox.orcid.org.
2. Ver §21: `despliegue/desplegar.sh` crea la base D1 `azarografia` y aplica `cloudflare/worker/schema.sql`.
3. `wrangler secret put ORCID_CLIENT_SECRET`, `ADMIN_TOKEN` y `SAL`. Definir `ORCID_CLIENT_ID`.
4. Desplegar el Worker y el proyecto de Pages (`sitio/` + `cloudflare/functions` + `_headers`).
5. En `config.json`: `dominio` y `ruta` (URL pública), `api_perfiles`, `repo_url`, `doi_zenodo`, `contacto_privacidad` y, si quieres, `cf_analytics_token`.
6. Opcional: solicitar la clave gratuita de OpenAlex.
7. Opcional: depositar los datos y el código en Zenodo para obtener el DOI.

## 10. Campo científico, país y nombre del sitio como parámetros

El pipeline y el sitio no tienen el campo, el país ni el nombre escritos en el código. Todo sale de tres archivos:

| Archivo | Qué define |
|---|---|
| `config.json` → `sitio` | `nombre` (tentativo: Azarografía, `nombre_confirmado: false`), `subtitulo`, `titulo` (plantilla `{nombre}: {subtitulo}`) |
| `config.json` → `campo`, `pais`, `dominio`, `ruta` | qué perfiles usar (`economia`, `mx`) y la URL pública (`dominio` + `ruta`, p. ej. `https://ejemplo.mx` + `/economia/`) |
| `configuracion/campos/<campo>.json` | filtro de OpenAlex (`filtro_openalex`: concepto, campo o subcampo, p. ej. `primary_topic.field.id:20` o `primary_topic.subfield.id:2002`), nombre largo y corto, nombres de subcampos, grupos temáticos del mapa (reglas sobre el tópico de OpenAlex), lista de revistas nacionales del campo (`revistas_nacionales`) y textos (`red`, `campo_pais`, con `{pais}`, `{adj_f}`…) |
| `configuracion/paises/<pais>.json` | código ISO de OpenAlex (`MX`), nombre y adjetivos (mexicana, mexicanas, mexicanos), locale, siglas y nombres en español de instituciones, colección SciELO |

`campo.py` (raíz) los carga y los usa todo el pipeline:

- **Descarga:** `universo.py` usa `FILTRO_PAIS + FILTRO`; `recuperar.py` usa las revistas y el `FILTRO`; `construir.py` usa el país.
- **Percentil justo:** `percentil_justo_hist.py` y `percentil_justo.py` suben al campo del propio trabajo, nunca a un campo fijo.
- **Análisis y salida:** `build_datos.py`, `gemelos.py`, `fuentes_alt.py`, `og.py`, `validar.py` y `armar_sitio.py`.

Los textos del sitio en `web/` usan marcadores `{{SITIO}}`, `{{TITULO}}`, `{{SUBTITULO}}`, `{{RED}}`, `{{CAMPO}}`, `{{CAMPO_CORTO}}`, `{{CAMPO_PAIS}}`, `{{PAIS}}`, `{{PAIS_ADJ_F}}`, `{{PAIS_ADJ_FPL}}`, `{{PAIS_ADJ_MPL}}`, `{{LOCALE}}` y `{{URL}}`:

- `armar_sitio.py` los sustituye al copiar a `sitio/` y falla si queda alguno sin valor o si un texto lleva comillas.
- Los datos variables, como los nombres cortos de subcampos y de instituciones, viajan en `datos/sitio.json → meta.campo`.
- La Function `/a/<id>` lee `og/sitio.json`, que escribe `og.py`.
- `web/` es la fuente con marcadores. Para probar, siempre se usa la carpeta armada (`sitio/`); la prueba de X también la lee.

Para cambiar el nombre del sitio (cuando se confirme), edita `config.json → sitio` y corre:

```bash
python3 actualizar.py --sin-descarga
```

Las imágenes para X llevan el nombre, así que hay que regenerarlas (no uses `--sin-og`).

### Cómo agregar otra ciencia (no se ha hecho)

1. Copia `configuracion/campos/economia.json` a, por ejemplo, `configuracion/campos/sociologia.json`. Cambia `id`, `filtro_openalex`, nombres, subcampos, grupos temáticos, `revistas_nacionales` (un archivo nuevo en `descarga/`) y textos.
2. Usa **una copia del proyecto por campo**, por ejemplo `incierto-ideas/sociologia-mx/`, con su propio `config.json` (`campo`, `ruta: /sociologia/`, `sitio.subtitulo`). Las carpetas `datos/`, `descarga/` y `sitio/` son por campo; no se comparten.
3. Corre `python3 actualizar.py` en esa copia. Cada campo es un proyecto de Pages distinto o una ruta distinta del mismo dominio.
4. Revisa los textos del ensayo en `web/app.js`. Las cifras y los nombres ya son parámetros, pero algunas frases interpretativas (secciones 1 a 6) se escribieron mirando los resultados de economía y hay que releerlas con los resultados del nuevo campo.
5. Valida antes de publicar: `validar.py`, la prueba de X y la prueba del buscador.

Para pruebas rápidas, las variables de entorno `CAMPO` y `PAIS` sobrescriben `config.json`.

## 11. Robustez y replicabilidad

### Robustez

`analisis/robustez.py` genera `datos/robustez.json` y alimenta la Sección 7 del sitio (Tablas 4–6 y «Objeciones y respuestas»). Contiene:

- **Comparación de colas:** frente a la exponencial, la lognormal y la potencia truncada (método CSN; Vuong para modelos no anidados, χ² para el anidado). Se hace para el universo completo, sin autocitas, por subcampo, por periodo, con x_min fijos y para el mundo año por año.
- **Modelos dinámicos:** aptitud + apego; solo aptitud (β = 0); apego lineal (β = 1); apego sin aptitud (s → ∞).
- **Nulo barajado:** 12 réplicas que conservan el grado final de cada trabajo y el calendario de citas de cada cohorte.
- **Repeticiones de β** en ventanas de años, subcampos, sin autocitas y submuestras del 25% y 50%.
- **Desambiguación:** concentración por persona con tres reglas.

Semilla: 20261205. Tarda unos 10 minutos con 8 núcleos. Corre en cada actualización mensual después de `fuentes_alt.py`.

### Replicabilidad

`python3 reproducir.py` recalcula todas las cifras desde los datos descargados, sin red y con semillas fijas:

- exporta `datos/derivados/*.csv` y `MANIFIESTO.json` (SHA-256, semillas, versiones);
- escribe `reproducibilidad.json` con las diferencias frente a la corrida anterior.

Variantes:

- `--exportar`: solo exporta.
- `--layout`: recalcula también ForceAtlas2. La posición de los puntos cambia, las cifras no.

## 12. Tesis robusta (5 dic 2026) y regla del impacto aleatorio

**Tesis publicada (aprobada por Mauricio):** «Dos artículos iguales en lo que se ve al publicar pueden tener destinos muy distintos. En la economía de México, lo que se ve al publicar explica apenas un tercio de cuántas citas llega a tener un trabajo; el resto queda sin explicar: mezcla azar con lo que no se ve al publicar.» Pilares: gemelos p90/p10 ≈ 9.8; R² = 0.35 (65% sin explicar, igual con Semantic Scholar); 1% más citado = 27%. El apego preferencial ya no es la tesis: es la prueba de la Sección 5 (existe, pero modesto: exceso β ≈ 0.03 sobre el nulo).

**Orden del artículo:** 1 La idea · 2 Gemelos · 3 Extremistán y Mediocristán · 4 Cola pesada (ajuste tipo Pareto) · 5 Prueba del apego · 6 Ventaja temprana · 7 ¿Resiste? (con la regla del impacto aleatorio, Figura 7 y Tabla 7) · 8–13 sin cambios. El parche que reordenó está en `notas/parche_tesis_robusta.py` (y `_2.py`); la versión anterior de `web/app.js`, en `notas/app_antes_tesis_robusta.js`.

**Textos fijos que dependen de cifras.** «apenas un tercio» (portada, meta, ficha, X, og.py) y «casi 10 veces» (X) están escritos en el texto. `validar.py` falla si R² de gemelos sale de [0.28, 0.40] o p90/p10 de [9.0, 10.5]; si pasa, reescribe esos textos. Nueva plantilla `{{CAMPO_DE_PAIS}}` (configuracion/campos/<campo>.json → textos.campo_de_pais).

**Regla del impacto aleatorio** (`analisis/impacto_aleatorio.py` → `datos/impacto_aleatorio.json`; semilla 2016; ~10 s; corre en `actualizar.py` y `reproducir.py` después de robustez). Personas con ≥ 10 trabajos publicados hasta 2015; impacto = c10 (citas en los primeros 10 años) dividido entre el c10 medio de los trabajos del mapa del mismo año (Radicchi et al. 2008), porque el c10 medio casi se triplicó entre 2000 y 2015. Pruebas: KS contra la uniforme, χ² por quintiles y KS contra 200 carreras barajadas; se cumple si n ≥ 30 y las tres p ≥ 0.05. **Si deja de cumplirse, `armar_sitio.py` no publica el dato por perfil (por_persona), la sección y la Figura 7 desaparecen solas**, y `validar.py` falla si el dato por perfil se publica sin que se cumpla. El c10 sin normalizar NO se cumple (el mejor trabajo parece llegar al final por la inflación de citas) y se reporta en la Tabla 7.

**Dato amable en el perfil y la ficha:** «Tu trabajo más citado fue el n.º de tus N trabajos en el mapa (año). En la economía de México, el mejor trabajo de una carrera puede llegar en cualquier momento…». Solo personas con ≥ 10 trabajos y un solo perfil; usa citas totales (descriptivo); los empates se dicen.

**Imágenes OG:** las tarjetas por persona no llevan el subtítulo; si solo cambian textos del sitio basta `OG_SOLO_STUBS=1 python3 og.py ../sitio` (rehace portada y páginas /a/<id>/ en ~2 min).

## 13. Red 3D (visualización principal, 5 dic 2026)
- **Archivos.** `web/red3d.js` (módulo ES), `web/vendor/three/` (three r187, MIT, sin CDN; `addons/` trae solo EffectComposer,
  RenderPass, ShaderPass, MaskPass, Pass, UnrealBloomPass, CopyShader y LuminosityHighPassShader, con la importación de `three`
  cambiada a ruta relativa; ver `LEEME.txt`). Datos: `datos/red3d.bin` (posiciones, esqueleto, red completa con pesos y «gemelo con
  otro destino»), `datos/red3d_meta.json` (centro del campo, par de gemelos del recorrido), `datos/layout_3d.json` (z del mes anterior).
- **Cálculo (offline).** `analisis/gemelos.py` guarda en `gemelos.npz` el arreglo `otro` (para cada trabajo, el gemelo de su mismo
  grupo con el destino más opuesto) y `datos/gemelos_recorrido.json` (par del nivel A, ≥ 10 años, contraste más claro, sin DOI con otro
  año). `analisis/layout_3d.py` arma el binario. Orden en `actualizar.py`/`reproducir.py`: gemelos → … → layout_fa2 → layout_3d.
- **Rigor.** Radio = 1.1·√citas en unidades del mundo (área ∝ citas), mínimo 1.5; escala fija y leyenda visible. Bloom suave (0.38,
  umbral 0.5), halo y desenfoque durante los viajes son estéticos: el disco medible no cambia. Vista plana siempre a un clic.
- **Exploración.** Arrastre con inercia (clic derecho o Mayús: desplazar), rueda/pellizco con zoom suave, flechas y +/− con teclado,
  Esc sale de viaje/recorrido/ficha, doble clic vuelve al inicio. Pasar el cursor: título, autores, citas. Clic: viaje y ficha con
  «Visitar a su autor/coautor», «Quién lo/me cita», «Un gemelo con otro destino», «Sorpréndeme». Recorrido guiado de 5 paradas
  (cifras leídas de `D.rigor`, `D.impacto`, `D.robustez`; cada parada con n y fuente).
- **Calidad.** `detect()`: móvil, GPU débil (SwiftShader, llvmpipe…), ≤ 2 GB o ≤ 2 núcleos, o movimiento reducido → «ligera» (puntos,
  sin bloom). En «alta» mide 150 cuadros: si va a menos de ~30 fps quita el bloom y, si sigue lento, pasa a «ligera». Carga progresiva:
  nodos en el primer cuadro, sinapsis en el siguiente, bloom después. Sin WebGL: aviso y vista plana. Parámetros de prueba:
  `?calidad=alta|ligera`, `?bloom=no`, `?movimiento=reducido`, `?vista=plana`, `?grabar=1` (reloj manual para video).
- **Pruebas.** `analisis/validar.py` revisa el binario (firma, tamaño, gemelos en rango), los archivos de three y que no haya CDN.
  `analisis/capturas_3d.py --video` (capturas y MP4) y `notas/fps_3d.py` (fps en tiempo real; en la caja es GPU de software).

## 14. Imágenes para compartir: ego-red 3D en Cloudflare R2 (aprobado por Mauricio el 5 dic 2026; despliegue pendiente de su aprobación)
- **Qué es.** Cada persona (24,011) tiene dos imágenes con su ego-red 3D renderizada con el mismo motor del sitio
  (`R3.tarjeta` en `web/red3d.js`): sus trabajos en ámbar, coautores en verde agua, quién cita en marfil, el resto tenue; nombre,
  su dato (el mejor positivo verdadero, `hdText`), marca Azarografía y URL. `og/<id>.jpg` 1200×630 (Open Graph) y `og/x/<id>.jpg`
  1200×675 (X). JPEG 90, ~150 KB cada una (≈ 6.7 GB las 44,362; dentro de los 10 GB gratis de R2). El botón «Compartir mi resumen
  gráfico» usa la misma función en el navegador para el formato 1200×630.
- **Fuera de Pages.** `config.json → imagenes_compartir` = `{base: "https://img.azarografia.com/" (MARCADOR), bucket: "azarografia-og",
  ext: "jpg"}`. Con `base` lleno, `og.py` ya no escribe PNG por persona; solo las 5,000 páginas `a/<id>/` (y la portada), con
  `og:image`/`twitter:image` = `{base}og/[x/]<id>.jpg?v=AAAAMM` (la versión cambia con la descarga mensual para que X vuelva a pedirla).
  La Function `functions/a/[id].js` hace lo mismo para cualquier otro perfil (lee `img_base`, `img_ext`, `img_v` de `og/sitio.json`).
  Pages: **5,043 archivos** (antes 15,043). Con `base` vacío vuelve el esquema anterior (PNG estáticos en Pages, máx. `og_max`).
- **Generar.** `python3 analisis/og3d.py og_r2 --todos -j 6` (sitio armado servido en :8787, o `OG3D_URL`). Rehace solo las personas
  cuya ego-red cambió (`og_r2/manifiesto.json`). En la caja sin GPU: ~3.5–4 s por persona y pestaña; 6 pestañas ≈ 6 h la primera
  vez. `actualizar.py --og3d` lo hace sobre el candidato (servidor local en :8788) y luego corre `subir_r2.py` en simulación.
- **Subir (NO hecho; requiere aprobación).** `python3 analisis/subir_r2.py og_r2` simula y cuenta lo pendiente. Con `--subir` y las
  variables `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (token de R2 con escritura solo en el bucket; nunca en archivos)
  sube por la API S3 de R2 (firma SigV4 en Python puro, sin instalar nada) solo lo nuevo o cambiado (`og_r2/subidos.json`),
  con `Cache-Control: public, max-age=604800`.
- **Pasos de despliegue cuando Mauricio apruebe:** (1) crear el bucket `azarografia-og` en R2; (2) conectarle el dominio público
  `img.azarografia.com` (o el que se elija; cambiar `base`); (3) crear el token de R2; (4) `og3d.py --todos` y `subir_r2.py --subir`;
  (5) revisar 3 o 4 URL con `curl -I`; (6) desplegar Pages (que ya no lleva las PNG). Costo esperado: $0/mes en la capa gratuita
  (almacenamiento < 10 GB, < 1 M escrituras y < 10 M lecturas al mes); la Function cabe en las 100 k solicitudes diarias gratis.
- **Ejemplos** en `og3d_ejemplos/` (4 personas, incluida una con 2 citas y dos de El Colef). Propuesta y comparación de opciones:
  `notas/propuesta_og3d.md`.

## 15. Todas las citas con agrupamiento de aristas 3D (aprobado por Mauricio el 5 dic 2026)
- **Qué se dibuja.** Las 18,716 citas entre trabajos del mapa (antes, solo las 4,982 aristas del esqueleto por disparidad, que ahora
  quedan ocultas y solo sirven de apoyo al viaje). `analisis/haces_3d.py` precalcula un agrupamiento por fuerzas en 3D (FDEB,
  Holten y van Wijk 2009) con numpy: compatibilidad ángulo × escala × posición ≥ 0.55 entre las 40 aristas vecinas por punto medio,
  refuerzo ×1.25 si unen el mismo par de temas (para que se formen haces entre temas), ciclos de 1-2-4-8-16 puntos, paso 0.3 × la
  longitud mediana (140 u), resorte 0.01. Tarda ~45 s en la caja. Determinista.
- **Formato compacto.** `datos/haces3d.bin`: «HAZ1», M, 8 puntos de control, escala 8 (uint32) | extremos uint32 M×2 | puntos int16
  M×8×3 (1/8 de unidad). 18,716 aristas = **1.0 MB** (`haces3d_meta.json`: desvío medio de la recta ≈ 25 u).
- **En el navegador.** Catmull-Rom por los 10 puntos (extremos + 8): 18 tramos por arista en «alta» (673,776 vértices, opacidad base 0.02), 5 en
  «ligera» (187,160). Nivel de detalle en el sombreador: de lejos se ven los haces (la mezcla aditiva hace que su brillo crezca con el
  número de citas); al acercarse (de 1,500 a 420 u de la cámara) cada línea se endereza hacia su recta y se «deshila». Al
  seleccionar a una persona o un trabajo, sus citas (hechas y recibidas) toman trazo propio iluminado y el resto se atenúa.
  «Líneas exactas» muestra las rectas sin agrupar. Parámetro de prueba `?haces=no`.
- **Rigor.** El agrupamiento solo cambia la trayectoria visual: `validar.py` comprueba que las aristas de `haces3d.bin` son
  exactamente las citas de `sitio_datos.json`. El pie de figura lo declara y cita a Holten y van Wijk (2009).
- **fps medidos (Chrome headless con GPU por software; en GPU real, más):** escritorio «alta» sin bloom 22.5 fps (con haces) frente a
  21.4 (solo esqueleto): en software el costo está en los nodos y el relleno, no en las líneas; móvil «ligera» 36.9 fps (34.8 con
  una persona seleccionada) frente a 59.7 solo con esqueleto. Detalle en `capturas_3d/fps.json`.
- **Tarjetas con haces.** En la tarjeta de red personal (`R3.tarjeta`) las citas de la persona se dibujan con los mismos haces,
  iluminados, y el resto atenuado. Las rectas extra de `lineasEgo` solo quedan para coautores. Si cambia el diseño, sube
  `VERSION` en `analisis/og3d.py` (ahora «t9») para que el manifiesto vuelva a dibujar todo.

## 16. Textos del azar y definición única de gemelos (aprobado por Mauricio, 5 dic 2026)
- **Regla de redacción.** Ningún texto dice ni insinúa «pura suerte» ni que el 65% sea solo azar. Siempre: «el azar y lo que
  nadie puede anticipar al publicar» (que incluye calidad que no queda en los metadatos). `validar.py` falla si el sitio
  armado contiene «el resto es azar», «pura suerte», «puro azar», «solo azar», «casi idénticos», «se veían casi iguales»,
  «al tuyo el azar le dio» o «referencias parecidas:».
- **Gemelos: una sola definición** (`analisis/gemelos.py`, campo `definicion` de `gemelos.json`; la misma lista `NIVEL` en
  `web/app.js` y `web/red3d.js`, y `validar.py` comprueba que coincidan). Gemelos son trabajos **iguales en lo que se ve al
  publicar**. Cada trabajo queda en el nivel más estricto donde tiene al menos 10:
  A misma revista, mismo año, mismo número de autores (1, 2, 3, 4+) y mismo rango de referencias (0, 1–9, 10–24, 25–49, 50+);
  B misma revista, mismo bienio y mismo tipo de documento;
  C revistas del mismo cuartil de impacto, mismo año, mismo tema, número de autores, idioma y tipo;
  D mismo cuartil, bienio, subcampo, idioma, tipo y rango de referencias;
  E mismo cuartil, trienio, subcampo y tipo.
  Cuartil: impacto a 2 años de la revista según OpenAlex hoy (no el del año de publicación). Tipo: artículo o reseña /
  capítulo o libro / preprint / tesis / otro. Idioma: es / en / otro. No se comparan el texto ni las referencias mismas,
  solo su número. Reparto (n = 20,385 con gemelos): A 1,087 · B 6,053 · C 57 · D 8,562 · E 4,626.
- **Lo que se corrigió.** El recorrido 3 decía «con equipo y referencias parecidas»: falso, el nivel A iguala el número de
  autores y el rango de referencias, no el equipo ni las referencias. La ficha decía para el nivel E «mismo cuartil, años
  cercanos y mismo subcampo»: incompleto (faltaba el tipo); ahora cada ficha muestra la lista exacta de su nivel.

## 17. Prueba del resumen, ataque de Taleb y auditoría adversaria (5 dic 2026)
- `descarga/resumenes.py` → `descarga/fuentes/resumenes.json` (abstract_inverted_index de OpenAlex reconstruido; reanudable;
  ~7 min). sin recalcular tras la v1.4.0 (24,791 trabajos; ver `datos/resumenes`).
- `analisis/resumen_r2.py` → `datos/resumen_r2.json` (preregistro en REPORTE_FINAL §6). Ridge en numpy con λ por validación
  interna; TF-IDF + SVD (scipy) ajustados solo con el pliegue de entrenamiento. ~1 min.
- `analisis/taleb.py` → `datos/taleb.json`: Spearman², regresión cuantílica (pseudo-R² de Koenker y Machado en p50 y p90),
  R² en niveles, AUC y precisión@k para el top 10% y 1% por año. Reutiliza las funciones de `resumen_r2.py`.
- `analisis/auditoria.py` → `datos/auditoria.json`: R² de gemelos por idioma, DOI, origen, cohorte, ventana fija y en 24
  definiciones alternativas. ~1 min.
- Los tres van en `reproducir.py` después de `rigor.py`; `armar_sitio.py` los pasa a `sitio.json` (Tablas 8 y 9 y cuatro
  objeciones nuevas en la Sección 7). `validar.py` exige `resumen_r2.json` con n que cuadre con los gemelos, y avisa si el
  veredicto preregistrado llega a «sube mucho».
- **Escala.** El R² publicado está en log(1 + citas). Todo texto que diga «un tercio» o el 35% debe decir «en escala
  logarítmica» o «log(1 + citas)».

## 18. Veredicto por trabajo y por persona (5 dic 2026)
- `analisis/veredicto.py` (≈ 85 s) → `datos/veredicto.json` (método y calibración) y `datos/veredicto_trabajos.json`.
- Centro: MCO de log(1 + citas) sobre la media de los gemelos sin el propio trabajo y la época, ajustado con 5 pliegues
  (fuera de muestra). Intervalo del 80 %: cuantiles empíricos de residuos por grupo (subcampo × cuartil × época, con
  respaldos hasta el total, mínimo 120) elegidos de forma conformal por grupo, más una segunda etapa por época.
- Persona: suma simulada con cópula gaussiana (ρ entre trabajos de la misma persona = 0.09), colas recalibradas con
  5 pliegues de personas. «Todavía es pronto» con < 3 trabajos de ≥ 3 años o intervalos más anchos que el p95.
- Cobertura actual: 80.0 % global, 79.9 % personas; todas las celdas (subcampo, año, cuartil) con n ≥ 200 entre 78 y 82 %.
  `validar.py` falla si alguna sale de 78–82 %: recalibrar o advertir en /metodos §15.
- Lenguaje: nunca «fue suerte», «merece», «mejor investigador». «Por debajo» solo junto al dato positivo más fuerte, y en
  la tarjeta para compartir solo si la persona lo marca.

## 19. Lo mensual: pulso, novedades, colaboradores, avisos (5 dic 2026)
- `descarga/citantes_fechas.py` (fecha de los citantes recientes) → `analisis/mensual.py` → `datos/pulso.json`,
  `datos/pulso_img/`, `datos/novedades.json` (para «Lo nuevo de lo que sigues»), `datos/colab_nuevos.json`,
  `datos/avisos_mes.json`, `datos/historial/AAAA-MM.json`. El mes en curso y el anterior son «provisionales».
- /pulso solo describe (sin predicciones). `analisis/hilo_pulso.py` deja el borrador del hilo de X en `borradores/`:
  se publica solo con aprobación de Mauricio.
- Seguir colegas y temas: `localStorage` (`azr_sigue`), sin cuenta. Con perfil reclamado, puede ir en el aviso mensual.

## 20. Correos: novedades, avisos «te citaron» y buzón (MODO PRUEBA)
- Worker: `/api/suscribir` (doble confirmación, Turnstile, 10 por IP al día), `/api/confirmar`, `/api/baja` (un clic,
  con List-Unsubscribe), `/api/buzon` (≤ 1000 caracteres, escapado, 5 por IP al día). Tablas D1 `suscripciones`,
  `buzon`, `correos_salida`. Admin: `/api/admin/buzon` y `/api/admin/suscripciones` con `ADMIN_TOKEN`.
- `ENVIO=prueba`: nada sale; los correos quedan en `correos_salida` (y en local en `salida_prueba/`).
  `analisis/correos.py` genera ejemplos en `correos_prueba/`; `--enviar` se niega.
- Servicio propuesto: Cloudflare Email Service con el mismo Worker (binding `send_email`). Plan Workers Paid (5 USD/mes):
  3,000 correos al mes incluidos, luego 0.35 USD por cada 1,000. Activarlo solo con aprobación (servicio y remitente).
- Buzón semanal: `analisis/resumir_buzon.py` agrupa por tema → `borradores/buzon_AAAA-MM-DD.md` (no va al repositorio).

## 21. Despliegue (un solo comando; espera permisos y aprobación)
- `despliegue/desplegar.sh` simula por omisión; `CONFIRMO_MAURICIO=si ./despliegue/desplegar.sh --de-verdad` despliega.
  Pasos y requisitos en `despliegue/PASOS_DESPLIEGUE.md`. Dominio: `AZAR_DOMINIO` (por omisión https://azarografia.com).
- Secretos solo por variables de entorno; para local, `cloudflare/worker/.dev.vars.example`.
- `despliegue/cf_api.py`: cliente mínimo de la API de Cloudflare (biblioteca estándar) que nunca imprime los tokens.

## 22. Capa para buscadores y agentes de IA
- `analisis/estaticos.py` (después de `og.py`) y `analisis/prerender.py` (con el sitio servido): resumen en texto al inicio
  de cada página, portada y /metodos legibles sin JS, JSON-LD (WebSite, Dataset, Organization, Person, ScholarlyArticle),
  `llms.txt`, `llms-full.txt`, `index.md`, `metodos.md`, `pulso.md`, `datos/resumen.json`, `datos/trabajos.csv`,
  `datos/autores.csv`, `datos/diccionario.md`, `robots.txt` (abierto a GPTBot, ClaudeBot, PerplexityBot, Google-Extended,
  OAI-SearchBot…), índice de sitemaps.
- Límite de Pages (20,000 archivos): 5,000 perfiles estáticos; el resto de perfiles y todos los trabajos los sirven las
  Functions `/a/[id]` y `/t/[id]` desde 128 fragmentos JSON. Hoy: ~5,200 archivos.
- `analisis/validar_jsonld.py` valida el JSON-LD sin dependencias; `validar.py` revisa todo esto y que un agente sin JS vea
  la tesis y las cifras en las primeras líneas.

## 23. Regla de diseño de la portada
Red 3D, frase de la tesis, 3 cifras con n y fuente, línea de cobertura y un pie de una línea. Nada más. Novedades y buzón
en ventanas; seguir, avisos y veredicto solo en las fichas, plegados. `analisis/medir_portada.py` mide altura, LCP y peso;
`validar.py` falla si la portada pasa de 1.5 pantallas en escritorio (hoy 1.47; móvil 2.18).

## 24. Repositorio abierto (local; publicarlo espera aprobación)
- Git local en esta carpeta, sin remoto. Código MIT, datos y textos CC BY 4.0, OpenAlex CC0. `CITATION.cff`, `.zenodo.json`.
- `make reproducir` / `./reproducir.sh`: descarga → cifras → sitio → validación; `reproducir.py` compara con
  `datos/referencia/cifras_publicadas.json` dentro de tolerancia. Al publicar una versión: `python3 reproducir.py --referencia`.
- Antes de cada commit: escaneo de secretos (`despliegue/escanear_secretos.sh`). Datos grandes: `./reproducir.sh release`
  los empaqueta en `releases/` como artefactos (no se suben solos).
- La rutina semanal (además de la mensual): `resumir_buzon.py` y revisar `/api/admin/buzon`; los issues del repositorio
  cuando exista.

## 25. Visitas por origen (sin cookies, sin IP)
- `web/visita.js` manda una vez por carga a `POST /api/visita` el parámetro `?ref=` (o el dominio del Referer: t.co/x.com/twitter.com cuentan como `x`; vacío = `directo`; el propio sitio = `interno`) y el tipo de página. No se guarda IP, cookie ni id; respeta «No rastrear»; ignora bots.
- D1 tabla `visitas(dia, origen, ruta, n)`, un contador por día de México. `ruta` ∈ inicio, metodos, pulso, persona, trabajo, otra.
- Leer: `CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN_AZAR" python3 despliegue/visitas.py --dias 7 [--json]` (solo lectura) o `GET /api/admin/visitas?desde=YYYY-MM-DD&hasta=…` con `Authorization: Bearer $ADMIN_TOKEN`.
- Enlaces para X: `https://azarografia.com/?ref=x` (en hilos), `?ref=newsletter` (correos).

## 26. Versiones y registro de cambios
- Versionado semántico del proyecto (sitio + código): MAYOR = cambia la tesis o hay dominio nuevo; MENOR = función o resultado nuevo visible; PARCHE = correcciones y ajustes. Vigente: archivo `VERSION` (= `config.json` «version» = última versión de `CHANGELOG.md`; `validar.py` lo exige).
- `CHANGELOG.md` (Keep a Changelog, en español) se escribe a mano. `actualizar.py` solo agrega una línea por actualización de datos bajo «[Sin publicar] → Cambiado».
- Para publicar una versión: pasar el contenido de «Sin publicar» a «## [X.Y.Z] - AAAA-MM-DD», subir `VERSION`, `config.json`, `CITATION.cff` (versión del software) y `.zenodo.json`; desplegar; `git commit -m "vX.Y.Z"`, `git tag -a vX.Y.Z`, push de main y del tag. /cambios se genera de `CHANGELOG.md` (estaticos.py) y el pie enlaza a ella.
- El artículo tiene su propia versión (Zenodo, hoy v1.1; la v1.2 está preparada, sin subir): anotarla en el changelog cuando cambie.

## Otras obras de cada persona (fuera del mapa) · `analisis/otras_obras.py`

Cada perfil muestra, aparte, las obras que OpenAlex le atribuye y que **no** están en el mapa (campo distinto de Economía, tipo excluido o versión sin afiliación en México). No toca ninguna cifra, veredicto ni calibración.

- Datos: `datos/otras_obras/lotes/lote_*.json.gz` (obras ya compactadas) y `datos/otras_obras/estado.json` (perfiles hechos y créditos gastados). `armar_sitio.py` los convierte en `sitio/datos/otras/NNN.json` (256 fragmentos por `int(id[1:]) % 256` + `meta.json`); el perfil baja solo el fragmento que le toca.
- Presupuesto: sin clave, OpenAlex da 1,000 créditos al día por IP (una consulta de lista = 1 crédito). **Cómo seguir:** `python3 analisis/otras_obras.py bajar --presupuesto 800 --reserva 60`; reanuda donde se quedó (personas con afiliación MX primero, de más a menos trabajos en el mapa). `python3 analisis/otras_obras.py estado` dice cuántas faltan. Luego `python3 analisis/armar_sitio.py`, validar y desplegar. Con la clave gratuita de OpenAlex (variable `OPENALEX_API_KEY` o archivo `~/.secrets/openalex_api_key`, que el script lee sin imprimirla; nunca va al repositorio) se termina en una tanda: `bajar --presupuesto 1900 --reserva 300`. Estado al 5 dic 2026: 20,717 de 22,181 personas; faltan 1,464 (coautores de fuera). Las páginas estáticas `/a/` se actualizan solas al correr `estaticos.py`.
- Perfiles partidos: no se reúnen por nombre. Solo con ORCID que confirme que son la misma persona (los perfiles partidos de Orraca no traen ORCID, así que no se reúnen).
- `sembrar-muestra` reaprovecha, sin créditos, 600 personas que ya había bajado el estudio de `cobertura/` (solo lectura).


## Estadísticas de visitas (v1.3.2)

Conteo propio sin bots ni visitas propias: `cloudflare/worker/src/index.js` (`/api/visita`, `/api/admin/estadisticas`, `/api/nc/<secreto>`), tablas `est_conteo` y `est_visitantes` en `schema.sql`. Secretos del Worker: `STATS_TOKEN`, `NC_SECRET`, `OWN_SALT`, `OWN_IPS_H` (nunca en el repositorio). La tarjeta de PhoneBox está en `despliegue/phonebox/push_azarografia.py`. Plan y reversión: `despliegue/PLAN_v1.3.2.md`.
