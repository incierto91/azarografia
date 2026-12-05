# Auditoría: todos los ataques a la tesis, también los que pegaron

Tesis: en la economía hecha en México, lo que se ve al publicar un trabajo explica apenas un tercio de cuántas citas llega
a tener (R² = 0.35 en escala log(1 + citas)); el resto lo deciden el azar y lo que nadie puede anticipar al publicar.

Aquí está cada prueba que se hizo para tumbarla, con su resultado, aunque haya obligado a corregir algo. Los datos de cada
fila están en `datos/auditoria.json`, `datos/taleb.json`, `datos/resumen_r2.json` y `datos/robustez.json` (se regeneran con
`make reproducir`). La prueba del resumen se preregistró (ver `PRERREGISTRO.md`).

Escala del R² publicado: **log(1 + citas)**, con recalibración lineal de la media de log(1 + citas) de los gemelos sin el
propio trabajo. Ahora todos los textos que citan «un tercio» o el 35% dicen «en escala logarítmica» o «log(1 + citas)».
Datos: `datos/auditoria.json`, `datos/taleb.json`, `datos/resumen_r2.json`, `datos/robustez.json`.

| # | Ataque | Prueba con datos | Resultado | Estado |
|---|---|---|---|---|
| 1 | Sesgo de cobertura de OpenAlex (revistas latinoamericanas, español, sin DOI) | R² por idioma, por DOI, por origen; Semantic Scholar; Crossref | es 0.27, en 0.31; sin DOI 0.19, con DOI 0.32; solo afiliación MX 0.36; S2 0.32; Crossref 1.93× más citas pero el orden se mantiene | **Resiste**: donde la cobertura es peor, lo visible explica *menos*. Límite declarado: los niveles de citas están subcontados |
| 2 | Truncamiento por edad | R² por cohorte, edad ≥ 15 y ≥ 20, ventana fija 2016–2026 para 2006–2012 | 0.30 (1952–99), 0.30, 0.31, 0.35 (2011–16); ≥ 20 años 0.35; ventana fija 0.29 | **Resiste** |
| 3 | Autocitas | Sin autocitas (8.2% de las citas) | β 0.219 frente a 0.229; top 1% sube de 28.2% a 29.6% | **Resiste** (no se recalculó el R² de gemelos sin autocitas: límite menor) |
| 4 | Desambiguación de autores | Los gemelos son trabajos, no personas; tres reglas de fusión | top 1% de personas 28.9% / 28.6% / 24.4% | **Resiste** para la tesis; la concentración por persona depende algo de la regla |
| 5 | Elección de variables (jardín de senderos) | 24 definiciones de gemelos (cada nivel, combinaciones; mínimos 5, 10, 20) | R² de 0.03 a 0.43, mediana 0.32; ninguna ≥ 0.5 | **Resiste**; la cifra de 0.35 está cerca de la mediana |
| 6 | Sobreajuste o p-hacking | R² fuera de muestra (5 pliegues y temporal); preregistro del resumen; IC por bootstrap | gemelos 0.35 (LOO); ridge 0.48 (5 pliegues), 0.36–0.41 (temporal) | **Se corrige**: un modelo mejor explica más; publicado. La tesis no cambia sin Mauricio |
| 7 | Los gemelos no son realmente comparables | Resumen (texto) como proxy de contenido; R² por nivel | ΔR² del resumen 0.006; nivel A (el más estricto) 0.32, D 0.45, E 0.21 | **Resiste**: igualar más (nivel A, o agregar el texto) no hace que lo visible explique la mayoría. Límite: la calidad no observable sigue sin medirse |
| 8 | Ataque de Taleb: con colas gruesas el R² no informa | Spearman², regresión cuantílica, R² en niveles, AUC y precisión@k del top 10% y 1% | Spearman² 0.34–0.46; pseudo-R² p50 0.26–0.33, p90 0.22–0.32; R² en niveles 0.12–0.23; AUC 0.78–0.94; acierta 12–26% del top 1% | **Resiste en todas las fracciones (todas < 0.5).** Matiz declarado: lo visible *ordena* bien (AUC alto); lo que no hace es anticipar los grandes éxitos |
| 9 | Selección de muestra (sin gemelos, < 10 años) | Comparar los excluidos | 1,010 de 11,645 trabajos de ≥ 10 años no tienen gemelos; mediana de citas 1 frente a 1 | **Resiste**; límite declarado: la tesis vale para trabajos de ≥ 10 años |
| 10 | «Lo no explicado no es azar, es calidad» / el impacto de la revista mira al futuro | Resumen; nota sobre el cuartil | el cuartil usa el impacto actual de la revista (información posterior): eso *infla* lo visible, no lo reduce | **Límite declarado**: «el azar y lo que nadie puede anticipar al publicar» es una cota superior del azar, no el azar puro |

**¿Se sostiene «lo visible explica una fracción minoritaria»?** Sí, con todas las medidas que son fracciones (R² en log y en
niveles, rangos, cuantiles; con gemelos y con el mejor modelo, en 5 pliegues y en el tiempo): ninguna llega a 0.5. Dos
matices que publicamos y que Mauricio debe conocer antes de tocar la tesis: (1) con el mejor modelo visible el R² sube a
0.48 en 5 pliegues (0.41 temporal), así que «apenas un tercio» es el borde bajo; (2) el AUC para separar al top 10% o 1%
es 0.78–0.94: lo visible ordena bien en promedio, aunque solo acierta 12–26% de los trabajos del top 1%. No cambié la tesis.


## Otros intentos que fallaron o se corrigieron

| Intento | Qué pasó | Qué se hizo |
|---|---|---|
| Modelo de apego preferencial como tesis principal | El exceso de β frente al nulo barajado es pequeño (0.026) | Se dejó de presentar como tesis; queda como resultado secundario en /metodos |
| Primera calibración del veredicto (intervalo del 80 %) | Cobertura por persona 0.766 y celdas de cuartil y años viejos fuera de 78–82 % | Conformal por grupo (subcampo, cuartil, época), segunda etapa por época y colas por persona recalibradas fuera de muestra: ahora todas las celdas con n ≥ 200 quedan entre 78 % y 82 % |
| Dato de «impacto aleatorio» por perfil | Se publica solo si la regla preregistrada se cumple (prueba KS de uniformidad) | `validar.py` falla si se publica sin cumplirse |
| Frases que decían o insinuaban «es pura suerte» | Contradicen la tesis (lo no explicado es una cota superior del azar) | Prohibidas y revisadas por `validar.py` |
