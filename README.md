# TalentTrack v2.0

Sistema de gestión de talento humano con backend Django y frontend React.

## 📁 Estructura del Proyecto

```
talent_track/
├── backend/           # API REST (Django 6, DRF, JWT, PostgreSQL)
│   ├── apps/          # Aplicaciones Django (users, core, rrhh, companies)
│   ├── locale/        # Traducciones i18n
│   ├── logs/          # Logs del sistema
│   ├── media/         # Archivos subidos (avatars, documentos)
│   └── talenttrack_api/  # Configuración Django
└── frontend/          # SPA (React, TypeScript, Vite, Tailwind)
    ├── src/
    │   ├── components/   # Componentes reutilizables
    │   ├── pages/        # Páginas por rol
    │   ├── services/     # Servicios API
    │   ├── locales/      # Traducciones ES/EN
    │   └── context/      # Contextos React
    └── public/
```

---

## 🚀 Instalación Rápida

### Backend (Django)

```bash
cd backend

# Crear y activar entorno virtual
python -m venv venv
venv\Scripts\Activate.ps1      # Windows PowerShell
# source venv/bin/activate     # Linux/Mac

# Instalar dependencias
pip install -r requirements.txt

# Configurar variables de entorno (crear archivo .env)
# Ver sección "Variables de Entorno" más abajo

# Ejecutar migraciones e iniciar
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

### Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

La app se levanta en `http://localhost:5173`

---

## 🔐 Credenciales de Prueba

Ejecutar `python init_data.py` en el backend para crear usuarios de prueba:

| Rol | Email | Contraseña |
|-----|-------|------------|
| **Super Admin** | admin@talenttrack.com | admin123 |
| **HR Admin** | rrhh@empresa.com | rrhh123 |
| **Manager** | manager@empresa.com | manager123 |
| **Empleado** | empleado@empresa.com | empleado123 |
| **Auditor** | auditor@talenttrack.com | auditor123 |

> ⚠️ Estas credenciales son solo para desarrollo. Usar contraseñas seguras en producción.

---

## 🎯 Funcionalidades por Rol

### Super Admin
- Dashboard con estadísticas globales
- Gestión de empresas (CRUD)
- Roles y permisos
- Catálogos del sistema (tipos de ausencia, calendarios, festivos)
- Alertas críticas y notificaciones masivas
- Sesiones activas y desconexión forzada
- KPIs globales
- Plantillas de email
- Textos legales
- Configuración del sistema

### HR Admin (RRHH)
- Gestión de empleados
- Control de asistencia
- Solicitudes de permisos/vacaciones
- Onboarding
- Organigrama
- **Documentos institucionales** (políticas, procedimientos, manuales)
- **Cumplimiento documental** (reportes por unidad organizacional)
- Reportes

### Manager
- Gestión de equipo
- Tareas
- Aprobaciones
- Desempeño del equipo

### Empleado
- Mi asistencia
- Mis solicitudes
- Mis tareas
- Mi desempeño

### Auditor
- Logs de auditoría completos
- Estadísticas de seguridad (intentos de login, IPs sospechosas)
- Sesiones activas
- Reportes del sistema

---

## 🔌 API Endpoints Principales

### Autenticación
```
POST /api/auth/login/          # Login (email, password)
POST /api/auth/refresh/        # Refresh token
GET  /api/users/users/me/      # Usuario actual
```

### Documentos Institucionales
```
GET    /api/rrhh/documentos-institucionales/              # Listar documentos
POST   /api/rrhh/documentos-institucionales/              # Crear documento
GET    /api/rrhh/documentos-institucionales/{id}/         # Detalle
PATCH  /api/rrhh/documentos-institucionales/{id}/         # Actualizar
DELETE /api/rrhh/documentos-institucionales/{id}/         # Eliminar
GET    /api/rrhh/documentos-institucionales/{id}/versiones/   # Historial versiones
POST   /api/rrhh/documentos-institucionales/{id}/nueva_version/  # Nueva versión
POST   /api/rrhh/documentos-institucionales/{id}/aprobar/        # Aprobar documento
POST   /api/rrhh/documentos-institucionales/{id}/asignar_departamentos/  # Asignar a unidades
GET    /api/rrhh/documentos-institucionales/{id}/departamentos_asignados/  # Ver asignaciones
GET    /api/rrhh/documentos-institucionales/{id}/aceptaciones/   # Ver aceptaciones
GET    /api/rrhh/documentos-institucionales/tipos/        # Tipos de documento
GET    /api/rrhh/documentos-institucionales/estados/      # Estados posibles
GET    /api/rrhh/documentos-institucionales/resumen/      # Resumen estadístico
```

### Aceptaciones de Documentos
```
GET    /api/rrhh/aceptaciones-documento/                  # Listar
POST   /api/rrhh/aceptaciones-documento/{id}/aceptar/     # Aceptar documento
GET    /api/rrhh/aceptaciones-documento/mis_pendientes/   # Mis pendientes
```

### Cumplimiento Documental
```
GET    /api/rrhh/cumplimiento-documental/                 # Listar reportes
POST   /api/rrhh/cumplimiento-documental/generar/         # Generar reporte
GET    /api/rrhh/cumplimiento-documental/resumen_empresa/ # Resumen empresa
```

### Documentación Interactiva
```
GET /api/docs/                 # Swagger UI
GET /api/redoc/                # ReDoc
GET /api/schema/               # OpenAPI Schema
```

El header `X-Active-Role` se usa para indicar el rol activo del usuario.

---

## 🌐 Internacionalización

El sistema soporta **Español** e **Inglés**:

- **Frontend**: Selector de idioma en header (banderas 🇪🇸 🇺🇸) y en login
- **Backend**: Configurado con Django i18n y LocaleMiddleware

El idioma seleccionado se guarda en localStorage y persiste entre sesiones.

---

## 🎨 Características Técnicas

### Backend
- Django 6 + Django REST Framework
- JWT Authentication (SimpleJWT)
- PostgreSQL (configurable)
- Rate limiting y throttling
- Logging profesional
- Servicio de emails real
- Tests unitarios y de integración
- Paginación global (20 items/página)
- Queries optimizadas (select_related, prefetch_related)

### Frontend
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS
- React Router v6
- Axios con interceptors (refresh automático de tokens)
- React Hook Form
- i18next para traducciones
- Recharts para gráficos
- Lucide React para iconos
- Modo oscuro
- Diseño responsive (mobile-first)

---

## 📋 Variables de Entorno

### Backend (.env)
```env
# General
DEBUG=True
DJANGO_SECRET_KEY=tu-clave-secreta-cambiar-en-produccion
ALLOWED_HOSTS=localhost,127.0.0.1

# Base de datos PostgreSQL
DB_ENGINE=postgres
POSTGRES_DB=talenttrack
POSTGRES_USER=usuario
POSTGRES_PASSWORD=password
POSTGRES_HOST=localhost
POSTGRES_PORT=5432

# Email (opcional, para notificaciones)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=tu-email@gmail.com
EMAIL_HOST_PASSWORD=tu-app-password
DEFAULT_FROM_EMAIL=TalentTrack <noreply@talenttrack.com>

# CORS (producción)
CORS_ALLOWED_ORIGINS=https://tudominio.com
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:8000
```

---

## 🧪 Tests

```bash
cd backend
python manage.py test
```

Los tests incluyen:
- Tests de modelos (User, Role, etc.)
- Tests de API (endpoints, autenticación)
- Tests de permisos (por rol)

---

## 📱 Diseño Responsive

El sistema está optimizado para:
- **Mobile**: 320px - 639px
- **Tablet**: 640px - 1023px
- **Desktop**: 1024px+

Componentes responsive incluidos:
- Sidebar con logo adaptativo
- Header con búsqueda colapsable
- Tablas que se convierten en cards en mobile
- Grids adaptativos

---

## 📝 Notas de Desarrollo

| Servicio | Puerto | URL |
|----------|--------|-----|
| Backend | 8000 | http://localhost:8000 |
| Frontend | 5173 | http://localhost:5173 |
| API Docs | 8000 | http://localhost:8000/api/docs/ |

- El CORS está configurado para desarrollo local
- Los archivos media se guardan en `backend/media/`
- Los logs se guardan en `backend/logs/`
- El venv del backend está en `backend/venv/` (no subir a Git)

---

## 🔒 Seguridad Implementada

- Secret key en variable de entorno
- DEBUG controlado por entorno
- CORS restringido en producción
- Rate limiting (prevención de ataques)
- Validación de contraseñas
- Refresh token automático
- Headers de seguridad HTTPS

---

*TalentTrack © 2025*
