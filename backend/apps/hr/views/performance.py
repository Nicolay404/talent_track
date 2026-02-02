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
        usuario_id_param = request.query_params.get('usuario_id')
        
        # Intentar obtener el perfil de empleado del usuario logueado
        manager_perfil = Empleado.objects.filter(usuario=user).first()
        
        # Filtro de empresa para seguridad
        empresa_id = getattr(user, 'empresa_id', None)
        if not empresa_id:
             return Response({"error": "Usuario sin empresa asignada"}, status=400)

        # Determinar subordinados
        es_manager = user.roles.filter(nombre='manager').exists()
        es_admin = user.roles.filter(nombre__in=['admin_rrhh', 'superadmin']).exists()

        if es_manager and not es_admin:
            if manager_perfil:
                subordinados = Empleado.objects.filter(manager=manager_perfil)
            else:
                subordinados = Empleado.objects.none()
        else:
            subordinados = Empleado.objects.filter(empresa_id=empresa_id)

        # Si se especificó un usuario_id, filtramos por ese empleado
        if usuario_id_param:
            subordinados = subordinados.filter(usuario_id=usuario_id_param)

        # Obtener los resultados de indicadores para estos subordinados
        resultados = ResultadoIndicador.objects.filter(
            empleado__in=subordinados
        ).select_related('indicador', 'empleado__usuario')

        data = []
        for res in resultados:
            meta = float(res.indicador.meta_optima)
            actual = float(res.valor_actual)
            progreso = (actual / meta * 100) if meta > 0 else 0
            
            data.append({
                "id": str(res.id),
                "title": res.indicador.nombre,
                "current": actual,
                "target": meta,
                "unit": res.indicador.unidad_medida or "%",
                "status": "Green" if progreso >= 80 else "Yellow" if progreso >= 60 else "Red",
                "userId": str(res.empleado.usuario_id),
                "userName": f"{res.empleado.nombres} {res.empleado.apellidos}",
                # Legacy compatibility
                "nombre": res.indicador.nombre,
                "valor": actual,
                "meta": meta
            })

        # Si no hay resultados individuales, agregamos los globales por defecto
        if not data:
            # 1. Promedio Asistencia (últimos 30 días)
            hace_30_dias = timezone.now().date() - timedelta(days=30)
            asistencia_stats = JornadaCalculada.objects.filter(
                empleado__in=subordinados,
                fecha__gte=hace_30_dias
            ).aggregate(avg_minutos=Avg('minutos_trabajados'))

            avg_asistencia = min(100.0, (float(asistencia_stats['avg_minutos'] or 0.0) / 480.0 * 100.0)) if asistencia_stats['avg_minutos'] else 0.0

            data = [
                {
                    "id": "global-1",
                    "title": "Asistencia Global",
                    "current": round(avg_asistencia, 1),
                    "target": 100.0,
                    "unit": "%",
                    "status": "Green" if avg_asistencia >= 90 else "Yellow"
                }
            ]

        return Response(data)
