# Registro de cambios

Todos los cambios importantes de Azarografía (sitio y código) se anotan aquí. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado es [semántico](https://semver.org/lang/es/):

- **MAYOR** (X.0.0): cambia la tesis o nace un dominio nuevo (otro campo u otro país).
- **MENOR** (1.X.0): una función o un resultado nuevo, visible para quien usa el sitio.
- **PARCHE** (1.0.X): correcciones y ajustes.

La versión vigente está en el archivo `VERSION` y en el pie del sitio, que enlaza a <https://azarografia.com/cambios/>.
El artículo tiene su propia versión (la de su registro en Zenodo, hoy v1.1); este registro la menciona cuando cambie.

## [Sin publicar]

## [1.4.2] - 2026-12-06

Parche para que el sitio abra rápido en el celular y para que nadie vea dos rangos distintos del mismo trabajo. No cambia ninguna cifra ni ningún veredicto.

### Cambiado
- Carga más ligera: la portada baja primero un núcleo de unos 2 MB comprimidos (antes 4.4 MB de una vez) con las cifras de inicio y el buscador por nombre; el resto (mapa, perfiles, títulos y DOI) llega en segundo plano. Si alguien abre un perfil antes de que termine, ve «Cargando tu perfil…» y se completa solo.
- «Frente a sus gemelos» y «Tus gemelos con nombre» ahora traen una línea que explica la diferencia (el segundo excluye a los gemelos de tu grupo de coautoría y tiene el rango recalibrado). La imagen para compartir no muestra los dos rangos de la misma obra.
- El validador comprueba que núcleo y resto reconstruyen exactamente `sitio.json`.

## [1.4.1] - 2026-12-06

Parche para que cada investigadora e investigador se encuentre y vea algo propio. No cambia ninguna cifra ni ningún veredicto.

### Cambiado
- «Tus gemelos con nombre» (recalibrado) aparece en el perfil de toda persona con alguna obra del conjunto de 10,000 mundos, sobre su obra más citada: 9,827 personas (antes 589). Comprobación sellada antes de correr (prereg-taleb, nota 3): cobertura de la banda del 80 % 77.5 % [76.7–78.4], n = 9,827. «Una obra contra las probabilidades» en el perfil no pasó su comprobación (11.15 % frente a [9 %, 11 %]) y no se muestra; sigue en la ficha de cada obra.
- Búsqueda: prefiere el perfil principal frente a duplicados de OpenAlex con el nombre en otro orden (p. ej. «Venegas» abría «Venegas-Martínez Francisco», 1 trabajo). En la sonda de 1,998 personas con 5 o más trabajos, «Apellido Nombre» acierta al primer resultado en 1,991 (antes 1,960) y ningún duplicado queda arriba del perfil principal (antes 12 casos).
- Perfil: «¿También eres tú?» con los perfiles del mismo nombre y «Ver juntos».
- Imagen propia para compartir (X, WhatsApp, LinkedIn) en los 5,000 perfiles con página propia; el resto usa la imagen general.
- Sin citas aún: en lugar de «más que el 0 %» y «0 de 100 historias», cuántos trabajos mexicanos del mismo año tampoco tenían citas a los tres años (conteo, n, OpenAlex). La frase de persistencia solo aparece a quien arrancó en el 10 % superior.
- «1 cita» y «1 trabajo» en singular en el sitio, las páginas estáticas y las fichas.

## [1.4.0] - 2026-12-06

Versión menor: el universo del mapa pasa a ser «hecho en México» sin el recorte por campo de OpenAlex. Cambian las cifras publicadas (el 9.8×, el 35 %, el 27.2 %, los gemelos y el mapa); la conclusión (cola pesada de citas, 80 % de cobertura con intervalos) se mantiene. El artículo nuevo (v2.0, preregistrado) está en Zenodo: https://doi.org/10.5281/zenodo.24900946.

### Por qué
OpenAlex clasificaba en otros campos (p. ej., ciencias sociales en general o negocios) algunos trabajos de revistas de economía escritos por economistas con afiliación en México; el recorte por campo dejaba fuera 3,028 de esos trabajos. La regla nueva es la misma que ya definía el universo, aplicada sin ese recorte: trabajos de revistas de economía (al menos la mitad de los trabajos de la revista están en temas de economía en OpenAlex) con al menos una afiliación en México y al menos una persona identificada como economista (al menos dos trabajos elegibles y la mitad en el campo de economía o en revistas de economía). Quedan fuera las trayectorias completas de cada persona (no es el alcance de este mapa).

### Cambiado (universo y cifras)
- Universo: de 21,763 a 24,791 trabajos (3,028 más) y de 22,181 a 24,011 personas (1,830 más). Se bajaron con la misma API y se recalcularon todas las cifras, tablas y figuras con la tubería del repositorio.
- Razón p90/p10 de casi gemelos: de 9.8× a 9.0× (intervalo al 95 %: 8.8–9.5; antes 9.6–10.3), con 11,842 trabajos con gemelo (antes 10,635).
- Lo visible explica (R² del logaritmo de 1 + citas): de 0.35 a 0.36 (0.34–0.37; antes 0.34–0.37).
- Parte de las citas del 1 % más citado: de 27.2 % a 29.3 % (26.8–31.9; antes 25.0–29.4).
- Veredicto con intervalos al 80 %: cobertura 0.7998 (antes 0.800), con la misma calibración conforme.
- Cola: el ajuste de Clauset–Shalizi–Newman cambia (α de 2.61 a 2.48; nuevo xmín) y su bondad de ajuste baja (p de 0.17 a 0.045), de modo que el sitio ya no dice «compatible con la cola»: dice cola pesada y muestra la p con tres decimales.
- La prueba preregistrada de abstract (ΔR²) da 0.008 (0.003–0.013): el intervalo ya no toca el 0. Se reporta tal cual; el criterio no se cambió.
- Citas OpenAlex frente a Crossref: nueva muestra estratificada (n = 275 con Crossref; razón 2.0).
- Otras obras fuera del mapa: de 20,717 a las 24,011 personas (19,065 con al menos una; 1,015,834 obras). Siguen sin entrar en las cifras.

### Cambiado (método y sitio)
- La regla del impacto aleatorio (Sinatra et al.) ya no cumple el criterio fijado de antemano con el universo nuevo: el sitio no muestra esos datos por perfil y la sección de métodos lo dice, sin modificar el criterio.
- Los textos con cifras de la portada, métodos, tarjetas para compartir, `og:` y validador toman los números de los datos, no de texto fijo.
- Código: `descarga/ampliar_hm.py` y `descarga/fuentes_hm.py` (nuevos), `descarga/construir.py` (acepta los trabajos nuevos; `AZAR_HM=0` los desactiva y reproduce la v1.3.1), `analisis/validar.py` (cifras dinámicas).

### Añadido
- Seis veredictos nuevos por persona y por trabajo, de 10,000 vidas paralelas (cada trabajo recibe las citas de un gemelo al azar): Mil vidas paralelas, Contra las probabilidades, Tu racha, h en otros mundos, Despertar tardío y Tus gemelos con nombre. Calibración fijada antes de calcular: «Despertar tardío» pasa en crudo (79.1 % [77.1–81.2], n = 1,898); los otros cinco pasan solo recalibrados contra autores comparables reales (validación cruzada de 5 pliegues por grupo de coautoría) y así se muestran. Sin datos suficientes, no se muestra nada. Script: `analisis/veredictos_nuevos.py`.
- Tarjeta por persona y por trabajo: veredicto primero, hallazgos con n, intervalo, método y fuente; compartir (nativo o copiar enlace) e imagen PNG hecha en el navegador.
- Mapa 3D: leyenda de una línea, vuelo inicial al trabajo más citado, filtros por tema y año, barra más simple.

### Cambiado (diseño)
- Textos más cortos en todo el sitio y diseño minimalista (fuentes del sistema, un solo acento). La portada cabe en 1.5 pantallas.
- Se integra el parche v1.3.2 (conteo de visitas sin bots); el aviso de privacidad conserva sus compromisos con redacción más corta.

## [1.3.2] - 2026-12-06

Parche de analítica: el conteo propio de visitas ahora separa personas de bots y de nuestras propias visitas. No cambia ninguna cifra publicada, ningún veredicto ni la calibración.

### Cambiado
- El conteo de visitas excluye bots (agente de usuario, señales de Cloudflare y centros de datos) y visitas de quienes mantienen el sitio (cookie de «no contar» e IP del equipo comparada por código, sin guardarla).
- Registra por día: visitantes distintos (código irreversible que cambia a diario y se borra al día siguiente; nunca la IP), páginas vistas, páginas más vistas, origen (X, Google, directo, otros), país y ciudad. Todo en conteos; nada identifica a nadie.
- Ruta de estadísticas solo de agregados, protegida con un secreto (`/api/admin/estadisticas`).
- El aviso de privacidad de Métodos describe este conteo.

## [1.3.1] - 2026-12-05

Parche: se completa casi toda la cobertura de «otras obras» y se agrega la sección a las páginas estáticas. No cambia ninguna cifra publicada, ningún veredicto ni la calibración.

### Cambiado
- Otras obras fuera del mapa: de 16,237 a 20,717 de las 22,181 personas (4,480 más, coautoras y coautores de fuera) y de 514,263 a 903,733 obras; 16,620 personas tienen al menos una. Faltan 1,464 personas (coautores de fuera con pocos trabajos en el mapa); su perfil lo dice.
- Las páginas estáticas `/a/…` (sin JavaScript) muestran las 10 obras más citadas fuera del mapa, con el mismo aviso de que no entran en las cifras.
- `analisis/otras_obras.py` acepta la clave gratuita de OpenAlex (variable `OPENALEX_API_KEY` o archivo `~/.secrets/openalex_api_key`); la clave nunca se imprime ni se guarda en el repositorio.


## [1.3.0] - 2026-12-05

Versión menor: cada perfil muestra, aparte, todas las demás obras que OpenAlex le atribuye. No cambia ninguna cifra publicada, ningún veredicto ni la calibración: el 9.8×, el 65 %, el 27 %, los gemelos y el mapa (21,763 trabajos) son los de la v1.2.0.

### Agregado
- Sección «Otras obras tuyas en OpenAlex · no entran en las cifras» en el perfil, debajo de los trabajos del mapa: título, año, revista, citas, enlace (DOI u OpenAlex) y, en una línea, el motivo por el que quedó fuera (OpenAlex la clasifica en otro campo que Economía, tipo excluido o una versión sin afiliación en México). Se omiten paratextos y trabajos retractados; se muestran hasta 300 por persona, las más citadas.
- Las cifras de arriba del perfil dicen que son solo del mapa y, si hay datos, cuántas obras más tiene la persona en OpenAlex («9 en el mapa y 32 más»). El veredicto lo aclara también («Solo trabajos del mapa»).
- Cobertura: 16,237 de las 22,181 personas (las 15,127 con afiliación en México en algún trabajo del mapa y 1,110 coautoras o coautores de fuera); 514,263 obras fuera del mapa; 12,777 personas tienen al menos una. Quien aún no se revisó lo dice en su perfil.
- `analisis/otras_obras.py`: baja las obras por lotes de la API pública de OpenAlex (con `mailto`, caché en disco, reanudable) y arma 256 archivos estáticos `datos/otras/NNN.json` (el perfil baja solo el suyo). Cómo terminar el resto, en MANTENIMIENTO.md.
- Métodos §16 explica la regla: qué se muestra, qué no entra en las cifras y por qué no se reúnen perfiles partidos por nombre (solo con ORCID que lo confirme).
- El validador comprueba que ninguna «otra obra» esté ya en el mapa y que los archivos estén bien formados.

### Cambiado
- Etiqueta del perfil: «citas de esos trabajos (OpenAlex)».

## [1.2.0] - 2026-12-05

Versión menor: todo el sitio cambia de voz. Frases cortas y secas, sin reverencia por los expertos y con desconfianza hacia las historias que se cuentan después. No cambian la tesis, los datos, el modelo ni ninguna cifra; las notas con n, intervalo, método y fuente quedan igual.

### Cambiado
- Portada: nueva tesis («Cuando sale un artículo de economía en México ya sabes el tema, la revista y quién lo firma… atina a un tercio. Los otros dos tercios llegan sin avisar.») y nuevas frases para las cifras de 9.8×, 65 % y 27 %. También en la versión sin JavaScript, llms.txt, JSON-LD y descripciones.
- Etiquetas del veredicto: «Más de lo que se veía venir», «Lo que se veía venir» y «Menos de lo que se veía venir»; «Aún es pronto» y «Sin información suficiente» siguen igual. La ayuda aclara que es una cuenta, no un juicio.
- Leyendas de las figuras, perfil, ficha de trabajo, recorrido 3D, textos de gemelos, cierres, textos para X y LinkedIn, novedades, buzón, /pulso, página sin conexión, 404, manifiesto y metadatos (description, Open Graph, Twitter) en la nueva voz.
- Métodos: carta a colegas, introducciones de cada sección y pilares con el mismo filo; el detalle técnico no cambia. Los modos de la Figura 3 se llaman «Solo apego» y «Sin apego».
- El texto para X cierra con «Lo visible al publicar atina a un tercio de las citas. El resto llega sin avisar» (≤ 280, `?ref=x`, regla de tacto intacta).
- La imagen descargable de la tarjeta se llama `azarografia-….png`.

### Agregado
- Bajo el veredicto, «A muchos de tus casi gemelos, con lo mismo, les fue muy distinto», solo si la dispersión de sus gemelos lo sostiene (p90 ≥ 3 × máx(p10, 1) y p90 − p10 ≥ 10; para una persona, en al menos la mitad de sus trabajos con gemelos). El criterio está en Métodos §15.
- El validador rechaza los términos de Taleb tal cual (salvo los títulos citados en las referencias) y revisa que la frase de casi gemelos dependa del criterio.

## [1.1.0] - 2026-12-05

Versión menor: un solo «Compartir» con tarjeta, compartir trabajos, veredicto arriba y lenguaje sin causalidad en todo el sitio. No cambian la tesis, los datos ni el modelo.

### Agregado
- Nuevo estado del veredicto para trabajos: «Sin información suficiente» cuando el trabajo ya tiene 3 años o más pero su rango posible de citas es demasiado amplio (822 trabajos). «Aún es pronto» queda solo para trabajos de menos de 3 años y personas con menos de 3 trabajos así.
- Botón único **Compartir** en el perfil y en la ficha de cada trabajo: abre la tarjeta con la red (1200×630) y ofrece «Publicar en X», «Descargar imagen» y, en el perfil, «Descargar ficha (PDF)».
- Tarjeta para compartir un trabajo: su título, año, revista y citas sobre su red (otros trabajos de sus autores y quién lo cita), con enlace a `/t/…`.
- Prueba `web/pruebas/compartir.test.js`: revisa el texto para X de todas las personas y todos los trabajos (≤ 280, enlace con `?ref=x`, cierre no causal, nunca «por debajo» si no se eligió).

### Cambiado
- Lenguaje sin causalidad en todo el sitio (textos de gemelos, cierres, Métodos, red 3D, llms.txt y textos para X): en lugar de atribuir al azar la parte que no se explica, el sitio dice «no se ve venir» o «lo visible al publicar no lo anticipa». También se retiran los términos que la guía de estilo excluye; en Métodos, la cola se describe como «tipo Pareto» o «Pareto con corte exponencial».
- La insignia y la explicación del veredicto dicen el motivo real: «Aún es pronto» (edad) o «Sin información suficiente» (rango demasiado amplio).
- El veredicto va arriba en el perfil, justo debajo del nombre, en grande y sin plegar, con el rango, el número de trabajos y la fuente en letra pequeña; después, «Compartir» y las cifras.
- «Seguir», «Avisos de mis citas» y «Reportar un error» quedan como botones secundarios, a la vista.
- El texto para X cierra con «Lo visible al publicar solo anticipa un tercio de las citas» y enlaza con `?ref=x` para contar las visitas que llegan desde X.
- Se mantiene el tacto: si el veredicto es «por debajo», la tarjeta y el texto usan el dato positivo más fuerte, salvo que la persona elija incluirlo.

### Corregido
- «Lo han citado 1 vez» (antes «1 veces»).

### Eliminado
- Los botones separados «Compartir mi resumen gráfico», «Compartir en X» y «Compartir mi veredicto», y el bloque plegado «Veredicto · seguir» del perfil.
- La frase «El azar pesa más de lo que creemos» del texto para compartir.

## [1.0.0] - 2026-12-05

Primer lanzamiento público en <https://azarografia.com>. Tesis: en la economía hecha en México, lo que se ve al publicar
explica apenas un tercio de cuántas citas llega a tener un trabajo; el resto queda sin explicar: mezcla azar con lo que no se ve al publicar.

### Agregado
- Mapa 3D de 21,763 trabajos y sus autores, con enlaces entre trabajos y recorridos por temas.
- Buscador de personas y trabajos; cada persona y cada trabajo tiene su propia página (`/a/…`, `/t/…`) con contenido legible sin JavaScript.
- Gemelos (trabajos comparables en lo que se ve al publicar) y veredicto por trabajo y por persona, con intervalo del 80 % calibrado fuera de muestra (cobertura de 78 a 82 %).
- Percentil justo por subcampo y año, «quién te cita», ficha imprimible, reporte de errores y buzón de ideas.
- Seguir perfiles y temas sin cuenta; novedades por correo con doble confirmación (por ahora en modo de prueba).
- `/metodos` con el método completo, ajustes de cola, pruebas de robustez y las objeciones más comunes; `/pulso` con lo que pasó cada mes (solo descripción, sin predicciones).
- App instalable (PWA) con funcionamiento sin conexión e íconos.
- DOIs de Zenodo: artículo (10.5281/zenodo.24880514) y código y datos (10.5281/zenodo.24880516); `CITATION.cff` y metadatos de Zenodo.
- SEO: títulos y descripciones únicos, URL canónicas, sitemaps con `lastmod`, datos estructurados (WebSite con búsqueda, Dataset, Person, ScholarlyArticle, BreadcrumbList), página 404 real y `llms.txt` para agentes de IA. Las páginas con muy pocos datos llevan `noindex` (persona: menos de 2 trabajos y menos de 5 citas; trabajo: sin citas).
- Conteo anónimo de visitas por origen (`?ref=` o dominio de referencia), en totales diarios, sin cookies ni IP.
- Datos abiertos (CSV con diccionario, JSON), código con licencia MIT y datos derivados CC BY 4.0.
- Veredicto a simple vista: insignia de color en cada resultado de búsqueda («Por encima de lo esperado», «Dentro de lo esperado», «Por debajo de lo esperado», «Aún es pronto») y una línea grande al inicio de cada ficha, con el rango del 80 % y el número de gemelos debajo. Solo aparece si la calibración pasó (el rango del 80 % cubre 80.0 % de los trabajos y 79.9 % de las personas fuera de muestra); «por debajo» se muestra en tono neutro y solo se comparte si la persona lo decide.
- Página `/cambios` generada desde este archivo y número de versión en el pie.

### Cambiado
- Nuevo diseño minimalista: fondo blanco con bandas gris suave, tipografía del sistema (San Francisco en Apple, Inter en el resto), titulares grandes y apretados, un solo color de acento (azul) y líneas finas; la red 3D conserva su fondo oscuro. Aplica a portada, `/metodos`, `/cambios`, páginas de persona y trabajo, y la página sin conexión; `theme-color` y manifest ahora son blancos.
- Portada en lenguaje cotidiano: la tesis y las tres cifras (9.8×, 65 % que no se ve venir, 27 % en manos del 1 % de los trabajos) se explican sin tecnicismos; la versión técnica queda en `/metodos`.
- Más aire arriba de la cabecera, sin pasar de 1.5 pantallas en escritorio.
- Redacción no causal: «el resto queda sin explicar: mezcla azar con lo que no se ve al publicar».
- Títulos y tablas dicen «cola pesada (ajuste tipo Pareto)».
- Las páginas de persona muestran su contenido y un botón al mapa 3D, en lugar de redirigir automáticamente.

### Corregido
- La página sin conexión de la app instalable no se mostraba en el sitio publicado (Pages redirige `/offline.html`); el service worker ahora guarda copias limpias.
- Los cambios de estilos y scripts se ven al instante tras cada despliegue (archivos con versión en la URL).
- El menú de resultados de búsqueda quedaba tapado por los botones de la red (Inicio, Recorrido guiado, Temas…); ahora va por encima y los botones se ocultan mientras hay resultados.
- URL desconocidas responden 404 (antes devolvían la portada con código 200).
- Enlace de «Código y datos» apuntando al repositorio público.

### Eliminado
- Nada todavía: es el primer lanzamiento público.

[Sin publicar]: https://github.com/incierto91/azarografia/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/incierto91/azarografia/releases/tag/v1.0.0
