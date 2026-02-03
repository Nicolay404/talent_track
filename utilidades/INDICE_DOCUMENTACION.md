# 📚 Documentación del Proyecto TalentTrack

Bienvenido a la documentación del proyecto. Esta guía te ayudará a navegar por toda la información disponible.

---

## 🗂️ Índice de Documentos

### 📖 Documentación Principal

| Documento | Descripción | Para Quién |
|-----------|-------------|------------|
| [README.md](README.md) | Documentación principal del proyecto | Todos |
| [BACKEND_COMPLETADO.md](BACKEND_COMPLETADO.md) | Estado del backend y funcionalidades | Desarrolladores Backend |
| [TalentTrack_Contexto_Proyecto.txt](TalentTrack_Contexto_Proyecto.txt) | Contexto y requisitos del proyecto | Product Managers, Nuevos Devs |
| [patron.md](patron.md) | Patrones de diseño utilizados | Arquitectos, Senior Devs |

### 🎓 Guías de Buenas Prácticas (NUEVO)

| Documento | Descripción | Para Quién |
|-----------|-------------|------------|
| [GUIA_BUENAS_PRACTICAS.md](GUIA_BUENAS_PRACTICAS.md) | **EMPIEZA AQUÍ** - Guía fundamental para juniors | Juniors, Nuevos en el equipo |
| [MEJORAS_APLICADAS.md](MEJORAS_APLICADAS.md) | Detalle de mejoras de arquitectura | Todos los desarrolladores |
| [backend/EJEMPLO_REFACTORING.py](backend/EJEMPLO_REFACTORING.py) | Ejemplos prácticos de refactoring (Backend) | Backend Developers |
| [frontend/EJEMPLO_USO_UTILS.tsx](frontend/EJEMPLO_USO_UTILS.tsx) | Ejemplos prácticos de utils (Frontend) | Frontend Developers |

---

## 🎯 Rutas de Aprendizaje

### Si eres Nuevo en el Proyecto

1. Lee [README.md](README.md) - Instalación y estructura
2. Lee [TalentTrack_Contexto_Proyecto.txt](TalentTrack_Contexto_Proyecto.txt) - Entiende el negocio
3. Lee [GUIA_BUENAS_PRACTICAS.md](GUIA_BUENAS_PRACTICAS.md) - Aprende los principios
4. Explora [MEJORAS_APLICADAS.md](MEJORAS_APLICADAS.md) - Ve cómo están implementadas

### Si eres Programador Junior

1. **EMPIEZA AQUÍ:** [GUIA_BUENAS_PRACTICAS.md](GUIA_BUENAS_PRACTICAS.md)
2. Lee ejemplos prácticos:
   - Backend: [EJEMPLO_REFACTORING.py](backend/EJEMPLO_REFACTORING.py)
   - Frontend: [EJEMPLO_USO_UTILS.tsx](frontend/EJEMPLO_USO_UTILS.tsx)
3. Practica aplicando los conceptos

### Si eres Backend Developer

1. [MEJORAS_APLICADAS.md](MEJORAS_APLICADAS.md) - Arquitectura del backend
2. [backend/EJEMPLO_REFACTORING.py](backend/EJEMPLO_REFACTORING.py) - Ejemplos de código
3. Explora el código en:
   - `apps/core/mixins.py` - Mixins reutilizables
   - `apps/core/utils/` - Helpers y validadores
   - `apps/core/constants.py` - Constantes del sistema

### Si eres Frontend Developer

1. [MEJORAS_APLICADAS.md](MEJORAS_APLICADAS.md) - Arquitectura del frontend
2. [frontend/EJEMPLO_USO_UTILS.tsx](frontend/EJEMPLO_USO_UTILS.tsx) - Ejemplos de código
3. Explora el código en:
   - `src/utils/` - Formatters, validators, helpers
   - `src/constants/` - Constantes y configuración

---

## 🔧 Estructura de Archivos Importantes

### Backend
```
backend/
├── apps/
│   ├── core/
│   │   ├── utils/           ← ⭐ Helpers reutilizables
│   │   │   ├── helpers.py
│   │   │   ├── validators.py
│   │   │   └── decorators.py
│   │   ├── mixins.py        ← ⭐ Mixins para ViewSets
│   │   ├── constants.py     ← ⭐ Constantes centralizadas
│   │   └── models.py
│   ├── users/
│   ├── companies/
│   ├── hr/
│   └── rrhh/
└── talenttrack_api/
    └── settings.py
```

### Frontend
```
frontend/
├── src/
│   ├── utils/               ← ⭐ Utils reutilizables
│   │   ├── formatters.ts
│   │   ├── validators.ts
│   │   ├── helpers.ts
│   │   └── index.ts
│   ├── constants/           ← ⭐ Constantes
│   │   ├── app.ts
│   │   └── roles.ts
│   ├── services/
│   ├── components/
│   └── pages/
```

---

## 📋 Quick Reference

### Imports Comunes Backend

```python
# Utils
from apps.core.utils.helpers import calcular_dias_habiles, obtener_ip_cliente
from apps.core.utils.validators import validar_rango_fechas
from apps.core.utils.decorators import log_execution_time

# Mixins
from apps.core.mixins import (
    EmpresaScopedMixin,
    LogAuditoriaMixin,
    OptimizedQueryMixin,
    SoftDeleteMixin
)

# Constants
from apps.core.constants import (
    Roles,
    EstadosSolicitud,
    ConfiguracionNegocio,
    Mensajes
)
```

### Imports Comunes Frontend

```typescript
// Utils
import { 
  formatearFecha, 
  formatearMoneda, 
  validarEmail,
  debounce,
  agruparPor 
} from '@/utils';

// Constants
import { 
  ESTADOS_SOLICITUD, 
  MENSAJES, 
  VALIDACIONES,
  UI_CONFIG 
} from '@/constants/app';
```

---

## 🆘 ¿Necesitas Ayuda?

### Tengo una pregunta sobre...

| Tema | Dónde Buscar |
|------|--------------|
| Instalación del proyecto | [README.md](README.md) |
| Buenas prácticas básicas | [GUIA_BUENAS_PRACTICAS.md](GUIA_BUENAS_PRACTICAS.md) |
| Cómo usar mixins | [MEJORAS_APLICADAS.md](MEJORAS_APLICADAS.md) + [EJEMPLO_REFACTORING.py](backend/EJEMPLO_REFACTORING.py) |
| Cómo usar utils (frontend) | [EJEMPLO_USO_UTILS.tsx](frontend/EJEMPLO_USO_UTILS.tsx) |
| Funcionalidades del sistema | [TalentTrack_Contexto_Proyecto.txt](TalentTrack_Contexto_Proyecto.txt) |
| Estado del backend | [BACKEND_COMPLETADO.md](BACKEND_COMPLETADO.md) |

---

## 🎯 Conceptos Clave a Dominar

Para trabajar efectivamente en este proyecto, deberías entender:

### Nivel Básico
- ✅ DRY (Don't Repeat Yourself)
- ✅ Separation of Concerns
- ✅ Uso de constantes
- ✅ Funciones reutilizables

### Nivel Intermedio
- ✅ Mixins y herencia
- ✅ Decoradores
- ✅ Validaciones centralizadas
- ✅ Organización modular

### Nivel Avanzado
- ⬜ Patrones de diseño (ver [patron.md](patron.md))
- ⬜ Optimización de queries
- ⬜ Testing automatizado
- ⬜ Performance tuning

---

## 📊 Estado del Proyecto

### ✅ Completado
- Estructura modular del backend
- Sistema de utils y helpers
- Mixins reutilizables
- Constantes centralizadas
- Utils del frontend
- Documentación completa

### 🚧 En Progreso
- Tests unitarios
- Tests de integración
- Documentación API (Swagger)

### 📋 Por Hacer
- CI/CD Pipeline
- Deployment scripts
- Monitoreo y alertas

---

## 🤝 Contribuir al Proyecto

### Antes de hacer un commit:

1. **Revisa el código:**
   - ¿Seguiste las buenas prácticas?
   - ¿Evitaste código duplicado?
   - ¿Usaste constantes apropiadamente?

2. **Consulta la guía:**
   - [GUIA_BUENAS_PRACTICAS.md](GUIA_BUENAS_PRACTICAS.md)

3. **Asegúrate de:**
   - Código formateado correctamente
   - Sin console.log o prints de debug
   - Comentarios donde sean necesarios

---

## 📞 Contacto

Si tienes dudas que no están cubiertas en la documentación:

1. Revisa los archivos de ejemplo primero
2. Busca en el código existente ejemplos similares
3. Pregunta a tu líder técnico

---

**Última actualización:** Enero 2026

**Versión del proyecto:** 2.0

**Mantenedores de la documentación:** Equipo de Desarrollo TalentTrack
