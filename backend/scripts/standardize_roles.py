import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import Role

print("--- STANDARIZING ROLES TO LOWERCASE ---")
for r in Role.objects.all():
    original_name = r.nombre
    new_name = original_name.lower()
    if original_name != new_name:
        print(f"Role: {original_name} -> {new_name}")
        # Check if new_name already exists to avoid unique constraint error
        existing = Role.objects.filter(nombre=new_name).exclude(id=r.id).first()
        if existing:
            print(f"  Conflict with ID {existing.id}. Merging...")
            # Here we should technically reassign users from r to existing, then delete r
            from apps.users.models import UserRole
            UserRole.objects.filter(rol=r).update(rol=existing)
            r.delete()
        else:
            r.nombre = new_name
            r.save()
print("Done.")
