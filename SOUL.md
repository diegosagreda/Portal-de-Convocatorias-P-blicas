# SOUL.md

## Proyecto

Construimos el Portal de Convocatorias Públicas, una aplicación web local para consultar oportunidades de contratación pública colombiana desde datos.gov.co / SECOP, gestionar una sesión de usuario y guardar convocatorias relevantes como bookmarks.

El problema que resuelve es la fricción para explorar convocatorias públicas: normalmente la información está distribuida en datasets grandes, con nombres de campos técnicos y respuestas crudas. El portal ofrece una experiencia más directa: autenticación, filtros claros, resultados normalizados y persistencia local de oportunidades y búsquedas frecuentes.

El alcance implementado corresponde al Track DEV del Reto AI-First Fase 1: una aplicación funcional, ejecutable localmente, con backend REST, base de datos, frontend web e integración real con una fuente externa de datos públicos.

## Stack y arquitectura

La aplicación está organizada en dos capas principales:

- Backend: Node.js + Express.
- Base de datos: SQLite local mediante `better-sqlite3`.
- Autenticación: JWT con contraseñas hasheadas usando `bcrypt`.
- Frontend: HTML, CSS y JavaScript vanilla.
- Integración externa: datos.gov.co / SECOP mediante Socrata Open Data API SODA.

Estructura principal:

```text
3-challenge/portal-convocatorias-publicas/
  backend/
    src/
      app.js
      server.js
      config/
      controllers/
      db/
      middleware/
      repositories/
      routes/
      services/
      utils/
    package.json
  frontend/
    index.html
    styles.css
    app.js
  README.md
  SOUL.md
```

Flujo general de la arquitectura:

1. El usuario interactúa con el frontend servido desde la aplicación local.
2. El frontend consume el backend en `http://localhost:3000/api`.
3. Registro y login devuelven un JWT y un objeto de usuario público.
4. El frontend guarda el JWT en `localStorage`.
5. Las rutas protegidas se consumen enviando `Authorization: Bearer JWT`.
6. El backend valida el token, deriva el usuario autenticado y consulta SQLite para datos privados.
7. El buscador de convocatorias invoca el servicio de integración SECOP.
8. El servicio SECOP construye una URL SODA compatible con datos.gov.co y normaliza cada fila a una forma estable para el frontend.
9. Bookmarks y búsquedas guardadas se persisten localmente en SQLite, asociadas al usuario autenticado.

Componentes del backend:

- `routes/`: define endpoints REST por dominio.
- `controllers/`: recibe requests, valida entradas y coordina casos de uso.
- `repositories/`: encapsula operaciones SQL.
- `services/`: contiene integración con Socrata / SECOP.
- `middleware/`: autenticación y manejo centralizado de errores.
- `utils/`: validadores, wrappers asíncronos y clase de error operacional.

Endpoints principales:

- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/convocatorias/search`
- `POST /api/bookmarks`
- `GET /api/bookmarks`
- `DELETE /api/bookmarks/:id`
- `POST /api/saved-searches`
- `GET /api/saved-searches`
- `DELETE /api/saved-searches/:id`

## Cómo usé Hermes y los LLMs

Hermes fue el agente principal de desarrollo durante el reto. La interacción se manejó como un flujo AI-first: primero se definió el contrato del producto, luego se generó la estructura del backend, después se afinó la integración SECOP, se construyó el frontend y finalmente se documentó el proceso.

Instrucciones clave que guiaron el trabajo:

- Construir el Portal de Convocatorias Públicas para el Track DEV.
- Mantener la solución ejecutable localmente.
- Implementar autenticación con JWT.
- Usar backend REST, base de datos local e integración real con datos.gov.co.
- Usar Hermes como agente principal.
- Evitar sobreingeniería y priorizar una demo funcional.
- Mantener el frontend en HTML, CSS y JavaScript vanilla.
- Consumir el backend local desde `http://localhost:3000`.
- Normalizar la respuesta SECOP a una forma estable para la UI.

Prompts e instrucciones que mejor funcionaron:

- Solicitar primero una estructura backend clara con rutas, controladores, repositorios, servicios y middleware.
- Pedir explícitamente que el backend usara Node.js, Express, SQLite y JWT.
- Pedir integración real con el dataset SECOP de datos.gov.co.
- Especificar los query params exactos para el buscador: `q`, `entidad`, `estado`, `fechaDesde`, `fechaHasta`, `limit`.
- Pedir una respuesta normalizada con `{ id, title, entity, status, amount, publicationDate, url, raw }`.
- Pedir frontend completo en vanilla HTML/CSS/JS con sesión, estados de carga, errores, bookmarks y búsquedas guardadas.

Iteraciones realizadas:

1. Generación del backend base con Express y estructura por capas.
2. Implementación de usuarios, registro, login, JWT y perfil autenticado.
3. Creación de tablas SQLite para usuarios, bookmarks y búsquedas guardadas.
4. Implementación inicial del servicio de convocatorias SECOP.
5. Ajuste de la integración para usar el dataset real `p6dx-8zbt`.
6. Corrección de la normalización de campos SECOP a una forma más estable.
7. Actualización del buscador para aceptar parámetros en español.
8. Generación del frontend completo en `frontend/`.
9. Ajuste del frontend para adaptar la respuesta SECOP normalizada al formato esperado por bookmarks.
10. Documentación del proceso en este archivo.

Hermes también ayudó a inspeccionar archivos existentes antes de modificar código, localizar rutas/controladores reales, validar nombres de campos del dataset y mantener los cambios dentro del alcance solicitado.

## Decisiones y trade-offs

### Node.js

Se eligió Node.js porque permite desarrollar rápidamente una API local, usar el mismo lenguaje base que el frontend y mantener baja la fricción de instalación para una demo. Además, Node.js incluye `fetch` en versiones modernas, lo cual simplifica la integración con datos.gov.co.

Trade-off: no es la opción más rígida para dominios con modelos complejos, pero para un reto de entrega rápida y enfoque MVP ofrece velocidad y simplicidad.

### Express

Express se eligió por su madurez, bajo peso y facilidad para definir rutas REST. Permite separar rutas, controladores, servicios y middlewares sin imponer una arquitectura pesada.

Trade-off: Express no trae convenciones estrictas por defecto; se resolvió creando una estructura clara por carpetas para evitar que todo quedara mezclado en un único archivo.

### SQLite

SQLite se eligió por ejecución local, cero infraestructura y persistencia suficiente para usuarios, bookmarks y búsquedas guardadas. Es ideal para una demo reproducible sin depender de servicios externos de base de datos.

Trade-off: no está pensado para alta concurrencia ni despliegues distribuidos grandes, pero cumple muy bien el objetivo del reto: una aplicación local funcional y fácil de correr.

### JWT

JWT se eligió porque permite proteger endpoints sin estado de sesión en el servidor. El backend valida el token y obtiene el usuario autenticado para operar sobre datos privados.

Trade-off: guardar JWT en `localStorage` es simple para una demo local, pero en una fase productiva convendría evaluar cookies `HttpOnly`, expiración más fina, refresh tokens y controles adicionales.

### Frontend vanilla

Se eligió HTML, CSS y JavaScript vanilla porque el reto prioriza entrega funcional, claridad y ejecución local. No requiere bundlers, frameworks ni pasos de build.

Trade-off: al crecer la UI, un framework podría mejorar organización de estado y componentes. Para esta fase, vanilla reduce dependencias y hace más transparente el flujo completo.

### Simplicidad y velocidad de entrega

La solución favorece decisiones pragmáticas:

- Pocas dependencias.
- Arquitectura por capas, pero sin complejidad innecesaria.
- Base de datos local.
- API externa consumida desde backend, no directamente desde el navegador.
- Frontend estático servido por el backend.

El trade-off principal es que algunas capacidades avanzadas quedan para fase 2, como paginación más robusta, analítica, alertas y despliegue en nube.

## Integración con datos.gov.co / SECOP

La integración usa Socrata Open Data API SODA, el protocolo expuesto por datos.gov.co para consultar datasets públicos mediante parámetros HTTP.

Dataset usado:

https://www.datos.gov.co/resource/p6dx-8zbt.json

El endpoint del backend es:

```text
GET /api/convocatorias/search
```

Query params soportados:

- `q`: texto libre.
- `entidad`: nombre de entidad contratante.
- `estado`: estado del proceso o contrato.
- `fechaDesde`: fecha inicial en formato `YYYY-MM-DD`.
- `fechaHasta`: fecha final en formato `YYYY-MM-DD`.
- `limit`: cantidad máxima de resultados.

Construcción SODA:

- `$q` se usa para búsqueda de texto libre.
- `$where` se usa para filtros estructurados.
- `$limit` limita la cantidad de filas devueltas.
- `$offset` queda disponible para navegación futura.
- `$order` ordena por fecha de publicación descendente.

Campos SECOP relevantes identificados:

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

La respuesta se normaliza a:

```json
{
  "id": "...",
  "title": "...",
  "entity": "...",
  "status": "...",
  "amount": 0,
  "publicationDate": "...",
  "url": "...",
  "raw": {}
}
```

Si algún campo no existe o viene vacío, el backend retorna `null` para ese dato y conserva la fila completa en `raw`. Esto evita que el frontend dependa de nombres de columnas específicos del dataset.

## Bloqueos y cómo se resolvieron

### Normalización de campos SECOP

Bloqueo: el dataset SECOP no usa nombres simples como `title`, `entity` o `date`. Los campos reales tienen nombres largos o con caracteres transformados, por ejemplo `nombre_del_procedimiento`, `descripci_n_del_procedimiento` y `fecha_de_ultima_publicaci`.

Resolución: se inspeccionó una muestra real del dataset y se creó un `FIELD_MAP` centralizado en el servicio Socrata. La normalización quedó aislada en una función para que el resto de la aplicación consuma una forma estable.

### Manejo de campos nulos

Bloqueo: algunas filas pueden no traer todos los campos esperados, o pueden traer valores vacíos. Esto podía romper la UI o generar objetos incompletos.

Resolución: se implementaron fallbacks por prioridad. Por ejemplo, el título usa `nombre_del_procedimiento` y luego `descripci_n_del_procedimiento`; la fecha usa publicación, apertura efectiva y última publicación. Si no hay valor, se retorna `null`.

### CORS entre frontend y backend

Bloqueo: el frontend consume el backend local en `http://localhost:3000`. Si el frontend se abre desde otro origen, el navegador puede bloquear peticiones.

Resolución: el backend configura CORS y también sirve los archivos estáticos del frontend, lo que permite una ejecución local simple desde el mismo servidor. La configuración mantiene un origen local por defecto y puede ajustarse por variable de entorno.

### Persistencia local con SQLite

Bloqueo: la aplicación requería persistir usuarios, bookmarks y búsquedas sin depender de infraestructura externa.

Resolución: se eligió SQLite y se inicializan tablas al arrancar el backend. Esto permite ejecutar la aplicación localmente y conservar datos en un archivo dentro de `backend/data/`.

### Manejo de sesión con JWT

Bloqueo: las rutas de bookmarks, búsquedas guardadas y perfil necesitaban estar asociadas al usuario autenticado.

Resolución: registro y login devuelven un JWT. El frontend lo guarda en `localStorage` y lo envía como Bearer token. El backend valida el token en middleware, carga el usuario y usa `req.user.id` para consultar o modificar datos privados.

## Reportes diarios

### Día 1

- Avance: Se definió el alcance del portal y se generó la base del backend con Express, rutas, controladores, repositorios y configuración local.
- Bloqueo: Había que mantener el producto simple sin perder separación de responsabilidades.
- Siguiente paso: Implementar autenticación, base de datos y persistencia de datos de usuario.

### Día 2

- Avance: Se implementó registro, login, JWT, perfil autenticado y tablas SQLite para usuarios, bookmarks y búsquedas guardadas.
- Bloqueo: Asociar correctamente los datos privados al usuario autenticado sin confiar en datos enviados desde el cliente.
- Siguiente paso: Integrar datos.gov.co / SECOP y normalizar resultados para el frontend.

### Día 3

- Avance: Se conectó el backend con el dataset SECOP `p6dx-8zbt` usando Socrata SODA y se ajustaron filtros por texto, entidad, estado y fechas.
- Bloqueo: Los nombres reales de campos SECOP no coincidían con una forma sencilla de dominio.
- Siguiente paso: Construir el frontend completo y conectar sesión, búsqueda, bookmarks y búsquedas guardadas.

### Día 4

- Avance: Se generó el frontend vanilla responsive con registro, login, perfil, buscador, resultados, bookmarks, búsquedas guardadas y cierre de sesión.
- Bloqueo: La respuesta del buscador y el payload de bookmarks usan formas distintas, así que fue necesario adaptar el objeto antes de guardarlo.
- Siguiente paso: Preparar documentación final, README y demo local del flujo completo.

## Qué quedó implementado

- Backend REST con Node.js y Express.
- Configuración por variables de entorno.
- Base de datos SQLite local.
- Inicialización de tablas al arrancar.
- Registro de usuario.
- Login de usuario.
- Hash de contraseñas con `bcrypt`.
- JWT para sesión autenticada.
- Middleware de autenticación Bearer.
- Endpoint de perfil básico.
- Integración real con datos.gov.co / SECOP.
- Consultas SODA contra el dataset `p6dx-8zbt`.
- Filtros por texto libre, entidad, estado, fecha desde, fecha hasta y límite.
- Paginación incremental con `offset`, 10 resultados visibles por página y detección de página siguiente sin ejecutar conteos globales costosos.
- Cache controlado de consultas SECOP para mejorar tiempos de respuesta y reducir llamadas repetidas.
- Normalización de convocatorias a `{ id, title, entity, status, amount, publicationDate, url, raw }`.
- Manejo de campos faltantes como `null`.
- Persistencia de bookmarks por usuario.
- Listado y eliminación de bookmarks.
- Persistencia de búsquedas guardadas por usuario.
- Listado, aplicación y eliminación de búsquedas guardadas.
- Perfil avanzado con preferencias, entidades favoritas y criterios de interés.
- Exportación de resultados a CSV o PDF.
- Frontend completo con HTML, CSS y JavaScript vanilla.
- Diseño limpio, responsive y profesional.
- Manejo de sesión en `localStorage`.
- Envío de `Authorization: Bearer JWT` en endpoints protegidos.
- Estados visuales de carga, éxito y error.
- Cierre de sesión.
- Documentación del proceso en `SOUL.md`.

## Qué mejoraría en una fase 2

- Más datasets SECOP para cubrir diferentes modalidades, contratos y etapas del proceso público.
- Dashboard de oportunidades con métricas por entidad, estado, monto, departamento y fechas.
- Alertas por correo para búsquedas guardadas o nuevas oportunidades relevantes.
- Deploy en nube con base de datos administrada, configuración segura y dominio público.
- Manejo avanzado de sesión con cookies `HttpOnly`, expiración renovable y cierre de sesiones activas.
- Etiquetas y notas personales sobre bookmarks.

## Enlace al repositorio

Pendiente: https://github.com/diegosagreda/Portal-de-Convocatorias-P-blicas
