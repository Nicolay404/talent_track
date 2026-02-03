import os
import django
import sys

# Setup django
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.append(BASE_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from django.db import connection

def fix_schema():
    print("Aplicando cambios de esquema a PostgreSQL...")
    with connection.cursor() as cursor:
        try:
            cursor.execute('ALTER TABLE tipo_ausencia ALTER COLUMN empresa_id DROP NOT NULL;')
            print(" -> Columna empresa_id en tipo_ausencia ahora permite NULL.")
        except Exception as e:
            print(f" -> Error (podría ser que ya sea nullable): {e}")

if __name__ == "__main__":
    fix_schema()
