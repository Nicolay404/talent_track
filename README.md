# Talent Track v2.0

Monorepo con backend (Django) y frontend (React + Vite + Tailwind).

## Estructura

- `backend/` — API REST (Django 6, DRF, JWT, PostgreSQL/SQLite)
- `frontend/` — SPA (React, TypeScript, Vite, Tailwind)

---

## 1. Backend (Django)

### Requisitos

- Python 3.12+

### Paso a paso

```bash
cd backend
# Crear entorno virtual (una sola vez)
python -m venv venv

# Activar venv (Windows PowerShell)
venv\Scripts\Activate.ps1

# Instalar dependencias
pip install -r requirements.txt

# Migraciones y arranque
python manage.py migrate
python manage.py createsuperuser  # opcional para acceder a /admin
python manage.py runserver 0.0.0.0:8000
```

### Base de datos

Por defecto el proyecto usa **SQLite** (rápido para desarrollo).
Para usar PostgreSQL, definir variables de entorno antes de ejecutar `runserver`:

- `DB_ENGINE=postgres`
- `POSTGRES_DB`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_HOST` (ej. `localhost`)
- `POSTGRES_PORT` (por defecto `5432`)

---

## 2. Frontend (React + Vite)

### Requisitos

- Node.js 18+ (recomendado)

### Paso a paso

```bash
cd frontend
npm install
npm run dev
```

La app se levantará en `http://localhost:5173` (por defecto).

### Conexión con el backend

El cliente Axios usa por defecto `http://localhost:8000` como API (`VITE_API_URL`).

Si el backend corre en otra URL/puerto, crear un archivo `.env` en `frontend/` con:

```bash
VITE_API_URL=http://IP_O_PUERTO
```

---

## 3. Flujo de trabajo para el equipo

### Backend devs

1. Clonar el repo.
2. `cd backend`
3. Crear/activar `venv` y `pip install -r requirements.txt`.
4. `python manage.py migrate`.
5. `python manage.py runserver`.

### Frontend devs

1. Clonar el repo.
2. `cd frontend`
3. `npm install`.
4. `npm run dev`.

Cada parte (backend/frontend) tiene su entorno aislado:

- Backend: `backend/venv` (Python + pip).
- Frontend: `frontend/node_modules` + `package.json`.

---

## 4. Autenticación y roles

- Login: `POST /api/auth/login/` con `email` y `password`.
- El frontend guarda el `access token` en `localStorage` (`tt_access`).
- El rol activo se envía en el header `X-Active-Role`.

Para ver el panel de **SuperAdmin** en el frontend:

1. Crear usuario con rol `superadmin` en el backend.
2. Loguearse en `http://localhost:5173/login`.
3. Acceder a `/superadmin` y módulos:
   - Dashboard general.
   - `/superadmin/empresas` — CRUD de empresas.
   - `/superadmin/auditoria` — auditoría global.
