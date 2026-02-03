import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
import random
from datetime import datetime, time, timedelta
from django.utils import timezone
from django.db.models import Q

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.companies.models import Empresa
from apps.hr.models.empleado import Empleado
from apps.hr.models.asistencia import Turno, EventoAsistencia, AsignacionTurno, JornadaCalculada

def fix_attendance_data():
    # 1. Obtener Empresa TechGlobal
    try:
        empresa = Empresa.objects.get(razon_social__icontains="TechGlobal Ecuador")
        empresa_id = empresa.id
        print(f"Fixing data for TechGlobal: {empresa_id}")
    except Empresa.DoesNotExist:
        print("Empresa no encontrada.")
        return

    # 2. Obtener turno general
    turno = Turno.objects.filter(empresa_id=empresa_id, nombre__icontains="Ecuador").first()
    if not turno:
        print("Turno no encontrado.")
        return

    # 3. Procesar Empleados
    empleados = Empleado.objects.filter(empresa_id=empresa_id)
    hoy = timezone.now().date()
    hace_15_dias = hoy - timedelta(days=15)
    
    print(f"Procesando {empleados.count()} empleados...")

    for emp in empleados:
        # A. Asegurar Asignación de Turno
        asignacion, created = AsignacionTurno.objects.get_or_create(
            empleado=emp,
            empresa_id=empresa_id,
            turno=turno,
            defaults={
                "fecha_inicio": hace_15_dias,
                "es_rotativo": False
            }
        )
        if created:
            print(f"  + Asignación de turno creada para {emp.email}")

        # B. Forzar recálculo de jornadas
        # Buscamos días con eventos de asistencia
        fechas_con_eventos = EventoAsistencia.objects.filter(
            empleado=emp
        ).values_list('registrado_el__date', flat=True).distinct()

        for fecha in fechas_con_eventos:
            jornada = JornadaCalculada.actualizar_jornada(emp, fecha)
            if jornada:
                # Ajustar empresa_id si el método no lo hizo correctamente
                if not jornada.empresa_id:
                    jornada.empresa_id = empresa_id
                    jornada.save()
        
        print(f"  + {len(fechas_con_eventos)} jornadas calculadas/actualizadas para {emp.email}")

    print("\nProceso de sincronización completado.")

if __name__ == "__main__":
    fix_attendance_data()
