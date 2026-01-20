from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
import logging
import traceback
from ..models.kpi import DefinicionKPI, ResultadoKPI
from ..serializers.kpi import DefinicionKPISerializer, ResultadoKPISerializer

logger = logging.getLogger(__name__)

class DefinicionKPIViewSet(viewsets.ModelViewSet):
    queryset = DefinicionKPI.objects.all()
    serializer_class = DefinicionKPISerializer

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.is_staff or user.roles.filter(nombre='superadmin').exists():
            return qs
        if hasattr(user, 'empresa_id') and user.empresa_id:
            return qs.filter(empresa_id=user.empresa_id)
        return qs.none()

    def create(self, request, *args, **kwargs):
        """
        CREACIÓN ROBUSTA DE DEFINICIÓN DE KPI (Red de Seguridad)
        Evita Errores 400 por campos faltantes de Multitenancy.
        """
        print("\n [DEBUG] CREANDO DEFINICIÓN DE KPI...")
        try:
            data = request.data
            user = request.user
            empresa_id = getattr(user, 'empresa_id', None)

            if not empresa_id:
                return Response(
                    {"error": "El usuario no tiene una Empresa vinculada (empresa_id null)."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 1. Creación directa (Bypass validation)
            kpi = DefinicionKPI.objects.create(
                empresa_id=empresa_id,
                nombre=data.get('nombre'),
                descripcion=data.get('descripcion', ''),
                unidad_medida=data.get('unidad_medida', '%'),
                frecuencia=data.get('frecuencia', 'MENSUAL'),
                meta_por_defecto=data.get('meta_por_defecto', 0.0)
            )

            print(f" [ÉXITO] KPI '{kpi.nombre}' creado para empresa {empresa_id}")
            
            serializer = self.get_serializer(kpi)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            error_msg = str(e)
            print(f" [ERROR CRÍTICO] {error_msg}")
            logger.error(f"Error en DefinicionKPIViewSet.create: {error_msg}")
            logger.error(traceback.format_exc())
            return Response(
                {"error": "No se pudo crear la definición del KPI", "detalle": error_msg},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ResultadoKPIViewSet(viewsets.ModelViewSet):
    queryset = ResultadoKPI.objects.all()
    serializer_class = ResultadoKPISerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = ResultadoKPI.objects.select_related("definicion", "empleado")

        # Filtro opcional por periodo (ej: 2026-01)
        periodo = self.request.query_params.get("periodo")
        if periodo:
            qs = qs.filter(periodo=periodo)

        # Si el usuario es superuser o tiene rol administrativo, ve todo.
        # De lo contrario, solo ve sus propios resultados.
        if not user.is_staff:
            # Intentar obtener el empleado asociado al usuario por email/empresa
            from ..models.empleado import Empleado
            empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
            if empleado:
                return qs.filter(empleado=empleado)
            # Si no hay perfil de empleado, no ve nada.
            return qs.none()

        return qs

    @action(detail=False, methods=['get'])
    def me(self, request):
        """KPIs del empleado logueado."""
        user = request.user
        from ..models.empleado import Empleado
        empleado = Empleado.objects.filter(email=user.email, empresa_id=user.empresa_id).first()
        
        if not empleado:
            return Response([])
            
        qs = ResultadoKPI.objects.filter(empleado=empleado).select_related("definicion")
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)
