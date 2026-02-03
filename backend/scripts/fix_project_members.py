import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


import os
import sys, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()
from apps.hr.models import Proyecto

def fix_members():
    for p in Proyecto.objects.all():
        print(f"Proyecto: {p.nombre}")
        for m in p.miembros.all():
            role = "N/A"
            if m.usuario:
                role = getattr(m.usuario, 'role', getattr(m.usuario, 'rol', 'N/A'))
            
            print(f"  - {m.get_nombre_completo()} (Role: {role})")
            
            if role == 'admin_rrhh':
                p.miembros.remove(m)
                print(f"    [REMOVIDO] {m.get_nombre_completo()}")

if __name__ == "__main__":
    fix_members()
