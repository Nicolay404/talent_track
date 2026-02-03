import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
import random
from datetime import datetime

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.users.models import User
from apps.hr.models import Empleado, ResultadoIndicador
from apps.hr.models.kpi import IndicadorDesempeno

def seed_satisfaction():
    # 1. Buscar o crear el indicador de Satisfacción
    empresa_id = User.objects.get(email='carlos.vargas@technova.com').empresa_id
    
    ind, _ = IndicadorDesempeno.objects.get_or_create(
        codigo='SAT-GEN',
        empresa_id=empresa_id,
        defaults={
            'nombre': 'Satisfacción de Clientes/Interna',
            'descripcion': 'Nivel de satisfacción reportado',
            'unidad_medida': '%',
            'meta_optima': 100.0,
            'frecuencia': 'mensual'
        }
    )

    # 2. Asignar resultados a los subordinados de Carlos
    manager = User.objects.get(email='carlos.vargas@technova.com')
    emp_manager = Empleado.objects.get(usuario=manager)
    subordinados = Empleado.objects.filter(manager=emp_manager)

    for sub in subordinados:
        val = random.uniform(75, 95)
        ResultadoIndicador.objects.update_or_create(
            empleado=sub,
            indicador=ind,
            periodo='2026-02',
            defaults={
                'valor_actual': round(val, 2),
                'fecha_actualizacion': datetime.now()
            }
        )
    print(f'Se generaron resultados de Satisfacción para {subordinados.count()} empleados.')

if __name__ == '__main__':
    seed_satisfaction()
