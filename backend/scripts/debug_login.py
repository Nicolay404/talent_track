import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
import sys

# Configurar entorno
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "talenttrack_api.settings")
django.setup()

from django.contrib.auth import authenticate, get_user_model
from django.conf import settings

User = get_user_model()

def check_user(email, password):
    print(f"--- Diagnóstico para {email} ---")
    
    # 1. Verificar DB
    print(f"DB Engine: {settings.DATABASES['default']['ENGINE']}")
    print(f"DB Name: {settings.DATABASES['default']['NAME']}")

    # 2. Buscar usuario directo
    try:
        user = User.objects.get(email=email)
        print(f"Usuario encontrado: ID={user.id}")
        print(f"  username: {user.username}")
        print(f"  is_active: {user.is_active}")
        print(f"  password hash: {user.password[:20]}...")
        print(f"  empresa_id: {user.empresa_id} (Tipo: {type(user.empresa_id)})")
    except User.DoesNotExist:
        print("ERROR: Usuario no encontrado en la DB.")
        return

    # 3. Probar check_password manual
    is_valid = user.check_password(password)
    print(f"check_password('{password}'): {is_valid}")

    # 4. Probar authenticate() de Django (Lo que usa DRF)
    auth_user = authenticate(email=email, password=password)
    print(f"authenticate() result: {auth_user}")

    if auth_user is None:
        print("FALLO: authenticate() retornó None. Posibles causas:")
        if not is_valid:
            print("  - Contraseña incorrecta.")
        if not user.is_active:
            print("  - Usuario inactivo.")
        # Check Backends
        print("  - Backends configurados:", settings.AUTHENTICATION_BACKENDS)

if __name__ == "__main__":
    check_user("admin@technova.com", "Admin123!")
