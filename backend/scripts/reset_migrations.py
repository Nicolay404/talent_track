import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

"""
Script para resetear migraciones en PostgreSQL
Uso: python reset_migrations.py [app_name]

Si no se especifica app_name, limpia todas las apps locales.
"""

import os
import sys
import sys
import django

# Configurar Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from django.db import connection

def reset_migrations(app_name=None):
    """Elimina registros de migraciones de la base de datos."""
    
    apps_to_clean = [app_name] if app_name else ['core', 'hr', 'rrhh', 'users', 'companies']
    
    with connection.cursor() as cursor:
        for app in apps_to_clean:
            cursor.execute(
                "DELETE FROM django_migrations WHERE app = %s",
                [app]
            )
            print(f"✓ Limpiadas migraciones de: {app}")
        
        connection.commit()
        print(f"\n✓ Proceso completado")

if __name__ == '__main__':
    app_name = sys.argv[1] if len(sys.argv) > 1 else None
    
    if app_name:
        print(f"Limpiando migraciones de la app: {app_name}")
    else:
        print("Limpiando migraciones de todas las apps locales...")
    
    reset_migrations(app_name)
