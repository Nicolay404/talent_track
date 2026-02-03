import os
import django
import sys
from django.utils import timezone

# Configurar entorno Django
sys.path.append(os.path.join(os.getcwd(), 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.core.models_extended import SystemBanner

def debug_banners():
    ahora = timezone.now()
    print(f"DEBUG BANNERS - {ahora}")
    print("-" * 50)
    
    banners = SystemBanner.objects.all()
    print(f"Total banners en DB: {banners.count()}")
    
    for b in banners:
        is_active_flag = b.activo
        is_in_date = b.fecha_inicio <= ahora <= b.fecha_fin
        roles = list(b.roles.all().values_list('nombre', flat=True))
        empresas = list(b.empresas.all().values_list('razon_social', flat=True))
        
        print(f"Título: {b.titulo}")
        print(f"  ID: {b.id}")
        print(f"  Activo (flag): {is_active_flag}")
        print(f"  En rango fecha: {is_in_date}")
        print(f"  Inicio: {b.fecha_inicio}")
        print(f"  Fin: {b.fecha_fin}")
        print(f"  Audience: {b.target_audience}")
        print(f"  Roles: {roles}")
        print(f"  Empresas: {empresas}")
        print("-" * 30)

if __name__ == "__main__":
    debug_banners()
