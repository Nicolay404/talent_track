# TalentTrack v2.0

Sistema de gestión de talento humano con backend Django y frontend React.

**✨ Proyecto refactorizado con buenas prácticas**: Código modular, DRY, constantes centralizadas, utils reutilizables y mixins para ViewSets.

👉 Ver [MEJORAS_APLICADAS.md](MEJORAS_APLICADAS.md) para conocer las mejoras de arquitectura

## 📁 Estructura del Proyecto

```
talent_track/
├── backend/           # API REST (Django 6, DRF, JWT, PostgreSQL)
│   ├── apps/          # Aplicaciones Django
│   │   ├── core/
│   │   │   ├── utils/       # 🆕 Helpers y validadores reutilizables
│   │   │   ├── mixins.py    # 🆕 Mixins para ViewSets (DRY)
│   │   │   └── constants.py # 🆕 Constantes centralizadas
│   │   ├── users/
│   │   ├── rrhh/
│   │   ├── hr/
│   │   └── companies/
│   ├── locale/        # Traducciones i18n
│   ├── logs/          # Logs del sistema
│   ├── media/         # Archivos subidos (avatars, documentos)
│   └── talenttrack_api/  # Configuración Django
└── frontend/          # SPA (React, TypeScript, Vite, Tailwind)
    ├── src/
    │   ├── components/   # Componentes reutilizables
    │   ├── pages/        # Páginas por rol
    │   ├── services/     # Servicios API
    │   ├── utils/        # 🆕 Helpers, formatters y validators
    │   ├── constants/    # 🆕 Constantes y configuración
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
- **PostgreSQL** (base de datos principal)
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

# Base de datos PostgreSQL (único motor soportado)
POSTGRES_DB=talenttrack
POSTGRES_USER=postgres
POSTGRES_PASSWORD=tu_password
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

| Servicio | Puerto | URL Local | URL Red |
|----------|--------|-----------|---------|
| Backend | 8000 | http://localhost:8000 | http://192.168.110.200:8000 |
| Frontend | 5173/5174 | http://localhost:5173 | http://192.168.110.200:5174 |
| API Docs | 8000 | http://localhost:8000/api/docs/ | http://192.168.110.200:8000/api/docs/ |

- El CORS está configurado para desarrollo local
- Los archivos media se guardan en `backend/media/`
- Los logs se guardan en `backend/logs/`
- El venv del backend está en `backend/venv/` (no subir a Git)

---

## 🚀 Guía de Inicio Rápido para Infraestructura Cliente-Servidor

### Inicio Automático (Windows)

**Opción 1: Abrir 2 terminales PowerShell**

**Terminal 1 - Backend:**
```powershell
cd c:\talent_track\backend
python manage.py runserver 0.0.0.0:8000
```

**Terminal 2 - Frontend:**
```powershell
cd c:\talent_track\frontend
npm run dev
```

### Acceso Desde Diferentes Dispositivos

#### 📱 Desde tu teléfono (en la misma red WiFi)
1. Conecta tu teléfono a la **MISMA red WiFi** que tu computadora
2. Abre el navegador y accede a: **`http://192.168.110.200:5174/`**
3. Ingresa tus credenciales (admin@talenttrack.com / admin123)

#### 💻 Desde otra computadora (en la misma red)
1. Conecta la otra computadora a la **MISMA red WiFi/LAN**
2. Abre el navegador y accede a: **`http://192.168.110.200:5174/`**
3. Ingresa tus credenciales

#### 🖥️ Desde tu computadora (solo desarrollo local)
- Frontend: **`http://localhost:5173/`** o **`http://localhost:5174/`**
- Backend: **`http://localhost:8000/`**

> **⚠️ Importante:** La IP `192.168.110.200` es la de tu computadora. Si cambia, debes actualizar:
> - El archivo `frontend/.env` → `VITE_API_URL=http://TU_NUEVA_IP:8000`
> - La URL en el navegador del teléfono

### Verificar tu IP

Para obtener tu IP local en Windows:
```powershell
ipconfig
# Busca "Dirección IPv4" en tu adaptador de red WiFi
```

---

## 🔄 Cambios Realizados para Infraestructura Cliente-Servidor

### 1. **Backend - Escuchar en todas las interfaces de red**

**Antes:**
```bash
python manage.py runserver
# Solo escuchaba en http://127.0.0.1:8000/ (localhost)
# No era accesible desde otros dispositivos
```

**Ahora:**
```bash
python manage.py runserver 0.0.0.0:8000
# Escucha en TODAS las interfaces de red
# Accesible como: http://192.168.110.200:8000/ desde otros dispositivos
```

**Por qué funciona:**
- `0.0.0.0` es un alias especial que significa "todas las direcciones IP disponibles"
- Permite que otros dispositivos en la red accedan al backend usando la IP de tu computadora

### 2. **Frontend - Configuración de URL del Backend**

**Creamos archivo `.env` en `frontend/`:**
```env
VITE_API_URL=http://192.168.110.200:8000
```

**Antes:** (sin este archivo)
- El frontend usaba `http://localhost:8000`
- Desde el teléfono, "localhost" era el teléfono mismo ❌

**Ahora:** 
- El frontend usa la IP de tu computadora `192.168.110.200`
- Desde el teléfono, accede correctamente al backend de tu compu ✅

**Cómo se usa en el código:**
```typescript
// En frontend/src/services/apiClient.ts (o similar)
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
// Ahora usa http://192.168.110.200:8000 desde cualquier dispositivo
```

### 3. **CORS - Configuración de seguridad**

**En backend/talenttrack_api/settings.py:**
```python
ALLOWED_HOSTS = os.environ.get('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')
if DEBUG:
    ALLOWED_HOSTS += ['*']  # Permite cualquier host en desarrollo
```

Esto permite que:
- Tu teléfono (`192.168.110.200`)
- Otra computadora
- Cualquier IP en tu red local

...pueda conectarse al backend sin errores CORS.

### 4. **Arquitectura Cliente-Servidor Resultante**

```
┌─────────────────────────────────────────────────────────┐
│           Red WiFi Local (192.168.110.x)               │
│                                                         │
│  ┌──────────────────┐           ┌──────────────────┐  │
│  │   Tu Computadora │           │   Tu Teléfono    │  │
│  │ (192.168.110.200)│           │ (192.168.110.50) │  │
│  │                  │           │                  │  │
│  │ ┌──────────────┐ │           │ ┌──────────────┐ │  │
│  │ │  Frontend    │ │           │ │  Navegador   │ │  │
│  │ │  (5174)      │ │           │ │ (accede a)   │ │  │
│  │ └──────────────┘ │           │ └──────────────┘ │  │
│  │        │         │           │        │         │  │
│  │ ┌──────────────┐ │           │        │         │  │
│  │ │  Backend     │ │◄──────────┼────────┘         │  │
│  │ │  (8000)      │ │ HTTP      │                  │  │
│  │ └──────────────┘ │ Requests  │                  │  │
│  │        │         │           │                  │  │
│  │ ┌──────────────┐ │           │                  │  │
│  │ │  Base de     │ │           │                  │  │
│  │ │  Datos       │ │           │                  │  │
│  │ └──────────────┘ │           │                  │  │
│  └──────────────────┘           └──────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Resumen de Cambios

| Componente | Antes | Después | Razón |
|-----------|-------|---------|-------|
| Backend bind | `localhost:8000` | `0.0.0.0:8000` | Escuchar en todas las interfaces |
| Frontend config | No existía `.env` | `.env` con IP local | Apuntar al backend correcto |
| CORS | No configurado | `ALLOWED_HOSTS += ['*']` | Permitir acceso desde cualquier IP |
| Acceso remoto | ❌ No funcionaba | ✅ Funciona | Infraestructura cliente-servidor |

---

## 🔧 Troubleshooting

### "No puedo conectar desde el teléfono"

1. ✅ Verifica que estén en **la MISMA red WiFi**
2. ✅ Verifica tu IP con `ipconfig` y actualiza:
   - `frontend/.env` → `VITE_API_URL=http://TU_IP:8000`
3. ✅ Reinicia el frontend: `npm run dev`
4. ✅ Intenta acceder a `http://TU_IP:5174/`

### "El backend no responde"

1. ✅ Verifica que esté corriendo: `python manage.py runserver 0.0.0.0:8000`
2. ✅ Revisa la consola del terminal para errores
3. ✅ Intenta acceder a `http://192.168.110.200:8000/api/docs/` desde tu compu

### "Error 'Invalid credentials' en el teléfono"

Probablemente el backend NO está recibiendo la solicitud de login. Verifica:
1. La IP en `frontend/.env` es correcta
2. El backend está escuchando en `0.0.0.0:8000` (no en `localhost:8000`)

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
