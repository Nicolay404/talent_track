from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Avg, Sum
from django.utils import timezone
from datetime import timedelta
from ..models.empleado import Empleado
from ..models.asistencia import JornadaCalculada
from ..models.kpi import ResultadoIndicador

class PerformanceViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def kpis(self, request):
        user = request.user
        # Intentar obtener el perfil de empleado del usuario logueado
        manager_perfil = Empleado.objects.filter(usuario=user).first()
        
        # Filtro de empresa para seguridad
        empresa_id = getattr(user, 'empresa_id', None)
        if not empresa_id:
             return Response({"error": "Usuario sin empresa asignada"}, status=400)

        # Si el usuario es manager, filtramos por sus subordinados
        # Si es admin de rrhh o superadmin, filtramos por toda la empresa
        es_manager = user.roles.filter(nombre='manager').exists()
        es_admin = user.roles.filter(nombre__in=['admin_rrhh', 'superadmin']).exists()

        if es_manager and not es_admin:
            if manager_perfil:
                subordinados = Empleado.objects.filter(manager=manager_perfil)
            else:
                # Si es manager pero no tiene perfil de empleado, 
                # tal vez es un error de datos pero intentamos filtrar por los subordinados 
                # que tengan su usuario_id como manager (si el modelo lo permitiera, pero es FK a self)
                subordinados = Empleado.objects.none()
        else:
            subordinados = Empleado.objects.filter(empresa_id=empresa_id)

        # 1. Promedio Asistencia (últimos 30 días)
        hace_30_dias = timezone.now().date() - timedelta(days=30)
        asistencia_stats = JornadaCalculada.objects.filter(
            empleado__in=subordinados,
            fecha__gte=hace_30_dias
        ).aggregate(
            avg_minutos=Avg('minutos_trabajados')
        )

        # 2. Promedio Productividad (basado en resultados de KPI)
        prod_stats = ResultadoIndicador.objects.filter(
            empleado__in=subordinados
        ).aggregate(
            promedio=Avg('valor_actual')
        )

        # 3. Formatear respuesta para el componente KPIsPage
        # El componente espera una lista de objetos KPI
        data = [
            {
                "id": "1",
                "nombre": "Productividad Promedio",
                "valor": float(prod_stats['promedio'] or 0.0),
                "objetivo": 90.0,
                "unidad": "%",
                "tendencia": "estable",
                "descripcion": "Promedio de cumplimiento de KPIs del equipo"
            },
            {
                "id": "2",
                "nombre": "Cumplimiento Asistencia",
                "valor": min(100.0, (float(asistencia_stats['avg_minutos'] or 0.0) / 480.0 * 100.0)) if asistencia_stats['avg_minutos'] else 0.0,
                "objetivo": 95.0,
                "unidad": "%",
                "tendencia": "sube",
                "descripcion": "Porcentaje de horas trabajadas vs jornada laboral"
            },
            {
                "id": "3",
                "nombre": "Colaboradores Activos",
                "valor": subordinados.filter(estado='ACTIVO').count(),
                "objetivo": subordinados.count(),
                "unidad": "pers",
                "tendencia": "estable",
                "descripcion": "Personal activo actualmente en el equipo"
            }
        ]

        return Response(data)
