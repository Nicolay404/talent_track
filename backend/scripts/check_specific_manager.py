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
print(f"User: {u.email} | ID: {u.id}")
emp = getattr(u, 'empleado_perfil', None)
if emp:
    print(f"Linked to Empleado: {emp.get_nombre_completo()} (ID: {emp.id})")
else:
    print("NOT LINKED to any Empleado")

# See if there is an Empleado with name "Carlos Manager"
emp2 = Empleado.objects.filter(nombres__icontains='Carlos', apellidos__icontains='Manager').first()
if emp2:
    print(f"Found Empleado: {emp2.get_nombre_completo()} (ID: {emp2.id})")
    if emp2.usuario:
         print(f"  Linked to User: {emp2.usuario.email}")
    else:
         print("  NOT LINKED to any User")
