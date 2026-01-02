# 🎓 Guía de Buenas Prácticas - TalentTrack

## Para: Programador Junior

Esta guía te explica las mejoras aplicadas al proyecto y cómo seguir buenas prácticas básicas.

---

## 📚 ¿Qué son las "Buenas Prácticas"?

Son formas de escribir código que:
- ✅ Es fácil de entender
- ✅ Es fácil de mantener
- ✅ Se puede reutilizar
- ✅ Tiene menos bugs
- ✅ Es más rápido de modificar

**Piensa en ello como "recetas de cocina"**: en lugar de inventar cada vez, sigues patrones probados.

---

## 🎯 Principios Básicos que Debes Conocer

### 1. **DRY - Don't Repeat Yourself** (No Te Repitas)

**❌ Mal:**
```python
# En vista1.py
def calcular_dias(fecha_inicio, fecha_fin):
    return (fecha_fin - fecha_inicio).days

# En vista2.py
def calcular_dias(fecha_inicio, fecha_fin):
    return (fecha_fin - fecha_inicio).days

# En vista3.py
def calcular_dias(fecha_inicio, fecha_fin):
    return (fecha_fin - fecha_inicio).days
```

**✅ Bien:**
```python
# En utils/helpers.py (una sola vez)
def calcular_dias(fecha_inicio, fecha_fin):
    return (fecha_fin - fecha_fin).days

# Usala en cualquier lugar
from utils.helpers import calcular_dias
```

**Por qué es mejor:**
- Si hay un bug, lo arreglas en un solo lugar
- Si cambias la lógica, cambias en un solo lugar
- El código es más corto

---

### 2. **Separation of Concerns** (Separación de Responsabilidades)

Cada archivo/función debe tener UN propósito claro.

**❌ Mal:**
```python
# views.py - todo mezclado
def crear_empleado(request):
    # Validación
    if not email_valido(request.data['email']):
        return error
    
    # Cálculo
    dias = calcular_dias_habiles(fecha_inicio, fecha_fin)
    
    # Guardado
    empleado = Empleado.objects.create(...)
    
    # Envío de email
    send_mail(...)
    
    # Logging
    log.info(...)
```

**✅ Bien:**
```python
# validators.py
def validar_email(email):
    ...

# helpers.py
def calcular_dias_habiles(inicio, fin):
    ...

# email_service.py
def enviar_bienvenida(empleado):
    ...

# views.py - solo orquesta
def crear_empleado(request):
    validar_email(request.data['email'])
    empleado = Empleado.objects.create(...)
    enviar_bienvenida(empleado)
```

**Por qué es mejor:**
- Cada archivo tiene un propósito claro
- Es más fácil encontrar código
- Es más fácil testear

---

### 3. **Constants over Magic Numbers** (Constantes en lugar de Números Mágicos)

**❌ Mal:**
```python
if retraso > 15:  # ¿Por qué 15? ¿Qué significa?
    marcar_tarde()

if dias_vacaciones > 20:  # ¿Por qué 20?
    rechazar()
```

**✅ Bien:**
```python
from constants import MINUTOS_TOLERANCIA, DIAS_VACACIONES_MAXIMOS

if retraso > MINUTOS_TOLERANCIA:
    marcar_tarde()

if dias_vacaciones > DIAS_VACACIONES_MAXIMOS:
    rechazar()
```

**Por qué es mejor:**
- El código se explica solo
- Si cambias el valor, cambias en un solo lugar
- Otro desarrollador entiende el código

---

### 4. **Single Responsibility Principle** (Principio de Responsabilidad Única)

Una función debe hacer UNA cosa.

**❌ Mal:**
```python
def procesar_empleado(empleado):
    # Calcula salario
    salario = empleado.horas * empleado.tarifa
    
    # Genera reporte
    pdf = generar_pdf(empleado)
    
    # Envía email
    send_mail(empleado.email, pdf)
    
    # Guarda en DB
    empleado.save()
```

**✅ Bien:**
```python
def calcular_salario(empleado):
    return empleado.horas * empleado.tarifa

def generar_reporte_pdf(empleado):
    ...

def enviar_reporte_email(empleado, pdf):
    ...

def guardar_empleado(empleado):
    empleado.save()

# Orquestación
def procesar_empleado(empleado):
    salario = calcular_salario(empleado)
    pdf = generar_reporte_pdf(empleado)
    enviar_reporte_email(empleado, pdf)
    guardar_empleado(empleado)
```

**Por qué es mejor:**
- Cada función es fácil de testear
- Puedes reutilizar funciones individuales
- Si falla algo, sabes exactamente dónde

---

## 🛠️ Lo Que Hemos Aplicado en TalentTrack

### Backend

#### 1. **Utils** (`apps/core/utils/`)

Funciones reutilizables para toda la app:

```
utils/
├── helpers.py      → Funciones de ayuda general
├── validators.py   → Validaciones comunes
└── decorators.py   → Decoradores útiles
```

**Cuándo usar:**
- Cuando necesitas la misma función en varios lugares
- Operaciones comunes: formatear, calcular, validar

**Ejemplo:**
```python
from apps.core.utils.helpers import calcular_dias_habiles

dias = calcular_dias_habiles(fecha_inicio, fecha_fin)
```

---

#### 2. **Mixins** (`apps/core/mixins.py`)

Clases que añaden funcionalidad a tus ViewSets:

**Mixins disponibles:**
- `EmpresaScopedMixin` → Filtra por empresa automáticamente
- `LogAuditoriaMixin` → Auditoría automática
- `OptimizedQueryMixin` → Queries optimizados
- `SoftDeleteMixin` → Borrado lógico

**Cuándo usar:**
- Cuando varios ViewSets necesitan la misma funcionalidad
- Para evitar repetir get_queryset(), perform_create(), etc.

**Ejemplo:**
```python
from apps.core.mixins import EmpresaScopedMixin, LogAuditoriaMixin

class EmpleadoViewSet(EmpresaScopedMixin, LogAuditoriaMixin, viewsets.ModelViewSet):
    # ¡Listo! Ya tienes filtrado por empresa y auditoría automática
    queryset = Empleado.objects.all()
    serializer_class = EmpleadoSerializer
```

---

#### 3. **Constants** (`apps/core/constants.py`)

Todos los valores constantes en un solo lugar:

**Cuándo usar:**
- Roles del sistema
- Estados (PENDIENTE, APROBADO, etc.)
- Configuración de negocio (días de vacaciones, tolerancias)
- Mensajes del sistema

**Ejemplo:**
```python
from apps.core.constants import Roles, EstadosSolicitud

if user.rol == Roles.ADMIN_RRHH:
    ...

if solicitud.estado == EstadosSolicitud.PENDIENTE:
    ...
```

---

### Frontend

#### 1. **Utils** (`src/utils/`)

```
utils/
├── formatters.ts   → Formateo de datos (fechas, moneda, etc.)
├── validators.ts   → Validaciones de formularios
└── helpers.ts      → Utilidades generales
```

**Ejemplo:**
```typescript
import { formatearFecha, validarEmail } from '@/utils';

// Formatear
const fecha = formatearFecha(new Date());  // "01/01/2026"

// Validar
const esValido = validarEmail('usuario@ejemplo.com');  // true o mensaje error
```

---

#### 2. **Constants** (`src/constants/app.ts`)

Estados, configuración y mensajes:

```typescript
import { ESTADOS_SOLICITUD, MENSAJES } from '@/constants/app';

if (solicitud.estado === ESTADOS_SOLICITUD.PENDIENTE) {
    toast.success(MENSAJES.GUARDADO_EXITOSO);
}
```

---

## 📖 Cómo Trabajar con el Código Mejorado

### Flujo de Trabajo Recomendado:

1. **¿Necesitas hacer algo común?** (formatear, validar, calcular)
   - Busca primero en `utils/` si ya existe
   - Si no existe, créalo en `utils/`

2. **¿Vas a crear un nuevo ViewSet?**
   - Piensa qué mixins necesitas
   - Hereda de los mixins apropiados

3. **¿Necesitas un valor constante?**
   - Agrégalo a `constants.py` o `constants/app.ts`
   - NO lo pongas directo en el código

4. **¿Tu función tiene más de 20 líneas?**
   - Probablemente hace varias cosas
   - Divídela en funciones más pequeñas

---

## ✅ Checklist Antes de Hacer Commit

- [ ] ¿Evité repetir código? (DRY)
- [ ] ¿Usé constantes en lugar de valores directo?
- [ ] ¿Cada función tiene un solo propósito?
- [ ] ¿Los nombres son claros y descriptivos?
- [ ] ¿Agregué comentarios donde es necesario?
- [ ] ¿Puedo explicar el código a un compañero fácilmente?

---

## 🚀 Próximos Pasos en tu Aprendizaje

1. **Lee código de otros** 
   - GitHub de proyectos populares
   - Observa cómo organizan el código

2. **Refactoriza código antiguo**
   - Busca código repetido
   - Mejóralo usando lo aprendido

3. **Aprende patrones de diseño**
   - Singleton, Factory, Observer
   - Son "recetas" para problemas comunes

4. **Escribe tests**
   - Los tests te fuerzan a escribir mejor código
   - Código testeable = código modular

5. **Pide code reviews**
   - Otros ven cosas que tú no ves
   - Aprende de desarrolladores más experimentados

---

## 📚 Recursos Recomendados

### Libros (en orden de prioridad):
1. **"Clean Code"** - Robert C. Martin
   - El libro fundamental sobre código limpio
   
2. **"The Pragmatic Programmer"** - Hunt & Thomas
   - Prácticas y filosofía de desarrollo

3. **"Refactoring"** - Martin Fowler
   - Cómo mejorar código existente

### Cursos Online:
- **Clean Code** (Udemy/Platzi)
- **SOLID Principles** (YouTube)
- **Design Patterns** (Refactoring Guru)

### Sitios Web:
- https://refactoring.guru/ (Patrones de diseño explicados visualmente)
- https://clean-code-developer.com/ (Guía de código limpio)

---

## 💬 Pregunta Siempre

**No hay preguntas tontas**. Si algo no tiene sentido, pregunta. El mejor código es el que otros entienden.

---

## 🎉 ¡Felicitaciones!

Has dado un gran paso mejorando la calidad de tu código. Estas prácticas te acompañarán toda tu carrera como programador.

**Recuerda:** El código se escribe una vez, pero se lee cientos de veces. Escribe pensando en el desarrollador que lo leerá mañana (que probablemente serás tú mismo).

---

**¿Tienes dudas?** Revisa:
- [MEJORAS_APLICADAS.md](MEJORAS_APLICADAS.md) - Explicación detallada
- [EJEMPLO_REFACTORING.py](backend/EJEMPLO_REFACTORING.py) - Ejemplos backend
- [EJEMPLO_USO_UTILS.tsx](frontend/EJEMPLO_USO_UTILS.tsx) - Ejemplos frontend
