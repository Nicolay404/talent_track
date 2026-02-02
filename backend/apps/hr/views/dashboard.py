from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count, Avg, Sum, Q
from ..models.empleado import Empleado, EstadoEmpleado
from ..models.ausencia import SolicitudAusencia, EstadoSolicitud
from ..models.onboarding import OnboardingProceso, EstadoOnboarding
from ..models.asistencia import JornadaCalculada, AsignacionTurno, Turno
from ..models.tarea import Tarea
from ..models.contrato import Contrato


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def rrhh_dashboard_stats(request):
    # ... EXISTING CODE ...
    user = request.user
    empresa_id = user.empresa_id
    
    if not empresa_id:
        return Response({
            "total_empleados": 0,
            "onboarding_activos": 0,
            "ausencias_hoy": 0,
            "promedio_asistencia": 0
        })

    # Total Empleados
    total_empleados = Empleado.objects.filter(empresa_id=empresa_id, estado=EstadoEmpleado.ACTIVO).count()
    
    # Onboarding Activos
    onboarding_activos = OnboardingProceso.objects.filter(
        empresa_id=empresa_id, 
        estado=EstadoOnboarding.EN_PROGRESO
    ).count()
    
    # Ausencias hoy
    hoy = timezone.now().date()
    asistentes_hoy = JornadaCalculada.objects.filter(
        empleado__empresa_id=empresa_id,
        fecha=hoy
    ).count()

    ausencias_hoy = SolicitudAusencia.objects.filter(
        empleado__empresa_id=empresa_id,
        estado=EstadoSolicitud.APROBADO,
        fecha_inicio__lte=hoy,
        fecha_fin__gte=hoy
    ).count()

    # Cálculo de alertas dinámicas
    alertas = []
    
    # 1. Solicitudes pendientes
    pendientes = SolicitudAusencia.objects.filter(
        empleado__empresa_id=empresa_id,
        estado=EstadoSolicitud.PENDIENTE
    ).count()
    if pendientes > 0:
        alertas.append({
            "texto": f"{pendientes} solicitudes de vacaciones por aprobar",
            "tipo": "warning"
        })

    # 2. Empleados sin registro hoy (Solo si ya pasaron las 9 AM)
    ahora = timezone.now()
    if ahora.hour >= 9:
        faltantes = max(0, total_empleados - asistentes_hoy - ausencias_hoy)
        if faltantes > 0:
            alertas.append({
                "texto": f"{faltantes} empleados sin registro de asistencia hoy",
                "tipo": "error"
            })

    # 3. Contratos por vencer (Próximos 30 días)
    proximo_mes = hoy + timedelta(days=30)
    contratos_vencer = Contrato.objects.filter(
        empleado__empresa_id=empresa_id,
        vigente=True,
        fecha_fin__isnull=False,
        fecha_fin__gte=hoy,
        fecha_fin__lte=proximo_mes
    ).count()
    if contratos_vencer > 0:
        alertas.append({
            "texto": f"{contratos_vencer} contratos por renovar este mes",
            "tipo": "info"
        })

    # Si no hay alertas específicas, añadir mensaje de "todo al día"
    if not alertas:
        alertas.append({
            "texto": "No hay alertas pendientes para hoy.",
            "tipo": "success"
        })

    # Cálculo de tendencia de asistencia (Últimos 7 días)
    weekly_attendance = []
    dias_semana = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab']
    
    for i in range(6, -1, -1):
        fecha = hoy - timedelta(days=i)
        # Contar asistentes únicos ese día
        asistentes = JornadaCalculada.objects.filter(
            empleado__empresa_id=empresa_id,
            fecha=fecha
        ).count()
        
        # Calcular porcentaje (asumiendo total_empleados como base)
        porcentaje = (asistentes / total_empleados * 100) if total_empleados > 0 else 0
        if i == 0 and asistentes == 0: # Para hoy, si es temprano, poner un valor simulado si se desea o dejar real
            pass
            
        weekly_attendance.append({
            "day": dias_semana[fecha.weekday() if hasattr(fecha, 'weekday') else 0],
            "presence": round(porcentaje, 1)
        })

    # Promedio de asistencia total
    asistencia_total = JornadaCalculada.objects.filter(
        empleado__empresa_id=empresa_id,
        fecha__month=hoy.month
    ).count()
    
    dias_laborales_transcurridos = max(1, hoy.day) # Simplificación
    capacidad_total = total_empleados * dias_laborales_transcurridos
    promedio_real = (asistencia_total / capacidad_total * 100) if capacidad_total > 0 else 0

    return Response({
        "total_empleados": total_empleados,
        "onboarding_activos": onboarding_activos,
        "ausencias_hoy": ausencias_hoy,
        "promedio_asistencia": round(promedio_real, 1),
        "weekly_attendance": weekly_attendance,
        "alertas": alertas
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def employee_dashboard_stats(request):
    """
    Estadísticas para el dashboard personal del empleado.
    Incluye información de su turno actual.
    """
    user = request.user
    empresa_id = user.empresa_id
    
    # Intentar obtener el empleado asociado por email (vínculo lógico)
    empleado = Empleado.objects.filter(email=user.email, empresa_id=empresa_id).first()
    
    ahora_global = timezone.now()
    hoy = ahora_global.date()
    # Si estamos al inicio del mes (ej: día 1 o 2), mirar los últimos 30 días para no mostrar dashboard vacío
    if hoy.day <= 5:
        inicio_mes = hoy - timedelta(days=30)
    else:
        inicio_mes = hoy.replace(day=1)
    
    # Estructura de respuesta inicial (vacía/safe)
    result = {
        "charts": {
            "asistencia": [{"name": "present", "value": 0}, {"name": "absent", "value": 0}],
            "puntualidad": [{"name": "onTime", "value": 0}, {"name": "late", "value": 0}],
            "tareas": [{"name": "completed", "value": 0}, {"name": "pending", "value": 0}],
            "solicitudes": [{"name": "approved", "value": 0}, {"name": "pending", "value": 0}, {"name": "rejected", "value": 0}]
        },
        "insights": {
            "avgArrivalMinutes": 0,
            "attendanceVsPrevMonthPct": 0,
            "streakNoAbsencesDays": 0,
            "vacationDaysAvailable": 0,
            "overdueTasksToday": 0
        },
        "recentAttendance": [],
        "horario": {
            "asignado": False,
            "nombre": "Sin turno asignado",
            "entrada": None,
            "salida": None,
            "estado_hoy": "fuera_horario", # trabajando, fuera_horario, descanso, finalizado
            "mensaje": "No tienes un horario asignado para hoy."
        }
    }

    if not empleado:
        return Response(result)

    # 0. Información de Horario (Turno)
    asignacion = AsignacionTurno.objects.filter(
        empleado=empleado,
        fecha_inicio__lte=hoy
    ).filter(
        Q(fecha_fin__isnull=True) | Q(fecha_fin__gte=hoy)
    ).select_related('turno').first()

    if asignacion:
        turno = asignacion.turno
        result["horario"] = {
            "asignado": True,
            "nombre": turno.nombre,
            "entrada": turno.hora_entrada.strftime("%H:%M"),
            "salida": turno.hora_salida.strftime("%H:%M"),
            "tolerancia": turno.tolerancia_minutos
        }
        
        # Determinar si hoy es día laboral (0=Lunes, ..., 6=Domingo)
        weekday = hoy.weekday() 
        # Suponemos que dias_semana es una lista de ints [0,1,2,3,4] (Lun-Vie)
        dias_laborales = turno.dias_semana if isinstance(turno.dias_semana, list) else []
        
        if weekday not in dias_laborales:
            result["horario"]["estado_hoy"] = "descanso"
            result["horario"]["mensaje"] = "Hoy es tu día de descanso."
        else:
            ahora_hora = ahora_global.time()
            
            # Determinar si está en jornada laboral (con soporte para cruce de medianoche)
            en_jornada = False
            if turno.hora_entrada <= turno.hora_salida:
                en_jornada = turno.hora_entrada <= ahora_hora <= turno.hora_salida
            else: # Turno nocturno que cruza la medianoche
                en_jornada = ahora_hora >= turno.hora_entrada or ahora_hora <= turno.hora_salida

            if en_jornada:
                result["horario"]["estado_hoy"] = "trabajando"
                result["horario"]["mensaje"] = "Actualmente deberías estar trabajando."
            elif ahora_hora < turno.hora_entrada and (turno.hora_entrada <= turno.hora_salida or ahora_hora > turno.hora_salida):
                result["horario"]["estado_hoy"] = "fuera_horario"
                result["horario"]["mensaje"] = f"Tu jornada comienza a las {turno.hora_entrada.strftime('%H:%M')}."
            else:
                result["horario"]["estado_hoy"] = "finalizado"
                result["horario"]["mensaje"] = "Tu jornada laboral de hoy ha terminado."

    # 1. Asistencia y Puntualidad (Mes actual)
    jornadas = JornadaCalculada.objects.filter(
        empleado=empleado,
        fecha__gte=inicio_mes,
        fecha__lte=hoy
    )
    
    presentes = jornadas.count()
    # Placeholder: asumimos 20 días laborales por mes para el gráfico
    ausentes = max(0, 20 - presentes)
    
    result["charts"]["asistencia"] = [
        {"name": "present", "value": presentes},
        {"name": "absent", "value": ausentes}
    ]

    a_tiempo = jornadas.filter(minutos_tardanza__lte=0).count()
    tarde = jornadas.filter(minutos_tardanza__gt=0).count()
    
    result["charts"]["puntualidad"] = [
        {"name": "onTime", "value": a_tiempo},
        {"name": "late", "value": tarde}
    ]

    # 2. Tareas (Asignadas al Empleado)
    tareas = Tarea.objects.filter(asignado_a=empleado)
    completadas = tareas.filter(estado=Tarea.ESTADO_COMPLETADA).count()
    pendientes = tareas.exclude(estado=Tarea.ESTADO_COMPLETADA).count()
    vencidas = tareas.filter(
        estado__in=[Tarea.ESTADO_PENDIENTE, Tarea.ESTADO_EN_PROGRESO], 
        fecha_vencimiento__lt=hoy
    ).count()
    
    result["charts"]["tareas"] = [
        {"name": "completed", "value": completadas},
        {"name": "pending", "value": pendientes}
    ]

    # 3. Solicitudes de Ausencia
    solicitudes = SolicitudAusencia.objects.filter(empleado=empleado)
    result["charts"]["solicitudes"] = [
        {"name": "approved", "value": solicitudes.filter(estado=EstadoSolicitud.APROBADO).count()},
        {"name": "pending", "value": solicitudes.filter(estado=EstadoSolicitud.PENDIENTE).count()},
        {"name": "rejected", "value": solicitudes.filter(estado=EstadoSolicitud.RECHAZADO).count()}
    ]

    # 4. Insights
    avg_tardanza = jornadas.aggregate(Avg('minutos_tardanza'))['minutos_tardanza__avg'] or 0
    result["insights"]["avgArrivalMinutes"] = round(avg_tardanza, 1)
    result["insights"]["streakNoAbsencesDays"] = presentes # Simplificado
    result["insights"]["overdueTasksToday"] = vencidas
    # Placeholder para vacaciones (se podría calcular según fecha de ingreso o tener modelo específico)
    result["insights"]["vacationDaysAvailable"] = 12 

    # 5. Marcajes recientes
    result["recentAttendance"] = [
        {
            "fecha": j.fecha.isoformat(),
            "entrada": j.hora_primera_entrada.astimezone().strftime("%H:%M") if j.hora_primera_entrada else "--:--",
            "salida": j.hora_ultimo_salida.astimezone().strftime("%H:%M") if j.hora_ultimo_salida else "--:--",
            "horas": f"{j.minutos_trabajados // 60}h {j.minutos_trabajados % 60}m",
            "estado": "puntual" if j.minutos_tardanza <= 0 else "tarde"
        } for j in jornadas.order_by('-fecha')[:5]
    ]

    return Response(result)
