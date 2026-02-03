import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User, UserRole, Role
from apps.hr.models.empleado import Empleado

print("--- USUARIOS CON ROL MANAGER ---")
manager_role = Role.objects.get(nombre='MANAGER')
user_roles = UserRole.objects.filter(rol=manager_role)

for ur in user_roles:
    u = ur.usuario
    emp = getattr(u, 'empleado_perfil', None)
    emp_str = emp.get_nombre_completo() if emp else "SIN VINCULAR"
    print(f"User: {u.username} | Email: {u.email} | Empleado: {emp_str}")
    if emp:
        subordinados = emp.subordinados.count()
        print(f"  -> Subordinados: {subordinados}")
