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

from apps.core.models_extended import ConfiguracionSistema, Moneda

def init_catalogo_configs():
    print("Iniciando configuración de catálogos...")
    
    # 1. Configuración de API Key para Tasas de Cambio
    # Se crea el registro si no existe para que el usuario pueda editarlo desde la base o UI
    config, created = ConfiguracionSistema.objects.get_or_create(
        clave='exchangerate_api_key',
        defaults={
            'valor': '',
            'tipo': 'string',
            'categoria': 'integraciones',
            'descripcion': 'API Key para ExchangeRate-API (v6). Obtener en https://www.exchangerate-api.com/'
        }
    )
    if created:
        print("Registro 'exchangerate_api_key' creado (vacio).")
    else:
        print("Registro 'exchangerate_api_key' ya existe.")

    # 2. Asegurar que existan monedas base para sincronizar
    monedas_base = [
        {'codigo': 'USD', 'nombre': 'Dólar Estadounidense', 'simbolo': '$', 'tasa': 1.0},
        {'codigo': 'EUR', 'nombre': 'Euro', 'simbolo': '€', 'tasa': 0.92},
        {'codigo': 'MXN', 'nombre': 'Peso Mexicano', 'simbolo': '$', 'tasa': 17.10},
        {'codigo': 'COP', 'nombre': 'Peso Colombiano', 'simbolo': '$', 'tasa': 3950.0},
        {'codigo': 'PEN', 'nombre': 'Sol Peruano', 'simbolo': 'S/', 'tasa': 3.70},
    ]

    for m in monedas_base:
        moneda, created = Moneda.objects.get_or_create(
            codigo_iso=m['codigo'],
            defaults={
                'nombre': m['nombre'],
                'simbolo': m['simbolo'],
                'tasa_cambio': m['tasa'],
                'es_manual': False
            }
        )
        if created:
            print(f"Moneda base creada: {m['codigo']}")

    print("Proceso completado.")

if __name__ == "__main__":
    init_catalogo_configs()
