
import os
import django
import sys

# Setup Django environment
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.companies.models import Empresa

def add_role_to_employee():
    User = get_user_model()
    email = "empleado@empresa.com"
    
    try:
        user = User.objects.get(email=email)
        print(f"User {email} found.")
        
        # Check current roles (if you use Group or a Role model)
        # Based on typical Django setups, roles are often Groups.
        # But looking at models, there isn't a direct Role model in User, it's ManyToMany to Group presumably via PermissionsMixin
        # Or maybe there is a custom Role system.
        
        from django.contrib.auth.models import Group
        
        # Create 'empleado' group if not exists
        employee_group, created = Group.objects.get_or_create(name='empleado')
        
        user.groups.add(employee_group)
        user.save()
        print(f"Role 'empleado' added to user {email}")

        # Check if login works needs active status
        if user.estado != 'ACTIVO':
             user.estado = 'ACTIVO'
             user.save()
             print("User set to ACTIVO")
             
        # Check if is_active is True (Django default)
        if hasattr(user, 'is_active') and not user.is_active:
             user.is_active = True
             user.save()
             print("User set to is_active=True")
             
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    add_role_to_employee()
