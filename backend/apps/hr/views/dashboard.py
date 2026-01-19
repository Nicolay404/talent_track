from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
from ..models.empleado import Empleado, EstadoEmpleado
from ..models.ausencia import SolicitudAusencia, EstadoSolicitud
from ..models.onboarding import OnboardingProceso, EstadoOnboarding


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def rrhh_dashboard_stats(request):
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
