# Patron de Diseno de Comportamiento: Observer en TalentTrack

Este documento explica como se ha implementado un ejemplo sencillo
del patron de diseno **Observer** dentro del proyecto backend de
TalentTrack, concretamente en el modulo de RRHH (`apps.hr`).

---

## 1. Recordatorio rapido: Que es el patron Observer?

El patron **Observer** responde a la pregunta:

> Un objeto cambia de estado y otros objetos necesitan enterarse
y reaccionar automaticamente, sin que el primero tenga referencias
fuertes a todos ellos.

En terminos generales:

- **Notificacion**: El Subject no sabe cuantos Observers hay ni que hacen;
  solo dispara el evento.

En Django, este patron se implementa de forma muy natural usando las
**seniales** (`signals`) del framework.


## 2. Contexto dentro del proyecto TalentTrack

En el dominio de RRHH (`apps.hr`) existe el modelo
`SolicitudAusencia` ([backend/apps/hr/models/ausencia.py](backend/apps/hr/models/ausencia.py)),
que representa las solicitudes de ausencia (vacaciones, permisos, etc.).

Fragmento relevante del modelo:

  - `PENDIENTE`
  - `APROBADO`
  - `RECHAZADO`
  - `CANCELADO`
  ([backend/apps/hr/views.py](backend/apps/hr/views.py)) que cambian el estado:
  - `aprobar` (pasa a `APROBADO`)
  - `rechazar` (pasa a `RECHAZADO`)

La necesidad de negocio es:

  ([backend/apps/core/models.py](backend/apps/core/models.py), modelo `LogAuditoria`)
  cuando una solicitud de ausencia pase a un estado final
  (`APROBADO` o `RECHAZADO`).

Queremos que la vista **no tenga que saber como** se registra la
auditoria. Solo debe cambiar el estado de la solicitud; el resto debe
ocurrir automaticamente.


## 3. Implementacion del Observer con signals de Django

### 3.1. Subject: `SolicitudAusencia`

  senial `post_save`.

### 3.2. Observer: `registrar_cambio_estado_solicitud`

El Observer se ha definido en el archivo
[backend/apps/hr/signals.py](backend/apps/hr/signals.py).

Puntos clave de la funcin `registrar_cambio_estado_solicitud`:

  por lo que se **suscribe** a la seal `post_save` del modelo
  `SolicitudAusencia`.
  y `**kwargs`.
  - Ignora la creacin inicial (`created is True`).
  - Si `update_fields` se pas y no contiene `"estado"`, no hace nada
    (evita registrar auditora en cambios irrelevantes).
  - Solo acta si el nuevo estado de `instance` es
    `APROBADO` o `RECHAZADO`.
  - En ese caso, crea una entrada en `LogAuditoria` con la informacin
    ms relevante: `empresa_id`, `entidad`, `entidad_id`, `estado_nuevo`,
    `empleado_id` y `tipo_ausencia_id`.

A nivel conceptual:

  el Subject cambia de estado a un valor relevante.

### 3.3. Registro de las signals en la app HR

Para que Django cargue las signals al iniciar el proyecto, se ha
modificado la configuracin de la app HR en
[backend/apps/hr/apps.py](backend/apps/hr/apps.py):

  `registrar_cambio_estado_solicitud` quede conectada a la seal
  `post_save` de `SolicitudAusencia`.


## 4. Flujo completo del Observer en una aprobacin/rechazo

El flujo que puedes explicar en la exposicin es el siguiente:

1. **Peticin HTTP desde el frontend**
   - Un usuario (por ejemplo, un Admin RRHH) en la interfaz
     llama al endpoint de aprobacin:
     - `POST /api/hr/solicitudes/{id}/aprobar/`
     - o `POST /api/hr/solicitudes/{id}/rechazar/`

2. **Vista DRF: `SolicitudAusenciaViewSet`**
   - Ubicacin: [backend/apps/hr/views.py](backend/apps/hr/views.py).
   - Mtodos relevantes:
     - `aprobar(self, request, pk=None)`
     - `rechazar(self, request, pk=None)`
   - Lgica simplificada:
     - Recuperan la instancia de `SolicitudAusencia` (`self.get_object()`).
     - Validan que el estado actual sea `PENDIENTE`.
     - Cambian el campo `estado` a `APROBADO` o `RECHAZADO`.
     - Llaman a `solicitud.save(update_fields=["estado"])`.

3. **Emisin del evento (signal `post_save`)**
   - Al ejecutar `save()`, Django emite la seal `post_save` para el
     modelo `SolicitudAusencia`.
   - Esta seal acta como el **evento** del patrn Observer.

4. **Ejecucin del Observer**
   - Como `registrar_cambio_estado_solicitud` est suscrito a
     `post_save` de `SolicitudAusencia`, Django llama automticamente
     a esta funcin.
   - La funcin revisa:
     - Que no sea una creacin inicial (`created is False`).
     - Que `"estado"` est en `update_fields` (opcional, para mayor
       precisin).
     - Que el nuevo estado sea `APROBADO` o `RECHAZADO`.
   - Si se cumplen las condiciones, se crea un registro en `LogAuditoria`.

5. **Registro en `LogAuditoria`**
   - Ubicacin: [backend/apps/core/models.py](backend/apps/core/models.py).
   - Se guarda un registro con informacin como:
     - `empresa_id`: la empresa de la solicitud.
     - `accion`: por ejemplo, `"cambio_estado_solicitud_ausencia"`.
     - `entidad`: `"SolicitudAusencia"`.
     - `entidad_id`: el identificador de la solicitud.
     - `detalles`: JSON con `estado_nuevo`, `empleado_id`, etc.

6. **Desacoplamiento logrado**
   - La vista **no tiene que crear explctamente el `LogAuditoria`**.
   - Si en el futuro quieres adir otro Observer (por ejemplo, enviar un
     email al empleado), puedes adir otra funcin `@receiver` en
     `signals.py` sin tocar la vista.


## 5. Cómo explicarlo rpidamente en la exposicin

Ideas de frases clave para exponer:

  `SolicitudAusencia` es el sujeto y nuestra funcin en `signals.py`
  es el observador.7
  modelo emite la seal `post_save` y nuestro Observer reacciona
  registrando automticamente un registro en `LogAuditoria`.7
  lgica de auditora. Eso nos da **bajo acoplamiento** y hace el cdigo
  ms fcil de mantener y extender.7

Con este ejemplo, el proyecto TalentTrack **implementa explctamente un
patrn de diseo de comportamiento (Observer)** que puedes mostrar y
explicar con claridad en tu presentacin.