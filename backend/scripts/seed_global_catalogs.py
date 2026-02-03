import os
import django
import sys

# Setup django
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.append(BASE_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.core.models_extended import Pais, Banco, SectorIndustrial
from apps.hr.models.ausencia import TipoAusencia
from apps.hr.models.catalogo_contrato import CatalogoTipoContrato

def seed_catalogs():
    print("Iniciando carga de Catálogos Globales...")

    # 1. Países
    paises_data = [
        {'nombre': 'Perú', 'codigo_iso': 'PE', 'moneda_oficial': 'PEN', 'simbolo_moneda': 'S/'},
        {'nombre': 'España', 'codigo_iso': 'ES', 'moneda_oficial': 'EUR', 'simbolo_moneda': '€'},
        {'nombre': 'México', 'codigo_iso': 'MX', 'moneda_oficial': 'MXN', 'simbolo_moneda': '$'},
        {'nombre': 'Colombia', 'codigo_iso': 'CO', 'moneda_oficial': 'COP', 'simbolo_moneda': '$'},
    ]
    for p in paises_data:
        pais, created = Pais.objects.get_or_create(codigo_iso=p['codigo_iso'], defaults=p)
        if created: print(f" -> País creado: {pais.nombre}")

    # 2. Sectores Industriales
    sectores = ['Tecnología', 'Manufactura', 'Salud', 'Educación', 'Finanzas', 'Comercio', 'Logística']
    for s_nombre in sectores:
        sector, created = SectorIndustrial.objects.get_or_create(nombre=s_nombre)
        if created: print(f" -> Sector creado: {sector.nombre}")

    # 3. Bancos
    pe = Pais.objects.filter(codigo_iso='PE').first()
    es = Pais.objects.filter(codigo_iso='ES').first()
    co = Pais.objects.filter(codigo_iso='CO').first()

    bancos_data = [
        {'nombre': 'BCP', 'codigo_swift': 'BCPPLIP', 'pais': pe},
        {'nombre': 'Interbank', 'codigo_swift': 'IBKPLIP', 'pais': pe},
        {'nombre': 'BBVA', 'codigo_swift': 'BBVAPP', 'pais': es},
        {'nombre': 'Santander', 'codigo_swift': 'SANTEE', 'pais': es},
        {'nombre': 'Bancolombia', 'codigo_swift': 'BCOLCO', 'pais': co},
    ]
    for b in bancos_data:
        if b['pais']:
            banco, created = Banco.objects.get_or_create(nombre=b['nombre'], pais=b['pais'], defaults={'codigo_swift': b['codigo_swift']})
            if created: print(f" -> Banco creado: {banco.nombre} ({banco.pais.nombre})")

    # 4. Tipos de Ausencia (Globales)
    ausencias_data = [
        {'nombre': 'Vacaciones', 'afcta_sueldo': False, 'requiere_soporte': False},
        {'nombre': 'Descanso Médico', 'afcta_sueldo': False, 'requiere_soporte': True},
        {'nombre': 'Permiso Personal', 'afcta_sueldo': True, 'requiere_soporte': False},
        {'nombre': 'Maternidad', 'afcta_sueldo': False, 'requiere_soporte': True},
        {'nombre': 'Paternidad', 'afcta_sueldo': False, 'requiere_soporte': True},
    ]
    for aus in ausencias_data:
        # Buscamos global (empresa_id=None)
        obj, created = TipoAusencia.objects.get_or_create(
            nombre=aus['nombre'], 
            empresa_id=None, 
            defaults=aus
        )
        if created: print(f" -> Tipo de Ausencia creado: {obj.nombre}")

    # 5. Tipos de Contrato
    contratos_data = [
        {'nombre': 'Indefinido', 'descripcion': 'Contrato a término indefinido con todos los beneficios.'},
        {'nombre': 'Plazo Fijo', 'descripcion': 'Contrato con fecha de término establecida.'},
        {'nombre': 'Servicios Profesionales', 'descripcion': 'Contratación externa por honorarios.'},
        {'nombre': 'Pasantía', 'descripcion': 'Contrato de prácticas pre-profesionales o profesionales.'},
    ]
    for c in contratos_data:
        obj, created = CatalogoTipoContrato.objects.get_or_create(nombre=c['nombre'], defaults=c)
        if created: print(f" -> Tipo de Contrato creado: {obj.nombre}")

    print("Carga de Catálogos Globales finalizada.")

if __name__ == "__main__":
    seed_catalogs()
