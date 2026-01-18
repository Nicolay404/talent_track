# Historias de Usuario — Manager / Supervisor

Este documento recoge las Historias de Usuario solicitadas para el rol `manager` / `supervisor` (HU91–HU94). Cada historia incluye: resumen, objetivo, criterios de aceptación, notas de UI/UX, propuesta mínima de API, datos y pruebas sugeridas. Las propuestas son no intrusivas: diseñadas para integrarse con la arquitectura existente (DRF en backend, React + Axios en frontend).

---

## HU91 — Publicar comunicados al equipo
- ID: HU91
- Actor: Supervisor / Manager
- Título: Publicar comunicados al equipo
- Objetivo: Mantener al equipo informado

Descripción breve
- El manager puede crear comunicados dirigidos a su equipo o a una/s sucursal/es. Un comunicado puede incluir texto, título, fecha efectiva, y archivos adjuntos (PDF, imagen, docx). El sistema guarda el historial y envía notificaciones internas.

Criterios de aceptación (Given/When/Then)
- Given: Manager autenticado con rol `manager` y perteneciente a una empresa/sucursal
  - When: Accede a "Nuevo Comunicado" y completa título, cuerpo y (opcional) adjuntos y selecciona destinatarios (equipo/sucursal)
  - Then: El comunicado queda almacenado, los miembros destino reciben notificación (in-app) y el comunicado aparece en el historial accesible por manager y por miembros.

- Given: Miembro del equipo
  - When: Abre la lista de comunicados
  - Then: Ve el comunicado con título, resumen, autor y fecha, y puede descargar adjuntos.

Notas de UI/UX
- Formulario: campo `Título` (obligatorio), `Cuerpo` (rich text o textarea), `Adjuntos` (multi-file), `Destinatarios` (selector de sucursal/equipo), `Enviar ahora` / `Programar`.
- Historial: lista paginada con filtros (autor, fecha, sucursal) y vista detalle.

Propuesta mínima de API (DRF)
- POST `/api/manager/announcements/` — crear comunicado (multipart/form-data para adjuntos)
- GET `/api/manager/announcements/` — listar (filtros: empresa, sucursal, author)
- GET `/api/manager/announcements/{id}/` — detalle

Payload sugerido (POST multipart)
- title: string
- body: string
- recipients: list of sucursal ids or flags
- scheduled_at: datetime | null
- attachments[]: files

Modelo (sugerencia)
- Announcement: id (UUID), empresa_id (UUID), sucursal_ids (m2m or JSON), title, body, author (FK user), scheduled_at, created_at, updated_at
- Attachment: id, announcement (FK), file, filename, content_type, size

Notificaciones
- Generar notificación in-app para usuarios destino; opcional push (extensión HU94).

Pruebas sugeridas
- Unit: serializer validation, permission checks (solo manager crea), attachments storage
- Integration: crear comunicado con adjunto y verificar notificación y descarga de archivo

---

## HU92 — Revisar solicitudes de soporte de empleados
- ID: HU92
- Actor: Supervisor / Manager
- Título: Revisar solicitudes de soporte de empleados
- Objetivo: Resolver problemas

Descripción breve
- Los empleados pueden abrir solicitudes de soporte (IT, RRHH, Facilities). El manager visualiza, clasifica, añade comentarios, reasigna (si aplica) y marca estado (Abierta/En Progreso/Resuelta). Debe quedar trazabilidad completa.

Criterios de aceptación
- Given: Empleado crea ticket (categoría, descripción, prioridad, archivos)
  - When: Manager abre la lista de tickets asignados a su equipo
  - Then: Puede ver detalles, cambiar estado, añadir comentario (interno o visible), cambiar clasificación, y la acción queda registrada en el historial del ticket

- Given: Cualquier cambio
  - When: Se actualiza el ticket
  - Then: Se genera registro de auditoría con timestamp, autor, y comentario breve.

Notas UI/UX
- List view: filtros por estado, prioridad, categoría, fecha
- Detail view: timeline con actividad (creación, comentarios, reasignaciones, cierre)
- Comentarios: campo con posibilidad de adjuntar archivos

Propuesta mínima de API
- GET `/api/support/tickets/` — listar tickets del área/empresa
- GET `/api/support/tickets/{id}/` — detalle con timeline
- POST `/api/support/tickets/{id}/comments/` — añadir comentario
- PATCH `/api/support/tickets/{id}/` — actualizar estado/clasificación/asignación

Modelo / Datos
- Ticket: id, empresa_id, sucursal_id, created_by, assigned_to (user or team), category, priority, status, description, created_at, updated_at
- TicketActivity/Comment: id, ticket (FK), author, body, attachments, type (comment/status/change), created_at

Trazabilidad y clasificación
- Guardar actividad en `TicketActivity` para permitir auditoría y trazabilidad completa.

Pruebas sugeridas
- Unit: permisos (manager puede ver tickets de su equipo), serializadores
- E2E: flujo: empleado crea ticket → manager añade comentario → manager cambia estado → verificar timeline

---

## HU93 — Revisar feedback del equipo
- ID: HU93
- Actor: Supervisor / Manager
- Título: Revisar feedback del equipo
- Objetivo: Mejorar ambiente laboral

Descripción breve
- El manager puede lanzar encuestas internas y visualizar resultados agregados (gráficas). Las respuestas pueden ser anónimas. Se deben mostrar métricas por equipo/sucursal y tendencias.

Criterios de aceptación
- Given: Manager crea encuesta con preguntas (tipo Likert, texto corto)
  - When: Empleados responden (opción de anonimato)
  - Then: Manager ve dashboard con gráficos (promedios, distribución) y puede descargar resultados agregados (CSV) sin exponer respuestas individuales si son anónimas.

Privacidad
- Si encuesta marcada como anónima, no almacenar user->answer mapping; almacenar solo respuestas agregadas o respuestas sin user_id.

Propuesta mínima de API
- POST `/api/feedback/surveys/` — crear encuesta
- GET `/api/feedback/surveys/{id}/results/` — obtener resultados agregados
- POST `/api/feedback/surveys/{id}/responses/` — enviar respuesta (opcional user id)

Modelo sugerido
- Survey: id, empresa_id, title, questions (JSON), anonymous_flag, created_by, created_at
- SurveyResponse: id, survey (FK), answers (JSON), user_id nullable, created_at

UI
- Crear encuesta: formulario sencillo
- Dashboard: gráficos (bar, pie, trends). Mostrar opción `ver por sucursal` y `exportar CSV`.

Pruebas sugeridas
- Unit: cálculo de métricas (promedio, distribución)
- Integration: enviar varias respuestas y verificar gráficos y export

---

## HU94 — Enviar alertas inmediatas
- ID: HU94
- Actor: Supervisor / Manager
- Título: Enviar alertas inmediatas
- Objetivo: Atender emergencias

Descripción breve
- Permite al manager emitir alertas críticas que se muestran inmediatamente (push in-app y opcional push-to-device). Cada alerta tiene nivel (info/warning/critical). Las alertas críticas deben mostrar un marcador visual y opcional enviar notificación push y email.

Criterios de aceptación
- Given: Manager crea una alerta crítica con texto corto y (opcional) instrucciones
  - When: Alerta enviada
  - Then: Usuarios destino reciben notificación in-app con prioridad alta, banner/overlay (si están en la app), y registro en historial de alertas

- Given: Alerta enviada
  - When: Usuario la marca como `visto` o `acknowledged`
  - Then: Se guarda quién vio la alerta y cuándo (trazabilidad)

Propuesta mínima de API
- POST `/api/alerts/` — crear alerta (level, message, targets)
- GET `/api/alerts/` — listar alertas recientes
- POST `/api/alerts/{id}/acknowledge/` — marcar como visto

Notificaciones push
- Integración opcional con servicio push (FCM / APNs) o Web Push

Modelo sugerido
- Alert: id, empresa_id, level, message, author, targets, created_at
- AlertAcknowledgement: id, alert (FK), user (FK), seen_at

Pruebas sugeridas
- Unit: permisos, creación de alertas
- Integration: envío de alerta y verificación de ack

---

## Notas de integración y prioridades
- Prioridad de entrega recomendada: HU91 (comunicados) -> HU92 (soporte tickets) -> HU94 (alertas críticas) -> HU93 (encuestas/análisis), pero se puede adaptar según necesidad.
- Seguridad: todas las APIs deben validar que el actor tiene rol `manager` y pertenece a la empresa/sucursal objetivo.
- Storage: evitar exponer datos sensibles en encuestas anónimas.

---

Si quieres, puedo:
- 1) Crear los endpoints y serializers/esqueleto DRF para cualquiera de las historias (empezando por HU91). 
- 2) Crear los componentes React/TSX para el frontend (formulario + listado) y las pruebas básicas.

Archivo creado: `docs/manager_hu.md`
