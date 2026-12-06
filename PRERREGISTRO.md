# Preregistro

**Fecha y hora del preregistro:** 5 de diciembre de 2026, 15:50 (hora de Ciudad de México, UTC-6), antes de descargar los
resúmenes y de ver cualquier resultado.

**Hash de commit.** Este repositorio git se creó después, el mismo día a las 17:52. Por eso el preregistro no tiene un commit
anterior a los datos: el primer commit que lo contiene es `000be2b1401d6f10a02fb233bcc47e586afadec5` (ver `git log PRERREGISTRO.md`). La evidencia de la
secuencia es la hora de los archivos en la máquina de trabajo, que se declara tal cual: `descarga/resumenes.py` 15:50:25,
`analisis/resumen_r2.py` 15:53:46, `datos/resumen_r2.json` (resultado) 15:58:18. Desde ahora, todo preregistro nuevo se
hará con un commit antes de descargar datos.

**Regla.** El texto de abajo se copia sin cambios del informe interno. Nada en él se editó después de ver resultados; el
resultado va en su propia sección, marcada como posterior.


**Pregunta.** ¿Cuánto sube el R² de «lo que se ve al publicar» si al modelo se le agrega el contenido del resumen?
Si sube mucho, la cifra «apenas un tercio» estaría subestimando lo anticipable. **No se cambia la tesis con este
resultado:** se publica tal cual y se avisa a Mauricio para que decida.

**Datos.** Los mismos n = 10,635 artículos del R² de gemelos (al menos 10 gemelos, publicados hasta 2016, ≥ 10 años de edad).
El resumen viene del campo `abstract_inverted_index` de OpenAlex (API pública, polite pool con mailto). Se descarga en
`descarga/resumenes.py` → `descarga/fuentes/resumenes.json`. Se reporta n con resumen frente a n sin resumen, y si los que
tienen resumen difieren en citas de los que no lo tienen.

**Variable dependiente.** log(1 + citas), igual que en el R² publicado.

**Modelos (regresión ridge, numpy y scipy ya instalados; no hay scikit-learn y no se instala).**
- *Base*: lo que se ve al publicar. Año (lineal y cuadrático), revista (indicadoras, las de ≥ 5 trabajos en el pliegue de
  entrenamiento), cuartil de revista, tema y subcampo de OpenAlex (indicadoras, ≥ 5), número de autores (1, 2, 3, 4+),
  rango de referencias (0, 1–9, 10–24, 25–49, 50+), idioma (es, en, otro), tipo de documento y si hay coautoría
  internacional. También se reporta, como referencia, el R² publicado (media de gemelos recalibrada).
- *Base + resumen*: lo mismo más las primeras 100 componentes SVD de TF-IDF del resumen (palabras en minúsculas, de 2 o
  más letras, presentes en ≥ 5 resúmenes, con unigramas; idf suavizado; filas normalizadas L2). Vocabulario, idf y SVD se
  ajustan **solo con el pliegue de entrenamiento**. Los artículos sin resumen llevan ceros en esas componentes más una
  indicadora «sin resumen». Sensibilidad (secundaria): 300 componentes.
- λ de ridge: se elige en cada pliegue con validación interna de 3 pliegues en la rejilla {0.1, 1, 10, 100, 1000}.

**Validación.** R² fuera de muestra = 1 − SSE/SST sobre las predicciones de los pliegues de prueba.
- (i) 5 pliegues al azar (semilla 2026).
- (ii) Temporal: entrenar con 1952–2008 y probar con 2009–2012; entrenar con 1952–2012 y probar con 2013–2016.
- Comparación principal: ΔR² = R²(base + resumen) − R²(base) **en la misma submuestra con resumen**. También se reporta
  en la muestra completa (con la indicadora «sin resumen»).
- IC 95%: bootstrap de 2,000 réplicas sobre los artículos, con las predicciones fuera de muestra fijas.

**Criterio fijado de antemano.** ΔR² < 0.05: la tesis se sostiene igual. 0.05 ≤ ΔR² < 0.15: se sostiene, pero se dice
en el texto que el resumen anticipa algo más. ΔR² ≥ 0.15, o R²(base + resumen) > 0.50: «sube mucho»; se avisa a Mauricio
antes de tocar cualquier texto y no se cambia la tesis por cuenta propia.

### Resultado (escrito después de ver los datos) de la prueba del resumen (calculado a las 16:00 del 5 dic 2026; `analisis/resumen_r2.py` → `datos/resumen_r2.json`)
- **n.** 10,635 artículos: 6,923 con resumen en OpenAlex (5,190 en español, 1,679 en inglés, 54 en otro idioma; mediana de 123
  palabras) y 3,712 sin resumen. Los que no tienen resumen tienen menos citas (mediana 0 frente a 2).
- **Submuestra con resumen (comparación principal), 5 pliegues:** R² base = 0.395 [0.376, 0.415]; base + resumen = 0.401
  [0.381, 0.420]; **ΔR² = 0.006 [0.000, 0.011]**. Con 300 componentes: ΔR² = −0.008 [−0.016, 0.000].
  Temporal: 2009–2012 ΔR² = −0.003 [−0.017, 0.011]; 2013–2016 ΔR² = −0.003 [−0.014, 0.009].
- **Muestra completa (con indicadora «sin resumen»):** 5 pliegues, base 0.482 → 0.488 (ΔR² = 0.006 [0.002, 0.010]);
  temporal ΔR² = 0.002 y 0.001.
- **Veredicto preregistrado: ΔR² < 0.05, la tesis se sostiene igual.** El resumen casi no agrega.
- **Hallazgo no buscado, y más importante:** el modelo *base* (ridge con todas las variables visibles) explica más que la
  media de gemelos: 0.395 frente a 0.260 en la submuestra con resumen, y 0.48 frente a 0.35 en la muestra completa con
  5 pliegues. En validación temporal (entrenar con el pasado, predecir el futuro) baja a 0.36–0.39 (0.41 recalibrado).
  Sigue siendo menos de la mitad, pero la palabra «apenas un tercio» queda en el borde bajo. **No cambié la tesis.**
  Lo aviso aquí para que Mauricio decida (opción de redacción: «lo que se ve al publicar explica entre un tercio y menos
  de la mitad»). Los dos modelos y sus cifras ya están publicados en la Sección 7 (Tablas 8 y 9 y Objeciones).


---

## Adenda del 6 de diciembre de 2026 (v1.4.0 del sitio, v1.2 del artículo)

No se reescribe nada de lo anterior. Al pasar el universo a 24,791 trabajos («hecho en México» sin el recorte por campo de OpenAlex) se repitió la misma prueba, con el mismo código y los mismos criterios, sobre los n = 11,842 artículos con gemelos (7,686 con resumen en OpenAlex; 5,796 en español, 1,832 en inglés, 58 en otro idioma; mediana de 123 palabras).

- **Resultado.** Con 100 componentes y 5 pliegues, ΔR² = 0.008 [0.003, 0.013] (base 0.397, base + resumen 0.405). En los cortes temporales, 2009–2012 ΔR² = 0.001 [−0.012, 0.015].
- **Criterio preregistrado (ΔR² < 0.05).** Se cumple igual: el resumen casi no agrega. Lo que cambió es que el intervalo del corte con 5 pliegues ya no toca el 0. Se reporta tal cual; no se modificó ningún criterio.
- Las cifras anteriores (ΔR² = 0.006 [0.000, 0.011], n = 10,635) siguen siendo las de la versión 1.1.
