import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User
from apps.hr.models.empleado import Empleado

u = User.objects.get(email='manager@empresa.com')
emp = u.empleado_perfil

print(f"BEFORE - User names: {u.first_name} {u.last_name} | Empleado: {emp.nombres} {emp.apellidos}")

u.first_name = "Carlos"
u.last_name = "Manager Updated"
u.save()

emp.refresh_from_db()
print(f"AFTER - User names: {u.first_name} {u.last_name} | Empleado: {emp.nombres} {emp.apellidos}")
