import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import Role

for r in Role.objects.all():
    print(f"Role ID: {r.id} | Nombre: {r.nombre}")
