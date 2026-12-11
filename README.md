# Azarografía

**Desde el 11 de diciembre de 2026, https://azarografia.com es la página web del artículo «La bola de nieve que casi no rueda» / «The snowball that barely rolls»:**
*Un exponente aparente de ventaja acumulada cercano a 1 en las citas científicas: evidencia prerregistrada de 67 países* (Mauricio Montiel, preprint).

[![DOI artículo β](https://zenodo.org/badge/DOI/10.5281/zenodo.25098683.svg)](https://doi.org/10.5281/zenodo.25098683) [![DOI datos y código β](https://zenodo.org/badge/DOI/10.5281/zenodo.25098685.svg)](https://doi.org/10.5281/zenodo.25098685)

- Preprint: https://doi.org/10.5281/zenodo.25098683
- Datos, prerregistros, código y verificador: https://doi.org/10.5281/zenodo.25098685
- Código del sitio nuevo: [`sitio_v2/`](sitio_v2/) (Worker de Cloudflare + estáticos, sin dependencias). El estudio México anterior sigue en el sitio, en `/mexico/`.
- Licencias: código MIT ([`LICENSE`](LICENSE)); textos y figuras CC BY 4.0 ([`LICENSE-TEXTO.md`](LICENSE-TEXTO.md)); datos de OpenAlex CC0 ([`LICENSE-DATOS.md`](LICENSE-DATOS.md)).

---

## Estudio anterior (México)

### Azarografía: las citas de la economía de México

[![DOI artículo](https://zenodo.org/badge/DOI/10.5281/zenodo.24880514.svg)](https://doi.org/10.5281/zenodo.24880514) [![DOI código y datos](https://zenodo.org/badge/DOI/10.5281/zenodo.24880516.svg)](https://doi.org/10.5281/zenodo.24880516)

Mapa abierto de 24,791 trabajos de economía hecha en México (revistas de economía, con al menos una afiliación en México y al menos una persona economista; OpenAlex, descargado el
5 y 6 de diciembre de 2026). Sitio: **https://azarografia.com/economia/** · Artículo: [`articulo/azarografia.pdf`](articulo/azarografia.pdf)

## Qué encontramos
| Cifra | Valor | IC 95 % | n | Método |
|---|---|---|---|---|
| Razón p90/p10 de citas entre gemelos (mediana) | 9.0 | [8.8, 9.5] | 11,842 | gemelos + bootstrap de 1,000 réplicas |
| R² de lo visible al publicar, en log(1 + citas) | 0.36 | [0.34, 0.37] | 11,842 | promedio de gemelos + recalibración lineal; bootstrap |
| Proporción de citas del 1 % más citado | 29.3 % | [26.8, 31.9] | 24,791 | cociente sobre citas totales; bootstrap |

Fuente de las tres: OpenAlex (`cited_by_count`). «Gemelos»: trabajos iguales en lo que se ve al publicar (revista, año,
número de autores, rango de referencias, y niveles más amplios). La parte no explicada mezcla azar con factores que no se
observan; el análisis es descriptivo, no causal. Límites y pruebas adversarias: [`AUDITORIA.md`](AUDITORIA.md).

## Qué hay aquí
- `descarga/` baja de OpenAlex los trabajos, sus citas y los datos de comparación (API pública, sin clave).
- `analisis/` calcula todo: gemelos, R², colas, robustez, auditoría; arma el sitio.
- `web/` el sitio (red 3D con three.js, sin frameworks). `cloudflare/` el Worker y las Functions. `despliegue/` el despliegue (simula por omisión).
- `articulo/` el artículo corto (LaTeX, PDF y script de la figura).
- `datos/referencia/cifras_publicadas.json` las cifras publicadas, contra las que se compara cada reproducción.
- `datos/derivados/` tablas derivadas (CSV) con su `MANIFIESTO.json`; los CSV grandes van en el depósito de Zenodo.

## Reproducir
```
pip install -r requirements.txt
make reproducir        # descarga de OpenAlex → cifras → sitio → validación
make cifras            # solo recalcula con los datos ya descargados y compara con las publicadas
```
Semillas fijas; tolerancias en `reproducir.py`. Los datos grandes no van en git: se regeneran o se bajan del depósito de Zenodo.

## Documentos
`PRERREGISTRO.md` (prueba del resumen, 5 dic 2026 15:50, hora de Ciudad de México) · `AUDITORIA.md` · `MANTENIMIENTO.md` · `CHANGELOG.md` · `CONTRIBUTING.md`

## Licencias y cita
Código MIT (`LICENSE`). Datos derivados y textos CC BY 4.0 (`LICENSE-DATOS.md`). Datos de origen: OpenAlex, CC0.
Cómo citar el artículo: Montiel, M. (2026). *Azarografía: cuánto de las citas de la economía de México se anticipa al
publicar* (versión 1.1) [preprint]. Zenodo. https://doi.org/10.5281/zenodo.24880514 · Código y datos:
https://doi.org/10.5281/zenodo.24880516 · Ver también `CITATION.cff`. Autor: Mauricio Montiel, ORCID [0009-0007-3344-6243](https://orcid.org/0009-0007-3344-6243). Contacto: montiel.caos@gmail.com
