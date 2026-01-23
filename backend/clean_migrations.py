import os
import pathlib
import shutil

def clean_migrations():
    """
    Script de limpieza para realizar un Hard Reset de migraciones Django.
    Elimina archivos de migración conservando los __init__.py necesarios.
    """
    # Carpeta base donde se ejecuta el script (backend/)
    base_path = pathlib.Path(__file__).parent.absolute()
    apps_dir = base_path / "apps"
    target_apps = ['hr', 'core', 'users', 'companies']

    print(f"\n==========================================================")
    print(f"   HARD RESET: LIMPIEZA DE MIGRACIONES - TALENT TRACK")
    print(f"==========================================================\n")

    for app_name in target_apps:
        migrations_path = apps_dir / app_name / "migrations"
        
        if not migrations_path.exists():
            print(f" [!] Saltando {app_name}: No se encontró la carpeta 'migrations'.")
            continue

        print(f" [*] Procesando App: {app_name.upper()}")
        
        # Iterar sobre todos los elementos en la carpeta migrations
        for item in migrations_path.iterdir():
            # REGLA CRÍTICA: Conservar __init__.py
            if item.name == "__init__.py":
                continue
            
            # Borrar archivos de migración (.py y .pyc)
            if item.is_file() and (item.suffix == ".py" or item.suffix == ".pyc"):
                try:
                    item.unlink()
                    print(f"     [-] Archivo eliminado: {item.name}")
                except Exception as e:
                    print(f"     [ERROR] No se pudo eliminar {item.name}: {e}")
            
            # Borrar carpetas de cache (__pycache__)
            elif item.is_dir() and item.name == "__pycache__":
                try:
                    shutil.rmtree(item)
                    print(f"     [-] Directorio eliminado: __pycache__")
                except Exception as e:
                    print(f"     [ERROR] No se pudo eliminar {item.name}: {e}")

    print(f"\n==========================================================")
    print(f" [✓] Limpieza finalizada. Listos para 'makemigrations'.")
    print(f"==========================================================\n")

if __name__ == "__main__":
    clean_migrations()
