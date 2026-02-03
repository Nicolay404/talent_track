import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys
import django
import random
from datetime import datetime, timedelta, time
from django.utils import timezone

# Configurar el entorno de Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'talenttrack_api.settings')
django.setup()

from apps.hr.models.empleado import Empleado
from apps.hr.models.asistencia import Turno, EventoAsistencia, JornadaCalculada, TipoEventoAsistencia, FuenteMarcacion, AsignacionTurno

def seed_asistencias():
    print("Iniciando sembrado de asistencias...")
    
    # Carlos Vargas y su equipo
    manager = Empleado.objects.filter(apellidos='Vargas', nombres='Carlos').first()
    if not manager:
        print("No se encontró al manager Carlos Vargas.")
        return

    empresa_id = manager.empresa_id
    print(f"Generando datos para la empresa: {empresa_id}")

    # 1. Asegurar que exista al menos un turno
    turno, _ = Turno.objects.get_or_create(
        empresa_id=empresa_id,
        nombre="Oficina General",
        defaults={
            'hora_entrada': time(8, 0),
            'hora_salida': time(17, 0),
            'dias_semana': [0, 1, 2, 3, 4], # Lunes a Viernes
            'tolerancia_minutos': 15
        }
    )

    # 2. Obtener subordinados y el mismo manager
    subordinados = list(Empleado.objects.filter(manager=manager))
    equipo = subordinados + [manager]
    
    print(f"Equipo encontrado: {len(equipo)} miembros.")

    # Fechas: últimos 10 días laborables
    hoy = timezone.now().date()
    # Asegurarnos de usar una fecha fija para que sea visible (febrero 2026 segun contexto)
    # Pero el sistema usa la fecha actual real usualmente. 
    # Usaremos los últimos 7 días.
    
    dias_a_generar = []
    for i in range(12):
        fecha = hoy - timedelta(days=i)
        if fecha.weekday() < 5: # Lunes a Viernes
            dias_a_generar.append(fecha)

    for empleado in equipo:
        # Asignar turno si no tiene
        AsignacionTurno.objects.get_or_create(
            empleado=empleado,
            turno=turno,
            defaults={
                'empresa_id': empresa_id,
                'fecha_inicio': hoy - timedelta(days=30),
                'es_rotativo': False
            }
        )

        for fecha in dias_a_generar:
            # Evitar duplicados
            if JornadaCalculada.objects.filter(empleado=empleado, fecha=fecha).exists():
                continue
            
            # Hora de entrada aleatoria cerca de las 8:00
            rand_min = random.randint(-10, 30) # Algunos llegan temprano, otros tarde
            hora_entrada = datetime.combine(fecha, time(8, 0)) + timedelta(minutes=rand_min)
            hora_entrada = timezone.make_aware(hora_entrada)
            
            # Marcación entrada
            EventoAsistencia.objects.create(
                empresa_id=empresa_id,
                empleado=empleado,
                tipo=TipoEventoAsistencia.CHECK_IN,
                registrado_el=hora_entrada,
                fuente=FuenteMarcacion.WEB,
                dentro_geocerca=True
            )
            
            # Hora de salida aleatoria cerca de las 17:00
            rand_min_out = random.randint(-5, 45)
            hora_salida = datetime.combine(fecha, time(17, 0)) + timedelta(minutes=rand_min_out)
            hora_salida = timezone.make_aware(hora_salida)
            
            # Marcación salida
            EventoAsistencia.objects.create(
                empresa_id=empresa_id,
                empleado=empleado,
                tipo=TipoEventoAsistencia.CHECK_OUT,
                registrado_el=hora_salida,
                fuente=FuenteMarcacion.WEB,
                dentro_geocerca=True
            )
            
            # Calcular jornada
            JornadaCalculada.actualizar_jornada(empleado, fecha)
            
        print(f"Datos generados para {empleado}")

    print("Sembrado completado exitosamente.")

if __name__ == "__main__":
    seed_asistencias()
