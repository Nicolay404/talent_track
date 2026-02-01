import os
import django
import sys

# Setup django
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.append(BASE_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User, Role

def globalize_superadmins():
    print("Globalizando SuperAdministradores...")
    
    # 1. Encontrar todos los usuarios con el rol SuperAdmin
    superadmin_role = Role.objects.filter(nombre=Role.ROLE_SUPERADMIN).first()
    
    if not superadmin_role:
        print("Error: El rol SuperAdmin no existe.")
        return

    # 2. Desvincular de empresas
    # Buscamos usuarios que tengan el rol SuperAdmin O que sean superusuarios de Django
    superadmins = User.objects.filter(models.Q(roles=superadmin_role) | models.Q(is_superuser=True))
    
    count = 0
    for sa in superadmins:
        if sa.empresa_id is not None:
            sa.empresa_id = None
            sa.save()
            print(f" -> SuperAdmin {sa.email} ahora es GLOBAL (Empresa: N/A)")
            count += 1
            
    print(f"Total de SuperAdmins globalizados: {count}")

if __name__ == "__main__":
    # Importar models dentro para evitar problemas de carga
    from django.db import models
    globalize_superadmins()
