import os
import django
import sys

# Configurar entorno Django
sys.path.append(os.path.join(os.getcwd(), 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import Role, Permiso
from apps.users.models_extended import RolPermiso

def seed_roles_permisos():
    print("Iniciando seed de Roles y Permisos...")
    
    # 1. Crear Permisos básicos por módulo
    permisos_data = [
        # Asistencia
        ('attendance.view', 'Ver registros de asistencia'),
        ('attendance.create', 'Registrar entrada/salida'),
        ('attendance.admin', 'Gestionar asistencia de terceros'),
        # Ausencias
        ('leaves.view', 'Ver mis solicitudes de ausencia'),
        ('leaves.approve', 'Aprobar solicitudes de equipo'),
        ('leaves.manage', 'Configurar tipos de ausencia'),
        # KPIs
        ('kpi.view', 'Visualizar KPIs de desempeño'),
        ('kpi.edit', 'Establecer metas y objetivos'),
        # Reportes
        ('reports.view', 'Acceso a reportes básicos'),
        ('reports.export', 'Exportar datos a Excel/PDF'),
        # Usuarios
        ('users.view', 'Ver lista de colaboradores'),
        ('users.edit', 'Editar perfiles de usuario'),
    ]
    
    for codigo, desc in permisos_data:
        p, created = Permiso.objects.get_or_create(
            codigo=codigo,
            defaults={'descripcion': desc}
        )
        if created:
            print(f"Permiso creado: {codigo}")

    # 2. Asegurar existencia de Roles estándar (Globales)
    roles_estandar = [
        (Role.ROLE_SUPERADMIN, 'Acceso total al sistema'),
        (Role.ROLE_ADMIN_RRHH, 'Administrador de recursos humanos de empresa'),
        (Role.ROLE_MANAGER, 'Gestor de equipos y proyectos'),
        (Role.ROLE_EMPLEADO, 'Colaborador estándar'),
        (Role.ROLE_AUDITOR, 'Acceso de solo lectura para auditoría'),
    ]
    
    for nombre, desc in roles_estandar:
        r, created = Role.objects.get_or_create(
            nombre=nombre,
            empresa=None,  # Global
            defaults={'descripcion': desc}
        )
        if created:
            print(f"Rol global creado: {nombre}")

    # 3. Asignar algunos permisos por defecto al Manager (ejemplo)
    manager = Role.objects.get(nombre=Role.ROLE_MANAGER, empresa=None)
    permisos_manager = ['attendance.view', 'leaves.view', 'leaves.approve', 'kpi.view', 'users.view']
    
    for cod in permisos_manager:
        p = Permiso.objects.get(codigo=cod)
        RolPermiso.objects.get_or_create(rol=manager, permiso=p)
    
    print("Seed completado exitosamente.")

if __name__ == "__main__":
    seed_roles_permisos()
