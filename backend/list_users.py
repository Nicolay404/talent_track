import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User

for u in User.objects.all():
    roles = [r.rol.nombre for r in u.usuario_roles.all()]
    print(f"User: {u.username} | Email: {u.email} | Roles: {roles}")
