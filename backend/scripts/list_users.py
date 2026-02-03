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

for u in User.objects.all():
    roles = [r.rol.nombre for r in u.usuario_roles.all()]
    print(f"User: {u.username} | Email: {u.email} | Roles: {roles}")
