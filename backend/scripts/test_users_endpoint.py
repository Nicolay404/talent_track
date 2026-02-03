import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

"""
Script para probar el endpoint de usuarios y verificar la respuesta.
"""
import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.users.models import Role, UserRole

User = get_user_model()

print("=" * 60)
print("VERIFICACIÓN DEL ENDPOINT DE USUARIOS")
print("=" * 60)

# 1. Verificar cuántos usuarios hay en la BD
total_usuarios = User.objects.count()
print(f"\n1. Total de usuarios en la BD: {total_usuarios}")

# 2. Verificar usuarios con rol SUPERADMIN
superadmin_role = Role.objects.filter(nombre="SUPERADMIN").first()
if superadmin_role:
    superadmins = UserRole.objects.filter(rol=superadmin_role).values_list('usuario__email', flat=True)
    print(f"\n2. Rol SUPERADMIN existe. Usuarios con este rol:")
    for email in superadmins:
        print(f"   - {email}")
else:
    print("\n2. ⚠️  Rol SUPERADMIN NO EXISTE")

# 3. Listar todos los usuarios
print(f"\n3. Lista de todos los usuarios:")
for user in User.objects.all():
    roles = ", ".join([ur.rol.nombre for ur in user.usuario_roles.all()])
    print(f"   - {user.email} (ID: {user.id}, Empresa: {user.empresa_id}, Roles: {roles or 'Sin rol'})")

# 4. Verificar el queryset del ViewSet
print(f"\n4. Simulando get_queryset del UserViewSet:")
from apps.users.views import UserViewSet

# Simular request con superadmin
superadmin_user = User.objects.filter(usuario_roles__rol__nombre="SUPERADMIN").first()
if superadmin_user:
    print(f"   Usuario de prueba: {superadmin_user.email}")
    
    # Simular el queryset
    base_qs = User.objects.prefetch_related('roles').order_by("-creado_el")
    es_superadmin = superadmin_user.roles.filter(nombre="SUPERADMIN").exists()
    
    print(f"   ¿Es superadmin? {es_superadmin}")
    
    if es_superadmin:
        resultado = base_qs.all()
        print(f"   Queryset retorna {resultado.count()} usuarios (todos)")
    elif superadmin_user.empresa_id:
        resultado = base_qs.filter(empresa_id=superadmin_user.empresa_id)
        print(f"   Queryset retorna {resultado.count()} usuarios de empresa {superadmin_user.empresa_id}")
    else:
        print(f"   ⚠️  Usuario sin empresa, retornaría queryset vacío")
else:
    print("   ⚠️  No hay ningún superadmin en el sistema")

print("\n" + "=" * 60)
