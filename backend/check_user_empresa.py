import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User
from apps.companies.models import Empresa

for u in User.objects.all():
    print(f"User: {u.email} | Empresa_ID: {u.empresa_id}")
    if u.empresa_id:
        exists = Empresa.objects.filter(id=u.empresa_id).exists()
        print(f"  Empresa exists: {exists}")
