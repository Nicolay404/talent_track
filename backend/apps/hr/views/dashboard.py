from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Count, Avg, Sum
from ..models.empleado import Empleado, EstadoEmpleado
from ..models.ausencia import SolicitudAusencia, EstadoSolicitud
from ..models.onboarding import OnboardingProceso, EstadoOnboarding
from ..models.asistencia import JornadaCalculada
from apps.rrhh.models import Tarea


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
    ausencias_hoy = SolicitudAusencia.objects.filter(
        empleado__empresa_id=empresa_id,
        estado=EstadoSolicitud.APROBADO,
        fecha_inicio__lte=hoy,
        fecha_fin__gte=hoy
    ).count()

    return Response({
        "total_empleados": total_empleados,
        "onboarding_activos": onboarding_activos,
        "ausencias_hoy": ausencias_hoy,
        "promedio_asistencia": 95  # Hardcoded placeholder for now or calculate from asistencias
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def employee_dashboard_stats(request):
    """
    Estadísticas para el dashboard personal del empleado.
    """
    user = request.user
    empresa_id = user.empresa_id
    
    # Intentar obtener el empleado asociado por email (vínculo lógico)
    empleado = Empleado.objects.filter(email=user.email, empresa_id=empresa_id).first()
    
    hoy = timezone.now().date()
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
        "recentAttendance": []
    }

    if not empleado:
        return Response(result)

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

    # 2. Tareas (Asignadas al User)
    tareas = Tarea.objects.filter(asignado_a=user)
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
