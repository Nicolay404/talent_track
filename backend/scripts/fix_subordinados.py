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

carlos_manager = Empleado.objects.get(id='80e786bb-a2e8-4f3d-9cb3-209f9f3d8656')
juan_perez = Empleado.objects.get(id='ccb96aa1-6650-4cbc-b2ae-be8de12ddbf5')

print(f"Assigning Juan Pérez (manager was {juan_perez.manager}) to Carlos Manager")
juan_perez.manager = carlos_manager
juan_perez.save()

# Let's also create a new subordinate for Carlos Manager if possible,
# but better just reassigning existing ones for now to avoid complexity with user creation.
juan_empleado = Empleado.objects.get(id='c977f041-754c-48ec-ac2d-70e2b2c390be')
juan_empleado.manager = carlos_manager
juan_empleado.save()

print("Done. Carlos Manager should now have 2 subordinados.")
