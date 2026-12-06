-- Base D1 para perfiles reclamados (opt-in). Solo datos que la persona escribe voluntariamente.
CREATE TABLE IF NOT EXISTS perfiles(
  orcid TEXT PRIMARY KEY,
  nombre TEXT,
  correo TEXT,
  publicar_correo INTEGER NOT NULL DEFAULT 0,
  web TEXT,
  temas TEXT,
  abierto INTEGER NOT NULL DEFAULT 0,
  consentimiento TEXT NOT NULL,
  actualizado TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sesiones(id TEXT PRIMARY KEY, orcid TEXT NOT NULL, nombre TEXT, expira INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS estados(state TEXT PRIMARY KEY, volver TEXT, expira INTEGER NOT NULL);
-- Reportes de errores (anónimos; sin correo). ip_hash = SHA-256(IP + sal diaria) solo para limitar abuso.
CREATE TABLE IF NOT EXISTS reportes(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  autores TEXT NOT NULL,
  work TEXT,
  referencia TEXT,
  detalle TEXT,
  orcid TEXT,
  ip_hash TEXT,
  creado TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'nuevo'
);
CREATE INDEX IF NOT EXISTS rep_ip ON reportes(ip_hash,creado);
-- Suscripciones (opt-in, doble confirmación, baja en un clic). listas: "novedades" (cualquiera) y/o "citas" (solo perfil reclamado con ORCID).
-- sigue: JSON con perfiles y temas que la persona sigue (lo manda su navegador; solo para el aviso mensual).
CREATE TABLE IF NOT EXISTS suscripciones(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  correo TEXT NOT NULL UNIQUE,
  listas TEXT NOT NULL,
  orcid TEXT,
  sigue TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  token_confirmar TEXT,
  token_baja TEXT NOT NULL,
  consentimiento TEXT NOT NULL,
  ip_hash TEXT,
  creado TEXT NOT NULL,
  confirmado TEXT,
  baja TEXT
);
CREATE INDEX IF NOT EXISTS sus_ip ON suscripciones(ip_hash,creado);
-- Buzón de quejas e ideas (aparte de los reportes de datos). Texto guardado ya escapado.
CREATE TABLE IF NOT EXISTS buzon(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  texto TEXT NOT NULL,
  correo TEXT,
  pagina TEXT,
  ip_hash TEXT,
  creado TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'nuevo'
);
CREATE INDEX IF NOT EXISTS buz_ip ON buzon(ip_hash,creado);
-- Bandeja de salida en MODO PRUEBA: los correos se guardan aquí en vez de enviarse.
CREATE TABLE IF NOT EXISTS correos_salida(id INTEGER PRIMARY KEY AUTOINCREMENT, para TEXT NOT NULL, asunto TEXT NOT NULL, html TEXT NOT NULL, tipo TEXT, creado TEXT NOT NULL);

-- Visitas por origen: solo totales diarios (sin IP, sin cookies, sin identificadores). ruta = tipo de página, nunca el id.
CREATE TABLE IF NOT EXISTS visitas(dia TEXT NOT NULL, origen TEXT NOT NULL, ruta TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(dia,origen,ruta));

-- Estadísticas agregadas (v1.3.2): solo conteos. dim: vistas, visitantes, origen, pagina, pais, ciudad, excl (bot|propia).
CREATE TABLE IF NOT EXISTS est_conteo(dia TEXT NOT NULL, dim TEXT NOT NULL, clave TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(dia,dim,clave));
-- Códigos de visitante del día en curso (hash de sal+día+IP+agente; se borran al cambiar el día). Nunca la IP.
CREATE TABLE IF NOT EXISTS est_visitantes(dia TEXT NOT NULL, h TEXT NOT NULL, PRIMARY KEY(dia,h));
