# 🔐 Credenciales de Acceso - TalentTrack

## Usuarios de Prueba

### 👤 Super Admin
- **Email:** `admin@talenttrack.com`
- **Contraseña:** `admin123`
- **Rol:** Superadmin
- **Acceso a:** Dashboard del sistema, gestión de empresas, auditoría global, configuración

---

### 👥 HR Admin (Recursos Humanos)
- **Email:** `rrhh@empresa.com`
- **Contraseña:** `rrhh123`
- **Rol:** Admin RRHH
- **Acceso a:** Gestión de empleados, asistencia, solicitudes, onboarding, organigrama, reportes

---

### 📊 Manager (Gerente)
- **Email:** `manager@empresa.com`
- **Contraseña:** `manager123`
- **Rol:** Manager
- **Acceso a:** Gestión de equipo, tareas, aprobaciones, desempeño del equipo

---

### 💼 Employee (Empleado)
- **Email:** `empleado@empresa.com`
- **Contraseña:** `empleado123`
- **Rol:** Empleado
- **Acceso a:** Mi asistencia, mis solicitudes, mis tareas, mi desempeño

---

### 🔍 Auditor
- **Email:** `auditor@talenttrack.com`
- **Contraseña:** `auditor123`
- **Rol:** Auditor
- **Acceso a:** Logs de auditoría, reportes del sistema, análisis de datos

---

## 🚀 Instrucciones para Cargar Usuarios

Para crear estos usuarios en tu base de datos, ejecuta:

```bash
# Asegúrate de estar en el directorio backend
cd backend

# Ejecuta el script de inicialización
python init_data.py
```

**Nota:** Si el script falla porque el usuario `admin@talenttrack.com` no existe, primero crea el superusuario:

```bash
python manage.py createsuperuser
# Email: admin@talenttrack.com
# Password: admin123
```

Luego vuelve a ejecutar `python init_data.py`

---

## 📝 Notas Importantes

- ⚠️ **Estas contraseñas son solo para desarrollo/pruebas**
- 🔒 En producción, usa contraseñas seguras
- 🔄 Puedes cambiar las contraseñas desde el perfil de cada usuario
- 👥 Todos los usuarios tienen `is_active=True` por defecto

---

## 🎯 Funcionalidades por Rol

### Super Admin
✅ Dashboard con estadísticas globales (empresas, empleados, crecimiento)
✅ Gestión completa de empresas (CRUD)
✅ Exportación de datos a CSV

### HR Admin
✅ Gestión de empleados (crear, editar, eliminar, búsqueda, filtros)
✅ Control de asistencia (registros, estadísticas, calendario)
✅ Gestión de solicitudes (permisos, vacaciones, aprobar/rechazar)
✅ Exportación de datos a CSV

### Manager
✅ Visualización de equipo (lista con información de contacto)
✅ Gestión de tareas (crear, asignar, completar)
✅ Aprobaciones de solicitudes del equipo
✅ Filtros y búsqueda en todas las vistas

### Employee
✅ Mi asistencia (historial, estadísticas personales, puntualidad)
✅ Mis solicitudes (crear, ver estado: pendiente/aprobado/rechazado)
✅ Mis tareas (ver asignadas, iniciar, completar)

### Auditor
✅ Logs de auditoría (filtros por módulo, resultado, fechas)
✅ Reportes del sistema (gráficos, métricas, distribución)
✅ Exportación de logs y reportes

### Todos los Roles
✅ Perfil personal (editar información, cambiar contraseña)
✅ Modo oscuro
✅ Diseño responsive
✅ Navegación intuitiva

---

*Última actualización: Diciembre 2025*
