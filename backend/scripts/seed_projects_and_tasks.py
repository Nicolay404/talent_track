import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


import os
import sys
import django
import uuid
from django.utils import timezone
from datetime import timedelta

# Configurar Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.hr.models import Proyecto, Tarea, Empleado
from apps.companies.models import Empresa

def seed_projects_and_link_tasks():
    # 1. Obtener a Carlos Vargas y su empresa
    try:
        carlos = Empleado.objects.get(usuario__email='carlos.vargas@technova.com')
        empresa_id = carlos.empresa_id
        # Necesitamos el objeto empresa para el FK de Proyecto
        empresa = Empresa.objects.get(id=empresa_id)
        print(f"Trabajando con: {carlos.nombres} {carlos.apellidos} de {empresa.razon_social}")
    except Empleado.DoesNotExist:
        print("No se encontró a Carlos Vargas. Verifica el email.")
        return
    except Empresa.DoesNotExist:
        print("No se encontró la empresa vinculada.")
        return

    # 2. Crear 2 Proyectos
    p1, _ = Proyecto.objects.get_or_create(
        nombre="Transformación Digital 2026",
        empresa=empresa,
        defaults={
            'descripcion': "Migración de servicios legacy a microservicios en la nube.",
            'fecha_inicio': timezone.now().date(),
            'fecha_fin': timezone.now().date() + timedelta(days=90),
            'estado': 'EN_CURSO',
            'lider': carlos
        }
    )
    
    p2, _ = Proyecto.objects.get_or_create(
        nombre="Optimización de Procesos Internos",
        empresa=empresa,
        defaults={
            'descripcion': "Reingeniería de flujos de trabajo para el departamento de IT.",
            'fecha_inicio': timezone.now().date(),
            'fecha_fin': timezone.now().date() + timedelta(days=60),
            'estado': 'PLANIFICADO',
            'lider': carlos
        }
    )

    print(f"Proyectos listos: {p1.nombre} y {p2.nombre}")

    # 3. Reasignar tareas existentes a los proyectos
    tareas = Tarea.objects.filter(proyecto__isnull=True)
    total_tareas = tareas.count()
    
    if total_tareas == 0:
        print("No hay tareas sin proyecto para reasignar.")
    else:
        for i, tarea in enumerate(tareas):
            # Dividir tareas equitativamente entre los dos proyectos
            tarea.proyecto = p1 if i < (total_tareas / 2) else p2
            tarea.save()
        
        print(f"Se han vinculado {total_tareas} tareas a los nuevos proyectos.")

if __name__ == "__main__":
    seed_projects_and_link_tasks()
