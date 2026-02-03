import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
from django.db import connection

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

def reset_hr():
    with connection.cursor() as cursor:
        print("Borrando historial de migraciones de 'hr' y 'rrhh'...")
        cursor.execute("DELETE FROM django_migrations WHERE app='hr' OR app='rrhh'")
        
        print("Borrando tablas de 'hr' y 'rrhh'...")
        # Intentar obtener todas las tablas para ser más exhaustivo
        cursor.execute("""
            SELECT tablename FROM pg_catalog.pg_tables 
            WHERE schemaname = 'public'
        """)
        all_tables = [row[0] for row in cursor.fetchall()]
        
        # Palabras clave para identificar tablas a borrar
        keywords = [
            'hr', 'rrhh', 'puesto', 'empleado', 'asistencia', 'turno', 
            'kpi', 'contrato', 'nomina', 'ausencia', 'reporte', 'geocerca',
            'documento', 'tarea', 'feriado', 'calendario', 'integracion',
            'permiso', 'fichaje', 'politica', 'vacaciones'
        ]
        
        for table in all_tables:
            should_drop = any(kw in table for kw in keywords)
            if should_drop:
                try:
                    cursor.execute(f"DROP TABLE IF EXISTS {table} CASCADE")
                    print(f"Tabla {table} borrada.")
                except Exception as e:
                    print(f"Error al borrar {table}: {e}")
        
        # Tablas específicas que podrían no tener las palabras clave
        specific_tables = ["plantillakpi", "saldovacaciones", "jornadacalculada"]
        for table in specific_tables:
             try:
                cursor.execute(f"DROP TABLE IF EXISTS {table} CASCADE")
                print(f"Tabla {table} borrada.")
             except Exception as e:
                pass

if __name__ == "__main__":
    reset_hr()
