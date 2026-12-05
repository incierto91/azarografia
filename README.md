# Azarografía: el azar en las citas de la economía de México

En la economía hecha en México, lo que se ve al publicar un trabajo explica apenas un tercio de cuántas citas llega a
tener (R² = 0.35 en escala log(1 + citas)); el resto lo deciden el azar y lo que nadie puede anticipar al publicar.

Sitio: https://azarografia.com/economia/ · Métodos: `/metodos` · Para agentes de IA: `/llms.txt`

## Qué hay aquí
- `descarga/` baja de OpenAlex los 21,763 trabajos, sus citas y los datos de comparación (API pública, sin clave).
- `analisis/` calcula todo: gemelos, R², colas, robustez, auditoría, veredicto del 80 %, pulso del mes; arma el sitio.
- `web/` el sitio (red 3D con three.js, sin frameworks). `cloudflare/` el Worker (perfiles con ORCID, novedades, buzón) y las Functions.
- `despliegue/` un solo comando para desplegar en Cloudflare (simula por omisión).
- `datos/referencia/cifras_publicadas.json` las cifras publicadas, contra las que se compara cada reproducción.

## Reproducir
```
pip install -r requirements.txt
make reproducir        # o ./reproducir.sh   (descarga de OpenAlex → cifras → sitio → validación)
make cifras            # solo recalcula con los datos ya descargados y compara con las publicadas
```
Semillas fijas; tolerancias en `reproducir.py`. Los datos grandes no van en git: se regeneran o se bajan del release.

## Documentos
`PRERREGISTRO.md` (prueba del resumen, 5 dic 2026 15:50) · `AUDITORIA.md` (todos los ataques, también los que pegaron) ·
`MANTENIMIENTO.md` · `CHANGELOG.md` · `CONTRIBUTING.md`

## Licencias
Código MIT (`LICENSE`). Datos derivados y textos CC BY 4.0 (`LICENSE-DATOS.md`). Datos de origen OpenAlex, CC0.
Cómo citar: `CITATION.cff`. Contacto: montiel.caos@gmail.com · Mauricio Montiel, ORCID 0009-0007-3344-6243.
