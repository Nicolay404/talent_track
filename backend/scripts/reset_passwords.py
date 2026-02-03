import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django

# Configurar el entorno de Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User

def reset_all_passwords():
    new_password = "12345"
    users = User.objects.all()
    count = 0
    print(f"Iniciando reseteo de contraseñas para {users.count()} usuarios...")
    
    for user in users:
        user.set_password(new_password)
        user.save()
        count += 1
        print(f"[{count}] Password actualizado para: {user.email}")
    
    print(f"\nProceso completado. {count} usuarios ahora tienen la contraseña: {new_password}")

if __name__ == "__main__":
    reset_all_passwords()
