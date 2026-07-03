# Plan de Cierre Técnico — Reto AI-First Fase 1

> **Para Hermes:** Este plan es solo de trabajo. No ejecutar código todavía. Cuando el usuario autorice, implementar y validar tarea por tarea.

**Goal:** Completar, corregir y evidenciar técnicamente el Portal de Convocatorias Públicas para que cumpla de forma sólida con los requisitos del Reto AI-First Fase 1.

**Architecture:** El proyecto ya tiene una arquitectura funcional con backend Express, SQLite, frontend vanilla e integración Socrata/datos.gov.co. El cierre técnico debe enfocarse en verificación end-to-end, evidencia de cumplimiento, pequeñas correcciones documentales y preparación de demo, sin introducir refactors grandes.

**Tech Stack:** Node.js, Express, SQLite/better-sqlite3, JWT/jsonwebtoken, bcrypt, HTML/CSS/JS vanilla, Docker, Socrata Open Data API.

---

## Contexto actual

El análisis previo encontró que el proyecto cumple sustancialmente con el alcance mínimo:

- Autenticación con JWT.
- Usuarios con perfil propio.
- Backend REST.
- Base de datos SQLite con `users`, `bookmarks`, `saved_searches`.
- Frontend funcional con login, registro, dashboard, filtros, bookmarks y búsquedas guardadas.
- Integración implementada contra datos.gov.co / SECOP dataset `p6dx-8zbt`.
- Dockerfile y docker-compose.
- README.md y SOUL.md presentes.

Pendientes principales:

1. Ejecutar y dejar evidencia de prueba end-to-end.
2. Confirmar que el repositorio remoto es público.
3. Preparar demo de 5–7 minutos.
4. Reforzar `SOUL.md` como evidencia AI-first.
5. Corregir detalles menores de documentación.
6. Revisar si `backend/data/portal.db` debe quedar fuera del repo.
7. Opcional pero recomendable: agregar smoke test técnico reproducible.

---

## Principios de ejecución

- No hacer refactors grandes.
- No cambiar arquitectura salvo que una validación falle.
- Priorizar evidencia y estabilidad para evaluación.
- Tocar solo archivos necesarios.
- Después de cada cambio, verificar con comandos concretos.
- No hacer commit/push salvo autorización explícita del usuario.
- Mantener el lenguaje de UI limpio, profesional y no técnico para usuarios finales.

---

## Fase 1 — Correcciones documentales rápidas

### Task 1: Corregir formato roto en README.md y SOUL.md

**Objetivo:** Eliminar errores menores de markdown que pueden verse mal en revisión.

**Archivos:**
- Modificar: `README.md`
- Modificar: `SOUL.md`

**Cambios esperados:**

En `README.md`, revisar la línea cercana a:

- `Authorization: Bearer ***`

Asegurar que el texto tenga cierre correcto de backtick o se muestre como bloque sin romper formato.

En `SOUL.md`, revisar la línea cercana a:

- `Authorization: Bearer ***`

Asegurar el mismo ajuste.

**Verificación:**

- Leer ambos archivos y confirmar que no queda backtick abierto.
- Revisar visualmente que las secciones de flujo no corten el markdown.

**Prioridad:** Alta.

---

### Task 2: Confirmar y documentar enlace correcto del repositorio

**Objetivo:** Asegurar que el entregable tenga un enlace claro y válido al repo.

**Archivos:**
- Modificar: `SOUL.md`
- Opcional modificar: `README.md`

**Pasos:**

1. Confirmar el remoto actual con `git remote -v` cuando el usuario autorice ejecución.
2. Validar si el repositorio es público desde GitHub o `gh repo view` si `gh` está disponible.
3. Actualizar la sección “Enlace al repositorio” de `SOUL.md` con la URL final.
4. Si el repo no es público, avisar al usuario para cambiar visibilidad desde GitHub.

**Verificación:**

- Abrir la URL sin sesión o consultar visibilidad con herramienta disponible.
- Confirmar que `SOUL.md` contiene una URL navegable.

**Prioridad:** Alta.

---

## Fase 2 — Evidencia end-to-end funcional

### Task 3: Definir prueba smoke manual por API

**Objetivo:** Tener una secuencia reproducible que demuestre funcionamiento técnico completo.

**Archivos:**
- Crear opcional: `docs/smoke-test.md`
- O agregar sección en: `README.md`

**Flujo a documentar:**

1. Levantar servidor local.
2. Consultar healthcheck.
3. Registrar usuario demo.
4. Iniciar sesión.
5. Consultar perfil `/api/auth/me`.
6. Buscar convocatorias con datos.gov.co.
7. Guardar una convocatoria como bookmark.
8. Listar bookmarks.
9. Guardar una búsqueda.
10. Listar búsquedas guardadas.

**Comandos a preparar, no ejecutar todavía:**

- `npm start` desde `backend/`.
- `curl` contra `/api/health`.
- `curl` contra `/api/auth/register`.
- `curl` contra `/api/auth/login`.
- `curl` contra `/api/convocatorias/search?...`.
- `curl` contra `/api/bookmarks`.
- `curl` contra `/api/saved-searches`.

**Verificación esperada:**

- Health devuelve `status: ok`.
- Registro devuelve `token` y `user`.
- Login devuelve `token` y `user`.
- Perfil devuelve el usuario autenticado.
- Búsqueda devuelve `data` con al menos 1 resultado y `meta.source = datos.gov.co`.
- Bookmark creado devuelve `bookmark`.
- Listado de bookmarks devuelve al menos 1 item.
- Búsqueda guardada devuelve `savedSearch`.
- Listado de búsquedas devuelve al menos 1 item.

**Prioridad:** Alta.

---

### Task 4: Ejecutar prueba smoke por API y guardar resultado

**Objetivo:** Convertir la implementación en evidencia verificable.

**Archivos:**
- Crear: `docs/evidencia-smoke-test.md` o actualizar `README.md`

**Pasos cuando se autorice ejecución:**

1. Levantar backend en un puerto alterno, por ejemplo `3100`, con DB temporal para no contaminar datos reales.
2. Ejecutar la secuencia smoke.
3. Copiar resultados resumidos, sin tokens completos ni secretos.
4. Matar el proceso del servidor de prueba.
5. Documentar fecha, comandos principales y resultados.

**Importante:**

- No guardar JWT completo en documentación.
- No guardar contraseñas reales.
- Usar usuario demo temporal.
- Usar una base de datos temporal o limpiar datos demo al finalizar.

**Verificación:**

- La evidencia debe mostrar que el flujo auth + SECOP + bookmarks + saved searches funciona.

**Prioridad:** Alta.

---

### Task 5: Agregar script npm de smoke test opcional

**Objetivo:** Facilitar que evaluadores o el equipo repitan una validación básica.

**Archivos:**
- Modificar: `backend/package.json`
- Crear: `backend/scripts/smoke-test.js` o `scripts/smoke-test.sh`
- Opcional modificar: `README.md`

**Enfoque recomendado:**

Agregar un script no intrusivo que asuma que el servidor ya está levantado:

- `npm run smoke:test`

Variables:

- `API_BASE_URL=http://localhost:3000/api`

Validaciones:

- Health.
- Registro usuario único.
- Login.
- Perfil.
- Búsqueda SECOP con `limit=1`.
- Crear bookmark con primer resultado.
- Crear búsqueda guardada.

**Trade-off:**

Esto no es requisito obligatorio, pero sube la calidad del entregable. Si el tiempo es corto, priorizar documentación de prueba manual antes que script.

**Prioridad:** Media.

---

## Fase 3 — Reforzar SOUL.md como evidencia AI-first

### Task 6: Añadir prompts/specs reales o representativos en SOUL.md

**Objetivo:** Mejorar trazabilidad del proceso AI-first.

**Archivo:**
- Modificar: `SOUL.md`

**Contenido a agregar:**

En sección “Cómo usé Hermes y los LLMs”, agregar subsección:

- “Specs/prompts que guiaron la construcción”.

Incluir 3–5 ejemplos breves, por ejemplo:

1. Spec inicial del producto.
2. Spec de backend REST con SQLite y JWT.
3. Spec de integración Socrata/datos.gov.co.
4. Spec de frontend vanilla con filtros y bookmarks.
5. Spec de documentación y demo.

**Cuidado:**

- No inventar si el usuario quiere exactitud histórica estricta.
- Si no se tienen prompts literales, marcarlos como “instrucciones resumidas usadas durante la iteración”.

**Verificación:**

- `SOUL.md` debe explicar no solo qué se construyó, sino cómo se orquestó con Hermes.

**Prioridad:** Alta.

---

### Task 7: Añadir sección de validación técnica en SOUL.md

**Objetivo:** Mostrar que no solo se generó código, sino que se validó.

**Archivo:**
- Modificar: `SOUL.md`

**Contenido sugerido:**

Agregar subsección:

- “Validaciones realizadas”.

Incluir:

- Arranque del servidor.
- Healthcheck.
- Flujo auth.
- Consulta SECOP en vivo.
- Persistencia de bookmarks.
- Persistencia de búsquedas guardadas.
- Ejecución Docker si se valida.

**Verificación:**

- La sección debe contener resultados concretos después de ejecutar Task 4.

**Prioridad:** Alta.

---

### Task 8: Añadir limitaciones y mejoras futuras claras

**Objetivo:** Anticipar preguntas de evaluación y mostrar criterio técnico.

**Archivo:**
- Modificar: `SOUL.md`

**Puntos a incluir:**

- No hay despliegue cloud; demo local.
- SQLite elegido por simplicidad.
- JWT en localStorage suficiente para demo, no ideal para producción.
- Sin paginación avanzada todavía.
- Sin suite completa de tests automatizados todavía.
- Mejoras futuras: paginación, alertas, filtros avanzados, observabilidad, hardening de seguridad.

**Prioridad:** Media.

---

## Fase 4 — Limpieza técnica del repositorio

### Task 9: Revisar si `backend/data/portal.db` debe estar versionado

**Objetivo:** Evitar entregar datos locales generados o binarios innecesarios.

**Archivos:**
- Revisar: `backend/data/portal.db`
- Revisar/modificar: `backend/.gitignore`
- Revisar/modificar: `.gitignore` si existe

**Pasos:**

1. Confirmar si `backend/data/portal.db` está trackeado por git.
2. Si está trackeado y no es intencional, planear removerlo del índice con `git rm --cached backend/data/portal.db`.
3. Asegurar que `backend/data/.gitkeep` permanezca si se quiere conservar la carpeta.
4. Asegurar que `backend/data/*.db` esté ignorado.

**Decisión requerida del usuario:**

- Si quiere entregar una DB demo prellenada, se puede dejar.
- Si quiere repo limpio, mejor no versionar `.db`.

**Prioridad:** Media-alta.

---

### Task 10: Revisar archivos de entorno y secretos

**Objetivo:** Evitar exposición accidental de secretos o configuración local.

**Archivos:**
- Revisar: `backend/.env.example`
- Revisar: `backend/.gitignore`
- Revisar: `.dockerignore`

**Pasos:**

1. Confirmar que `backend/.env` no está trackeado.
2. Confirmar que `.env.example` no contiene secretos reales.
3. Confirmar que `JWT_SECRET` de ejemplo es claramente local/demo.
4. Confirmar que no hay tokens Socrata reales en el repo.

**Prioridad:** Alta.

---

## Fase 5 — Verificación Docker

### Task 11: Validar ejecución con Docker Compose

**Objetivo:** Demostrar que el proyecto corre de forma reproducible.

**Archivos:**
- Revisar: `Dockerfile`
- Revisar: `docker-compose.yml`
- Opcional actualizar: `README.md`

**Pasos cuando se autorice ejecución:**

1. Ejecutar `docker compose up --build`.
2. Verificar healthcheck o `/api/health`.
3. Abrir `http://localhost:3000`.
4. Ejecutar flujo mínimo desde UI o API.
5. Apagar con `docker compose down`.

**Verificación:**

- Build exitoso.
- Contenedor arriba.
- Healthcheck OK.
- Frontend servido desde el contenedor.

**Prioridad:** Media.

---

## Fase 6 — Preparación de demo 5–7 minutos

### Task 12: Crear guion de demo

**Objetivo:** Tener una demo fluida, sin improvisar.

**Archivo:**
- Crear: `docs/demo-script.md`

**Estructura sugerida:**

1. 30s — Contexto del reto y objetivo del portal.
2. 45s — Arquitectura: frontend, backend, SQLite, datos.gov.co.
3. 60s — Registro/login y perfil.
4. 90s — Búsqueda SECOP por filtros.
5. 60s — Detalle de convocatoria y enlace oficial.
6. 60s — Guardar bookmark y persistencia.
7. 45s — Guardar búsqueda y reutilizarla.
8. 45s — SOUL.md: cómo se usó Hermes, decisiones y bloqueos.
9. 30s — Mejoras futuras.

**Datos demo recomendados:**

- Usuario: demo local temporal.
- Filtro entidad: `ALCALDIA`.
- Límite: `5` o `10`.
- Estado: dejar vacío si se quiere minimizar riesgo de cero resultados.
- Fechas: usar rango amplio o no usar fechas en la primera búsqueda.

**Prioridad:** Alta.

---

### Task 13: Crear checklist pre-demo

**Objetivo:** Evitar fallos de último minuto.

**Archivo:**
- Crear: `docs/demo-checklist.md`

**Checklist:**

- Repo público confirmado.
- README actualizado.
- SOUL.md actualizado.
- Docker o npm start probado.
- Internet disponible para datos.gov.co.
- Puerto 3000 libre.
- Usuario demo definido.
- Búsqueda que devuelve resultados validada.
- Bookmarks y búsquedas guardadas limpias o preparadas.
- Zoom/pantalla/navegador listos.

**Prioridad:** Alta.

---

## Fase 7 — Cierre de calidad

### Task 14: Revisión final contra rúbrica

**Objetivo:** Confirmar cumplimiento antes de entregar.

**Archivos:**
- Crear opcional: `docs/cumplimiento-reto.md`

**Matriz de cumplimiento:**

Crear tabla con columnas:

- Requisito.
- Estado: Cumple / Parcial / Pendiente.
- Evidencia en archivo/ruta.
- Comentario.

Requisitos a cubrir:

- Registro/login con JWT.
- Perfil propio.
- Backend REST.
- Búsqueda y filtros.
- Bookmarks.
- Frontend funcional.
- SQLite/PostgreSQL.
- Tablas usuarios/bookmarks/búsquedas.
- Integración datos.gov.co SECOP en vivo.
- Repo público.
- SOUL.md.
- Demo.
- Uso de Hermes.

**Prioridad:** Media-alta.

---

### Task 15: Revisión final de estado git

**Objetivo:** Saber exactamente qué cambió antes de entregar.

**Pasos cuando se autorice ejecución:**

1. Ejecutar `git status --short`.
2. Revisar archivos modificados.
3. Confirmar que no hay secretos ni DB local accidental.
4. Si el usuario autoriza, preparar commit(s) limpios.

**No hacer sin autorización:**

- No hacer commit.
- No hacer push.
- No cambiar visibilidad del repo.

**Prioridad:** Alta.

---

## Orden recomendado de ejecución

1. Task 1 — Corregir formato README/SOUL.
2. Task 10 — Revisar secretos/env.
3. Task 9 — Decidir sobre `portal.db` versionado.
4. Task 3 — Documentar smoke test.
5. Task 4 — Ejecutar smoke test y guardar evidencia.
6. Task 6 — Reforzar SOUL con prompts/specs.
7. Task 7 — Agregar validaciones técnicas al SOUL.
8. Task 8 — Agregar limitaciones/mejoras futuras.
9. Task 2 — Confirmar repo público y enlace final.
10. Task 11 — Validar Docker Compose.
11. Task 12 — Crear guion demo.
12. Task 13 — Crear checklist demo.
13. Task 14 — Crear matriz de cumplimiento.
14. Task 15 — Revisión final git.
15. Opcional Task 5 — Agregar script smoke automatizado si queda tiempo.

---

## Criterio de “listo para entregar”

El proyecto se considera listo cuando:

- `npm start` o `docker compose up --build` levanta correctamente.
- `/api/health` responde OK.
- Registro/login/perfil funcionan.
- La búsqueda SECOP devuelve resultados reales desde datos.gov.co.
- Se puede guardar y listar un bookmark.
- Se puede guardar y listar una búsqueda.
- README explica cómo correr el proyecto.
- SOUL.md cubre toda la plantilla y evidencia uso de Hermes.
- Repo remoto está público.
- Demo script está preparado.
- No hay secretos ni DB local accidental en git.

---

## Riesgos y mitigaciones

### Riesgo 1: datos.gov.co no responde durante la demo

**Mitigación:**

- Probar la consulta antes de la demo.
- Tener un filtro simple que devuelva resultados.
- Explicar que la app consulta una fuente externa en vivo.
- Si se cae, mostrar evidencia previa documentada en `docs/evidencia-smoke-test.md`.

### Riesgo 2: el repo no es público

**Mitigación:**

- Confirmar visibilidad antes de entregar.
- Si no es público, cambiar desde GitHub o pedir al usuario que lo cambie.

### Riesgo 3: JWT_SECRET demo en producción

**Mitigación:**

- Dejar claro en README que el secreto por defecto es solo local.
- No usar secretos reales en repo.

### Riesgo 4: falta de pruebas automatizadas

**Mitigación:**

- Documentar smoke test manual.
- Si hay tiempo, agregar `npm run smoke:test`.

### Riesgo 5: evidencia AI-first insuficiente

**Mitigación:**

- Reforzar SOUL.md con prompts/specs, iteraciones, bloqueos y validaciones.

---

## Preguntas abiertas para el usuario

1. ¿Quieres que eliminemos `backend/data/portal.db` del repo si está versionado, o prefieres entregarlo como base demo?
2. ¿Quieres que agreguemos un script automático `npm run smoke:test`, o basta con documentación de prueba manual?
3. ¿La demo se hará con Docker o con `npm start` local?
4. ¿Tienes reportes diarios en Drive/Hermes que debamos referenciar en SOUL.md?
5. ¿Quieres que preparemos commit(s) y push al final, o solo dejar los cambios listos?
