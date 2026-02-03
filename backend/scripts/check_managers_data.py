import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.hr.models.empleado import Empleado
from django.contrib.auth import get_user_model

User = get_user_model()

print("--- REVISIÓN DE EMPLEADOS Y MANAGERS ---")
empleados = Empleado.objects.all()
print(f"Total empleados: {empleados.count()}")

for emp in empleados:
    usuario_str = emp.usuario.username if emp.usuario else "SIN USUARIO"
    manager_str = emp.manager.get_nombre_completo() if emp.manager else "SIN MANAGER"
    print(f"ID: {emp.id} | Nombre: {emp.get_nombre_completo()} | User: {usuario_str} | Manager: {manager_str}")

print("\n--- POSIBLES MANAGERS (Gente que tiene subordinados) ---")
managers = Empleado.objects.filter(subordinados__isnull=False).distinct()
for m in managers:
    subordinados = m.subordinados.all()
    print(f"Manager: {m.get_nombre_completo()} tiene {subordinados.count()} subordinados:")
    for sub in subordinados:
        print(f"  - {sub.get_nombre_completo()}")

print("\n--- USUARIOS SIN EMPLEADO VINCULADO ---")
users_without_emp = User.objects.filter(empleado_perfil__isnull=True)
for u in users_without_emp:
    print(f"User: {u.username} ({u.email}) - Roles: {[r.rol.nombre for r in u.user_roles.all()]}")
