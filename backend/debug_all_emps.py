
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()
from apps.hr.models import Empleado
from apps.users.models import User

print("--- TODOS LOS EMPLEADOS ---")
for e in Empleado.objects.all():
    email = e.usuario.email if e.usuario else "N/A"
    role = "N/A"
    if e.usuario:
        role = ", ".join([r.nombre for r in e.usuario.roles.all()])
    print(f"{e.id} | {e.nombres} {e.apellidos} | email: {email} | role: {role} | company_id: {e.empresa_id}")
