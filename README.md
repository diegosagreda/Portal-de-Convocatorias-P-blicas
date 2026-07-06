# Portal de Convocatorias Públicas

Aplicación web local para consultar convocatorias públicas colombianas desde datos.gov.co / SECOP, gestionar una sesión de usuario y guardar oportunidades relevantes como bookmarks.

## 1. Nombre del proyecto

Portal de Convocatorias Públicas.

Proyecto desarrollado para el Reto AI-First Fase 1 — Track DEV.

## 2. Descripción del caso de uso

El portal permite explorar procesos y convocatorias públicas colombianas a partir de datos abiertos de SECOP publicados en datos.gov.co.

El caso de uso principal es ayudar a una persona o equipo a encontrar oportunidades de contratación pública de manera más simple que consultando directamente el dataset crudo. La aplicación permite:

- Crear una cuenta local.
- Iniciar sesión.
- Buscar convocatorias públicas por texto, entidad, estado y fechas.
- Ver resultados normalizados en una interfaz clara.
- Guardar convocatorias relevantes como bookmarks.
- Guardar búsquedas frecuentes para reutilizarlas después.

La aplicación está pensada para ejecutarse localmente como una demo funcional de producto: backend, frontend, base de datos e integración externa real.

## 3. Funcionalidades principales

- Registro de usuarios.
- Login con JWT.
- Perfil básico del usuario autenticado.
- Buscador de convocatorias públicas SECOP.
- Filtros de búsqueda:
  - Texto libre.
  - Entidad contratante.
  - Estado del proceso.
  - Fecha desde.
  - Fecha hasta.
  - Límite de resultados.
- Listado de resultados normalizados.
- Enlace a la fuente original del proceso cuando el dataset lo incluye.
- Guardado de convocatorias como bookmarks.
- Listado y eliminación de bookmarks guardados.
- Guardado de búsquedas frecuentes.
- Listado, aplicación y eliminación de búsquedas guardadas.
- Exportación de la página actual de resultados a CSV o PDF imprimible.
- Cierre de sesión.
- Mensajes de carga, éxito y error en el frontend.
- Persistencia local con SQLite.

## 4. Stack tecnológico

Backend:

- Node.js.
- Express.
- SQLite.
- better-sqlite3.
- JWT mediante `jsonwebtoken`.
- Hash de contraseñas con `bcrypt`.
- CORS con `cors`.
- Seguridad HTTP básica con `helmet`.
- Variables de entorno con `dotenv`.

Frontend:

- HTML.
- CSS.
- JavaScript vanilla.
- `localStorage` para conservar el JWT de sesión.
- Fetch API para consumir el backend local.

Integración externa:

- datos.gov.co.
- SECOP.
- Socrata Open Data API SODA.

## 5. Arquitectura general

La aplicación sigue una arquitectura simple por capas:

```text
portal-convocatorias-publicas/
  backend/
    src/
      app.js                 # Configuración Express y frontend estático
      server.js              # Arranque del servidor e inicialización de DB
      config/                # Variables de entorno y configuración
      controllers/           # Lógica HTTP por recurso
      db/                    # Conexión e inicialización SQLite
      middleware/            # Autenticación y errores
      repositories/          # Acceso SQL
      routes/                # Rutas REST
      services/              # Integración SECOP / Socrata
      utils/                 # Validadores y utilidades
  frontend/
    index.html               # Estructura visual
    styles.css               # Diseño responsive
    app.js                   # Estado, sesión y consumo de API
  Dockerfile                 # Imagen única: backend Express + frontend estático
  docker-compose.yml         # Servicio único con volumen para SQLite
  .dockerignore              # Exclusiones del contexto de build
  README.md
  SOUL.md
```

Flujo general:

1. El usuario abre el portal en el navegador.
2. El frontend se sirve desde el backend Express.
3. El usuario se registra o inicia sesión.
4. El backend devuelve un JWT.
5. El frontend guarda el JWT en `localStorage`.
6. Las rutas protegidas se consumen con header `Authorization: Bearer JWT`.
7. El usuario ejecuta una búsqueda de convocatorias.
8. El backend construye una consulta SODA hacia datos.gov.co.
9. El backend normaliza la respuesta SECOP.
10. El frontend muestra resultados y permite guardar bookmarks o búsquedas.
11. SQLite conserva usuarios, bookmarks y búsquedas guardadas.

## 6. Requisitos previos

- Node.js 18 o superior recomendado.
- npm.
- Docker y Docker Compose si se ejecuta en contenedor.
- Acceso a internet para consultar datos.gov.co.
- Navegador moderno.
- Puerto local `3000` disponible.

No se requiere instalar una base de datos externa. SQLite se usa mediante archivo local.

## 7. Variables de entorno

El backend lee variables desde `backend/.env`.

Existe un archivo de referencia:

```bash
backend/.env.example
```

Variables principales:

```env
PORT=3000
NODE_ENV=development

JWT_SECRET=change-me-in-local-development
JWT_EXPIRES_IN=8h

DATABASE_PATH=./data/portal.db

SOCRATA_BASE_URL=https://www.datos.gov.co/resource/p6dx-8zbt.json
SOCRATA_APP_TOKEN=
REQUEST_TIMEOUT_MS=10000
DEFAULT_PAGE_SIZE=10
MAX_PAGE_SIZE=50
SOCRATA_CACHE_TTL_MS=300000
SOCRATA_COUNT_CACHE_TTL_MS=600000
SOCRATA_CACHE_MAX_ENTRIES=120

CORS_ORIGIN=http://localhost:3000
```

Descripción:

- `PORT`: puerto donde corre el backend.
- `NODE_ENV`: ambiente de ejecución.
- `JWT_SECRET`: secreto para firmar tokens JWT.
- `JWT_EXPIRES_IN`: duración del token.
- `DATABASE_PATH`: ruta del archivo SQLite.
- `SOCRATA_BASE_URL`: endpoint base del dataset SECOP en datos.gov.co.
- `SOCRATA_APP_TOKEN`: token opcional de Socrata si se quiere aumentar cuota.
- `REQUEST_TIMEOUT_MS`: timeout para llamadas externas.
- `DEFAULT_PAGE_SIZE`: cantidad por defecto de resultados por página.
- `MAX_PAGE_SIZE`: límite máximo permitido por consulta.
- `SOCRATA_CACHE_TTL_MS`: tiempo de vida del caché de búsquedas SECOP paginadas.
- `SOCRATA_COUNT_CACHE_TTL_MS`: tiempo de vida del caché de conteos filtrados.
- `SOCRATA_CACHE_MAX_ENTRIES`: máximo de entradas en memoria para cachés SECOP.
- `CORS_ORIGIN`: origen permitido para llamadas desde navegador.

Para ejecución local rápida se puede copiar el ejemplo:

```bash
cd backend
cp .env.example .env
```

## 8. Ejecución con Docker en un solo contenedor

La aplicación queda dockerizada en una única imagen que ejecuta el backend Express y sirve el frontend estático desde el mismo proceso Node.js.

Desde la carpeta del proyecto:

```bash
cd 3-challenge/portal-convocatorias-publicas
docker compose up --build
```

Abrir en el navegador:

```text
http://localhost:3000
```

La API queda disponible en:

```text
http://localhost:3000/api
```

La base de datos SQLite se persiste en el volumen Docker `portal-data`, montado dentro del contenedor en:

```text
/app/backend/data/portal.db
```

También se puede construir y ejecutar sin Compose:

```bash
docker build -t portal-convocatorias-publicas .
docker run --rm -p 3000:3000 \
  -e JWT_SECRET=change-me-in-docker-local \
  -v portal-convocatorias-data:/app/backend/data \
  portal-convocatorias-publicas
```

Variables configurables para Docker:

- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `SOCRATA_BASE_URL`
- `SOCRATA_APP_TOKEN`
- `REQUEST_TIMEOUT_MS`
- `DEFAULT_PAGE_SIZE`
- `MAX_PAGE_SIZE`
- `CORS_ORIGIN`

## 9. Instalación del backend

Desde la carpeta del proyecto:

```bash
cd 3-challenge/portal-convocatorias-publicas/backend
npm install
```

Esto instala las dependencias necesarias para Express, SQLite, JWT, hashing de contraseñas y utilidades del servidor.

## 10. Ejecución del backend

Desde `backend/`:

```bash
npm start
```

El backend queda disponible en:

```text
http://localhost:3000
```

La API queda disponible bajo:

```text
http://localhost:3000/api
```

En el arranque, la aplicación inicializa la base de datos SQLite y crea las tablas necesarias si aún no existen.

## 11. Ejecución del frontend

El frontend está en:

```text
frontend/
```

Archivos principales:

- `frontend/index.html`
- `frontend/styles.css`
- `frontend/app.js`

No requiere build ni framework. El backend Express sirve automáticamente el frontend estático.

Con el backend ejecutándose, abrir:

```text
http://localhost:3000
```

El frontend consume la API local en:

```text
http://localhost:3000/api
```

## 12. Endpoints principales

### Salud

```http
GET /api/health
```

Retorna el estado básico del servicio.

### Registro

```http
POST /api/auth/register
```

Body:

```json
{
  "name": "Usuario Demo",
  "email": "usuario@example.com",
  "password": "Password123"
}
```

Respuesta:

```json
{
  "token": "jwt",
  "user": {
    "id": 1,
    "name": "Usuario Demo",
    "email": "usuario@example.com"
  }
}
```

### Login

```http
POST /api/auth/login
```

Body:

```json
{
  "email": "usuario@example.com",
  "password": "Password123"
}
```

Respuesta:

```json
{
  "token": "jwt",
  "user": {
    "id": 1,
    "name": "Usuario Demo",
    "email": "usuario@example.com"
  }
}
```

### Perfil

```http
GET /api/auth/me
Authorization: Bearer JWT
```

Retorna el usuario autenticado.

### Buscar convocatorias

```http
GET /api/convocatorias/search?q=servicios&entidad=ALCALDIA&estado=Seleccionado&fechaDesde=2024-01-01&fechaHasta=2024-12-31&limit=10
Authorization: Bearer JWT
```

Query params:

- `q`: texto libre.
- `entidad`: entidad contratante.
- `estado`: estado del proceso.
- `fechaDesde`: fecha inicial `YYYY-MM-DD`.
- `fechaHasta`: fecha final `YYYY-MM-DD`.
- `limit`: cantidad máxima de resultados.

Cada resultado se normaliza así:

```json
{
  "id": "CO1.REQ...",
  "title": "Nombre del procedimiento",
  "entity": "Entidad contratante",
  "status": "Estado",
  "amount": 1000000,
  "publicationDate": "2024-01-01T00:00:00.000",
  "url": "https://community.secop.gov.co/...",
  "raw": {}
}
```

### Bookmarks

Crear bookmark:

```http
POST /api/bookmarks
Authorization: Bearer JWT
```

Listar bookmarks:

```http
GET /api/bookmarks
Authorization: Bearer JWT
```

Eliminar bookmark:

```http
DELETE /api/bookmarks/:id
Authorization: Bearer JWT
```

### Búsquedas guardadas

Crear búsqueda guardada:

```http
POST /api/saved-searches
Authorization: Bearer JWT
```

Body:

```json
{
  "name": "Alcaldías seleccionadas 2024",
  "filters": {
    "entidad": "ALCALDIA",
    "estado": "Seleccionado",
    "fechaDesde": "2024-01-01",
    "fechaHasta": "2024-12-31",
    "limit": "10"
  }
}
```

Listar búsquedas guardadas:

```http
GET /api/saved-searches
Authorization: Bearer JWT
```

Eliminar búsqueda guardada:

```http
DELETE /api/saved-searches/:id
Authorization: Bearer JWT
```

## 13. Integración con datos.gov.co / SECOP

La integración usa el dataset público:

```text
https://www.datos.gov.co/resource/p6dx-8zbt.json
```

Este dataset se consulta mediante Socrata Open Data API SODA.

El backend construye consultas con parámetros compatibles con SODA:

- `$q` para búsqueda de texto libre.
- `$where` para filtros estructurados.
- `$limit` para cantidad máxima de resultados.
- `$offset` como soporte de navegación futura.
- `$order` para ordenar por fecha de publicación.

Campos SECOP usados para normalizar resultados:

- `id_del_proceso`
- `referencia_del_proceso`
- `id_del_portafolio`
- `nombre_del_procedimiento`
- `descripci_n_del_procedimiento`
- `entidad`
- `estado_del_procedimiento`
- `estado_resumen`
- `fase`
- `precio_base`
- `valor_total_adjudicacion`
- `fecha_de_publicacion_del`
- `fecha_de_apertura_efectiva`
- `fecha_de_ultima_publicaci`
- `urlproceso.url`

La normalización evita que el frontend dependa directamente de los nombres crudos del dataset. Si un campo no existe o viene vacío, la aplicación devuelve `null` para ese dato y mantiene la fila original en `raw`.

## 14. Flujo funcional de la aplicación

1. El usuario abre `http://localhost:3000`.
2. El usuario se registra o inicia sesión.
3. El frontend guarda el JWT en `localStorage`.
4. El frontend muestra el perfil básico.
5. El usuario diligencia filtros de búsqueda SECOP.
6. El frontend llama a `/api/convocatorias/search` con Bearer token.
7. El backend consulta datos.gov.co usando SODA.
8. El backend normaliza resultados y los devuelve al frontend.
9. El usuario revisa convocatorias en tarjetas visuales.
10. El usuario puede abrir la fuente original del proceso.
11. El usuario puede guardar una convocatoria como bookmark.
12. El usuario puede guardar la búsqueda actual.
13. El usuario puede aplicar búsquedas guardadas para repetir consultas.
14. El usuario puede eliminar bookmarks o búsquedas guardadas.
15. El usuario puede cerrar sesión.

## 15. Notas de ejecución local

- El backend y el frontend se ejecutan desde el mismo servidor local.
- La URL principal es `http://localhost:3000`.
- La API vive bajo `http://localhost:3000/api`.
- La base de datos SQLite se crea en `backend/data/portal.db` por defecto.
- Si se borra `portal.db`, la aplicación recrea las tablas al arrancar.
- Para cambiar el puerto, modificar `PORT` en `.env`.
- Para restringir otro origen de navegador, modificar `CORS_ORIGIN`.
- `SOCRATA_APP_TOKEN` es opcional para consultas básicas.
- La consulta SECOP requiere conexión a internet.
- El frontend guarda la sesión localmente; cerrar sesión elimina el token del navegador.
- Con Docker Compose, los datos sobreviven reinicios porque SQLite vive en el volumen `portal-data`.

## 16. Consideraciones AI-First

Este proyecto fue construido siguiendo un flujo AI-First con Hermes como agente principal.

Decisiones aplicadas durante el proceso:

- Empezar por una arquitectura mínima pero ordenada.
- Mantener el alcance enfocado en una demo funcional.
- Usar herramientas simples y ejecutables localmente.
- Separar responsabilidades en backend: rutas, controladores, repositorios, servicios y middleware.
- Inspeccionar el dataset real de SECOP antes de fijar el mapeo de campos.
- Centralizar la normalización de datos externos para evitar acoplar la UI al dataset crudo.
- Priorizar velocidad de entrega con Node.js, Express, SQLite y frontend vanilla.
- Documentar decisiones, bloqueos e iteraciones en `SOUL.md`.

El resultado es una aplicación completa para demostrar el ciclo AI-First: especificación, generación, integración externa, persistencia local, UI funcional y documentación del proceso.
