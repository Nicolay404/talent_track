import os
import django
import sys

# Setup django
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.append(BASE_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User, Role, UserRole

def migrate_and_cleanup_roles():
    print("Iniciando migración de roles...")
    
    try:
        # 1. Get or create target role (admin_rrhh)
        target_role, _ = Role.objects.get_or_create(
            nombre=Role.ROLE_ADMIN_RRHH,
            defaults={'descripcion': 'Administrador de recursos humanos de empresa'}
        )
        
        # 2. Find legacy role (EMPRESA_ADMIN)
        legacy_role = Role.objects.filter(nombre='EMPRESA_ADMIN').first()
        
        if legacy_role:
            print(f"Migrando usuarios del rol {legacy_role.nombre} al rol {target_role.nombre}...")
            # Assign target role to all legacy role users
            users_to_migrate = User.objects.filter(roles=legacy_role)
            for user in users_to_migrate:
                # Add target role if not already present
                if not user.roles.filter(id=target_role.id).exists():
                    UserRole.objects.create(usuario=user, rol=target_role)
                    print(f"  -> Migrado: {user.email}")
                
            # Delete legacy role
            legacy_role.delete()
            print("Rol EMPRESA_ADMIN eliminado.")
        else:
            print("Rol EMPRESA_ADMIN no encontrado, nada que migrar.")

        # 3. Ensure Auditor is global
        auditor_user = User.objects.filter(email='auditor@talenttrack.com').first()
        if auditor_user:
            if auditor_user.empresa_id is not None:
                auditor_user.empresa_id = None
                auditor_user.save()
                print(f"Usuario {auditor_user.email} ahora es GLOBAL (empresa_id=None).")

        # 4. Check Roles descriptions according to the new 5-role model
        role_updates = {
            Role.ROLE_SUPERADMIN: "Gobernanza global, mantenimiento del SaaS y APIs externas.",
            Role.ROLE_ADMIN_RRHH: "Nivel Empresa: Gestión de estructura organizacional, sucursales y autoridad final de procesos.",
            Role.ROLE_MANAGER: "Nivel Unidad: Gestión directa de equipos, primer nivel de aprobación de solicitudes.",
            Role.ROLE_EMPLEADO: "Nivel Operativo: Registro de jornada (GPS/Foto) y autogestión.",
            Role.ROLE_AUDITOR: "Nivel Supervisión: Acceso global de solo lectura a logs y cumplimiento legal."
        }
        
        for nombre, desc in role_updates.items():
            Role.objects.filter(nombre=nombre).update(descripcion=desc)
            print(f"Descripción actualizada para rol: {nombre}")

    except Exception as e:
        print(f"Error durante la migración: {e}")

if __name__ == "__main__":
    migrate_and_cleanup_roles()
