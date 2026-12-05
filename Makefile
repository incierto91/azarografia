# Azarografía · reproducir todo desde OpenAlex.  Equivale a ./reproducir.sh (por si no tienes make).
PY ?= python3
.PHONY: reproducir descargar cifras sitio validar pruebas release
reproducir: descargar cifras sitio validar   ## desde la descarga de OpenAlex hasta todas las cifras y el sitio, comparado con las publicadas
descargar:   ## descarga OpenAlex (API pública, sin clave; horas). Usa AZAR_MAILTO para el polite pool
	./reproducir.sh descargar
cifras:      ## recalcula todas las cifras con semillas fijas y las compara con datos/referencia/cifras_publicadas.json (tolerancias en reproducir.py)
	./reproducir.sh cifras
sitio:       ## arma el sitio (sitio/), imágenes, capa sin JS, /metodos prerenderizado
	./reproducir.sh sitio
validar:     ## validaciones del sitio (falla si algo crítico no cuadra)
	./reproducir.sh validar
pruebas:     ## pruebas del Worker y del buscador
	./reproducir.sh pruebas
release:     ## empaqueta los datos grandes como artefactos del release (releases/), no los sube
	./reproducir.sh release
