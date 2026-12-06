# FIR-18 · Auditoría de azarografia.com v1.4.0 y parche v1.4.1 (6 dic 2026, hora de Ciudad de México)

Punto de vista: investigadora o investigador de economía en México que llega desde X y busca su nombre.
Datos y scripts en esta carpeta: `cobertura.py`, `cobertura_antes_despues.py`, `buscador_probe.js`, `nota3_check.py`, `openalex_check.py`
(+ sus `.json`). Comprobación sellada: `prereg-taleb/prereg_nota3_2026-12-06_perfiles.md` (8eedb6f) y `resultados_nota3.md` (b4e0fc3).

## 1. Valor por persona (24,011 personas, 24,791 trabajos)
- 16,993 personas (71 %) tienen 1 solo trabajo en el mapa; 7,533 tienen 0 citas.
- Antes (v1.4.0): 23,347 ven al menos una comparación con n (gemelos, percentil justo, veredicto o 10,000 mundos); 664 solo ven
  descriptivos (trabajos sin gemelos ni percentil, casi todos 2024+ o sin revista). Pero solo 1,460 veían algo de los 10,000 mundos y solo 589
  «Tus gemelos con nombre»; 3,597 tenían veredicto de persona o de 10,000 mundos.
- A 7,533 personas con 0 citas el perfil les decía «más que el 0 %» y «por encima de 0 de 100 historias».
- Después (v1.4.1): «Tus gemelos con nombre» llega a 9,827 personas (comprobación C1 sellada: 77.5 % [76.7–78.4], n = 9,827);
  10,128 ven algo de los 10,000 mundos; 10,662 tienen veredicto de persona o de 10,000 mundos. Los textos de 0 citas pasan a un conteo amable.
- «Una obra contra las probabilidades» en el perfil: C2 falló (11.15 % frente a [9 %, 11 %]) → no se muestra (sigue en la ficha de cada obra).

## 2. Encontrarse
- Variantes de nombre (acentos, sin materno, iniciales, «Apellido, Nombre», errores de dedo, ORCID, DOI, ID): batería de 116 casos sin fallos
  (top-5 100 %). Sonda propia sobre 1,998 personas con ≥ 5 trabajos: exacto 1,987 top-1; sin acentos 1,987; inicial 1,790; sin materno 1,206 (top-5 1,400).
- **Duplicados** (bloqueante para X, corregido): 212 grupos de perfiles con el mismo nombre en otro orden (456 personas). «Venegas» abría
  «Venegas-Martínez Francisco» (1 trabajo) en vez del perfil de 277; «Esquivel» abría «Esquivel Martínez» (1). Con el cambio, ningún duplicado queda
  arriba del principal (antes 12 casos) y «Apellido Nombre» acierta al primero en 1,991 de 1,998 (antes 1,960). Costo: «inicial» 1,797 → 1,790 y
  «sin materno» 1,212 → 1,206. El perfil ofrece «¿También eres tú? … · Ver juntos».
- Fusión real de perfiles partidos: no se hace por nombre (riesgo de homónimos); queda para reportes con «perfil duplicado» u ORCID.
- «Faltan 1,464 personas»: ya no aplica; «otras obras» cubre 24,011 de 24,011 (MANTENIMIENTO actualizado).

## 3. Corrección
- 30 trabajos al azar contra la API de OpenAlex: 30/30 con mismo año, citas, DOI y título. 30 personas al azar: ORCID 30/30; los trabajos del
  mapa muestreados siguen en su perfil de OpenAlex.
- Cifras con n, intervalo, método y fuente: sí en veredictos y hallazgos; «1 citas» aparecía en 1,584 páginas estáticas y en fichas (corregido).
- Reglas de redacción: 0 apariciones en textos del sitio; las únicas son títulos de obras («Ley de potencia en caídas…», «…antídoto…»), que no se tocan.
- Privacidad (LFPDPPP, conteo de v1.3.2) y contacto (mailto en Privacidad): bien. El buzón y Novedades usan Turnstile con la clave real;
  «Reportar un error» del perfil no usa Turnstile (anónimo, por diseño).

## 4. Calidad
- Portada 1.29 pantallas (escritorio) y 1.47 (móvil). Sin errores de JS. TTFB ~75–105 ms, FCP/LCP ~0.2 s en red rápida, CLS 0–0.03.
- Peso: la portada baja `datos/sitio.json` de 4.4 MB comprimido (15 MB sin comprimir); en 4G lento el mapa tarda. Importante, no bloqueante.
- Accesibilidad básica: lang es-MX, 1 h1, sin imágenes sin alt, botones o campos sin nombre; 12 objetivos táctiles < 24 px.
- 404 reales en rutas inexistentes; /a/, /t/, llms.txt, sitemaps, robots y datos responden 200.
- Imagen para compartir por persona: en v1.4.0 todas usaban la general (las de R2 no existían: 404). v1.4.1: PNG propia en 5,000 perfiles.
- Contador de visitas: registra (POST 204; las pruebas sin navegador cuentan como bot).

## 5. Para X
- Lo que se compartiría: la tarjeta PNG del perfil («Lo que se veía venir» + tres hallazgos con n y fuente) y el enlace /a/<id>/ con su imagen.
- Con imagen propia, el enlace en X ya muestra nombre, institución y el dato principal; antes era la portada genérica.

## Prioridades
**Bloqueantes (corregidos en v1.4.1, desplegado c4e57046):** la búsqueda abría duplicados de 1 trabajo; «Tus gemelos con nombre» solo para 589 personas;
textos de 0 citas desalentadores (7,533 personas); enlace de perfil en X sin imagen propia; «1 citas».
**Importantes (pendientes):** `sitio.json` de 4.4 MB en la portada (partir por fragmentos: ~1 día); dos bandas de gemelos distintas en el mismo perfil
(«Frente a sus gemelos» p10–p90 por nivel y «Tus gemelos con nombre» recalibrada): unificar o explicar en una línea (~2 h); imagen propia para
los 19,011 perfiles restantes vía Pages Function o R2 (~1 día); fusionar perfiles partidos con ORCID o reportes (~½ día por tanda).
**Deseables:** 12 objetivos táctiles < 24 px (~1 h); ego-red 3D en R2 (~4 h de render + subida); «Una obra contra las probabilidades» en el perfil
requeriría una regla nueva preespecificada (C2 falló).
